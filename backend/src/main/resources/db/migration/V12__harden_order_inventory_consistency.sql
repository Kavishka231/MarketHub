ALTER TABLE products
    ADD COLUMN version BIGINT NOT NULL DEFAULT 0;

ALTER TABLE orders
    ADD CONSTRAINT chk_orders_status
        CHECK (status IN ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'));

ALTER TABLE orders
    ADD CONSTRAINT chk_orders_payment_method
        CHECK (payment_method IN ('CASH_ON_DELIVERY'));

ALTER TABLE orders
    ADD CONSTRAINT chk_orders_total
        CHECK (total = subtotal + delivery_fee);

ALTER TABLE order_items
    ADD CONSTRAINT chk_order_items_status
        CHECK (status IN ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'));

ALTER TABLE order_items
    ADD CONSTRAINT chk_order_items_subtotal
        CHECK (subtotal = unit_price * quantity);
