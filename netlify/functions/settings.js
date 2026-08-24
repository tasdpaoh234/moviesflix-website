const { json, parseBody, parseCookies, isPreflight } = require('./lib/http');
const { getJSON, setJSON, ensureSeeded } = require('./lib/store');
const { verifySession } = require('./lib/auth');

function sanitizeStr(v, max = 500, fallback = '') {
  if (typeof v !== 'string') return fallback;
  return v.slice(0, max).trim();
}

exports.handler = async (event) => {
  if (isPreflight(event)) return json(204, {});
  await ensureSeeded();

  const cookies = parseCookies(event);
  const authed = await verifySession(cookies);

  if (event.httpMethod === 'GET') {
    const settings = await getJSON('settings', 'main', {});
    // Meta Pixel ID is intentionally public — it must run in the customer's
    // browser to track events — but everything else here is non-sensitive
    // display configuration anyway.
    return json(200, { settings });
  }

  if (!authed) return json(401, { error: 'Unauthorized' });

  if (event.httpMethod === 'PUT') {
    const body = parseBody(event);
    const current = await getJSON('settings', 'main', {});
    const updated = {
      ...current,
      siteName: sanitizeStr(body.siteName, 80, current.siteName),
      siteDescription: sanitizeStr(body.siteDescription, 300, current.siteDescription),
      logo: sanitizeStr(body.logo, 500, current.logo),
      favicon: sanitizeStr(body.favicon, 500, current.favicon),
      whatsapp: sanitizeStr(body.whatsapp, 20, current.whatsapp),
      facebook: sanitizeStr(body.facebook, 300, current.facebook),
      metaPixelId: sanitizeStr(body.metaPixelId, 40, current.metaPixelId),
      metaPixelEnabled: !!body.metaPixelEnabled,
      heroTitle: sanitizeStr(body.heroTitle, 120, current.heroTitle),
      heroSubtitle: sanitizeStr(body.heroSubtitle, 300, current.heroSubtitle),
      promoText: sanitizeStr(body.promoText, 150, current.promoText),
      countdown: {
        enabled: !!(body.countdown && body.countdown.enabled),
        title: sanitizeStr(body.countdown && body.countdown.title, 80, current.countdown && current.countdown.title),
        endDate: sanitizeStr(body.countdown && body.countdown.endDate, 40, current.countdown && current.countdown.endDate),
        message: sanitizeStr(body.countdown && body.countdown.message, 200, current.countdown && current.countdown.message),
      },
      reviewsEnabled: body.reviewsEnabled === undefined ? current.reviewsEnabled : !!body.reviewsEnabled,
      externalReviewUrl: sanitizeStr(body.externalReviewUrl, 300, current.externalReviewUrl),
      updatedAt: new Date().toISOString(),
    };
    await setJSON('settings', 'main', updated);
    return json(200, { settings: updated });
  }

  return json(405, { error: 'Method not allowed' });
};
