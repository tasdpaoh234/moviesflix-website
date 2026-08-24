const { json, parseCookies, isPreflight } = require('./lib/http');
const { getJSON, ensureSeeded } = require('./lib/store');
const { verifySession } = require('./lib/auth');

exports.handler = async (event) => {
  if (isPreflight(event)) return json(204, {});
  const authed = await verifySession(parseCookies(event));
  if (!authed) return json(401, { error: 'Unauthorized' });

  await ensureSeeded();
  const summary = await getJSON('analytics', 'summary', { products: {}, daily: {} });

  const productRows = Object.entries(summary.products).map(([id, p]) => ({
    id,
    name: p.name,
    views: p.views || 0,
    orderClicks: p.orderClicks || 0,
    whatsappClicks: p.whatsappClicks || 0,
    conversionRate: p.views ? Number(((p.orderClicks / p.views) * 100).toFixed(1)) : 0,
  }));

  const totals = productRows.reduce(
    (acc, p) => {
      acc.views += p.views;
      acc.orderClicks += p.orderClicks;
      acc.whatsappClicks += p.whatsappClicks;
      return acc;
    },
    { views: 0, orderClicks: 0, whatsappClicks: 0 }
  );

  const mostViewed = productRows.slice().sort((a, b) => b.views - a.views)[0] || null;
  const mostOrdered = productRows.slice().sort((a, b) => b.orderClicks - a.orderClicks)[0] || null;

  const dailyRows = Object.entries(summary.daily)
    .map(([date, d]) => ({ date, ...d }))
    .sort((a, b) => (a.date > b.date ? 1 : -1));

  return json(200, {
    products: productRows.sort((a, b) => b.views - a.views),
    totals: {
      totalViews: totals.views,
      totalOrderClicks: totals.orderClicks,
      totalWhatsappClicks: totals.whatsappClicks,
      overallConversionRate: totals.views ? Number(((totals.orderClicks / totals.views) * 100).toFixed(1)) : 0,
    },
    mostViewed,
    mostOrdered,
    daily: dailyRows,
  });
};
