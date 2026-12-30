import type { G, GameDef } from '../../engine/types';
import { S, T } from '../../engine/hits';

/** closed[n] for n = 1..20; index 0 is unused. `turns` counts the scorer's turns this half. */
export interface Scram {
  stopper: number; half: number; closed: boolean[]; pts: number[]; turns: number;
  turn: number; best: number[]; shut: number[]; last: number; slams: number;
}
/** Most scoring turns in one half. */
export const CAP = 20;
const fresh = () => Array.from({ length: 21 }, (_, i) => i === 0);
export const openCount = (s: Scram) => s.closed.filter(c => !c).length;
const top = (s: Scram) => { for (let n = 20; n >= 1; n--) if (!s.closed[n]) return n; return 20; };

function endHalf(s: Scram, g: G) {
  if (s.half === 1) {
    s.half = 2; s.stopper = 1 - s.stopper; s.closed = fresh(); s.turns = 0; s.last = 0;
    g.fx({ k: 'legwin', text: 'Swap over!', say: `All change. ${g.names[s.stopper]} is the stopper now`, p: s.stopper });
    g.endTurn();
    return;
  }
  const [a, b] = s.pts, w = a === b ? [0, 1] : a > b ? [0] : [1];
  g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'A draw!' : `${g.names[w[0]]} wins!`, say: w.length > 1 ? `It’s a draw, ${a} all` : `${g.names[w[0]]} wins, ${Math.max(a, b)} to ${Math.min(a, b)}` });
  g.win(w);
}

export const scram: GameDef<Scram> = {
  id: 'scram', name: 'Scram', tag: 'One shuts numbers, one scores. Then swap.', group: 'classic', colour: 'tomato', min: 2, max: 2, mins: '10 min',
  rules: {
    goal: 'Score as many points as you can before your opponent shuts every number, then swap jobs and stop them doing the same.',
    turn: [
      'The game has two halves. In each half one player is the stopper and the other is the scorer. The stopper throws first.',
      'Stopper: any hit on a number from 1 to 20 shuts that number for the rest of the half.',
      'Scorer: every dart in a number that is still open scores its full value, doubles and trebles included.',
      'When all twenty numbers are shut the half ends at once and you swap jobs, with every number open again.',
    ],
    scoring: [
      ['Stopper hits an open number', 'That number is shut. The ring doesn’t matter'],
      ['Scorer hits an open number', 'Single scores the number, double twice, treble three times'],
      ['Scorer hits a shut number', 'Nothing'],
      ['Either bull, or a miss', 'Nothing for either player'],
    ],
    win: 'After both halves the higher total wins. Equal totals are a draw and both players share the win.',
    notes: [
      { q: 'Who goes first after the swap?', a: 'The new stopper, because the half ended on the old stopper’s dart and play simply passes on.' },
      { q: 'The stopper shuts the last number with their first dart. What about the other two?', a: 'They aren’t thrown. The half is over the moment the last number shuts.' },
      { q: 'Does the scorer get a last turn?', a: 'No. Once the last number is shut there is nothing left to score on.' },
      { q: 'What if the stopper just can’t finish?', a: `A half also ends once the scorer has had ${CAP} turns, however many numbers are still open. If the first half ends that way the new scorer throws first.` },
    ],
    tip: 'Stoppers: shut 20, 19 and 18 first. Scorers: follow the highest number still open and go for its treble.',
  },
  init: g => ({ stopper: g.p, half: 1, closed: fresh(), pts: [0, 0], turns: 0, turn: 0, best: [0, 0], shut: [0, 0], last: 0, slams: 0 }),
  turnStart(s) { s.turn = 0; },
  dart(s, h, g) {
    const p = g.p;
    if (!h.m || h.n > 20 || s.closed[h.n]) return;
    if (p === s.stopper) {
      s.closed[h.n] = true; s.shut[p]++; s.last = h.n; s.slams++;
      const left = openCount(s);
      if (!left) { g.fx({ k: 'boom', text: 'All shut!' }); endHalf(s, g); }
      else g.fx({ k: 'claim', say: left === 1 ? 'One to go' : `${h.n} shut` });
    } else {
      const v = h.n * h.m;
      s.pts[p] += v; s.turn += v; s.best[p] = Math.max(s.best[p], s.turn);
      g.fx(h.m === 3 ? { k: 'great', text: `+${v}`, say: `Treble ${h.n}` } : { k: 'coin' });
    }
  },
  turnEnd(s, g) {
    if (g.p === s.stopper || g.over) return;
    if (++s.turns >= CAP) { g.fx({ k: 'tick', text: 'Time’s up!' }); endHalf(s, g); }
  },
  score: (s, p) => ({ main: s.pts[p], sub: s.stopper === p ? 'Stopper' : 'Scorer' }),
  prompt: (s, g) => g.p === s.stopper ? 'Any hit shuts that number' : 'Score on the open numbers',
  paint(s) { return { lit: s.closed.flatMap((c, n) => c ? [] : [String(n)]) }; },
  aim: (s, g) => g.p === s.stopper ? S(top(s)) : T(top(s)),
  stats: (s, p) => ({ Points: s.pts[p], 'Best turn': s.best[p] }),
};
