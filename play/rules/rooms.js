// The rooms: who is in which one, and the table they play on. It runs in the page of the one who made the room, and sends everybody only what they may see.
// No accounts and nothing about the people is kept: a name they type, and a room that disappears by itself.
import { Table, int } from './table.js?v=2.2.27';
import domino from './domino.js?v=2.2.27'; import estimation from './estimation.js?v=2.2.27'; import xo from './xo.js?v=2.2.27'; import seega from './seega.js?v=2.2.27'; import bingo from './bingo.js?v=2.2.27'; import bus from './bus.js?v=2.2.27'; import chess from './chess.js?v=2.2.27'; import tawla from './tawla.js?v=2.2.27';
export const GAMES = { domino, estimation, xo, seega, bingo, bus, chess, tawla };
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', EMOS = 12, MOST = 400, IDLE = 20 * 60e3, GONE = 5 * 60e3, CLAIM = 60e3;
export const tidy = s => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} _.'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
const cleanOpts = (id, o) => { const r = {}; if (id === 'estimation' && [5, 10, 18].includes(o?.rounds)) r.rounds = o.rounds; if (id === 'tawla') { r.kind = int(o?.kind, 0, 2) ? o.kind : 0; r.goal = tawla.GOALS.includes(o?.goal) ? o.goal : 5; } return r; };

export class Rooms {
  constructor(env) { this.env = { now: () => Date.now(), rnd: () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32, save() { }, drop() { }, ...env }; this.rooms = new Map(); this.socks = new Map(); }
  get busy() { return this.rooms.size > 0; }

  // ---------- connections ----------
  open(sock) { this.socks.set(sock, { room: null, seat: -1, n: 0, since: this.env.now() }); }
  message(sock, text) {
    const c = this.socks.get(sock); if (!c) return; const now = this.env.now(); if (now - c.since > 1000) { c.since = now; c.n = 0; } if (++c.n > 25) return this.kick(sock); if (typeof text !== 'string' || text.length > 2000) return;
    let m; try { m = JSON.parse(text); } catch { return; } if (!m || typeof m !== 'object') return; if (m.t === 'ping') return this.tell(sock, { t: 'pong' });
    if (m.t === 'make' || m.t === 'join') return this.enter(sock, c, m); const r = c.room; if (!r || c.seat < 0) return; r.used = now; const p = r.seats[c.seat], boss = c.seat === this.boss(r);
    if (m.t === 'act') { if (r.table) { if (!r.table.act(c.seat, m.a)) this.show(r, c.seat); } return; }
    if (m.t === 'emo') { if (int(m.e, 0, EMOS - 1) && now - (c.emo ?? 0) > 700) { c.emo = now; for (const s of this.of(r)) this.tell(s, { t: 'emo', seat: c.seat, e: m.e }); } return; }
    if (m.t === 'leave') { this.leave(r, c.seat); this.socks.set(sock, { ...c, room: null, seat: -1 }); return; }
    if (m.t === 'claim') { if (r.table && !r.table.rules.over(r.table.s) && r.table.rules.standin === false) { const o = 1 - c.seat, q = r.seats[o]; if (q && q.away && now - q.away > CLAIM) r.table.act(o, { resign: 1 }); } return; }
    if (r.table && !r.table.rules.over(r.table.s)) return;                      // from here on only between two games
    if (m.t === 'sit') { const to = m.seat; if (!int(to, 0, r.seats.length - 1) || r.seats[to] || r.table) return; r.seats[to] = p; r.seats[c.seat] = null; c.seat = to; return this.changed(r); }
    if (!boss) return;
    if (m.t === 'size') { if (!GAMES[r.game].sizes.includes(m.n)) return; const people = r.seats.filter(Boolean); if (people.length > m.n) return; r.table?.stop(); r.table = null; this.resize(r, m.n); return this.changed(r); }
    if (m.t === 'opts') { r.opts = cleanOpts(r.game, m.opts); r.table?.stop(); r.table = null; return this.changed(r); }
    if (m.t === 'lobby') { r.table?.stop(); r.table = null; r.seats = r.seats.map(s => s && (s.away && now - s.away > 20000) ? null : s); return this.changed(r); }
    if (m.t === 'start') return this.begin(r);
  }
  close(sock) { const c = this.socks.get(sock); this.socks.delete(sock); if (!c?.room || c.seat < 0) return; const r = c.room, p = r.seats[c.seat]; if (!p || [...this.socks.values()].some(x => x.room === r && x.seat === c.seat)) return; p.away = this.env.now(); (this.env.later ?? setTimeout)(() => { if (p.away && this.rooms.get(r.code) === r) r.table?.wake(); }, 20100); this.changed(r); }
  kick(sock) { this.close(sock); try { sock.close(1008, 'too much'); } catch { } }

  // ---------- rooms ----------
  enter(sock, c, m) {
    const key = typeof m.key === 'string' && /^[\w-]{16,64}$/.test(m.key) ? m.key : null, name = tidy(m.name); if (!key || !name) return this.tell(sock, { t: 'err', e: 'name' }); if (c.room && c.seat >= 0) return; let r;
    if (m.t === 'make') { if (!Object.hasOwn(GAMES, m.game)) return; this.sweep(); if (this.rooms.size >= MOST) return this.tell(sock, { t: 'err', e: 'busy' }); let code = this.env.code?.(); if (!code) do code = Array.from({ length: 6 }, () => LETTERS[Math.floor(this.env.rnd() * LETTERS.length)]).join(''); while (this.rooms.has(code)); const g = GAMES[m.game]; r = { code, game: m.game, opts: cleanOpts(m.game, m.opts), seats: Array(g.sizes.includes(m.n) ? m.n : g.sizes[0]).fill(null), table: null, used: this.env.now(), made: this.env.now() }; this.rooms.set(code, r); }
    else { r = this.rooms.get(String(m.room ?? '').toUpperCase().slice(0, 8)); if (!r) return this.tell(sock, { t: 'err', e: 'gone' }); }
    let i = r.seats.findIndex(s => s?.key === key); const playing = r.table && !r.table.rules.over(r.table.s);
    if (i < 0) { i = playing ? -1 : r.seats.indexOf(null); if (i < 0) return this.tell(sock, { t: 'err', e: playing ? 'playing' : 'full' }); if (r.table) { r.table.stop(); r.table = null; } r.seats[i] = { key, name, girl: !!m.girl, away: 0, came: this.env.now() }; }
    else { for (const [s, x] of this.socks) if (s !== sock && x.room === r && x.seat === i) { this.tell(s, { t: 'err', e: 'elsewhere' }); this.socks.delete(s); try { s.close(4001, 'elsewhere'); } catch { } } Object.assign(r.seats[i], { name, girl: !!m.girl, away: 0 }); }
    if (r.table?.seats[i]) Object.assign(r.table.seats[i], { kind: 'net', away: 0 }); c.room = r; c.seat = i; r.used = this.env.now(); this.changed(r); r.table?.wake();
  }
  leave(r, i) { const playing = r.table && !r.table.rules.over(r.table.s); if (!playing) { r.seats[i] = null; if (r.table) { r.table.stop(); r.table = null; } } else if (r.table.rules.standin === false) { r.table.act(i, { resign: 1 }); r.seats[i].away = 1; } else r.seats[i].away = 1; r.table?.wake(); if (!this.of(r).some(s => this.socks.get(s).seat !== i)) return this.end(r); this.changed(r); }
  resize(r, n) { const people = r.seats.map((s, i) => [s, i]).filter(x => x[0]), old = r.seats; r.seats = Array(n).fill(null); for (const [s, i] of people) { const to = i < n && !r.seats[i] ? i : r.seats.indexOf(null); r.seats[to] = s; for (const c of this.socks.values()) if (c.room === r && old[c.seat] === s && !c.moved) { c.seat = to; c.moved = true; } } for (const c of this.socks.values()) delete c.moved; }
  boss(r) { let b = -1; r.seats.forEach((s, i) => { if (s && !s.away && (b < 0 || s.came < r.seats[b].came)) b = i; }); return b; }
  begin(r) {
    const g = GAMES[r.game], now = this.env.now(); r.seats = r.seats.map(s => s && s.away && now - s.away > 20000 ? null : s); if (g.standin === false && r.seats.some(s => !s)) return; r.table?.stop();
    const seats = r.seats.map(s => s ?? { kind: 'bot', name: '', away: 0 }).map(s => { s.kind ??= 'net'; return s; }); r.table = new Table(g, seats, { ...r.opts, level: 1 }, this.tableEnv(r)); r.table.start();
  }
  tableEnv(r) { return { rnd: this.env.rnd, now: this.env.now, fast: this.env.fast, later: this.env.later, cancel: this.env.cancel, think: this.env.think, changed: () => this.changed(r), trouble: e => this.env.trouble?.(e) }; }
  of(r) { return [...this.socks].filter(([, c]) => c.room === r).map(([s]) => s); }
  end(r) { r.table?.stop(); this.rooms.delete(r.code); this.env.drop(r.code); for (const s of this.of(r)) { const c = this.socks.get(s); c.room = null; c.seat = -1; } }
  sweep() { const now = this.env.now(); for (const r of this.rooms.values()) { const here = this.of(r).length; if (!here && now - Math.max(r.used, ...r.seats.map(s => s?.away ?? 0)) > GONE || now - r.used > IDLE) { for (const s of this.of(r)) this.tell(s, { t: 'err', e: 'gone' }); this.end(r); } } }

  // ---------- what everybody hears ----------
  tell(sock, m) { try { sock.send(JSON.stringify(m)); } catch { } }
  changed(r) { for (const s of this.of(r)) this.show(r, this.socks.get(s).seat, s); this.env.save(r.code, () => this.pack(r)); }
  show(r, i, sock) {
    const now = this.env.now(), t = r.table, m = { t: 'room', code: r.code, game: r.game, opts: r.opts, me: i, boss: this.boss(r), seats: r.seats.map(s => s ? { name: s.name, girl: s.girl, away: s.away ? Math.max(1, now - s.away) : 0 } : null), rev: t?.rev ?? 0, view: t ? t.rules.view(t.s, i, now) : null, over: t ? t.rules.over(t.s) : null };
    for (const s of sock ? [sock] : this.of(r)) if (this.socks.get(s)?.seat === i) this.tell(s, m);
  }

  // ---------- kept when the page is loaded again ----------
  pack(r) { return { code: r.code, game: r.game, opts: r.opts, used: r.used, made: r.made, seats: r.seats, s: r.table?.s ?? null }; }
  unpack(x) { const now = this.env.now(); if (!x || now - x.used > IDLE || !GAMES[x.game]) return false; const r = { ...x, table: null, seats: x.seats.map(s => s ? { ...s, away: s.away || now } : null) }; delete r.s; this.rooms.set(r.code, r); if (x.s) { r.table = new Table(GAMES[r.game], r.seats.map(s => s ?? { kind: 'bot', name: '', away: 0 }), { ...r.opts, level: 1 }, this.tableEnv(r)); r.table.s = x.s; r.table.rev = 1; r.table.wake(); } return true; }
}
