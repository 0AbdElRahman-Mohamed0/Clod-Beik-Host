// Small things everybody needs: words, pictures, and putting html on the page without losing what is there.
import WORDS from './phrases.js';
const mem = {}, store = { get(k) { try { return localStorage.getItem('play.' + k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } }, set(k, v) { mem[k] = v; try { localStorage.setItem('play.' + k, v); } catch { } }, drop(k) { delete mem[k]; try { localStorage.removeItem('play.' + k); } catch { } } };
export { store };
export const me = { get name() { return store.get('name') ?? ''; }, get girl() { return store.get('girl') === '1'; } };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const sex = (s, girl = me.girl) => s.replace(/\{([^{}~]*)~([^{}~]*)\}/g, (_, a, b) => girl ? b : a);
const fill = (s, a) => sex(s.replace(/\{(\d)\}/g, (_, i) => a[i] ?? ''));
export const word = (k, ...a) => fill(WORDS[k]?.[0] ?? k, a), list = (k, ...a) => (WORDS[k] ?? []).map(s => fill(s, a)), some = (k, ...a) => { const l = list(k, ...a); return l[Math.floor(Math.random() * l.length)] ?? ''; };
export const face = p => `<img class="face" src="art/face${p.face ?? (p.girl ? 3 : 2)}.webp" alt="" width="96" height="96">`;
export const act = a => `data-a="${esc(JSON.stringify(a))}"`;
export const svgTile = (a, b) => { const P = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 1, 2, 6, 7, 8]], half = (n, x) => P[n].map(i => `<circle cx="${x + .22 + (i / 3 | 0) * .28}" cy="${.22 + i % 3 * .28}" r=".088"/>`).join(''); return `<rect x=".03" y=".06" width="1.94" height=".92" rx=".14" class="t3"/><rect x=".03" y=".02" width="1.94" height=".92" rx=".14" class="t1"/><path d="M1 .14V.82" class="t2"/><g class="dots n${a}">${half(a, 0)}</g><g class="dots n${b}">${half(b, 1)}</g>`; };

// puts new html in a place and keeps the nodes that stay, so things glide and a field keeps what is typed in it. data-k = who is who
export function patch(el, html) { const t = document.createElement('template'); t.innerHTML = html; same(el, t.content); }
const key = n => n.nodeType === 1 ? n.getAttribute('data-k') : null;
function same(old, now) {
  const keyed = new Map(); for (const c of old.childNodes) { const k = key(c); if (k) keyed.set(k, c); } let at = old.firstChild;
  for (const n of [...now.childNodes]) {
    const k = key(n); let o = k ? keyed.get(k) : at; while (!k && o && key(o)) o = o.nextSibling;
    if (!o || o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || key(o) !== k) { const add = document.importNode(n, true); old.insertBefore(add, at); continue; }
    if (o !== at) old.insertBefore(o, at); else at = at.nextSibling; if (k) keyed.delete(k);
    if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; continue; } for (const a of [...o.attributes]) if (!n.hasAttribute(a.name)) o.removeAttribute(a.name); for (const a of n.attributes) if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value); if (o.nodeName !== 'INPUT') same(o, n);
  }
  while (at) { const x = at.nextSibling; at.remove(); at = x; }
}

let box; export function toast(s, ms = 2600) { clearTimeout(box?.t); box?.remove(); if (!s) return; box = document.createElement('div'); box.className = 'toast'; box.setAttribute('role', 'status'); box.textContent = s; document.body.append(box); box.t = setTimeout(() => box.remove(), ms); }

// short sounds, for the small games only
let ac; export const quiet = { get on() { return store.get('quiet') === '1'; }, flip() { store.set('quiet', this.on ? '0' : '1'); } };
export function beep(kind) {
  if (quiet.on) return; try { ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), [f, to, len, type] = { point: [620, 990, .13, 'triangle'], hit: [210, 70, .22, 'square'], click: [420, 360, .05, 'triangle'], win: [520, 1240, .4, 'triangle'] }[kind]; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(type === 'square' ? .05 : .12, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); } catch { }
}
