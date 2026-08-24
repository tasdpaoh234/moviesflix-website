// Shared HTTP helpers for all Netlify Functions.
// Keeps CORS + JSON response shape + cookie parsing consistent everywhere.

const ALLOWED_METHODS = 'GET, POST, PUT, DELETE, OPTIONS';

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': ALLOWED_METHODS,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

function json(statusCode, body, extraHeaders = {}) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(),
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  };
}

function noContent(extraHeaders = {}) {
  return {
    statusCode: 204,
    headers: { ...corsHeaders(), ...extraHeaders },
    body: '',
  };
}

function parseCookies(event) {
  const header = (event.headers && (event.headers.cookie || event.headers.Cookie)) || '';
  const out = {};
  header.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx === -1) return;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  });
  return out;
}

function parseBody(event) {
  if (!event.body) return {};
  try {
    return JSON.parse(event.body);
  } catch (e) {
    return {};
  }
}

function isPreflight(event) {
  return event.httpMethod === 'OPTIONS';
}

module.exports = { json, noContent, parseCookies, parseBody, isPreflight, corsHeaders };
