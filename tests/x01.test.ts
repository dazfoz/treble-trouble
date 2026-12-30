import { expect, it } from 'vitest';
import { play } from './helpers';
import { x301, x501 } from '../src/games/x01/logic';
import { route } from '../src/games/x01/checkout';
import { pts } from '../src/engine/hits';

it('finds a finish for every number except the bogeys', () => {
  const none = (o: 'double' | 'master', top: number) => { const r = []; for (let i = 2; i <= top; i++) if (!route(i, 3, o)) r.push(i); return r; };
  expect(none('double', 170)).toEqual([159, 162, 163, 165, 166, 168, 169]);
  expect(none('master', 180)).toEqual([163, 166, 169, 172, 173, 175, 176, 178, 179]);
  for (let i = 2; i <= 170; i++) { const r = route(i, 3, 'double'); if (r) { expect(r.reduce((a, h) => a + pts(h), 0)).toBe(i); expect(r.at(-1)!.m).toBe(2); } }
  expect(route(40, 1, 'double')).toMatchObject([{ n: 20, m: 2 }]);
  expect(route(170, 2, 'double')).toBeNull();
});
it('busts below zero, on 1, and on a non-double, restoring the turn', () => {
  const { s, go } = play(x301, 1);
  go('T20 T20 T20 / T20 T1 -'); expect(s.s.left[0]).toBe(58); go('/');
  go('T20'); expect(s.s.left[0]).toBe(58); expect(s.g.awaiting).toBe(true); go('/');
  go('19 D19'); expect(s.s.left[0]).toBe(58); go('/');       // 58-19=39, 39-38=1
  go('18 20 20'); expect(s.s.left[0]).toBe(58); go('/');      // zero on a single
  go('18 D20'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
});
it('double in scores nothing until a double, and a bust undoes getting in', () => {
  const { s, go } = play(x301, 1, { in: 'double' });
  go('20 T20 D20'); expect(s.s.left[0]).toBe(261);
});
it('typed totals behave like darts', () => {
  const { s } = play(x501, 2);
  expect(s.apply({ t: 's', v: 179 })).toBe(false);
  s.apply({ t: 's', v: 180 }); expect(s.s.left[0]).toBe(321); expect(s.g.awaiting).toBe(true);
  s.undo(); expect(s.s.left[0]).toBe(501);
});
it('plays legs and sets with a fresh score each leg', () => {
  const { s, go } = play(x301, 1, { legs: 2 });
  const leg = 'T20 T20 T20 / T20 - - / 11 D5 D20';
  go(leg); expect(s.s.legs[0]).toBe(1); expect(s.g.over).toBe(false);
  go('/'); expect(s.s.left[0]).toBe(301); go(leg); expect(s.g.over).toBe(true);
});
it('lets you correct a dart in the current turn', () => {
  const { s, go } = play(x501, 2);
  go('20 20 20'); s.editDart(0, { n: 20, m: 3 });
  expect(s.s.left[0]).toBe(401); expect(s.g.darts.length).toBe(3);
});
it('counts a typed total, and a typed bust as nothing', () => {
  const { s } = play(x301, 1, { out: 'straight' });
  s.apply({ t: 's', v: 180 }); expect(s.typed).toBe(180); expect(s.turns[0].typed).toBe(180); s.apply({ t: 'n' }); expect(s.typed).toBeNull();
  s.apply({ t: 's', v: 140 }); expect(s.typed).toBe(0); expect(s.s.left[0]).toBe(121);
});
it('suggests routes a darts player would recognise', () => {
  const r = (n: number) => route(n, 3, 'double')!.map(h => 'SDT'[h.m - 1] + h.n).join(' ');
  expect(r(170)).toBe('T20 T20 D25'); expect(r(100)).toBe('T20 D20'); expect(r(64)).toBe('T16 D8'); expect(r(81)).toBe('T19 D12'); expect(r(40)).toBe('D20'); expect(r(60)).toBe('S20 D20');
});
