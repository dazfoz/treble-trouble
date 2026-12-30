import { describe, expect, it } from 'vitest';
import { play } from './helpers';
import { cricket, CAP as CRICKET_CAP } from '../src/games/cricket/logic';
import { shanghai } from '../src/games/shanghai/logic';
import { halveit } from '../src/games/halveit/logic';
import { baseball } from '../src/games/baseball/logic';
import { highscore } from '../src/games/highscore/logic';
import { golf } from '../src/games/golf/logic';
import { noughts } from '../src/games/noughts/logic';
import { knockout } from '../src/games/knockout/logic';
import { suddendeath } from '../src/games/suddendeath/logic';

const ALL = 'T20 T19 T18 / - - - / T17 T16 T15 / - - - / OB IB';

describe('cricket', () => {
  it('marks, closes, and scores only the surplus while an opponent is open', () => {
    const { s, go } = play(cricket, 2);
    go('20 D20 T20');                      // 1, then 2 more closes it, then 3 surplus
    expect(s.s.marks[0][0]).toBe(3); expect(s.s.pts[0]).toBe(60);
    go('/ T20 T20 5');                     // P2 closes 20; their surplus is dead
    expect(s.s.pts[1]).toBe(0);
    go('/ T20');                           // dead for P1 too now
    expect(s.s.pts[0]).toBe(60);
  });
  it('a treble on two marks gives one mark and two scoring marks', () => {
    const { s, go } = play(cricket, 2);
    go('D19 T19'); expect(s.s.marks[0][1]).toBe(3); expect(s.s.pts[0]).toBe(38);
  });
  it('bulls: outer one mark, inner two, surplus worth 25', () => {
    const { s, go } = play(cricket, 2);
    go('OB IB IB'); expect(s.s.marks[0][6]).toBe(3); expect(s.s.pts[0]).toBe(50);
  });
  it('ignores numbers that are not in the game', () => {
    const { s, go } = play(cricket, 2);
    go('T14 D1 7'); expect(s.s.marks[0].every(m => m === 0)).toBe(true); expect(s.s.pts[0]).toBe(0);
  });
  it('wins on the spot when all closed and level or ahead on points', () => {
    const { s, go } = play(cricket, 2);
    go(ALL); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
  it('closing everything while behind is not a win; catching up is', () => {
    const { s, go } = play(cricket, 2);
    go('- - - / T20 T20 - /');             // P2 closes 20 and scores 60
    go('T20 T19 T18 / - - - / T17 T16 T15 / - - - / OB IB -');
    expect(s.g.over).toBe(false);          // P1 all closed, 0 v 60
    go('/ - - - / T19 T19');               // 114 beats 60
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
  it('the leader wins by closing out while the other player is closed but behind', () => {
    const { s, go } = play(cricket, 2);
    go('- - - / T20 T20 - /');             // P2 60 up
    go('T20 T19 T18 / T19 T18 T17 / T17 T16 T15 / T16 T15 - / OB IB - / OB IB');
    expect(s.g.winners).toEqual([1]);
  });
  it('cut-throat gives the surplus to every opponent still open, and low points win', () => {
    const { s, go } = play(cricket, 3, { mode: 'cut' });
    go('T20 T20 - /');                     // P1 closes 20, gives 60 to P2 and P3
    expect(s.s.pts).toEqual([0, 60, 60]);
    go('T20 T20 - /');                     // P2 closes 20: only P3 is open
    expect(s.s.pts).toEqual([0, 60, 120]);
    go('- - - / T19 T18 T17 / - - - / - - - / T16 T15 OB / - - - / - - - / IB');
    expect(s.g.winners).toEqual([0]);
  });
  it('no score: no points, first to close everything wins', () => {
    const { s, go } = play(cricket, 2, { mode: 'none' });
    go('T20 T20 T20'); expect(s.s.pts[0]).toBe(0);
    go('/ - - - / T19 T18 T17 / - - - / T16 T15 IB / - - - / OB');
    expect(s.g.winners).toEqual([0]);
  });
  it('round limit: most points, then most marks, then shared', () => {
    const a = play(cricket, 2); a.go('T20 20 - /');
    for (let i = 0; i < CRICKET_CAP * 2; i++) a.go('/');
    expect(a.s.g.over).toBe(true); expect(a.s.g.winners).toEqual([0]);
    const b = play(cricket, 2); b.go('- - - / 15 - - /');
    for (let i = 0; i < CRICKET_CAP * 2; i++) b.go('/');
    expect(b.s.g.winners).toEqual([1]);
    const c = play(cricket, 2);
    for (let i = 0; i < CRICKET_CAP * 2; i++) c.go('/');
    expect(c.s.g.winners).toEqual([0, 1]);
  });
  it('solo: a race to close', () => {
    const { s, go } = play(cricket, 1);
    go('T20 T19 T18 / T17 T16 T15 / IB OB'); expect(s.g.over).toBe(true);
  });
});

describe('shanghai', () => {
  it('scores only the round’s number', () => {
    const { s, go } = play(shanghai, 2);
    go('1 T1 20 / D1 5 - /'); expect(s.s.score).toEqual([4, 2]);
    go('T2 1 2'); expect(s.s.score[0]).toBe(12);
  });
  it('single, double and treble in one turn wins at once, in any order', () => {
    const { s, go } = play(shanghai, 3);
    go('T20 T20 T20 / T1 1 D1'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([1]);
  });
  it('two of the same ring is not a Shanghai', () => {
    const { s, go } = play(shanghai, 2);
    go('1 1 D1'); expect(s.g.over).toBe(false);
  });
  it('highest total after the last round wins, ties share', () => {
    const { s, go } = play(shanghai, 2);
    go('1 - - / 1 - - /');
    for (let r = 2; r <= 7; r++) go('/ /');
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0, 1]);
    const b = play(shanghai, 2);
    for (let r = 1; r <= 6; r++) b.go('/ /');
    b.go('7 - - / T7 - -'); expect(b.s.g.winners).toEqual([1]);
  });
});

describe('halve-it', () => {
  it('adds hits on target and halves, rounding down, on a blank turn', () => {
    const { s, go } = play(halveit, 2);
    go('20 T20 5 / D20 - - /');            // 80 and 40
    expect(s.s.score).toEqual([80, 40]);
    go('16 1 1 / - - - /');                // 96; 40 -> 20
    expect(s.s.score).toEqual([96, 20]);
    go('D5 IB OB / T20 20 5 /');           // any double: D5 10 + inner bull 50; P2 hits no double
    expect(s.s.score).toEqual([156, 10]);
    go('- - - /'); expect(s.s.score[0]).toBe(78);
    go('17 - - /'); expect(s.s.score[1]).toBe(27);
    go('- - - /'); expect(s.s.score[0]).toBe(39);       // 18s
    go('- - - /'); expect(s.s.score[1]).toBe(13);       // 27 -> 13
  });
  it('any treble, then the bull, then the highest total wins', () => {
    const { s, go } = play(halveit, 2);
    for (let r = 1; r <= 5; r++) go('/ /');
    go('T1 D20 20 / T20 T19 - /'); expect(s.s.score).toEqual([3, 117]);
    go('/ / / /');                          // 19s and 20s missed: 0 and 29
    expect(s.s.score).toEqual([0, 29]);
    go('IB OB 20 / - - -');
    expect(s.g.over).toBe(true); expect(s.s.score).toEqual([75, 14]); expect(s.g.winners).toEqual([0]);
  });
  it('shares a tie', () => {
    const { s, go } = play(halveit, 3);
    for (let r = 1; r <= 9; r++) go('/ / /');
    expect(s.g.winners).toEqual([0, 1, 2]);
  });
});

describe('baseball', () => {
  it('counts runs on the inning’s number only', () => {
    const { s, go } = play(baseball, 2);
    go('1 D1 T1 / 20 IB 2 /'); expect(s.s.total).toEqual([6, 0]);
    go('2 1 T2'); expect(s.s.total[0]).toBe(10);
  });
  it('most runs after nine wins', () => {
    const { s, go } = play(baseball, 2);
    go('1 - - /');
    for (let i = 0; i < 17; i++) go('/');
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
  it('a tie goes to extra innings on the bull, between the leaders only', () => {
    const { s, go } = play(baseball, 3);
    go('1 - - / 1 - - / - - - /');
    for (let i = 0; i < 24; i++) go('/');
    expect(s.g.over).toBe(false); expect(s.g.round).toBe(10); expect([...s.g.out]).toEqual([false, false, true]);
    go('10 OB - / IB - -');                 // 10s do nothing now; outer 1 v inner 2
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([1]); expect(s.s.total).toEqual([2, 3, 0]);
  });
  it('shares the win if still level after inning 15', () => {
    const { s, go } = play(baseball, 2);
    for (let i = 0; i < 30; i++) go('/');
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0, 1]);
  });
  it('seventh-inning option halves a scoreless seventh', () => {
    const { s, go } = play(baseball, 2, { seventh: 'yes' });
    go('T1 T1 1 / T1 - - /');
    for (let i = 0; i < 10; i++) go('/');
    go('- - - / 7 - - /'); expect(s.s.total).toEqual([3, 4]);
    const b = play(baseball, 2); b.go('T1 T1 1 /'); for (let i = 0; i < 13; i++) b.go('/');
    expect(b.s.s.total[0]).toBe(7);
  });
});

describe('high score', () => {
  it('adds everything up and the top total wins after eight rounds', () => {
    const { s, go } = play(highscore, 2);
    go('T20 IB OB / D5 1 - /'); expect(s.s.score).toEqual([135, 11]);
    for (let i = 0; i < 14; i++) go('/');
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
  it('shares a tie and respects the rounds option', () => {
    const { s, go } = play(highscore, 2, { rounds: 5 });
    for (let i = 0; i < 9; i++) go('/');
    expect(s.g.over).toBe(false); go('/'); expect(s.g.winners).toEqual([0, 1]);
  });
});

describe('golf', () => {
  it('only the last dart counts', () => {
    const { s, go } = play(golf, 2);
    go('1 T1 - /'); expect(s.s.card[0][0]).toBe(5);
    go('- - 1 /'); expect(s.s.card[1][0]).toBe(3);
  });
  it('stop here keeps the score; a double ends the hole at once', () => {
    const { s, go } = play(golf, 2);
    go('T1'); expect(s.s.lie).toBe(2);
    expect(s.apply({ t: 'c', v: 'stop' })).toBe(true);
    expect(s.g.awaiting).toBe(true); expect(s.s.card[0][0]).toBe(2);
    go('/ D1'); expect(s.g.awaiting).toBe(true); expect(s.s.card[1][0]).toBe(1);
  });
  it('cannot stop before throwing or after the third dart', () => {
    const { s, go } = play(golf, 2);
    expect(s.apply({ t: 'c', v: 'stop' })).toBe(false);
    go('1 1 1'); expect(s.apply({ t: 'c', v: 'stop' })).toBe(false);
  });
  it('lowest total wins, ties share, the bull is a miss', () => {
    const { s, go } = play(golf, 2);
    go('IB - - / - - 1 /'); expect(s.s.total).toEqual([5, 3]);
    for (let i = 0; i < 16; i++) go('/');
    expect(s.g.over).toBe(true); expect(s.s.total).toEqual([45, 43]); expect(s.g.winners).toEqual([1]);
    const b = play(golf, 3, { holes: 18 });
    for (let i = 0; i < 54; i++) b.go('/');
    expect(b.s.g.winners).toEqual([0, 1, 2]); expect(b.s.s.total[0]).toBe(90);
  });
});

describe('noughts and crosses', () => {
  it('claims free squares and wins with a line', () => {
    const { s, go } = play(noughts, 2);
    go('12 5 12 / 12 OB - /');              // P2 can’t take 12, takes the middle
    expect(s.s.cells[0]).toBe(0); expect(s.s.cells[4]).toBe(1);
    go('D20 T18'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]); expect(s.s.line).toEqual([0, 1, 2]);
  });
  it('a full grid with no line is a draw', () => {
    const { s, go } = play(noughts, 2);
    // X: 12 20 6 16 15   O: 18 11 bull 3
    go('12 20 - / 18 11 IB / 6 16 - / 3 - - / 15');
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0, 1]);
  });
  it('doubles only: singles and the outer bull do nothing', () => {
    const { s, go } = play(noughts, 2, { beds: 'doubles' });
    go('20 T20 OB'); expect(s.s.cells.every(c => c < 0)).toBe(true);
    go('/ D20 IB -'); expect(s.s.cells[1]).toBe(1); expect(s.s.cells[4]).toBe(1);
  });
  it('a treble steals, except the middle, and only when stealing is on', () => {
    const off = play(noughts, 2); off.go('20 - - / T20'); expect(off.s.s.cells[1]).toBe(0);
    const { s, go } = play(noughts, 2, { steal: 'yes' });
    go('20 OB - / T20 20 IB'); expect(s.s.cells[1]).toBe(1); expect(s.s.cells[4]).toBe(0);
    go('/ 12 18 T20'); expect(s.g.winners).toEqual([0]);   // steals it back to finish the top row
  });
  it('round limit: more squares wins', () => {
    const { s, go } = play(noughts, 2);
    go('20 - - /'); for (let i = 0; i < 39; i++) go('/');
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
});

describe('knockout', () => {
  it('first turn is free, then beat it or lose a life; ties lose', () => {
    const { s, go } = play(knockout, 3);
    go('- - - /'); expect(s.s.lives).toEqual([3, 3, 3]); expect(s.s.target).toBe(0);
    go('1 - - /'); expect(s.s.lives[1]).toBe(3);          // 1 beats 0
    go('1 - - /'); expect(s.s.lives[2]).toBe(2);          // tie loses
    go('- - - /'); expect(s.s.lives[0]).toBe(2);          // 0 v 1
    go('- - - /'); expect(s.s.lives[1]).toBe(2);          // 0 v 0 is a tie
    expect(s.s.target).toBe(0);
  });
  it('a losing total still becomes the new target', () => {
    const { s, go } = play(knockout, 2);
    go('T20 T20 T20 / 5 - - /'); expect(s.s.lives[1]).toBe(2); expect(s.s.target).toBe(5);
    go('6 - -'); expect(s.s.through).toBe(true); go('/'); expect(s.s.lives[0]).toBe(3);
  });
  it('last player in wins', () => {
    const { s, go } = play(knockout, 2, { lives: 1 });
    go('20 - - / 20 - -'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
    const b = play(knockout, 3, { lives: 1 });
    b.go('20 - - / 5 - - / 6 - - / 7 - - / 8 - - /');
    expect([...b.s.g.out]).toEqual([false, true, false]); expect(b.s.g.over).toBe(false);
    b.go('- - -'); expect(b.s.g.winners).toEqual([2]);   // P1 fails to beat P3’s 7
  });
});

describe('sudden death', () => {
  it('the lowest of the round is out once everyone has thrown', () => {
    const { s, go } = play(suddendeath, 3);
    go('1 - - / 20 - - /'); expect(s.g.out.some(Boolean)).toBe(false);
    go('5 - -'); expect([...s.g.out]).toEqual([true, false, false]);
    go('/ 3 - - / 3 - -'); expect([...s.g.out]).toEqual([true, false, false]); // tie: nobody out
    go('/ 3 - - / 4 - -'); expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([2]);
  });
  it('a tie for lowest saves everyone, even if all tie', () => {
    const { s, go } = play(suddendeath, 4);
    go('1 - - / 1 - - / 20 - - / 20 - - /'); expect(s.g.out.some(Boolean)).toBe(false);
    go('/ / / /'); expect(s.g.out.some(Boolean)).toBe(false); expect(s.g.round).toBe(3);
  });
  it('three lives', () => {
    const { s, go } = play(suddendeath, 3, { lives: 3 });
    for (let i = 0; i < 2; i++) go('- - - / 1 - - / 1 - - /');
    expect(s.s.lives).toEqual([1, 3, 3]); expect(s.g.out[0]).toBe(false);
    go('- - - / 1 - - / 1 - - /'); expect(s.g.out[0]).toBe(true);
  });
  it('round limit: most points overall takes it', () => {
    const { s, go } = play(suddendeath, 3);
    go('20 - - / 1 - - / 1 - - /');
    for (let i = 0; i < 19 * 3; i++) go('/');
    expect(s.g.over).toBe(true); expect(s.g.winners).toEqual([0]);
  });
});
