const fs = require('fs'), vm = require('vm');
class El { constructor(id) { this.id = id; this.children = []; this.attrs = {}; this.dataset = {}; this.value = ''; this.textContent = ''; this.hidden = false; this.disabled = false; this.href = ''; this.style = {}; }
  appendChild(c) { this.children.push(c); return c; } setAttribute(k, v) { this.attrs[k] = String(v); } set innerHTML(v) { this.children = []; } get innerHTML() { return ''; }
  getContext() { const owner=this; return { fillRect() {}, drawImage(image) { owner.drawnImage=image; }, getImageData: (x, y, width, height) => owner.drawnImage&&owner.drawnImage.pixelData||({ data: new Uint8ClampedArray(width * height * 4), width, height }) }; }
  toDataURL(type) { return type === 'image/jpeg' ? 'data:image/jpeg;base64,FAKE' : 'data:image/png;base64,FAKE'; }
  select() {} focus() {} scrollIntoView() {} click() { this.clicked = true; } querySelector() { return this.children[0] || null; } }
module.exports = function load(file, extra = {}) {
  const html = fs.readFileSync(__dirname + '/../public/' + file, 'utf8'), els = {};
  const createdElements = [];
  (html.match(/id="[^"]+"/g) || []).forEach(m => { const i = m.slice(4, -1); els[i] = new El(i); });
  (html.match(/<[^>]*\sid="[^"]+"[^>]*>/g) || []).forEach(tag => { const id = (tag.match(/\sid="([^"]+)"/) || [])[1]; if (id && /\shidden(?:\s|>)/i.test(tag)) els[id].hidden = true; });
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const store = {};
  const ctx = { document: { getElementById: i => els[i], createElement: tag => { const el=new El();el.tagName=tag;createdElements.push(el);return el; }, documentElement: { style: { props: {}, setProperty(k, v) { this.props[k] = v; } } }, title: '' },
    RA: require('../public/lib.js'), ReviewTemplates: require('../public/template.js'), URL, URLSearchParams, AbortController, setTimeout, clearTimeout, JSON, Object, Array, encodeURIComponent,
    createdElements,
    navigator: { clipboard: { writeText: t => { ctx.copied = t; return Promise.resolve(); } } }, localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
    window: { open: u => { ctx.opened = u; }, print: () => { ctx.printed = true; }, scrollTo() {} }, location: { hash: '', search: '', href: 'https://example.vercel.app/create.html' },
    fetch: () => Promise.reject(new Error('offline')), ...extra };
  vm.createContext(ctx); return { els, ctx, run: () => scripts.forEach(s => vm.runInContext(s, ctx)), scripts };
};
