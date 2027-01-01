// A table: who sits where, whose turn it is, and the computer on the empty chairs.
// The same file runs against the computer and with friends, where it runs in the page of the one who made the room.
export const copy = x => JSON.parse(JSON.stringify(x));
export const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
export const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];

// rules: { id, min, max, create(ctx), waits(s) -> seats that may act, act(s, seat, a, ctx) -> changed?, view(s, seat, now) -> only what this seat may see,
//          due(s) -> when the next step comes by itself (0 = never), step(s, ctx), over(s), bot(view, seat, rnd, level) -> what the computer does, pace(view, rnd, level) -> how long it thinks }
export class Table {
  constructor(rules, seats, opts, env) { Object.assign(this, { rules, seats, opts, env, rev: 0, bots: new Map(), timer: null, s: null }); }
  ctx() { return { rnd: this.env.rnd, now: this.env.now(), n: this.seats.length, opts: this.opts }; }
  start() { this.s = this.rules.create(this.ctx()); this.changed(); }
  plays(i) { const p = this.seats[i]; return p.kind === 'bot' || (p.away > 0 && this.rules.standin !== false && this.env.now() - p.away > 20000); }      // somebody who lost the connection: the computer sits in until they are back
  act(seat, a) {
    if (!this.s || !a || typeof a !== 'object') return false; const was = copy(this.s); let ok = false;
    try { ok = this.rules.act(this.s, seat, a, this.ctx()); } catch { ok = false; }
    if (!ok) { this.s = was; return false; } this.changed(); return true;
  }
  changed() { this.rev++; this.env.changed?.(); this.wake(); }
  wake() {
    if (this.dead || !this.s) return; this.clear(this.timer); const now = this.env.now(), due = this.rules.due(this.s);
    if (due) this.timer = this.after(() => { if (this.dead) return; if (this.env.now() < this.rules.due(this.s)) return this.wake(); this.rules.step(this.s, this.ctx()); this.changed(); }, Math.max(0, due - now) + 5);
    const waits = this.rules.waits(this.s); for (const [i, t] of this.bots) if (!waits.includes(i) || !this.plays(i)) { this.clear(t); this.bots.delete(i); }
    for (const i of waits) if (this.plays(i) && !this.bots.has(i)) this.bots.set(i, this.after(() => { this.bots.delete(i); if (!this.dead) this.think(i); }, this.env.fast ? 0 : this.rules.pace(this.rules.view(this.s, i, now), this.env.rnd, this.level(i))));
  }
  level(i) { return this.seats[i].level ?? this.opts.level ?? 1; }
  async think(i) {
    if (!this.rules.waits(this.s).includes(i) || !this.plays(i)) return this.wake(); const rev = this.rev; let a = null;
    try { a = await (this.env.think ?? this.rules.bot)(this.rules.view(this.s, i, this.env.now()), i, this.env.rnd, this.level(i), this.rules); } catch (e) { this.env.trouble?.(e); }
    if (this.dead) return; if (rev !== this.rev && !this.rules.waits(this.s).includes(i)) return this.wake();
    if (!this.act(i, a)) { const b = this.rules.any?.(this.s, i); if (!b || !this.act(i, b)) this.env.trouble?.(new Error(this.rules.id + ': the computer is stuck')); }
  }
  after(f, ms) { return this.env.later ? this.env.later(f, ms) : setTimeout(f, ms); } clear(t) { if (this.env.cancel) this.env.cancel(t); else clearTimeout(t); }
  stop() { this.dead = true; this.clear(this.timer); for (const t of this.bots.values()) this.clear(t); this.bots.clear(); }
}
