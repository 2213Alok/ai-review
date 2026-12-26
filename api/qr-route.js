const fs = require('fs');
const path = require('path');
const auth = require('./_auth');

module.exports = async function handler(req, res) {
  auth.setSecurityHeaders(res);
  const slug = String(req.query.slug || '').replace(/^\/+|\/+$/g, '');
  if (!/^[a-z0-9_-]{1,80}$/i.test(slug)) return res.status(404).json({ error: 'Invalid short-link QR.' });
  let mappings = {};
  try { mappings = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'data', 'qr-mappings.json'), 'utf8') || '{}'); } catch (error) { mappings = {}; }
  let mapping = mappings[slug];
  if (!mapping && process.env.SHEETS_WEB_APP_URL) {
    try {
      const sheetUrl = process.env.SHEETS_WEB_APP_URL + (process.env.SHEETS_WEB_APP_URL.indexOf('?') < 0 ? '?' : '&') + 'action=getQrMapping&slug=' + encodeURIComponent(slug);
      const response = await fetch(sheetUrl);
      if (response.ok) {
        const result = await response.json();
        if (result.success && result.mapping) mapping = result.mapping;
      }
    } catch (error) {}
  }
  if (!mapping || !/^https?:\/\//i.test(String(mapping.destination || ''))) return res.status(404).json({ error: 'Dynamic QR mapping not found.' });
  res.setHeader('Cache-Control', 'no-store');
  return res.redirect(302, mapping.destination);
};
