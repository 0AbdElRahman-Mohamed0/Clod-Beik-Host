// How each table looks. draw(x) gives the html of the middle and the bottom: x = { v: what I may see, me, seats, over, hot, ui: what only this page remembers }.
import { act, esc, stone, sits, word, list, sex } from './base.js?v=2.0.19';
import { A, B, fits, canMove } from '../rules/domino.js?v=2.0.19'; import { may } from '../rules/estimation.js?v=2.0.19'; import { LINES } from '../rules/xo.js?v=2.0.19'; import { near, catches } from '../rules/seega.js?v=2.0.19'; import { lines, cell } from '../rules/bingo.js?v=2.0.19';
const name = (x, p) => p === x.me && !x.hot ? 'إنت' : esc(x.seats[p]?.name), girl = (x, p) => !!x.seats[p]?.girl, he = (x, p, m, f) => girl(x, p) ? f : m; const btn = (s, a, c = '') => `<button class="b ${c}" ${a}>${s}</button>`, ui = s => `data-c="${s}"`;
const pieces = n => n === 1 ? 'قطعة واحدة' : n === 2 ? 'قطعتين' : n + ' قطع';
const next = x => x.v.ready?.includes(x.me) ? `<p class="soft">مستنيين الباقي...</p>` : btn(x.v.phase === 'over' ? 'تمام' : 'الجولة اللي بعدها', act({ next: 1 }), 'main');

// ---------- dominoes ----------
function arm(l, half, left) {                                                    // one side of the line, from the first tile outwards; a turn when the edge is near
  const out = []; let x = left.len, y = 0, d = 1, turn = false; for (const [t, near, far] of l) {
    const dbl = near === far; if (turn) { const cx = x - d * .5; if (dbl) { out.push([t, near, far, cx, y, 0]); x = cx - d * 1; } else { out.push([t, near, far, x - d, y, d > 0 ? 180 : 0]); x -= d * 2; } d = -d; turn = false; continue; }
    if (dbl) { out.push([t, near, far, x + d * .5, y, 90]); x += d; } else if (d > 0 ? x + 2 > half - 1 : x - 2 < -half + 1) { out.push([t, near, far, x + d * .5, y + .5, 90]); x += d; y += 2.02; turn = true; } else { out.push([t, near, far, x + d, y, d > 0 ? 0 : 180]); x += d * 2; }
  } return out;
}
export function snake(line, first, half, ghosts = []) {
  if (!line.length) return []; const [t, a, b] = line[first], dbl = a === b, len = dbl ? .5 : 1, right = line.slice(first + 1).map(q => [q[0], q[1], q[2]]), left = line.slice(0, first).reverse().map(q => [q[0], q[2], q[1]]); for (const g of ghosts) (g.side ? right : left).push([-1 - g.side, g.a, g.b]);
  return [[t, a, b, 0, 0, dbl ? 90 : 0], ...arm(right, half, { len }), ...arm(left, half, { len }).map(([t, n, f, x, y, r]) => [t, n, f, -x, -y, r + 180])];
}
const lie = (a, b, r) => r === 90 ? [a, b, true] : r === 270 ? [b, a, true] : r === 180 ? [b, a, false] : [a, b, false], tilt = r => (r % 360 + 360) % 360, flat = t => `<svg viewBox="-.06 -.04 2.14 1.16">${stone(A[t], B[t], false)}</svg>`; const bar = (n, of) => `<i class="bar"><i style="width:${Math.min(100, 100 * n / of)}%"></i></i>`;
const size = p => { let x0 = 0, x1 = 0, y0 = 0, y1 = 0; for (const [, , , x, y, r] of p) { const w = r % 180 ? .5 : 1, h = r % 180 ? 1 : .5; x0 = Math.min(x0, x - w); x1 = Math.max(x1, x + w); y0 = Math.min(y0, y - h); y1 = Math.max(y1, y + h); } return [x0 - .2, y0 - .2, x1 - x0 + .4, y1 - y0 + .4]; };
const domino = {
  felt: '#1c120c', wide: true, own: true,
  draw(x) {
    const { v, ui: u } = x, mine = v.phase === 'play' && v.turn === x.me, ends = t => [0, 1].filter(s => fits(t, s, v.L, v.R, v.must)); if (!v.hand.includes(u.pick) || !mine) u.pick = -1; const two = u.pick >= 0 ? ends(u.pick) : [];
    const gh = two.map(side => { const end = side ? v.R : v.L, o = A[u.pick] === end ? B[u.pick] : A[u.pick]; return { side, a: end, b: o }; }); let best = null, ratio = x.space[0] / Math.max(60, x.space[1]); for (let h = 3.5; h < 16; h += .5) { const p = snake(v.line, v.first, h, gh), b = size(p), k = Math.min(x.space[0] / b[2], x.space[1] / b[3], 52); if (!best || k > best.k + .01) best = { p, b, k }; }
    const { p, b, k } = best, w = Math.max(b[2], x.space[0] / k), h = Math.max(b[3], x.space[1] / k), vx = b[0] - (w - b[2]) / 2, vy = b[1] - (h - b[3]) / 2;
    const can = mine && canMove(v.hand, v.L, v.R, v.must), last = v.last && 't' in v.last ? v.last.t : -1;
    const spot = (X, Y, r) => { const up = tilt(r) % 180 === 90; return [up, `style="transform:translate(${(X - (up ? .49 : .98)).toFixed(3)}px,${(Y - (up ? .98 : .49)).toFixed(3)}px) scale(.98)"`]; };
    const mid = `<svg class="line" dir="ltr" viewBox="${vx.toFixed(2)} ${vy.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}" role="img" aria-label="الدومينو على الترابيزة: ${v.L < 0 ? 'فاضية' : `الطرفين ${v.L} و ${v.R}`}">${p.map(([t, a, c, X, Y, r]) => { const [up, at] = spot(X, Y, r); return t < 0 ? `<g data-k="g${t}" class="ghost" data-side="${-1 - t}" ${act({ t: u.pick, side: -1 - t })} ${at}><rect x=".03" y=".03" width="${up ? .94 : 1.94}" height="${up ? 1.94 : .94}" rx=".16"/></g>` : (q => `<g data-k="t${t}" class="tile${t === last ? ' last' : ''}" data-flip="${q[0] === A[t] ? 0 : 1}" ${at}>${stone(...q)}</g>`)(lie(a, c, tilt(r))); }).join('')}</svg>${v.line.length ? '' : `<p class="wait">${v.must >= 0 ? `${A[v.must]}:${B[v.must]} بيفتح` : `${name(x, v.turn)} ${v.turn === x.me ? sex('{هتفتح~هتفتحي}') : he(x, v.turn, 'هيفتح', 'هتفتح')}`}</p>`}`;
    if (u.round !== v.round) { u.round = v.round; u.order = []; } u.order = [...u.order.filter(t => v.hand.includes(t)), ...v.hand.filter(t => !u.order.includes(t))]; const row = u.order, many = row.length;
    const hand = `<div class="tiles${many > 14 ? ' lots' : many > 7 ? ' more' : ''}" dir="ltr">${row.map((t, i) => { const e = mine ? ends(t) : [], A_ = e.length === 1 || e.length === 2 && (v.L === v.R) ? act({ t, side: e.includes(1) ? 1 : 0 }) : e.length ? ui('pick:' + t) : 'aria-disabled="true"', dull = mine && !e.length; return `<button data-k="h${v.round}.${t}" data-t="${t}" class="ht${e.length ? ' ok' : ''}${t === u.pick ? ' on' : ''}" style="--i:${v.line.length || many > 7 ? 0 : i}" ${A_} aria-label="${A[t]} و ${B[t]}"><svg viewBox="-.05 -.04 1.12 2.14">${stone(A[t], B[t], true, dull)}</svg></button>`; }).join('')}</div>`;
    const side = mine && !can ? v.bone ? btn(`${sex('{اسحب~اسحبي}')} (${v.bone} في الكوم)`, act({ draw: 1 }), 'main') : btn('خبّط، مفيش', act({ pass: 1 }), 'main') : two.length ? `<p class="soft">${sex('{دوس~دوسي}')} على الناحية اللي ${sex('{عايزها~عايزاها}')}</p>` : '';
    const pile = v.bone ? `<button class="pile${mine && !can ? ' glow' : ''}" ${mine && !can ? act({ draw: 1 }) : 'aria-disabled="true"'} aria-label="الكوم فيه ${v.bone}"><span dir="ltr">${Array.from({ length: Math.min(5, v.bone) }, () => `<svg viewBox="-.06 -.04 2.14 1.16">${stone(-1, -1, false)}</svg>`).join('')}</span><b>الكوم ${v.bone}</b></button>` : '';
    return { mid: mid + pile, low: hand, side };
  },
  top(x, pop) {                                                                 // the coffee shop: who sits there, what they hold, and the count
    const { v, over } = x, four = v.n === 4, done = v.phase !== 'play', won = p => over ? over.team === p % 2 : v.winner >= 0 && (four ? (v.winner - p) % 2 === 0 : v.winner === p), l = v.last;
    const person = p => { const s = x.seats[p], now = !done && v.turn === p, mood = done ? v.winner < 0 && !over ? 0 : won(p) ? 5 : 4 : l?.pass && l.p === p ? 4 : now ? 2 : v.counts[p] <= 2 ? 3 : 0, says = done ? '' : l?.pass && l.p === p ? he(x, p, 'خبّطت، مفيش', 'خبّطت، مفيش') : now ? l?.draw && l.p === p ? 'بسحب...' : 'بفكّر...' : '';
      return `<div data-k="p${p}" class="one${now ? ' now' : ''}${s.away ? ' away' : ''}${four ? ' t' + p % 2 : ''}">${sits(s, mood)}${says ? `<span class="bub">${says}</span>` : ''}${pop(p)}<span class="stand" dir="ltr" data-p="${p}">${Array.from({ length: done ? 0 : v.counts[p] }, (_, i) => `<i data-k="b${v.round}.${i}"></i>`).join('')}</span>${four || s.away ? `<b class="tag">${s.away ? 'النت قطع' : name(x, p)}</b>` : ''}</div>`; };
    const plate = (t, who, mine) => `<div class="plate ${mine ? 'us' : 'them'}${!done && (four ? v.turn % 2 === t : v.turn === t) ? ' now' : ''}"><span>${who}</span><strong>${v.total[t]}</strong>${bar(v.total[t], v.goal)}</div>`, us = four ? x.me % 2 : x.me;
    return `<div class="cafe ${four ? 'four' : 'two'}">${plate(us, four ? 'فريقك' : name(x, x.me), true)}<div class="folk" dir="ltr">${(four ? [3, 2, 1] : [1]).map(r => person((x.me + r) % v.n)).join('')}</div>${plate(1 - us, four ? 'التانيين' : name(x, 1 - x.me), false)}${pop(x.me)}</div>`;
  },
  status(x) { const { v } = x, l = v.last; if (v.phase !== 'play') return 'الدور خلص'; if (v.round && !v.line.length && v.note) return `التوزيع اتعاد: ${name(x, v.note.void)} ${v.note.void === x.me ? 'كان معاك' : he(x, v.note.void, 'كان معاه', 'كان معاها')} ${v.note.k} ${v.note.n === 7 ? 'دُبل' : 'قطع من رقم ' + v.note.n}`; const t = v.turn === x.me ? sex('دورك، {العب~العبي}') : `دور ${name(x, v.turn)}`; return l?.pass ? `${name(x, l.p)} ${l.p === x.me ? sex('{خبّطت~خبّطتي}') : he(x, l.p, 'خبّط', 'خبّطت')}. ${t}` : l?.draw && l.p !== x.me ? `${name(x, l.p)} ${he(x, l.p, 'بيسحب', 'بتسحب')}...` : t; },
  chip(x, p) { const { v } = x; return { n: v.total[p % 2], sub: pieces(v.counts[p]), team: v.n === 4 ? p % 2 : -1, of: v.goal }; },
  result(x) {
    const { v } = x; if (v.phase === 'play') return null; const us = v.n === 4 ? (v.winner - x.me) % 2 === 0 : v.winner === x.me, who = v.winner < 0 ? '' : v.n === 4 ? us ? 'فريقك' : 'الفريق التاني' : name(x, v.winner);
    const t = v.winner < 0 ? 'قفلة وتعادل! محدش خد حاجة' : us && v.n === 2 ? sex(`{كسبت~كسبتي} الدور: +${v.gain}`) : `${who} ${v.n === 2 ? he(x, v.winner, 'كسب', 'كسبت') : 'كسب'} الدور: +${v.gain}`;
    return { title: t, body: `${v.blocked && v.winner >= 0 ? '<p>الدور اتقفل، والأقل في العد هو اللي خده.</p>' : ''}<div class="left">${v.open.map((h, p) => `<div><b>${name(x, p)}</b><span class="minis" dir="ltr">${h.map(flat).join('') || '<i>خلّص</i>'}</span></div>`).join('')}</div><p class="big">${v.n === 2 ? `${name(x, x.me)} ${v.total[x.me]} - ${v.total[1 - x.me]} ${name(x, 1 - x.me)}` : `فريقك ${v.total[x.me % 2]} - ${v.total[1 - x.me % 2]} التانيين`}</p><p class="soft">اللعبة لحد ${v.goal}</p>` };
  },
  won: (x, o) => o.team === x.me % 2
};

// ---------- estimation ----------
const SUIT = ['♣', '♦', '♥', '♠', '★'], RANK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], red = s => s === 1 || s === 2 ? ' red' : ''; const cardIn = c => `<b>${RANK[c % 13]}</b><i>${SUIT[c / 13 | 0]}&#xFE0E;</i><u>${SUIT[c / 13 | 0]}&#xFE0E;</u>`, SUITS = list('est.suits');
const estimation = {
  felt: '#36225e',
  draw(x) {
    const { v, ui: u } = x, mine = v.turn === x.me && v.taker < 0; let mid = '', side = '';
    const place = p => (p - x.me + 4) % 4; const cards = `<div class="trick" dir="ltr">${v.table.map((c, p) => c < 0 ? '' : `<div data-k="c${c}" class="card at${place(p)}${red(c / 13 | 0)}${v.taker === p ? ' took' : ''}">${cardIn(c)}</div>`).join('')}</div>`;
    if (v.phase === 'bid' && mine) {
      u.n ??= Math.max(4, v.callN || 4); u.suit ??= 4; const ok = v.caller < 0 || u.n > v.callN || u.n === v.callN && u.suit > v.trump; mid = `<div class="panel"><h3>${word('est.bid')}</h3><div class="nums" dir="ltr">${Array.from({ length: 10 }, (_, i) => `<button ${ui('n:' + (i + 4))} class="${u.n === i + 4 ? 'on' : ''}"${v.caller >= 0 && i + 4 < v.callN ? ' disabled' : ''}>${i + 4}</button>`).join('')}</div><div class="suits">${[0, 1, 2, 3, 4].map(s => `<button ${ui('suit:' + s)} class="${u.suit === s ? 'on' : ''}"><i class="${red(s)}">${SUIT[s]}&#xFE0E;</i>${SUITS[s]}</button>`).join('')}</div><div class="row">${btn(ok ? `${u.n} ${SUITS[u.suit]}` : word('est.toolow'), ok ? act({ n: u.n, suit: u.suit }) : 'disabled', 'main')}${btn(word('est.pass'), act({ pass: 1 }))}${!v.bids[x.me] && v.dash.filter(Boolean).length < 2 ? btn(word('est.dash'), act({ dash: 1 })) : ''}</div><p class="soft">${word('est.bidhelp')}</p></div>`;
    } else if (v.phase === 'say' && mine) { mid = `<div class="panel"><h3>${word('est.howmany')}</h3><div class="nums" dir="ltr">${Array.from({ length: v.callN + 1 }, (_, i) => `<button ${act({ say: i })}${i === v.banned ? ' disabled' : ''}>${i}</button>`).join('')}</div><p class="soft">${word('est.sofar', v.est.reduce((n, e) => n + Math.max(0, e), 0))}${v.banned >= 0 ? '. ' + word('est.banned', v.banned) : ''}</p></div>`; } else mid = cards;
    const play = v.phase === 'play' && mine; return { mid, side, low: `<div class="cards" dir="ltr">${v.hand.map(c => { const ok = play && may(v.hand, v.table, v.lead, x.me, c); return `<button data-k="h${c}" class="card${red(c / 13 | 0)}${play && !ok ? ' dim' : ''}${ok ? ' ok' : ''}" ${ok ? act({ card: c }) : 'aria-disabled="true"'} aria-label="${RANK[c % 13]} ${SUITS[c / 13 | 0]}">${cardIn(c)}</button>`; }).join('')}</div>` };
  },
  status(x) { const { v } = x, t = v.trump >= 0 && v.phase !== 'bid' ? `الحاكم ${SUITS[v.trump]} ${SUIT[v.trump]}\uFE0E` : '', r = word('est.round', v.round, v.rounds) + (v.mult > 1 ? `، ${word('est.double', v.mult)}` : ''); const sum = v.est.reduce((n, e) => n + Math.max(0, e), 0) - 13, turn = v.taker >= 0 ? v.taker === x.me ? word('est.itook') : word(girl(x, v.taker) ? 'est.took.g' : 'est.took', name(x, v.taker)) : v.turn === x.me ? v.phase === 'bid' ? word('est.mybid') : v.phase === 'say' ? word('est.mysay') : 'دورك' : `دور ${name(x, v.turn)}`; return [v.again && v.phase === 'bid' ? word('est.again') : turn, t, v.phase === 'play' ? sum > 0 ? word('est.over', sum) : word('est.under', -sum) : r].filter(Boolean).join(' · '); },
  chip(x, p) { const { v } = x, e = v.est[p], b = v.bids[p]; return { n: v.score[p], sub: v.phase === 'bid' ? v.dash[p] ? word('est.dash') : v.out[p] ? word('est.pass') : b ? `${b[0]} ${SUIT[b[1]]}\uFE0E` : '...' : e < 0 ? '...' : `${v.won[p]} من ${e}${p === v.caller ? ' كولر' : p === v.risk ? ' ريسك' : v.dash[p] ? ' داش' : ''}`, good: v.phase === 'play' && e >= 0 && v.won[p] === e, bad: v.phase === 'play' && e >= 0 && v.won[p] > e }; },
  result(x) { const { v } = x; if (v.phase !== 'result' && v.phase !== 'over') return null; const [a, b, c, d] = list('est.heads'); return { title: v.gain.every(g => !g) ? word('est.none') : word('est.done', v.round), body: `<table class="sum"><tr><th></th><th>${a}</th><th>${b}</th><th>${c}</th><th>${d}</th></tr>${v.score.map((s, p) => `<tr class="${v.won[p] === v.est[p] ? 'good' : ''}"><th>${name(x, p)}</th><td>${v.est[p]}</td><td>${v.won[p]}</td><td dir="ltr">${v.gain[p] > 0 ? '+' : ''}${v.gain[p]}</td><td dir="ltr">${s}</td></tr>`).join('')}</table>` }; },
  on(x, c, a) { if (c === 'n') x.ui.n = +a; if (c === 'suit') x.ui.suit = +a; }, clean(u) { delete u.n; }, rounds: list('est.lengths')
};

// ---------- x and o ----------
const MARK = ['', '<svg viewBox="0 0 100 100" class="mx"><path d="M24 24 76 76"/><path d="M76 24 24 76"/></svg>', '<svg viewBox="0 0 100 100" class="mo"><circle cx="50" cy="50" r="29"/></svg>'];
const xo = {
  felt: '#1f3a78',
  draw(x) { const { v } = x, l = v.line >= 0 ? LINES[v.line] : [], free = v.phase === 'play' && v.turn === x.me; return { mid: `<div class="sq"><div class="xo" dir="ltr">${v.b.map((m, i) => `<button ${free && !m ? act({ at: i }) : 'aria-disabled="true"'} class="${l.includes(i) ? 'win' : ''}${free && !m ? ' free' : ''}" aria-label="خانة ${i + 1}${m ? m === 1 ? ' إكس' : ' أو' : ''}">${MARK[m]}</button>`).join('')}</div></div>` }; },
  status(x) { const { v } = x; if (v.phase === 'pause') return v.line < 0 ? list('xo.draw')[v.round % 2] : `الجولة ل${name(x, v.b[LINES[v.line][0]] - 1)}!`; return v.turn === x.me && !x.hot ? 'دورك' : `دور ${name(x, v.turn)}`; },
  chip: (x, p) => ({ n: x.v.wins[p], sub: p ? 'أو' : 'إكس', of: 3 })
};

// ---------- seega ----------
const seega = {
  felt: '#6b4423',
  draw(x) {
    const { v, ui: u } = x, who = x.me + 1, mine = v.phase !== 'over' && v.turn === x.me; if (!mine || v.b[u.from] !== who) u.from = -1; if (mine && v.chain >= 0) u.from = v.chain; const ok = i => u.from >= 0 && !v.b[i] && near(u.from, i) && (v.chain < 0 || catches(v.b, u.from, i));
    const mid = `<div class="sq"><div class="seega" dir="ltr">${v.b.map((s, i) => { const put = mine && v.phase === 'put' && !s && i !== 12, go = mine && v.phase === 'war' && ok(i), take = mine && v.phase === 'war' && s === who && v.chain < 0; return `<button ${put ? act({ at: i }) : go ? act({ from: u.from, to: i }) : take ? ui('from:' + i) : 'aria-disabled="true"'} class="${i === 12 ? 'mid ' : ''}${go ? 'go ' : ''}${put ? 'put ' : ''}${i === u.from ? 'sel ' : ''}${v.last?.from === i || v.last?.to === i ? 'last' : ''}" aria-label="خانة ${i + 1}">${s ? `<i class="st s${s}"></i>` : ''}</button>`; }).join('')}</div></div>`;
    return { mid, side: mine && v.chain >= 0 ? btn(word('seega.enough'), act({ enough: 1 }), 'main') : '' };
  },
  status(x) { const { v } = x, t = v.turn === x.me && !x.hot; if (v.phase === 'put') return t || x.hot ? `${x.hot ? name(x, v.turn) + ': ' : ''}${word('seega.put')}` : `${name(x, v.turn)} ${he(x, v.turn, 'بيرص', 'بترص')}...`; if (v.chain >= 0 && v.turn === x.me) return word('seega.again'); if (v.stuck >= 0) return v.stuck === x.me ? 'مفيش نقلة ليك، الدور راح' : word('seega.hestuck', name(x, v.stuck)); return t || x.hot ? `${x.hot ? name(x, v.turn) + ': ' : ''}${word('seega.move')}` : `دور ${name(x, v.turn)}`; },
  chip: (x, p) => ({ n: x.v.phase === 'put' ? x.v.hand[p] : x.v.left2[p], sub: x.v.phase === 'put' ? 'في الإيد' : 'على الأرض', dot: p + 1 }), on(x, c, a) { if (c === 'from') x.ui.from = +a; }
};

// ---------- bingo ----------
const bingo = {
  felt: '#6d2547',
  draw(x) {
    const { v, ui: u } = x, set = v.phase === 'set', mine = v.phase === 'play' && v.turn === x.me, full = new Set(lines(v.card, v.hit).flatMap(l => [0, 1, 2, 3, 4].map(i => cell(l, i)))), last = v.hit.at(-1), rdy = v.ready.includes(x.me); if (!set) u.a = -1;
    return { mid: `<div class="sq"><div class="bingo" dir="ltr">${v.card.map((n, i) => { const h = v.hit.includes(n); return `<button ${set && !rdy ? ui('swap:' + i) : mine && !h ? act({ call: n }) : 'aria-disabled="true"'} class="${h ? 'hit ' : ''}${full.has(i) ? 'full ' : ''}${n === last ? 'last ' : ''}${u.a === i ? 'sel ' : ''}${mine && !h ? 'free' : ''}">${n}</button>`; }).join('')}</div></div>`, side: set ? rdy ? '<p class="soft">مستنيين الباقي...</p>' : btn(word('bingo.mix'), act({ mix: 1 })) + btn(word('bingo.go'), act({ ready: 1 }), 'main') : `<p class="word" dir="ltr" aria-label="${v.full[x.me]} صفوف">${[...'BINGO'].map((c, i) => `<b class="${i < v.full[x.me] ? 'on' : ''}">${c}</b>`).join('')}</p>` };
  },
  status(x) { const { v } = x, last = v.hit.at(-1), by = last && v.by !== x.me ? `${name(x, v.by)}: ${last}. ` : ''; return v.phase === 'set' ? word('bingo.set') : by + (v.turn === x.me ? word('bingo.yours') : `${name(x, v.turn)} ${word(girl(x, v.turn) ? 'bingo.calls.g' : 'bingo.calls')}`); },
  chip: (x, p) => ({ n: x.v.full[p], sub: x.v.phase === 'set' ? x.v.ready.includes(p) ? 'جاهز' : 'بيرتّب' : 'من 5 صفوف', of: 5 }), on(x, c, a) { if (c !== 'swap') return; const i = +a, u = x.ui; if (u.a >= 0 && u.a !== i) { const s = [u.a, i]; u.a = -1; return { swap: s }; } u.a = u.a === i ? -1 : i; }
};

// ---------- bus complete ----------
const CATS = list('bus.cats');
const bus = {
  felt: '#0c4f6b', scroll: true,
  draw(x) {
    const { v } = x; if (v.phase === 'spin') return { mid: '<div class="letter spin" aria-hidden="true">؟</div>' };
    if (v.phase === 'write') { const shut = v.stopper === x.me; return { mid: `<div class="bus"><div class="letter">${v.letter}</div><form data-form="bus" autocomplete="off">${CATS.map((c, i) => `<label data-k="c${v.round}.${i}"><span>${c}</span><input name="w${i}" maxlength="18" enterkeyhint="${i < 5 ? 'next' : 'done'}" autocapitalize="off" autocorrect="off" spellcheck="false"${shut ? ' disabled' : ''}></label>`).join('')}<button class="b main shout" type="submit"${shut || v.stopper >= 0 ? ' disabled' : ''}>${word('bus.shout')}</button></form></div>` }; }
    return { mid: `<div class="judge"><p class="soft">حرف ${v.letter}. ${v.phase === 'judge' ? word('bus.judge') : ''}</p><div class="wide"><table class="sum"><tr><th></th>${v.words.map((_, p) => `<th>${name(x, p)}</th>`).join('')}</tr>${CATS.map((c, i) => `<tr><th>${c}</th>${v.words.map((w, p) => { const st = v.state[p][i], off = v.off[p][i], n = v.points[p][i], t = esc(w[i]) || '-'; return `<td class="${n ? 'good' : 'none'}">${st === 2 && v.phase === 'judge' ? `<button class="oath${off ? ' off' : ''}" ${act({ off: [p, i] })}>${t}</button>` : t}<small>${n || (st === 2 ? word('bus.no') : 0)}</small></td>`; }).join('')}</tr>`).join('')}</table></div></div>`, side: v.phase === 'judge' ? v.ready.includes(x.me) ? '<p class="soft">مستنيين الباقي...</p>' : btn(v.round >= 3 ? word('bus.end') : word('bus.next'), act({ next: 1 }), 'main') : '' };
  },
  status(x) { const { v } = x, r = word('bus.round', v.round, 3); return v.phase === 'spin' ? `${r}. ${word('bus.spin')}` : v.phase === 'write' ? v.stopper >= 0 && v.stopper !== x.me ? word('bus.hedone', name(x, v.stopper)) : `${r}. ${word('bus.write')}` : r; },
  chip: (x, p) => ({ n: x.v.total[p] + (x.v.phase === 'judge' ? x.v.points[p].reduce((a, b) => a + b, 0) : 0), sub: x.v.phase === 'write' ? `${x.v.done[p]} من 6` : 'نقطة' }), clock: x => x.v.phase === 'write' ? x.v.left : 0
};

// ---------- chess ----------
const NAMES = ['', 'عسكري', 'حصان', 'فيل', 'طابية', 'وزير', 'ملك'], man = p => `<i class="man" style="background-position:${((p & 7) - 1) * 20}% ${p > 8 ? 100 : 0}%"></i>`, WHY = { mate: 'كش ملك مات', stale: 'خنقة، مفيش نقلة', agreed: 'اتفقتوا على التعادل', fifty: 'خمسين نقلة من غير أكل', thrice: 'نفس الوضع اتكرر 3 مرات', thin: 'اللي فاضل ميكشش', resign: 'استسلام' };
const chess = {
  felt: '#2c3448',
  draw(x) {
    const { v, ui: u } = x, turned = !x.hot && v.mine === 1, mine = !v.end && v.turn === x.me; if (!mine) u.from = u.promo = -1; u.from ??= -1; const to = new Map(); for (const m of v.moves) if (mine && m[0] === u.from) to.set(m[1], m[2]); const can = new Set(mine ? v.moves.map(m => m[0]) : []), king = v.check ? v.b.indexOf(6 + v.side * 8) : -1;
    const cells = Array.from({ length: 64 }, (_, i) => { const f = i % 8, r = 7 - (i >> 3), s = turned ? (7 - r) * 8 + 7 - f : r * 8 + f, p = v.b[s]; return `<button ${to.has(s) ? to.get(s) ? ui('promo:' + s) : act({ from: u.from, to: s }) : can.has(s) ? ui('from:' + s) : 'aria-disabled="true"'} class="${(s + (s >> 3)) % 2 ? 'l' : 'd'}${v.last?.includes(s) ? ' last' : ''}${s === u.from ? ' sel' : ''}${to.has(s) ? p ? ' eat' : ' go' : ''}${s === king ? ' check' : ''}" aria-label="${'abcdefgh'[s & 7]}${(s >> 3) + 1}${p ? ` ${NAMES[p & 7]} ${p > 8 ? 'أسود' : 'أبيض'}` : ''}">${p ? man(p) : ''}</button>`; }).join('');
    const pr = u.promo >= 0 && mine ? `<div class="panel promo"><h3>يبقى إيه؟</h3><div class="row">${[5, 4, 3, 2].map(t => `<button ${act({ from: u.from, to: u.promo, promo: t })} aria-label="${NAMES[t]}">${man(t + v.side * 8)}</button>`).join('')}</div></div>` : '';
    const off = !v.end && !x.hot && x.online ? v.offer === 1 - x.me ? `<p class="soft">${name(x, v.offer)} عارض تعادل</p>${btn('موافق', act({ offer: 1 }), 'main')}${btn('لأ', act({ refuse: 1 }))}` : btn(v.offer === x.me ? 'عرضت تعادل' : 'اعرض تعادل', v.offer === x.me ? 'disabled' : act({ offer: 1 })) : ''; return { mid: `<div class="sq"><div class="chess" dir="ltr">${cells}</div>${pr}</div>`, side: `${off}${!v.end ? btn(u.sure ? sex('{متأكد~متأكدة}؟ استسلم') : 'استسلم', u.sure ? act({ resign: 1 }) : ui('sure:1'), u.sure ? 'bad' : '') : ''}` };
  },
  status(x) { const { v } = x; if (v.end) return WHY[v.end]; return `${v.check ? 'كش! ' : ''}${v.turn === x.me && !x.hot ? 'دورك' : `دور ${name(x, v.turn)}`}`; },
  chip(x, p) { const { v } = x, white = v.white === p, out = v.out.filter(q => (q > 8) === white).sort((a, b) => (b & 7) - (a & 7)); return { n: '', sub: white ? 'الأبيض' : 'الأسود', men: out.map(man).join('') }; }, on(x, c, a) { const u = x.ui; u.sure = c === 'sure'; if (c === 'from') { u.from = u.from === +a ? -1 : +a; u.promo = -1; } if (c === 'promo') u.promo = +a; }, clean(u) { u.sure = false; u.from = u.promo = -1; }, why: x => WHY[x.over?.why] ?? ''
};
export const BOARDS = { domino, estimation, xo, seega, bingo, bus, chess }; export { next, name };
