// One game that is going on: here on this device, or on the server with friends. The page sees both the same way.
import { Table } from '../rules/table.js?v=2.2.24'; import { Rooms } from '../rules/rooms.js?v=2.2.24'; import { store, me } from './base.js?v=2.2.24'; import * as X from './box.js?v=2.2.24';
import domino from '../rules/domino.js?v=2.2.24'; import estimation from '../rules/estimation.js?v=2.2.24'; import xo from '../rules/xo.js?v=2.2.24'; import seega from '../rules/seega.js?v=2.2.24'; import bingo from '../rules/bingo.js?v=2.2.24'; import bus from '../rules/bus.js?v=2.2.24'; import chess from '../rules/chess.js?v=2.2.24'; import tawla from '../rules/tawla.js?v=2.2.24';
export const RULES = { domino, estimation, xo, seega, bingo, bus, chess, tawla }; export const alive = X.alive;

let brain, asked = 0; const waiting = new Map();
function think(view, seat, rnd, level, rules) {
  if (!brain && brain !== null) try { brain = new Worker(new URL('./brain.js?v=2.2.24', import.meta.url), { type: 'module' }); brain.onmessage = e => { waiting.get(e.data.n)?.(e.data.a); waiting.delete(e.data.n); }; brain.onerror = () => { brain = null; for (const f of waiting.values()) f(null); waiting.clear(); }; } catch { brain = null; }
  if (!brain) return rules.bot(view, seat, rnd, level); return new Promise(ok => { const n = ++asked; waiting.set(n, ok); brain.postMessage({ n, id: rules.id, view, seat, level }); });
}
const BOTS = [{ name: 'كلود', face: 0 }, { name: 'كلودة', girl: true, face: 1 }, { name: 'زيزو', face: 4 }];

export class Here {                                                             // against the computer, or two on one device
  constructor(game, o, changed) {
    this.game = game; this.o = o; this.rules = RULES[game]; this.hot = o.mode === 'two'; this.changed = changed; const mine = { kind: 'net', away: 0, name: me.name || 'إنت', girl: me.girl };
    this.seats = [mine, ...(this.hot ? [{ kind: 'net', away: 0, name: 'التاني', face: 4 }] : BOTS.slice(0, o.n - 1).map(b => ({ ...b, kind: 'bot', away: 0 })))]; if (o.n === 4 && game === 'domino') this.seats = [this.seats[0], this.seats[1], this.seats[2], this.seats[3]];
    this.table = new Table(this.rules, this.seats, { level: o.level, rounds: o.rounds, kind: o.kind, goal: o.goal }, { rnd: Math.random, now: () => Date.now(), changed: () => { this.keep(); changed(); }, think, trouble: e => console.error(e) });
  }
  static saved(game) { try { const x = JSON.parse(store.get('kept.' + game)); return x?.s && Date.now() - x.at < 864e5 * 3 ? x : null; } catch { return null; } }
  start(s) { if (s) { this.table.s = s; this.table.changed(); } else this.table.start(); return this; }
  keep() { if (this.over) store.drop('kept.' + this.game); else store.set('kept.' + this.game, JSON.stringify({ at: Date.now(), o: this.o, s: this.table.s })); }
  get me() { return this.hot ? this.rules.waits(this.table.s)[0] ?? 0 : 0; } get view() { return this.rules.view(this.table.s, this.me, Date.now()); } get over() { return this.rules.over(this.table.s); } get boss() { return true; }
  act(a) { return this.table.act(this.hot && a.resign ? this.me : this.me, a); }
  again() { this.table.start(); }
  leave() { this.table.stop(); }
}

// With friends. The page of the one who made the room runs the table (Rooms, the rules, the computer on the empty chairs); the others send what they do and get only what they may see.
// Near: this is that page. Far: the page of a friend. Both tell Net, and Net looks the same to the rest of the page.
const QUIET = 25000, BEAT = 10000, DAY = 20 * 60e3; let stamp = 0; const next = () => stamp = Math.max(stamp + 1, Date.now());
const hosted = code => { try { const x = JSON.parse(store.get('host.' + code)); return x?.pack && Date.now() - x.at < DAY ? x : null; } catch { return null; } };
function tidyUp() { try { for (const k of Object.keys(localStorage)) if (k.startsWith('play.host.')) { const c = k.slice(10), x = JSON.parse(localStorage.getItem(k)); if (Date.now() - x.at < DAY) continue; store.drop('host.' + c); for (const b of x.boxes ?? []) X.drop(b).catch(() => { }); } } catch { } }      // rooms that were left open long ago

class Near {
  constructor(net, first, kept) { Object.assign(this, { net, first, kept, guests: new Map(), line: Promise.resolve(), self: { send: t => { if (!this.dead) net.hear(JSON.parse(t)); }, close() { } } }); this.begin().catch(e => { console.error(e); net.stop('down'); }); }
  async begin() {
    tidyUp(); const code = this.code = this.kept ? this.first.room : X.newCode(); if (navigator.locks) { const got = await new Promise(ok => navigator.locks.request('play.host.' + code, { ifAvailable: true }, l => { ok(!!l); return l && new Promise(r => { this.unlock = r; }); })); if (!got) return this.net.stop('elsewhere'); }
    this.room = await X.roomOf(code); this.pen = await X.pen(this.kept?.jwk); const card = await X.seal(this.room.key, 'room', { pub: this.pen.pub }); if (this.dead) return this.unlock?.(); await X.put(this.room.box, 'host', card); if (this.dead) return this.end();
    this.rooms = new Rooms({ code: () => code, think, later: X.later, cancel: X.cancel, save: (c, pack) => { this.pack = pack; this.keep(); }, trouble: e => console.error(e) }); if (this.kept && !this.rooms.unpack(this.kept.pack)) { this.end(); return this.net.stop('gone'); }
    this.rooms.open(this.self); this.say({ ...(this.kept ? { t: 'join', room: code } : this.first), ...this.net.who() }); this.ear = X.listen(this.room.box, (k, s) => { this.line = this.line.then(() => this.letter(k, s)).catch(() => { }); }, up => this.net.line(up)); this.tick();
  }
  keep() { if (this.late || !this.pack) return; this.late = X.later(() => { this.late = null; if (!this.dead) store.set('host.' + this.code, JSON.stringify({ at: Date.now(), jwk: this.pen.jwk, pack: this.pack(), boxes: [this.room.box, ...[...this.guests.values()].map(g => g.box)] })); }, 400); }      // a page that is loaded again goes on with the same table
  tick() { if (this.dead) return; const now = Date.now(), r = this.rooms.rooms.get(this.code); if (r) { r.used = now; this.keep(); } this.ear.fresh(); for (const g of this.guests.values()) if (g.on) { if (now - g.seen > QUIET) this.off(g); else g.out.newest('h', { t: 'beat' }); } this.clock = X.later(() => this.tick(), BEAT); }
  off(g) { if (!g.on) return; g.on = false; this.rooms.close(g.sock); }
  async guest(pub) {
    let g = this.guests.get(pub); if (g) return g; if (this.guests.size > 30) { const old = [...this.guests].find(([, x]) => !x.on); if (!old) return null; old[1].out.dead = true; this.guests.delete(old[0]); } const p = await X.pair(this.pen, pub); g = { ...p, on: false, seen: 0, n: 0 };
    g.out = new X.Out(async (slot, m) => X.put(g.box, slot, await X.seal(g.key, 'host', { n: next(), m }))); g.sock = { send: t => { const m = JSON.parse(t); if (m.t === 'room') g.out.newest('s', m); else g.out.every('e', m); }, close: () => { g.on = false; } }; this.guests.set(pub, g); return g;
  }
  async letter(slot, s) {
    if (slot === 'host' || this.dead) return; const ping = slot[0] === 'p'; if (!ping) X.drop(this.room.box, slot).catch(() => { }); const a = s.indexOf('.'), g = await this.guest(s.slice(0, a)); if (!g) return; const { n, m } = await X.unseal(g.key, 'guest', s.slice(a + 1)); if (this.dead) return;
    if (m.t === 'bye') return this.off(g); if (n <= g.n || Date.now() - g.seen < 0) return; g.n = n; g.seen = Date.now(); if (m.t === 'join') { if (!g.on) { this.rooms.open(g.sock); g.on = true; } } else if (!g.on) { if (m.t !== 'leave') g.out.every('e', { t: 'again' }); return; } if (m.t === 'ping') return;
    this.rooms.message(g.sock, JSON.stringify(m.t === 'join' ? { ...m, room: this.code } : m)); if (m.t === 'leave') { g.on = false; g.out.last.clear(); }
  }
  say(m) { this.rooms?.message(this.self, JSON.stringify(m)); } wake() { this.ear?.fresh(); }
  end() { this.dead = true; X.cancel(this.clock); X.cancel(this.late); this.ear?.close(); store.drop('host.' + this.code); const all = []; for (const g of this.guests.values()) { const on = g.on; g.out.dead = true; if (on) X.seal(g.key, 'host', { n: next(), m: { t: 'err', e: 'closed' } }).then(s => X.put(g.box, 'e', s)).catch(() => { }); else all.push(g.box); } for (const b of [this.room?.box, ...all]) if (b) X.drop(b, '', { keepalive: true }).catch(() => { }); for (const r of this.rooms?.rooms.values() ?? []) r.table?.stop(); this.unlock?.(); }
  halt() { this.end(); }
}

class Far {
  constructor(net, first) { Object.assign(this, { net, code: first.room, n: 0, seen: 0, asked: 0, line: Promise.resolve() }); this.begin().catch(() => net.stop('down')); }
  async begin() {
    const r = this.room = await X.roomOf(this.code), card = await X.get(r.box, 'host'); if (this.dead) return; let pub; try { ({ pub } = await X.unseal(r.key, 'room', card)); } catch { return this.net.stop('gone'); } this.pen = await X.pen(); Object.assign(this, await X.pair(this.pen, pub)); this.slot = 'p' + this.pen.pub.replace(/[^A-Za-z0-9]/g, '').slice(-16); this.bye = await this.wrap({ t: 'bye' }); if (this.dead) return;
    this.out = new X.Out(async (slot, m) => { const s = await this.wrap(m); return slot ? X.put(r.box, slot, s) : X.add(r.box, s); }, up => this.net.line(up)); this.join(); this.ear = X.listen(this.box, (k, s) => { this.line = this.line.then(() => this.letter(k, s)).catch(() => { }); }, up => { this.net.line(up); if (up) this.ping(); });
    this.gone = () => { if (!this.dead) X.add(r.box, this.bye, { keepalive: true }).catch(() => { }); }; addEventListener('pagehide', this.gone); this.seen = Date.now(); this.tick();
  }
  async wrap(m) { return this.pen.pub + '.' + await X.seal(this.key, 'guest', { n: next(), m }); }
  join() { this.asked = Date.now(); this.out.every('', { t: 'join', ...this.net.who() }); } ping() { this.out?.newest(this.slot, { t: 'ping' }); }
  tick() {
    if (this.dead) return; const now = Date.now(); this.ear.fresh(); if (!this.net.code && now - this.seen > 16000) return this.net.stop('asleep'); this.ping(); if (this.net.code && now - this.seen > QUIET && !this.net.lost) { this.net.lost = 'host'; this.net.changed(); } this.clock = X.later(() => this.tick(), this.net.code ? BEAT : 3000);
  }
  async letter(slot, s) {
    const { n, m } = await X.unseal(this.key, 'host', s); if (this.dead) return; const k = slot === 'e' ? 'ne' : 'n'; if (n <= (this[k] ?? 0)) return; this[k] = n; this.seen = Date.now(); if (this.net.lost === 'host') { this.net.lost = false; this.net.changed(); } if (m.t === 'beat') return; if (m.t === 'again') { if (Date.now() - this.asked > 1500) this.join(); return; } this.net.hear(m);
  }
  say(m) { this.out?.every('', m); } wake() { this.ear?.fresh(); this.ping(); }
  halt(left) { this.dead = true; X.cancel(this.clock); if (this.gone) removeEventListener('pagehide', this.gone); this.ear?.close(); setTimeout(() => { if (this.out) this.out.dead = true; if (this.box) X.drop(this.box).catch(() => { }); if (this.room && this.slot) X.drop(this.room.box, this.slot).catch(() => { }); }, left ? 1500 : 0); }
}

export class Net {
  constructor(first, changed) {
    this.changed = changed; this.online = true; this.emos = {}; let k = store.get('key'); if (!/^[\w-]{16,64}$/.test(k ?? '')) { k = Array.from(crypto.getRandomValues(new Uint8Array(20)), x => x.toString(16).padStart(2, '0')).join(''); store.set('key', k); } this.key = k; const kept = first.t === 'join' ? hosted(first.room) : null;
    this.wakeup = () => { if (document.visibilityState !== 'visible' || this.dead) return; this.way?.wake(); this.awake(); }; document.addEventListener('visibilitychange', this.wakeup); this.way = first.t === 'make' || kept ? new Near(this, first, kept) : new Far(this, first); this.mine = this.way instanceof Near;
  }
  who() { return { key: this.key, name: me.name, girl: me.girl }; }
  line(up) { const was = this.lost; if (this.dead) return; if (!up) { clearTimeout(this.soon); if (!was) this.soon = setTimeout(() => { if (this.lost || this.dead) return; this.lost = 'net'; this.changed(); }, 1500); } else { clearTimeout(this.soon); if (was === 'net') { this.lost = false; this.changed(); } } }
  async awake() { if (!this.mine || !this.view || this.light && !this.light.released) return; try { this.light = await navigator.wakeLock?.request('screen'); if (this.dead) this.light?.release(); } catch { } }      // the phone of the one who runs the table does not fall asleep in the middle
  hear(m) {
    if (this.dead) return; if (m.t === 'err') return this.stop(m.e); if (m.t === 'emo') { this.emos[m.seat] = { e: m.e, n: Date.now() }; setTimeout(() => this.changed(), 2600); return this.changed(); } if (m.t !== 'room') return;
    this.code = m.code; this.game = m.game; this.rules = RULES[m.game]; this.opts = m.opts; this.me = m.me; this.chairs = m.seats; this.boss = m.me === m.boss; this.bossSeat = m.boss; this.view = m.view; this.over = m.over; this.at = Date.now(); let b = 0; this.seats = m.seats.map(s => s ?? (this.view ? { ...BOTS[b++ % 3], kind: 'bot', away: 0 } : null)); if (this.view) this.awake(); this.changed();
  }
  say(m) { this.way.say(m); } act(a) { this.say({ t: 'act', a }); return true; } again() { this.say({ t: 'start' }); } emo(e) { this.say({ t: 'emo', e }); }
  stop(why) { if (this.dead) return; this.dead = why; this.close(); this.changed(); }
  close(left) { clearTimeout(this.soon); document.removeEventListener('visibilitychange', this.wakeup); this.light?.release?.().catch(() => { }); this.way?.halt(left); }
  leave() { if (this.dead) return; if (!this.mine) this.say({ t: 'leave' }); this.dead = 'left'; this.close(true); }
}
