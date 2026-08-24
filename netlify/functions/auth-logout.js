const { json, isPreflight } = require('./lib/http');
const { clearSessionCookie } = require('./lib/auth');

exports.handler = async (event) => {
  if (isPreflight(event)) return json(204, {});
  return json(200, { success: true }, { 'Set-Cookie': clearSessionCookie() });
};
