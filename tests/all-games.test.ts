import { describe, expect, it } from 'vitest';
import { GAMES } from '../src/games/registry';
import { Session, defaults, rng } from '../src/engine/session';
import { botThrow } from '../src/engine/bot';
import type { GameDef } from '../src/engine/types';

function bots(def: GameDef, n: number, seed: number, opts: Record<string, string | number>, sigma = 14) {
  const r = rng(seed), s = new Session(def, Array.from({ length: n }, (_, i) => 'P' + i), opts, seed);
  let steps = 0;
  while (!s.g.over && steps++ < 20000) {
    if (s.g.awaiting) { expect(s.apply({ t: 'n' })).toBe(true); continue; }
    expect(s.g.out[s.g.p], 'an eliminated player is throwing').toBe(false);
    const cs = def.choices?.(s.s, s.g) ?? [], c = cs.length ? def.botChoice?.(s.s, s.g) : null;
    if (c) { expect(s.apply({ t: 'c', v: c })).toBe(true); continue; }
    const p = s.paint(); // must never throw, and must use real bed names
    for (const k of [...(p.lit ?? []), ...Object.keys(p.own ?? {}), ...Object.keys(p.tint ?? {})]) expect(k).toMatch(/^([SDT]?([1-9]|1\d|20)|25|OB|IB)$/);
    def.prompt?.(s.s, s.g);
    s.apply({ t: 'd', h: botThrow(def.aim(s.s, s.g), sigma, r) });
    for (let i = 0; i < n; i++) def.score(s.s, i, s.g);
  }
  return { s, steps };
}

it('has unique ids and names', () => {
  expect(new Set(GAMES.map(g => g.def.id)).size).toBe(GAMES.length);
  expect(new Set(GAMES.map(g => g.def.name)).size).toBe(GAMES.length);
});

describe.each(GAMES.map(g => [g.def.name, g.def] as const))('%s', (_, def) => {
  it('has a full rules page', () => {
    expect(def.rules.goal.length).toBeGreaterThan(15);
    expect(def.rules.turn.length).toBeGreaterThanOrEqual(2);
    expect(def.rules.win.length).toBeGreaterThan(20);
  });
  it('bots finish it at every player count', () => {
    for (let n = def.min; n <= def.max; n++) for (const seed of [n, n + 100]) {
      const { s } = bots(def, n, seed, defaults(def));
      expect(s.g.over, `${n} players, seed ${seed} never ended`).toBe(true);
      for (const w of s.g.winners) expect(w).toBeLessThan(n);
      for (let p = 0; p < n; p++) for (const v of Object.values(def.stats?.(s.s, p, s.g) ?? {})) expect(Number.isFinite(v)).toBe(true);
    }
  });
  it('bots finish it with every option', () => {
    for (const o of def.options ?? []) for (const c of o.choices) {
      const { s } = bots(def, Math.max(def.min, Math.min(3, def.max)), 7, { ...defaults(def), [o.key]: c.v }, 9);
      expect(s.g.over, `${o.key}=${c.v} never ended`).toBe(true);
    }
  });
  it('replays to exactly the same state, and undo steps back', () => {
    const { s } = bots(def, def.min, 5, defaults(def));
    const again = new Session(def, [...s.names], s.opts, s.seed, 0, s.log);
    expect(again.s).toEqual(s.s);
    expect(JSON.parse(JSON.stringify(s.s))).toEqual(JSON.parse(JSON.stringify(again.s)));
    const half = new Session(def, [...s.names], s.opts, s.seed, 0, s.log.slice(0, -1));
    again.undo();
    expect(again.s).toEqual(half.s);
    expect(again.g.over).toBe(false);
  });
});
