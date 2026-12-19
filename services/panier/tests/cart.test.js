const request = require('supertest');

jest.mock('../src/catalogueClient', () => ({
  getProduct: jest.fn(),
}));

const catalogue = require('../src/catalogueClient');
const { resetCarts } = require('../src/routes/cart');
const app = require('../src/app');

const LAPTOP = {
  id: 1,
  name: 'Laptop Pro 14',
  price: 1299.99,
};

beforeEach(() => {
  resetCarts();
  catalogue.getProduct.mockReset();
  catalogue.getProduct.mockResolvedValue(LAPTOP);
});

describe('GET /health', () => {
  test('retourne le statut du service', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', service: 'panier' });
  });
});

describe('GET /cart/:userId', () => {
  test('retourne un panier vide', async () => {
    const response = await request(app).get('/cart/user1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ userId: 'user1', items: [], totalAmount: 0 });
  });
});

describe('POST /cart/:userId/add', () => {
  test('ajoute un nouveau produit avec la quantité par défaut', async () => {
    const response = await request(app)
      .post('/cart/user1/add')
      .send({ productId: 1 });

    expect(response.status).toBe(200);
    expect(response.body.items).toEqual([
      { productId: 1, name: 'Laptop Pro 14', quantity: 1, unitPrice: 1299.99 },
    ]);
    expect(response.body.totalAmount).toBe(1299.99);
  });

  test('incrémente la quantité d’un produit déjà présent', async () => {
    await request(app).post('/cart/user1/add').send({ productId: 1 });
    const response = await request(app)
      .post('/cart/user1/add')
      .send({ productId: 1 });

    expect(response.status).toBe(200);
    expect(response.body.items[0].quantity).toBe(2);
    expect(response.body.totalAmount).toBe(2599.98);
  });

  test('accepte une quantité personnalisée', async () => {
    const response = await request(app)
      .post('/cart/user1/add')
      .send({ productId: 1, quantity: 3 });

    expect(response.status).toBe(200);
    expect(response.body.items[0].quantity).toBe(3);
  });

  test('retourne 404 lorsque le produit n’existe pas', async () => {
    catalogue.getProduct.mockResolvedValueOnce(null);

    const response = await request(app)
      .post('/cart/user1/add')
      .send({ productId: 999 });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Product 999 not found' });
  });

  test('retourne 400 pour des données invalides', async () => {
    const response = await request(app)
      .post('/cart/user1/add')
      .send({ productId: 1, quantity: 0 });

    expect(response.status).toBe(400);
    expect(catalogue.getProduct).not.toHaveBeenCalled();
  });

  test('retourne 502 lorsque le Catalogue est indisponible', async () => {
    catalogue.getProduct.mockRejectedValueOnce(new Error('Catalogue unavailable'));

    const response = await request(app)
      .post('/cart/user1/add')
      .send({ productId: 1 });

    expect(response.status).toBe(502);
    expect(response.body).toEqual({ error: 'Catalogue service unavailable' });
  });
});

describe('DELETE /cart/:userId', () => {
  test('vide le panier après une commande', async () => {
    await request(app).post('/cart/user1/add').send({ productId: 1, quantity: 2 });

    const response = await request(app).delete('/cart/user1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ userId: 'user1', items: [], totalAmount: 0 });
    expect((await request(app).get('/cart/user1')).body.items).toEqual([]);
  });
});

describe('DELETE /cart/:userId/remove/:productId', () => {
  test('supprime un produit présent', async () => {
    await request(app).post('/cart/user1/add').send({ productId: 1 });

    const response = await request(app).delete('/cart/user1/remove/1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ userId: 'user1', items: [], totalAmount: 0 });
  });

  test('retourne 404 si le produit est absent', async () => {
    const response = await request(app).delete('/cart/user1/remove/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Product 999 not found in cart' });
  });
});
