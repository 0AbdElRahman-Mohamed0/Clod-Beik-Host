// One game that is going on: here on this device, or on the server with friends. The page sees both the same way.
import { Table } from '../rules/table.js'; import { store, me } from './base.js';
import domino from '../rules/domino.js'; import estimation from '../rules/estimation.js'; import xo from '../rules/xo.js'; import seega from '../rules/seega.js'; import bingo from '../rules/bingo.js'; import bus from '../rules/bus.js'; import chess from '../rules/chess.js';
export const RULES = { domino, estimation, xo, seega, bingo, bus, chess }; export const HOST = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'localhost:8787' : 'clod-beik-play.abdelrahman-mohamed98.workers.dev'; const S = HOST.startsWith('localhost') ? '' : 's';

let brain, asked = 0; const waiting = new Map();
function think(view, seat, rnd, level, rules) {
  if (!brain && brain !== null) try { brain = new Worker(new URL('./brain.js', import.meta.url), { type: 'module' }); brain.onmessage = e => { waiting.get(e.data.n)?.(e.data.a); waiting.delete(e.data.n); }; brain.onerror = () => { brain = null; for (const f of waiting.values()) f(null); waiting.clear(); }; } catch { brain = null; }
  if (!brain) return rules.bot(view, seat, rnd, level); return new Promise(ok => { const n = ++asked; waiting.set(n, ok); brain.postMessage({ n, id: rules.id, view, seat, level }); });
}
const BOTS = [{ name: 'كلود', face: 0 }, { name: 'كلودة', girl: true, face: 1 }, { name: 'زيزو', face: 4 }];

export class Here {                                                             // against the computer, or two on one device
  constructor(game, o, changed) {
    this.game = game; this.o = o; this.rules = RULES[game]; this.hot = o.mode === 'two'; this.changed = changed; const mine = { kind: 'net', away: 0, name: me.name || 'إنت', girl: me.girl };
    this.seats = [mine, ...(this.hot ? [{ kind: 'net', away: 0, name: 'التاني', face: 4 }] : BOTS.slice(0, o.n - 1).map(b => ({ ...b, kind: 'bot', away: 0 })))]; if (o.n === 4 && game === 'domino') this.seats = [this.seats[0], this.seats[1], this.seats[2], this.seats[3]];
    this.table = new Table(this.rules, this.seats, { level: o.level, rounds: o.rounds }, { rnd: Math.random, now: () => Date.now(), changed: () => { this.keep(); changed(); }, think, trouble: e => console.error(e) });
  }
  static saved(game) { try { const x = JSON.parse(store.get('kept.' + game)); return x?.s && Date.now() - x.at < 864e5 * 3 ? x : null; } catch { return null; } }
  start(s) { if (s) { this.table.s = s; this.table.changed(); } else this.table.start(); return this; }
  keep() { if (this.over) store.drop('kept.' + this.game); else store.set('kept.' + this.game, JSON.stringify({ at: Date.now(), o: this.o, s: this.table.s })); }
  get me() { return this.hot ? this.rules.waits(this.table.s)[0] ?? 0 : 0; } get view() { return this.rules.view(this.table.s, this.me, Date.now()); } get over() { return this.rules.over(this.table.s); } get boss() { return true; }
  act(a) { return this.table.act(this.hot && a.resign ? this.me : this.me, a); }
  again() { this.table.start(); }
  leave() { this.table.stop(); }
}

export class Net {                                                              // with friends
  constructor(first, changed) { this.first = first; this.changed = changed; this.online = true; this.tries = 0; this.seen = 0; this.emos = {}; let k = store.get('key'); if (!/^[\w-]{16,64}$/.test(k ?? '')) { k = Array.from(crypto.getRandomValues(new Uint8Array(20)), x => x.toString(16).padStart(2, '0')).join(''); store.set('key', k); } this.key = k; this.open(); this.wakeup = () => { if (document.visibilityState === 'visible' && !this.dead && !this.ws) this.open(); }; document.addEventListener('visibilitychange', this.wakeup); }
  open() {
    clearTimeout(this.again_); if (this.dead || this.ws) return; const ws = this.ws = new WebSocket(`ws${S}://${HOST}/ws`); const slow = setTimeout(() => ws.close(), 9000);
    ws.onopen = () => { clearTimeout(slow); this.say(this.code ? { t: 'join', room: this.code } : this.first, true); this.beat = setInterval(() => { if (Date.now() - this.seen > 45000) return ws.close(); this.say({ t: 'ping' }); }, 15000); this.seen = Date.now(); };
    ws.onmessage = e => { this.seen = Date.now(); this.hear(JSON.parse(e.data)); }; ws.onclose = () => { clearTimeout(slow); clearInterval(this.beat); if (this.ws !== ws) return; this.ws = null; if (this.dead) return; this.lost = true; if (++this.tries > (this.code ? 40 : 2)) { this.stop('down'); return; } this.changed(); this.again_ = setTimeout(() => this.open(), Math.min(6000, 500 * this.tries)); };
  }
  say(m, hello) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(hello ? { ...m, key: this.key, name: me.name, girl: me.girl } : m)); }
  hear(m) {
    if (m.t === 'err') return this.stop(m.e); if (m.t === 'emo') { this.emos[m.seat] = { e: m.e, n: Date.now() }; setTimeout(() => this.changed(), 2600); return this.changed(); } if (m.t !== 'room') return;
    this.tries = 0; this.lost = false; this.code = m.code; this.game = m.game; this.rules = RULES[m.game]; this.opts = m.opts; this.me = m.me; this.chairs = m.seats; this.boss = m.me === m.boss; this.bossSeat = m.boss; this.view = m.view; this.over = m.over; this.at = Date.now(); let b = 0; this.seats = m.seats.map(s => s ?? (this.view ? { ...BOTS[b++ % 3], kind: 'bot', away: 0 } : null)); this.changed();
  }
  act(a) { this.say({ t: 'act', a }); return true; } again() { this.say({ t: 'start' }); } emo(e) { this.say({ t: 'emo', e }); }
  stop(why) { if (this.dead) return; this.dead = why; this.close(); this.changed(); }
  close() { clearTimeout(this.again_); clearInterval(this.beat); document.removeEventListener('visibilitychange', this.wakeup); const w = this.ws; this.ws = null; try { w?.close(); } catch { } }
  leave() { this.say({ t: 'leave' }); this.dead ??= 'left'; setTimeout(() => this.close(), 200); }
}
export const alive = async () => { try { return (await fetch(`http${S}://${HOST}/`, { cache: 'no-store', signal: AbortSignal.timeout(6000) })).ok; } catch { return false; } };
