// Bingo from the back benches: a square with 1 to 25 each, everybody calls a number in turn, five full lines win. The diagonals count too.
import { shuffle, int } from './table.js?v=2.2.25';
export const cell = (l, i) => l < 5 ? l * 5 + i : l < 10 ? i * 5 + l - 5 : l === 10 ? i * 6 : 4 + i * 4;
const inLine = (card, hit, l) => { let n = 0; for (let i = 0; i < 5; i++) if (hit.includes(card[cell(l, i)])) n++; return n; };
export const lines = (card, hit) => { const r = []; for (let l = 0; l < 12; l++) if (inLine(card, hit, l) === 5) r.push(l); return r; };
const mix = rnd => shuffle([...Array(25).keys()].map(i => i + 1), rnd);
export default {
  id: 'bingo', min: 2, max: 4, sizes: [2, 3, 4],
  create(c) { return { n: c.n, cards: Array.from({ length: c.n }, () => mix(c.rnd)), hit: [], turn: Math.floor(c.rnd() * c.n), ready: [], phase: 'set', by: -1, winner: -1, until: c.now + 60000 }; },
  waits: s => s.phase === 'set' ? s.cards.map((_, i) => i).filter(i => !s.ready.includes(i)) : s.phase === 'play' ? [s.turn] : [], due: s => s.phase === 'set' ? s.until : 0, step(s) { s.phase = 'play'; },
  over: s => s.phase === 'over' ? { winners: [s.winner] } : null,
  act(s, p, a, c) {
    if (s.phase === 'set') { if (s.ready.includes(p)) return false; if (a.mix) { s.cards[p] = mix(c.rnd); return true; } if (a.ready) { s.ready.push(p); if (s.ready.length === s.n) s.phase = 'play'; return true; } const q = a.swap; if (!Array.isArray(q) || !int(q[0], 0, 24) || !int(q[1], 0, 24)) return false; const k = s.cards[p];[k[q[0]], k[q[1]]] = [k[q[1]], k[q[0]]]; return true; }
    if (s.phase !== 'play' || p !== s.turn || !int(a.call, 1, 25) || s.hit.includes(a.call)) return false; s.hit.push(a.call); s.by = p; for (let i = 0; i < s.n && s.winner < 0; i++) { const q = (p + i) % s.n; if (lines(s.cards[q], s.hit).length >= 5) s.winner = q; } if (s.winner >= 0) s.phase = 'over'; else s.turn = (p + 1) % s.n; return true;
  },
  view: (s, p, now) => ({ n: s.n, card: s.cards[p] ?? [], hit: s.hit, turn: s.turn, ready: s.ready, phase: s.phase, by: s.by, winner: s.winner, me: p, full: s.cards.map(k => Math.min(5, lines(k, s.hit).length)), all: s.phase === 'over' ? s.cards : null, left: s.phase === 'set' ? Math.max(0, s.until - now) : 0 }),
  pace: (v, rnd) => v.phase === 'set' ? 300 : 900 + rnd() * 700, any: (s, p) => s.phase === 'set' ? { ready: 1 } : { call: s.cards[p].find(x => !s.hit.includes(x)) },
  bot(v, me, rnd, level = 1) { if (v.phase === 'set') return { ready: 1 }; let best = -1, call = 0; v.card.forEach((n, i) => { if (v.hit.includes(n)) return; let s = rnd() * [30, 7, 1][level]; for (let l = 0; l < 12; l++) for (let q = 0; q < 5; q++) if (cell(l, q) === i) s += 1 + inLine(v.card, v.hit, l) ** 2; if (s > best) { best = s; call = n; } }); return { call }; }
};
