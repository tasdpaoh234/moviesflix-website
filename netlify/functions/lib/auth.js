// Uses only Node's built-in `crypto` module — no external packages required.
// This means the project deploys correctly even via a plain static/drop
// deploy that doesn't run `npm install` (Netlify Functions bundling still
// needs @netlify/blobs installed, but auth no longer depends on anything
// else that could be missing).
const crypto = require('crypto');
const { getJSON, setJSON, uid } = require('./store');

const COOKIE_NAME = 'mf_admin_session';
const SESSION_HOURS = 12;

const DEFAULT_ADMIN_USERNAME = 'tasinkh@#';
const DEFAULT_ADMIN_PASSWORD = 'tasinkh@#';

// ---- Password hashing (scrypt, built into Node) ----
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const check = crypto.scryptSync(password, salt, 64).toString('hex');
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(check, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// ---- Session secret, generated once and persisted in Netlify Blobs so the
// admin session survives across function cold starts without requiring the
// site owner to configure an environment variable manually. Setting the
// JWT_SECRET environment variable in the Netlify dashboard overrides this. ----
async function getSessionSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  let secret = await getJSON('auth', 'session_secret', null);
  if (!secret) {
    secret = uid('secret') + uid('x');
    await setJSON('auth', 'session_secret', secret);
  }
  return secret;
}

async function ensureAdminSeeded() {
  const existing = await getJSON('auth', 'admin', null);
  if (existing) return existing;
  const passwordHash = hashPassword(DEFAULT_ADMIN_PASSWORD);
  const admin = { username: DEFAULT_ADMIN_USERNAME, passwordHash };
  await setJSON('auth', 'admin', admin);
  return admin;
}

async function verifyLogin(username, password) {
  const admin = await ensureAdminSeeded();
  if (!admin || typeof username !== 'string' || typeof password !== 'string') return false;
  if (username.trim() !== admin.username) return false;
  return verifyPassword(password, admin.passwordHash);
}

// ---- Simple signed session token: base64url(payload) + "." + HMAC-SHA256 ----
function b64url(input) {
  return Buffer.from(input).toString('base64url');
}

async function createSessionCookie() {
  const secret = await getSessionSecret();
  const expires = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  const payload = b64url(JSON.stringify({ role: 'admin', exp: expires }));
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const token = `${payload}.${sig}`;
  const maxAge = SESSION_HOURS * 60 * 60;
  return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

async function verifySession(cookies) {
  const token = cookies[COOKIE_NAME];
  if (!token || !token.includes('.')) return false;
  try {
    const [payload, sig] = token.split('.');
    const secret = await getSessionSecret();
    const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || data.role !== 'admin') return false;
    if (!data.exp || Date.now() > data.exp) return false;
    return true;
  } catch (e) {
    return false;
  }
}

async function changeAdminCredentials(currentPassword, newUsername, newPassword) {
  const admin = await ensureAdminSeeded();
  const ok = verifyPassword(currentPassword, admin.passwordHash);
  if (!ok) return { success: false, error: 'Current password is incorrect.' };

  if (newUsername && newUsername.trim()) admin.username = newUsername.trim();
  if (newPassword) admin.passwordHash = hashPassword(newPassword);

  await setJSON('auth', 'admin', admin);
  return { success: true, username: admin.username };
}

module.exports = {
  COOKIE_NAME,
  verifyLogin,
  createSessionCookie,
  clearSessionCookie,
  verifySession,
  changeAdminCredentials,
  ensureAdminSeeded,
};
