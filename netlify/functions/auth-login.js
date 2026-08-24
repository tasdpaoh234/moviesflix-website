const { json, parseBody, isPreflight } = require('./lib/http');
const { verifyLogin, createSessionCookie } = require('./lib/auth');

exports.handler = async (event) => {
  if (isPreflight(event)) return json(204, {});
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  const { username, password } = parseBody(event);
  if (!username || !password) {
    return json(400, { error: 'Username and password are required.' });
  }

  const ok = await verifyLogin(username, password);
  if (!ok) {
    return json(401, { error: 'Invalid username or password.' });
  }

  const cookie = await createSessionCookie();
  return json(200, { success: true }, { 'Set-Cookie': cookie });
};
