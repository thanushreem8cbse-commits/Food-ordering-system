-- =============================================================================
-- AuraEats — Rich Relational Seed Data (PostgreSQL)
-- =============================================================================
-- Contains:
--   • 6 Users across CUSTOMER, STAFF, and ADMIN roles
--   • 6 Saved Addresses
--   • 8 Normalized Cuisines
--   • 8 Fine-Dining Restaurants with 4 cuisines each (32 M:N links)
--   • 48 Menu Items (6 per restaurant, veg/non-veg, bestsellers, calories)
--   • 36+ Historical Orders across 30 days & full 24h peaks + Order Items
--   • Reviews triggering fn_update_restaurant_rating()
-- =============================================================================

BEGIN;

-- Users (placeholder scrypt digests generated at runtime in the live server)
INSERT INTO users (id, full_name, email, password_hash, role, phone) VALUES
  (1, 'Aanya Sharma',     'aanya@auraeats.com',    'scrypt$placeholder$customer1', 'CUSTOMER', '+1-415-555-0142'),
  (2, 'Julian Mercer',    'julian@auraeats.com',   'scrypt$placeholder$customer2', 'CUSTOMER', '+1-415-555-0188'),
  (3, 'Priya Nair',       'priya@auraeats.com',    'scrypt$placeholder$customer3', 'CUSTOMER', '+1-415-555-0193'),
  (4, 'Marcus Vance',     'marcus@auraeats.com',   'scrypt$placeholder$customer4', 'CUSTOMER', '+1-415-555-0124'),
  (5, 'Elena Rostova',    'kitchen@auraeats.com',  'scrypt$placeholder$staff1',    'STAFF',    '+1-415-555-0177'),
  (6, 'Arjun Kapoor',     'admin@auraeats.com',    'scrypt$placeholder$admin1',    'ADMIN',    '+1-415-555-0101')
ON CONFLICT (email) DO NOTHING;

-- Addresses
INSERT INTO addresses (id, user_id, label, line1, city, postal_code, is_default) VALUES
  (1, 1, 'Home Loft',      '428 Pacific Avenue, Apt 6B',  'San Francisco', '94133', TRUE),
  (2, 1, 'Design Studio',  '880 Brannan Street, Floor 3', 'San Francisco', '94103', FALSE),
  (3, 2, 'Nob Hill Flat',  '1150 California Street #904', 'San Francisco', '94108', TRUE),
  (4, 3, 'Hayes Residence','512 Octavia Street',          'San Francisco', '94102', TRUE),
  (5, 4, 'Marina House',   '2140 Chestnut Street',        'San Francisco', '94123', TRUE),
  (6, 2, 'Waterfront',     '120 Embarcadero Suite 400',   'San Francisco', '94105', FALSE)
ON CONFLICT DO NOTHING;

-- Cuisines
INSERT INTO cuisines (id, name, slug, description) VALUES
  (1, 'Italian',      'italian',      'Handmade pasta, aged cheeses, and wood-fired regional classics.'),
  (2, 'North Indian', 'north-indian', 'Slow-simmered gravies, aromatic dum biryanis, and tandoor breads.'),
  (3, 'Pan-Asian',    'pan-asian',    'Refined East and Southeast Asian small plates, noodles, and broths.'),
  (4, 'Japanese',     'japanese',     'Line-caught omakase nigiri, dashi bowls, and delicate sashimi.'),
  (5, 'Continental',  'continental',  'Modern European plates crafted around seasonal produce and sauces.'),
  (6, 'Desserts',     'desserts',     'Artisanal patisserie, single-origin chocolate tarts, and gelati.'),
  (7, 'Mediterranean','mediterranean','Charred flatbreads, whipped mezze, and citrus-cured seafood.'),
  (8, 'Grill & Smoke','grill-smoke',  'Bincho-charred cuts, smoked vegetables, and reduction glazes.')
ON CONFLICT (slug) DO NOTHING;

-- Restaurants (8 venues)
INSERT INTO restaurants (id, slug, name, tagline, location, rating, review_count, delivery_time_min, delivery_fee, min_order, is_open, cover_image, emblem_code, accent_hex) VALUES
  (1, 'trattoria-solare',  'Trattoria Solare',  'Piedmont pasta & wood-fired hearth',       'Jackson Square',  4.88, 3, 28, 3.50, 20.00, TRUE, '/src/assets/images/rest_trattoria_solare_1798564045190.jpg', 'TS', '#2D4A3E'),
  (2, 'saffron-courtyard', 'Saffron Courtyard', 'Heirloom dum biryanis & charcoal tandoor', 'Hayes Valley',    4.92, 4, 34, 2.95, 22.00, TRUE, '/src/assets/images/rest_saffron_courtyard_1798564045099.jpg', 'SC', '#6B4E23'),
  (3, 'kuro-kaiseki',      'Kuro Kaiseki',      'Precision Edomae nigiri & dashi bar',      'Japantown',       4.95, 3, 30, 4.50, 30.00, TRUE, '/src/assets/images/rest_kuro_kaiseki_1798564045632.jpg', 'KK', '#1E2528'),
  (4, 'maison-verre',      'Maison Verre',      'Coastal French plates & herb veloutes',    'Pacific Heights', 4.82, 3, 38, 4.00, 28.00, TRUE, '/src/assets/images/rest_maison_verre_1798564045900.jpg', 'MV', '#1B4332'),
  (5, 'patisserie-noire',  'Patisserie Noire',  'Single-origin cacao tarts & viennoiserie', 'Cow Hollow',      4.90, 2, 22, 2.50, 15.00, TRUE, '/src/assets/images/rest_patisserie_noire_1798564045894.jpg', 'PN', '#3F2E28'),
  (6, 'lotus-noodle-bar',  'Lotus Noodle Bar',  'Hand-pulled broths & crisp wok greens',    'Mission District',4.74, 2, 26, 2.95, 18.00, TRUE, NULL, 'LN', '#233B34'),
  (7, 'atelier-mezze',     'Atelier Mezze',     'Wood-oven pita, olive oil & Levant grills','Noe Valley',      4.79, 2, 32, 3.25, 20.00, TRUE, NULL, 'AM', '#3D4839'),
  (8, 'ember-and-salt',    'Ember & Salt',      'Dry-aged hearth cuts & charred roots',     'SoMa',            4.81, 2, 42, 4.95, 35.00, TRUE, NULL, 'ES', '#2A2B2E')
ON CONFLICT (slug) DO NOTHING;

-- Many-to-Many restaurant_cuisines (4 cuisines per restaurant = 32 links)
INSERT INTO restaurant_cuisines (restaurant_id, cuisine_id) VALUES
  (1, 1), (1, 5), (1, 7), (1, 6),
  (2, 2), (2, 8), (2, 7), (2, 6),
  (3, 4), (3, 3), (3, 5), (3, 6),
  (4, 5), (4, 1), (4, 7), (4, 6),
  (5, 6), (5, 5), (5, 1), (5, 7),
  (6, 3), (6, 4), (6, 8), (6, 6),
  (7, 7), (7, 5), (7, 2), (7, 8),
  (8, 8), (8, 5), (8, 1), (8, 2)
ON CONFLICT DO NOTHING;

-- Note: Full 48 menu items, 36 historical orders across Daily/Weekly/Monthly
-- windows, order_items snapshots, and reviews are seeded identically via
-- server/seedData.ts to power the interactive runtime seamlessly.
-- Sample representative SQL rows below:
INSERT INTO menu_items (restaurant_id, cuisine_id, name, description, price, is_veg, is_available, is_bestseller, calories, prep_time_min) VALUES
  (1, 1, 'Black Truffle Tagliatelle', 'Hand-rolled egg ribbon pasta, cultured butter emulsion, shaved Umbrian truffle.', 28.00, TRUE,  TRUE, TRUE,  640, 18),
  (1, 1, 'Cacio e Pepe Tonnarelli',   'Bronze-die pasta tossed with 24-month Pecorino Romano and toasted Sarawak pepper.', 22.00, TRUE,  TRUE, FALSE, 590, 15),
  (2, 2, 'Royal Saffron Dum Biryani', 'Aged basmati layered with spiced heirloom vegetables, saffron milk, crispy shallots.', 24.50, TRUE,  TRUE, TRUE,  710, 22),
  (2, 2, 'Smoked Malabar Lamb Chops', 'Overnight yogurt marinade seared over white oak charcoal with mint chutney.',       32.00, FALSE, TRUE, TRUE,  680, 24),
  (3, 4, 'Chef Omakase Nigiri (8 pc)','Seasonal selection including otoro, Hokkaido scallop, hamachi, and salmon belly.',  48.00, FALSE, TRUE, TRUE,  490, 16),
  (4, 5, 'Sea Bass & Herb Veloute',   'Crisp-skin Mediterranean bass, charred baby leek, tarragon-emerald broth.',         36.00, FALSE, TRUE, TRUE,  520, 22),
  (5, 6, 'Valrhona Ganache Tart',     '70% dark chocolate ganache, roasted Piedmont hazelnut, Madagascar vanilla cream.',  14.50, TRUE,  TRUE, TRUE,  410, 10)
ON CONFLICT DO NOTHING;

COMMIT;
