const auth = require('./_auth');

module.exports = function handler(req, res) {
  auth.setSecurityHeaders(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'Sirf GET allowed hai' });
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    sheetsUrl: process.env.SHEETS_WEB_APP_URL || '',
    qrProviderConfigured: !!(process.env.QR_PROVIDER_API_KEY && process.env.QR_PROVIDER_ID)
  });
};
