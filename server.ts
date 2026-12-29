import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type { OrderStatus, PaymentMethod, UserRole } from './src/types.ts';
import {
  DomainError,
  addAddress,
  addToCart,
  authenticateUser,
  clearCart,
  getAnalytics,
  getCart,
  getCatalog,
  getRestaurantDetail,
  listAddresses,
  listAllMenuItems,
  listAllOrders,
  listCuisines,
  listOrdersForCustomer,
  listRestaurants,
  placeOrder,
  registerUser,
  reorder,
  submitReview,
  toggleMenuItemAvailability,
  updateCartItemQty,
  updateOrderStatus,
  upsertMenuItem,
} from './src/db/queries.ts';
import {
  requireSessionAuth,
  signSessionToken,
  type AuthRequest,
} from './src/middleware/auth.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function requireRole(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.dbUser || !roles.includes(req.dbUser.role)) {
      res.status(403).json({ error: 'Staff or admin access is required for this section.' });
      return;
    }
    next();
  };
}

function getScopedRestaurantId(req: AuthRequest): number | null {
  if (req.dbUser?.role === 'STAFF') {
    return typeof req.dbUser.restaurantId === 'number' ? req.dbUser.restaurantId : -1;
  }
  return null;
}

function handleRouteError(res: Response, err: unknown): void {
  if (err instanceof DomainError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  console.error('Server error:', err);
  const msg = err instanceof Error ? err.message : 'An unexpected server error occurred.';
  res.status(500).json({ error: msg });
}

function asyncRoute(handler: (req: AuthRequest, res: Response) => Promise<void> | void) {
  return (req: Request, res: Response): void => {
    Promise.resolve(handler(req as AuthRequest, res)).catch((err) => handleRouteError(res, err));
  };
}

async function bootstrap(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'AuraEats' });
  });

  // ---------------------------------------------------------------------------
  // Simple Email & Password Authentication (scrypt + HMAC Bearer tokens)
  // ---------------------------------------------------------------------------
  app.post(
    '/api/auth/register',
    asyncRoute(async (req, res) => {
      const user = await registerUser({
        fullName: String(req.body?.fullName ?? ''),
        email: String(req.body?.email ?? ''),
        password: String(req.body?.password ?? ''),
        phone: String(req.body?.phone ?? ''),
      });
      const token = signSessionToken(user.id, user.role);
      res.status(201).json({ user, token });
    })
  );

  app.post(
    '/api/auth/login',
    asyncRoute(async (req, res) => {
      const user = await authenticateUser(
        String(req.body?.email ?? ''),
        String(req.body?.password ?? '')
      );
      const token = signSessionToken(user.id, user.role);
      res.json({ user, token });
    })
  );

  app.get(
    '/api/auth/me',
    requireSessionAuth,
    asyncRoute((req, res) => {
      res.json({ user: req.dbUser });
    })
  );

  // ---------------------------------------------------------------------------
  // Public Discovery Catalog
  // ---------------------------------------------------------------------------
  app.get(
    '/api/catalog',
    asyncRoute(async (req, res) => {
      const search = typeof req.query.search === 'string' ? req.query.search : undefined;
      const cuisine = typeof req.query.cuisine === 'string' ? req.query.cuisine : undefined;
      const vegOnly = req.query.vegOnly === 'true';
      const sortParam = req.query.sort;
      const sort =
        sortParam === 'delivery_time' || sortParam === 'name' || sortParam === 'rating'
          ? sortParam
          : 'rating';
      res.json(await getCatalog({ search, cuisine, vegOnly, sort }));
    })
  );

  app.get(
    '/api/cuisines',
    asyncRoute(async (_req, res) => {
      res.json({ cuisines: await listCuisines() });
    })
  );

  app.get(
    '/api/restaurants',
    asyncRoute(async (req, res) => {
      const search = typeof req.query.search === 'string' ? req.query.search : undefined;
      const cuisine = typeof req.query.cuisine === 'string' ? req.query.cuisine : undefined;
      const vegOnly = req.query.vegOnly === 'true';
      const sortParam = req.query.sort;
      const sort =
        sortParam === 'delivery_time' || sortParam === 'name' || sortParam === 'rating'
          ? sortParam
          : 'rating';
      res.json({ restaurants: await listRestaurants({ search, cuisine, vegOnly, sort }) });
    })
  );

  app.get(
    '/api/restaurants/:idOrSlug',
    asyncRoute(async (req, res) => {
      res.json(await getRestaurantDetail(String(req.params.idOrSlug)));
    })
  );

  // ---------------------------------------------------------------------------
  // Customer Addresses
  // ---------------------------------------------------------------------------
  app.get(
    '/api/addresses',
    requireSessionAuth,
    asyncRoute(async (req, res) => {
      res.json({ addresses: await listAddresses(req.dbUser!.id) });
    })
  );

  app.post(
    '/api/addresses',
    requireSessionAuth,
    asyncRoute(async (req, res) => {
      const created = await addAddress(req.dbUser!.id, {
        label: String(req.body?.label ?? ''),
        line1: String(req.body?.line1 ?? ''),
        city: String(req.body?.city ?? ''),
        postalCode: String(req.body?.postalCode ?? ''),
        isDefault: Boolean(req.body?.isDefault),
      });
      res.status(201).json({ address: created });
    })
  );

  // ---------------------------------------------------------------------------
  // Persistent Server-Side Cart
  // ---------------------------------------------------------------------------
  app.get(
    '/api/cart',
    requireSessionAuth,
    asyncRoute(async (req, res) => {
      res.json({ cart: await getCart(req.dbUser!.id) });
    })
  );

  app.post(
    '/api/cart/items',
    requireSessionAuth,
    asyncRoute(async (req, res) => {
      const cart = await addToCart(req.dbUser!.id, {
        menuItemId: Number(req.body?.menuItemId),
        quantity: Number(req.body?.quantity ?? 1),
        customizations: Array.isArray(req.body?.customizations)
          ? req.body.customizations.map((c: unknown) => String(c))
          : [],
        specialInstructions:
          typeof req.body?.specialInstructions === 'string' ? req.body.specialInstructions : '',
        replaceCart: Boolean(req.body?.replaceCart),
      });
      res.json({ cart });
    })
  );

  app.patch(
    '/api/cart/items/:cartItemId',
    requireSessionAuth,
    asyncRoute(async (req, res) => {
      const cart = await updateCartItemQty(
        req.dbUser!.id,
        Number(req.params.cartItemId),
        Number(req.body?.quantity)
      );
      res.json({ cart });
    })
  );

  app.delete(
    '/api/cart',
    requireSessionAuth,
    asyncRoute(async (req, res) => {
      res.json({ cart: await clearCart(req.dbUser!.id) });
    })
  );

  // ---------------------------------------------------------------------------
  // Orders (ACID PostgreSQL Transaction)
  // ---------------------------------------------------------------------------
  app.get(
    '/api/orders',
    requireSessionAuth,
    asyncRoute(async (req, res) => {
      res.json({ orders: await listOrdersForCustomer(req.dbUser!.id) });
    })
  );

  app.post(
    '/api/orders',
    requireSessionAuth,
    asyncRoute(async (req, res) => {
      const result = await placeOrder(req.dbUser!.id, {
        addressId: Number(req.body?.addressId),
        paymentMethod: String(req.body?.paymentMethod ?? 'CARD') as PaymentMethod,
        deliveryNotes:
          typeof req.body?.deliveryNotes === 'string' ? req.body.deliveryNotes : '',
      });
      res.status(201).json(result);
    })
  );

  app.post(
    '/api/orders/:orderId/reorder',
    requireSessionAuth,
    asyncRoute(async (req, res) => {
      res.json({ cart: await reorder(req.dbUser!.id, Number(req.params.orderId)) });
    })
  );

  app.post(
    '/api/orders/:orderId/review',
    requireSessionAuth,
    asyncRoute(async (req, res) => {
      const result = await submitReview(req.dbUser!.id, Number(req.params.orderId), {
        rating: Number(req.body?.rating),
        comment: typeof req.body?.comment === 'string' ? req.body.comment : '',
      });
      res.status(201).json(result);
    })
  );

  // ---------------------------------------------------------------------------
  // Staff & Admin: Live Order Kanban, Inventory Control & Analytics
  // ---------------------------------------------------------------------------
  app.get(
    '/api/kitchen/orders',
    requireSessionAuth,
    requireRole('STAFF', 'ADMIN'),
    asyncRoute(async (req, res) => {
      res.json({ orders: await listAllOrders(getScopedRestaurantId(req)) });
    })
  );

  app.patch(
    '/api/kitchen/orders/:orderId/status',
    requireSessionAuth,
    requireRole('STAFF', 'ADMIN'),
    asyncRoute(async (req, res) => {
      const valid: OrderStatus[] = [
        'PLACED',
        'PREPARING',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
        'CANCELLED',
      ];
      const status = String(req.body?.status ?? '').toUpperCase() as OrderStatus;
      if (!valid.includes(status)) {
        res.status(400).json({ error: 'Invalid order status.' });
        return;
      }
      res.json({
        order: await updateOrderStatus(
          Number(req.params.orderId),
          status,
          getScopedRestaurantId(req)
        ),
      });
    })
  );

  app.get(
    '/api/kitchen/menu',
    requireSessionAuth,
    requireRole('STAFF', 'ADMIN'),
    asyncRoute(async (req, res) => {
      res.json({ items: await listAllMenuItems(getScopedRestaurantId(req)) });
    })
  );

  app.patch(
    '/api/kitchen/menu/:itemId/availability',
    requireSessionAuth,
    requireRole('STAFF', 'ADMIN'),
    asyncRoute(async (req, res) => {
      const item = await toggleMenuItemAvailability(
        Number(req.params.itemId),
        Boolean(req.body?.isAvailable),
        getScopedRestaurantId(req)
      );
      res.json({ item });
    })
  );

  app.post(
    '/api/admin/menu',
    requireSessionAuth,
    requireRole('STAFF', 'ADMIN'),
    asyncRoute(async (req, res) => {
      const item = await upsertMenuItem(
        {
          id: req.body?.id ? Number(req.body.id) : undefined,
          restaurantId: Number(req.body?.restaurantId),
          cuisineId: Number(req.body?.cuisineId),
          name: String(req.body?.name ?? ''),
          description: String(req.body?.description ?? ''),
          price: Number(req.body?.price),
          isVeg: Boolean(req.body?.isVeg),
          isAvailable: req.body?.isAvailable !== undefined ? Boolean(req.body.isAvailable) : true,
          isBestseller: Boolean(req.body?.isBestseller),
          calories: req.body?.calories ? Number(req.body.calories) : undefined,
          prepTimeMin: req.body?.prepTimeMin ? Number(req.body.prepTimeMin) : undefined,
        },
        getScopedRestaurantId(req)
      );
      res.status(req.body?.id ? 200 : 201).json({ item });
    })
  );

  app.get(
    '/api/admin/analytics',
    requireSessionAuth,
    requireRole('STAFF', 'ADMIN'),
    asyncRoute(async (req, res) => {
      res.json(await getAnalytics(getScopedRestaurantId(req)));
    })
  );

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AuraEats server listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start AuraEats server:', err);
  process.exit(1);
});
