const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const auth = require('./_auth');

function readMappings() {
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'data', 'qr-mappings.json'), 'utf8') || '{}');
  } catch (error) { return {}; }
}

module.exports = async function handler(req, res) {
  auth.setSecurityHeaders(res);
  if (!auth.readSession(req)) return res.status(401).json({ success: false, status: 'Authorization Required', error: 'Owner login required.' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Sirf POST allowed hai' });

  const body = req.body || {};
  const generated = body.generated === true;
  const slug = String(body.slug || '').trim().replace(/^\/+|\/+$/g, '') || (generated ? crypto.randomUUID().replace(/-/g,'').slice(0,16) : '');
  let sourceUrl = String(body.sourceUrl || '').trim();
  if (generated) sourceUrl = appOrigin ? appOrigin.replace(/\/+$/, '') + '/q/' + slug : '/q/' + slug;
  let source;
  try { source = new URL(sourceUrl); } catch (error) { source = null; }
  const destination = String(body.destination || '').trim();
  if (!source || !/^[a-z0-9_-]{1,80}$/i.test(slug) || !/^https?:\/\//i.test(destination)) {
    return res.status(400).json({ success: false, status: 'Unsupported QR', error: 'Valid source QR URL, slug and destination are required.' });
  }
  if (String(body.provider || 'custom').toLower() !== 'custom') {
    return res.status(422).json({ success: false, status: 'Authorization Required', error: 'External provider adapter credentials are required before destination can be updated.' });
  }
  const appOrigin = process.env.APP_ORIGIN || (req.headers && req.headers.host ? 'https://' + req.headers.host : 'https://localhost');
  let appHost = '';
  try { if (appOrigin) appHost = new URL(appOrigin).hostname.toLowerCase(); } catch (error) { appHost = ''; }
  const allowedHosts = String(process.env.QR_SHORT_LINK_HOSTS || '').split(',').map(function (host) { return host.trim().toLower(); }).filter(Boolean);
  if (appHost && source.hostname.toLowerCase() !== appHost && allowedHosts.indexOf(source.hostname.toLowerCase()) < 0) {
    return res.status(422).json({ success: false, status: 'Authorization Required', error: 'This short-link domain is not authorized for redirect updates.' });
  }

  const mappings = readMappings();
  const previous = mappings[slug];
  const mapping = {
    sourceUrl,
    destination,
    businessId: String(body.businessId || ''),
    campaignId: String(body.campaignId || ''),
    previousDestination: previous ? previous.destination : sourceUrl,
    status: 'Connected',
    updatedAt: new Date().toISOString(),
    history: (previous && Array.isArray(previous.history) ? previous.history : []).concat([{ destination, updatedAt: new Date().toISOString() }]).slice(-50)
  };

  const sheetsUrl = process.env.SHEETS_WEB_APP_URL || '';
  if (sheetsUrl) {
    try {
      const response = await fetch(sheetsUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ action: 'saveQrMapping', slug, mapping }) });
      const text = await response.text();
      let result;
      try { result = JSON.parse(text); } catch (error) { result = null; }
      if (!response.ok || !result || result.success !== true) throw new Error(result && result.message || 'Google Sheet mapping save failed.');
    } catch (error) {
      return res.status(502).json({ success: false, status: 'Update Failed', error: error.message });
    }
  } else {
    return res.status(503).json({ success: false, status: 'Authorization Required', error: 'Persistent QR mapping storage is not configured. Set SHEETS_WEB_APP_URL or a database adapter.' });
  }

  mappings[slug] = mapping;
  return res.status(200).json({ success: true, status: 'Connected', slug, sourceUrl, destination });
};
