const USER_ID = 'user1';
const PRODUCT_IMAGES = {
  1: 'images/laptop-pro-14.jpg',
  2: 'images/headphones-nova.jpg',
  3: 'images/usb-c-hub.jpg',
  4: 'images/smartwatch-pulse.jpg',
  5: 'images/backpack-urban.jpg',
  6: 'images/keyboard-mech.jpg',
};
let catalogueProducts = [];

const money = (value) => `${Number(value || 0).toFixed(2).replace('.', ',')} MAD`;

function setMessage(id, text, type = '') {
  const element = document.getElementById(id);
  if (!element) return;
  element.textContent = text;
  element.className = `message ${type}`;
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const title = type === 'success' ? 'Commande confirmée' : 'Action impossible';
  const icon = type === 'success' ? '✓' : '!';
  toast.innerHTML = `<span class="toast-icon">${icon}</span><div class="toast-content"><p class="toast-title">${title}</p><p class="toast-text">${escapeHtml(message)}</p></div><button class="toast-close" type="button" aria-label="Fermer">×</button><span class="toast-progress"></span>`;
  container.appendChild(toast);

  const remove = () => {
    toast.style.animation = 'toast-in .2s ease-in reverse forwards';
    setTimeout(() => toast.remove(), 200);
  };
  toast.querySelector('.toast-close').addEventListener('click', remove);
  setTimeout(remove, 4500);
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `Erreur HTTP ${response.status}`);
  return body;
}

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}

async function updateCartCount() {
  const badge = document.getElementById('cart-count');
  if (!badge) return;
  try {
    const cart = await requestJson(`/api/panier/cart/${USER_ID}`);
    badge.textContent = (cart.items || []).reduce((total, item) => total + item.quantity, 0);
  } catch (_) { badge.textContent = '0'; }
}

async function loadProducts() {
  const list = document.getElementById('products-list');
  if (!list) return;
  try {
    catalogueProducts = await requestJson('/api/catalogue/products');
    renderProducts(catalogueProducts);
  } catch (error) { setMessage('catalogue-message', `Catalogue indisponible : ${error.message}`, 'error'); }
}

function renderProducts(products) {
    const list = document.getElementById('products-list');
    const count = document.getElementById('product-count');
    if (count) count.textContent = `${products.length} résultat${products.length > 1 ? 's' : ''}`;
    if (!products.length) { list.innerHTML = '<p class="empty-state">Aucun produit ne correspond à votre recherche.</p>'; return; }
    list.innerHTML = products.map((product) => `<article class="product-card" data-product-id="${product.id}" tabindex="0" role="button" aria-label="Voir le détail de ${escapeHtml(product.name)}"><div class="product-visual"><img src="${PRODUCT_IMAGES[product.id] || 'images/laptop-pro-14.jpg'}" alt="${escapeHtml(product.name)}" loading="lazy" /></div><h3>${escapeHtml(product.name)}</h3><p>${escapeHtml(product.description || 'Produit ShopSmart')}</p><div class="product-bottom"><div><div class="price">${money(product.price)}</div><span class="stock">${product.stock} disponible${product.stock > 1 ? 's' : ''}</span></div><button class="add-button" data-product-id="${product.id}" aria-label="Ajouter ${escapeHtml(product.name)}" type="button">+</button></div><span class="detail-hint">Cliquer pour voir le détail →</span></article>`).join('');
    list.querySelectorAll('.product-card').forEach((card) => {
      const product = products.find((item) => String(item.id) === card.dataset.productId);
      card.addEventListener('click', () => openProductModal(product));
      card.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openProductModal(product); } });
    });
    list.querySelectorAll('.add-button').forEach((button) => button.addEventListener('click', (event) => { event.stopPropagation(); addToCart(button.dataset.productId, button); }));
}

function filterAndSortProducts() {
  const search = document.getElementById('product-search').value.trim().toLowerCase();
  const sort = document.getElementById('product-sort').value;
  const filtered = catalogueProducts.filter((product) => `${product.name} ${product.description}`.toLowerCase().includes(search));
  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name);
    if (sort === 'price-asc') return a.price - b.price;
    if (sort === 'price-desc') return b.price - a.price;
    if (sort === 'stock') return b.stock - a.stock;
    return a.id - b.id;
  });
  renderProducts(sorted);
}

function openProductModal(product) {
  if (!product) return;
  const modal = document.getElementById('product-modal');
  document.getElementById('modal-product-image').src = PRODUCT_IMAGES[product.id] || 'images/laptop-pro-14.jpg';
  document.getElementById('modal-product-image').alt = product.name;
  document.getElementById('modal-product-name').textContent = product.name;
  document.getElementById('modal-product-description').textContent = product.description || 'Produit ShopSmart';
  document.getElementById('modal-product-price').textContent = money(product.price);
  document.getElementById('modal-product-stock').textContent = `${product.stock} disponible${product.stock > 1 ? 's' : ''}`;
  const addButton = document.getElementById('modal-add-button');
  addButton.dataset.productId = product.id;
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  addButton.focus();
}

function closeProductModal() {
  const modal = document.getElementById('product-modal');
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
}

async function addToCart(productId, button) {
  button.disabled = true;
  try { await requestJson(`/api/panier/cart/${USER_ID}/add`, { method: 'POST', body: JSON.stringify({ productId: Number(productId), quantity: 1 }) }); setMessage('catalogue-message', 'Produit ajouté à votre panier.', 'success'); await updateCartCount(); }
  catch (error) { setMessage('catalogue-message', `Ajout impossible : ${error.message}`, 'error'); }
  finally { button.disabled = false; }
}

async function loadCart() {
  const container = document.getElementById('cart-items');
  if (!container) return;
  try {
    const cart = await requestJson(`/api/panier/cart/${USER_ID}`);
    document.getElementById('cart-total').textContent = money(cart.totalAmount);
    if (!cart.items?.length) { container.innerHTML = '<p class="empty-state">Votre panier est vide. <a href="index.html">Découvrir le catalogue →</a></p>'; document.getElementById('checkout-button').disabled = true; return; }
    container.innerHTML = cart.items.map((item) => `<article class="cart-item"><div><h3>${escapeHtml(item.name || `Produit #${item.productId}`)}</h3><p>${item.quantity} × ${money(item.unitPrice)}</p></div><button class="remove-button" data-product-id="${item.productId}" type="button">Retirer</button></article>`).join('');
    container.querySelectorAll('.remove-button').forEach((button) => button.addEventListener('click', () => removeFromCart(button.dataset.productId)));
  } catch (error) { setMessage('cart-message', `Panier indisponible : ${error.message}`, 'error'); }
}

async function removeFromCart(productId) {
  try { await requestJson(`/api/panier/cart/${USER_ID}/remove/${productId}`, { method: 'DELETE' }); await loadCart(); await updateCartCount(); }
  catch (error) { setMessage('cart-message', `Suppression impossible : ${error.message}`, 'error'); }
}

async function checkout() {
  const button = document.getElementById('checkout-button');
  button.disabled = true;
  try {
    const cart = await requestJson(`/api/panier/cart/${USER_ID}`);
    const order = await requestJson('/api/commandes/orders', { method: 'POST', body: JSON.stringify(cart) });
    try {
      await requestJson(`/api/panier/cart/${USER_ID}`, { method: 'DELETE' });
    } catch (clearError) {
      showToast(`Commande #${order.orderId} créée, mais le panier n’a pas pu être vidé : ${clearError.message}`, 'error');
      return;
    }
    showToast(`Commande #${order.orderId} créée avec succès.`);
    await loadCart();
    await updateCartCount();
  } catch (error) { setMessage('cart-message', `Commande indisponible : ${error.message}`, 'error'); }
  finally { button.disabled = false; }
}

async function loadHistory() {
  const list = document.getElementById('orders-list');
  if (!list) return;
  try {
    const orders = await requestJson(`/api/commandes/orders/${USER_ID}`);
    if (!orders.length) { list.innerHTML = '<p class="empty-state">Aucune commande passée pour le moment.</p>'; return; }
    list.innerHTML = orders.map((order) => `<article class="order-card"><div class="order-head"><h2>Commande #${escapeHtml(order.orderId)}</h2><span class="status">${escapeHtml(order.status)}</span></div><p class="order-date">${formatDate(order.createdAt)}</p><p class="order-meta">${order.items?.length || 0} article(s) · Total : <strong>${money(order.totalAmount)}</strong></p></article>`).join('');
  } catch (error) { setMessage('history-message', `Historique indisponible : ${error.message}`, 'error'); }
}

function formatDate(value) { return value ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : 'Date inconnue'; }

document.addEventListener('DOMContentLoaded', () => {
  updateCartCount(); loadProducts(); loadCart(); loadHistory();
  document.getElementById('checkout-button')?.addEventListener('click', checkout);
  document.querySelectorAll('[data-close-modal]').forEach((element) => element.addEventListener('click', closeProductModal));
  document.getElementById('modal-add-button')?.addEventListener('click', (event) => addToCart(event.currentTarget.dataset.productId, event.currentTarget));
  document.getElementById('product-search')?.addEventListener('input', filterAndSortProducts);
  document.getElementById('product-sort')?.addEventListener('change', filterAndSortProducts);
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeProductModal(); });
});
