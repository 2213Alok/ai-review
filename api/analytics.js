const auth = require('./_auth');

module.exports = async function handler(req, res) {
  auth.setSecurityHeaders(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Sirf POST allowed hai' });
  const body = req.body || {};
  const event = String(body.event || '');
  const allowed = ['qr_scan', 'page_view', 'rating', 'ai_request', 'copy', 'google_click'];
  if (allowed.indexOf(event) < 0) return res.status(400).json({ error: 'Unsupported analytics event.' });
  const businessId = String(body.businessId || '').trim().slice(0, 80);
  const campaignId = String(body.campaignId || '').trim().slice(0, 80);
  if (!businessId) return res.status(400).json({ error: 'Business ID required.' });
  const sheetsUrl = process.env.SHEETS_WEB_APP_URL || '';
  if (!sheetsUrl) return res.status(503).json({ error: 'Persistent analytics storage is not configured.' });
  try {
    const response = await fetch(sheetsUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ action: 'addAnalyticsEvent', businessId, campaignId, event, timestamp: new Date().toISOString() }) });
    const text = await response.text();
    let result;
    try { result = JSON.parse(text); } catch (error) { result = null; }
    if (!response.ok || !result || result.success !== true) throw new Error(result && result.message || 'Analytics save failed.');
    return res.status(200).json({ success: true });
  } catch (error) {
    return res.status(502).json({ error: error.message });
  }
};
