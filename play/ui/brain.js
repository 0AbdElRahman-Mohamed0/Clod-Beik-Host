// The computer thinks here, away from the page, so nothing stutters.
import domino from '../rules/domino.js?v=2.2.27'; import estimation from '../rules/estimation.js?v=2.2.27'; import xo from '../rules/xo.js?v=2.2.27'; import seega from '../rules/seega.js?v=2.2.27'; import bingo from '../rules/bingo.js?v=2.2.27'; import bus from '../rules/bus.js?v=2.2.27'; import chess from '../rules/chess.js?v=2.2.27'; import tawla from '../rules/tawla.js?v=2.2.27';
const all = { domino, estimation, xo, seega, bingo, bus, chess, tawla };
onmessage = e => { const { n, id, view, seat, level } = e.data; let a = null; try { a = all[id].bot(view, seat, Math.random, level); } catch { } postMessage({ n, a }); };
