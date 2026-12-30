import type { GameDef, Hit } from '../../engine/types';
import { D, IB, S, T } from '../../engine/hits';

/** Twelve targets: the numbers 20 down to 12, then doubles, trebles and the bull. marks[p][i] runs 0..3. */
export interface Mickey { marks: number[][]; last: number[]; nib: number }
export const TARGETS = ['20', '19', '18', '17', '16', '15', '14', '13', '12', 'Doubles', 'Trebles', 'Bull'];
export const SHORT = ['20', '19', '18', '17', '16', '15', '14', '13', '12', 'D', 'T', 'Bull'];
export const CAP = 25;
const DBL = 9, TRB = 10, BULL = 11;
export const closed = (s: Mickey, p: number) => s.marks[p].filter(m => m >= 3).length;
export const total = (s: Mickey, p: number) => s.marks[p].reduce((a, b) => a + b, 0);

export const mickey: GameDef<Mickey> = {
  id: 'mickey', name: 'Mickey Mouse', tag: 'Close 20 to 12, doubles, trebles and bull.', group: 'classic', colour: 'sky', min: 1, max: 8, mins: '20 min',
  rules: {
    goal: 'Be the first to close all twelve targets: the numbers 20 down to 12, doubles, trebles and the bull.',
    turn: [
      'Every target needs three marks to close it. You can work on them in any order.',
      'A single on a number from 12 to 20 gives one mark on that number, a double two and a treble three.',
      'Any double on the board, whatever its number, also gives one mark on doubles. Any treble also gives one mark on trebles.',
      'The outer bull gives one mark on the bull and the inner bull gives two.',
    ],
    scoring: [
      ['Single 12 to 20', 'One mark on that number'],
      ['Double 12 to 20', 'Two marks on that number and one mark on doubles'],
      ['Treble 12 to 20', 'Three marks on that number and one mark on trebles'],
      ['Double or treble of 1 to 11', 'One mark on doubles or on trebles'],
      ['Outer bull', 'One mark on the bull'],
      ['Inner bull', 'Two marks on the bull'],
    ],
    win: `The first player to close all twelve wins on the spot. If nobody has after ${CAP} rounds, the player with the most marks wins and equal marks share it.`,
    notes: [
      { q: 'Are there points, like in cricket?', a: 'No. This is a straight race to close everything, so extra hits on a closed target do nothing.' },
      { q: 'Does a double 16 still count for doubles when my 16 is already closed?', a: 'Yes. The mark on doubles is separate, and it counts as long as your doubles are still open.' },
      { q: 'Does the inner bull count as a double?', a: 'No. Bulls only ever count for the bull.' },
      { q: 'Does a treble give more than one mark on trebles?', a: 'No. Each treble is one mark on trebles, and each double is one mark on doubles.' },
    ],
    tip: 'Go for the trebles of your open numbers. A treble closes the number in one dart and ticks off a treble too.',
  },
  init: g => ({ marks: Array.from({ length: g.n }, () => Array(12).fill(0)), last: Array(g.n).fill(-1), nib: 0 }),
  dart(s, h, g) {
    if (!h.m) return;
    const p = g.p, m = s.marks[p], shut: number[] = [];
    let gained = 0;
    const add = (i: number, k: number) => {
      const was = m[i];
      m[i] = Math.min(3, was + k); gained += m[i] - was;
      if (was < 3 && m[i] === 3) shut.push(i);
      if (m[i] > was) s.last[p] = i;
    };
    if (h.n === 25) add(BULL, h.m);
    else {
      if (h.m === 2) add(DBL, 1);
      if (h.m === 3) add(TRB, 1);
      if (h.n >= 12) add(20 - h.n, h.m);
    }
    if (!gained) return;
    s.nib++;
    if (closed(s, p) === 12) { g.fx({ k: 'win', text: 'All closed!', say: `${g.names[p]} has closed the lot!` }); g.win([p]); return; }
    if (shut.length) {
      const i = shut[shut.length - 1], name = i < 9 ? `${TARGETS[i]}s` : TARGETS[i];
      g.fx({ k: 'claim', text: `${name} closed!`, say: shut.length > 1 ? 'Two closed with one dart' : `${name} closed` });
    } else g.fx({ k: gained >= 2 ? 'great' : 'good' });
  },
  roundEnd(s, g) {
    if (g.round < CAP) return;
    const best = Math.max(...g.names.map((_, p) => total(s, p))), w = g.names.flatMap((_, p) => total(s, p) === best ? [p] : []);
    g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'Shared win!' : `${g.names[w[0]]} wins!`, say: w.length > 1 ? 'Time’s up. It’s a tie' : `Time’s up. ${g.names[w[0]]} wins on marks` });
    g.win(w);
  },
  score: (s, p) => ({ main: closed(s, p), sub: `of 12 closed` }),
  prompt(s, g) {
    const m = s.marks[g.p], i = m.findIndex(v => v < 3);
    return i < 0 ? '' : i < 9 ? `Close your ${TARGETS[i]}s, or any open target` : i === DBL ? 'Any double counts' : i === TRB ? 'Any treble counts' : 'Hit the bull';
  },
  paint(s, g) {
    const m = s.marks[g.p], lit: string[] = [];
    for (let i = 0; i < 9; i++) if (m[i] < 3) lit.push(String(20 - i));
    if (m[BULL] < 3) lit.push('25');
    for (let n = 1; n <= 20; n++) { if (m[DBL] < 3) lit.push('D' + n); if (m[TRB] < 3) lit.push('T' + n); }
    return { lit };
  },
  aim(s, g): Hit {
    const m = s.marks[g.p], i = m.findIndex(v => v < 3);
    if (i >= 0 && i < 9) return m[TRB] < 3 ? T(20 - i) : m[DBL] < 3 && m[i] === 1 ? D(20 - i) : S(20 - i);
    return m[BULL] < 3 ? IB : m[TRB] < 3 ? T(20) : D(20);
  },
  stats: (s, p) => ({ 'Targets closed': closed(s, p), Marks: total(s, p) }),
};
