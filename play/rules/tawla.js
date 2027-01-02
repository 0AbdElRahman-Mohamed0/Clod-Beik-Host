// Tawla, three games on one board. 0 the usual one: a man alone is hit and comes in again. 1 mahbousa: a man alone is caught under yours until you leave. 2 thirty-one: nobody is hit, one man closes a point, both go the same way round.
// Every player counts his own road: step 0 is where he starts, 18 to 23 is his home, 24 is out. -1 = hit, waiting to come in. egypt/games/Tawla.cs has the same rules for the program.
import { int } from './table.js?v=2.2.24';
export const spot = (kind, p, i) => p === 0 ? 23 - i : kind === 2 ? (35 - i) % 24 : i;      // from a step on the road to one of the 24 points, and back: it is its own opposite
const SET = [[0, 2], [11, 5], [16, 3], [18, 5]], GOALS = [1, 3, 5, 7];
export const mine = (s, p, i) => { const q = spot(s.kind, p, i), n = s.b[q]; return (p ? n < 0 ? -n : 0 : n > 0 ? n : 0) + (s.pin[q] === p + 1 ? 1 : 0); };      // all my men there, a caught one too
const top = (s, p, i) => { const n = s.b[spot(s.kind, p, i)]; return p ? Math.max(0, -n) : Math.max(0, n); }, his = (s, p, i) => top2(s.b[spot(s.kind, p, i)], 1 - p), top2 = (n, p) => p ? Math.max(0, -n) : Math.max(0, n);
const out = (s, p) => { if (s.off[p]) return true; for (let i = 12; i < 24; i++) if (top(s, p, i)) return true; return false; };      // thirty-one: the first man has gone past where the other one starts
const home = (s, p) => { if (s.bar[p]) return false; for (let i = 0; i < 18; i++) if (mine(s, p, i)) return false; return true; };

export function may(s, p, f, d) {                                               // may the man on step f go d further
  if (s.bar[p] ? f !== -1 : f < 0 || f > 23 || !top(s, p, f)) return false; const t = f + d;
  if (s.kind === 2 && !out(s, p)) { let at = -1; for (let i = 1; i < 12; i++) if (top(s, p, i)) at = i; if (at >= 0 && f !== at) return false; }
  if (t > 23) { if (!home(s, p)) return false; if (t > 24) for (let i = 18; i < f; i++) if (mine(s, p, i)) return false; return true; }
  const n = his(s, p, t), q = spot(s.kind, p, t); if (s.kind === 2) { if (n) return false; if (t < 6 && !top(s, p, t)) { let all = true; for (let i = 0; i < 6 && all; i++) all = i === t || top(s, p, i) - (i === f ? 1 : 0) > 0; if (all) return false; } return true; }      // his own first six may not all be closed
  return n < 2 && !(n === 1 && s.pin[q] === p + 1);
}
export function step(s, p, f, d) {                                              // does it; 1 = somebody was hit or caught
  const me = p ? -1 : 1; let hit = 0; if (f < 0) s.bar[p]--; else { const q = spot(s.kind, p, f); s.b[q] -= me; if (!s.b[q] && s.pin[q]) { s.b[q] = s.pin[q] === 1 ? 1 : -1; s.pin[q] = 0; } }
  const t = f + d; if (t > 23) { s.off[p]++; return 0; } const q = spot(s.kind, p, t); if (his(s, p, t) === 1) { hit = 1; if (s.kind === 1) s.pin[q] = 2 - p; else s.bar[1 - p]++; s.b[q] = 0; } s.b[q] += me; return hit;
}
export const bare = s => ({ kind: s.kind, b: s.b.slice(), pin: s.pin.slice(), bar: s.bar.slice(), off: s.off.slice() });
const less = (l, d) => { const r = l.slice(); r.splice(r.indexOf(d), 1); return r; }, kinds = l => [...new Set(l)];
function depth(s, p, left, seen) {                                              // how many of the dice can be played
  if (!left.length) return 0; const k = s.b.join() + s.pin.join('') + s.bar[p] + left.length; if (seen.has(k)) return seen.get(k); let best = 0;
  for (const d of kinds(left)) for (let f = s.bar[p] ? -1 : 0; f < (s.bar[p] ? 0 : 24); f++) if (may(s, p, f, d)) { if (left.length === 1) return 1; const q = bare(s); step(q, p, f, d); best = Math.max(best, 1 + depth(q, p, less(left, d), seen)); if (best === left.length) { seen.set(k, best); return best; } }
  seen.set(k, best); return best;
}
export function steps(s, p, left) {                                             // what may be played now, so that as many dice as possible are used, and the bigger one when only one goes
  const l = [], seen = new Map(); let best = 0; for (const d of kinds(left)) for (let f = s.bar[p] ? -1 : 0; f < (s.bar[p] ? 0 : 24); f++) if (may(s, p, f, d)) { let n = 1; if (left.length > 1) { const q = bare(s); step(q, p, f, d); n += depth(q, p, less(left, d), seen); } best = Math.max(best, n); l.push([f, d, n]); }
  let r = l.filter(x => x[2] === best); if (best === 1 && left.length > 1) { const m = Math.max(...r.map(x => x[1])); r = r.filter(x => x[1] === m); } return r.map(x => [x[0], x[1]]);
}
export function ways(s, p, left, f) {                                           // where the man on step f can go, with one die or with several: step -> the dice
  const r = new Map(); const go = (q, at, l, way) => { for (const [a, d] of steps(q, p, l)) { if (a !== at) continue; const t = Math.min(24, at + d), w = [...way, [at, d]]; if (r.has(t) && r.get(t).length <= w.length) continue; r.set(t, w); if (t < 24 && l.length > 1) { const z = bare(q); step(z, p, at, d); go(z, t, less(l, d), w); } } }; go(s, f, left, []); return r;
}

// ---------- the computer ----------
const SHOT = [0, 11, 12, 14, 15, 15, 17, 6, 6, 5, 3, 2, 3], shot = d => d > 24 || d < 1 ? 0 : d > 12 ? 1 : SHOT[d];
function worth(s, p, next = 1 - p) {                                                          // how good the board is for p
  const e = 1 - p, k = s.kind; let v = 0; const pips = w => { let n = s.bar[w] * 25; for (let i = 0; i < 24; i++) n += mine(s, w, i) * (24 - i); return n; }; const a = pips(p), b = pips(e); v += (b - a) * (k === 2 ? 1 : .8) + (s.off[p] - s.off[e]) * 4; if (s.off[p] === 15) return v + 5000;
  if (k === 2) {
    for (const [w, g] of [[p, 1], [e, -1]]) { let run = 0, z = 0; for (let i = 0; i < 24; i++) { const n = top(s, w, i); if (n) { run++; if (i) { z += 3; let back = 0; for (let j = 0; j < 24; j++) if (top(s, 1 - w, j) && (i + 12) % 24 > j) back++; if (back) z += 2 * run; } if (n > 3 && i) z -= (n - 3) * 2; } else run = 0; } if (out(s, w)) z += 12; z -= top(s, w, 0) * 1.5; v += g * z; } return v;
  }
  for (const [w, g] of [[p, 1], [e, -1]]) {
    let run = 0, z = 0, shut = 0; for (let i = 0; i < 24; i++) {
      const n = top(s, w, i), hold = n > 1 || n === 1 && k === 1 && s.pin[spot(k, w, i)] === 2 - w; if (hold) { run++; if (i >= 18) shut++; z += (i >= 15 ? 6 : i > 9 ? 4 : 2) + Math.min(run, 6) * 2; if (n > 4 && i) z -= (n - 4) * 2.5; } else run = 0;
      if (n === 1 && !hold) { let c = 0; const at = 23 - i; if (s.bar[1 - w]) c += shot(at + 1); for (let j = 0; j < at; j++) if (top(s, 1 - w, j)) c += shot(at - j); c = Math.min(c, 30) / 36 * (w === next ? .45 : 1); z -= k === 1 ? c * (20 + (24 - i) * 1.6) : c * (i + 5) * 1.25; }
      if (k === 1 && s.pin[spot(k, w, i)] === w + 1) z -= 16 + (24 - i) * 1.5;
    } if (k === 0 && s.bar[1 - w]) z += s.bar[1 - w] * (6 + shut * shut * 1.3); v += g * z;
  } return v;
}
function plays(s, p, left) {                                                    // every way to play the dice, each board once: [first step, board]
  const all = new Map(), seen = new Set(); let best = 0; const go = (q, l, first, n) => {
    let any = false; if (l.length) for (const d of kinds(l)) { const r = less(l, d); for (let f = q.bar[p] ? -1 : 0, to = q.bar[p] ? 0 : 24; f < to; f++) if (may(q, p, f, d)) { any = true; const z = bare(q); step(z, p, f, d); const k = z.b.join() + z.pin.join('') + z.bar + r.join(); if (seen.has(k)) continue; seen.add(k); go(z, r, first ?? [f, d], n + 1); } }
    if (any) return; best = Math.max(best, n); const k = q.b.join() + '|' + q.pin.join('') + q.bar; if (!(all.get(k)?.[2] >= n)) all.set(k, [first, q, n]);
  }; go(s, left, null, 0); let r = [...all.values()].filter(x => x[2] === best); if (best === 1 && left.length > 1) { const m = Math.max(...r.map(x => x[0][1])); r = r.filter(x => x[0][1] === m); } return r;
}
const ROLLS = []; for (let a = 1; a < 7; a++) for (let b = a; b < 7; b++) ROLLS.push(a === b ? [[a, a, a, a], 1] : [[b, a], 2]);
function think(s, p, left, rnd, level) {
  const l = plays(s, p, left).map(([f, q]) => [f, q, worth(q, p) + (rnd() - .5) * [70, 24, 0][level]]).sort((a, b) => b[2] - a[2]); if (level < 2 || s.kind === 0 || l.length < 2 || l[0][1].off[p] === 15) return l[0][0]; let best = null, most = -1e9; const end = Date.now() + 900;
  for (const [f, q, v] of l.slice(0, 5)) { let sum = 0; for (const [r, w] of ROLLS) { let low = 1e9; for (const [, z] of plays(q, 1 - p, r)) low = Math.min(low, worth(z, p, p)); sum += low * w; } const n = sum / 36 + v * .15; if (n > most) { most = n; best = f; } if (Date.now() > end) break; } return best;
}

// ---------- a game and a match ----------
const die = c => 1 + Math.floor(c.rnd() * 6);
function lay(s, c) { s.b = Array(24).fill(0); s.pin = Array(24).fill(0); s.bar = [0, 0]; s.off = [0, 0]; for (let p = 0; p < 2; p++) for (const [i, n] of s.kind ? [[0, 15]] : SET) s.b[spot(s.kind, p, i)] += p ? -n : n; Object.assign(s, { dice: [], left: [], trail: [], last: null, ready: [], gain: 0, until: 0, phase: 'roll' }); s.game++; }
function open(s, c) { let a, b; do { a = die(c); b = die(c); } while (a === b); s.first = [a, b]; s.turn = a > b ? 0 : 1; s.phase = 'open'; s.until = c.now + 2600; }
function pass(s) { s.turn = 1 - s.turn; s.phase = 'roll'; s.left = []; s.trail = []; s.until = 0; }
const locked = s => s.kind === 1 && s.pin[spot(1, 0, 0)] === 1 && s.pin[spot(1, 1, 0)] === 2;       // each holds the last man of the other at the very start: nobody can ever finish, so the game is a tie and is played again
function finish(s, p) { s.won = p; const left = 15 - s.off[1 - p]; s.gain = s.kind === 2 ? left : left === 15 ? 2 : 1; s.score[p] += s.gain; s.trail = []; s.left = []; s.phase = s.score[p] >= s.goal ? 'over' : 'result'; }
export default {
  id: 'tawla', min: 2, max: 2, sizes: [2], GOALS,
  create(c) { const o = c.opts ?? {}, kind = int(o.kind, 0, 2) ? o.kind : 0, s = { kind, goal: kind === 2 ? 31 : GOALS.includes(o.goal) ? o.goal : 5, score: [0, 0], game: 0, rolls: 0, won: -1, moved: 0 }; lay(s, c); open(s, c); return s; },
  waits: s => s.phase === 'roll' || s.phase === 'move' ? [s.turn] : s.phase === 'result' ? [0, 1].filter(p => !s.ready.includes(p)) : [], due: s => s.until,
  step(s) { if (s.phase === 'open') { s.phase = 'roll'; s.until = 0; } else if (s.phase === 'stuck') pass(s); else s.until = 0; },
  over: s => s.phase === 'over' ? { winners: [s.won] } : null,
  act(s, p, a, c) {
    if (s.phase === 'result') { if (!a.next || s.ready.includes(p)) return false; s.ready.push(p); if (a.both) s.ready = [0, 1]; if (s.ready.length > 1) { const w = s.won < 0 ? 1 - s.turn : s.won; lay(s, c); s.turn = w; } return true; }
    if (p !== s.turn) return false; if (s.phase === 'roll') { if (!a.roll) return false; const x = die(c), y = die(c); s.dice = [x, y]; s.left = x === y ? [x, x, x, x] : [Math.max(x, y), Math.min(x, y)]; s.rolls++; s.trail = []; s.last = null; if (steps(s, p, s.left).length) s.phase = 'move'; else { s.phase = 'stuck'; s.until = c.now + 2200; } return true; }
    if (s.phase !== 'move') return false; if (a.undo) { const t = s.trail.pop(); if (!t) return false; Object.assign(s, t); s.last = null; s.moved++; return true; }
    if (a.done) { if (steps(s, p, s.left).length) return false; pass(s); return true; }
    if (!Array.isArray(a.go) || !a.go.length || a.go.length > 4) return false; const was = { ...bare(s), left: s.left.slice() }; let hit = 0; for (const m of a.go) { if (!Array.isArray(m)) return false; const [f, d] = m; if (!steps(s, p, s.left).some(x => x[0] === f && x[1] === d)) return false; hit |= step(s, p, f, d); s.left = less(s.left, d); }
    const [f0] = a.go[0], [f1, d1] = a.go.at(-1); s.trail.push(was); s.moved++; s.last = { p, from: f0, to: Math.min(24, f1 + d1), hit, n: s.moved }; if (s.off[p] === 15) finish(s, p); else if (locked(s)) { s.won = -1; s.gain = 0; s.trail = []; s.left = []; s.phase = 'result'; } return true;
  },
  view(s, p) { const { trail, ...v } = s; return { ...v, me: p, undo: trail.length, moves: s.phase === 'move' && s.turn === p ? steps(s, p, s.left) : [] }; },
  pace: (v, rnd) => v.phase === 'result' ? 900 : v.phase === 'roll' ? 800 + rnd() * 400 : v.moves.length ? 650 + rnd() * 350 : 500,
  any(s, p) { if (s.phase === 'result') return { next: 1 }; if (s.phase === 'roll') return { roll: 1 }; const l = steps(s, p, s.left); return l.length ? { go: [l[0]] } : { done: 1 }; },
  bot(v, me, rnd, level = 1) { if (v.phase === 'result') return { next: 1 }; if (v.phase === 'roll') return { roll: 1 }; if (!v.moves.length) return { done: 1 }; if (v.moves.length === 1) return { go: [v.moves[0]] }; return { go: [think(bare(v), me, v.left, rnd, level)] }; }
};
