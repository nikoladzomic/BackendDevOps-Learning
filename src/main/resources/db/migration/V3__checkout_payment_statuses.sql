UPDATE orders SET status = 'CONFIRMED' WHERE status IN ('PENDING', 'PAID');

UPDATE orders SET paid_at = COALESCE(updated_at, created_at)
WHERE paid_at IS NULL AND status IN ('CONFIRMED', 'SHIPPED', 'DELIVERED');

ALTER TABLE orders
  MODIFY status enum('CANCELLED','CONFIRMED','DELIVERED','SHIPPED') NOT NULL;