const crypto = require('crypto');

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function parseCookies(req) {
  const result = {};
  String(req.headers && req.headers.cookie || '').split(';').forEach(function (part) {
    const index = part.indexOf('=');
    if (index < 0) return;
    result[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
  });
  return result;
}

function sign(payload) {
  return crypto.createHmac('sha256', process.env.SESSION_SECRET || '').update(payload).digest('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function createSession(destination, role) {
  if (!process.env.SESSION_SECRET) throw new Error('SESSION_SECRET is not configured.');
  const payload = Buffer.from(JSON.stringify({ email: String(process.env.OWNER_EMAIL || '').toLowerCase(), role: role || 'business_owner', destination, exp: Date.now() + 28800000 })).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return payload + '.' + sign(payload);
}

function readSession(req) {
  const token = parseCookies(req).ra_owner_session;
  if (!token || !process.env.SESSION_SECRET) return null;
  const parts = token.split('.');
  if (parts.length !== 2 || !safeEqual(parts[1], sign(parts[0]))) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    if (payload.exp <= Date.now() || payload.email !== String(process.env.OWNER_EMAIL || '').toLowerCase()) return null;
    if (!['admin', 'business_owner', 'agency_owner'].includes(payload.role)) return null;
    if (payload.destination !== '/create.html' && payload.destination !== '/dashboard.html') return null;
    return payload;
  } catch (error) { return null; }
}

function verifyPassword(password, configured) {
  if (!configured) return false;
  if (configured.startsWith('scrypt$')) {
    const parts = configured.split('$');
    if (parts.length !== 4) return false;
    const salt = Buffer.from(parts[2], 'hex');
    const stored = Buffer.from(parts[3], 'hex');
    const actual = crypto.scryptSync(password, salt, stored.length);
    return stored.length === actual.length && crypto.timingSafeEqual(stored, actual);
  }
  return safeEqual(password, configured);
}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
}

module.exports = { safeEqual, parseCookies, createSession, readSession, verifyPassword, setSecurityHeaders };
