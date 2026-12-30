import { describe, expect, it } from 'vitest';
import { play } from './helpers';
import { snakes, STEP } from '../src/games/snakes/logic';
import { derby } from '../src/games/derby/logic';
import { zombies, FAR, LIVES } from '../src/games/zombies/logic';
import { castle } from '../src/games/castle/logic';
import { timebomb, LO, HI } from '../src/games/timebomb/logic';
import { heist, BASE, MORE } from '../src/games/heist/logic';
import { demolition } from '../src/games/demolition/logic';
import { neighbours } from '../src/engine/hits';
import type { GameDef } from '../src/engine/types';

/** A number that is neither `n` nor next to it, and not in `not`. */
const other = (not: number[]) => { for (let k = 1; k <= 20; k++) if (!not.includes(k)) return k; return 0; };

describe('snakes and ladders', () => {
  it('moves by ring on the lit number, one for any other number, five and ten for the bulls', () => {
    const { s, go } = play(snakes, 2), lit = s.s.lit, off = other([lit]);
    expect(STEP).toBe(2);
    go(`${lit}`); expect(s.s.at[0]).toBe(2);
    go(`T${off}`); expect(s.s.at[0]).toBe(3);
    go('-'); expect(s.s.at[0]).toBe(3);
    go('/'); const l2 = s.s.lit;
    go(`T${l2}`); expect(s.s.at[1]).toBe(6);
    go('OB'); expect(s.s.at[1]).toBe(11);
    go('IB'); expect(s.s.at[1]).toBe(40);         // 21 is the foot of the ladder to 40
  });
  it('climbs ladders, slides down snakes and bumps a rival back three', () => {
    const { s, go } = play(snakes, 2);
    go(`${s.s.lit} ${s.s.lit} -`); expect(s.s.at[0]).toBe(18);   // 2, then 4 is a ladder to 18
    go('/'); const off = other([s.s.lit]);
    go(`${s.s.lit} ${off} ${off} /`); expect(s.s.at[1]).toBe(18); expect(s.s.at[0]).toBe(15);  // 2, 3, then the ladder at 4
    const o2 = other([s.s.lit]);
    s.s.at[0] = 14; go(`${o2}`); expect(s.s.at[0]).toBe(7);        // 15 is a snake's head
  });
  it('plays out the round, and fewer darts wins a double finish', () => {
    const { s, go } = play(snakes, 3);
    s.s.at = [49, 44, 47];
    go(`- - ${other([s.s.lit])}`); expect(s.s.at[0]).toBe(50); expect(s.g.over).toBe(false);
    go('/'); expect(s.g.p).toBe(1);
    go('IB'); expect(s.g.over).toBe(false); expect(s.g.awaiting).toBe(true);
    go('/ - - -'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([1]);
  });
  it('shares a finish that took the same number of darts, and solo play ends', () => {
    const { s, go } = play(snakes, 2);
    s.s.at = [48, 48];
    go(`${s.s.lit} /`); go(`${s.s.lit}`);
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0, 1]);
    const solo = play(snakes, 1); solo.s.s.at = [45];
    solo.go('IB'); expect(solo.s.g.over).toBe(true); expect(solo.s.g.winners).toEqual([0]);
  });
});

describe('donkey derby', () => {
  it('gallops on its own number and shoves a rival once a round', () => {
    const { s, go } = play(derby, 3), [a, b] = s.s.num;
    go(`${a} D${a} T${a} /`); expect(s.s.at[0]).toBe(6);
    go(`T${a} ${a} ${b} /`); expect(s.s.at).toEqual([5, 1, 0]); expect(s.s.safe[0]).toBe(true);
    go(`${a} OB IB /`); expect(s.s.at).toEqual([2, 0, 0]);       // dug in against numbers, not the bull
    go(`- - - /`); expect(s.s.safe[0]).toBe(false);
    go(`${a}`); expect(s.s.at[0]).toBe(1);
    go(`${a}`); expect(s.s.at[0]).toBe(1);
  });
  it('never goes back past the start, and numbers are never next door', () => {
    const { s, go } = play(derby, 8), [a, b] = s.s.num;
    go(`${b} ${b} ${a}`); expect(s.s.at).toEqual([1, 0, 0, 0, 0, 0, 0, 0]);
    expect(new Set(s.s.num).size).toBe(8);
    for (const n of s.s.num) for (const m of neighbours(n)) expect(s.s.num).not.toContain(m);
  });
  it('finishes the round before naming the winner', () => {
    const { s, go } = play(derby, 2, { len: 10 }), [a, b] = s.s.num;
    s.s.at = [9, 8];
    go(`- ${a}`); expect(s.g.awaiting).toBe(true); expect(s.g.over).toBe(false);
    go(`/ ${a} D${b}`); expect(s.s.at).toEqual([10, 10]);        // a home donkey can't be shoved
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0, 1]);   // both needed two darts
  });
});

describe('zombie siege', () => {
  it('damages by ring, the bull hits every zombie, and a kill refills the street', () => {
    const { s, go } = play(zombies, 2, {}, 3);
    const zs = () => s.s.lanes.filter(z => z).map(z => z!);
    expect(zs().length).toBe(2); expect(zs().every(z => z.d === FAR)).toBe(true);
    const n = zs()[0].n, left = s.s.queue.length;
    go(`${n}`); expect(s.s.kills[0]).toBe(1); expect(zs().length).toBe(1);
    go('IB'); expect(s.s.kills[0]).toBe(2);
    expect(zs().length).toBe(1); expect(s.s.queue.length).toBe(left - 1);  // the next one steps out at once
  });
  it('steps after every turn, bites at the door and is lost on the fifth bite', () => {
    const { s, go } = play(zombies, 1, { waves: 3 }, 9);
    go('- - - /'); expect(s.s.lanes.filter(z => z).map(z => z!.d).sort()).toEqual([4, 4, 5]);
    for (let i = 0; i < 4; i++) go('- - - /');
    expect(s.s.lives).toBe(LIVES - 2);
    for (let i = 0; i < 20 && !s.g.over; i++) go('- - - /');
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([]); expect(s.s.lives).toBe(0);
  });
  it('is won by everyone when the last wave is cleared, with a life back per wave', () => {
    const { s, go } = play(zombies, 3, { level: 'easy', waves: 3 }, 4);
    go('- - - / - - - / - - - / - - - / - - - /'); expect(s.s.lives).toBe(LIVES - 2);
    let wave = s.s.wave, guard = 0;
    while (!s.g.over && guard++ < 500) {
      if (s.g.awaiting) { go('/'); continue; }
      const z = s.s.lanes.find(x => x)!;
      go(`T${z.n}`);
      if (s.s.wave > wave) { wave = s.s.wave; expect(s.s.lives).toBeGreaterThan(LIVES - 2); }
    }
    expect(s.g.winners).toEqual([0, 1, 2]); expect(s.s.kills.reduce((a, b) => a + b)).toBe(s.s.total);
  });
});

describe('castle clash', () => {
  it('builds, knocks by ring, shields until the owner has thrown, and the catapult hits the tallest', () => {
    const { s, go } = play(castle, 3), [a, b, c] = s.s.num;
    go(`T${a} T${a} ${b} /`); expect(s.s.h).toEqual([6, 0, 0]);   // nothing to knock off b
    go(`D${a} T${a} T${b} /`); expect(s.s.h).toEqual([4, 3, 0]);  // shielded after the first hit
    go(`OB ${c} ${b} /`); expect(s.s.h).toEqual([2, 2, 1]);       // catapult ignores the shield
    go(`IB - - /`); expect(s.s.h).toEqual([2, 0, 1]);             // 4 off the tallest rival, capped at the ground
    s.s.h = [5, 5, 0];
    go(`- - - / - - IB`); expect(s.s.h).toEqual([1, 1, 0]);        // level tallest rivals both take it
  });
  it('is won at full height after the round is played out', () => {
    const { s, go } = play(castle, 2, { top: 8 }), [a, b] = s.s.num;
    s.s.h = [7, 2];
    go(`T${a}`); expect(s.s.h[0]).toBe(8); expect(s.g.over).toBe(false);
    go(`/ T${a} ${b} -`); expect(s.s.h).toEqual([8, 3]);
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
});

describe('time bomb', () => {
  it('heats by the score with a floor of 10, 20 off the board, and the ice works once', () => {
    const { s, go } = play(timebomb, 2);
    s.s.fuse = 500;
    go('3 T20 -'); expect(s.s.heat).toBe(10 + 60 + 20);
    go('/ OB'); expect(s.s.heat).toBe(65); expect(s.s.ice).toBe(false);
    go('IB'); expect(s.s.heat).toBe(75);
    go('1 /'); expect(s.s.heat).toBe(85);
    expect(s.s.fuse).toBe(500);
  });
  it('blows on the dart that reaches the fuse, costs a life and starts a fresh bomb for the next player', () => {
    const { s, go } = play(timebomb, 2);
    expect(s.s.lives).toEqual([3, 3]);
    s.s.fuse = 40;
    go('20 19'); expect(s.s.heat).toBe(39); expect(s.g.awaiting).toBe(false);
    s.s.fuse = 40; go('1');
    expect(s.s.lives).toEqual([2, 3]); expect(s.g.awaiting).toBe(true); expect(s.s.heat).toBe(0); expect(s.s.ice).toBe(true);
    expect(s.s.fuse).toBeGreaterThanOrEqual(LO); expect(s.s.fuse).toBeLessThanOrEqual(HI);
    go('/'); expect(s.g.p).toBe(1);
  });
  it('ends with the last player standing, and gives five or more players two lives', () => {
    const { s, go } = play(timebomb, 2, { lives: 1 });
    s.s.fuse = 20; go('20');
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([1]); expect(s.g.out[0]).toBe(true);
    expect(play(timebomb, 5).s.s.lives).toEqual([2, 2, 2, 2, 2]);
    expect(play(timebomb, 4).s.s.lives).toEqual([3, 3, 3, 3]);
  });
  it('never sets a fuse outside the range it promises', () => {
    for (let seed = 1; seed < 200; seed++) { const f = play(timebomb, 2, {}, seed).s.s.fuse; expect(f >= LO && f <= HI).toBe(true); }
  });
});

describe('bank heist', () => {
  const safe = (al: number[], k = 0) => Array.from({ length: 20 }, (_, i) => 20 - i).filter(n => !al.includes(n))[k];
  it('pays once, twice and three times, adds alarms after each dart and banks a full turn', () => {
    const { s, go } = play(heist, 2);
    expect(s.s.alarms.length).toBe(BASE);
    const a = safe(s.s.alarms); go(`${a}`); expect(s.s.bag).toBe(a); expect(s.s.alarms.length).toBe(BASE + MORE);
    const b = safe(s.s.alarms); go(`D${b}`); expect(s.s.bag).toBe(a + 4 * b); expect(s.s.alarms.length).toBe(BASE + 2 * MORE);
    const c = safe(s.s.alarms); go(`${c}`);
    expect(s.s.bank[0]).toBe(a + 4 * b + 3 * c); expect(s.g.awaiting).toBe(true);
    go('/'); expect(s.s.alarms).toEqual(s.s.base); expect(s.s.alarms.length).toBe(BASE);
  });
  it('loses the bag on an alarm and banks early on the button', () => {
    const { s, go } = play(heist, 2);
    expect(heist.choices!(s.s, s.g)).toEqual([]);
    const a = safe(s.s.alarms); go(`${a}`);
    expect(heist.choices!(s.s, s.g)[0].v).toBe('bank');
    go(`T${s.s.alarms[0]}`); expect(s.s.bank[0]).toBe(0); expect(s.s.bag).toBe(0); expect(s.g.awaiting).toBe(true);
    go('/'); const b = safe(s.s.alarms); go(`T${b}`);
    expect(s.apply({ t: 'c', v: 'bank' })).toBe(true);
    expect(s.s.bank[1]).toBe(3 * b); expect(s.g.awaiting).toBe(true);
  });
  it('lets the bull pinch from the richest rival, and doubles the last round', () => {
    const { s, go } = play(heist, 3, { rounds: 6 });
    s.s.bank = [0, 40, 90];
    go('OB'); expect(s.s.bag).toBe(25); expect(s.s.bank).toEqual([0, 40, 65]);
    go('IB'); expect(s.s.bag).toBe(125); expect(s.s.bank).toEqual([0, 40, 15]);   // 50 pinched, 100 in the bag for dart two
    go('- /'); expect(s.s.bank[0]).toBe(125);
    for (let i = 0; i < 14; i++) go('- - - /');
    expect(s.g.round).toBe(6); expect(s.g.p).toBe(0);
    const a = safe(s.s.alarms); go(`${a}`);
    s.apply({ t: 'c', v: 'bank' }); expect(s.s.bank[0]).toBe(125 + 2 * a);
    go('/ - - - / - - -'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
  it('shares a tie on the same loot', () => {
    const { s, go } = play(heist, 2, { rounds: 6 });
    for (let i = 0; i < 12; i++) go('- - - /');
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0, 1]);
  });
});

describe('demolition', () => {
  it('takes scores off, busts back to the turn start and finishes on any exact dart', () => {
    const { s, go } = play(demolition, 1);
    go('T20 T20 20'); expect(s.s.left[0]).toBe(40);
    go('/ 20 5 T20'); expect(s.s.left[0]).toBe(40); expect(s.g.awaiting).toBe(true);
    go('/ T10 D5'); expect(s.s.left[0]).toBe(0); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
  it('plays out the round: fewer darts wins, the same darts share', () => {
    const a = play(demolition, 3); a.s.s.left = [40, 60, 20];
    a.go('20 D10'); expect(a.s.g.over).toBe(false);
    a.go('/ T20'); a.go('/ 5 5 5');
    expect(a.s.g.winners).toEqual([1]);
    const b = play(demolition, 2); b.s.s.left = [20, 20];
    b.go('D10 / 20'); expect(b.s.g.winners).toEqual([0, 1]);
  });
  it('swings the bull back onto the lowest rival, never above the start', () => {
    const { s, go } = play(demolition, 3);
    s.s.left = [180, 30, 30];
    go('OB'); expect(s.s.left).toEqual([155, 55, 55]);
    go('IB'); expect(s.s.left).toEqual([105, 105, 105]);
    s.s.left = [100, 170, 175];
    go('IB'); expect(s.s.left).toEqual([50, 180, 175]);
    const bust = play(demolition, 2); bust.s.s.left = [20, 30]; bust.s.s.from = 20;
    bust.go('OB'); expect(bust.s.s.left).toEqual([20, 30]);
  });
});

it.each([snakes, derby, zombies, castle, timebomb, heist, demolition] as GameDef[])('$name keeps its words short', def => {
  expect(def.tag.length).toBeLessThanOrEqual(46);
  for (const n of [def.min, def.max]) {
    const { s, go } = play(def, n);
    for (let i = 0; i < 40 && !s.g.over; i++) {
      expect(def.prompt!(s.s, s.g).length).toBeLessThanOrEqual(34);
      go(i % 3 ? '20' : '/');
    }
    for (const f of s.takeFx()) if (f.text) expect(f.text.length, f.text).toBeLessThanOrEqual(18);
  }
});
