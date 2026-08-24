const { json, parseBody, parseCookies, isPreflight } = require('./lib/http');
const { getJSON, setJSON, uid, ensureSeeded } = require('./lib/store');
const { verifySession } = require('./lib/auth');

function sanitizeStr(v, max = 500) {
  if (typeof v !== 'string') return '';
  return v.slice(0, max).trim();
}

function sanitizeValidities(validities) {
  if (!Array.isArray(validities)) return [];
  return validities
    .filter((v) => v && typeof v.months === 'number' && v.months >= 1 && v.months <= 12)
    .map((v) => ({
      id: v.id || uid('val'),
      label: sanitizeStr(v.label || `${v.months} Month${v.months > 1 ? 's' : ''}`, 40),
      months: Math.round(v.months),
      price: Math.max(0, Number(v.price) || 0),
      active: v.active !== false,
    }));
}

function sanitizeProduct(input, existing) {
  const base = existing || {};
  return {
    id: base.id || uid('prod'),
    name: sanitizeStr(input.name ?? base.name, 100) || 'Untitled Product',
    image: sanitizeStr(input.image ?? base.image, 500),
    category: sanitizeStr(input.category ?? base.category, 60) || 'General',
    description: sanitizeStr(input.description ?? base.description, 300),
    details: sanitizeStr(input.details ?? base.details, 1000),
    featured: !!(input.featured ?? base.featured),
    popular: !!(input.popular ?? base.popular),
    active: input.active === undefined ? (base.active !== false) : !!input.active,
    badge: sanitizeStr(input.badge ?? base.badge ?? '', 30),
    order: Number.isFinite(input.order) ? input.order : (Number.isFinite(base.order) ? base.order : 999),
    validities: input.validities ? sanitizeValidities(input.validities) : (base.validities || []),
  };
}

exports.handler = async (event) => {
  if (isPreflight(event)) return json(204, {});
  await ensureSeeded();

  const cookies = parseCookies(event);
  const authed = await verifySession(cookies);
  const qs = event.queryStringParameters || {};

  if (event.httpMethod === 'GET') {
    const products = await getJSON('products', 'list', []);
    if (authed && qs.all === 'true') {
      return json(200, { products: products.sort((a, b) => a.order - b.order) });
    }
    const publicList = products
      .filter((p) => p.active)
      .sort((a, b) => a.order - b.order)
      .map((p) => ({ ...p })); // validities kept, all fields are safe for public
    return json(200, { products: publicList });
  }

  if (!authed) return json(401, { error: 'Unauthorized' });

  if (event.httpMethod === 'POST') {
    const body = parseBody(event);
    const products = await getJSON('products', 'list', []);
    const newProduct = sanitizeProduct(body, null);
    products.push(newProduct);
    await setJSON('products', 'list', products);
    return json(201, { product: newProduct });
  }

  if (event.httpMethod === 'PUT') {
    const body = parseBody(event);
    if (!body.id) return json(400, { error: 'Product id is required.' });
    const products = await getJSON('products', 'list', []);
    const idx = products.findIndex((p) => p.id === body.id);
    if (idx === -1) return json(404, { error: 'Product not found.' });

    if (body.duplicate) {
      const dup = { ...products[idx], id: uid('prod'), name: `${products[idx].name} (Copy)` };
      products.push(dup);
      await setJSON('products', 'list', products);
      return json(201, { product: dup });
    }

    const updated = sanitizeProduct(body, products[idx]);
    products[idx] = updated;
    await setJSON('products', 'list', products);
    return json(200, { product: updated });
  }

  if (event.httpMethod === 'DELETE') {
    const id = qs.id;
    if (!id) return json(400, { error: 'Product id is required.' });
    const products = await getJSON('products', 'list', []);
    const filtered = products.filter((p) => p.id !== id);
    await setJSON('products', 'list', filtered);
    return json(200, { success: true });
  }

  return json(405, { error: 'Method not allowed' });
};
