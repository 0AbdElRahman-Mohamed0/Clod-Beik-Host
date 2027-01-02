// Estimation for four, as in the program. A card = suit * 13 + rank; suits: clubs, diamonds, hearts, spades, 4 = no trump; rank 12 = the ace.
import { shuffle, int } from './table.js?v=2.1.23';
const PLACE = [0, 1, 3, 2], order = (a, b) => PLACE[(b / 13) | 0] - PLACE[(a / 13) | 0] || b % 13 - a % 13, suit = c => (c / 13) | 0;
const beats = (s, n, t) => s.caller < 0 ? n >= 4 : n > s.callN || n === s.callN && t > s.trump, four = x => [x, x, x, x];
export const may = (hand, table, lead, me, c) => hand.includes(c) && (lead === me || table[lead] < 0 || suit(c) === suit(table[lead]) || !hand.some(x => suit(x) === suit(table[lead])));
export const best = (table, lead, trump) => { let b = lead; for (let i = 1; i < 4; i++) { const p = (lead + i) % 4, c = table[p]; if (c < 0) continue; const o = table[b]; if (suit(c) === suit(o) ? c > o : suit(c) === trump) b = p; } return b; };
const sumEst = s => s.est.reduce((n, e) => n + Math.max(0, e), 0), banned = s => s.phase === 'say' && s.est.filter(e => e < 0).length === 1 ? 13 - sumEst(s) : -1;
function deal(s, c) {
  Object.assign(s, { est: four(-1), won: four(0), gain: four(0), table: four(-1), bids: four(null), dash: four(false), out: four(false), caller: -1, trump: -1, callN: 0, risk: -1, taker: -1, seen: [], until: 0, ready: [], last4: null });
  const d = shuffle([...Array(52).keys()], c.rnd); s.hands = [0, 1, 2, 3].map(p => d.slice(p * 13, p * 13 + 13).sort(order)); s.fast = s.rounds === 18 && s.round > 13; s.turn = (s.dealer + 1) % 4;
  if (s.fast) { s.trump = 18 - s.round; s.callN = 13; s.phase = 'say'; } else s.phase = 'bid';
}
function next(s, c) { s.round++; s.mult = s.nextMult; s.nextMult = 1; s.again = 0; s.dealer = (s.dealer + 1) % 4; deal(s, c); }
function sayer(s) { for (let i = 1; i <= 4; i++) { const p = (s.turn + i) % 4; if (s.est[p] < 0) { s.turn = p; return; } } }
function asked(s, c) {
  let n = -1; for (let i = 1; i <= 4 && n < 0; i++) if (!s.out[(s.turn + i) % 4]) n = (s.turn + i) % 4;
  if (n < 0) { if (s.caller < 0) { s.again++; s.mult = 2; deal(s, c); return; } n = s.caller; } if (n !== s.caller) { s.turn = n; return; }
  s.est[s.caller] = s.callN; s.phase = 'say'; s.turn = s.caller; sayer(s);
}
function count(s) {
  const over = sumEst(s) > 13, good = s.won.filter((w, i) => w === s.est[i]).length; if (!good) { s.nextMult = Math.min(4, s.mult * 2); return; }
  for (let i = 0; i < 4; i++) {
    const ok = s.won[i] === s.est[i], big = i === s.caller || s.est[i] === s.callN && !s.dash[i]; let g;
    if (s.dash[i]) g = (over ? 25 : 33) * (ok ? 1 : -1); else if (i === s.caller && s.callN >= 8) g = ok ? s.callN ** 2 : -((s.callN ** 2 / 2) | 0);
    else { g = ok ? 10 + s.won[i] : -10 - Math.abs(s.won[i] - s.est[i]); if (big) g += ok ? 10 : -10; if (i === s.risk) g += ok ? 10 : -10; }
    if (ok && good === 1) g += 10; if (!ok && good === 3) g -= 10; s.gain[i] = g * s.mult; s.score[i] += s.gain[i];
  }
}
const worth = (h, trump) => {
  let e = 0; const n = [0, 0, 0, 0]; h.forEach(c => n[suit(c)]++);
  for (let s = 0; s < 4; s++) {
    const [a, k, q, j] = [12, 11, 10, 9].map(r => h.includes(s * 13 + r)); if (s === trump) { if (a) e += 1; if (k) e += n[s] > 1 ? .9 : .5; if (q) e += n[s] > 2 ? .75 : .3; if (j) e += n[s] > 3 ? .55 : .15; e += Math.max(0, n[s] - 4) * .85 + (n[s] >= 4 ? .35 : 0); continue; }
    const less = trump < 4 ? .9 : 1; if (a) e += .93 * less; if (k) e += (n[s] > 1 ? a ? .85 : .6 : .25) * less; if (q) e += (n[s] > 2 ? a || k ? .55 : .3 : .05) * less;
    if (trump === 4) { if (n[s] > 4 && (a || k)) e += (n[s] - 4) * .6; if (j && n[s] > 3) e += .2; } else if (n[trump] > 1 && n[trump] < 7) { if (!n[s]) e += .75; else if (n[s] === 1 && !a) e += .35; }
  } return e;
};
const sure = (c, h, seen, trump) => { for (let x = c + 1; x < (suit(c) + 1) * 13; x++) if (!seen.includes(x) && !h.includes(x)) return false; if (trump === 4 || suit(c) === trump) return true; return seen.filter(x => suit(x) === suit(c)).length < 5; };
function card(v, me) {
  const h = v.hand, t = v.trump, need = v.est[me] - v.won[me], seen = v.seen, key = c => c % 13 + (suit(c) === t ? 20 : 0), can = h.filter(c => may(h, v.table, v.lead, me, c)).sort((a, b) => key(a) - key(b) || a - b); if (can.length === 1) return can[0];
  if (v.table[v.lead] < 0) { if (need > 0) { for (let i = can.length - 1; i >= 0; i--) if (sure(can[i], h, seen, t)) return can[i]; if (need >= h.length - 1) return can.at(-1); } return can[0]; }
  const n = v.table.filter(c => c >= 0).length, win = [], lose = []; for (const c of can) { const q = v.table.slice(); q[me] = c; (best(q, v.lead, t) === me ? win : lose).push(c); }
  if (need > 0) { if (!win.length) return lose[0]; if (n === 3) return win[0]; for (const c of win) if (sure(c, h, seen, t) || suit(c) === t && suit(v.table[v.lead]) !== t) return c; if (win.at(-1) % 13 >= 10 || need >= h.length) return win.at(-1); return lose[0] ?? win[0]; }
  if (lose.length) return lose.reduce((b, c) => suit(c) === t && suit(b) !== t || (suit(c) === t) === (suit(b) === t) && c % 13 > b % 13 ? c : b); return n === 3 ? win.at(-1) : win[0];
}
export default {
  id: 'estimation', min: 4, max: 4, sizes: [4],
  create(c) { const s = { rounds: [5, 10, 18].includes(c.opts.rounds) ? c.opts.rounds : 5, round: 0, nextMult: 1, score: four(0), dealer: Math.floor(c.rnd() * 4) }; next(s, c); return s; },
  waits(s) { return s.phase === 'result' ? [0, 1, 2, 3].filter(i => !s.ready.includes(i)) : s.phase === 'over' || s.taker >= 0 ? [] : [s.turn]; },
  due(s) { return s.until; },
  step(s, c) {
    s.until = 0; if (s.phase === 'result') return next(s, c); if (s.phase !== 'play' || s.taker < 0) return;
    s.last4 = s.table; s.table = four(-1); s.turn = s.lead = s.taker; s.taker = -1; if (s.hands[0].length) return; count(s); s.phase = s.round >= s.rounds ? 'over' : 'result'; if (s.phase === 'result') s.until = c.now + 30000;
  },
  over(s) { if (s.phase !== 'over') return null; const m = Math.max(...s.score); return { winners: [0, 1, 2, 3].filter(i => s.score[i] === m) }; },
  act(s, p, a, c) {
    if (s.phase === 'result') { if (!a.next || s.ready.includes(p)) return false; s.ready.push(p); if (s.ready.length === 4) next(s, c); return true; } if (p !== s.turn || s.taker >= 0) return false;
    if (s.phase === 'bid') {
      if (a.pass) { s.out[p] = true; asked(s, c); return true; } if (a.dash) { if (s.bids[p] || s.dash.filter(Boolean).length >= 2) return false; s.dash[p] = s.out[p] = true; s.est[p] = 0; asked(s, c); return true; }
      if (!int(a.n, 4, 13) || !int(a.suit, 0, 4) || !beats(s, a.n, a.suit)) return false; s.bids[p] = [a.n, a.suit]; s.caller = p; s.callN = a.n; s.trump = a.suit; asked(s, c); return true;
    }
    if (s.phase === 'say') {
      if (!int(a.say, 0, s.callN) || s.est[p] >= 0 || a.say === banned(s)) return false; const last = s.est.filter(e => e < 0).length === 1; s.est[p] = a.say; if (!last) { sayer(s); return true; }
      if (Math.abs(sumEst(s) - 13) >= 2) s.risk = p; if (s.fast) { s.caller = (s.dealer + 1) % 4; for (let i = 2; i <= 4; i++) { const q = (s.dealer + i) % 4; if (s.est[q] > s.est[s.caller]) s.caller = q; } s.callN = s.est[s.caller]; } s.phase = 'play'; s.turn = s.lead = s.caller; return true;
    }
    if (s.phase !== 'play' || !int(a.card, 0, 51) || !may(s.hands[p], s.table, s.lead, p, a.card)) return false; s.hands[p].splice(s.hands[p].indexOf(a.card), 1); s.table[p] = a.card; s.seen.push(a.card);
    if (s.table.some(x => x < 0)) s.turn = (p + 1) % 4; else { s.taker = best(s.table, s.lead, s.trump); s.won[s.taker]++; s.until = c.now + 1300; } return true;
  },
  view(s, p, now) { const o = {}; for (const k of ['rounds', 'round', 'mult', 'again', 'score', 'dealer', 'phase', 'turn', 'caller', 'trump', 'callN', 'fast', 'est', 'won', 'gain', 'table', 'bids', 'dash', 'out', 'risk', 'taker', 'lead', 'ready', 'seen', 'last4']) o[k] = s[k]; return { ...o, me: p, hand: s.hands[p] ?? [], counts: s.hands.map(h => h.length), banned: banned(s), left: s.phase === 'result' ? Math.max(0, s.until - now) : 0 }; },
  pace(v, rnd) { return v.phase === 'result' ? 700 : 650 + rnd() * 650; },
  any(s, p) { return s.phase === 'result' ? { next: 1 } : s.phase === 'bid' ? { pass: 1 } : s.phase === 'say' ? { say: banned(s) === 0 ? 1 : 0 } : { card: s.hands[p].find(c => may(s.hands[p], s.table, s.lead, p, c)) }; },
  bot(v, me, rnd, level = 1) {
    if (v.phase === 'result') return { next: 1 }; const h = v.hand;
    if (v.phase === 'bid') { let top = -1, t = 0, most = 0; for (let s = 0; s < 5; s++) { const e = worth(h, s); most = Math.max(most, e); if (s < 4 && h.filter(c => suit(c) === s).length < 4) continue; if (e > top) { top = e; t = s; } } const n = Math.floor(top + .3); if (n >= 4 && beats(v, n, t)) return { n, suit: t }; if (!v.bids[me] && v.dash.filter(Boolean).length < 2 && worth(h, 4) < .45 && most < 1.2) return { dash: 1 }; return { pass: 1 }; }
    if (v.phase === 'say') { const e = worth(h, v.trump) + (level === 0 ? (rnd() - .5) * 3 : 0), n = Math.max(0, Math.min(v.callN, Math.round(e))); if (n !== v.banned) return { say: n }; const up = n + 1 <= v.callN ? n + 1 : n - 1; return { say: e > n || n === 0 ? up : n - 1 }; }
    if (level === 0 && rnd() < .3) { const can = h.filter(c => may(h, v.table, v.lead, me, c)); return { card: can[Math.floor(rnd() * can.length)] }; } return { card: card(v, me) };
  }
};
