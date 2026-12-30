import type { G, GameDef } from '../../engine/types';
import { D, IB } from '../../engine/hits';

/** poss: who has the ball, or -1 before kick-off. `shots` counts goals so the stage can replay the shot. */
export interface Football { poss: number; goals: number[]; shots: number; scorer: number; tackles: number[]; kicks: number }
export const CAP = 30;
const need = (g: G) => Number(g.opts.goals) || 10;
const DOUBLES = [...Array.from({ length: 20 }, (_, i) => 'D' + (i + 1)), 'IB'];

export const football: GameDef<Football> = {
  id: 'football', name: 'Football', tag: 'Bull wins the ball. Doubles are goals.', group: 'classic', colour: 'tangerine', min: 2, max: 2, mins: '15 min',
  rules: {
    goal: 'Win the ball by hitting the bull, then score goals with doubles. First to ten goals wins.',
    turn: [
      'Nobody has the ball at the start. Hit either bull to kick off and take possession.',
      'While you have the ball, every double you hit is a goal. You keep the ball after scoring.',
      'While your opponent has the ball, your doubles count for nothing. Hit either bull to tackle and take the ball off them.',
      'Possession carries over from turn to turn until the other player hits a bull.',
    ],
    scoring: [
      ['Either bull, without the ball', 'You win possession. It is not a goal'],
      ['Any double, with the ball', 'One goal'],
      ['Inner bull, with the ball', 'One goal. It counts as a double'],
      ['Outer bull, with the ball', 'Nothing'],
      ['Any double, without the ball', 'Nothing'],
    ],
    win: `The first player to reach the goal target wins on the spot. If nobody has after ${CAP} rounds the final whistle blows: most goals wins, and a level score is a draw with the win shared.`,
    notes: [
      { q: 'I win the ball with my first dart. Can I score with the next two?', a: 'Yes. Possession changes the moment the bull is hit, so any doubles after it in the same turn are goals.' },
      { q: 'Does the inner bull that wins the ball also count as a goal?', a: 'No. That dart only wins possession. An inner bull is a goal only if you already had the ball when you threw it.' },
      { q: 'Does the ball go back to the middle after a goal?', a: 'No. The scorer keeps possession until they are tackled.' },
      { q: 'What does the goals option change?', a: 'Only the target. Play first to five for a quick match or first to ten for the full ninety minutes.' },
    ],
    tip: 'Any double counts, so pick your favourite and stick to it. Without the ball, don’t waste darts at doubles: go for the bull.',
  },
  options: [{ key: 'goals', label: 'First to', def: 10, choices: [{ v: 10, label: '10 goals' }, { v: 5, label: '5 goals' }] }],
  init: () => ({ poss: -1, goals: [0, 0], shots: 0, scorer: -1, tackles: [0, 0], kicks: 0 }),
  dart(s, h, g) {
    const p = g.p;
    if (!h.m) return;
    if (s.poss !== p) {
      if (h.n !== 25) return;
      const first = s.poss < 0;
      s.poss = p; s.tackles[p]++; s.kicks++;
      g.fx({ k: 'claim', text: first ? 'Kick-off!' : 'Tackle!', say: first ? `${g.names[p]} kicks off` : `${g.names[p]} wins the ball` });
      return;
    }
    if (h.m !== 2) return;
    s.goals[p]++; s.shots++; s.scorer = p;
    const [a, b] = s.goals;
    if (s.goals[p] >= need(g)) { g.fx({ k: 'win', text: 'Full time!', say: `Goal! ${g.names[p]} wins ${Math.max(a, b)} ${Math.min(a, b)}` }); g.win([p]); return; }
    g.fx({ k: 'great', text: 'Goal!', say: `Goal! ${a === b ? `${a} all` : `${a} ${b}`}` });
  },
  roundEnd(s, g) {
    if (g.round < CAP) return;
    const [a, b] = s.goals, w = a === b ? [0, 1] : a > b ? [0] : [1];
    g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'It’s a draw!' : 'Full time!', say: w.length > 1 ? `Full time. ${a} all` : `Full time. ${g.names[w[0]]} wins ${Math.max(a, b)} ${Math.min(a, b)}` });
    g.win(w);
  },
  score: (s, p) => ({ main: s.goals[p], sub: s.poss === p ? 'Has the ball' : '' }),
  prompt: (s, g) => s.poss === g.p ? 'You have the ball. Doubles score!' : s.poss < 0 ? 'Hit the bull to kick off' : 'Hit the bull to win the ball',
  paint: (s, g) => ({ lit: s.poss === g.p ? DOUBLES : ['25'] }),
  aim: (s, g) => s.poss === g.p ? D(16) : IB,
  stats: (s, p) => ({ Goals: s.goals[p], 'Times won the ball': s.tackles[p] }),
};
