const request = require('supertest');

jest.mock('../src/db', () => ({
  query: jest.fn(),
}));

const pool = require('../src/db');
const app = require('../src/app');

const PRODUCT_ROW = {
  id: 1,
  name: 'Laptop Pro 14',
  price: '1299.99',
  description: 'Ordinateur portable professionnel léger et puissant.',
  stock: 12,
  created_at: new Date('2026-01-15T10:00:00.000Z'),
};

beforeEach(() => {
  pool.query.mockReset();
});

describe('GET /health', () => {
  test('retourne le statut du service', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', service: 'catalogue' });
  });
});

describe('GET /products', () => {
  test('retourne une liste vide avec le statut 200', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const response = await request(app).get('/products');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
    expect(pool.query).toHaveBeenCalledTimes(1);
  });

  test('retourne la liste des produits et convertit les champs', async () => {
    pool.query.mockResolvedValueOnce({ rows: [PRODUCT_ROW] });

    const response = await request(app).get('/products');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      {
        id: 1,
        name: 'Laptop Pro 14',
        price: 1299.99,
        description: 'Ordinateur portable professionnel léger et puissant.',
        stock: 12,
        createdAt: '2026-01-15T10:00:00.000Z',
      },
    ]);
  });

  test('retourne 500 lorsque la base de données échoue', async () => {
    pool.query.mockRejectedValueOnce(new Error('database unavailable'));

    const response = await request(app).get('/products');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Unable to retrieve products' });
  });
});

describe('GET /products/:id', () => {
  test('retourne un produit existant avec le statut 200', async () => {
    pool.query.mockResolvedValueOnce({ rows: [PRODUCT_ROW] });

    const response = await request(app).get('/products/1');

    expect(response.status).toBe(200);
    expect(response.body.id).toBe(1);
    expect(response.body.price).toBe(1299.99);
    expect(response.body.createdAt).toBe('2026-01-15T10:00:00.000Z');
    expect(pool.query).toHaveBeenCalledWith(expect.stringContaining('WHERE id = $1'), [1]);
  });

  test('retourne 404 lorsqu’un produit n’existe pas', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const response = await request(app).get('/products/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Product not found' });
  });

  test('retourne 404 pour un identifiant invalide', async () => {
    const response = await request(app).get('/products/not-a-number');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Product not found' });
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('retourne 500 lorsque la base de données échoue', async () => {
    pool.query.mockRejectedValueOnce(new Error('database unavailable'));

    const response = await request(app).get('/products/1');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Unable to retrieve product' });
  });
});

describe('Routes inconnues', () => {
  test('retourne 404', async () => {
    const response = await request(app).get('/unknown');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Route not found' });
  });
});
