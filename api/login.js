const auth = require('./_auth');
const loginHits = new Map();

module.exports = function handler(req, res) {
  auth.setSecurityHeaders(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Sirf POST allowed hai' });
  const ip = String(req.headers['x-forwarded-for'] || req.socket && req.socket.remoteAddress || 'unknown').split(',')[0].trim();
  const now = Date.now();
  let record = loginHits.get(ip);
  if (!record || record.resetAt <= now) record = { count: 0, resetAt: now + 900000 };
  record.count++;
  loginHits.set(ip, record);
  if (record.count > 10) return res.status(429).json({ error: 'Bahut saare login attempts. 15 minute baad dobara try karein.' });
  const body = req.body || {};
  const email = String(body.email || '').trim().toLower();
  const password = String(body.password || '');
  const ownerEmail = String(process.env.OWNER_EMAIL || '').trim().toLower();
  const createPassword = process.env.CREATE_PASSWORD || process.env.OWNER_PASSWORD || '';
  const dashboardPassword = process.env.DASHBOARD_PASSWORD || '';
  const adminEmail = String(process.env.ADMIN_EMAIL || ownerEmail).trim().toLower();
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const dashboardEmail = String(process.env.DASHBOARD_EMAIL || ownerEmail).trim().toLower();
  const dashboardPasswordValue = process.env.DASHBOARD_PASSWORD_VALUE || dashboardPassword;
  if (!ownerEmail || (!createPassword && !dashboardPassword && !adminPassword)) return res.status(503).json({ error: 'Owner login is not configured.' });
  let destination = '', role = '';
  if (adminEmail && adminPassword && auth.safeEqual(email, adminEmail) && auth.verifyPassword(password, adminPassword)) {
    destination = '/create.html'; role = 'admin';
  } else if (!adminPassword && createPassword && auth.safeEqual(email, ownerEmail) && auth.verifyPassword(password, createPassword)) {
    destination = '/create.html'; role = 'admin';
  } else if (dashboardEmail && dashboardPasswordValue && auth.safeEqual(email, dashboardEmail) && auth.verifyPassword(password, dashboardPasswordValue)) {
    destination = '/dashboard.html'; role = 'business_owner';
  }
  if (!destination) return res.status(401).json({ error: 'Email ya password galat hai.' });
  try {
    const token = auth.createSession(destination, role);
    res.setHeader('Set-Cookie', `ra_owner_session=${token}; HttpOnly; SameSite=Lax; Secure; Path=/; Max-Age=28800`);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ ok: true, destination });
  } catch (error) {
    return res.status(503).json({ error: error.message });
  }
};
