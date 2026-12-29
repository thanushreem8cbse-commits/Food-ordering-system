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
} from '../types';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  url: string,
  options: RequestInit = {},
  requiresAuth = false
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (requiresAuth && !inMemoryToken) {
    throw new ApiError('Please sign in to continue.', 401);
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = {};
    }
  }
  if (!res.ok) {
    throw new ApiError(
      typeof data.error === 'string' ? data.error : `Request failed (${res.status})`,
      res.status
    );
  }
  return data as T;
}

export const api = {
  async login(email: string, password: string): Promise<{ user: User; token: string }> {
    const res = await request<{ user: User; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(res.token);
    return res;
  },

  async register(payload: {
    fullName: string;
    email: string;
    password: string;
    phone: string;
  }): Promise<{ user: User; token: string }> {
    const res = await request<{ user: User; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  logout(): void {
    setAuthToken(null);
  },

  getCatalog(params: {
    search?: string;
    cuisine?: string;
    vegOnly?: boolean;
    sort?: 'rating' | 'delivery_time' | 'name';
  }): Promise<{ cuisines: Cuisine[]; restaurants: Restaurant[] }> {
    const sp = new URLSearchParams();
    if (params.search) sp.set('search', params.search);
    if (params.cuisine && params.cuisine !== 'all') sp.set('cuisine', params.cuisine);
    if (params.vegOnly) sp.set('vegOnly', 'true');
    if (params.sort) sp.set('sort', params.sort);
    const qs = sp.toString();
    return request(`/api/catalog${qs ? `?${qs}` : ''}`);
  },

  getCuisines(): Promise<{ cuisines: Cuisine[] }> {
    return request('/api/cuisines');
  },

  getRestaurants(params: {
    search?: string;
    cuisine?: string;
    vegOnly?: boolean;
    sort?: 'rating' | 'delivery_time' | 'name';
  }): Promise<{ restaurants: Restaurant[] }> {
    const sp = new URLSearchParams();
    if (params.search) sp.set('search', params.search);
    if (params.cuisine && params.cuisine !== 'all') sp.set('cuisine', params.cuisine);
    if (params.vegOnly) sp.set('vegOnly', 'true');
    if (params.sort) sp.set('sort', params.sort);
    const qs = sp.toString();
    return request(`/api/restaurants${qs ? `?${qs}` : ''}`);
  },

  getRestaurantDetail(idOrSlug: string | number): Promise<{
    restaurant: Restaurant;
    menuItems: MenuItem[];
    reviews: Review[];
  }> {
    return request(`/api/restaurants/${encodeURIComponent(String(idOrSlug))}`);
  },

  getAddresses(): Promise<{ addresses: Address[] }> {
    return request('/api/addresses', {}, true);
  },

  addAddress(payload: {
    label: string;
    line1: string;
    city: string;
    postalCode: string;
    isDefault?: boolean;
  }): Promise<{ address: Address }> {
    return request('/api/addresses', { method: 'POST', body: JSON.stringify(payload) }, true);
  },

  getCart(): Promise<{ cart: Cart }> {
    return request('/api/cart', {}, true);
  },

  addToCart(payload: {
    menuItemId: number;
    quantity: number;
    customizations?: string[];
    specialInstructions?: string;
    replaceCart?: boolean;
  }): Promise<{ cart: Cart }> {
    return request('/api/cart/items', { method: 'POST', body: JSON.stringify(payload) }, true);
  },

  updateCartItemQty(cartItemId: number, quantity: number): Promise<{ cart: Cart }> {
    return request(
      `/api/cart/items/${cartItemId}`,
      { method: 'PATCH', body: JSON.stringify({ quantity }) },
      true
    );
  },

  clearCart(): Promise<{ cart: Cart }> {
    return request('/api/cart', { method: 'DELETE' }, true);
  },

  getOrders(): Promise<{ orders: Order[] }> {
    return request('/api/orders', {}, true);
  },

  placeOrder(payload: {
    addressId: number;
    paymentMethod: PaymentMethod;
    deliveryNotes?: string;
  }): Promise<{ order: Order; orders?: Order[] }> {
    return request('/api/orders', { method: 'POST', body: JSON.stringify(payload) }, true);
  },

  reorder(orderId: number): Promise<{ cart: Cart }> {
    return request(`/api/orders/${orderId}/reorder`, { method: 'POST' }, true);
  },

  submitReview(
    orderId: number,
    payload: { rating: number; comment: string }
  ): Promise<{ review: Review; restaurant: Restaurant }> {
    return request(
      `/api/orders/${orderId}/review`,
      { method: 'POST', body: JSON.stringify(payload) },
      true
    );
  },

  getKitchenOrders(): Promise<{ orders: Order[] }> {
    return request('/api/kitchen/orders', {}, true);
  },

  updateOrderStatus(orderId: number, status: OrderStatus): Promise<{ order: Order }> {
    return request(
      `/api/kitchen/orders/${orderId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      true
    );
  },

  getKitchenMenu(): Promise<{ items: Array<MenuItem & { restaurantName: string }> }> {
    return request('/api/kitchen/menu', {}, true);
  },

  toggleItemAvailability(itemId: number, isAvailable: boolean): Promise<{ item: MenuItem }> {
    return request(
      `/api/kitchen/menu/${itemId}/availability`,
      { method: 'PATCH', body: JSON.stringify({ isAvailable }) },
      true
    );
  },

  saveMenuItem(payload: {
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
  }): Promise<{ item: MenuItem }> {
    return request('/api/admin/menu', { method: 'POST', body: JSON.stringify(payload) }, true);
  },

  getAnalytics(): Promise<AnalyticsPayload> {
    return request('/api/admin/analytics', {}, true);
  },
};
