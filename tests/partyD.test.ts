import { describe, expect, it } from 'vitest';
import { play } from './helpers';
import { Session, defaults, rng } from '../src/engine/session';
import { botThrow } from '../src/engine/bot';
import type { GameDef } from '../src/engine/types';
import { count, turf } from '../src/games/turf/logic';
import { moles } from '../src/games/moles/logic';
import { height, invaders } from '../src/games/invaders/logic';
import { treasure } from '../src/games/treasure/logic';
import { bingo, bestSquare } from '../src/games/bingo/logic';
import { limbo } from '../src/games/limbo/logic';
import { balloon, HI, LO } from '../src/games/balloon/logic';


const miss = (go: (l: string) => unknown, turns: number) => { for (let i = 0; i < turns; i++) go('- - - /'); };

describe('Turf War', () => {
  it('claims, fences, knocks fences down, steals and locks', () => {
    const { s, go } = play(turf, 2);
    go('5 5 D6'); // claim 5, fence 5, claim and fence 6
    expect([s.s.own[5], s.s.fence[5], s.s.own[6], s.s.fence[6]]).toEqual([0, true, 0, true]);
    go('/ 5'); expect([s.s.own[5], s.s.fence[5]]).toEqual([0, false]);
    go('5'); expect([s.s.own[5], s.s.fence[5]]).toEqual([1, false]);
    go('T6'); expect([s.s.own[6], s.s.lock[6], s.s.fence[6]]).toEqual([1, true, false]);
    go('/ 6 D6 T6'); expect(s.s.own[6]).toBe(1); // locked for good
    expect(s.s.steals[1]).toBe(2);
  });
  it('a double smashes a fence and takes the number, without a fence of its own', () => {
    const { s, go } = play(turf, 2);
    go('9 9 - / D9'); expect([s.s.own[9], s.s.fence[9]]).toEqual([1, false]);
    go('D10'); expect([s.s.own[10], s.s.fence[10]]).toEqual([1, true]);
  });
  it('banks a point per number held when you step up, and not at the whistle', () => {
    const { s, go } = play(turf, 2);
    go('1 2 3 /'); expect(s.s.pts).toEqual([0, 0]);
    go('1 - - /'); expect(s.s.pts).toEqual([2, 0]); expect(s.s.banked).toBe(2);
    go('- - - /'); expect(s.s.pts).toEqual([2, 1]);
    while (!s.g.over) go('- - - /');
    expect(s.g.round).toBe(s.s.rounds);
    expect(Math.abs(s.s.rounds - 10)).toBeLessThanOrEqual(1);
    expect(s.s.pts).toEqual([2 * (s.s.rounds - 1), s.s.rounds - 1]);
    expect(s.g.winners).toEqual([0]);
  });
  it('picks the whistle round in secret, one either side of the usual', () => {
    const seen = new Set<number>();
    for (let seed = 1; seed < 40; seed++) seen.add(play(turf, 4, {}, seed).s.s.rounds);
    expect([...seen].sort()).toEqual([7, 8, 9]);
    expect(play(turf, 8, { len: 'quick' }).s.s.about).toBe(3);
  });
  it('a bull grabs from the rival in front, and an inner bull grabs two', () => {
    const { s, go } = play(turf, 3);
    go('1 2 3 / 4 - - / OB'); // player 1 holds three, player 2 one
    expect(count(s.s, 2)).toBe(1); expect(count(s.s, 0)).toBe(2); expect(count(s.s, 1)).toBe(1);
    go('IB'); expect(count(s.s, 2)).toBe(3); expect(count(s.s, 0) + count(s.s, 1)).toBe(1);
  });
  it('a bull with nobody to rob takes free land, and locked land is safe from it', () => {
    const { s, go } = play(turf, 2);
    go('OB'); expect(count(s.s, 0)).toBe(1);
    go('- - / T7 - - / OB'); expect(s.s.own[7]).toBe(1); expect(count(s.s, 0)).toBe(2);
  });
  it('ties on points go to whoever holds more, then are shared', () => {
    const a = play(turf, 2); miss(a.go, 40);
    expect(a.s.g.winners).toEqual([0, 1]);
    const b = play(turf, 2);
    while (!b.s.g.over) { const last = b.s.g.round === b.s.s.rounds && b.s.g.p === 1; b.go(last ? '20 - - /' : '- - - /'); }
    expect(b.s.s.pts).toEqual([0, 0]); expect(b.s.g.winners).toEqual([1]);
  });
  it('ends at once when every number is locked, paying out the turns left', () => {
    const { s, go } = play(turf, 2);
    for (let n = 1; n <= 20 && !s.g.over; n++) { go('T' + n); if (s.g.awaiting && !s.g.over) go('/'); }
    expect(s.g.over).toBe(true);
    // player 1 locked 1-3, 7-9, 13-15, 19-20 = 11 and banked 3 + 6 + 9; player 2 locked 9 and banked 3 + 6
    expect(s.s.pts).toEqual([18 + 11 * (s.s.rounds - 4), 9 + 9 * (s.s.rounds - 3)]);
    expect(s.g.winners).toEqual([0]);
  });
});

describe('Whack-a-Mole', () => {
  const at = (s: { s: { up: { n: number; k: number }[] } }, k: number) => s.s.up.find(m => m.k === k)!.n;
  it('always shows five moles: three ordinary, one golden, one bandit', () => {
    const { s } = play(moles, 3);
    expect(s.s.up.map(m => m.k).sort()).toEqual([0, 0, 0, 1, 2]);
    expect(new Set(s.s.up.map(m => m.n)).size).toBe(5);
    expect(play(moles, 1).s.s.up.map(m => m.k).sort()).toEqual([0, 0, 0, 0, 1]);
  });
  it('scores 1, 3 and 2, multiplied by the ring, and refills with ordinary moles', () => {
    const { s, go } = play(moles, 2);
    const o = at(s, 0), gold = at(s, 1);
    go(String(o)); expect(s.s.pts[0]).toBe(1); expect(s.s.up.length).toBe(5);
    expect(s.s.up.some(m => m.n === o)).toBe(false);
    go(String(o)); expect(s.s.pts[0]).toBe(1); // that hole is empty now
    go('D' + gold); expect(s.s.pts[0]).toBe(7);
    expect(s.s.up.map(m => m.k).sort()).toEqual([0, 0, 0, 0, 2]);
    expect(s.s.best[0]).toBe(7);
  });
  it('the bandit robs whoever led when the round began, never below zero', () => {
    const { s, go } = play(moles, 2);
    go(`${at(s, 2)} - - /`); expect(s.s.pts).toEqual([2, 0]); // round one: nobody to rob
    go(`${at(s, 0)} - - /`); expect(s.s.pts).toEqual([2, 1]);
    go('- - - /');
    go(`T${at(s, 2)}`); expect(s.s.pts).toEqual([0, 7]); // 6 for the thief, the leader only had 2
  });
  it('an outer bull whacks the best mole and an inner bull whacks the lot', () => {
    const { s, go } = play(moles, 2);
    go('OB'); expect(s.s.pts[0]).toBe(3);
    go('- - /'); go('IB'); expect(s.s.pts[1]).toBe(8); expect(s.s.up.length).toBe(5);
    expect(s.s.pts[0]).toBe(3); // round one, so the bandit took nothing
  });
  it('the last round is a gold rush: no bandit, everything doubled', () => {
    const { s, go } = play(moles, 2, { len: 'quick' });
    miss(go, 10);
    expect(s.g.round).toBe(6); expect(s.s.up.map(m => m.k).sort()).toEqual([0, 0, 0, 1, 1]);
    go(`${at(s, 0)} T${at(s, 1)} - /`); expect(s.s.pts[0]).toBe(20);
    go('- - - /'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
  it('shares a tie', () => {
    const { s, go } = play(moles, 3, { len: 'quick' }); miss(go, 18);
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0, 1, 2]);
  });
});

describe('Alien Attack', () => {
  it('zaps from the bottom: single 1, double 2, treble 3', () => {
    const { s, go } = play(invaders, 2);
    const [a, b] = s.s.cols;
    expect(s.s.cols.map(c => c.size)).toEqual([2, 2, 2, 2, 2]);
    expect(s.s.cols.map(c => c.gap).sort()).toEqual([5, 6, 7, 8, 9]);
    const h = height(s.s, a);
    go(String(a.num)); expect(a.left).toBe(1); expect(height(s.s, a)).toBe(h + 1);
    go('T' + b.num); expect(b.left).toBe(0); expect(s.s.zaps[0]).toBe(3);
  });
  it('drops a row every turn; a landing costs a shield and the column', () => {
    const { s, go } = play(invaders, 2);
    const low = s.s.cols.find(c => c.gap === 5)!;
    miss(go, 4); expect(height(s.s, low)).toBe(1); expect(s.s.shields).toBe(3);
    go('- - -'); expect(s.s.shields).toBe(2); expect(low.left).toBe(0); expect(low.landed).toBe(true);
  });
  it('is lost by everyone when the third shield goes', () => {
    const { s, go } = play(invaders, 3); miss(go, 7);
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([]); expect(s.s.shields).toBe(0);
  });
  it('has one smart bomb per wave', () => {
    const { s, go } = play(invaders, 1);
    go('OB'); expect(s.s.cols.map(c => c.left)).toEqual([1, 1, 1, 1, 1]); expect(s.s.bomb).toBe(false);
    go('IB'); expect(s.s.cols.map(c => c.left)).toEqual([1, 1, 1, 1, 1]);
    go('- /'); for (const c of s.s.cols.slice(0, 3)) go(String(c.num));
    go('/'); for (const c of s.s.cols.slice(3)) go(String(c.num));
    expect(s.s.wave).toBe(2); expect(s.s.bomb).toBe(true); expect(s.s.cols.length).toBe(6);
    go('IB'); expect(s.s.cols.map(c => c.left).sort()).toEqual([0, 0, 0, 1, 1, 1]);
  });
  it('is won together by clearing all three waves', () => {
    const { s, go } = play(invaders, 3);
    let guard = 0;
    while (!s.g.over && guard++ < 200) { if (s.g.awaiting) go('/'); else go('T' + s.s.cols.find(c => c.left > 0)!.num); }
    expect(s.g.winners).toEqual([0, 1, 2]); expect(s.s.shields).toBe(3);
    expect(s.s.zaps.reduce((x, y) => x + y)).toBe(10 + 15 + 18);
    expect(invaders.stats!(s.s, 0, s.g)['Waves cleared']).toBe(3);
  });
  it('difficulty only moves the starting height', () => {
    expect(Math.min(...play(invaders, 1, { level: 'easy' }).s.s.cols.map(c => c.gap))).toBe(6);
    expect(Math.min(...play(invaders, 1, { level: 'hard' }).s.s.cols.map(c => c.gap))).toBe(4);
  });
});

describe('Buried Treasure', () => {
  type T = ReturnType<typeof play<typeof treasure extends import('../src/engine/types').GameDef<infer S> ? S : never>>['s'];
  const find = (s: T, k: string, v?: number) => s.s.spots.findIndex(x => x.k === k && x.by < 0 && (v === undefined || x.v === v)) + 1;
  it('buries 10 lots of gold, 4 skulls, 3 grenades, 2 spyglasses and a hook', () => {
    const { s } = play(treasure, 2), n = (k: string) => s.s.spots.filter(x => x.k === k).length;
    expect([n('g'), n('s'), n('b'), n('y'), n('h')]).toEqual([10, 4, 3, 2, 1]);
    expect(s.s.spots.reduce((a, x) => a + x.v, 0)).toBe(42);
    expect(play(treasure, 1).s.s.spots.filter(x => x.k === 'h').length).toBe(0);
  });
  it('digs each number once; doubles and trebles dig deeper', () => {
    const { s, go } = play(treasure, 2), a = find(s, 'g', 4);
    go('D' + a); expect(s.s.gold[0]).toBe(8);
    go('T' + a); expect(s.s.gold[0]).toBe(8);
    go('T' + find(s, 'g', 10)); expect(s.s.gold[0]).toBe(38); expect(s.s.best[0]).toBe(30);
  });
  it('a skull ends the turn; a grenade ends it and takes half, rounded your way', () => {
    const { s, go } = play(treasure, 2);
    go(`- - - / ${find(s, 'g', 4)} - - /`);
    go(String(find(s, 'h'))); expect(s.s.gold).toEqual([3, 1]);
    go(String(find(s, 'b'))); expect(s.g.awaiting).toBe(true); expect(s.s.gold).toEqual([2, 1]);
    go('/'); go(String(find(s, 's'))); expect(s.g.awaiting).toBe(true); expect(s.s.gold).toEqual([2, 1]);
    go('/'); expect(s.g.p).toBe(0);
  });
  it('the hook steals up to 3 from the richest rival', () => {
    const { s, go } = play(treasure, 3);
    go(`${find(s, 'g', 2)} - - / ${find(s, 'g', 6)} - - /`);
    go(String(find(s, 'h'))); expect(s.s.gold).toEqual([2, 3, 3]);
    const b = play(treasure, 2); b.go(String(find(b.s, 'h'))); expect(b.s.s.gold).toEqual([0, 0]);
  });
  it('a spyglass shows three, an outer bull two, an inner bull digs the best gold', () => {
    const { s, go } = play(treasure, 2), seen = () => s.s.spots.filter(x => x.seen && x.by < 0).length;
    go(String(find(s, 'y'))); expect(seen()).toBe(3);
    go('OB'); expect(seen()).toBe(5);
    go('IB'); expect(s.s.gold[0]).toBe(10);
  });
  it('sails to a fresh island when the gold runs out, and ends after the last round', () => {
    const { s, go } = play(treasure, 2, { len: 'quick' });
    let guard = 0;
    while (s.s.island === 1 && guard++ < 60) { if (s.g.awaiting) go('/'); else go(String(find(s, 'g'))); }
    expect(s.s.island).toBe(2); expect(s.s.spots.every(x => x.by < 0 && !x.seen)).toBe(true);
    expect(s.s.gold[0] + s.s.gold[1]).toBe(42);
    while (!s.g.over) go('- - - /');
    expect(s.g.round).toBe(6);
    const top = Math.max(...s.s.gold); expect(s.g.winners).toEqual(s.s.gold.flatMap((v, i) => v === top ? [i] : []));
  });
});

describe('Dart Bingo', () => {
  it('deals nine different numbers each', () => {
    const { s } = play(bingo, 8);
    for (const c of s.s.card) { expect(new Set(c).size).toBe(9); expect(c.every(n => n >= 1 && n <= 20)).toBe(true); }
  });
  it('one line: bingo ends the turn, the round is played out, most dabbed wins', () => {
    const { s, go } = play(bingo, 2, { win: 'line' }), [a, b] = s.s.card;
    go(`${a[0]} ${a[1]}`); expect(s.g.awaiting).toBe(false);
    go('/'); go(`${b[3]} ${b[4]} - /`);
    go(String(a[2])); expect(s.s.done[0]).toBe(true); expect(s.g.awaiting).toBe(true); expect(s.g.over).toBe(false);
    go('/'); go('- - -'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
  it('a bingo matched in the same round is settled on squares dabbed, then shared', () => {
    const one = play(bingo, 2, { win: 'line', rub: 'no' }), [a, b] = one.s.s.card;
    one.go(`${a[0]} ${a[1]} ${a[2]} / ${b[0]} ${b[1]} ${b[2]}`);
    expect(one.s.g.winners).toEqual([0, 1]);
    const two = play(bingo, 2, { win: 'line', rub: 'no' }), [c, d] = two.s.s.card;
    two.go(`${c[0]} ${c[1]} - / ${d[8]} ${d[0]} ${d[1]} / ${c[2]} / ${d[2]}`);
    expect(two.s.g.winners).toEqual([1]);
  });
  it('doubles and trebles rub rivals out, but not a called bingo, and not with the option off', () => {
    const { s, go } = play(bingo, 2, { win: 'line' }), [a, b] = s.s.card;
    go(`${a[0]} ${a[1]} - / D${a[0]}`);
    expect(s.s.mark[0][0]).toBe(false); expect(s.s.rubs[1]).toBe(1);
    if (b.includes(a[0])) expect(s.s.mark[1][b.indexOf(a[0])]).toBe(true); // and it dabs the thrower's own square if they have it
    go(`- - / ${a[0]} ${a[2]}`); expect(s.s.done[0]).toBe(true);
    go(`/ T${a[0]}`); expect(s.s.mark[0][0]).toBe(true);
    const off = play(bingo, 2, { rub: 'no' }), c = off.s.s.card[0];
    off.go(`${c[0]} - - / T${c[0]}`); expect(off.s.s.mark[0][0]).toBe(true);
  });
  it('a bull dabs the most useful square', () => {
    const { s, go } = play(bingo, 1, { win: 'line' }), a = s.s.card[0];
    go('OB'); expect(s.s.mark[0][4]).toBe(true); // the middle is in four lines
    go(`${a[0]} IB`); expect(s.s.mark[0][8]).toBe(true); expect(s.g.over).toBe(true);
    expect(bestSquare(Array(9).fill(true))).toBe(-1);
  });
  it('two lines and full house need what they say', () => {
    const two = play(bingo, 1, { win: 'two' }), a = two.s.s.card[0];
    two.go(`${a[0]} ${a[1]} ${a[2]} /`); expect(two.s.g.over).toBe(false);
    two.go(`${a[3]} ${a[6]}`); expect(two.s.g.over).toBe(true);
    const full = play(bingo, 1), c = full.s.s.card[0];
    full.go(`${c[0]} ${c[1]} ${c[2]} / ${c[3]} ${c[4]} ${c[5]} / ${c[6]} ${c[7]}`); expect(full.s.g.over).toBe(false);
    full.go(String(c[8])); expect(full.s.g.over).toBe(true); expect(full.s.g.winners).toEqual([0]);
  });
  it('stops at the round limit on lines, then squares', () => {
    const { s, go } = play(bingo, 2), a = s.s.card[0];
    go(`${a[0]} - - /`); miss(go, 39);
    expect(s.g.over).toBe(true); expect(s.g.round).toBe(20); expect(s.g.winners).toEqual([0]);
  });
});

describe('Limbo', () => {
  it('your total becomes the bar whether you get under or not', () => {
    const { s, go } = play(limbo, 2);
    expect(s.s.bar).toBe(40);
    go('10 5 3'); expect([s.s.bar, s.s.lives[0], s.s.fail]).toEqual([18, 5, '']);
    go('/ 6 6 6'); expect([s.s.bar, s.s.lives[1], s.s.fail]).toEqual([18, 4, 'bar']); // level with the bar is not under
    go('/ 20 20'); expect(s.s.lives[0]).toBe(4); expect(s.g.awaiting).toBe(false);
    go('T20'); expect(s.s.bar).toBe(100); expect(s.s.lives[0]).toBe(4); // one life a turn, however bad
  });
  it('off the board fails and counts 50', () => {
    const { s, go } = play(limbo, 2);
    go('1 - 1'); expect([s.s.bar, s.s.lives[0], s.s.fail]).toEqual([52, 4, 'miss']);
    go('/ 1'); go('/'); // End turn with darts in hand: two misses
    expect([s.s.bar, s.s.lives[1]]).toEqual([101, 4]);
  });
  it('a bar of 3 cannot be beaten', () => {
    const { s, go } = play(limbo, 2);
    go('1 1 1 / 1 1 1'); expect(s.s.lives).toEqual([5, 4]); expect(s.s.bar).toBe(3);
  });
  it('plays each round out, and the survivor wins at the end of it', () => {
    const { s, go } = play(limbo, 2, { lives: 3 });
    go('20 20 20 / 1 1 1 / 20 20 20 / 1 1 1 / 20 20 20'); expect(s.s.lives[0]).toBe(0);
    expect(s.g.over).toBe(false); go('/'); expect(s.g.out[0]).toBe(true); expect(s.g.p).toBe(1);
    go('1 1 1'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([1]);
  });
  it('brings back everyone who went out in the same round for a play-off', () => {
    const { s, go } = play(limbo, 2, { lives: 3 });
    for (let i = 0; i < 3; i++) go('- - - / T20 T20 T20 /');
    expect(s.g.over).toBe(false); expect(s.s.lives).toEqual([1, 1]); expect(s.g.out).toEqual([false, false]);
    go('20 20 20'); expect(s.s.fail).toBe(''); go('/ T20 - - '); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
  it('only the players who went out last come back', () => {
    const { s, go } = play(limbo, 3, { lives: 3 });
    for (let i = 0; i < 2; i++) go('- - - / 1 1 1 / 20 20 20 /'); // players 1 and 3 fail twice; player 2 is always under 150
    go('- - - / - - - / - - - /'); // 1 and 3 go out, 2 is down to two lives
    expect(s.g.out).toEqual([true, false, true]); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([1]);
  });
});

describe('Pop!', () => {
  it('pumps scores in, lets you stop once a dart has landed, and pops at the secret point', () => {
    const { s, go } = play(balloon, 2);
    expect(s.s.burst).toBeGreaterThanOrEqual(LO); expect(s.s.burst).toBeLessThanOrEqual(HI);
    expect(balloon.choices!(s.s, s.g)).toEqual([]);
    go('-'); expect(balloon.choices!(s.s, s.g)).toEqual([]); expect(s.s.air).toBe(0);
    go('5'); expect(s.s.air).toBe(5); expect(balloon.choices!(s.s, s.g).length).toBe(1);
    expect(s.apply({ t: 'c', v: 'stop' })).toBe(true); expect(s.g.awaiting).toBe(true); expect(s.s.dare).toBe(false);
    go('/ T20 T20'); expect(s.s.lives).toEqual([3, 2]); expect([65, 125]).toContain(s.s.popped);
    expect(s.s.air).toBe(0); expect(s.s.count).toBe(2); expect(s.g.awaiting).toBe(true);
    go('/'); expect(s.s.popped).toBe(0);
  });
  it('pops exactly when the air reaches the bursting point', () => {
    const { s, go } = play(balloon, 2), at = s.s.burst;
    for (let v = at - 1; v > 0;) { const d = Math.min(20, v); go(`${d} - - /`); v -= d; }
    expect(s.s.air).toBe(at - 1); expect(s.s.lives).toEqual([3, 3]);
    go('1'); expect(s.s.pops[s.g.p]).toBe(1); expect(s.s.popped).toBe(at);
  });
  it('bulls let air out, never below empty', () => {
    const { s, go } = play(balloon, 2);
    go('10 10 OB'); expect(s.s.air).toBe(0);
    go('/ 1 IB'); expect(s.s.air).toBe(0);
  });
  it('three landed darts dare the next player, and the dare can be passed on', () => {
    const { s, go } = play(balloon, 3);
    go('1 1 1'); expect(s.s.dare).toBe(true);
    go('/'); expect(s.s.dared).toBe(true); expect(balloon.choices!(s.s, s.g)).toEqual([]);
    go('1'); expect(balloon.choices!(s.s, s.g)).toEqual([]);
    go('1 1 /'); expect(s.s.dared).toBe(true);
    const at = s.s.burst;
    go('1 -'); expect(s.s.air).toBe(32 >= at ? 0 : 32); expect(s.s.pops[2]).toBe(32 >= at ? 1 : 0);
  });
  it('a dared miss is a puff of 25, and breaks the chain', () => {
    const { s, go } = play(balloon, 2, {}, 3);
    go('1 1 1 / -');
    if (s.s.burst > 28) { expect(s.s.air).toBe(28); go('1 1 /'); expect(s.s.dared).toBe(false); }
    else expect(s.s.pops[1]).toBe(1);
  });
  it('three misses cost one puff of 25; misses with a dart landed cost nothing', () => {
    const { s, go } = play(balloon, 2);
    go('- - -'); expect(s.s.air).toBe(25 >= s.s.burst ? 0 : 25);
    const b = play(balloon, 2); b.go('1 - -'); expect(b.s.s.air).toBe(1); expect(b.s.s.dare).toBe(false);
  });
  it('the last player left wins', () => {
    const { s, go } = play(balloon, 2, { lives: 1 });
    go('T20 T20'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([1]); expect(s.g.out).toEqual([true, false]);
  });
});

/** SIM=1 npx vitest run tests/partyD.test.ts -t sim : game length and seat fairness with casual bots. */
describe.skipIf(!process.env.SIM)('sim', () => {
  const run = (def: GameDef, n: number, seed: number, opts: Record<string, string | number>, sig: number[]) => {
    const r = rng(seed * 7919 + 13), s = new Session(def, Array.from({ length: n }, (_, i) => 'P' + i), { ...defaults(def), ...opts }, seed);
    let steps = 0;
    while (!s.g.over && steps++ < 50000) {
      if (s.g.awaiting) { s.apply({ t: 'n' }); continue; }
      const c = def.choices?.(s.s, s.g).length ? def.botChoice?.(s.s, s.g) : null;
      if (c) s.apply({ t: 'c', v: c }); else s.apply({ t: 'd', h: botThrow(def.aim(s.s, s.g), sig[s.g.p % sig.length], r) });
    }
    return s;
  };
  const cases: [GameDef, Record<string, string | number>][] = [[turf, {}], [moles, {}], [invaders, {}], [invaders, { level: 'easy' }], [invaders, { level: 'hard' }], [treasure, {}], [bingo, {}], [bingo, { win: 'line' }], [bingo, { win: 'full' }], [limbo, {}], [limbo, { lives: 3 }], [limbo, { lives: 7 }], [balloon, {}]];
  it.each(cases.map(c => [c[0].name + ' ' + JSON.stringify(c[1]), ...c] as const))('%s', (_, def, opts) => {
    for (const n of [2, 4, 8]) for (const sig of [[34], [40, 28, 34, 30], [14]]) {
      if (n < def.min || n > def.max) continue;
      const N = Number(process.env.N ?? 400), seat = Array(n).fill(0); let turns = 0, darts = 0, none = 0, rounds = 0, open = 0;
      for (let i = 0; i < N; i++) {
        const s = run(def, n, i + 1, opts, sig);
        if (!s.g.over) open++;
        turns += s.turns.length; darts += s.thrown.reduce((a, t) => a + t.length, 0); rounds += s.g.round;
        if (!s.g.winners.length) none++;
        for (const w of s.g.winners) seat[w] += 1 / s.g.winners.length;
      }
      const mins = (turns / N * 8 + darts / N * 4) / 60;
      console.log(`${def.id} ${JSON.stringify(opts)} n=${n} sig=${sig.join('/')}: turns ${(turns / N).toFixed(1)} rounds ${(rounds / N).toFixed(1)} darts ${(darts / N).toFixed(0)} ~${mins.toFixed(1)} min; lost ${(none / N * 100).toFixed(0)}%; unfinished ${open}; seats ${seat.map(v => (v / N * 100).toFixed(0)).join(' ')}`);
    }
    expect(true).toBe(true);
  });
});
