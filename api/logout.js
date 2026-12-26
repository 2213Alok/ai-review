const auth = require('./_auth');

module.exports = function handler(req, res) {
  auth.setSecurityHeaders(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Sirf POST allowed hai' });
  res.setHeader('Set-Cookie', 'ra_owner_session=; HttpOnly; SameSite=Lax; Secure; Path=/; Max-Age=0');
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ ok: true });
};
