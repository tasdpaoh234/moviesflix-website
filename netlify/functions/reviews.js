const { json, parseBody, parseCookies, isPreflight } = require('./lib/http');
const { getJSON, setJSON, uid, ensureSeeded } = require('./lib/store');
const { verifySession } = require('./lib/auth');

function sanitizeStr(v, max = 500) {
  if (typeof v !== 'string') return '';
  return v.slice(0, max).trim();
}

exports.handler = async (event) => {
  if (isPreflight(event)) return json(204, {});
  await ensureSeeded();

  const cookies = parseCookies(event);
  const authed = await verifySession(cookies);
  const qs = event.queryStringParameters || {};

  if (event.httpMethod === 'GET') {
    const reviews = await getJSON('reviews', 'list', []);
    if (authed) {
      const status = qs.status;
      const filtered = status && status !== 'all' ? reviews.filter((r) => r.status === status) : reviews;
      return json(200, { reviews: filtered.sort((a, b) => new Date(b.date) - new Date(a.date)) });
    }
    const approved = reviews
      .filter((r) => r.status === 'approved' && r.published !== false)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    return json(200, { reviews: approved });
  }

  if (event.httpMethod === 'POST') {
    // Public: submit a new review. Always starts as pending — never public
    // until an admin approves it.
    const body = parseBody(event);
    const name = sanitizeStr(body.name, 60);
    const text = sanitizeStr(body.text, 800);
    const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)));
    const product = sanitizeStr(body.product, 60);

    if (!name || !text) {
      return json(400, { error: 'Please provide your name and a review.' });
    }

    const reviews = await getJSON('reviews', 'list', []);
    const review = {
      id: uid('rev'),
      name,
      rating,
      text,
      product,
      date: new Date().toISOString(),
      status: 'pending',
      published: false,
    };
    reviews.push(review);
    await setJSON('reviews', 'list', reviews);
    return json(201, { success: true, message: 'Thanks! Your review will appear after admin approval.' });
  }

  if (!authed) return json(401, { error: 'Unauthorized' });

  if (event.httpMethod === 'PUT') {
    const body = parseBody(event);
    if (!body.id) return json(400, { error: 'Review id is required.' });
    const reviews = await getJSON('reviews', 'list', []);
    const idx = reviews.findIndex((r) => r.id === body.id);
    if (idx === -1) return json(404, { error: 'Review not found.' });

    const r = reviews[idx];
    if (body.status && ['pending', 'approved', 'rejected'].includes(body.status)) r.status = body.status;
    if (body.published !== undefined) r.published = !!body.published;
    if (body.text !== undefined) r.text = sanitizeStr(body.text, 800);
    if (body.name !== undefined) r.name = sanitizeStr(body.name, 60);
    if (body.rating !== undefined) r.rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || r.rating)));

    reviews[idx] = r;
    await setJSON('reviews', 'list', reviews);
    return json(200, { review: r });
  }

  if (event.httpMethod === 'DELETE') {
    const id = qs.id;
    if (!id) return json(400, { error: 'Review id is required.' });
    const reviews = await getJSON('reviews', 'list', []);
    const filtered = reviews.filter((r) => r.id !== id);
    await setJSON('reviews', 'list', filtered);
    return json(200, { success: true });
  }

  return json(405, { error: 'Method not allowed' });
};
