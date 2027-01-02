// What moves on a table: a tile that flies from the hand and knocks, the eye that follows the line, a tile under the finger, and paper in the air for the winner.
import { stone, knock, beep } from './base.js?v=2.2.26'; import { A, B, fits } from '../rules/domino.js?v=2.2.26';
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, mid = r => [r.left + r.width / 2, r.top + r.height / 2]; let view = 0, from = null, air = null;
const upright = (t, w) => { const d = document.createElement('div'); d.className = 'fly'; d.style.width = w + 'px'; d.innerHTML = `<svg viewBox="-.05 -.04 1.12 2.14">${stone(A[t], B[t], true)}</svg>`; document.body.append(d); return d; };

export function before(app, game) {                                             // where things are before the page changes
  if (game !== 'domino') return null; cancelAnimationFrame(view); const line = app.querySelector('.line'); if (!line) return null;
  const w = { at: line.getAttribute('viewBox'), line: new Set([...line.querySelectorAll('.tile')].map(g => g.dataset.k)), hand: new Map(), stand: new Map(), cheer: !!app.querySelector('.cheer') };
  for (const b of app.querySelectorAll('.ht')) w.hand.set(+b.dataset.t, b.getBoundingClientRect()); for (const s of app.querySelectorAll('.stand')) w.stand.set(+s.dataset.p, s.getBoundingClientRect()); return w;
}
export function after(app, game, x, w) {
  const won = x.over && (x.over.team !== undefined ? x.over.team === x.me % 2 : x.over.winners?.includes(x.me) || x.hot); if (won && !x.ui.party) { x.ui.party = 1; party(); } if (!x.over) x.ui.party = 0;
  if (game !== 'domino') return others(app, game, x); const line = app.querySelector('.line'), { v } = x; if (!line) return; if (air) { const g = line.querySelector(`[data-k="${air}"]`); if (g) g.style.opacity = 0; } if (!w) return; const turn = v.phase === 'play' && v.turn === x.me; if (turn && !x.ui.mine && v.line.length) setTimeout(() => beep('turn'), 420); x.ui.mine = turn;
  const fresh = [...line.querySelectorAll('.tile')].filter(g => !w.line.has(g.dataset.k)); if (fresh.length !== 1 || v.last?.t === undefined) { if (!fresh.length && v.last?.pass && x.ui.passed !== v.turn + '.' + v.round) { x.ui.passed = v.turn + '.' + v.round; knock(.5); setTimeout(() => knock(.5), 130); } slide(line, w.at); from = null; return; } x.ui.passed = '';
  const g = fresh[0], t = v.last.t, to = g.querySelector('.fc').getBoundingClientRect(), src = from ?? w.hand.get(t) ?? w.stand.get(v.last.p); from = null; slide(line, w.at); if (!src || calm()) return knock();
  const turned = g.dataset.flip === '1', wide = to.width > to.height, size = Math.min(to.width, to.height), s0 = Math.min(Math.min(src.width, src.height), size * 1.9) / size, flip = !wide ? turned ? 180 : 0 : turned ? 90 : -90, d = upright(t, size * 1.12), [x0, y0] = mid(src), [x1, y1] = mid(to); air = g.dataset.k; g.style.opacity = 0;
  const put = (X, Y, s, r) => `translate(${X}px,${Y}px) translate(-50%,-50%) rotate(${r}deg) scale(${s})`, mine = v.last.p === x.me, a = d.animate([{ transform: put(x0, y0, s0, mine ? 0 : flip) }, { transform: put(x0 + (x1 - x0) * .55, y0 + (y1 - y0) * .55 - 30, (s0 + 1) / 2 * 1.12, flip * .7), offset: .55 }, { transform: put(x1, y1, 1, flip) }], { duration: 400, easing: 'cubic-bezier(.3,.1,.3,1)' });
  const key = air, end = () => { d.remove(); if (air === key) air = null; g.style.opacity = ''; }; a.onfinish = () => { end(); knock(); }; a.oncancel = end; setTimeout(end, 900);
}
function others(app, game, x) {                                                  // the same knock on the other tables, and a piece that glides from its square to the new one
  if (game === 'tawla') return tawla(app, x); const { v, ui } = x, sig = game === 'bingo' ? v.hit.length : game === 'xo' ? v.b.join('') : game === 'estimation' ? v.table.join() : game === 'bus' ? '' : JSON.stringify(v.last) + v.b.join(''); const was = ui.sig; ui.sig = sig; if (was === undefined || was === sig) return;
  if (game === 'chess' && v.last) { const [a, b] = v.last, q = s => app.querySelector(`[data-s="${s}"]`), m = q(b)?.querySelector('.man'); if (m && !calm()) { const r = q(a).getBoundingClientRect(), t = q(b).getBoundingClientRect(); q(b).style.zIndex = 5; m.animate([{ transform: `translate(${r.left - t.left}px,${r.top - t.top}px) scale(1)` }, { transform: `translate(${(r.left - t.left) / 2}px,${(r.top - t.top) / 2}px) scale(1.12)`, offset: .5 }, { transform: 'none' }], { duration: 260, easing: 'ease-in-out' }); } setTimeout(() => knock(.8), calm() ? 0 : 230); return; }
  if (game === 'seega') return knock(.7); if (game === 'estimation') return v.table.some(c => c >= 0) ? knock(.35) : undefined; beep('click');
}
function tawla(app, x) {                                                        // the dice rattle, and a man glides to where he goes
  const { v, ui } = x, sig = v.game + '.' + v.rolls + '.' + v.moved, was = ui.sig; ui.sig = sig; if (was === undefined || was === sig) return; const [g, r] = was.split('.').map(Number); if (v.game !== g) return; if (v.rolls !== r) { for (let i = 0; i < 5; i++) setTimeout(() => knock(.25 + Math.random() * .2), i * 75 + Math.random() * 30); return; }
  const m = app.querySelector('.tawla [data-dx]'); if (!v.last || !m) return knock(.4); if (calm()) return knock(.8); const dx = +m.dataset.dx, dy = +m.dataset.dy; m.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: `translate(${dx / 2}px,${dy / 2}px) scale(1.1)`, offset: .5 }, { transform: 'none' }], { duration: 300, easing: 'ease-in-out' }); setTimeout(() => { knock(.9); if (v.last.hit) setTimeout(() => knock(.7), 90); }, 260);
}
function slide(line, at) {                                                      // the line grew: the eye moves, it does not jump
  const to = line.getAttribute('viewBox'); if (!at || at === to || calm()) return; const a = at.split(' ').map(Number), b = to.split(' ').map(Number), t0 = performance.now(); const go = t => { const u = Math.min(1, (t - t0) / 320), e = 1 - (1 - u) ** 3; line.setAttribute('viewBox', u < 1 ? a.map((p, i) => (p + (b[i] - p) * e).toFixed(3)).join(' ') : to); if (u < 1) view = requestAnimationFrame(go); }; line.setAttribute('viewBox', at); view = requestAnimationFrame(go);
}

// ---------- a tile under the finger: to one of the two ends, or to another place in the hand ----------
let just = 0; export const dropped = () => Date.now() - just < 350;
export function hold(app, game) {
  let h = null; const near = (e, r = 1e9) => { let best = null; for (const g of app.querySelectorAll('.ghost')) { const [x, y] = mid(g.getBoundingClientRect()), d = Math.hypot(x - e.clientX, y - e.clientY); if (d < r) { r = d; best = g; } } return best; };
  app.addEventListener('pointerdown', e => { const b = e.target.closest('.ht'), s = game.on; if (!b || !s || e.button || h) return; h = { id: e.pointerId, t: +b.dataset.t, x: e.clientX, y: e.clientY, r: b.getBoundingClientRect() }; });
  addEventListener('pointermove', e => {
    if (!h || e.pointerId !== h.id) return; const s = game.on; if (!s || !s.v.hand.includes(h.t)) return stop(); if (!h.on) { if (Math.hypot(e.clientX - h.x, e.clientY - h.y) < 8) return; h.on = true; const { v } = s, can = v.phase === 'play' && v.turn === s.me; h.ends = can ? [0, 1].filter(q => fits(h.t, q, v.L, v.R, v.must)) : []; h.el = upright(h.t, h.r.width); h.el.classList.add('held'); if (h.ends.length) { s.ui.pick = h.t; game.draw(); } mark(); }
    h.el.style.transform = `translate(${e.clientX - h.x + h.r.left}px,${e.clientY - h.y + h.r.top}px) rotate(${Math.max(-8, Math.min(8, e.movementX))}deg)`; const g = near(e, 120); for (const q of app.querySelectorAll('.ghost')) q.classList.toggle('near', q === g);
    const row = app.querySelector('.tiles'), box = row?.getBoundingClientRect(); if (box && e.clientY > box.top - 14) { const l = [...row.children], i = l.findIndex(c => +c.dataset.t === h.t); let best = i, d = 1e9; l.forEach((c, k) => { const [x, y] = mid(c.getBoundingClientRect()), q = Math.hypot(x - e.clientX, (y - e.clientY) * 1.5); if (q < d) { d = q; best = k; } }); if (best !== i && i >= 0) { const o = s.ui.order; o.splice(best, 0, o.splice(o.indexOf(h.t), 1)[0]); game.draw(); mark(); } }
  });
  const mark = () => app.querySelectorAll('.ht').forEach(b => b.classList.toggle('gone', h?.on && +b.dataset.t === h.t)), stop = () => { h?.el?.remove(); h = null; mark(); };
  const up = e => {
    if (!h || e.pointerId !== h.id) return; if (!h.on) { h = null; return; } just = Date.now(); const s = game.on, { t, ends } = h, r = h.el.getBoundingClientRect(), g = e.type === 'pointerup' ? near(e, 130) : null, row = app.querySelector('.tiles')?.getBoundingClientRect(), high = row && e.clientY < row.top - 20; stop(); if (!s) return; let side = -1;
    if (e.type === 'pointerup' && high && ends.length) side = s.v.L < 0 ? 1 : g ? +g.dataset.side : -1; if (ends.includes(side)) { from = r; game.act({ t, side }); } else { s.ui.pick = -1; game.draw(); }
  }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
}

// ---------- the winner ----------
function party() {
  beep('win'); if (calm()) return; const box = document.createElement('div'); box.className = 'party'; const C = ['#ffd23f', '#43c98b', '#f08a5d', '#5aa7f0', '#f3a6c0', '#fff6e0'];
  for (let i = 0; i < 70; i++) { const p = document.createElement('i'), x = Math.random() * 100, s = 6 + Math.random() * 7; p.style.cssText = `left:${x}%;width:${s}px;height:${s * (Math.random() < .5 ? 1 : 1.9)}px;background:${C[i % 6]};border-radius:${i % 3 ? 2 : 50}${i % 3 ? 'px' : '%'}`; box.append(p); p.animate([{ transform: 'translateY(-8vh) rotate(0)', opacity: 1 }, { transform: `translate(${(Math.random() - .5) * 30}vw,108vh) rotate(${(Math.random() - .5) * 1400}deg)`, opacity: .9 }], { duration: 2200 + Math.random() * 2400, delay: Math.random() * 700, easing: 'cubic-bezier(.3,.2,.7,1)', fill: 'both' }); }
  document.body.append(box); setTimeout(() => box.remove(), 5600);
}
