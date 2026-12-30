import { expect, it } from 'vitest';
import { play } from './helpers';
import { killer } from '../src/games/killer/logic';
import { clock } from '../src/games/clock/logic';
import { hitAt, centreOf, DRAWN, REAL } from '../src/engine/geometry';
import { ORDER } from '../src/engine/hits';

it('killer: build up, protected round one, then knock out', () => {
  const { s, go } = play(killer, 2), [a, b] = s.s.num;
  go(`T${a} T${b} - /`); expect(s.s.killer[0]).toBe(true); expect(s.g.out[1]).toBe(false);
  go(`- ${b} - / ${b} ${b}`);           // 1 life, then to 0, then out
  expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
});
it('killer: hitting yourself costs lives and killer status', () => {
  const { s, go } = play(killer, 2), a = s.s.num[0];
  go(`T${a} ${a}`); expect(s.s.lives[0]).toBe(2); expect(s.s.killer[0]).toBe(false);
});
it('round the clock advances at once and wins on 20', () => {
  const { s, go } = play(clock, 1);
  go('1 2 D3 /'); expect(s.s.at[0]).toBe(4);
  for (let i = 4; i <= 20; i++) { go(String(i)); if (s.g.awaiting) go('/'); }
  expect(s.g.over).toBe(true);
});
it('reads every bed back from its own centre on both boards', () => {
  for (const r of [REAL, DRAWN]) for (const n of ORDER) for (const m of [1, 2, 3] as const) {
    const [x, y] = centreOf({ n, m }, r); expect(hitAt(x, y, r)).toMatchObject({ n, m });
  }
});
