const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const suggest = require('./api/suggest');

const root = __dirname;
const publicDir = path.join(root, 'public');
const port = Number(process.env.PORT) || 3000;
function loadLocalEnv() {
  const envPath = path.join(root, '.env');
  if (!fs.existsSync(envPath)) return;
  fs.readFileSync(envPath, 'utf8').split(/\r?\n/).forEach(function (line) {
    const match = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (!match || process.env[match[1]]) return;
    process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  });
}
loadLocalEnv();
const ownerEmail = process.env.OWNER_EMAIL || '';
const createPassword = process.env.CREATE_PASSWORD || process.env.OWNER_PASSWORD || '';
const dashboardPassword = process.env.DASHBOARD_PASSWORD || '';
const adminEmail = process.env.ADMIN_EMAIL || ownerEmail;
const adminPassword = process.env.ADMIN_PASSWORD || '';
const dashboardEmail = process.env.DASHBOARD_EMAIL || ownerEmail;
const dashboardPasswordValue = process.env.DASHBOARD_PASSWORD_VALUE || dashboardPassword;
const sessionSecret = process.env.SESSION_SECRET || (ownerEmail && (createPassword || dashboardPassword) ? crypto.createHash('sha256').update(ownerEmail + '|' + (createPassword || dashboardPassword)).digest('hex') : '');
const cookieName = 'ra_owner_session';
const loginHits = new Map();
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    let settled = false;
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1024 * 1024) {
        if (settled) return;
        settled = true;
        const error = new Error('Request too large');
        error.status = 413;
        reject(error);
        req.destroy();
      }
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      if (!body) return resolve({});
      try { resolve(JSON.parse(body)); } catch (error) { reject(error); }
    });
    req.on('aborted', () => {
      if (settled) return;
      settled = true;
      reject(new Error('Request aborted'));
    });
  });
}

function send(res, status, body, contentType, req) {
  const data = Buffer.isBuffer(body) ? body : Buffer.from(body);
  const acceptEncoding = req ? String(req.headers['accept-encoding'] || '') : '';
  if (data.length >= 1024 && acceptEncoding.includes('gzip')) {
    const zipped = zlib.gzipSync(data);
    res.writeHead(status, {
      'Content-Type': contentType || 'application/json; charset=utf-8',
      'Content-Encoding': 'gzip',
      'Content-Length': zipped.length,
      'Vary': 'Accept-Encoding'
    });
    res.end(zipped);
    return;
  }
  res.writeHead(status, {
    'Content-Type': contentType || 'application/json; charset=utf-8',
    'Content-Length': data.length
  });
  res.end(data);
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function parseCookies(req) {
  const result = {};
  String(req.headers.cookie || '').split(';').forEach(function (part) {
    const index = part.indexOf('=');
    if (index < 0) return;
    result[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
  });
  return result;
}

function isOwner(req) {
  const token = parseCookies(req)[cookieName];
  return !!token && !!readSession(token);
}

function ownerDestination(req) {
  const token = parseCookies(req)[cookieName];
  const session = token ? readSession(token) : null;
  return session && session.destination ? session.destination : '/dashboard.html';
}

function ownerRole(req) {
  const token = parseCookies(req)[cookieName];
  const session = token ? readSession(token) : null;
  return session && session.role ? session.role : '';
}

function base64Url(value) {
  return Buffer.from(value).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function sign(value) {
  return crypto.createHmac('sha256', sessionSecret).update(value).digest('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function createSession(destination, role) {
  const payload = base64Url(JSON.stringify({ email: ownerEmail.toLowerCase(), role: role || 'business_owner', destination, exp: Date.now() + 8 * 60 * 60 * 1000 }));
  return payload + '.' + sign(payload);
}

function readSession(token) {
  if (!sessionSecret) return null;
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const expected = sign(parts[0]);
  if (!safeEqual(parts[1], expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    if (payload.exp <= Date.now() || payload.email !== ownerEmail.toLowerCase()) return null;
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

function loginAllowed(req) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const record = loginHits.get(ip) || { count: 0, resetAt: now + 15 * 60 * 1000 };
  if (record.resetAt <= now) { record.count = 0; record.resetAt = now + 15 * 60 * 1000; }
  record.count++;
  loginHits.set(ip, record);
  return record.count <= 10;
}

function redirect(res, location) {
  res.writeHead(302, { Location: location });
  res.end();
}

const qrMappingsPath = path.join(publicDir, 'data', 'qr-mappings.json');
function readQrMappings() {
  try { return JSON.parse(fs.readFileSync(qrMappingsPath, 'utf8') || '{}'); }
  catch (error) { return {}; }
}
function writeQrMappings(mappings) {
  fs.writeFileSync(qrMappingsPath, JSON.stringify(mappings, null, 2) + '\n', 'utf8');
}

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
  const origin = String(req.headers.origin || '');
  if (origin) {
    const allowedOrigin = process.env.APP_ORIGIN || '';
    if (!allowedOrigin || origin === allowedOrigin) res.setHeader('Access-Control-Allow-Origin', origin);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'POST') {
    send(res, 405, JSON.stringify({ error: 'Method not allowed' }));
    return;
  }
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/api/login') {
    if (req.method !== 'POST') {
      send(res, 405, JSON.stringify({ error: 'Sirf POST allowed hai' }));
      return;
    }
    try {
      const body = await readJson(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!loginAllowed(req)) {
        send(res, 429, JSON.stringify({ error: 'Bahut saare login attempts. 15 minute baad dobara try karein.' }));
        return;
      }
      if (!ownerEmail || (!createPassword && !dashboardPassword)) {
        send(res, 503, JSON.stringify({ error: 'Owner login is not configured.' }));
        return;
      }
      let destination = '', role = '';
      if (adminEmail && adminPassword && safeEqual(email, adminEmail.toLowerCase()) && verifyPassword(password, adminPassword)) {
        destination = '/create.html'; role = 'admin';
      } else if (ownerEmail && createPassword && !adminPassword && safeEqual(email, ownerEmail.toLowerCase()) && verifyPassword(password, createPassword)) {
        destination = '/create.html'; role = 'admin';
      } else if (dashboardEmail && dashboardPasswordValue && safeEqual(email, dashboardEmail.toLowerCase()) && verifyPassword(password, dashboardPasswordValue)) {
        destination = '/dashboard.html'; role = 'business_owner';
      }
      if (destination) {
        if (!sessionSecret) {
          send(res, 503, JSON.stringify({ error: 'SESSION_SECRET is not configured.' }));
          return;
        }
        const token = createSession(destination, role);
        const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Set-Cookie': cookieName + '=' + token + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=28800' + secure,
          'Cache-Control': 'no-store'
        });
        res.end(JSON.stringify({ ok: true, destination }));
        return;
      }
      send(res, 401, JSON.stringify({ error: 'Email ya password galat hai.' }));
    } catch (error) {
      send(res, error.status || 400, JSON.stringify({ error: 'Invalid JSON request' }));
    }
    return;
  }
  if (url.pathname === '/api/qr-mappings') {
    if (req.method !== 'POST') {
      send(res, 405, JSON.stringify({ error: 'Sirf POST allowed hai' }));
      return;
    }
    if (!isOwner(req)) {
      send(res, 401, JSON.stringify({ error: 'Dynamic QR mapping ke liye owner login zaroori hai.' }));
      return;
    }
    try {
      const body = await readJson(req);
      const generated = body.generated === true;
      const generatedSlug = String(body.slug || '').trim().replace(/^\/+|\/+$/g, '') || (crypto.randomBytes(8).toString('hex'));
      const appOrigin = process.env.APP_ORIGIN || `http://${req.headers.host || 'localhost:3000'}`;
      let sourceUrl = String(body.sourceUrl || '').trim();
      if (generated) sourceUrl = `${appOrigin.replace(/\/+$/, '')}/q/${generatedSlug}`;
      let source;
      try { source = new URL(sourceUrl); } catch (error) { source = null; }
      const slug = generated ? generatedSlug : (String(body.slug || '').trim().replace(/^\/+|\/+$/g, '') || (source ? source.pathname.split('/').filter(Boolean).pop() : ''));
      const destination = String(body.destination || '').trim();
      if (!source || !/^[a-z0-9_-]{1,80}$/i.test(slug) || !/^https?:\/\//i.test(destination)) {
        send(res, 400, JSON.stringify({ error: 'Valid source QR URL, slug aur destination required hain.' }));
        return;
      }
      const provider = String(body.provider || 'custom').toLower();
      let appHost = '';
      if (appOrigin) { try { appHost = new URL(appOrigin).hostname.toLowerCase(); } catch (error) { appHost = ''; } }
      const allowedShortHosts = String(process.env.QR_SHORT_LINK_HOSTS || '').split(',').map(function (host) { return host.trim().toLowerCase(); }).filter(Boolean);
      if (provider !== 'custom' || (source.protocol !== 'https:' && process.env.NODE_ENV === 'production')) {
        send(res, 422, JSON.stringify({ success: false, status: 'Authorization Required', error: 'External provider credentials unavailable. QR image upload/decoding only; destination not changed.' }));
        return;
      }
      if (appHost && source.hostname.toLowerCase() !== appHost && allowedShortHosts.indexOf(source.hostname.toLowerCase()) < 0) {
        send(res, 422, JSON.stringify({ success: false, status: 'Authorization Required', error: 'This short-link domain is not authorized for server-side redirect updates.' }));
        return;
      }
      const mappings = readQrMappings();
      const previous = mappings[slug];
      mappings[slug] = { sourceUrl, destination, businessId: String(body.businessId || ''), campaignId: String(body.campaignId || ''), previousDestination: previous ? previous.destination : sourceUrl, status: 'Connected', updatedAt: new Date().toISOString(), history: (previous && Array.isArray(previous.history) ? previous.history : []).concat([{ destination, updatedAt: new Date().toISOString() }]).slice(-50) };
      const sheetsUrl = process.env.SHEETS_WEB_APP_URL || '';
      if (!sheetsUrl) {
        send(res, 503, JSON.stringify({ success: false, status: 'Authorization Required', error: 'Persistent QR mapping storage is not configured. Set SHEETS_WEB_APP_URL.' }));
        return;
      }
      try {
        const response = await fetch(sheetsUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ action: 'saveQrMapping', slug, mapping: mappings[slug] }) });
        const text = await response.text();
        let result;
        try { result = JSON.parse(text); } catch (error) { result = null; }
        if (!response.ok || !result || result.success !== true) throw new Error(result && result.message ? result.message : 'Google Sheet mapping save failed.');
      } catch (error) {
        send(res, 502, JSON.stringify({ success: false, status: 'Update Failed', error: error.message }));
        return;
      }
      if (process.env.NODE_ENV !== 'production') writeQrMappings(mappings);
      send(res, 200, JSON.stringify({ success: true, status: 'Connected', slug, sourceUrl, destination }));
    } catch (error) {
      send(res, error.status || 400, JSON.stringify({ error: error.status === 413 ? 'Request too large' : 'QR mapping save nahi hua.' }));
    }
    return;
  }
  if (url.pathname === '/api/campaigns') {
    if (!isOwner(req)) {
      send(res, 401, JSON.stringify({ error: 'Owner login required.' }));
      return;
    }
    try {
      if (req.method === 'GET') {
        const sheetsUrl = process.env.SHEETS_WEB_APP_URL || '';
        if (!sheetsUrl) { send(res, 503, JSON.stringify({ error: 'Persistent campaign storage is not configured.' })); return; }
        const target = new URL(sheetsUrl); target.searchParams.set('action', 'listCampaigns'); target.searchParams.set('businessId', url.searchParams.get('businessId') || '');
        const response = await fetch(target.href);
        const text = await response.text();
        let result;
        try { result = JSON.parse(text); } catch (error) { result = null; }
        if (!response.ok || !result || result.success !== true) throw new Error(result && result.message ? result.message : 'Campaign retrieval failed.');
        send(res, 200, JSON.stringify({ success: true, campaigns: result.campaigns || [] }));
        return;
      }
      if (req.method !== 'POST') { send(res, 405, JSON.stringify({ error: 'Sirf POST/GET allowed hai' })); return; }
      const body = await readJson(req);
      const campaign = body.campaign || body;
      const campaignId = String(campaign.campaignId || '').trim();
      const businessId = String(campaign.businessId || '').trim();
      const name = String(campaign.name || '').trim().slice(0, 80);
      if (!businessId || !name) { send(res, 400, JSON.stringify({ error: 'Business ID and campaign name required.' })); return; }
      const sheetsUrl = process.env.SHEETS_WEB_APP_URL || '';
      if (!sheetsUrl) { send(res, 503, JSON.stringify({ error: 'Persistent campaign storage is not configured.' })); return; }
      const response = await fetch(sheetsUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ action: 'saveCampaign', campaign: { campaignId: campaignId || crypto.randomUUID(), businessId, name, qrId: campaign.qrId || '', destination: campaign.destination || '', status: campaign.status || 'active', createdAt: campaign.createdAt || new Date().toISOString() } }) });
      const text = await response.text();
      let result;
      try { result = JSON.parse(text); } catch (error) { result = null; }
      if (!response.ok || !result || result.success !== true) throw new Error(result && result.message ? result.message : 'Campaign save failed.');
      send(res, 200, JSON.stringify(result));
    } catch (error) {
      send(res, error.status || 502, JSON.stringify({ error: error.message || 'Campaign request failed.' }));
    }
    return;
  }
  if (url.pathname === '/api/logout') {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Set-Cookie': cookieName + '=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' + secure,
      'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify({ ok: true }));
    return;
  }
  if (url.pathname === '/api/suggest') {
    if (req.method !== 'POST') {
      send(res, 405, JSON.stringify({ error: 'Sirf POST allowed hai' }));
      return;
    }
    try {
      const body = await readJson(req);
      await suggest({
        method: req.method,
        body,
        headers: req.headers
      }, {
        status(code) {
          this.code = code;
          return this;
        },
        json(value) {
          return send(res, this.code || 200, JSON.stringify(value));
        }
      });
    } catch (error) {
      send(res, error.status || 400, JSON.stringify({ error: error.status === 413 ? 'Request too large' : 'Invalid JSON request' }));
    }
    return;
  }

  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch (error) {
    send(res, 400, 'Bad request', 'text/plain; charset=utf-8');
    return;
  }
  if (pathname.startsWith('/q/')) {
    const slug = pathname.slice(3).replace(/\/+$/, '');
    if (!/^[a-z0-9_-]{1,80}$/i.test(slug)) {
      send(res, 404, 'Invalid short-link QR', 'text/plain; charset=utf-8');
      return;
    }
    const mappings = readQrMappings();
    let mapping = mappings[slug];
    if (!mapping && process.env.SHEETS_WEB_APP_URL) {
      try {
        const sheetUrl = new URL(process.env.SHEETS_WEB_APP_URL);
        sheetUrl.searchParams.set('action', 'getQrMapping');
        sheetUrl.searchParams.set('slug', slug);
        const response = await fetch(sheetUrl.href);
        if (response.ok) {
          const result = await response.json();
          if (result.success && result.mapping) mapping = result.mapping;
        }
      } catch (error) {}
    }
    if (!mapping || !/^https?:\/\//i.test(String(mapping.destination || ''))) {
      send(res, 404, 'Dynamic QR mapping nahi mila', 'text/plain; charset=utf-8');
      return;
    }
    if (process.env.SHEETS_WEB_APP_URL) {
      fetch(process.env.SHEETS_WEB_APP_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ action: 'addAnalyticsEvent', businessId: String(mapping.businessId || slug), campaignId: String(mapping.campaignId || ''), event: 'qr_scan', timestamp: new Date().toISOString() }) }).catch(function(){});
    }
    redirect(res, mapping.destination);
    return;
  }
  if (pathname === '/') pathname = '/index.html';
  if ((pathname === '/index.html' || pathname === '/create.html' || pathname === '/dashboard.html') && !isOwner(req)) {
    redirect(res, '/login.html');
    return;
  }
  if (pathname === '/create.html' && isOwner(req) && ownerRole(req) !== 'admin') { redirect(res, '/dashboard.html'); return; }
  if (pathname === '/dashboard.html' && isOwner(req) && ownerRole(req) === 'admin') { redirect(res, '/create.html'); return; }
  if (pathname === '/login.html' && isOwner(req)) {
    redirect(res, ownerDestination(req));
    return;
  }
  const filePath = path.resolve(publicDir, '.' + pathname);
  if (filePath !== publicDir && !filePath.startsWith(publicDir + path.sep)) {
    send(res, 403, 'Forbidden', 'text/plain; charset=utf-8');
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      send(res, 404, 'Not found', 'text/plain; charset=utf-8');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const isHtml = ext === '.html';
    if (isHtml) res.setHeader('Cache-Control', 'no-cache');
    else if (/^(\.css|\.js|\.svg|\.png|\.jpg|\.jpeg|\.webp|\.ico)$/.test(ext)) res.setHeader('Cache-Control', 'public, max-age=86400, must-revalidate');
    else res.setHeader('Cache-Control', 'public, max-age=3600');
    send(res, 200, data, mimeTypes[ext] || 'application/octet-stream', req);
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Review Assistant running at http://localhost:${port}`);
});
