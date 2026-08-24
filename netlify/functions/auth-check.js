const { json, parseCookies, isPreflight } = require('./lib/http');
const { verifySession } = require('./lib/auth');

exports.handler = async (event) => {
  if (isPreflight(event)) return json(204, {});
  const cookies = parseCookies(event);
  const authed = await verifySession(cookies);
  if (!authed) return json(401, { authenticated: false });
  return json(200, { authenticated: true });
};
