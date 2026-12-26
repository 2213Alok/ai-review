(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.RA = f(); })(typeof self !== 'undefined' ? self : this, function () {
  var ASPECTS = [
    { id: 'staff', label: 'Staff', pos: { hi: 'staff ka behavior achha aur helpful tha', en: 'the staff was polite and helpful' }, neg: { hi: 'staff ka behavior theek nahi tha', en: 'the staff behaviour was not good' } },
    { id: 'clean', label: 'Safai', pos: { hi: 'jagah saaf-suthri thi', en: 'the place was clean' }, neg: { hi: 'safai ki kami thi', en: 'cleanliness needs improvement' } },
    { id: 'quality', label: 'Quality', pos: { hi: 'service ki quality achhi thi', en: 'the quality of service was good' }, neg: { hi: 'quality ummeed se kam thi', en: 'the quality was below expectations' } },
    { id: 'time', label: 'Time', pos: { hi: 'kaam time par ho gaya', en: 'the work was done on time' }, neg: { hi: 'kaafi der lagi', en: 'it took too long' } },
    { id: 'price', label: 'Price', pos: { hi: 'price sahi aur value for money thi', en: 'the pricing was fair and good value' }, neg: { hi: 'price zyada lagi', en: 'the pricing felt high' } },
    { id: 'explain', label: 'Samjhaya', pos: { hi: 'sab kuch achhe se samjhaya gaya', en: 'everything was explained clearly' }, neg: { hi: 'cheezein clearly nahi samjhayi gayi', en: 'things were not explained clearly' } }
  ];
  var PRESETS = {
    salon: { n: 'Salon / Parlour', s: ['Haircut', 'Facial', 'Makeup'] }, clinic: { n: 'Clinic / Hospital', s: ['Consultation', 'Checkup', 'Treatment'] },
    restaurant: { n: 'Restaurant / Cafe', s: ['Dine-in', 'Takeaway', 'Delivery'] }, shop: { n: 'Shop / Showroom', s: ['Purchase', 'Repair', 'Home delivery'] },
    service: { n: 'Home / Local Service', s: ['Installation', 'Repair', 'Maintenance'] }, coaching: { n: 'Coaching / Institute', s: ['Classroom course', 'Online course', 'Counselling'] },
    other: { n: 'Other', s: ['Service 1', 'Service 2'] }
  };
  var REVIEW_HOSTS = ['g.page', 'search.google.com', 'google.com', 'maps.app.goo.gl', 'goo.gl', 'g.co'];
  function host(u) { try { var x = new URL(u); return x.protocol === 'https:' ? x.hostname.toLowerCase() : null; } catch (e) { return null; } }
  function inHosts(u, l) { var h = host(u); return !!h && l.some(function (d) { return h === d || h.slice(-d.length - 1) === '.' + d; }); }
  function isGoogleReviewHost(u) {
    var h = host(u);
    if (!h) return false;
    if (inHosts(u, REVIEW_HOSTS)) return true;
    return /(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(h);
  }
  function clean(s, m) { return typeof s === 'string' ? s.replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, m) : ''; }
  function norm(v) { return /^https?:\/\//i.test(v) ? v.replace(/^http:\/\//i, 'https://') : 'https://' + v; }
  function onColor(h) { var n = parseInt(h.slice(1), 16), l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; return l > 0.6 ? '#10262b' : '#ffffff'; }
  function sanitize(r) {
    r = r || {}; var s = r.social || {}, e = [], c = { v: 1, social: {} };
    c.name = clean(r.name, 80); if (!c.name) e.push('Business ka naam likhein.');
    var lc = clean(r.loc, 60); if (lc) c.loc = lc;
    var rv = clean(r.review, 500);
    if (/^ChIJ[\w-]{10,}$/.test(rv)) c.review = 'https://search.google.com/local/writereview?placeid=' + rv;
    else if (isGoogleReviewHost(rv)) c.review = rv;
    else e.push('Google review link sahi nahi hai (g.page / google.com link ya Place ID chahiye).');
    c.cat = PRESETS[r.cat] ? r.cat : 'other';
    c.color = /^#[0-9a-fA-F]{6}$/.test(r.color) ? r.color : '#0f6b73';
    c.secondaryColor = /^#[0-9a-fA-F]{6}$/.test(r.secondaryColor) ? r.secondaryColor : '#f59e0b';
    c.backgroundColor = /^#[0-9a-fA-F]{6}$/.test(r.backgroundColor) ? r.backgroundColor : '#ffffff';
    c.textColor = /^#[0-9a-fA-F]{6}$/.test(r.textColor) ? r.textColor : '#10262b';
    c.buttonColor = /^#[0-9a-fA-F]{6}$/.test(r.buttonColor) ? r.buttonColor : c.color;
    var title = clean(r.title, 80), instruction = clean(r.instruction, 160);
    if (title) c.title = title;
    if (instruction) c.instruction = instruction;
    var logo = typeof r.logo === 'string' ? r.logo : '';
    if (logo.length <= 410000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]*={0,2}$/.test(logo)) c.logo = logo;
    c.services = (Array.isArray(r.services) ? r.services : String(r.services || '').split(/[,\n]/)).map(function (x) { return clean(x, 40); }).filter(Boolean).slice(0, 8);
    var v = clean(s.ig, 200);
    if (v) {
      var h = v.replace(/^@/, '');
      if (/^[A-Za-z0-9._]{1,30}$/.test(h)) c.social.ig = 'https://instagram.com/' + h;
      else if (inHosts(norm(v), ['instagram.com'])) c.social.ig = norm(v);
      else e.push('Instagram handle/link sahi nahi hai.');
    }
    v = clean(s.yt, 300); if (v) { if (inHosts(norm(v), ['youtube.com', 'youtu.be'])) c.social.yt = norm(v); else e.push('YouTube link sahi nahi hai.'); }
    v = clean(s.wa, 120); if (v) { var w = (v.match(/wa\.me\/(\d{8,15})/) || [])[1] || v.replace(/[\s+\-()]/g, ''); if (/^\d{10}$/.test(w)) w = '91' + w; if (/^\d{8,15}$/.test(w)) c.social.wa = 'https://wa.me/' + w; else e.push('WhatsApp number sahi nahi hai (10 digit ya country code ke saath).'); }
    v = clean(s.web, 300); if (v) { if (host(norm(v)) && host(norm(v)).indexOf('.') > 0) c.social.web = norm(v); else e.push('Website link sahi nahi hai.'); }
    v = clean(s.fb, 300); if (v) { if (inHosts(norm(v), ['facebook.com', 'fb.com', 'fb.me'])) c.social.fb = norm(v); else e.push('Facebook link sahi nahi hai.'); }
    return { config: c, errors: e };
  }
  function enc(c) { var j = JSON.stringify(c), b = typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(j))) : Buffer.from(j, 'utf8').toString('base64'); return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function dec(s) { if (typeof s !== 'string' || s.length > 6000) return null; try { var b = s.replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; return JSON.parse(typeof atob === 'function' ? decodeURIComponent(escape(atob(b))) : Buffer.from(b, 'base64').toString('utf8')); } catch (e) { return null; } }
  var ANALYTICS_KEY = 'ra_analytics';
  function analyticsId(c) {
    var s = clean(c.review, 500).toLowerCase(), h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  function readAnalytics(storage, c) {
    var zero = { opens: 0, clicks: 0 };
    try {
      var all = JSON.parse(storage.getItem(ANALYTICS_KEY) || '{}'), value = all[analyticsId(c)] || {};
      return { opens: Number(value.opens) || 0, clicks: Number(value.clicks) || 0 };
    } catch (e) { return zero; }
  }
  function track(storage, c, event) {
    if (event !== 'opens' && event !== 'clicks') return false;
    try {
      var all = JSON.parse(storage.getItem(ANALYTICS_KEY) || '{}'), id = analyticsId(c);
      if (!all || typeof all !== 'object' || Array.isArray(all)) all = {};
      if (!all[id] || typeof all[id] !== 'object' || Array.isArray(all[id])) all[id] = { opens: 0, clicks: 0 };
      all[id][event] = (Number(all[id][event]) || 0) + 1;
      storage.setItem(ANALYTICS_KEY, JSON.stringify(all));
      return true;
    } catch (e) { return false; }
  }
  function clearAnalytics(storage, c) {
    try {
      var all = JSON.parse(storage.getItem(ANALYTICS_KEY) || '{}');
      if (all && typeof all === 'object') delete all[analyticsId(c)];
      storage.setItem(ANALYTICS_KEY, JSON.stringify(all || {}));
      return true;
    } catch (e) { return false; }
  }
  return { ASPECTS: ASPECTS, PRESETS: PRESETS, sanitize: sanitize, enc: enc, dec: dec, onColor: onColor, analyticsId: analyticsId, readAnalytics: readAnalytics, track: track, clearAnalytics: clearAnalytics };
});
