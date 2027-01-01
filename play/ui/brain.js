// The computer thinks here, away from the page, so nothing stutters.
import domino from '../rules/domino.js'; import estimation from '../rules/estimation.js'; import xo from '../rules/xo.js'; import seega from '../rules/seega.js'; import bingo from '../rules/bingo.js'; import bus from '../rules/bus.js'; import chess from '../rules/chess.js';
const all = { domino, estimation, xo, seega, bingo, bus, chess };
onmessage = e => { const { n, id, view, seat, level } = e.data; let a = null; try { a = all[id].bot(view, seat, Math.random, level); } catch { } postMessage({ n, a }); };
