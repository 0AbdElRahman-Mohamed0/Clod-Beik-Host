// Small things everybody needs: words, pictures, and putting html on the page without losing what is there.
import WORDS from './phrases.js?v=2.1.22';
const mem = {}, store = { get(k) { try { return localStorage.getItem('play.' + k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } }, set(k, v) { mem[k] = v; try { localStorage.setItem('play.' + k, v); } catch { } }, drop(k) { delete mem[k]; try { localStorage.removeItem('play.' + k); } catch { } } };
export { store };
export const me = { get name() { return store.get('name') ?? ''; }, get girl() { return store.get('girl') === '1'; } };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const sex = (s, girl = me.girl) => s.replace(/\{([^{}~]*)~([^{}~]*)\}/g, (_, a, b) => girl ? b : a);
const fill = (s, a) => sex(s.replace(/\{(\d)\}/g, (_, i) => a[i] ?? ''));
export const word = (k, ...a) => fill(WORDS[k]?.[0] ?? k, a), list = (k, ...a) => (WORDS[k] ?? []).map(s => fill(s, a)), some = (k, ...a) => { const l = list(k, ...a); return l[Math.floor(Math.random() * l.length)] ?? ''; };
export const face = p => `<img class="face" src="art/face${p.face ?? (p.girl ? 3 : 2)}.webp" alt="" width="96" height="96">`;
export const act = a => `data-a="${esc(JSON.stringify(a))}"`;
// one domino the way the program paints it: thick ivory, pips cut into it, a brass pin. a = -1: its back. Lies (2 x 1) or stands (1 x 2); first is the left or the top half
const PIPS = [[], [1, 1], [0, 0, 2, 2], [0, 0, 1, 1, 2, 2], [0, 0, 2, 0, 0, 2, 2, 2], [0, 0, 2, 0, 1, 1, 0, 2, 2, 2], [0, 0, 2, 0, 0, 1, 2, 1, 0, 2, 2, 2]], n3 = x => +x.toFixed(3);
export const stone = (a, b, up, dull) => {
  const w = up ? 1 : 2, h = up ? 2 : 1, fh = h - .1, half = up ? fh / 2 : 1, wide = up ? 1 : fh; let s = `<rect x=".03" y=".07" width="${w - .02}" height="${h}" rx=".19" class="sh"/><rect x="0" y=".1" width="${w}" height="${h - .1}" rx=".15" fill="${a < 0 ? '#b79f74' : dull ? '#8f8674' : '#c2ac83'}"/><rect class="fc" width="${w}" height="${fh}" rx=".15" fill="url(#${a < 0 ? 'back' : dull ? 'dull' : 'ivory'})" stroke="#6b5836" stroke-opacity=".35" stroke-width=".022"/>`;
  if (a < 0) return s + `<g fill="none" stroke="#a98f60" stroke-opacity=".65" stroke-width=".05"><rect x=".15" y=".15" width="${w - .3}" height="${n3(fh - .3)}" rx=".1"/><path d="M${w / 2} ${n3(fh / 2 - .32)}l.25 .32l-.25 .32l-.25 -.32z"/></g>`;
  s += up ? `<path d="M.14 ${fh / 2}H.86" stroke="#9c8a68" stroke-width=".04"/><path d="M.14 ${n3(fh / 2 + .035)}H.86" stroke="#fff" stroke-width=".03"/>` : `<path d="M1 .14V.76" stroke="#9c8a68" stroke-width=".04"/><path d="M1.035 .14V.76" stroke="#fff" stroke-width=".03"/>`; let lit = '', ink = '';
  for (let n = 0; n < 2; n++) { const q = PIPS[n ? b : a]; for (let i = 0; i < q.length; i += 2) { const u = wide * (.25 + .25 * q[i]), v = half * (n + .24 + .26 * q[i + 1]), x = n3(up ? u : v), y = n3(up ? v : u); lit += `<circle cx="${x}" cy="${n3(y + .034)}" r=".1"/>`; ink += `<circle cx="${x}" cy="${y}" r=".098"/>`; } }
  return s + `<g fill="#fff" fill-opacity=".9">${lit}</g><g fill="url(#${dull ? 'pipd' : 'pip'})">${ink}</g><circle cx="${w / 2}" cy="${fh / 2}" r=".085" fill="#7a5a1e"/><circle cx="${w / 2}" cy="${fh / 2}" r=".07" fill="#e0b24a"/><circle cx="${w / 2 - .018}" cy="${n3(fh / 2 - .022)}" r=".026" fill="#fff0b8"/>`;
};
export const sits = (p, mood) => { const f = p.face ?? (p.girl ? 3 : 2); return `<i class="sit m${mood}" style="--f:${f * 20}%" aria-hidden="true"></i>`; };      // moods: 0 calm, 2 thinking, 3 glad, 4 sad, 5 cheering

// puts new html in a place and keeps the nodes that stay, so things glide and a field keeps what is typed in it. data-k = who is who
export function patch(el, html) { const t = document.createElement('template'); t.innerHTML = html; same(el, t.content); }
const key = n => n.nodeType === 1 ? n.getAttribute('data-k') : null;
function same(old, now) {
  const keyed = new Map(); for (const c of old.childNodes) { const k = key(c); if (k) keyed.set(k, c); } const stay = new Set([...now.childNodes].map(key)); for (const [k, c] of keyed) if (!stay.has(k)) { c.remove(); keyed.delete(k); } let at = old.firstChild;      // who left goes first, so nobody else has to move
  for (const n of [...now.childNodes]) {
    const k = key(n); let o = k ? keyed.get(k) : at; while (!k && o && key(o)) o = o.nextSibling;
    if (!o || o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || key(o) !== k) { const add = document.importNode(n, true); old.insertBefore(add, at); continue; }
    if (o !== at) { old.insertBefore(o, at); for (const m of o.getAnimations?.() ?? []) try { m.finish(); } catch { } } else at = at.nextSibling; if (k) keyed.delete(k);
    if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; continue; } for (const a of [...o.attributes]) if (!n.hasAttribute(a.name)) o.removeAttribute(a.name); for (const a of n.attributes) if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value); if (o.nodeName !== 'INPUT') same(o, n);
  }
  while (at) { const x = at.nextSibling; at.remove(); at = x; }
}

let box; export function toast(s, ms = 2600) { clearTimeout(box?.t); box?.remove(); if (!s) return; box = document.createElement('div'); box.className = 'toast'; box.setAttribute('role', 'status'); box.textContent = s; document.body.append(box); box.t = setTimeout(() => box.remove(), ms); }

// short sounds
let ac; export const quiet = { get on() { return store.get('quiet') === '1'; }, flip() { store.set('quiet', this.on ? '0' : '1'); } };
export function beep(kind) {
  if (quiet.on) return; try { ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), [f, to, len, type] = { point: [620, 990, .13, 'triangle'], hit: [210, 70, .22, 'square'], click: [420, 360, .05, 'triangle'], turn: [660, 880, .09, 'sine'], win: [520, 1240, .4, 'triangle'] }[kind]; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(type === 'square' ? .05 : .12, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); } catch { }
}
// a tile put down on a wooden table: a short knock and the table under it
export function knock(strong = 1) {
  if (quiet.on) return; try {
    ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime, n = ac.createBuffer(1, ac.sampleRate * .05, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 9); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = n; f.type = 'bandpass'; f.frequency.value = 1900 + Math.random() * 500; f.Q.value = 1.1; g.gain.value = .5 * strong; s.connect(f).connect(g).connect(ac.destination); s.start(t);
    for (const [hz, v, len] of [[190, .22, .09], [420, .09, .05]]) { const o = ac.createOscillator(), q = ac.createGain(); o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * .6, t + len); q.gain.setValueAtTime(v * strong, t); q.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(q).connect(ac.destination); o.start(t); o.stop(t + len); }
  } catch { }
}
