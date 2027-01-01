// "Bus Complete": a letter, six boxes, whoever fills them all first shouts and the others have ten seconds left. Three rounds.
// A word that is not in the list is left to your conscience: its owner, or more than half of the other people, can take it out.
import { int } from './table.js?v=2.1.22';
import WORDS from './words.js?v=2.1.22';
export const CATS = 6, ROUNDS = 3, SECONDS = 90, GRACE = 10;
export const norm = s => String(s ?? '').trim().replace(/[\u064B-\u0652\u0640\u0621]/g, '').replace(/[\u0623\u0625\u0622]/g, '\u0627').replace(/\u0629/g, '\u0647').replace(/[\u0649\u0626]/g, '\u064A').replace(/\u0624/g, '\u0648').replace(/ +/g, ' ');
const bare = n => n.length > 3 && n.startsWith('\u0627\u0644') ? n.slice(2) : n, same = (a, b) => a !== '' && b !== '' && bare(norm(a)) === bare(norm(b));
export function check(letter, cat, s) {                                         // 0 = does not count, 1 = known, 2 = never heard of it
  const n = norm(s), a = norm(letter); if (n.replace(/ /g, '').length < 2 || n[0] !== a[0] && bare(n)[0] !== a[0] || /[^ \u0620-\u064A]/.test(n) || [...n].every(c => c === n[0])) return 0;
  return (WORDS[letter]?.[cat] ?? []).some(x => same(x, s)) ? 1 : 2;
}
function next(s, c) { s.round++; const l = Object.keys(WORDS).filter(x => !s.used.includes(x)); s.letter = l[Math.floor(c.rnd() * l.length)]; s.used.push(s.letter); s.phase = 'spin'; s.until = c.now + 1800; s.stopper = -1; s.words = s.total.map(() => Array(CATS).fill('')); s.ready = []; s.off = {}; s.state = null; s.points = null; }
function score(s) {
  s.state = s.words.map(w => w.map((x, i) => check(s.letter, i, x))); const on = (p, i) => s.state[p][i] > 0 && !isOff(s, p, i);
  s.points = s.words.map((w, p) => w.map((x, i) => { if (!on(p, i)) return 0; const others = s.words.map((_, q) => q).filter(q => q !== p && on(q, i)); return !others.length ? 15 : others.some(q => same(s.words[q][i], x)) ? 5 : 10; }));
}
const isOff = (s, p, i) => { const l = s.off[p + '.' + i] ?? []; return l.includes(p) || l.length > (s.n - 1) / 2; };
const stop = (s, c) => { s.phase = 'judge'; s.until = c.now + 45000; score(s); };
const filled = w => w.every(x => x.trim().length > 1), sum = a => a.reduce((x, y) => x + y, 0);
export default {
  id: 'bus', min: 2, max: 4, sizes: [2, 3, 4],
  create(c) { const s = { n: c.n, round: 0, used: [], total: Array(c.n).fill(0) }; next(s, c); return s; },
  waits: s => s.phase === 'write' ? s.words.map((_, i) => i).filter(i => s.stopper !== i && s.words[i].some(x => x === '')) : s.phase === 'judge' ? s.words.map((_, i) => i).filter(i => !s.ready.includes(i)) : [],
  due: s => s.until,
  step(s, c) { if (s.phase === 'spin') { s.phase = 'write'; s.until = c.now + SECONDS * 1000; s.began = c.now; } else if (s.phase === 'write') stop(s, c); else this.close(s, c); },
  close(s, c) { s.points.forEach((l, p) => s.total[p] += sum(l)); if (s.round >= ROUNDS) { s.phase = 'over'; s.until = 0; } else next(s, c); },
  over(s) { if (s.phase !== 'over') return null; const m = Math.max(...s.total); return { winners: s.total.flatMap((t, i) => t === m ? [i] : []) }; },
  act(s, p, a, c) {
    if (s.phase === 'write') {
      if (Array.isArray(a.fill)) { if (a.fill.length !== CATS || a.fill.some(x => typeof x !== 'string')) return false; s.words[p] = a.fill.map(x => x.replace(/[\u0000-\u001f<>]/g, '').slice(0, 18)); } else if (!a.shout) return false;
      if (a.shout && s.stopper < 0 && filled(s.words[p])) { s.stopper = p; s.until = Math.min(s.until, c.now + GRACE * 1000); } return true;
    }
    if (s.phase !== 'judge') return false; if (a.next) { if (s.ready.includes(p)) return false; s.ready.push(p); if (s.ready.length === s.n) this.close(s, c); return true; }
    if (!Array.isArray(a.off) || !int(a.off[0], 0, s.n - 1) || !int(a.off[1], 0, CATS - 1) || s.state[a.off[0]][a.off[1]] !== 2) return false; const k = a.off.join('.'), l = s.off[k] ??= []; if (l.includes(p)) l.splice(l.indexOf(p), 1); else l.push(p); score(s); return true;
  },
  view(s, p, now) { const open = s.phase === 'judge' || s.phase === 'over'; return { n: s.n, round: s.round, letter: s.phase === 'spin' ? '' : s.letter, phase: s.phase, stopper: s.stopper, total: s.total, ready: s.ready, me: p, mine: s.words[p] ?? [], done: s.words.map(w => w.filter(x => x.trim().length > 1).length), words: open ? s.words : null, state: open ? s.state : null, points: open ? s.points : null, off: open ? s.words.map((w, q) => w.map((_, i) => isOff(s, q, i))) : null, votes: open ? s.off : null, left: s.until ? Math.max(0, s.until - now) : 0 }; },
  pace(v, rnd, level = 1) { return v.phase === 'judge' ? 1200 : [11500, 8200, 5600][level] * (.7 + rnd() * .6); },
  any: s => s.phase === 'judge' ? { next: 1 } : { fill: Array(CATS).fill('') },
  bot(v, me, rnd, level = 1) {                                                  // one word after the other, and some it does not know
    if (v.phase === 'judge') return { next: 1 }; const w = v.mine.slice(), i = w.findIndex(x => x === ''); if (i < 0) return filled(w) && v.stopper < 0 ? { shout: 1, fill: w } : { fill: w };
    const l = WORDS[v.letter]?.[i] ?? []; w[i] = l.length && rnd() * 100 < [55, 78, 96][level] ? l[Math.floor(rnd() * l.length)].trim() : '-'; return { fill: w, shout: w.every(x => x !== '') && filled(w) ? 1 : 0 };
  }
};
