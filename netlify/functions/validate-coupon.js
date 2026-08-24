const { json, parseBody, isPreflight } = require('./lib/http');
const { getJSON, setJSON, ensureSeeded } = require('./lib/store');

exports.handler = async (event) => {
  if (isPreflight(event)) return json(204, {});
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  await ensureSeeded();

  const { code, price } = parseBody(event);
  if (!code || typeof code !== 'string') {
    return json(400, { valid: false, error: 'Enter a coupon code.' });
  }

  const coupons = await getJSON('coupons', 'list', []);
  const coupon = coupons.find((c) => c.code === code.trim().toUpperCase());

  if (!coupon || !coupon.active) {
    return json(200, { valid: false, error: 'Invalid or inactive coupon code.' });
  }
  if (coupon.expiry && new Date(coupon.expiry) < new Date()) {
    return json(200, { valid: false, error: 'This coupon has expired.' });
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return json(200, { valid: false, error: 'This coupon has reached its usage limit.' });
  }

  const basePrice = Math.max(0, Number(price) || 0);
  let discount = coupon.type === 'fixed' ? coupon.value : (basePrice * coupon.value) / 100;
  discount = Math.min(discount, basePrice);
  const finalPrice = Math.max(0, Math.round((basePrice - discount) * 100) / 100);

  // Optimistically record usage. Since there is no payment gateway, this
  // counts "coupon applied at checkout" rather than "payment completed" —
  // documented in the README.
  coupon.usedCount = (coupon.usedCount || 0) + 1;
  await setJSON('coupons', 'list', coupons);

  return json(200, {
    valid: true,
    code: coupon.code,
    type: coupon.type,
    value: coupon.value,
    discount: Math.round(discount * 100) / 100,
    finalPrice,
  });
};
