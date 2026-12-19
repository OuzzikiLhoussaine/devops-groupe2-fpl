const catalogueUrl = process.env.CATALOGUE_URL || 'http://localhost:3000';

async function getProduct(productId) {
  const response = await fetch(`${catalogueUrl}/products/${encodeURIComponent(productId)}`);

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Catalogue returned HTTP ${response.status}`);
  }

  return response.json();
}

module.exports = { getProduct };
