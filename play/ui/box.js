// The letter box of the online games: a free Firebase database that only carries sealed letters from one player to the other. It knows no names, no games and no rules.
// Nobody can list what is in it: a box is found only by its 32 letters, and those are worked out from the code of the room.
const BOX = 'https://clod-beik-games-default-rtdb.europe-west1.firebasedatabase.app/box/', text = new TextEncoder(), plain = new TextDecoder(), C = crypto.subtle;
const b64 = b => btoa(Array.from(new Uint8Array(b), x => String.fromCharCode(x)).join('')), un64 = s => Uint8Array.from(atob(s), x => x.charCodeAt(0)), hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');

// ---------- the box ----------
// plain POSTs with the real verb in the address: the browser then needs no question beforehand, which would double every way
const go = async (path, verb, body, more) => { const r = await fetch(BOX + path + '.json?print=silent' + (verb ? '&x-http-method-override=' + verb : ''), { method: 'POST', body: body === undefined ? '' : JSON.stringify(body), signal: more?.keepalive ? undefined : AbortSignal.timeout(9000), ...more }); if (!r.ok) throw new Error('box ' + r.status); };
export const put = (box, slot, s) => go(box + '/' + slot, 'PUT', s), add = (box, s, more) => go(box, '', s, more), drop = (box, slot, more) => go(slot ? box + '/' + slot : box, 'DELETE', undefined, more);
export const get = async (box, slot) => { const r = await fetch(BOX + box + '/' + slot + '.json', { cache: 'no-store', signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error('box ' + r.status); return r.json(); };
export const alive = async () => { try { await get(hex(crypto.getRandomValues(new Uint8Array(16))), 'a'); return true; } catch { return false; } };
// hears every letter that is in the box and every one that comes; state(true / false): the line is there or not
export function listen(box, hear, state) {
  let es, dead = false, seen = 0, tries = 0, t; const each = (path, d) => { const k = path.split('/').filter(Boolean); if (k.length === 1) { if (typeof d === 'string') hear(k[0], d); } else if (!k.length && d && typeof d === 'object') for (const [n, s] of Object.entries(d)) if (typeof s === 'string') hear(n, s); };
  const open = () => { if (dead) return; es?.close(); const e = es = new EventSource(BOX + box + '.json'); seen = Date.now(); e.onopen = () => { if (es !== e) return; seen = Date.now(); tries = 0; state(true); }; const on = m => { if (es !== e) return; seen = Date.now(); try { const x = JSON.parse(m.data); if (x) each(x.path, x.data); } catch { } }; e.addEventListener('put', on); e.addEventListener('patch', on); e.addEventListener('keep-alive', () => { seen = Date.now(); }); e.onerror = () => { if (es !== e || dead) return; state(false); if (e.readyState === 2) { cancel(t); t = later(open, Math.min(8000, 700 * ++tries)); } }; };
  open(); return { fresh() { if (Date.now() - seen > 50000) { state(false); open(); } }, again: open, close() { dead = true; cancel(t); es?.close(); } };
}

// ---------- the seals ----------
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; export const SIZE = 8;
export const newCode = () => { let s = ''; while (s.length < SIZE) { const x = crypto.getRandomValues(new Uint8Array(1))[0]; if (x < 248) s += LETTERS[x % 31]; } return s; }, cleanCode = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, SIZE);
const aes = raw => C.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
// the code opens the room: its box, and the key of the one letter in it that everybody may read
export async function roomOf(code) { const b = new Uint8Array(await C.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: text.encode('clod-beik-play'), iterations: 250000 }, await C.importKey('raw', text.encode(code), 'PBKDF2', false, ['deriveBits']), 384)); return { box: hex(b.slice(0, 16)), key: await aes(b.slice(16)) }; }
const EC = { name: 'ECDH', namedCurve: 'P-256' };
export async function pen(jwk) { const k = jwk ? { privateKey: await C.importKey('jwk', jwk, EC, true, ['deriveBits']) } : await C.generateKey(EC, true, ['deriveBits']), j = jwk ?? await C.exportKey('jwk', k.privateKey); const pub = b64(Uint8Array.of(4, ...un64(j.x.replace(/-/g, '+').replace(/_/g, '/')), ...un64(j.y.replace(/-/g, '+').replace(/_/g, '/')))); return { priv: k.privateKey, jwk: j, pub }; }
// what two of them share and nobody else in the room can work out: so no player can open the letters, and the hand, of another
export async function pair(mine, pub) { const s = new Uint8Array(await C.deriveBits({ name: 'ECDH', public: await C.importKey('raw', un64(pub), EC, false, []) }, mine.priv, 256)), h = async w => C.digest('SHA-256', Uint8Array.of(...s, ...text.encode(w))); return { box: hex((await h('box')).slice(0, 16)), key: await aes(await h('key')) }; }
export async function seal(key, from, o) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await C.encrypt({ name: 'AES-GCM', iv, additionalData: text.encode(from) }, key, text.encode(JSON.stringify(o)))); return b64(Uint8Array.of(...iv, ...c)); }
export async function unseal(key, from, s) { const b = un64(s); return JSON.parse(plain.decode(await C.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: text.encode(from) }, key, b.slice(12)))); }

// ---------- clocks that go on while the page is behind another one ----------
let clock, n = 0; const calls = new Map(); try { clock = new Worker(URL.createObjectURL(new Blob(['const t={};onmessage=e=>{const[i,ms]=e.data;if(ms<0){clearTimeout(t[i]);delete t[i]}else t[i]=setTimeout(()=>{delete t[i];postMessage(i)},ms)}'], { type: 'text/javascript' }))); clock.onmessage = e => { const f = calls.get(e.data); calls.delete(e.data); f?.(); }; } catch { clock = null; }
export function later(f, ms) { if (!clock) return setTimeout(f, ms); calls.set(++n, f); clock.postMessage([n, Math.max(0, ms)]); return n; }
export function cancel(i) { if (!clock) return clearTimeout(i); if (calls.delete(i)) clock.postMessage([i, -1]); }

// ---------- letters on their way out: one after the other, tried again when the net is gone ----------
export class Out {
  constructor(send, state) { Object.assign(this, { send, state, last: new Map(), list: [], busy: false, dead: false }); }
  newest(slot, o) { this.last.set(slot, o); this.pump(); } every(slot, o) { if (this.list.length > 60) this.list.shift(); this.list.push([slot, o]); this.pump(); }      // newest: only the last one counts; every: none may be lost
  async pump() {
    if (this.busy) return; this.busy = true; let wait = 600; while (!this.dead && (this.list.length || this.last.size)) {
      const one = this.list[0] ?? this.last.entries().next().value, mine = this.list[0] === one; if (!mine) this.last.delete(one[0]);
      try { await this.send(one[0], one[1]); if (mine && this.list[0] === one) this.list.shift(); this.state?.(true); wait = 600; } catch { if (!mine && !this.last.has(one[0])) this.last.set(one[0], one[1]); this.state?.(false); await new Promise(r => later(r, wait)); wait = Math.min(6000, wait * 1.7); }
    } this.busy = false;
  }
}
