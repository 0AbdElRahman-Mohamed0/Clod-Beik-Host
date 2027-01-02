// Seega: five by five holes, twelve stones each, two put down at a time; a stone caught between two of the other side is taken. The middle is safe.
import { int } from './table.js?v=2.2.28';
const WAY = [[1, 0], [-1, 0], [0, 1], [0, -1]], next = (i, d) => { const x = i % 5 + WAY[d][0], y = (i / 5 | 0) + WAY[d][1]; return x < 0 || y < 0 || x > 4 || y > 4 ? -1 : y * 5 + x; };
const count = (b, who) => b.filter(x => x === who).length;
const taken = (b, at) => { const l = [], me = b[at]; for (let d = 0; d < 4; d++) { const o = next(at, d); if (o < 0 || o === 12 || b[o] !== 3 - me) continue; const f = next(o, d); if (f >= 0 && b[f] === me) l.push(o); } return l; };
export const near = (i, n) => { for (let d = 0; d < 4; d++) if (next(i, d) === n) return true; return false; };
const can = (b, who) => b.some((x, i) => x === who && [0, 1, 2, 3].some(d => { const n = next(i, d); return n >= 0 && !b[n]; }));
export const catches = (b, i, n) => { const q = b.slice(); q[n] = q[i]; q[i] = 0; return taken(q, n).length > 0; };
const more = (b, i) => [0, 1, 2, 3].some(d => { const n = next(i, d); return n >= 0 && !b[n] && catches(b, i, n); });
const judge = (b, who) => { let v = 0; for (let i = 0; i < 25; i++) if (b[i]) { let s = 100 + (i === 12 ? 14 : 0); for (let d = 0; d < 4; d++) { const n = next(i, d); if (n >= 0 && !b[n]) s += 3; } v += b[i] === who ? s : -s; } return v; };
const moves = (b, who, only) => { const l = []; for (let i = 0; i < 25; i++) { if (b[i] !== who || only >= 0 && i !== only) continue; for (let d = 0; d < 4; d++) { const n = next(i, d); if (n < 0 || b[n]) continue; const q = b.slice(); q[n] = who; q[i] = 0; const t = taken(q, n); if (only >= 0 && !t.length) continue; for (const x of t) q[x] = 0; l.push([i, n, q, t.length]); } } return l.sort((a, b) => b[3] - a[3]); };
function look(b, who, only, deep, a, z) {
  if (count(b, who) < 2) return -9000 - deep; if (count(b, 3 - who) < 2) return 9000 + deep; if (deep <= 0) return judge(b, who); const l = moves(b, who, only); if (!l.length) return -look(b, 3 - who, -1, deep - 1, -z, -a);
  let best = -99999; for (const [, n, q, t] of l) { const v = t && more(q, n) ? look(q, who, n, deep - 1, a, z) : -look(q, 3 - who, -1, deep - 1, -z, -a); if (v > best) best = v; if (v > a) a = v; if (a >= z) break; } return best;
}
function pass(s) { s.chain = -1; s.turn = 1 - s.turn; s.stuck = -1; if (!can(s.b, s.turn + 1)) { s.stuck = s.turn; s.turn = 1 - s.turn; if (!can(s.b, s.turn + 1)) s.phase = 'over'; } }
export default {
  id: 'seega', min: 2, max: 2, sizes: [2],
  create(c) { return { b: Array(25).fill(0), hand: [12, 12], puts: 0, turn: Math.floor(c.rnd() * 2), phase: 'put', chain: -1, calm: 0, last: null, stuck: -1 }; },
  waits: s => s.phase === 'over' ? [] : [s.turn], due: () => 0, step() { },
  over(s) { if (s.phase !== 'over') return null; if (s.quit >= 0) return { winners: [1 - s.quit] }; const a = count(s.b, 1), b = count(s.b, 2); return { winners: a === b ? [0, 1] : [a > b ? 0 : 1] }; },
  act(s, p, a) {
    if (p !== s.turn || s.phase === 'over') return false; const who = p + 1; if (s.phase === 'put') {
      if (!int(a.at, 0, 24) || a.at === 12 || s.b[a.at]) return false; s.b[a.at] = who; s.hand[p]--; s.puts++; s.last = { to: a.at, from: -1, dead: [] };
      if (!s.hand[0] && !s.hand[1]) { s.phase = 'war'; s.puts = 0; if (!can(s.b, s.turn + 1)) s.turn = 1 - s.turn; } else if (s.puts === 2) { s.puts = 0; s.turn = 1 - s.turn; } return true;
    }
    if (a.enough) { if (s.chain < 0) return false; pass(s); return true; } const { from, to } = a; if (!int(from, 0, 24) || !int(to, 0, 24) || s.b[from] !== who || s.b[to] || !near(from, to) || s.chain >= 0 && (from !== s.chain || !catches(s.b, from, to))) return false;
    s.b[to] = who; s.b[from] = 0; const dead = taken(s.b, to); for (const q of dead) s.b[q] = 0; s.last = { from, to, dead, p }; s.calm = dead.length ? 0 : s.calm + 1; s.stuck = -1;
    if (count(s.b, 2 - p) < 2 || s.calm >= 50) { s.phase = 'over'; return true; } if (dead.length && more(s.b, to)) { s.chain = to; return true; } pass(s); return true;
  },
  view: (s, p) => ({ ...s, me: p, left2: [count(s.b, 1), count(s.b, 2)] }), pace: (v, rnd) => v.phase === 'put' ? 420 + rnd() * 250 : 700 + rnd() * 400,
  any(s, p) { if (s.phase === 'put') return { at: s.b.findIndex((x, i) => !x && i !== 12) }; if (s.chain >= 0) return { enough: 1 }; const [i, n] = moves(s.b, p + 1, -1)[0]; return { from: i, to: n }; },
  bot(v, me, rnd, level = 1) {
    const b = v.b, who = me + 1; if (v.phase === 'put') { let best = -99, at = -1; for (let i = 0; i < 25; i++) { if (b[i] || i === 12) continue; let s = rnd() * 10; const x = i % 5, y = i / 5 | 0; if (!x || !y || x === 4 || y === 4) s += 3; if (Math.abs(x - 2) + Math.abs(y - 2) === 1) s += 5; for (let d = 0; d < 4; d++) { const n = next(i, d); if (n >= 0 && b[n] === who) s += 2; const f = n < 0 ? -1 : next(n, d); if (n >= 0 && f >= 0 && b[n] === 3 - who) s += 2; } if (s > best) { best = s; at = i; } } return { at }; }
    let top = -1e6, go = null; for (const [i, n, q, t] of moves(b, who, v.chain)) { const d = [1, 3, 5][level] - 1, s = (t && more(q, n) ? look(q, who, n, d, -99999, 99999) : -look(q, 3 - who, -1, d, -99999, 99999)) + rnd() * [60, 12, 3][level]; if (s > top) { top = s; go = { from: i, to: n }; } } return go ?? { enough: 1 };
  }
};
