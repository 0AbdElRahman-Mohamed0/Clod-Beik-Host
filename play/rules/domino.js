// Dominoes, as in the program: two with a pile to 101, or four in two teams to 250.
import { shuffle, int } from './table.js?v=2.2.26';
export const A = [], B = [], DOTS = [], HAS = [0, 0, 0, 0, 0, 0, 0];
for (let sum = 0; sum <= 12; sum++) for (let a = 0; a <= 6; a++) { const b = sum - a; if (b < a || b > 6) continue; const i = A.length; A.push(a); B.push(b); DOTS.push(sum); HAS[a] |= 1 << i; HAS[b] |= 1 << i; }
const TWINS = A.reduce((m, a, i) => a === B[i] ? m | 1 << i : m, 0), bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; }, mask = l => l.reduce((m, t) => m | 1 << t, 0), sum = l => l.reduce((n, t) => n + DOTS[t], 0), SIX = 27;
const sumOf = m => { let n = 0; for (; m; m &= m - 1) n += DOTS[31 - Math.clz32(m & -m)]; return n; };
const alike = h => { const m = mask(h); for (let n = 0; n < 7; n++) if (bits(m & HAS[n]) >= 6) return n; return bits(m & TWINS) >= 6 ? 7 : -1; };      // six with one number, or six doubles (7), in one hand: dealt again
export const fits = (t, side, L, R, must) => must >= 0 ? t === must && side === 1 : L < 0 ? side === 1 : A[t] === (side ? R : L) || B[t] === (side ? R : L);
export const canMove = (h, L, R, must) => h.some(t => fits(t, 0, L, R, must) || fits(t, 1, L, R, must));

function deal(s, c) {
  const two = s.n === 2; s.round++; s.phase = 'play'; s.line = []; s.L = s.R = s.must = -1; s.first = 0; s.winner = -1; s.gain = 0; s.blocked = false; s.passed = 0; s.note = null; s.last = null; s.ready = []; s.until = 0;
  for (let good = false; !good;) {
    const d = shuffle([...Array(28).keys()], c.rnd); s.hands = Array.from({ length: s.n }, (_, p) => d.slice(p * 7, p * 7 + 7).sort((a, b) => a - b)); s.bone = d.slice(s.n * 7);
    good = true; s.hands.forEach((h, p) => { const n = alike(h); if (n >= 0) { good = false; s.note = { void: p, n, k: bits(mask(h) & (n === 7 ? TWINS : HAS[n])) }; } });
  }
  s.know = s.hands.map(() => [[7, 0]]);
  if (s.starter >= 0) { s.turn = s.starter; return; }
  let best = -1; s.hands.forEach((h, p) => h.forEach(t => { const v = A[t] === B[t] ? 100 + t : t; if (v > best) { best = v; s.must = t; s.turn = p; } }));      // the first round: the highest double opens
}
function learn(s, p) { for (const k of s.know[p]) k[1] |= 1 << s.L | 1 << s.R; const l = s.know[p]; for (let i = l.length - 1; i > 0; i--) for (let j = 0; j < i; j++) if (l[i][1] === l[j][1]) { l[j][0] += l[i][0]; l.splice(i, 1); break; } }
function forget(s, p, t) { const b = 1 << A[t] | 1 << B[t], keep = []; let n = 0, both = 127; for (const k of s.know[p]) if (!(k[1] & b)) { n += k[0]; both &= k[1]; } else keep.push(k); if (n > 1) keep.push([n - 1, both]); s.know[p] = keep; }
export const least = (v, last) => { const n = v.length, m = Math.min(...v); let w = -1; for (let i = 0; i < n; i++) { const p = (last + i) % n; if (v[p] !== m) continue; if (w < 0) w = p; else if ((w ^ p) & 1) return -1; } return w; };
function end(s, w, c) {
  s.winner = w; s.gain = w < 0 ? 0 : s.hands.reduce((n, h, p) => p === w ? n : n + sum(h), 0); if (w >= 0) s.total[w % 2] += s.gain; s.starter = w; s.ready = [];
  s.phase = s.total.some(t => t >= s.goal) ? 'over' : 'result'; s.until = s.phase === 'over' ? 0 : c.now + 20000;
}
function lock(s, p, c) { s.blocked = true; end(s, least(s.hands.map(sum), p), c); }

const rules = {
  id: 'domino', min: 2, max: 4, sizes: [2, 4],
  create(c) { const s = { n: c.n, goal: c.n === 2 ? 101 : 250, total: [0, 0], round: 0, starter: -1 }; deal(s, c); return s; },
  waits(s) { return s.phase === 'play' ? [s.turn] : s.phase === 'result' ? s.hands.map((_, i) => i).filter(i => !s.ready.includes(i)) : []; },
  due(s) { return s.phase === 'result' ? s.until : 0; },
  step(s, c) { if (s.phase === 'result') deal(s, c); },
  over(s) { return s.phase === 'over' ? { team: s.total[0] >= s.goal ? 0 : 1 } : null; },
  act(s, p, a, c) {
    if (s.phase === 'result') { if (!a.next || s.ready.includes(p)) return false; s.ready.push(p); if (s.ready.length === s.n) deal(s, c); return true; }
    if (s.phase !== 'play' || p !== s.turn) return false; const h = s.hands[p], can = canMove(h, s.L, s.R, s.must);
    if (a.draw) { if (can || !s.bone.length) return false; learn(s, p); h.push(s.bone.shift()); s.know[p].push([1, 0]); s.last = { p, draw: 1 }; return true; }
    if (a.pass) { if (can || s.bone.length) return false; learn(s, p); s.last = { p, pass: 1 }; s.passed++; if (s.passed >= s.n) lock(s, p, c); else s.turn = (p + 1) % s.n; return true; }
    const { t, side } = a; if (!int(t, 0, 27) || !int(side, 0, 1) || !h.includes(t) || !fits(t, side, s.L, s.R, s.must)) return false;
    if (s.L < 0) { s.line.push([t, A[t], B[t]]); s.L = A[t]; s.R = B[t]; }
    else if (side === 0) { const o = A[t] === s.L ? B[t] : A[t]; s.line.unshift([t, o, s.L]); s.L = o; s.first++; } else { const o = A[t] === s.R ? B[t] : A[t]; s.line.push([t, s.R, o]); s.R = o; }
    h.splice(h.indexOf(t), 1); s.must = -1; s.passed = 0; s.last = { p, t, side }; forget(s, p, t);
    if (!h.length) end(s, p, c); else if (!((HAS[s.L] | HAS[s.R]) & ~mask(s.line.map(x => x[0])))) lock(s, p, c); else s.turn = (p + 1) % s.n; return true;
  },
  view(s, p, now) { const end = s.phase !== 'play'; return { n: s.n, goal: s.goal, total: s.total, round: s.round, phase: s.phase, line: s.line, first: s.first, L: s.L, R: s.R, must: s.must, turn: s.turn, me: p, hand: s.hands[p] ?? [], counts: s.hands.map(h => h.length), bone: s.bone.length, know: s.know, last: s.last, note: s.note, winner: s.winner, gain: s.gain, blocked: s.blocked, ready: s.ready, open: end ? s.hands : null, left: s.until ? Math.max(0, s.until - now) : 0 }; },
  pace(v, rnd) { return v.phase === 'result' ? 600 : v.last?.p === v.me ? 500 : 800 + rnd() * 900; },
  any(s, p) { if (s.phase === 'result') return { next: 1 }; const h = s.hands[p]; for (const t of h) for (const side of [1, 0]) if (fits(t, side, s.L, s.R, s.must)) return { t, side }; return s.bone.length ? { draw: 1 } : { pass: 1 }; },
  // deals the hidden tiles again and again in ways that fit what everybody saw, plays each one to the end, and takes what does best
  bot(v, me, rnd, level = 1) {
    if (v.phase === 'result') return { next: 1 }; const moves = []; for (const t of v.hand) { if (fits(t, 1, v.L, v.R, v.must)) moves.push({ t, side: 1 }); if (v.L !== v.R && fits(t, 0, v.L, v.R, v.must)) moves.push({ t, side: 0 }); }
    if (!moves.length) return v.bone ? { draw: 1 } : { pass: 1 }; if (moves.length === 1) return moves[0]; if (level === 0 && rnd() < 0.5) return moves[Math.floor(rnd() * moves.length)];
    const score = moves.map(() => 0), most = [6, 40, 500][level], stop = Date.now() + [20, 30, 260][level]; const mine = mask(v.hand);
    for (let d = 0; d < most && (d < 4 || Date.now() < stop); d++) { const g = guess(v, me, mine, rnd); moves.forEach((m, i) => score[i] += run(g.h.slice(), g.bone.slice(), me, m, v, rnd)); }
    return moves[score.indexOf(Math.max(...score))];
  }
};
function guess(v, me, mine, rnd) {
  const pool = (1 << 28) - 1 & ~mine & ~mask(v.line.map(x => x[0])); let groups = [];
  v.know.forEach((k, p) => { if (p !== me) k.forEach(([n, no]) => groups.push([p, n, no])); }); groups.sort((a, b) => bits(b[2]) - bits(a[2]));
  for (let go = 0; ; go++) {
    let left = pool, ok = true; const h = Array(v.n).fill(0); h[me] = mine;
    for (const [p, n, no] of groups) { let bad = 0; for (let i = 0; i < 7; i++) if (no >> i & 1) bad |= HAS[i]; for (let c = 0; c < n && ok; c++) { const t = one(go < 30 ? left & ~bad : left, rnd); if (t < 0) ok = false; else { left &= ~(1 << t); h[p] |= 1 << t; } } }
    for (let p = 0; ok && p < v.n; p++) while (bits(h[p]) < v.counts[p]) { const t = one(left, rnd); if (t < 0) break; left &= ~(1 << t); h[p] |= 1 << t; }
    if (ok || go > 32) { const bone = []; for (let t = 0; t < 28; t++) if (left >> t & 1) bone.push(t); return { h, bone: shuffle(bone, rnd) }; }
  }
}
function one(m, rnd) { let k = bits(m); if (!k) return -1; k = Math.floor(rnd() * k); while (k--) m &= m - 1; return 31 - Math.clz32(m & -m); }
function run(h, bone, me, first, v, rnd) {
  let p = me, { t, side } = first, L = v.L, R = v.R, win, n = v.n;
  for (; ;) {
    if (L < 0) { L = A[t]; R = B[t]; } else if (side === 0) L = A[t] === L ? B[t] : A[t]; else R = A[t] === R ? B[t] : A[t]; h[p] &= ~(1 << t); if (!h[p]) { win = p; break; }
    let can = 0, pass = 0; do { p = (p + 1) % n; can = h[p] & (HAS[L] | HAS[R]); while (!can && bone.length) { h[p] |= 1 << bone.pop(); can = h[p] & (HAS[L] | HAS[R]); } } while (!can && ++pass < n);
    if (!can) { win = least(h.map(sumOf), p); break; }
    let top = -1; for (let i = 0; i < 28; i++) if (can >> i & 1) { const w = DOTS[i] * 2 + rnd() * 14 + (A[i] === B[i] ? 8 : 0) + 2 * bits(h[p] & (HAS[A[i]] | HAS[B[i]])); if (w > top) { top = w; t = i; } }
    const x = A[t] === L || B[t] === L, y = A[t] === R || B[t] === R; side = x && y ? (rnd() < 0.5 ? 0 : 1) : x ? 0 : 1;
  }
  if (win < 0) return 0; const gain = h.reduce((a, m, i) => i === win ? a : a + sumOf(m), 0), us = (win - me) % 2 === 0, need = v.goal - v.total[win % 2], s = 12 + Math.min(gain, need) + (gain >= need ? 40 : 0); return us ? s : -s;
}
export default rules;
