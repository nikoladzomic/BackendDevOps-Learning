CREATE TABLE users (
  id bigint NOT NULL AUTO_INCREMENT,
  created_at datetime(6) DEFAULT NULL,
  email varchar(255) NOT NULL,
  email_verified bit(1) NOT NULL,
  enabled bit(1) DEFAULT NULL,
  failed_login_attempts int NOT NULL,
  first_name varchar(255) NOT NULL,
  last_name varchar(255) NOT NULL,
  locked_until datetime(6) DEFAULT NULL,
  password varchar(255) NOT NULL,
  updated_at datetime(6) DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE roles (
  id bigint NOT NULL AUTO_INCREMENT,
  name varchar(255) NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_roles (
  user_id bigint NOT NULL,
  role_id bigint NOT NULL,
  PRIMARY KEY (user_id, role_id),
  KEY idx_user_roles_role (role_id),
  CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles (id),
  CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE categories (
  id bigint NOT NULL AUTO_INCREMENT,
  active bit(1) NOT NULL,
  description varchar(500) DEFAULT NULL,
  name varchar(255) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_categories_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE products (
  id bigint NOT NULL AUTO_INCREMENT,
  active bit(1) NOT NULL,
  created_at datetime(6) NOT NULL,
  description varchar(2000) DEFAULT NULL,
  image_url varchar(255) DEFAULT NULL,
  name varchar(255) NOT NULL,
  price decimal(10,2) NOT NULL,
  stock int NOT NULL,
  updated_at datetime(6) DEFAULT NULL,
  category_id bigint DEFAULT NULL,
  PRIMARY KEY (id),
  KEY products_category_idx (category_id),
  KEY products_active_idx (active),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE carts (
  id bigint NOT NULL AUTO_INCREMENT,
  created_at datetime(6) NOT NULL,
  updated_at datetime(6) DEFAULT NULL,
  user_id bigint NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_carts_user (user_id),
  CONSTRAINT fk_carts_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE cart_items (
  id bigint NOT NULL AUTO_INCREMENT,
  quantity int NOT NULL,
  cart_id bigint NOT NULL,
  product_id bigint NOT NULL,
  PRIMARY KEY (id),
  KEY idx_cart_items_cart (cart_id),
  KEY idx_cart_items_product (product_id),
  CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id) REFERENCES carts (id),
  CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id) REFERENCES products (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE orders (
  id bigint NOT NULL AUTO_INCREMENT,
  created_at datetime(6) NOT NULL,
  status enum('CANCELLED','CONFIRMED','DELIVERED','PENDING','SHIPPED') NOT NULL,
  total_price decimal(10,2) NOT NULL,
  updated_at datetime(6) DEFAULT NULL,
  user_id bigint NOT NULL,
  PRIMARY KEY (id),
  KEY orders_user_idx (user_id),
  KEY orders_status_idx (status),
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE order_items (
  id bigint NOT NULL AUTO_INCREMENT,
  product_id bigint NOT NULL,
  product_name varchar(255) NOT NULL,
  quantity int NOT NULL,
  subtotal decimal(10,2) NOT NULL,
  unit_price decimal(10,2) NOT NULL,
  order_id bigint NOT NULL,
  PRIMARY KEY (id),
  KEY idx_order_items_order (order_id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE password_reset_tokens (
  id bigint NOT NULL AUTO_INCREMENT,
  expiry_date datetime(6) NOT NULL,
  token varchar(255) NOT NULL,
  used bit(1) NOT NULL,
  user_id bigint NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_password_reset_token (token),
  KEY idx_password_reset_user (user_id),
  CONSTRAINT fk_password_reset_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE refresh_tokens (
  id bigint NOT NULL AUTO_INCREMENT,
  created_at datetime(6) DEFAULT NULL,
  device_info varchar(500) DEFAULT NULL,
  expiry_date datetime(6) DEFAULT NULL,
  revoked bit(1) NOT NULL,
  token varchar(255) NOT NULL,
  user_id bigint NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_refresh_tokens_token (token),
  KEY refresh_tokens_idx (token),
  KEY idx_refresh_tokens_user (user_id),
  CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE verification_tokens (
  id bigint NOT NULL AUTO_INCREMENT,
  expiry_date datetime(6) NOT NULL,
  token varchar(255) NOT NULL,
  user_id bigint NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_verification_token (token),
  UNIQUE KEY uk_verification_user (user_id),
  CONSTRAINT fk_verification_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE audit_log (
  id bigint NOT NULL AUTO_INCREMENT,
  action varchar(255) NOT NULL,
  created_at datetime(6) NOT NULL,
  details varchar(1000) DEFAULT NULL,
  performed_by varchar(255) NOT NULL,
  resource_id varchar(255) DEFAULT NULL,
  resource_type varchar(255) DEFAULT NULL,
  PRIMARY KEY (id),
  KEY audit_logs_user_idx (performed_by),
  KEY audit_logs_created_idx (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;