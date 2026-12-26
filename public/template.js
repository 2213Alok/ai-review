(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ReviewTemplates = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  var T = {
    en: {
      and: 'and',
      svc: ['I came for {x}.', 'I went there for {x}.', 'I visited for {x}.', 'Went in for {x}.'],
      pos: ['What I liked: {x}.', 'What stood out: {x}.', 'I noticed that {x}.', 'Honestly, {x}.', 'I liked that {x}.'],
      neg: ['What could be better: {x}.', 'One small thing: {x}.', 'Only issue: {x}.'],
      neglow: ['Main problems: {x}.', 'What went wrong: {x}.', 'The issues I faced: {x}.'],
      open: {
        5: ['Had a wonderful experience at {biz}.', 'Really happy with my visit to {biz}.', '{biz} exceeded my expectations.', 'I had a great time at {biz}.', 'My experience with {biz} was excellent.'],
        4: ['Good experience at {biz}.', 'Quite happy with {biz}.', 'A nice visit to {biz}.', 'I enjoyed my visit to {biz}.', 'My experience at {biz} was quite good.'],
        3: ['My visit to {biz} was okay.', 'Average experience at {biz}.', 'A mixed experience at {biz}.', 'My experience at {biz} was fair.', 'Some good and some average parts at {biz}.'],
        2: ['I was not very happy with my visit to {biz}.', 'Disappointed with {biz}.', 'Below my expectations at {biz}.', 'My visit to {biz} could have been better.', 'A less-than-satisfactory experience at {biz}.'],
        1: ['Very disappointed with {biz}.', 'Bad experience at {biz}.', 'I had a poor experience at {biz}.', 'My experience at {biz} was very unsatisfactory.', 'I was unhappy with my visit to {biz}.']
      },
      locOpen: {
        p: ['Had a great visit to {biz} in {loc}.', '{biz} in {loc} really impressed me.', 'Happy with {biz}, {loc}.'],
        m: ['My visit to {biz} in {loc} was okay.', 'A mixed experience at {biz}, {loc}.'],
        n: ['Disappointed with {biz} in {loc}.', 'Not a good visit to {biz}, {loc}.']
      },
      close: { 5: ['Highly recommended.', 'Would happily visit again.', 'Thank you!', 'Will be back.'], 4: ['Would visit again.', 'Recommended.', ''],
        3: ['', 'Hope it gets better.', ''], 2: ['Hope they improve.', '', 'Needs improvement.'], 1: ['Hope the team improves.', '', 'Needs a lot of improvement.'] }
    },
    hi: {
      and: 'aur',
      svc: ['Maine {x} ke liye visit kiya.', 'Main {x} ke liye gaya tha.', '{x} ke liye aana hua tha.', 'Yahan {x} karwane aaya tha.'],
      pos: ['Mujhe yeh achha laga: {x}.', 'Sabse achhi baat yeh rahi ki {x}.', 'Maine notice kiya ki {x}.', 'Khaas baat: {x}.', 'Sach bolun to {x}.'],
      neg: ['Jo behtar ho sakta hai: {x}.', 'Bas ek chhoti si baat: {x}.', 'Thoda sudhaar ho sakta hai: {x}.'],
      neglow: ['Mujhe yeh dikkat aayi: {x}.', 'Problem yeh rahi ki {x}.', 'Sabse badi dikkat yeh thi ki {x}.'],
      open: {
        5: ['{biz} ka experience bahut badhiya raha.', '{biz} se main bahut khush hoon.', '{biz} ne meri ummeed se zyada diya.', '{biz} mein mera experience kaafi achha raha.', '{biz} ke saath mera anubhav shandaar raha.'],
        4: ['{biz} ka experience achha raha.', '{biz} se main kaafi santusht hoon.', '{biz} mein visit achha raha.', '{biz} mein mera anubhav achha tha.', '{biz} se main kul milakar khush hoon.'],
        3: ['{biz} ka experience theek-thaak raha.', '{biz} mein mixed experience raha.', '{biz} mein visit average raha.', '{biz} ke saath mera anubhav mila-jula raha.', '{biz} ka experience na bahut achha na bura tha.'],
        2: ['{biz} se main zyada khush nahi hoon.', '{biz} mein experience ummeed se kam raha.', '{biz} ne mujhe nirash kiya.', '{biz} ka experience behtar ho sakta tha.', '{biz} mein mera anubhav kuch khaas nahi raha.'],
        1: ['{biz} ka experience bahut kharab raha.', '{biz} se main bahut nirash hoon.', '{biz} mein mera experience achha nahi raha.', '{biz} se mera anubhav kaafi kharab raha.', '{biz} ki visit se main bilkul khush nahi tha.']
      },
      locOpen: {
        p: ['{loc} ke {biz} mein mera experience bahut achha raha.', '{loc} mein {biz} ki service se main khush hoon.', '{biz}, {loc} - experience badhiya raha.'],
        m: ['{loc} ke {biz} ka experience theek-thaak raha.', '{biz}, {loc} mein mila-jula experience raha.'],
        n: ['{loc} ke {biz} se mujhe nirasha hui.', '{biz}, {loc} mein experience achha nahi raha.']
      },
      close: { 5: ['Zaroor recommend hai.', 'Dobara zaroor aana hoga.', 'Dhanyavaad!', 'Sabko suggest karne layak jagah hai.'], 4: ['Dobara aana hoga.', 'Recommend hai.', ''],
        3: ['', 'Umeed hai aage behtar hoga.', ''], 2: ['Umeed hai ve sudhaar karenge.', '', 'Sudhaar ki zaroorat hai.'], 1: ['Umeed hai team sudhaar karegi.', '', 'Bahut sudhaar ki zaroorat hai.'] }
    }
  };
  var LANGUAGES = [{ code: 'hi', label: 'Hinglish', prompt: 'Hinglish (Hindi written in Roman letters)' }, { code: 'en', label: 'English', prompt: 'English' }];
  var STYLES = ['normal', 'short', 'casual', 'long', 'story'];
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fill(t, k, v) { return t.split('{' + k + '}').join(v); }
  function list(a, w) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ' + w + ' ' + a[a.length - 1]; }
  function endp(s) { return /[.!?\u0964]$/.test(s) ? s : s + '.'; }
  function plain(s) { return String(s || '').replace(/[#*]/g, '').replace(/\s+/g, ' ').trim(); }
  function one(p, L, s, st, includeLoc) {
    var biz = p.biz || 'this place', loc = (p.loc || '').trim(), g = s >= 4 ? 'p' : s === 3 ? 'm' : 'n', short = st === 'short', long = st === 'long',
      svc = p.services || [], pos = p.positives || [], neg = p.negatives || [], note = plain(p.note);
    if (short) { pos = shuffle(pos).slice(0, 1); neg = shuffle(neg).slice(0, 1); svc = shuffle(svc).slice(0, 1); }
    var op = loc && includeLoc ? rnd(L.locOpen[g]) : rnd(L.open[s]), facts = [];
    if (svc.length) facts.push(fill(rnd(L.svc), 'x', list(svc, L.and)));
    if (pos.length) facts.push(fill(rnd(L.pos), 'x', list(pos, L.and)));
    if (neg.length) facts.push(fill(rnd(s <= 2 ? L.neglow : L.neg), 'x', list(neg, L.and)));
    if (st === 'casual' || st === 'story') facts = shuffle(facts);
    var parts = [fill(fill(op, 'biz', biz), 'loc', loc)].concat(facts);
    if (note) parts.push(endp(note));
    var c = rnd(L.close[s]);
    if (c && (long || Math.random() < (short ? 0.6 : 0.75))) parts.push(c);
    var t = parts.join(' ');
    if (st === 'casual' && s >= 4 && Math.random() < 0.5) t += ' ' + rnd(['\uD83D\uDE42', '\uD83D\uDC4D', '\uD83D\uDE0A', '\u2728']);
    return t;
  }
  function normalized(t) { return String(t || '').toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, ' ').trim(); }
  function build(p, seed) {
    var L = T[p.lang] || T.en, s = Math.min(5, Math.max(1, p.stars | 0)), out = [], seen = {}, avoided = {}, n = 0;
    (p.avoid || []).forEach(function (t) { avoided[normalized(t)] = true; });
    var offset = ((Number(seed) || 0) % STYLES.length + STYLES.length) % STYLES.length;
    while (out.length < 5 && n < 300) {
      var style = out.length === 0 ? 'normal' : STYLES[(out.length + offset) % STYLES.length];
      var t = plain(one(p, L, s, style, !!(p.loc || '').trim() && out.length < 2)), key = normalized(t);
      n++;
      if (!seen[key] && !avoided[key]) { seen[key] = 1; out.push(t); }
    }
    if (out.length < 5) {
      for (var i = 0; i < 120 && out.length < 5; i++) {
        var extra = plain(one(p, L, s, STYLES[(i + offset) % STYLES.length], !!(p.loc || '').trim() && out.length < 2)), extraKey = normalized(extra);
        if (!seen[extraKey] && !avoided[extraKey]) { seen[extraKey] = 1; out.push(extra); }
      }
    }
    return out;
  }
  return { build: build, LANGUAGES: LANGUAGES };
});
