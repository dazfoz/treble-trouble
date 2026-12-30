import { expect, it } from 'vitest';
import { play } from './helpers';
import { killer, chosenNumbers } from '../src/games/killer/logic';
import { Session } from '../src/engine/session';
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

// House rules: the two independent choices must preserve the existing versions.
it('killer: three-life party starts full, arms on any own hit and eliminates at zero', () => {
  const { s, go } = play(killer, 2, { mode: 'three', assignment: 'throw', numbers: '12,7' });
  expect(s.s.num).toEqual([12, 7]); expect(s.s.lives).toEqual([3, 3]);
  go('12 T7 - / 7 - - /'); // both armed; rivals safe in round one
  expect(s.s.killer).toEqual([true, true]); expect(s.s.lives).toEqual([3, 3]);
  go('12 7 D7'); // self hit costs a life but does not disarm; zero eliminates
  expect(s.s.lives).toEqual([2, 0]); expect(s.s.killer[0]).toBe(true);
  expect(s.g.winners).toEqual([0]); expect(s.g.over).toBe(true);
});
it('killer: classic doubles still start full, ignore singles and remove one life per double', () => {
  const { s, go } = play(killer, 2, { mode: 'classic', assignment: 'throw', numbers: '12,7' });
  go('12 D12 D7 / D7 - - /'); expect(s.s.lives).toEqual([3, 3]);
  go('T7 D7 D12'); expect(s.s.lives).toEqual([2, 2]); expect(s.s.killer).toEqual([true, true]);
});
it('killer: manual numbers are unique, valid and survive replay / undo', () => {
  expect(chosenNumbers('1,20,7', 3)).toEqual([1, 20, 7]);
  for (const invalid of ['1,1,7', '1,25,7', '0,20,7', '1,2.5,7', '1,20', '1,,7']) expect(chosenNumbers(invalid, 3)).toBeNull();
  const { s, go } = play(killer, 3, { mode: 'three', assignment: 'throw', numbers: '1,20,7' });
  go('1 - - /'); const again = new Session(killer, [...s.names], s.opts, s.seed, s.first, s.log);
  expect(again.s).toEqual(s.s); expect(again.undo()).toBe(true); expect(again.s.num).toEqual([1, 20, 7]);
});
it('killer: invalid or missing manual numbers fall back safely to unique random numbers', () => {
  for (const numbers of ['', '2,2,3', '100,25,0']) {
    const { s } = play(killer, 3, { assignment: 'throw', numbers });
    expect(new Set(s.s.num).size).toBe(3); expect(s.s.num.every(n => n >= 1 && n <= 20)).toBe(true);
  }
});
