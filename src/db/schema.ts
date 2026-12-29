import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['CUSTOMER', 'STAFF', 'ADMIN']);

export const orderStatusEnum = pgEnum('order_status', [
  'PLACED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
]);

export const paymentMethodEnum = pgEnum('payment_method', ['CARD', 'UPI', 'WALLET', 'COD']);

// 1. USERS (Simple email/password auth + RBAC role + optional assigned restaurant for STAFF)
export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash'),
    role: userRoleEnum('role').notNull().default('CUSTOMER'),
    restaurantId: integer('restaurant_id').references(() => restaurants.id, {
      onDelete: 'set null',
    }),
    phone: text('phone').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_users_restaurant_id').on(table.restaurantId)]
);

// 2. ADDRESSES
export const addresses = pgTable(
  'addresses',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    line1: text('line1').notNull(),
    city: text('city').notNull(),
    postalCode: text('postal_code').notNull(),
    isDefault: boolean('is_default').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('uq_user_address_label').on(table.userId, table.label),
    index('idx_addresses_user_id').on(table.userId),
  ]
);

// 3. RESTAURANTS
export const restaurants = pgTable('restaurants', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  tagline: text('tagline').notNull(),
  location: text('location').notNull(),
  rating: numeric('rating', { precision: 3, scale: 2 }).notNull().default('0.00'),
  reviewCount: integer('review_count').notNull().default(0),
  deliveryTimeMin: integer('delivery_time_min').notNull(),
  deliveryFee: numeric('delivery_fee', { precision: 8, scale: 2 }).notNull().default('0.00'),
  minOrder: numeric('min_order', { precision: 8, scale: 2 }).notNull().default('0.00'),
  isOpen: boolean('is_open').notNull().default(true),
  coverImage: text('cover_image'),
  emblemCode: text('emblem_code').notNull(),
  accentHex: text('accent_hex').notNull().default('#1B4332'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// 4. CUISINES
export const cuisines = pgTable('cuisines', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull(),
});

// 5. RESTAURANT_CUISINES (M:N Junction)
export const restaurantCuisines = pgTable(
  'restaurant_cuisines',
  {
    restaurantId: integer('restaurant_id')
      .notNull()
      .references(() => restaurants.id, { onDelete: 'cascade' }),
    cuisineId: integer('cuisine_id')
      .notNull()
      .references(() => cuisines.id, { onDelete: 'restrict' }),
  },
  (table) => [primaryKey({ columns: [table.restaurantId, table.cuisineId] })]
);

// 6. MENU_ITEMS
export const menuItems = pgTable(
  'menu_items',
  {
    id: serial('id').primaryKey(),
    restaurantId: integer('restaurant_id')
      .notNull()
      .references(() => restaurants.id, { onDelete: 'cascade' }),
    cuisineId: integer('cuisine_id')
      .notNull()
      .references(() => cuisines.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    description: text('description').notNull(),
    price: numeric('price', { precision: 10, scale: 2 }).notNull(),
    isVeg: boolean('is_veg').notNull().default(false),
    isAvailable: boolean('is_available').notNull().default(true),
    isBestseller: boolean('is_bestseller').notNull().default(false),
    calories: integer('calories').notNull().default(450),
    prepTimeMin: integer('prep_time_min').notNull().default(15),
    customizationOptions: jsonb('customization_options').$type<string[]>().notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_menu_items_restaurant_id').on(table.restaurantId),
    index('idx_menu_items_cuisine_id').on(table.cuisineId),
    uniqueIndex('uq_restaurant_item_name').on(table.restaurantId, table.name),
  ]
);

// 7. CARTS & CART_ITEMS
export const carts = pgTable('carts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  restaurantId: integer('restaurant_id').references(() => restaurants.id, {
    onDelete: 'set null',
  }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const cartItems = pgTable(
  'cart_items',
  {
    id: serial('id').primaryKey(),
    cartId: integer('cart_id')
      .notNull()
      .references(() => carts.id, { onDelete: 'cascade' }),
    menuItemId: integer('menu_item_id')
      .notNull()
      .references(() => menuItems.id, { onDelete: 'cascade' }),
    quantity: integer('quantity').notNull(),
    customizations: jsonb('customizations').$type<string[]>().notNull().default([]),
    specialInstructions: text('special_instructions').notNull().default(''),
  },
  (table) => [uniqueIndex('uq_cart_menu_item').on(table.cartId, table.menuItemId)]
);

// 8. ORDERS
export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    orderNumber: text('order_number').notNull().unique(),
    customerId: integer('customer_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    restaurantId: integer('restaurant_id')
      .notNull()
      .references(() => restaurants.id, { onDelete: 'restrict' }),
    addressId: integer('address_id')
      .notNull()
      .references(() => addresses.id, { onDelete: 'restrict' }),
    status: orderStatusEnum('status').notNull().default('PLACED'),
    paymentMethod: paymentMethodEnum('payment_method').notNull().default('CARD'),
    subtotal: numeric('subtotal', { precision: 10, scale: 2 }).notNull(),
    deliveryFee: numeric('delivery_fee', { precision: 8, scale: 2 }).notNull(),
    taxAmount: numeric('tax_amount', { precision: 10, scale: 2 }).notNull(),
    totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
    deliveryNotes: text('delivery_notes').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_orders_status').on(table.status),
    index('idx_orders_created_at').on(table.createdAt),
    index('idx_orders_customer_id').on(table.customerId),
    index('idx_orders_restaurant_id').on(table.restaurantId),
  ]
);

// 9. ORDER_ITEMS (Historical price & title snapshot)
export const orderItems = pgTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    menuItemId: integer('menu_item_id').references(() => menuItems.id, {
      onDelete: 'set null',
    }),
    itemNameSnapshot: text('item_name_snapshot').notNull(),
    unitPriceSnapshot: numeric('unit_price_snapshot', { precision: 10, scale: 2 }).notNull(),
    quantity: integer('quantity').notNull(),
    customizations: jsonb('customizations').$type<string[]>().notNull().default([]),
  },
  (table) => [index('idx_order_items_order_id').on(table.orderId)]
);

// 10. REVIEWS
export const reviews = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .notNull()
      .unique()
      .references(() => orders.id, { onDelete: 'cascade' }),
    customerId: integer('customer_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    restaurantId: integer('restaurant_id')
      .notNull()
      .references(() => restaurants.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    comment: text('comment').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_reviews_restaurant_id').on(table.restaurantId)]
);
