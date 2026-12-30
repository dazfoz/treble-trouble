import type { GameDef } from '../../engine/types';
import { T, pts } from '../../engine/hits';

export interface Knockout {
  lives: number[]; max: number;
  target: number;          // total to beat; -1 while the first turn is free
  setter: number;          // who set it, or -1
  turn: number;            // this turn so far
  through: boolean;        // already past the target this turn
  fell: boolean;           // this turn has just cost a life
  blow: number;            // counts lives lost, to replay the animation
  hurt: number;            // player who last lost a life, or -1
  best: number[]; beaten: number[]; last: number[];
}

export const knockout: GameDef<Knockout> = {
  id: 'knockout', name: 'Knockout', tag: 'Beat the score before you, or lose a life.', group: 'classic', colour: 'tomato', min: 2, max: 8, mins: '10 min',
  rules: {
    goal: 'Keep beating the score of the player before you, and be the last one with a life left.',
    turn: [
      'The very first turn of the game is free: whatever that player scores becomes the first score to beat.',
      'After that, throw three darts and score more than the player before you did.',
      'Beat it and you’re safe. Match it or fall short and you lose a life.',
      'Either way, your total becomes the score the next player has to beat.',
    ],
    scoring: [['Your three darts', 'Added up as normal: doubles and trebles count, outer bull 25, inner bull 50'], ['More than the score to beat', 'Safe'], ['The same, or less', 'Lose a life'], ['No lives left', 'You’re out']],
    win: 'When you lose your last life you’re out. The last player left in wins.',
    notes: [
      { q: 'What if I tie the score?', a: 'A tie loses. You have to score more.' },
      { q: 'I lost a life with a low score. What does the next player have to beat?', a: 'Your low score. The score to beat is always the last total thrown, even by a player who just lost a life or went out.' },
      { q: 'Should I stop once I’ve beaten it?', a: 'No. Keep throwing: the more you score, the harder you make it for the next player.' },
      { q: 'Someone threw 180. Now what?', a: 'It can’t be beaten, so the next player loses a life. What they score is the new score to beat.' },
      { q: 'How many lives?', a: 'Three each, unless you change it to one or five before you start.' },
    ],
    tip: 'Sit after the weakest thrower if you can. Their score is the one you’ll be chasing all night.',
  },
  options: [{ key: 'lives', label: 'Lives', def: 3, choices: [{ v: 1, label: '1' }, { v: 3, label: '3' }, { v: 5, label: '5' }] }],
  init: g => {
    const z = () => Array(g.n).fill(0), n = Number(g.opts.lives);
    return { lives: Array(g.n).fill(n), max: n, target: -1, setter: -1, turn: 0, through: false, fell: false, blow: 0, hurt: -1, best: z(), beaten: z(), last: Array(g.n).fill(-1) };
  },
  turnStart(s) { s.turn = 0; s.through = false; s.fell = false; },
  dart(s, h, g) {
    s.turn += pts(h);
    if (s.target >= 0 && !s.through && s.turn > s.target) { s.through = true; g.fx({ k: 'heal', text: 'Safe!', say: 'Safe' }); }
    else if (pts(h) >= 50) g.fx({ k: 'great' });
    else if (!h.m) g.fx({ k: 'bad' });
  },
  turnEnd(s, g) {
    const p = g.p, v = s.turn;
    s.best[p] = Math.max(s.best[p], v); s.last[p] = v;
    if (s.target >= 0 && v <= s.target) {
      s.lives[p]--; s.blow++; s.hurt = p; s.fell = true;
      if (s.lives[p] <= 0) { g.eliminate(p); g.fx({ k: 'out', text: 'Knocked out!', say: `${g.names[p]} is knocked out` }); }
      else g.fx({ k: 'zap', text: 'Life lost!', say: v === s.target ? 'A tie loses. Life lost.' : `${v}. Not enough` });
    } else {
      if (s.target >= 0) s.beaten[p]++;
      g.fx({ k: 'tick', say: `${v} to beat` });
    }
    s.target = v; s.setter = p;
    const alive = g.names.map((_, i) => i).filter(i => !g.out[i]);
    if (alive.length <= 1) {
      const w = alive.length ? alive : [p];
      g.fx({ k: 'win', p: w[0], text: 'Last one in!', say: `${g.names[w[0]]} is the last one standing!` });
      g.win(w);
    }
  },
  score: (s, p, g) => ({ main: g.out[p] ? 'Out' : s.lives[p], sub: g.out[p] ? undefined : s.lives[p] === 1 ? 'life left' : 'lives' }),
  prompt: s => s.target < 0 ? 'Free turn. Set a big score' : s.through ? 'Safe! Now make it hard to beat' : s.target >= 180 ? '180 can’t be beaten. Bad luck' : `Beat ${s.target}: ${s.target - s.turn + 1} more needed`,
  paint: () => ({ lit: ['T20'], hint: true }),
  aim: () => T(20),
  stats: (s, p) => ({ 'Best turn': s.best[p], 'Scores beaten': s.beaten[p], 'Lives left': s.lives[p] }),
};
