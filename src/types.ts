export type UserRole = 'CUSTOMER' | 'STAFF' | 'ADMIN';

export type OrderStatus =
  | 'PLACED'
  | 'PREPARING'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentMethod = 'CARD' | 'UPI' | 'WALLET' | 'COD';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  restaurantId?: number | null;
  restaurantName?: string | null;
  phone: string;
  createdAt: string;
}

export interface Address {
  id: number;
  userId: number;
  label: string;
  line1: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
}

export interface Cuisine {
  id: number;
  name: string;
  slug: string;
  description: string;
}

export interface Restaurant {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  location: string;
  rating: number;
  reviewCount: number;
  deliveryTimeMin: number;
  deliveryFee: number;
  minOrder: number;
  isOpen: boolean;
  coverImage: string | null;
  emblemCode: string;
  accentHex: string;
  cuisines: Cuisine[];
  previewItems?: Array<{ id: number; name: string; price: number; isVeg: boolean }>;
  createdAt: string;
}

export interface MenuItem {
  id: number;
  restaurantId: number;
  cuisineId: number;
  cuisineName?: string;
  name: string;
  description: string;
  price: number;
  isVeg: boolean;
  isAvailable: boolean;
  isBestseller: boolean;
  calories: number;
  prepTimeMin: number;
  customizationOptions: string[];
  createdAt: string;
}

export interface CartItem {
  id: number;
  cartId: number;
  menuItemId: number;
  quantity: number;
  customizations: string[];
  specialInstructions: string;
  restaurantId?: number;
  restaurantName?: string;
  menuItem: MenuItem;
}

export interface Cart {
  id: number;
  userId: number;
  restaurantId: number | null;
  restaurant: Restaurant | null;
  kitchenCount?: number;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  taxAmount: number;
  totalAmount: number;
  itemCount: number;
  updatedAt: string;
}

export interface OrderItem {
  id: number;
  orderId: number;
  menuItemId: number | null;
  itemNameSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
  customizations: string[];
}

export interface Review {
  id: number;
  orderId: number;
  customerId: number;
  customerName?: string;
  restaurantId: number;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  customerId: number;
  customerName: string;
  restaurantId: number;
  restaurantName: string;
  restaurantImage: string | null;
  restaurantEmblem: string;
  addressId: number;
  addressSummary: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  subtotal: number;
  deliveryFee: number;
  taxAmount: number;
  totalAmount: number;
  deliveryNotes: string;
  items: OrderItem[];
  review: Review | null;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantAnalyticsRow {
  restaurantId: number;
  restaurantName: string;
  location: string;
  rating: number;
  reviewCount: number;
  isOpen: boolean;
  totalOrders: number;
  totalRevenue: number;
  avgOrderValue: number;
  activeOrders: number;
  popularCuisines: string[];
  sparkline: number[];
}

export interface CuisinePopularityRow {
  cuisineId: number;
  cuisineName: string;
  itemsOrdered: number;
  grossSales: number;
  sharePercent: number;
}

export interface HourlyVolumeRow {
  hour: number;
  label: string;
  totalOrders: number;
  hourlyRevenue: number;
}

export interface TimeSeriesPoint {
  label: string;
  revenue: number;
  orders: number;
}

export interface TopDishRow {
  menuItemId: number;
  name: string;
  restaurantName: string;
  cuisineName: string;
  isVeg: boolean;
  isAvailable: boolean;
  unitsSold: number;
  revenue: number;
}

export interface AnalyticsPayload {
  kpis: {
    totalRevenue: number;
    revenueTrendPct: number;
    activeOrders: number;
    activeTrendPct: number;
    avgOrderValue: number;
    aovTrendPct: number;
    avgSatisfaction: number;
    satisfactionTrendPct: number;
  };
  timeSeries: {
    daily: TimeSeriesPoint[];
    weekly: TimeSeriesPoint[];
    monthly: TimeSeriesPoint[];
  };
  cuisinePopularity: CuisinePopularityRow[];
  hourlyVolume: HourlyVolumeRow[];
  restaurantAnalytics: RestaurantAnalyticsRow[];
  topDishes: TopDishRow[];
}

export interface DatabaseArtifacts {
  erDiagram: string;
  schemaSql: string;
  seedSql: string;
  tableCounts: Record<string, number>;
}
