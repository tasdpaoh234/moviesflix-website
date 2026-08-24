const { json, parseBody, parseCookies, isPreflight } = require('./lib/http');
const { getJSON, setJSON, uid, ensureSeeded } = require('./lib/store');
const { verifySession } = require('./lib/auth');

const STATUSES = ['New', 'Contacted', 'Paid', 'Completed', 'Cancelled'];

function sanitizeStr(v, max = 200) {
  if (typeof v !== 'string') return '';
  return v.slice(0, max).trim();
}

exports.handler = async (event) => {
  if (isPreflight(event)) return json(204, {});
  await ensureSeeded();
  const authed = await verifySession(parseCookies(event));

  if (event.httpMethod === 'POST') {
    // Public: fired right before the customer is redirected to WhatsApp.
    const body = parseBody(event);
    const orders = await getJSON('orders', 'list', []);
    const order = {
      id: uid('ord'),
      productId: sanitizeStr(body.productId, 100),
      productName: sanitizeStr(body.productName, 100),
      validity: sanitizeStr(body.validity, 40),
      price: Math.max(0, Number(body.price) || 0),
      couponCode: sanitizeStr(body.couponCode, 20),
      status: 'New',
      timestamp: new Date().toISOString(),
    };
    orders.push(order);
    // Cap stored order intents to the most recent 2000 to bound storage size.
    const trimmed = orders.length > 2000 ? orders.slice(orders.length - 2000) : orders;
    await setJSON('orders', 'list', trimmed);
    return json(201, { success: true, orderId: order.id });
  }

  if (!authed) return json(401, { error: 'Unauthorized' });

  if (event.httpMethod === 'GET') {
    const orders = await getJSON('orders', 'list', []);
    return json(200, { orders: orders.slice().reverse() });
  }

  if (event.httpMethod === 'PUT') {
    const body = parseBody(event);
    if (!body.id || !STATUSES.includes(body.status)) {
      return json(400, { error: 'A valid order id and status are required.' });
    }
    const orders = await getJSON('orders', 'list', []);
    const idx = orders.findIndex((o) => o.id === body.id);
    if (idx === -1) return json(404, { error: 'Order not found.' });
    orders[idx].status = body.status;
    await setJSON('orders', 'list', orders);
    return json(200, { order: orders[idx] });
  }

  if (event.httpMethod === 'DELETE') {
    const qs = event.queryStringParameters || {};
    if (!qs.id) return json(400, { error: 'Order id is required.' });
    const orders = await getJSON('orders', 'list', []);
    await setJSON('orders', 'list', orders.filter((o) => o.id !== qs.id));
    return json(200, { success: true });
  }

  return json(405, { error: 'Method not allowed' });
};
