const { json, parseBody, parseCookies, isPreflight } = require('./lib/http');
const { verifySession, changeAdminCredentials } = require('./lib/auth');

exports.handler = async (event) => {
  if (isPreflight(event)) return json(204, {});
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  const authed = await verifySession(parseCookies(event));
  if (!authed) return json(401, { error: 'Unauthorized' });

  const { currentPassword, newUsername, newPassword } = parseBody(event);
  if (!currentPassword) {
    return json(400, { error: 'Enter your current password to confirm this change.' });
  }
  if (!newUsername && !newPassword) {
    return json(400, { error: 'Provide a new username and/or a new password.' });
  }
  if (newPassword && newPassword.length < 4) {
    return json(400, { error: 'New password should be at least 4 characters.' });
  }

  const result = await changeAdminCredentials(currentPassword, newUsername, newPassword);
  if (!result.success) return json(401, { error: result.error });

  return json(200, { success: true, username: result.username });
};
