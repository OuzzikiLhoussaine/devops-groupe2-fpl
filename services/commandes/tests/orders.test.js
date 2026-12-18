const request = require('supertest');

jest.mock('../src/db', () => ({
  connect: jest.fn(),
  query: jest.fn(),
}));

const pool = require('../src/db');
const app = require('../src/app');

const ORDER_BODY = {
  userId: 'user1',
  items: [
    {
      productId: 1,
      name: 'Laptop Pro 14',
      quantity: 1,
      unitPrice: 1299.99,
    },
  ],
  totalAmount: 1299.99,
};

const ORDER_ROW = {
  order_id: 1,
  total_amount: '1299.99',
  status: 'pending',
  created_at: new Date('2026-01-20T09:00:00.000Z'),
  product_id: 1,
  name: 'Laptop Pro 14',
  quantity: 1,
  unit_price: '1299.99',
};

beforeEach(() => {
  pool.connect.mockReset();
  pool.query.mockReset();
});

describe('GET /health', () => {
  test('retourne le statut du service', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', service: 'commandes' });
  });
});

describe('POST /orders', () => {
  test('crée une commande valide avec le statut pending', async () => {
    const client = {
      query: jest.fn()
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({
          rows: [{ id: 1, status: 'pending', created_at: ORDER_ROW.created_at }],
        })
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({}),
      release: jest.fn(),
    };
    pool.connect.mockResolvedValueOnce(client);

    const response = await request(app).post('/orders').send(ORDER_BODY);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      orderId: 1,
      status: 'pending',
      createdAt: '2026-01-20T09:00:00.000Z',
    });
    expect(client.query).toHaveBeenCalledWith('BEGIN');
    expect(client.query).toHaveBeenLastCalledWith('COMMIT');
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  test('retourne 400 si des données sont manquantes', async () => {
    const response = await request(app).post('/orders').send({ userId: 'user1' });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('items');
    expect(pool.connect).not.toHaveBeenCalled();
  });

  test('retourne 400 si un article est invalide', async () => {
    const response = await request(app).post('/orders').send({
      ...ORDER_BODY,
      items: [{ ...ORDER_BODY.items[0], quantity: 0 }],
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('quantity');
    expect(pool.connect).not.toHaveBeenCalled();
  });

  test('retourne 500 si la base est indisponible', async () => {
    pool.connect.mockRejectedValueOnce(new Error('database unavailable'));

    const response = await request(app).post('/orders').send(ORDER_BODY);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Unable to create order' });
  });

  test('annule la transaction si l’insertion échoue', async () => {
    const client = {
      query: jest.fn()
        .mockResolvedValueOnce({})
        .mockRejectedValueOnce(new Error('insert failed'))
        .mockResolvedValueOnce({}),
      release: jest.fn(),
    };
    pool.connect.mockResolvedValueOnce(client);

    const response = await request(app).post('/orders').send(ORDER_BODY);

    expect(response.status).toBe(500);
    expect(client.query).toHaveBeenLastCalledWith('ROLLBACK');
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  test('retourne 400 si le total ne correspond pas aux articles', async () => {
    const response = await request(app).post('/orders').send({
      ...ORDER_BODY,
      totalAmount: 999.99,
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('totalAmount');
    expect(pool.connect).not.toHaveBeenCalled();
  });
});

describe('GET /orders/:userId', () => {
  test('retourne l’historique des commandes', async () => {
    pool.query.mockResolvedValueOnce({ rows: [ORDER_ROW] });

    const response = await request(app).get('/orders/user1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([{
      orderId: 1,
      items: [{
        productId: 1,
        name: 'Laptop Pro 14',
        quantity: 1,
        unitPrice: 1299.99,
      }],
      totalAmount: 1299.99,
      status: 'pending',
      createdAt: '2026-01-20T09:00:00.000Z',
    }]);
  });

  test('retourne 404 si l’utilisateur n’a aucune commande', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const response = await request(app).get('/orders/unknown-user');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'No orders found for this user' });
  });

  test('retourne 500 si la récupération échoue', async () => {
    pool.query.mockRejectedValueOnce(new Error('database unavailable'));

    const response = await request(app).get('/orders/user1');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Unable to retrieve order history' });
  });

  test('retourne 400 si la pagination est invalide', async () => {
    const response = await request(app).get('/orders/user1?page=0');

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('page');
    expect(pool.query).not.toHaveBeenCalled();
  });
});
