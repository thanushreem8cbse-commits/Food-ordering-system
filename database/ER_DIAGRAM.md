# AuraEats — 3NF Relational ER Diagram & DBMS Architecture

## Entity-Relationship Diagram (Mermaid.js)

```mermaid
erDiagram
    USERS ||--o{ ADDRESSES : saves
    USERS ||--o| CARTS : owns
    USERS ||--o{ ORDERS : places
    USERS ||--o{ REVIEWS : writes

    RESTAURANTS ||--o{ RESTAURANT_CUISINES : offers
    CUISINES ||--o{ RESTAURANT_CUISINES : categorizes

    RESTAURANTS ||--o{ MENU_ITEMS : serves
    CUISINES ||--o{ MENU_ITEMS : classifies

    CARTS ||--o{ CART_ITEMS : contains
    MENU_ITEMS ||--o{ CART_ITEMS : selected_as

    RESTAURANTS ||--o{ ORDERS : fulfills
    ADDRESSES ||--o{ ORDERS : delivers_to

    ORDERS ||--|{ ORDER_ITEMS : snapshots
    MENU_ITEMS ||--o{ ORDER_ITEMS : references

    RESTAURANTS ||--o{ REVIEWS : rated_by
    ORDERS ||--o| REVIEWS : reviewed_for

    USERS {
        int id PK
        varchar full_name
        varchar email UK
        varchar password_hash
        user_role role
        varchar phone
        timestamptz created_at
    }

    ADDRESSES {
        int id PK
        int user_id FK
        varchar label
        varchar line1
        varchar city
        varchar postal_code
        boolean is_default
    }

    RESTAURANTS {
        int id PK
        varchar slug UK
        varchar name
        text tagline
        varchar location
        numeric rating
        int review_count
        int delivery_time_min
        numeric delivery_fee
        numeric min_order
        boolean is_open
        varchar cover_image
        varchar emblem_code
        timestamptz created_at
    }

    CUISINES {
        int id PK
        varchar name UK
        varchar slug UK
        text description
    }

    RESTAURANT_CUISINES {
        int restaurant_id PK, FK
        int cuisine_id PK, FK
    }

    MENU_ITEMS {
        int id PK
        int restaurant_id FK
        int cuisine_id FK
        varchar name
        text description
        numeric price
        boolean is_veg
        boolean is_available
        boolean is_bestseller
        int calories
        int prep_time_min
        timestamptz created_at
    }

    CARTS {
        int id PK
        int user_id PK_UK, FK
        int restaurant_id FK
        timestamptz updated_at
    }

    CART_ITEMS {
        int id PK
        int cart_id FK
        int menu_item_id FK
        int quantity
        text customizations
        text special_instructions
    }

    ORDERS {
        int id PK
        varchar order_number UK
        int customer_id FK
        int restaurant_id FK
        int address_id FK
        order_status status
        payment_method payment_method
        numeric subtotal
        numeric delivery_fee
        numeric tax_amount
        numeric total_amount
        text delivery_notes
        timestamptz created_at
        timestamptz updated_at
    }

    ORDER_ITEMS {
        int id PK
        int order_id FK
        int menu_item_id FK
        varchar item_name_snapshot
        numeric unit_price_snapshot
        int quantity
        text customizations
    }

    REVIEWS {
        int id PK
        int order_id UK, FK
        int customer_id FK
        int restaurant_id FK
        int rating
        text comment
        timestamptz created_at
    }
```

## Normalization (3NF) Guarantees
1. **1NF**: Atomic column values throughout; customizations normalized cleanly and no repeating item arrays inside `orders` or `carts`.
2. **2NF**: Every non-key attribute in composite-key tables (`restaurant_cuisines`) depends on the full key.
3. **3NF**: Cuisine metadata lives strictly in `cuisines`, delivery addresses strictly in `addresses`, and historical price integrity is protected via explicit snapshot columns (`item_name_snapshot`, `unit_price_snapshot`) inside `order_items`.

## Advanced DBMS Capabilities Implemented
- **ACID Transactions**: Order placement wraps `carts → orders → order_items → clear cart` inside an explicit `BEGIN ... COMMIT` block with full `ROLLBACK` on validation or availability failure.
- **Database Trigger**: `trg_reviews_update_restaurant_rating` recomputes `restaurants.rating` and `restaurants.review_count` on every `INSERT`, `UPDATE`, or `DELETE` on `reviews`.
- **SQL Views**: `v_restaurant_analytics`, `v_cuisine_popularity`, and `v_hourly_order_volume` power the Admin Analytics suite.
- **B-Tree Indexes**: Indexed foreign keys and hot analytical predicates (`menu_items.restaurant_id`, `orders.status`, `orders.created_at`, `reviews.restaurant_id`).
