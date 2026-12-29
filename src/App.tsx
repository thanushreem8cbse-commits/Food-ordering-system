import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import type {
  Address,
  AnalyticsPayload,
  Cart,
  Cuisine,
  MenuItem,
  Order,
  OrderStatus,
  PaymentMethod,
  Restaurant,
  Review,
  User,
} from './types';
import { api } from './lib/api';
import { AnalyticsView } from './components/AnalyticsView';
import { AuthModal, AuthPanel, type LoginPortal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { DiscoveryView } from './components/DiscoveryView';
import { Footer } from './components/Footer';
import { Header, type AppRoute } from './components/Header';
import { KitchenView } from './components/KitchenView';
import { OrdersView } from './components/OrdersView';
import { RestaurantDetailView } from './components/RestaurantDetailView';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [route, setRoute] = useState<AppRoute>('discover');
  const [toast, setToast] = useState<string | null>(null);

  // Simple Auth State
  const [user, setUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Discovery Catalog
  const [cuisines, setCuisines] = useState<Cuisine[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCuisine, setSelectedCuisine] = useState('all');
  const [vegOnly, setVegOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'rating' | 'delivery_time' | 'name'>('rating');
  const [catalogLoading, setCatalogLoading] = useState(true);

  // Selected Restaurant
  const [activeRestaurant, setActiveRestaurant] = useState<Restaurant | null>(null);
  const [activeMenu, setActiveMenu] = useState<MenuItem[]>([]);
  const [activeReviews, setActiveReviews] = useState<Review[]>([]);

  // Customer Cart, Addresses & Orders
  const [cart, setCart] = useState<Cart | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Staff / Admin Workspaces
  const [kitchenOrders, setKitchenOrders] = useState<Order[]>([]);
  const [kitchenMenu, setKitchenMenu] = useState<Array<MenuItem & { restaurantName: string }>>([]);
  const [kitchenLoading, setKitchenLoading] = useState(false);
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  // Theme sync on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Fast single-call catalog fetch; immediate on mount/filter click, debounced only while typing search
  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const res = await api.getCatalog({
        search,
        cuisine: selectedCuisine,
        vegOnly,
        sort: sortBy,
      });
      setCuisines(res.cuisines);
      setRestaurants(res.restaurants);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load kitchens.');
    } finally {
      setCatalogLoading(false);
    }
  }, [search, selectedCuisine, vegOnly, sortBy, notify]);

  const refreshRestaurants = refreshCatalog;

  useEffect(() => {
    if (!search.trim()) {
      refreshCatalog();
      return;
    }
    const timer = window.setTimeout(() => {
      refreshCatalog();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [search, refreshCatalog]);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    setOrdersLoading(true);
    try {
      const res = await api.getOrders();
      setOrders(res.orders);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setOrdersLoading(false);
    }
  }, [user, notify]);

  const loadKitchen = useCallback(async () => {
    if (!user || user.role === 'CUSTOMER') return;
    setKitchenLoading(true);
    try {
      const [ordRes, menuRes] = await Promise.all([api.getKitchenOrders(), api.getKitchenMenu()]);
      setKitchenOrders(ordRes.orders);
      setKitchenMenu(menuRes.items);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load kitchen board.');
    } finally {
      setKitchenLoading(false);
    }
  }, [user, notify]);

  const loadAnalytics = useCallback(async () => {
    if (!user || user.role === 'CUSTOMER') return;
    setAnalyticsLoading(true);
    try {
      const data = await api.getAnalytics();
      setAnalytics(data);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load analytics.');
    } finally {
      setAnalyticsLoading(false);
    }
  }, [user, notify]);

  useEffect(() => {
    if (route === 'orders' && user) {
      loadOrders();
      const poll = window.setInterval(() => {
        api.getOrders().then((r) => setOrders(r.orders)).catch(() => {});
      }, 6000);
      return () => window.clearInterval(poll);
    }
    if (route === 'kitchen' && user && user.role !== 'CUSTOMER') {
      loadKitchen();
      const poll = window.setInterval(() => {
        api.getKitchenOrders().then((r) => setKitchenOrders(r.orders)).catch(() => {});
      }, 6000);
      return () => window.clearInterval(poll);
    }
    if (route === 'analytics' && user && user.role !== 'CUSTOMER') {
      loadAnalytics();
    }
  }, [route, user, loadOrders, loadKitchen, loadAnalytics]);

  async function handleAuthenticated(signedInUser: User, portal: LoginPortal = 'customer') {
    setUser(signedInUser);
    try {
      const [{ cart: userCart }, { addresses: userAddresses }] = await Promise.all([
        api.getCart(),
        api.getAddresses(),
      ]);
      setCart(userCart);
      setAddresses(userAddresses);
    } catch {
      // Allow graceful load even if initial cart/address is empty
    }
    if (portal === 'staff' && signedInUser.role !== 'CUSTOMER') {
      setRoute('kitchen');
    } else if (route === 'login') {
      setRoute('discover');
    }
    notify(`Welcome, ${signedInUser.fullName}.`);
  }

  function handleSignOut() {
    api.logout();
    setUser(null);
    setCart(null);
    setAddresses([]);
    setOrders([]);
    setKitchenOrders([]);
    setKitchenMenu([]);
    setAnalytics(null);
    setRoute('discover');
    notify('Signed out.');
  }

  async function openRestaurant(rest: Restaurant) {
    try {
      const detail = await api.getRestaurantDetail(rest.slug);
      setActiveRestaurant(detail.restaurant);
      setActiveMenu(detail.menuItems);
      setActiveReviews(detail.reviews);
      setRoute('restaurant');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not open restaurant menu.');
    }
  }

  async function handleAddItem(
    item: MenuItem,
    quantity: number,
    customizations: string[],
    specialInstructions: string,
    replaceCart = false
  ) {
    if (!user) {
      setAuthModalOpen(true);
      notify('Please sign in to add dishes to your bag.');
      throw new Error('Sign in required');
    }
    const res = await api.addToCart({
      menuItemId: item.id,
      quantity,
      customizations,
      specialInstructions,
      replaceCart,
    });
    setCart(res.cart);
    notify(`Added ${item.name} to bag.`);
  }

  async function handleUpdateCartQty(cartItemId: number, qty: number) {
    try {
      const res = await api.updateCartItemQty(cartItemId, qty);
      setCart(res.cart);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update bag.');
    }
  }

  async function handleClearCart() {
    try {
      const res = await api.clearCart();
      setCart(res.cart);
      notify('Bag cleared.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to clear bag.');
    }
  }

  async function handleAddAddress(payload: {
    label: string;
    line1: string;
    city: string;
    postalCode: string;
  }) {
    const res = await api.addAddress(payload);
    setAddresses((prev) => [res.address, ...prev]);
    notify(`Saved address "${res.address.label}".`);
    return res.address;
  }

  async function handleCheckout(payload: {
    addressId: number;
    paymentMethod: PaymentMethod;
    deliveryNotes: string;
  }) {
    const res = await api.placeOrder(payload);
    const created = res.orders && res.orders.length > 0 ? res.orders : [res.order];
    const emptyCart = await api.getCart();
    setCart(emptyCart.cart);
    setOrders((prev) => [...created, ...prev]);
    setRoute('orders');
    notify(
      created.length > 1
        ? `Placed ${created.length} kitchen orders.`
        : `Order ${created[0].orderNumber} placed.`
    );
  }

  async function handleReorder(orderId: number) {
    try {
      const res = await api.reorder(orderId);
      setCart(res.cart);
      setCartOpen(true);
      notify('Previous dishes added to your bag.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to reorder.');
    }
  }

  async function handleSubmitReview(orderId: number, rating: number, comment: string) {
    const res = await api.submitReview(orderId, { rating, comment });
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, review: res.review } : o))
    );
    refreshRestaurants();
    notify(`Thank you! ${res.restaurant.name} rating updated to ${res.restaurant.rating.toFixed(2)}.`);
  }

  async function handleAdvanceOrder(orderId: number, status: OrderStatus) {
    try {
      const res = await api.updateOrderStatus(orderId, status);
      setKitchenOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      notify(`Order ${res.order.orderNumber} moved to ${status.replace(/_/g, ' ')}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update order.');
    }
  }

  async function handleToggleAvailability(itemId: number, isAvailable: boolean) {
    try {
      const res = await api.toggleItemAvailability(itemId, isAvailable);
      setKitchenMenu((prev) =>
        prev.map((m) => (m.id === itemId ? { ...m, isAvailable: res.item.isAvailable } : m))
      );
      notify(`${res.item.name} marked ${res.item.isAvailable ? 'In Stock' : 'Sold Out'}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update availability.');
    }
  }

  async function handleSaveDish(payload: {
    id?: number;
    restaurantId: number;
    cuisineId: number;
    name: string;
    description: string;
    price: number;
    isVeg: boolean;
    isAvailable: boolean;
    isBestseller: boolean;
    calories?: number;
    prepTimeMin?: number;
  }) {
    const res = await api.saveMenuItem(payload);
    await loadKitchen();
    notify(`Saved "${res.item.name}".`);
  }

  function handleOpenCart() {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setCartOpen(true);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F3] text-[#141615] dark:bg-[#0D0F0E] dark:text-[#F2F1EC] transition-colors">
      <Header
        activeRoute={route}
        cartCount={cart?.itemCount ?? 0}
        user={user}
        onNavigate={(next) => {
          setRoute(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenCart={handleOpenCart}
      />

      <main className="flex-1">
        {route === 'discover' && (
          <DiscoveryView
            restaurants={restaurants}
            cuisines={cuisines}
            search={search}
            selectedCuisine={selectedCuisine}
            vegOnly={vegOnly}
            sortBy={sortBy}
            loading={catalogLoading}
            onSearchChange={setSearch}
            onCuisineChange={setSelectedCuisine}
            onVegToggle={() => setVegOnly((v) => !v)}
            onSortChange={setSortBy}
            onSelectRestaurant={openRestaurant}
            onClearFilters={() => {
              setSearch('');
              setSelectedCuisine('all');
              setVegOnly(false);
              setSortBy('rating');
            }}
          />
        )}

        {route === 'restaurant' && activeRestaurant && (
          <RestaurantDetailView
            restaurant={activeRestaurant}
            menuItems={activeMenu}
            reviews={activeReviews}
            cart={cart}
            onBack={() => setRoute('discover')}
            onAddItem={handleAddItem}
            onOpenCart={handleOpenCart}
          />
        )}

        {route === 'orders' && (
          user ? (
            <OrdersView
              orders={orders}
              loading={ordersLoading}
              onReorder={handleReorder}
              onSubmitReview={handleSubmitReview}
              onBrowseKitchens={() => setRoute('discover')}
            />
          ) : (
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
              <AuthPanel
                key="orders-auth"
                initialPortal="customer"
                standalone
                onAuthenticated={handleAuthenticated}
              />
            </div>
          )
        )}

        {route === 'kitchen' && (
          <KitchenView
            user={user}
            orders={kitchenOrders}
            menuItems={kitchenMenu}
            restaurants={restaurants}
            cuisines={cuisines}
            loading={kitchenLoading}
            onAuthenticated={handleAuthenticated}
            onAdvanceOrder={handleAdvanceOrder}
            onToggleAvailability={handleToggleAvailability}
            onSaveDish={handleSaveDish}
          />
        )}

        {route === 'analytics' && (
          <AnalyticsView
            user={user}
            analytics={analytics}
            loading={analyticsLoading}
            onAuthenticated={handleAuthenticated}
          />
        )}

        {route === 'login' && (
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <AuthPanel
              key="login-auth"
              initialPortal="customer"
              standalone
              onAuthenticated={handleAuthenticated}
            />
          </div>
        )}
      </main>

      <Footer
        theme={theme}
        user={user}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        onSignIn={() => setAuthModalOpen(true)}
        onSignOut={handleSignOut}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      <CartDrawer
        open={cartOpen}
        cart={cart}
        addresses={addresses}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onClearCart={handleClearCart}
        onAddAddress={handleAddAddress}
        onCheckout={handleCheckout}
      />

      {/* Minimal Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-6 right-6 z-[60] rounded-sm bg-[#141615] dark:bg-[#F2F1EC] px-4 py-3 text-xs font-medium text-[#F6F6F3] dark:text-[#0D0F0E] shadow-xl"
            role="status"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
