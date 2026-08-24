const { json, parseBody, isPreflight } = require('./lib/http');
const { getJSON, setJSON, ensureSeeded } = require('./lib/store');

const VALID_EVENTS = ['view', 'order_click', 'whatsapp_click', 'validity_select'];

function todayKey() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

exports.handler = async (event) => {
  if (isPreflight(event)) return json(204, {});
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  await ensureSeeded();

  const body = parseBody(event);
  const eventType = body.event;
  if (!VALID_EVENTS.includes(eventType)) {
    return json(400, { error: 'Unknown event type.' });
  }

  const summary = await getJSON('analytics', 'summary', { products: {}, daily: {} });
  const productId = typeof body.productId === 'string' ? body.productId.slice(0, 100) : 'unknown';
  const productName = typeof body.productName === 'string' ? body.productName.slice(0, 100) : 'Unknown';

  if (!summary.products[productId]) {
    summary.products[productId] = { name: productName, views: 0, orderClicks: 0, whatsappClicks: 0 };
  }
  summary.products[productId].name = productName; // keep name fresh if renamed

  if (eventType === 'view') summary.products[productId].views += 1;
  if (eventType === 'order_click') summary.products[productId].orderClicks += 1;
  if (eventType === 'whatsapp_click') summary.products[productId].whatsappClicks += 1;

  const day = todayKey();
  if (!summary.daily[day]) summary.daily[day] = { views: 0, orderClicks: 0, whatsappClicks: 0 };
  if (eventType === 'view') summary.daily[day].views += 1;
  if (eventType === 'order_click') summary.daily[day].orderClicks += 1;
  if (eventType === 'whatsapp_click') summary.daily[day].whatsappClicks += 1;

  // Keep only the last 90 days of daily stats to bound storage size.
  const days = Object.keys(summary.daily).sort();
  if (days.length > 90) {
    days.slice(0, days.length - 90).forEach((d) => delete summary.daily[d]);
  }

  await setJSON('analytics', 'summary', summary);
  return json(200, { success: true });
};
