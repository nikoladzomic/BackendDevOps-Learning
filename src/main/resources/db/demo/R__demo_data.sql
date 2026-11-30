-- Demo podaci (repeatable, idempotentno). Uključuje se samo preko
-- SPRING_FLYWAY_LOCATIONS=classpath:db/migration,classpath:db/demo

INSERT IGNORE INTO categories (name, description, active) VALUES
('Electronics', 'Phones, laptops and accessories', b'1'),
('Books', 'Technical and fiction books', b'1'),
('Home', 'Everything for your home', b'1');

INSERT INTO products (name, description, price, stock, active, created_at, category_id)
SELECT 'Wireless Headphones', 'Bluetooth over-ear headphones', 79.90, 25, b'1', NOW(6), c.id
FROM categories c WHERE c.name = 'Electronics'
AND NOT EXISTS (SELECT 1 FROM products p WHERE p.name = 'Wireless Headphones');

INSERT INTO products (name, description, price, stock, active, created_at, category_id)
SELECT 'USB-C Charger 65W', 'Fast charger for laptops and phones', 29.90, 40, b'1', NOW(6), c.id
FROM categories c WHERE c.name = 'Electronics'
AND NOT EXISTS (SELECT 1 FROM products p WHERE p.name = 'USB-C Charger 65W');

INSERT INTO products (name, description, price, stock, active, created_at, category_id)
SELECT 'Clean Code', 'A Handbook of Agile Software Craftsmanship', 34.50, 15, b'1', NOW(6), c.id
FROM categories c WHERE c.name = 'Books'
AND NOT EXISTS (SELECT 1 FROM products p WHERE p.name = 'Clean Code');

INSERT INTO products (name, description, price, stock, active, created_at, category_id)
SELECT 'Spring in Action', 'Comprehensive guide to Spring', 44.00, 12, b'1', NOW(6), c.id
FROM categories c WHERE c.name = 'Books'
AND NOT EXISTS (SELECT 1 FROM products p WHERE p.name = 'Spring in Action');

INSERT INTO products (name, description, price, stock, active, created_at, category_id)
SELECT 'Desk Lamp', 'LED desk lamp with dimmer', 19.90, 30, b'1', NOW(6), c.id
FROM categories c WHERE c.name = 'Home'
AND NOT EXISTS (SELECT 1 FROM products p WHERE p.name = 'Desk Lamp');

INSERT INTO products (name, description, price, stock, active, created_at, category_id)
SELECT 'Coffee Mug', 'Ceramic mug, 350 ml', 7.50, 60, b'1', NOW(6), c.id
FROM categories c WHERE c.name = 'Home'
AND NOT EXISTS (SELECT 1 FROM products p WHERE p.name = 'Coffee Mug');