// X and O: three rounds win, at most nine are played.
import { int } from './table.js?v=2.2.25';
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const won = b => LINES.findIndex(([x, y, z]) => b[x] && b[x] === b[y] && b[y] === b[z]), full = b => b.every(Boolean);
const value = (b, who, deep) => { if (won(b) >= 0) return deep - 20; if (full(b)) return 0; let best = -99; for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = who; best = Math.max(best, -value(b, 3 - who, deep + 1)); b[i] = 0; } return best; };
const deal = s => { s.b = Array(9).fill(0); s.turn = s.starter; s.starter = 1 - s.starter; s.round++; s.line = -1; s.until = 0; s.last = -1; s.phase = 'play'; };
export default {
  id: 'xo', min: 2, max: 2, sizes: [2],
  create(c) { const s = { wins: [0, 0], round: 0, starter: Math.floor(c.rnd() * 2) }; deal(s); return s; },
  waits: s => s.phase === 'play' ? [s.turn] : [], due: s => s.until, step(s) { deal(s); },
  over(s) { if (s.phase !== 'over') return null; const [a, b] = s.wins; return { winners: a === b ? [0, 1] : [a > b ? 0 : 1] }; },
  act(s, p, a, c) {
    if (s.phase !== 'play' || p !== s.turn || !int(a.at, 0, 8) || s.b[a.at]) return false; s.b[a.at] = p + 1; s.last = a.at; s.line = won(s.b);
    if (s.line < 0 && !full(s.b)) { s.turn = 1 - p; return true; } if (s.line >= 0) s.wins[p]++; if (s.wins[p] >= 3 || s.round >= 9) s.phase = 'over'; else { s.phase = 'pause'; s.until = c.now + 1600; } return true;
  },
  view: (s, p) => ({ ...s, me: p }), pace: (v, rnd) => 450 + rnd() * 450, any: s => ({ at: s.b.indexOf(0) }),
  bot(v, me, rnd, level = 1) {
    const b = v.b.slice(), who = me + 1, free = b.flatMap((x, i) => x ? [] : [i]); if (free.length === 9 || rnd() * 100 < [55, 22, 0][level]) { for (const i of free) { b[i] = who; const w = won(b) >= 0; b[i] = 0; if (w) return { at: i }; } return { at: free[Math.floor(rnd() * free.length)] }; }
    let best = -99, good = []; for (const i of free) { b[i] = who; const v = -value(b, 3 - who, 1); b[i] = 0; if (v > best) { best = v; good = []; } if (v === best) good.push(i); } return { at: good[Math.floor(rnd() * good.length)] };
  }
};
