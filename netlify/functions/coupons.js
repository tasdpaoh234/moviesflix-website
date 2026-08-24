const { json, parseBody, parseCookies, isPreflight } = require('./lib/http');
const { getJSON, setJSON, uid, ensureSeeded } = require('./lib/store');
const { verifySession } = require('./lib/auth');

function sanitizeStr(v, max = 60) {
  if (typeof v !== 'string') return '';
  return v.slice(0, max).trim();
}

exports.handler = async (event) => {
  if (isPreflight(event)) return json(204, {});
  await ensureSeeded();
  const authed = await verifySession(parseCookies(event));
  if (!authed) return json(401, { error: 'Unauthorized' });

  const qs = event.queryStringParameters || {};

  if (event.httpMethod === 'GET') {
    const coupons = await getJSON('coupons', 'list', []);
    return json(200, { coupons });
  }

  if (event.httpMethod === 'POST') {
    const body = parseBody(event);
    const code = sanitizeStr(body.code, 20).toUpperCase();
    if (!code) return json(400, { error: 'Coupon code is required.' });

    const coupons = await getJSON('coupons', 'list', []);
    if (coupons.some((c) => c.code === code)) {
      return json(409, { error: 'A coupon with this code already exists.' });
    }

    const coupon = {
      id: uid('cpn'),
      code,
      type: body.type === 'fixed' ? 'fixed' : 'percent',
      value: Math.max(0, Number(body.value) || 0),
      expiry: sanitizeStr(body.expiry, 30),
      usageLimit: Number.isFinite(Number(body.usageLimit)) && Number(body.usageLimit) > 0 ? Number(body.usageLimit) : null,
      usedCount: 0,
      active: body.active !== false,
      createdAt: new Date().toISOString(),
    };
    coupons.push(coupon);
    await setJSON('coupons', 'list', coupons);
    return json(201, { coupon });
  }

  if (event.httpMethod === 'PUT') {
    const body = parseBody(event);
    if (!body.id) return json(400, { error: 'Coupon id is required.' });
    const coupons = await getJSON('coupons', 'list', []);
    const idx = coupons.findIndex((c) => c.id === body.id);
    if (idx === -1) return json(404, { error: 'Coupon not found.' });

    const c = coupons[idx];
    if (body.code !== undefined) c.code = sanitizeStr(body.code, 20).toUpperCase();
    if (body.type !== undefined) c.type = body.type === 'fixed' ? 'fixed' : 'percent';
    if (body.value !== undefined) c.value = Math.max(0, Number(body.value) || 0);
    if (body.expiry !== undefined) c.expiry = sanitizeStr(body.expiry, 30);
    if (body.usageLimit !== undefined) {
      c.usageLimit = Number.isFinite(Number(body.usageLimit)) && Number(body.usageLimit) > 0 ? Number(body.usageLimit) : null;
    }
    if (body.active !== undefined) c.active = !!body.active;

    coupons[idx] = c;
    await setJSON('coupons', 'list', coupons);
    return json(200, { coupon: c });
  }

  if (event.httpMethod === 'DELETE') {
    const id = qs.id;
    if (!id) return json(400, { error: 'Coupon id is required.' });
    const coupons = await getJSON('coupons', 'list', []);
    await setJSON('coupons', 'list', coupons.filter((c) => c.id !== id));
    return json(200, { success: true });
  }

  return json(405, { error: 'Method not allowed' });
};
