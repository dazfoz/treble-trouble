import { describe, expect, it } from 'vitest';
import { play } from './helpers';
import { scram, CAP as SCRAM_CAP } from '../src/games/scram/logic';
import { fives } from '../src/games/fives/logic';
import { mickey, closed } from '../src/games/mickey/logic';
import { football } from '../src/games/football/logic';
import { dragon } from '../src/games/dragon/logic';
import { ninelives } from '../src/games/ninelives/logic';
import { gotcha } from '../src/games/gotcha/logic';
import { bobs27 } from '../src/games/bobs27/logic';
import { checkout, plan } from '../src/games/checkout/logic';
import { doubles } from '../src/games/doubles/logic';
import { pts } from '../src/engine/hits';
import type { GameDef } from '../src/engine/types';

const all: GameDef<any>[] = [scram, fives, mickey, football, dragon, ninelives, gotcha, bobs27, checkout, doubles];
it('keeps prompts and tags short', () => {
  for (const d of all) {
    expect(d.tag.length, d.id).toBeLessThanOrEqual(46);
    const { s } = play(d, d.min);
    expect(d.prompt!(s.s, s.g).length, d.id).toBeLessThanOrEqual(36);
  }
});

describe('scram', () => {
  const allBut = (skip: number[]) => Array.from({ length: 20 }, (_, i) => i + 1).filter(n => !skip.includes(n));
  it('stopper shuts, scorer scores on open numbers only, bulls do nothing', () => {
    const { s, go } = play(scram);
    go('20 T19 IB /'); expect(s.s.closed[20] && s.s.closed[19]).toBe(true); expect(s.s.pts).toEqual([0, 0]);
    go('T20 19 T18 /'); expect(s.s.pts).toEqual([0, 54]);
    go('18 18 OB / D18 D17 5'); expect(s.s.pts).toEqual([0, 93]);
  });
  it('swaps the moment the last number shuts, and the new stopper throws first', () => {
    const { s, go } = play(scram);
    const ns = allBut([]);
    for (let i = 0; i < 18; i += 3) go(`${ns[i]} ${ns[i + 1]} ${ns[i + 2]} / - - - /`);
    go('19'); expect(s.s.half).toBe(1);
    go('20'); expect(s.s.half).toBe(2); expect(s.g.awaiting).toBe(true); expect(s.s.stopper).toBe(1);
    expect(s.s.closed.slice(1).some(Boolean)).toBe(false);
    go('/'); expect(s.g.p).toBe(1);
  });
  it('higher total wins after both halves, and level is a shared win', () => {
    const run = (second: string) => {
      const { s, go } = play(scram), ns = allBut([]);
      go('1 2 3 / T20 - - /');
      for (let i = 3; i < 18; i += 3) go(`${ns[i]} ${ns[i + 1]} ${ns[i + 2]} / - - - /`);
      go('19 20 /');                                   // half one over, P2 has 60
      go(`- - - / ${second} /`);
      for (let i = 0; i < 18; i += 3) go(`${ns[i]} ${ns[i + 1]} ${ns[i + 2]} / - - - /`);
      go('19 20');
      return s;
    };
    const a = run('T20 5 -'); expect(a.g.over).toBe(true); expect(a.s.pts).toEqual([65, 60]); expect(a.g.winners).toEqual([0]);
    expect(run('T20 - -').g.winners).toEqual([0, 1]);
    expect(run('20 - -').g.winners).toEqual([1]);
  });
  it('a half times out after the cap', () => {
    const { s, go } = play(scram);
    for (let i = 0; i < SCRAM_CAP; i++) go('- - - / 1 - - /');
    expect(s.s.half).toBe(2); expect(s.s.stopper).toBe(1); expect(s.s.pts[1]).toBe(SCRAM_CAP); expect(s.g.p).toBe(0);
    for (let i = 0; i < SCRAM_CAP; i++) { go('1 - - /'); if (!s.g.over) go('- - - /'); }
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0, 1]);
  });
});

describe('fifty-one by fives', () => {
  it('scores a fifth of totals that divide by five, and nothing otherwise', () => {
    const { s, go } = play(fives, 2);
    go('20 20 5 /'); expect(s.s.pts[0]).toBe(9);
    go('20 20 1 /'); expect(s.s.pts[1]).toBe(0);
    go('T20 T20 T20 /'); expect(s.s.pts[0]).toBe(45);
  });
  it('a miss voids the turn and ends it', () => {
    const { s, go } = play(fives, 1);
    go('20 -'); expect(s.g.awaiting).toBe(true); expect(s.s.pts[0]).toBe(0);
    go('/ 20 20'); s.apply({ t: 'n' }); expect(s.s.pts[0]).toBe(0);     // passing early counts as misses
  });
  it('needs exactly 51 by default', () => {
    const { s, go } = play(fives, 1);
    go('T20 T20 T20 / T20 10 5 /'); expect(s.s.pts[0]).toBe(51);
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
    const b = play(fives, 1);
    b.go('T20 T20 T20 / T20 15 5 /'); expect(b.s.s.pts[0]).toBe(36); expect(b.s.g.over).toBe(false);   // 16 more would be 52
  });
  it('51 or more wins with the option on', () => {
    const { s, go } = play(fives, 2, { finish: 'over' });
    go('T20 T20 T20 / - / T20 15 5'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
  it('the bot aims to fix the total with its last dart, without overshooting', () => {
    const { s, go } = play(fives, 1);
    go('20 17'); expect(fives.aim(s.s, s.g)).toMatchObject({ n: 18, m: 1 });
    go('18 / T20 T20 15 / 20 20 20 /'); expect(s.s.pts[0]).toBe(50);                   // 11 + 27 + 12
    expect(fives.aim(s.s, s.g)).toMatchObject({ n: 3, m: 1 });
    go('3 1'); expect(fives.aim(s.s, s.g)).toMatchObject({ n: 1, m: 1 });
    expect(fives.paint!(s.s, s.g).lit).toEqual(['S1']);
    go('1'); expect(s.g.winners).toEqual([0]);
  });
});

describe('mickey mouse', () => {
  it('counts doubles and trebles for the number and for the category', () => {
    const { s, go } = play(mickey, 2);
    go('T20 D19 12'); const m = s.s.marks[0];
    expect([m[0], m[1], m[8], m[9], m[10]]).toEqual([3, 2, 1, 1, 1]);
    go('/ D5 T3 11'); expect(s.s.marks[1][9]).toBe(1); expect(s.s.marks[1][10]).toBe(1); expect(closed(s.s, 1)).toBe(0);
  });
  it('bulls: outer one mark, inner two, and no doubles mark', () => {
    const { s, go } = play(mickey, 1);
    go('OB IB'); expect(s.s.marks[0][11]).toBe(3); expect(s.s.marks[0][9]).toBe(0);
  });
  it('first to close all twelve wins at once', () => {
    const { s, go } = play(mickey, 2);
    go('T20 T19 T18 / - - - / T17 T16 T15 / - - - / T14 T13 T12 / - - - /');
    expect(closed(s.s, 0)).toBe(10);                                                    // nine numbers and trebles
    go('D1 D2 IB / - - - / OB'); expect(s.g.over).toBe(false);
    go('D3'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
});

describe('football', () => {
  it('needs the ball before doubles count, and the bull steals it', () => {
    const { s, go } = play(football);
    go('D20 D16 OB'); expect(s.s.goals).toEqual([0, 0]); expect(s.s.poss).toBe(0);
    go('/ D20 IB D4'); expect(s.s.poss).toBe(1); expect(s.s.goals).toEqual([0, 1]);    // the stealing bull is not a goal
    go('/ D20 - - / IB OB D1'); expect(s.s.goals).toEqual([0, 3]);                      // inner bull with the ball is a goal, outer is not
  });
  it('first to the target wins, and the option changes it', () => {
    const { s, go } = play(football, 2, { goals: 5 });
    go('OB D1 D1 / - - - / D1 D1'); expect(s.g.over).toBe(false);
    go('D1'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
  it('is a draw if level at the final whistle', () => {
    const { s, go } = play(football);
    for (let i = 0; i < 30 && !s.g.over; i++) go('- - - / - - - /');
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0, 1]);
  });
});

describe('chase the dragon', () => {
  it('needs trebles in order, then outer bull, then inner', () => {
    const { s, go } = play(dragon, 1);
    go('10 D10 T11 /'); expect(s.s.at[0]).toBe(0);
    go('T10 T11 T12 / T13 T14 T15 / T16 T17 T18 / T19 T20 IB'); expect(s.s.at[0]).toBe(11);
    go('/ OB OB IB'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
  it('any bed counts with the easy option, and either bull for the 25', () => {
    const { s, go } = play(dragon, 1, { beds: 'any' });
    go('10 D11 T12 / 13 14 15 / 16 17 18 / 19 20 IB'); expect(s.s.at[0]).toBe(12); expect(s.g.over).toBe(false);
    go('/ OB'); expect(s.s.at[0]).toBe(12);
    go('IB'); expect(s.g.over).toBe(true);
  });
  it('three laps goes round again', () => {
    const { s, go } = play(dragon, 1, { beds: 'any', laps: 3 });
    const lap = '10 11 12 / 13 14 15 / 16 17 18 / 19 20 OB / IB';
    go(lap); expect(s.g.over).toBe(false); expect(dragon.score(s.s, 0, s.g)).toMatchObject({ main: '10', sub: 'Lap 2 of 3' });
    go(' - - / ' + lap + ' - - / ' + lap); expect(s.g.over).toBe(true);
  });
  it('after the round cap the furthest along wins, sharing if level', () => {
    const { s, go } = play(dragon, 3);
    go('T10 - - / T10 - - / - - - /');
    for (let i = 0; i < 19; i++) go('- - - / - - - / - - - /');
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0, 1]);
  });
});

describe('nine lives', () => {
  it('a blank turn costs a life, one hit keeps you safe', () => {
    const { s, go } = play(ninelives, 2);
    go('1 - - / - 5 20 /'); expect(s.s.lives).toEqual([3, 2]); expect(s.s.at).toEqual([2, 1]);
    go('2 3 4 /'); expect(s.s.at[0]).toBe(5);
  });
  it('last cat standing wins', () => {
    const { s, go } = play(ninelives, 2);
    go('1 - - / - - - / 2 - - / - - - / 3 - - / - - -');
    expect(s.g.out[1]).toBe(true); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
  it('reaching 20 wins on the spot, any ring counts', () => {
    const { s, go } = play(ninelives, 1);
    for (let i = 1; i <= 18; i += 3) go(`${i} D${i + 1} T${i + 2} /`);
    go('19 20'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
  it('solo: losing every life loses, with the chosen number of lives', () => {
    const { s, go } = play(ninelives, 1, { lives: 5 });
    for (let i = 0; i < 4; i++) go('- - - /');
    expect(s.g.over).toBe(false); go('- - -'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([]);
  });
});

describe('gotcha', () => {
  it('landing on a rival after any dart sends them to zero', () => {
    const { s, go } = play(gotcha, 3);
    go('20 20 20 / 20 20 19 / 20 20'); expect(s.s.pts).toEqual([60, 59, 40]);
    go('19'); expect(s.s.pts).toEqual([60, 0, 59]); expect(s.s.got[2]).toBe(1);
    go('/ 20 / 20 20 20'); expect(s.s.pts).toEqual([80, 60, 59]);                       // P2 passed through 20 and 40: nobody there
  });
  it('only an exact landing counts', () => {
    const { s, go } = play(gotcha, 3);
    go('20 - - / 19 - - / 19 - - /'); expect(s.s.pts).toEqual([20, 0, 19]);
    go('T20 - - /'); expect(s.s.pts).toEqual([80, 0, 19]);
  });
  it('going over busts back to the turn start and gotchas stand', () => {
    const { s, go } = play(gotcha, 2, { target: 201 });
    go('T20 T20 T20 / T20 T20 20 / 20'); expect(s.s.pts).toEqual([200, 140]);
    go('5'); expect(s.s.pts[0]).toBe(180); expect(s.g.awaiting).toBe(true);
    go('/ 20 20'); expect(s.s.pts).toEqual([0, 180]);
    go('T20'); expect(s.s.pts).toEqual([0, 140]);                                       // bust, but P1 stays on zero
  });
  it('exactly the target wins with any bed', () => {
    const { s, go } = play(gotcha, 2, { target: 201 });
    go('T20 T20 T20 / - - - / 20 1'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
});

describe('bob’s 27', () => {
  it('adds per hit, subtracts once for a blank turn', () => {
    const { s, go } = play(bobs27, 2);
    go('D1 D1 1 / - T1 D2 /'); expect(s.s.pts).toEqual([31, 25]);
    go('D2 D2 D2 / - - - /'); expect(s.s.pts).toEqual([43, 21]);
  });
  it('zero or less is out, and the last one in wins', () => {
    const { s, go } = play(bobs27, 2);
    go('D1 - - / - - - /');
    for (let r = 2; r <= 4; r++) go(`D${r} - - / - - - /`);
    expect(s.s.pts[1]).toBe(7); expect(s.g.over).toBe(false);
    go('- - - / - - -'); expect(s.g.out[1]).toBe(true); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
  it('solo: going out loses, and keep-going plays all 21 rounds', () => {
    const a = play(bobs27, 1);
    for (let r = 1; r <= 5; r++) a.go('- - - /');
    expect(a.s.g.over).toBe(true); expect(a.s.g.winners).toEqual([]);
    const b = play(bobs27, 1, { out: 'no' });
    for (let r = 1; r <= 20; r++) b.go('- - - /');
    expect(b.s.g.over).toBe(false); expect(b.s.s.pts[0]).toBe(27 - 420);
    b.go('OB IB IB'); expect(b.s.g.over).toBe(true); expect(b.s.s.pts[0]).toBe(27 - 420 + 100); expect(b.s.g.winners).toEqual([0]);
  });
  it('a perfect game is 1437', () => {
    const { s, go } = play(bobs27, 1);
    for (let r = 1; r <= 20; r++) go(`D${r} D${r} D${r} /`);
    go('IB IB IB'); expect(s.s.pts[0]).toBe(1437);
  });
});

describe('checkout trainer', () => {
  const finish = (s: any) => plan(s.s, s.g);
  it('builds a ladder of ten that climbs', () => {
    const { s } = play(checkout, 1);
    expect(s.s.ladder.length).toBe(10);
    expect(s.s.ladder[9]).toBeGreaterThan(140);
    expect(s.s.ladder[0]).toBeLessThanOrEqual(40);
    for (let i = 3; i < 10; i++) expect(s.s.ladder[i]).toBeGreaterThan(s.s.ladder[i - 1]);
  });
  it('following the hints finishes every rung, scoring rung x 10 plus 5 a spare dart', () => {
    const { s } = play(checkout, 1);
    let want = 0;
    for (let r = 1; r <= 10; r++) {
      const pl = finish(s); expect(pl.finish).toBe(true);
      expect(pl.darts.reduce((a, h) => a + pts(h), 0)).toBe(s.s.ladder[r - 1]);
      for (const h of pl.darts) s.apply({ t: 'd', h });
      want += r * 10 + (3 - pl.darts.length) * 5;
      expect(s.s.pts[0]).toBe(want);
      if (r < 10) { expect(s.g.awaiting).toBe(true); s.apply({ t: 'n' }); }
    }
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]); expect(s.s.made[0]).toBe(10);
  });
  it('busts on too many, on 1 left and on a non-double finish', () => {
    for (const line of ['T20', '20 20', 'D19 1']) {
      const { s, go } = play(checkout, 2);
      s.s.ladder[0] = 40; s.s.left = 40;
      go(line === '20 20' ? '20 20' : line === 'T20' ? 'T20' : '19 20');
      expect(s.g.awaiting, line).toBe(true); expect(s.s.pts[0]).toBe(0); expect(s.s.res[0]).toEqual([0]);
    }
  });
  it('six darts gives two visits and a bigger bonus', () => {
    const { s, go } = play(checkout, 1, { darts: 6 });
    expect(s.g.dartsPerTurn).toBe(6);
    const n = s.s.ladder[0];
    go(`- - - - D${n / 2}`); expect(s.s.pts[0]).toBe(15); expect(s.g.awaiting).toBe(true);
    go('/'); expect(s.g.dartsPerTurn).toBe(6);
  });
  it('highest total wins and level totals share', () => {
    const { s, go } = play(checkout, 2);
    const n = s.s.ladder[0];
    go(`D${n / 2} / D${n / 2} /`);
    for (let r = 2; r <= 10; r++) go('- - - / - - - /');
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0, 1]);
  });
});

describe('doubles round the board', () => {
  it('counts only the round’s double and always moves on', () => {
    const { s, go } = play(doubles, 2);
    go('D1 D1 D2 / 1 T1 - /'); expect(s.s.tot).toEqual([2, 0]); expect(s.s.hits[0][0]).toBe(2); expect(s.s.hits[1][0]).toBe(0);
    go('D1 D2 - /'); expect(s.s.tot[0]).toBe(3); expect(s.s.hits[0][1]).toBe(1); expect(s.s.hits[0][2]).toBe(-1);
  });
  it('ends after the bull, most hits wins, ties share', () => {
    const { s, go } = play(doubles, 2);
    for (let r = 1; r <= 20; r++) go(`D${r} - - / - D${r} - /`);
    go('OB IB - / - - -'); expect(s.g.over).toBe(true); expect(s.s.tot).toEqual([21, 20]); expect(s.g.winners).toEqual([0]);
    const t = play(doubles, 2);
    for (let r = 1; r <= 21; r++) t.go('- - - / - - - /');
    expect(t.s.g.winners).toEqual([0, 1]);
  });
});
