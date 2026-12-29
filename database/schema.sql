-- =============================================================================
-- AuraEats — Complete 3NF Normalized PostgreSQL Schema
-- =============================================================================
-- Demonstrates:
--   • Strict 3rd Normal Form (3NF) relational modeling
--   • Primary Keys, Foreign Keys, CHECK, UNIQUE, and explicit ON DELETE rules
--   • B-Tree Indexes on high-frequency lookup & analytics columns
--   • Automatic Rating Trigger (INSERT / UPDATE / DELETE on reviews)
--   • Analytical SQL Views (v_restaurant_analytics, v_cuisine_popularity, v_hourly_order_volume)
--   • ACID Transactional Order Placement Procedure (sp_place_order)
-- =============================================================================

BEGIN;

-- Clean re-runnable types
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('CUSTOMER', 'STAFF', 'ADMIN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE order_status AS ENUM (
    'PLACED',
    'PREPARING',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_method AS ENUM ('CARD', 'UPI', 'WALLET', 'COD');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- -----------------------------------------------------------------------------
-- 1. USERS (Role-Based Access Control: CUSTOMER, STAFF, ADMIN)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  full_name      VARCHAR(120) NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email          VARCHAR(255) NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  role           user_role NOT NULL DEFAULT 'CUSTOMER',
  phone          VARCHAR(32),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 2. ADDRESSES (Multiple saved delivery addresses per customer)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS addresses (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label          VARCHAR(60) NOT NULL,
  line1          VARCHAR(255) NOT NULL,
  city           VARCHAR(100) NOT NULL,
  postal_code    VARCHAR(20) NOT NULL,
  is_default     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_user_address_label UNIQUE (user_id, label)
);

-- -----------------------------------------------------------------------------
-- 3. RESTAURANTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS restaurants (
  id                 SERIAL PRIMARY KEY,
  slug               VARCHAR(100) NOT NULL UNIQUE,
  name               VARCHAR(140) NOT NULL,
  tagline            VARCHAR(220) NOT NULL,
  location           VARCHAR(160) NOT NULL,
  rating             NUMERIC(3, 2) NOT NULL DEFAULT 0.00 CHECK (rating >= 0 AND rating <= 5),
  review_count       INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  delivery_time_min  INTEGER NOT NULL CHECK (delivery_time_min BETWEEN 10 AND 120),
  delivery_fee       NUMERIC(8, 2) NOT NULL DEFAULT 0.00 CHECK (delivery_fee >= 0),
  min_order          NUMERIC(8, 2) NOT NULL DEFAULT 0.00 CHECK (min_order >= 0),
  is_open            BOOLEAN NOT NULL DEFAULT TRUE,
  cover_image        TEXT,
  emblem_code        VARCHAR(6) NOT NULL,
  accent_hex         VARCHAR(7) NOT NULL DEFAULT '#1B4332',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 4. CUISINES (Normalized lookup table)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cuisines (
  id             SERIAL PRIMARY KEY,
  name           VARCHAR(80) NOT NULL UNIQUE,
  slug           VARCHAR(80) NOT NULL UNIQUE,
  description    TEXT NOT NULL
);

-- -----------------------------------------------------------------------------
-- 5. RESTAURANT_CUISINES (Many-to-Many Junction Table)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS restaurant_cuisines (
  restaurant_id  INTEGER NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  cuisine_id     INTEGER NOT NULL REFERENCES cuisines(id) ON DELETE RESTRICT,
  PRIMARY KEY (restaurant_id, cuisine_id)
);

-- -----------------------------------------------------------------------------
-- 6. MENU_ITEMS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS menu_items (
  id             SERIAL PRIMARY KEY,
  restaurant_id  INTEGER NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  cuisine_id     INTEGER NOT NULL REFERENCES cuisines(id) ON DELETE RESTRICT,
  name           VARCHAR(160) NOT NULL,
  description    TEXT NOT NULL,
  price          NUMERIC(10, 2) NOT NULL CHECK (price > 0),
  is_veg         BOOLEAN NOT NULL DEFAULT FALSE,
  is_available   BOOLEAN NOT NULL DEFAULT TRUE,
  is_bestseller  BOOLEAN NOT NULL DEFAULT FALSE,
  calories       INTEGER CHECK (calories IS NULL OR calories > 0),
  prep_time_min  INTEGER NOT NULL DEFAULT 15 CHECK (prep_time_min BETWEEN 5 AND 90),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_restaurant_item_name UNIQUE (restaurant_id, name)
);

-- -----------------------------------------------------------------------------
-- 7. CARTS & CART_ITEMS (Persistent server-side shopping cart)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS carts (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  restaurant_id  INTEGER REFERENCES restaurants(id) ON DELETE SET NULL,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cart_items (
  id                    SERIAL PRIMARY KEY,
  cart_id               INTEGER NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  menu_item_id          INTEGER NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  quantity              INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 25),
  customizations        JSONB NOT NULL DEFAULT '[]'::jsonb,
  special_instructions  TEXT NOT NULL DEFAULT '',
  CONSTRAINT uq_cart_menu_item UNIQUE (cart_id, menu_item_id)
);

-- -----------------------------------------------------------------------------
-- 8. ORDERS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id              SERIAL PRIMARY KEY,
  order_number    VARCHAR(32) NOT NULL UNIQUE,
  customer_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  restaurant_id   INTEGER NOT NULL REFERENCES restaurants(id) ON DELETE RESTRICT,
  address_id      INTEGER NOT NULL REFERENCES addresses(id) ON DELETE RESTRICT,
  status          order_status NOT NULL DEFAULT 'PLACED',
  payment_method  payment_method NOT NULL DEFAULT 'CARD',
  subtotal        NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
  delivery_fee    NUMERIC(8, 2) NOT NULL CHECK (delivery_fee >= 0),
  tax_amount      NUMERIC(10, 2) NOT NULL CHECK (tax_amount >= 0),
  total_amount    NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
  delivery_notes  TEXT NOT NULL DEFAULT '',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_order_total_integrity CHECK (
    total_amount = ROUND(subtotal + delivery_fee + tax_amount, 2)
  )
);

-- -----------------------------------------------------------------------------
-- 9. ORDER_ITEMS (Historical price & title snapshot)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS order_items (
  id                   SERIAL PRIMARY KEY,
  order_id             INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id         INTEGER REFERENCES menu_items(id) ON DELETE SET NULL,
  item_name_snapshot   VARCHAR(160) NOT NULL,
  unit_price_snapshot  NUMERIC(10, 2) NOT NULL CHECK (unit_price_snapshot > 0),
  quantity             INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 25),
  customizations       JSONB NOT NULL DEFAULT '[]'::jsonb
);

-- -----------------------------------------------------------------------------
-- 10. REVIEWS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reviews (
  id             SERIAL PRIMARY KEY,
  order_id       INTEGER NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  customer_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  restaurant_id  INTEGER NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  rating         INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment        TEXT NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- B-TREE INDEXES (Performance Tuning)
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant_id ON menu_items USING btree (restaurant_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_cuisine_id    ON menu_items USING btree (cuisine_id);
CREATE INDEX IF NOT EXISTS idx_orders_status            ON orders USING btree (status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at        ON orders USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id       ON orders USING btree (customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant_id     ON orders USING btree (restaurant_id);
CREATE INDEX IF NOT EXISTS idx_reviews_restaurant_id    ON reviews USING btree (restaurant_id);

-- =============================================================================
-- DATABASE TRIGGER: Auto-recalculate restaurant rating on reviews mutation
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_update_restaurant_rating()
RETURNS TRIGGER AS $$
DECLARE
  v_restaurant_id INTEGER;
BEGIN
  v_restaurant_id := COALESCE(NEW.restaurant_id, OLD.restaurant_id);

  UPDATE restaurants r
  SET
    rating = COALESCE((
      SELECT ROUND(AVG(rv.rating)::numeric, 2)
      FROM reviews rv
      WHERE rv.restaurant_id = v_restaurant_id
    ), 0.00),
    review_count = (
      SELECT COUNT(*)
      FROM reviews rv
      WHERE rv.restaurant_id = v_restaurant_id
    )
  WHERE r.id = v_restaurant_id;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_reviews_update_restaurant_rating ON reviews;
CREATE TRIGGER trg_reviews_update_restaurant_rating
AFTER INSERT OR UPDATE OR DELETE ON reviews
FOR EACH ROW
EXECUTE FUNCTION fn_update_restaurant_rating();

-- =============================================================================
-- SQL VIEWS (Analytics Layer)
-- =============================================================================
CREATE OR REPLACE VIEW v_restaurant_analytics AS
SELECT
  r.id AS restaurant_id,
  r.name AS restaurant_name,
  r.location,
  r.rating,
  r.review_count,
  r.is_open,
  COUNT(DISTINCT o.id) FILTER (WHERE o.status <> 'CANCELLED') AS total_orders,
  COALESCE(SUM(o.total_amount) FILTER (WHERE o.status <> 'CANCELLED'), 0.00) AS total_revenue,
  COALESCE(ROUND(AVG(o.total_amount) FILTER (WHERE o.status <> 'CANCELLED'), 2), 0.00) AS avg_order_value,
  COUNT(DISTINCT o.id) FILTER (WHERE o.status IN ('PLACED', 'PREPARING', 'OUT_FOR_DELIVERY')) AS active_orders,
  (
    SELECT ARRAY_AGG(c.name ORDER BY c.name)
    FROM restaurant_cuisines rc
    JOIN cuisines c ON c.id = rc.cuisine_id
    WHERE rc.restaurant_id = r.id
  ) AS popular_cuisines
FROM restaurants r
LEFT JOIN orders o ON o.restaurant_id = r.id
GROUP BY r.id, r.name, r.location, r.rating, r.review_count, r.is_open;

CREATE OR REPLACE VIEW v_cuisine_popularity AS
SELECT
  c.id AS cuisine_id,
  c.name AS cuisine_name,
  COUNT(oi.id) AS items_ordered,
  COALESCE(SUM(oi.unit_price_snapshot * oi.quantity), 0.00) AS gross_sales
FROM cuisines c
LEFT JOIN menu_items mi ON mi.cuisine_id = c.id
LEFT JOIN order_items oi ON oi.menu_item_id = mi.id
LEFT JOIN orders o ON o.id = oi.order_id AND o.status <> 'CANCELLED'
GROUP BY c.id, c.name
ORDER BY gross_sales DESC;

CREATE OR REPLACE VIEW v_hourly_order_volume AS
SELECT
  EXTRACT(HOUR FROM created_at)::int AS order_hour,
  COUNT(*)::int AS total_orders,
  COALESCE(SUM(total_amount), 0.00) AS hourly_revenue
FROM orders
WHERE status <> 'CANCELLED'
GROUP BY order_hour
ORDER BY order_hour;

-- =============================================================================
-- ACID TRANSACTIONAL PROCEDURE: Place Order (carts -> orders -> order_items -> clear)
-- =============================================================================
CREATE OR REPLACE PROCEDURE sp_place_order(
  IN  p_customer_id     INTEGER,
  IN  p_address_id      INTEGER,
  IN  p_payment_method  payment_method,
  IN  p_delivery_notes  TEXT,
  OUT p_order_id        INTEGER
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_cart_id        INTEGER;
  v_restaurant_id  INTEGER;
  v_delivery_fee   NUMERIC(8, 2);
  v_subtotal       NUMERIC(10, 2);
  v_tax_amount     NUMERIC(10, 2);
  v_total_amount   NUMERIC(10, 2);
  v_order_number   VARCHAR(32);
BEGIN
  -- 1. Lock customer cart row for update
  SELECT id, restaurant_id
  INTO v_cart_id, v_restaurant_id
  FROM carts
  WHERE user_id = p_customer_id
  FOR UPDATE;

  IF v_cart_id IS NULL OR v_restaurant_id IS NULL THEN
    RAISE EXCEPTION 'Cart is empty for customer %', p_customer_id;
  END IF;

  -- 2. Verify restaurant is open and address belongs to customer
  SELECT delivery_fee INTO v_delivery_fee
  FROM restaurants
  WHERE id = v_restaurant_id AND is_open = TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Restaurant is currently closed';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM addresses WHERE id = p_address_id AND user_id = p_customer_id
  ) THEN
    RAISE EXCEPTION 'Delivery address does not belong to customer';
  END IF;

  -- 3. Calculate subtotal strictly from current authoritative menu_items prices
  SELECT COALESCE(SUM(mi.price * ci.quantity), 0.00)
  INTO v_subtotal
  FROM cart_items ci
  JOIN menu_items mi ON mi.id = ci.menu_item_id
  WHERE ci.cart_id = v_cart_id AND mi.is_available = TRUE;

  IF v_subtotal <= 0 THEN
    RAISE EXCEPTION 'No available items remain in cart';
  END IF;

  v_tax_amount   := ROUND(v_subtotal * 0.08, 2);
  v_total_amount := ROUND(v_subtotal + v_delivery_fee + v_tax_amount, 2);
  v_order_number := 'AE-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(nextval('orders_id_seq')::text, 4, '0');

  -- 4. Insert order header
  INSERT INTO orders (
    order_number, customer_id, restaurant_id, address_id,
    status, payment_method, subtotal, delivery_fee, tax_amount, total_amount, delivery_notes
  ) VALUES (
    v_order_number, p_customer_id, v_restaurant_id, p_address_id,
    'PLACED', p_payment_method, v_subtotal, v_delivery_fee, v_tax_amount, v_total_amount, COALESCE(p_delivery_notes, '')
  )
  RETURNING id INTO p_order_id;

  -- 5. Snapshot line items into order_items
  INSERT INTO order_items (
    order_id, menu_item_id, item_name_snapshot, unit_price_snapshot, quantity, customizations
  )
  SELECT
    p_order_id, mi.id, mi.name, mi.price, ci.quantity, ci.customizations
  FROM cart_items ci
  JOIN menu_items mi ON mi.id = ci.menu_item_id
  WHERE ci.cart_id = v_cart_id;

  -- 6. Clear cart atomically
  DELETE FROM cart_items WHERE cart_id = v_cart_id;
  UPDATE carts SET restaurant_id = NULL, updated_at = NOW() WHERE id = v_cart_id;
EXCEPTION
  WHEN OTHERS THEN
    RAISE; -- Triggers implicit transaction ROLLBACK in caller
END;
$$;

COMMIT;
