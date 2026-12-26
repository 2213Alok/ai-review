(function (root) {
  var STORAGE_KEY = 'ra_language';
  var DICT = {
    hi: {
      'login.title': 'Hi',
      'login.sub': 'Apna account login karke shuru karein.',
      'login.email': 'Email ID',
      'login.password': 'Password',
      'login.show': 'Dikhao',
      'login.hide': 'Chhupao',
      'login.submit': 'Login',
      'login.checking': 'Checking...',
      'login.failed': 'Login failed.',
      'index.subtitle': 'Har business ke liye alag review page aur QR. Customer apna asli experience likhta hai, hum sirf words banane mein madad karte hain.',
      'index.owner': 'Business owner',
      'index.dashboard': 'Business dashboard',
      'index.new': 'Naya business add karein',
      'index.customer': 'Customer ke liye',
      'index.scan': 'Review page kholne ke liye business ka QR scan karein.',
      'logout': 'Logout',
      'dashboard.title': 'Business dashboard',
      'dashboard.sub': 'Saved business details aur real local analytics.',
      'dashboard.new': 'Naya business',
      'dashboard.overview': 'Overview',
      'dashboard.businesses': 'My Businesses',
      'dashboard.qrs': 'QR Codes',
      'dashboard.pages': 'Review Pages',
      'dashboard.analytics': 'Analytics',
      'dashboard.account': 'Account / New Business',
      'dashboard.totalBusinesses': 'Total Businesses',
      'dashboard.totalQrs': 'Total QR Codes',
      'dashboard.opens': 'QR/Page Opens',
      'dashboard.clicks': 'Google Link Clicks',
      'dashboard.savedHint': 'Business details aur QR link is browser mein save rehte hain. Customer devices ki local analytics isi dashboard mein dikhti hai.',
      'dashboard.business': 'Business',
      'dashboard.qrCode': 'QR code',
      'dashboard.actions': 'Actions',
      'dashboard.empty': 'Abhi koi business save nahi hai.',
      'dashboard.campaigns': 'QR Campaigns',
      'dashboard.allBusinesses': 'Sab businesses',
      'dashboard.campaignName': 'Campaign name',
      'dashboard.createCampaign': 'Campaign create karein',
      'dashboard.campaignHint': 'Campaign data Google Sheet se load hota hai.',
      'dashboard.reports': 'Reports',
      'dashboard.exportCsv': 'CSV export',
      'dashboard.clickHint': 'Google Review link clicks ko published reviews nahi mana jayega.',
      'dashboard.export': 'Export (slug wale businesses)',
      'dashboard.exportHint': 'Export JSON ko public/data/businesses.json mein paste karke site publish karein.',
      'create.title': 'Naya business add karein',
      'create.sub': 'Sirf business ka naam aur Google review link zaroori hai. Baki details optional hain aur bina bhare bhi page aur QR ban jayega.',
      'create.business': '1. Business',
      'create.services': '2. Services',
      'create.branding': '3. Branding',
      'create.qr': '4. QR',
      'create.preview': '5. Preview',
      'create.back': 'Back',
      'create.next': 'Next',
      'create.pageOpen': 'Page Open',
      'create.output': 'Aapka review page',
      'create.linkCopy': 'Link copy',
      'create.page': 'Page kholein',
      'create.whatsapp': 'WhatsApp par bhejein',
      'create.downloadPng': 'PNG download',
      'create.downloadJpg': 'JPG download',
      'create.downloadSvg': 'SVG download',
      'create.print': 'PDF save / Poster print',
      'review.noscript': 'Is page ke liye JavaScript on karein.',
      'review.share': 'Apna experience Google par share karein',
      'review.help': 'Review likhne mein madad chahiye?',
      'review.give': 'Google par review dein',
      'review.follow': 'Follow Us',
      'review.helperTitle': 'Apne review mein madad lein',
      'review.helperSub': 'Sabhi options yahin milenge. Suggestion chunne par woh copy hoga aur Google review khulega; wahan review box mein paste karein.',
      'review.rating': 'Rating chunein',
      'review.language': 'Language',
      'review.note': 'Apne anubhav ka ek chhota note (optional)',
      'review.new': 'Naye review options dekhein'
    },
    en: {
      'login.title': 'Hello',
      'login.sub': 'Log in to your account to get started.',
      'login.email': 'Email address',
      'login.password': 'Password',
      'login.show': 'Show',
      'login.hide': 'Hide',
      'login.submit': 'Log in',
      'login.checking': 'Checking...',
      'login.failed': 'Login failed.',
      'index.subtitle': 'Create a unique review page and QR code for every business. Customers share their real experience while we help with the wording.',
      'index.owner': 'Business owner',
      'index.dashboard': 'Business dashboard',
      'index.new': 'Add new business',
      'index.customer': 'For customers',
      'index.scan': 'Scan the business QR code to open the review page.',
      'logout': 'Log out',
      'dashboard.title': 'Business dashboard',
      'dashboard.sub': 'Saved business details and live local analytics.',
      'dashboard.new': 'New business',
      'dashboard.overview': 'Overview',
      'dashboard.businesses': 'My businesses',
      'dashboard.qrs': 'QR codes',
      'dashboard.pages': 'Review pages',
      'dashboard.analytics': 'Analytics',
      'dashboard.account': 'Account / new business',
      'dashboard.totalBusinesses': 'Total businesses',
      'dashboard.totalQrs': 'Total QR codes',
      'dashboard.opens': 'QR/page opens',
      'dashboard.clicks': 'Google link clicks',
      'dashboard.savedHint': 'Business details and QR links are saved in this browser. Customer analytics appear in this dashboard.',
      'dashboard.business': 'Business',
      'dashboard.qrCode': 'QR code',
      'dashboard.actions': 'Actions',
      'dashboard.empty': 'No businesses are saved yet.',
      'dashboard.campaigns': 'QR campaigns',
      'dashboard.allBusinesses': 'All businesses',
      'dashboard.campaignName': 'Campaign name',
      'dashboard.createCampaign': 'Create campaign',
      'dashboard.campaignHint': 'Campaign data is loaded from Google Sheets.',
      'dashboard.reports': 'Reports',
      'dashboard.exportCsv': 'Export CSV',
      'dashboard.clickHint': 'Google Review link clicks are not counted as published reviews.',
      'dashboard.export': 'Export (slug-based businesses)',
      'dashboard.exportHint': 'Paste the exported JSON into public/data/businesses.json to publish the site.',
      'create.title': 'Add new business',
      'create.sub': 'Only the business name and Google review link are required. Other details are optional and a page and QR code will still be generated.',
      'create.business': '1. Business',
      'create.services': '2. Services',
      'create.branding': '3. Branding',
      'create.qr': '4. QR',
      'create.preview': '5. Preview',
      'create.back': 'Back',
      'create.next': 'Next',
      'create.pageOpen': 'Open page',
      'create.output': 'Your review page',
      'create.linkCopy': 'Copy link',
      'create.page': 'Open page',
      'create.whatsapp': 'Send on WhatsApp',
      'create.downloadPng': 'Download PNG',
      'create.downloadJpg': 'Download JPG',
      'create.downloadSvg': 'Download SVG',
      'create.print': 'Save PDF / print poster',
      'review.noscript': 'Enable JavaScript to use this page.',
      'review.share': 'Share your experience on Google',
      'review.help': 'Need help writing a review?',
      'review.give': 'Leave a Google review',
      'review.follow': 'Follow us',
      'review.helperTitle': 'Get help with your review',
      'review.helperSub': 'Choose an option to copy it and open Google Reviews. Paste the review into the review box.',
      'review.rating': 'Choose a rating',
      'review.language': 'Language',
      'review.note': 'A short note about your experience (optional)',
      'review.new': 'See new review options'
    }
  };
  function get() {
    try { return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'hi'; } catch (e) { return 'hi'; }
  }
  function set(lang) {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
  }
  function t(key) {
    var lang = get();
    return (DICT[lang] && DICT[lang][key]) || (DICT.hi[key] || key);
  }
  function apply() {
    var lang = get();
    document.documentElement.lang = lang === 'en' ? 'en' : 'hi';
    [].forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    [].forEach.call(document.querySelectorAll('[data-i18n-placeholder]'), function (el) {
      el.placeholder = t(el.getAttribute('data-i18n-placeholder'));
    });
  }
  function ensureToggle() {
    var toggle = document.getElementById('raLanguageToggle');
    if (!toggle) {
      toggle = document.createElement('button');
      toggle.id = 'raLanguageToggle';
      toggle.type = 'button';
      toggle.className = 'ra-language-toggle';
      document.body.appendChild(toggle);
    }
    var lang = get();
    toggle.textContent = lang === 'hi' ? 'English' : 'Hindlish';
    toggle.setAttribute('aria-label', lang === 'hi' ? 'Switch to English' : 'Switch to Hindlish');
  }
  function change(lang) {
    set(lang);
    apply();
    ensureToggle();
  }
  function init() {
    apply();
    ensureToggle();
    var toggle = document.getElementById('raLanguageToggle');
    if (toggle) toggle.onclick = function () { change(get() === 'hi' ? 'en' : 'hi'); };
  }
  root.RAI = { get: get, set: change, t: t, apply: apply };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : this);
