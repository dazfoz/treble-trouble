import type { G, GameDef } from '../../engine/types';
import { S, IB } from '../../engine/hits';

export interface Col {
  num: number;
  gap: number;    // rows between its lowest alien and the ground when the wave arrives
  size: number;   // aliens the column started with
  left: number;   // aliens still there; the lowest ones are zapped first
  zap: number;    // bumped on every zap, to replay the animation
  landed: boolean;
}
export interface Inv {
  cols: Col[];
  drop: number;   // rows the wave has come down
  wave: number; waves: number;
  extra: number;  // rows added or taken off by the difficulty setting
  shields: number;
  bomb: boolean;  // smart bomb still unused this wave
  zaps: number[];
  ticks: number;
  lost: number;   // bumped when a shield goes, for the stage
}
/** Each wave: column sizes, and how many rows up the lowest column starts. Every other column starts a row higher than the last. */
export const WAVES = [{ sizes: [2, 2, 2, 2, 2], base: 5 }, { sizes: [2, 2, 2, 3, 3, 3], base: 5 }, { sizes: [3, 3, 3, 3, 3, 3], base: 6 }];
const EXTRA: Record<string, number> = { easy: 1, normal: 0, hard: -1 };

/** Rows between a column's lowest alien and the ground. At 0 it has landed. */
export const height = (s: Inv, c: Col) => c.gap - s.drop + (c.size - c.left);

function arrive(s: Inv, g: G) {
  const w = WAVES[s.wave - 1], k = w.sizes.length, pool = Array.from({ length: 20 }, (_, i) => i + 1), nums: number[] = [];
  for (let i = 0; i < k; i++) nums.push(pool.splice(g.int(pool.length), 1)[0]);
  nums.sort((a, b) => a - b);
  const shuffle = (a: number[]) => { for (let i = a.length - 1; i > 0; i--) { const j = g.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sizes = shuffle([...w.sizes]), steps = shuffle(w.sizes.map((_, i) => i));
  s.cols = nums.map((num, i) => ({ num, gap: w.base + s.extra + steps[i], size: sizes[i], left: sizes[i], zap: 0, landed: false }));
  s.drop = 0; s.bomb = true;
}
function zap(s: Inv, c: Col, k: number, g: G) {
  const hit = Math.min(k, c.left);
  if (!hit) return 0;
  c.left -= hit; c.zap = ++s.ticks; s.zaps[g.p] += hit;
  return hit;
}
/** After a zap or a landing: next wave, or victory. */
function check(s: Inv, g: G) {
  if (g.over || s.cols.some(c => c.left > 0)) return;
  if (s.wave >= s.waves) {
    g.fx({ k: 'win', text: 'Earth is saved!', say: 'Every last alien zapped. Earth is saved!' });
    g.win(g.names.map((_, p) => p));
    return;
  }
  g.fx({ k: 'great', text: `Wave ${s.wave} clear!`, say: `Wave ${s.wave} clear. Here come some more.` });
  s.wave++;
  arrive(s, g);
}

export const invaders: GameDef<Inv> = {
  id: 'invaders', name: 'Alien Attack', tag: 'Zap the aliens before they land. Together.', group: 'party', colour: 'grape', min: 1, max: 8, coop: true, mins: '10 min',
  rules: {
    goal: 'Work together to zap three waves of aliens before they land and wreck your shields.',
    turn: [
      'The aliens come down in columns, and each column hangs over a number. Those numbers are lit on the board.',
      'Hit a column’s number to zap its lowest alien. A double zaps two and a treble three.',
      'After every turn, whoever’s turn it was, all the aliens drop one row.',
      'If a column’s lowest alien reaches the ground, the whole column crashes into the city and you lose one of your three shields.',
      'Zap every alien to clear the wave. The next wave arrives at once, with more of them.',
    ],
    scoring: [
      ['Single on a column’s number', 'Zaps 1 alien, the lowest'],
      ['Double', 'Zaps 2'],
      ['Treble', 'Zaps 3'],
      ['Outer bull', 'Smart bomb: zaps the lowest alien in every column. One smart bomb per wave'],
      ['Inner bull', 'Smart bomb that zaps the lowest two in every column'],
      ['Any other number', 'Nothing'],
    ],
    win: 'Clear all three waves and everybody wins. Lose your last shield and the aliens win, and everybody loses.',
    notes: [
      { q: 'How fast do they come down?', a: 'One row after each turn. The columns arrive in a staircase: the lowest starts five rows up, the next six, and so on, one row higher each time. Left alone, the lowest lands at the end of the fifth turn and then another lands every turn after. Each alien you zap from a column buys that column one more turn.' },
      { q: 'What do the waves look like?', a: 'Wave one is five columns of two. Wave two is six columns, three of two and three of three. Wave three is six columns of three, and it starts one row higher than the others.' },
      { q: 'We cleared the wave mid-turn. What about my other darts?', a: 'Use them on the new wave. It still drops a row when your turn ends.' },
      { q: 'What if a column lands when it’s the last one?', a: 'You lose the shield, and if you still have one left the wave counts as cleared.' },
      { q: 'We’ve used the smart bomb. What does a bull do now?', a: 'Nothing until the next wave, when you get a new one. The bull is lit while the bomb is ready.' },
      { q: 'What do the difficulty settings change?', a: 'Only how high each wave starts. Easy is one row higher than normal and hard is one row lower.' },
      { q: 'What is each player’s score?', a: 'The number of aliens they’ve zapped. It’s for bragging only: you win or lose as a team.' },
    ],
    tip: 'Always shoot the lowest column first, and talk to each other. A column with one alien left is still a lost shield if it lands.',
  },
  options: [{ key: 'level', label: 'Difficulty', def: 'normal', choices: [{ v: 'easy', label: 'Easy' }, { v: 'normal', label: 'Normal' }, { v: 'hard', label: 'Hard' }], help: 'Sets how high up each wave starts, and so how long you have.' }],
  init(g) {
    const s: Inv = { cols: [], extra: EXTRA[String(g.opts.level)] ?? 0, drop: 0, wave: 1, waves: WAVES.length, shields: 3, bomb: true, zaps: Array(g.n).fill(0), ticks: 0, lost: 0 };
    arrive(s, g);
    return s;
  },
  dart(s, h, g) {
    if (!h.m) return;
    if (h.n === 25) {
      if (!s.bomb) { g.fx({ k: 'tick' }); return; }
      s.bomb = false;
      let n = 0;
      for (const c of s.cols) n += zap(s, c, h.m, g);
      g.fx({ k: 'boom', text: 'Smart bomb!', say: `Smart bomb! ${n} aliens zapped` });
      check(s, g);
      return;
    }
    const c = s.cols.find(x => x.num === h.n && x.left > 0);
    if (!c) return;
    const n = zap(s, c, h.m, g);
    g.fx(n >= 3 ? { k: 'zap', text: 'Triple zap!' } : !c.left ? { k: 'pop' } : { k: 'zap' });
    check(s, g);
  },
  turnEnd(s, g) {
    s.drop++;
    for (const c of s.cols) {
      if (c.left <= 0 || height(s, c) > 0 || g.over) continue;
      c.left = 0; c.landed = true; s.shields--; s.lost = ++s.ticks;
      if (s.shields <= 0) {
        g.fx({ k: 'out', text: 'Invaded!', say: 'The aliens have landed. That’s the end of the world, then.' });
        g.win([]);
      } else g.fx({ k: 'boom', text: 'Shield down!', say: s.shields === 1 ? 'Shield down. One left!' : 'Shield down' });
    }
    check(s, g);
  },
  score: (s, p) => ({ main: s.zaps[p], sub: `Wave ${s.wave} of ${s.waves}` }),
  prompt(s) {
    const live = s.cols.filter(c => c.left > 0), low = live.filter(c => height(s, c) <= 1);
    if (low.length) return `Zap ${low.slice(0, 3).map(c => c.num).join(', ')}! Landing now`;
    const ns = live.map(c => c.num);
    return ns.length > 1 ? `Zap ${ns.slice(0, -1).join(', ')} or ${ns[ns.length - 1]}` : `Zap ${ns[0]}`;
  },
  paint: s => ({ lit: [...s.cols.filter(c => c.left > 0).map(c => String(c.num)), ...(s.bomb ? ['25'] : [])] }),
  aim(s) {
    const live = s.cols.filter(c => c.left > 0).sort((a, b) => height(s, a) - height(s, b) || a.left - b.left);
    return live.length ? S(live[0].num) : IB;
  },
  stats: (s, p) => ({ 'Aliens zapped': s.zaps[p], 'Waves cleared': s.wave - 1 + (s.cols.every(c => c.left <= 0) && s.shields > 0 ? 1 : 0) }),
};
