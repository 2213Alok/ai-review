const assert = require('assert');
const T = require('../public/template.js');
const handler = require('../api/suggest.js');
const mk = (body, method = 'POST', ip = '1.1.1.1') => { const r = { method, body, headers: { 'x-forwarded-for': ip } }; const res = { code: 0, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } }; return [r, res]; };
const base = { biz: 'Test Salon', stars: 5, lang: 'hi', services: ['Haircut'], positives: ['staff ka behavior achha tha'], negatives: [], note: '' };
(async () => {
  for (const s of [1, 2, 3, 4, 5]) for (const l of ['en', 'hi']) {
    const o = T.build({ ...base, stars: s, lang: l, negatives: s <= 3 ? ['kaafi der lagi'] : [] });
    assert.strictEqual(o.length, 5); assert(o.every(x => x.includes('Test Salon') && x.includes('Haircut') && !/[#*]/.test(x) && !/undefined|\{/.test(x))); assert(new Set(o).size === 5, 'variants alag hone chahiye');
  }
  console.log('1) template: 5 stars x 2 languages OK');
  let [r, res] = mk(base); delete process.env.GEMINI_API_KEY; await handler(r, res);
  assert.strictEqual(res.code, 200); assert.strictEqual(res.body.source, 'template'); console.log('2) API bina key (template mode) OK');
  process.env.GEMINI_API_KEY = 'test';
  global.fetch = async (u, o) => { assert(u.includes('generativelanguage.googleapis.com')); assert(o.headers['x-goog-api-key'] === 'test'); const prompt = JSON.parse(o.body).contents[0].parts[0].text; assert(prompt.includes('Haircut')); assert(prompt.includes('No keyword stuffing')); assert(prompt.includes('business name naturally')); assert(prompt.includes('Plain text only'));
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '```json\n["#a1","**a2**","a3","a4","a5"]\n```' }] } }] }) }; };
  [r, res] = mk(base, 'POST', '2.2.2.2'); await handler(r, res);
  assert.strictEqual(res.body.source, 'ai'); assert.deepStrictEqual(res.body.suggestions, ['a1', 'a2', 'a3', 'a4', 'a5']); console.log('3) API strips Markdown markers from mocked Gemini output OK');
  global.fetch = async () => ({ ok: false, status: 500 });
  [r, res] = mk(base, 'POST', '3.3.3.3'); await handler(r, res);
  assert.strictEqual(res.code, 200); assert.strictEqual(res.body.source, 'template'); console.log('4) Gemini fail -> template fallback OK');
  [r, res] = mk({ ...base, stars: 9 }, 'POST', '4.4.4.4'); await handler(r, res); assert.strictEqual(res.code, 400);
  [r, res] = mk({ ...base, positives: [], note: '' }, 'POST', '4.4.4.4'); await handler(r, res); assert.strictEqual(res.code, 400);
  [r, res] = mk({}, 'GET'); await handler(r, res); assert.strictEqual(res.code, 405); console.log('5) Validation (400/405) OK');
  let last; for (let i = 0; i < 12; i++) { [r, res] = mk(base, 'POST', '5.5.5.5'); await handler(r, res); last = res.code; }
  assert.strictEqual(last, 429); console.log('6) Rate limit OK');
  const loc = T.build({ ...base, loc: 'Hazratganj, Lucknow' }); assert.strictEqual(loc.filter(x => x.includes('Hazratganj')).length, 2); assert(loc.every(x => x.includes('Test Salon') && x.includes('Haircut')) && new Set(loc).size === 5);
  const runs = new Set(); for (let i = 0; i < 20; i++) T.build({ ...base, lang: 'en' }).forEach(x => runs.add(x)); assert(runs.size > 60, 'har baar naye reviews aane chahiye: ' + runs.size);
  const firstBatch = T.build({ ...base, seed: 1 }), nextBatch = T.build({ ...base, avoid: firstBatch, seed: 3 });
  assert(nextBatch.length === 5 && nextBatch.every(x => !firstBatch.includes(x)), 'naye suggestions pichhli list repeat na karein');
  assert(T.build({ ...base, note: '$& special' }).every(x => x.includes('$& special'))); console.log('7) location + variety (20 runs, 60+ unique) OK');
  assert(T.build({ ...base, note: '# real **experience**' }).every(x => !/[#*]/.test(x) && x.includes('real experience'))); console.log('7b) template suggestions are plain text without Markdown markers OK');
  delete process.env.GEMINI_API_KEY; process.env.GROQ_API_KEY = 'gk'; let seen = '';
  global.fetch = async (u, o) => { seen = u; assert(JSON.parse(o.body).messages[0].content.includes('Lucknow')); return { ok: true, json: async () => ({ choices: [{ message: { content: '["g1","g2","g3","g4","g5"]' } }] }) }; };
  [r, res] = mk({ ...base, loc: 'Lucknow', avoid: ['old text'] }, 'POST', '7.7.7.7'); await handler(r, res);
  assert(seen.includes('api.groq.com') && res.body.provider === 'groq' && res.body.source === 'ai'); console.log('8) Groq free fallback + location in prompt OK');
  process.env.GEMINI_API_KEY = 'test'; global.fetch = async u => u.includes('generativelanguage') ? { ok: false, status: 429 } : { ok: true, json: async () => ({ choices: [{ message: { content: '{"r":["x1","x2","x3"]}' } }] }) };
  [r, res] = mk(base, 'POST', '8.8.8.8'); await handler(r, res); assert.strictEqual(res.body.provider, 'groq'); console.log('9) Gemini fail -> Groq OK');
  console.log('\nSAB TESTS PASS');
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
