INSERT INTO orders (id, user_id, total_amount, status, created_at)
VALUES (1, 'user1', 1329.49, 'pending', '2026-01-20T09:00:00Z')
ON CONFLICT (id) DO UPDATE SET
    user_id = EXCLUDED.user_id,
    total_amount = EXCLUDED.total_amount,
    status = EXCLUDED.status,
    created_at = EXCLUDED.created_at;

INSERT INTO order_items (order_id, product_id, name, quantity, unit_price)
VALUES
    (1, 1, 'Laptop Pro 14', 1, 1299.99),
    (1, 3, 'Hub USB-C', 1, 29.50)
ON CONFLICT DO NOTHING;

SELECT setval(pg_get_serial_sequence('orders', 'id'), COALESCE((SELECT MAX(id) FROM orders), 1), true);
SELECT setval(pg_get_serial_sequence('order_items', 'id'), COALESCE((SELECT MAX(id) FROM order_items), 1), true);
