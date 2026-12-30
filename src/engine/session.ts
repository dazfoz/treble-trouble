import type { Action, BoardPaint, Fx, G, GameDef, Hit } from './types';
import { MISS } from './hits';

/** mulberry32 */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function defaults(def: GameDef): Record<string, string | number> {
  return Object.fromEntries((def.options ?? []).map(o => [o.key, o.def]));
}

/** Plays one game. All state comes from replaying `log`, which is what makes undo and resume exact. */
export class Session<S = any> {
  s!: S;
  log: Action[] = [];
  g!: G;
  /** every dart thrown, by player: used for stats */
  thrown: Hit[][] = [];
  turns: { p: number; darts: Hit[]; round: number; typed?: number }[] = [];
  /** points from a typed total this turn, if that's how it was scored */
  typed: number | null = null;
  private c!: {
    p: number; round: number; darts: Hit[]; extra: number; out: boolean[]; over: boolean;
    winners: number[]; awaiting: boolean; ended: boolean; start: number;
  };
  private fxq: Fx[] = [];

  constructor(
    readonly def: GameDef<S>, readonly names: string[],
    readonly opts: Record<string, string | number>, readonly seed: number,
    readonly first = 0, log: Action[] = [],
  ) {
    this.reset();
    for (const a of log) this.apply(a);
    this.fxq = [];
  }

  private reset() {
    const rand = rng(this.seed);
    const n = this.names.length;
    const c: Session['c'] = this.c = {
      p: this.first % n, round: 1, darts: [], extra: 0, out: Array(n).fill(false),
      over: false, winners: [], awaiting: false, ended: false, start: this.first % n,
    };
    const self = this, opts = this.opts, names = this.names, base = this.def.darts ?? 3;
    this.g = {
      n, opts, names,
      get p() { return c.p; }, get round() { return c.round; }, get darts() { return c.darts; },
      get dartsPerTurn() { return base + c.extra; },
      get out() { return c.out; }, get over() { return c.over; },
      get winners() { return c.winners; }, get awaiting() { return c.awaiting; },
      rand, int: k => Math.floor(rand() * k),
      fx: f => { self.fxq.push({ p: c.p, ...f }); },
      endTurn: () => { c.ended = true; },
      extraDarts: k => { c.extra += k; },
      eliminate: q => { c.out[q] = true; },
      revive: q => { c.out[q] = false; },
      win: w => { c.over = true; c.winners = [...w]; },
    };
    this.log = [];
    this.thrown = this.names.map(() => []);
    this.turns = [];
    this.typed = null;
    this.fxq = [];
    this.s = this.def.init(this.g);
    this.def.turnStart?.(this.s, this.g);
  }

  takeFx(): Fx[] { const q = this.fxq; this.fxq = []; return q; }

  /** Apply an action. Returns false when it isn't legal right now (nothing changes). */
  apply(a: Action): boolean {
    const { c, def, g, s } = this;
    if (c.over) return false;
    if (a.t === 'd') {
      if (c.awaiting) return false;
      this.throwDart(a.h);
    } else if (a.t === 's') {
      if (c.awaiting || c.darts.length || !def.total || def.checkTotal?.(s, a.v, g)) return false;
      this.typed = def.total(s, a.v, g);
      c.ended = true;
      this.settle();
    } else if (a.t === 'c') {
      if (c.awaiting || !def.choices?.(s, g).some(o => o.v === a.v)) return false;
      def.choose!(s, a.v, g);
      this.settle();
    } else {
      while (!c.awaiting && !c.over) this.throwDart(MISS);
      if (!c.over) this.advance();
    }
    this.log.push(a);
    return true;
  }

  private throwDart(h: Hit) {
    const { c } = this;
    c.darts.push(h);
    this.thrown[c.p].push(h);
    this.def.dart(this.s, h, this.g);
    this.settle();
  }

  private settle() {
    const { c, def, g, s } = this;
    if (c.awaiting) return;
    if (c.over) { this.pushTurn(); return; }
    if (c.ended || c.darts.length >= g.dartsPerTurn) {
      this.pushTurn();
      def.turnEnd?.(s, g);
      c.awaiting = true;
      if (!c.over && this.nextUp().wraps) def.roundEnd?.(s, g);
    }
  }

  private pushTurn() {
    const { p, darts, round } = this.c;
    this.turns.push({ p, darts, round, ...(this.typed === null ? {} : { typed: this.typed }) });
  }

  /** Who throws next, and whether that starts a new round. */
  nextUp(): { p: number; wraps: boolean } {
    const { c } = this, n = this.names.length;
    let wraps = false;
    for (let k = 1; k <= n; k++) {
      const q = (c.p + k) % n;
      if (q === c.start) wraps = true;
      if (!c.out[q]) return { p: q, wraps };
    }
    return { p: c.p, wraps: true };
  }

  private advance() {
    const { c } = this;
    const nx = this.nextUp();
    if (nx.wraps) c.round++;
    c.p = nx.p;
    this.typed = null;
    c.darts = []; c.extra = 0; c.ended = false; c.awaiting = false;
    this.def.turnStart?.(this.s, this.g);
  }

  /** Take back the last thing a person did, plus any bot play since. */
  undo(): boolean {
    let i = this.log.length - 1;
    while (i >= 0 && this.log[i].b) i--;
    if (i < 0) return false;
    this.replay(this.log.slice(0, i));
    return true;
  }

  /** Correct the i-th dart of the turn on screen. Later darts in the turn are kept where still legal. */
  editDart(i: number, h: Hit): boolean {
    let end = this.log.length;
    if (this.c.over && this.log[end - 1]?.t === 'n') return false;
    let start = end;
    while (start > 0 && this.log[start - 1].t !== 'n') start--;
    const at = this.log.slice(start, end).flatMap((a, k) => a.t === 'd' ? [start + k] : [])[i];
    if (at === undefined) return false;
    this.replay(this.log.map((a, k) => k === at ? { t: 'd', h } as Action : a));
    return true;
  }

  canUndo() { return this.log.some(a => !a.b); }

  private replay(log: Action[]) {
    this.reset();
    for (const a of log) this.apply(a);
    this.fxq = [];
  }

  paint(): BoardPaint { return this.c.over || this.c.awaiting ? { ...this.def.paint?.(this.s, this.g), lit: [] } : this.def.paint?.(this.s, this.g) ?? {}; }
}
