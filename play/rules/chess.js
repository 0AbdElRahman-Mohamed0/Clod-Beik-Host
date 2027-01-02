// Chess: the whole rules, and the computer that plays. Squares 0 = a1 .. 63 = h8. A piece = type + 8 for black: 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king.
// Castling rights: 1 white short, 2 white long, 4 black short, 8 black long.
import { int } from './table.js?v=2.2.24';
const N = [], K = [], RAY = []; for (let s = 0; s < 64; s++) { const x = s & 7, y = s >> 3, on = (a, b) => a >= 0 && a < 8 && b >= 0 && b < 8; N[s] = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].filter(([a, b]) => on(x + a, y + b)).map(([a, b]) => s + a + b * 8); K[s] = []; RAY[s] = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => { const l = []; for (let i = 1; on(x + a * i, y + b * i); i++) l.push(s + (a + b * 8) * i); if (l.length) K[s].push(l[0]); return l; }); }
const LOSE = Array(64).fill(0); LOSE[4] = 3; LOSE[0] = 2; LOSE[7] = 1; LOSE[60] = 12; LOSE[56] = 8; LOSE[63] = 4;
export const start = () => { const back = [4, 2, 3, 5, 6, 3, 2, 4], b = Array(64).fill(0); for (let i = 0; i < 8; i++) { b[i] = back[i]; b[8 + i] = 1; b[48 + i] = 9; b[56 + i] = back[i] + 8; } return { b, side: 0, castle: 15, ep: -1, half: 0 }; };
export function attacked(b, s, by) {
  const c = by * 8, f = s & 7, p = by ? s + 8 : s - 8; if (p >= 0 && p < 64) { if (f > 0 && b[p - 1] === 1 + c || f < 7 && b[p + 1] === 1 + c) return true; } for (const q of N[s]) if (b[q] === 2 + c) return true; for (const q of K[s]) if (b[q] === 6 + c) return true;
  for (let d = 0; d < 8; d++) for (const q of RAY[s][d]) { const x = b[q]; if (!x) continue; if (x === 5 + c || x === (d < 4 ? 4 : 3) + c) return true; break; } return false;
}
const king = (b, side) => b.indexOf(6 + side * 8); export const inCheck = p => attacked(p.b, king(p.b, p.side), 1 - p.side);
function pseudo(p, caps, out) {                                                 // [from, to, promotion]
  const { b, side } = p, c = side * 8, up = side ? -8 : 8, home = side ? 6 : 1, end = side ? 0 : 7;
  for (let s = 0; s < 64; s++) {
    const x = b[s]; if (!x || (x >> 3) !== side) continue; const t = x & 7;
    if (t === 1) { const f = s & 7, put = q => { if (q >> 3 === end) { out.push([s, q, 5]); if (!caps) out.push([s, q, 2], [s, q, 4], [s, q, 3]); } else out.push([s, q, 0]); }; const q = s + up; if (!b[q] && (!caps || q >> 3 === end)) { put(q); if (!caps && s >> 3 === home && !b[q + up]) out.push([s, q + up, 0]); } for (const d of [-1, 1]) { if (f + d < 0 || f + d > 7) continue; const z = q + d; if (b[z] ? b[z] >> 3 !== side : z === p.ep) put(z); } }
    else if (t === 2 || t === 6) { for (const q of t === 2 ? N[s] : K[s]) if (b[q] ? b[q] >> 3 !== side : !caps) out.push([s, q, 0]); if (t === 6 && !caps) { const r = side * 56; if (s === r + 4 && !attacked(b, s, 1 - side)) { if (p.castle & 1 << side * 2 && !b[r + 5] && !b[r + 6] && b[r + 7] === 4 + c && !attacked(b, r + 5, 1 - side)) out.push([s, r + 6, 0]); if (p.castle & 2 << side * 2 && !b[r + 3] && !b[r + 2] && !b[r + 1] && b[r] === 4 + c && !attacked(b, r + 3, 1 - side)) out.push([s, r + 2, 0]); } } }
    else for (let d = t === 3 ? 4 : 0; d < (t === 4 ? 4 : 8); d++) for (const q of RAY[s][d]) { if (b[q]) { if (b[q] >> 3 !== side) out.push([s, q, 0]); break; } if (!caps) out.push([s, q, 0]); }
  } return out;
}
function make(p, m) {                                                           // changes the position; gives back what is needed to take it back
  const { b } = p, [f, t, pr] = m, x = b[f], ty = x & 7, u = [p.castle, p.ep, p.half, b[t], -1]; b[t] = pr ? pr + (x & 8) : x; b[f] = 0; if (ty === 1 && t === p.ep && p.ep >= 0) { u[4] = t + (x & 8 ? 8 : -8); b[u[4]] = 0; }
  if (ty === 6 && Math.abs(t - f) === 2) { const s = t > f; b[s ? t - 1 : t + 1] = b[s ? t + 1 : t - 2]; b[s ? t + 1 : t - 2] = 0; } p.castle &= ~(LOSE[f] | LOSE[t]); p.ep = ty === 1 && Math.abs(t - f) === 16 ? (f + t) / 2 : -1; p.half = ty === 1 || u[3] ? 0 : p.half + 1; p.side ^= 1; return u;
}
function undo(p, m, u) { const { b } = p, [f, t, pr] = m, x = pr ? 1 + (b[t] & 8) : b[t]; p.side ^= 1; b[f] = x; b[t] = u[3]; if (u[4] >= 0) b[u[4]] = x & 8 ? 1 : 9; if ((x & 7) === 6 && Math.abs(t - f) === 2) { const s = t > f; b[s ? t + 1 : t - 2] = b[s ? t - 1 : t + 1]; b[s ? t - 1 : t + 1] = 0; } p.castle = u[0]; p.ep = u[1]; p.half = u[2]; }
const ok = (p, m) => { const u = make(p, m), good = !attacked(p.b, king(p.b, p.side ^ 1), p.side); undo(p, m, u); return good; };
export const legal = p => { const q = { ...p, b: p.b.slice() }; return pseudo(q, false, []).filter(m => ok(q, m)); };
export function perft(p, d) { const l = legal(p); if (d === 1) return l.length; let n = 0; for (const m of l) { const u = make(p, m); n += perft(p, d - 1); undo(p, m, u); } return n; }
const key = p => p.b.map(x => '.PNBRQK..pnbrqk'[x]).join('') + p.side + p.castle + (p.ep >= 0 && pseudo(p, true, []).some(m => m[1] === p.ep && (p.b[m[0]] & 7) === 1 && ok(p, m)) ? p.ep : '');
function thin(b) { const l = []; b.forEach((x, s) => { if (x && (x & 7) !== 6) l.push([x & 7, (s + (s >> 3)) & 1]); }); return !l.length || l.length === 1 && (l[0][0] === 2 || l[0][0] === 3) || l.every(x => x[0] === 3 && x[1] === l[0][1]); }

// ---------- the computer ----------
const W = [0, 100, 320, 335, 500, 950, 0];
const centre = s => { const x = s & 7, y = s >> 3; return 6 - Math.abs(x - 3.5) - Math.abs(y - 3.5); };
function judge(p) {
  const { b } = p; let v = 0, heavy = 0; for (const x of b) heavy += [0, 0, 1, 1, 2, 4, 0][x & 7] || 0; const late = heavy < 9, files = [Array(8).fill(0), Array(8).fill(0)]; for (let s = 0; s < 64; s++) if ((b[s] & 7) === 1) files[b[s] >> 3][s & 7]++; const bish = [0, 0];
  for (let s = 0; s < 64; s++) {
    const x = b[s]; if (!x) continue; const t = x & 7, c = x >> 3, f = s & 7, r = c ? 7 - (s >> 3) : s >> 3; let q = W[t];
    if (t === 1) { q += late ? r * r * 3 : r * 3 + (f > 1 && f < 6 ? r * 4 : 0) + ((f === 3 || f === 4) && r === 3 ? 14 : 0) - ((f === 3 || f === 4) && r === 1 ? 14 : 0); if (files[c][f] > 1) q -= 12; if (!(files[c][f - 1] || files[c][f + 1])) q -= 11; let free = true; for (let y = r + 1; y < 8 && free; y++) for (let g = Math.max(0, f - 1); g <= Math.min(7, f + 1); g++) if (b[(c ? 7 - y : y) * 8 + g] === (c ? 1 : 9)) { free = false; break; } if (free) q += r * r * (late ? 4 : 2); }
    else if (t === 2) q += centre(s) * 7 - 12 - (r === 0 ? 10 : 0); else if (t === 3) { q += centre(s) * 4 - (r === 0 ? 10 : 0); if (++bish[c] === 2) q += 28; } else if (t === 4) { if (!files[c][f]) q += files[1 - c][f] ? 10 : 20; if (r === 6) q += 18; } else if (t === 5) q += late ? centre(s) * 3 : r === 0 ? 4 : -2; else if (late) q += centre(s) * 8; else { q += r ? -35 * r : f === 6 || f === 2 || f === 1 ? 28 : f === 3 || f === 5 ? -16 : 0; for (let g = Math.max(0, f - 1); g <= Math.min(7, f + 1); g++) if (!files[c][g]) q -= 14; }
    v += c ? -q : q;
  } return (p.side ? -v : v) + 8;
}
export function search(pos, ms, most, seen = []) {                                // best moves first: [[move, score], ...]
  const p = { ...pos, b: pos.b.slice() }, stop = Date.now() + ms; let nodes = 0, out = false; const good = new Map(), kill = [], hist = new Int32Array(4096), path = [];
  const rate = (m, hit, ply) => { if (hit && m[0] === hit[0] && m[1] === hit[1] && m[2] === hit[2]) return 1e9; const c = p.b[m[1]]; if (c || m[2]) return 1e7 + W[c & 7] * 10 + W[m[2]] - (p.b[m[0]] & 7); const k = kill[ply]; return k && k[0] === m[0] && k[1] === m[1] ? 1e6 : hist[m[0] << 6 | m[1]]; };
  const sort = (l, hit, ply) => l.map(m => [rate(m, hit, ply), m]).sort((a, b) => b[0] - a[0]).map(x => x[1]), bad = () => attacked(p.b, king(p.b, p.side ^ 1), p.side);
  const quiet = (a, z, ply) => { if ((++nodes & 511) === 0 && Date.now() > stop) out = true; if (out) return 0; let v = judge(p); if (v >= z || ply > 24) return v; if (v > a) a = v; for (const m of sort(pseudo(p, true, []), null, 99)) { if (!m[2] && v + W[p.b[m[1]] & 7] + 120 < a) continue; const u = make(p, m); if (bad()) { undo(p, m, u); continue; } const s = -quiet(-z, -a, ply + 1); undo(p, m, u); if (out) return 0; if (s > v) v = s; if (s > a) a = s; if (a >= z) break; } return v; };
  const dive = (d, a, z, ply) => {
    if ((++nodes & 511) === 0 && Date.now() > stop) out = true; if (out) return 0; const k = key(p); if (p.half >= 100 || path.includes(k) || seen.includes(k)) return 0; const check = inCheck(p); if (check) d++; if (d <= 0) return quiet(a, z, ply); const e = good.get(k); if (e && e[0] >= d) { if (e[2] === 0 || e[2] === 1 && e[1] >= z || e[2] === 2 && e[1] <= a) return e[1]; }
    const a0 = a; let best = -1e6, top = null, n = 0; path.push(k); for (const m of sort(pseudo(p, false, []), e?.[3], ply)) { const u = make(p, m); if (bad()) { undo(p, m, u); continue; } n++; let v; const slow = n > 4 && d > 2 && !check && !u[3] && !m[2]; if (n === 1) v = -dive(d - 1, -z, -a, ply + 1); else { v = -dive(d - 1 - (slow ? 1 : 0), -a - 1, -a, ply + 1); if (v > a && (v < z || slow)) v = -dive(d - 1, -z, -a, ply + 1); } undo(p, m, u); if (out) { path.pop(); return 0; } if (v > best) { best = v; top = m; } if (v > a) a = v; if (a >= z) { if (!u[3]) { kill[ply] = m; hist[m[0] << 6 | m[1]] += d * d; } break; } }
    path.pop(); if (!n) return check ? -90000 + ply : 0; if (good.size < 200000) good.set(k, [d, best, best >= z ? 1 : best <= a0 ? 2 : 0, top]); return best;
  };
  let list = legal(p).map(m => [m, 0]); if (!list.length) return []; list.sort((a, b) => rate(b[0], null, 0) - rate(a[0], null, 0)); path.push(key(p));
  for (let d = 1; d <= most; d++) { let a = -1e6; const now = []; for (const [m] of list) { const u = make(p, m), wide = most <= 3; let v = now.length === 0 || wide ? -dive(d - 1, -1e6, wide ? 1e6 : -a, 1) : -dive(d - 1, -a - 1, -a, 1); if (!wide && now.length && v > a && !out) v = -dive(d - 1, -1e6, -a, 1); undo(p, m, u); if (out) break; now.push([m, v]); if (v > a) a = v; } if (out && d > 1) { if (now.length) { const best = now.reduce((x, y) => y[1] > x[1] ? y : x); list = [best, ...list.filter(x => x[0] !== best[0])]; } break; } list = now.sort((x, y) => y[1] - x[1]); if (Math.abs(list[0][1]) > 80000) break; }
  return list;
}
export const think = (v, rnd, level) => { const pos = { b: v.b, side: v.side, castle: v.castle, ep: v.ep, half: v.half }, list = search(pos, [150, 500, 1800][level], [2, 3, 30][level], v.twice ?? []); if (!list.length) return { resign: 1 }; let m = list[0][0]; if (level < 2) { const near = list.filter(x => x[1] > list[0][1] - [110, 25][level] && Math.abs(list[0][1]) < 80000); if (near.length > 1) m = near[Math.floor(rnd() * near.length)][0]; } return { from: m[0], to: m[1], promo: m[2] }; };

const side = (s, p) => s.white === p ? 0 : 1, seat = s => s.side ? 1 - s.white : s.white;
export default {
  id: 'chess', min: 2, max: 2, sizes: [2], standin: false,                        // with friends the computer does not take over: whoever waits may claim the game
  create(c) { const p = start(); return { ...p, white: Math.floor(c.rnd() * 2), keys: [key(p)], log: [], last: null, out: [], end: null, winner: -1, offer: -1 }; },
  waits: s => s.end ? [] : [seat(s)], due: () => 0, step() { }, over: s => s.end ? { winners: s.winner < 0 ? [0, 1] : [s.winner], why: s.end } : null,
  act(s, p, a) {
    if (s.end) return false; if (a.resign) { s.end = 'resign'; s.winner = 1 - p; return true; } if (a.offer) { if (s.offer === p) return false; if (s.offer === 1 - p) { s.end = 'agreed'; return true; } s.offer = p; return true; } if (a.refuse) { if (s.offer !== 1 - p) return false; s.offer = -1; return true; }
    if (seat(s) !== p || !int(a.from, 0, 63) || !int(a.to, 0, 63)) return false; const l = legal(s).filter(m => m[0] === a.from && m[1] === a.to), m = l.length > 1 ? l.find(x => x[2] === (a.promo || 5)) : l[0]; if (!m) return false;
    const piece = s.b[m[0]], u = make(s, m), took = u[3] || (u[4] >= 0 ? (piece & 8 ? 1 : 9) : 0); if (took) s.out.push(took); s.last = [m[0], m[1]]; s.offer = -1; const k = key(s); s.keys.push(k); const free = legal(s).length, check = inCheck(s); s.log.push([piece, m[0], m[1], m[2], took ? 1 : 0, check ? free ? 1 : 2 : 0]);
    if (!free) { s.end = check ? 'mate' : 'stale'; s.winner = check ? p : -1; } else if (s.half >= 100) s.end = 'fifty'; else if (s.keys.filter(x => x === k).length >= 3) s.end = 'thrice'; else if (thin(s.b)) s.end = 'thin'; return true;
  },
  view(s, p) { const k = s.keys.at(-1); return { b: s.b, side: s.side, castle: s.castle, ep: s.ep, half: s.half, white: s.white, turn: seat(s), me: p, mine: side(s, p), last: s.last, out: s.out, log: s.log, end: s.end, winner: s.winner, offer: s.offer, check: inCheck(s), moves: s.end ? [] : legal(s), twice: [...new Set(s.keys.slice(-40).filter((x, i, l) => l.indexOf(x) !== i && x !== k))] }; },
  pace: (v, rnd) => 350 + rnd() * 300, any: s => { const m = legal(s)[0]; return { from: m[0], to: m[1], promo: m[2] }; },
  bot: (v, me, rnd, level = 1) => think(v, rnd, level)
};
