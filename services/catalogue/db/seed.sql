INSERT INTO products (id, name, price, description, stock, created_at, updated_at)
VALUES
    (1, 'Laptop Pro 14', 1299.99, 'Ordinateur portable professionnel léger et puissant.', 12, '2026-01-15T10:00:00Z', '2026-01-15T10:00:00Z'),
    (2, 'Casque audio Nova', 89.90, 'Casque sans fil avec réduction active du bruit.', 35, '2026-01-16T10:30:00Z', '2026-01-16T10:30:00Z'),
    (3, 'Hub USB-C', 39.50, 'Hub multiports avec HDMI et USB 3.0.', 50, '2026-01-17T14:15:00Z', '2026-01-17T14:15:00Z'),
    (4, 'Montre connectée Pulse', 149.00, 'Suivi quotidien de l’activité, du sommeil et des notifications.', 18, '2026-01-18T09:00:00Z', '2026-01-18T09:00:00Z'),
    (5, 'Sac à dos Urban', 74.90, 'Sac à dos résistant avec compartiment ordinateur.', 24, '2026-01-19T11:45:00Z', '2026-01-19T11:45:00Z'),
    (6, 'Clavier mécanique Air', 119.00, 'Clavier compact silencieux pour un espace de travail élégant.', 20, '2026-01-20T16:20:00Z', '2026-01-20T16:20:00Z')
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    price = EXCLUDED.price,
    description = EXCLUDED.description,
    stock = EXCLUDED.stock,
    updated_at = CURRENT_TIMESTAMP;

SELECT setval(
    pg_get_serial_sequence('products', 'id'),
    COALESCE((SELECT MAX(id) FROM products), 1),
    true
);
