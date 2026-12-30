import type { G, GameDef } from '../../engine/types';
import { ORDER, S } from '../../engine/hits';

export interface Castle {
  num: number[]; h: number[]; top: number;
  /** ticks that replay the build and the knock-down animations */
  up: number[]; hit: number[]; ev: number; safe: boolean[]; home: number[]; used: number[];
  laid: number[]; smashed: number[]; peak: number[];
}
const CAP = 20;
/** Everyone gets the same number of turns: of those who finished this round, the fewest darts wins. */
function finish(home: number[], used: number[], g: G) {
  const few = Math.min(...home.map(p => used[p])), w = home.filter(p => used[p] === few), name = `${g.names[w[0]]} wins!`;
  g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'Dead heat!' : name.length <= 16 ? name : 'Winner!', say: w.length > 1 ? 'A dead heat! They share the win.' : name });
  g.win(w);
}

const tallest = (s: Castle, skip = -1) => { const top = Math.max(...s.h.filter((_, i) => i !== skip)); return s.h.flatMap((a, i) => a === top && i !== skip ? [i] : []); };
function knock(s: Castle, q: number, by: number, g: G) {
  const k = s.h[q] >= s.top ? 0 : Math.min(by, s.h[q]);
  if (!k) return 0;
  s.h[q] -= k; s.hit[q] = ++s.ev; s.smashed[g.p] += k;
  return k;
}

export const castle: GameDef<Castle> = {
  id: 'castle', name: 'Castle Clash', tag: 'Build your tower and knock theirs down.', group: 'party', colour: 'sky', min: 2, max: 8, mins: '12 min',
  rules: {
    goal: 'Be the first to build your tower 12 bricks high.',
    turn: [
      'Every castle is given its own number, shown on its gate and coloured in on the board.',
      'Hit your own number to lay bricks on your tower.',
      'Hit a rival’s number to knock bricks off theirs.',
      'Hit the bull to fire the catapult at the tallest rival tower.',
    ],
    scoring: [
      ['Your number', 'Single lays 1 brick, double 2, treble 3'], ['A rival’s number', 'Single knocks off 1 brick, double 2, treble 3, then they raise their shield'],
      ['Outer bull', 'Knocks 2 bricks off the tallest rival tower'], ['Inner bull', 'Knocks 4 bricks off the tallest rival tower'], ['Anything else', 'Nothing happens'],
    ],
    win: 'Reach full height and your castle is finished and can’t be knocked down. Everyone gets the same number of turns, so the round is played out. If someone else also finishes in that round, whoever needed fewer darts that turn wins, and if that’s level too they share it. If nobody has finished after 20 rounds, the tallest tower wins, and towers level at the top share it.',
    notes: [
      { q: 'What does the shield do?', a: 'A tower that has had bricks knocked off by a hit on its number is shielded from more of those hits until its own player has had a turn. So each tower takes one hit a round at most, apart from the catapult, which ignores shields.' },
      { q: 'What if a rival has no bricks?', a: 'Then there is nothing to knock off. A tower can’t go below the ground, and spare knocks are wasted.' },
      { q: 'Which tower does the catapult hit when rivals are level?', a: 'Every rival tower that is level tallest takes the hit. Your own tower is never in the firing line.' },
      { q: 'Can I be knocked down before I’ve had a turn?', a: 'There is nothing to knock down until you’ve built something, so no.' },
      { q: 'How are the numbers chosen?', a: 'They are spread evenly round the board from a random starting point.' },
      { q: 'What does the tower height option change?', a: 'Only how many bricks you need: 8 for a quick skirmish, 12 for the standard game, 16 for a long siege.' },
    ],
    tip: 'A treble on a rival’s number undoes a whole turn of their building. Save it for the tower that’s nearly finished.',
  },
  options: [{ key: 'top', label: 'Tower height', def: 12, choices: [{ v: 8, label: 'Skirmish, 8' }, { v: 12, label: 'Standard, 12' }, { v: 16, label: 'Siege, 16' }], help: 'How many bricks win the game.' }],
  init: g => {
    const z = () => Array(g.n).fill(0), start = g.int(20);
    return { num: Array.from({ length: g.n }, (_, i) => ORDER[(start + Math.floor(i * 20 / g.n)) % 20]), h: z(), top: Number(g.opts.top) || 12, up: z(), hit: z(), ev: 0, safe: Array(g.n).fill(false), home: [], used: z(), laid: z(), smashed: z(), peak: z() };
  },
  dart(s, h, g) {
    const p = g.p;
    if (!h.m) return;
    if (h.n === 25) {
      let k = 0;
      for (const q of tallest(s, p)) k += knock(s, q, h.m * 2, g);
      if (k) g.fx({ k: 'boom', text: 'Catapult!', say: 'Catapult! Down comes the tallest tower' });
      return;
    }
    const q = s.num.indexOf(h.n);
    if (q < 0) return;
    if (q !== p) {
      if (s.safe[q]) return;
      const near = s.h[q] >= s.top - 3, k = knock(s, q, h.m, g);
      if (k) { s.safe[q] = true; g.fx({ k: 'splat', p: q, text: k >= 3 ? 'Smashed!' : near ? 'Not so fast!' : undefined, say: `${k} off ${g.names[q]}` }); }
      return;
    }
    const k = Math.min(h.m, s.top - s.h[p]);
    s.h[p] += k; s.laid[p] += k; s.up[p] = ++s.ev; s.peak[p] = Math.max(s.peak[p], s.h[p]);
    if (s.h[p] >= s.top) { s.home.push(p); s.used[p] = g.darts.length; g.fx({ k: 'great', text: 'Castle built!', say: `${g.names[p]} has built the castle!` }); g.endTurn(); return; }
    g.fx({ k: 'claim', text: h.m === 3 ? 'Three bricks!' : undefined });
  },
  turnEnd(s, g) { s.safe[g.p] = false; },
  roundEnd(s, g) {
    if (s.home.length) { finish(s.home, s.used, g); return; }
    if (g.round < CAP) return;
    const w = tallest(s);
    g.fx({ k: 'win', p: w[0], text: 'Time’s up!', say: 'That’s the last round. The tallest tower wins.' });
    g.win(w);
  },
  score: (s, p) => ({ main: s.h[p], sub: `Number ${s.num[p]}` }),
  prompt: (s, g) => s.home.length ? `Last chance! Hit ${s.num[g.p]}` : `Hit ${s.num[g.p]} to build`,
  paint(s, g) {
    const own: Record<string, number> = {};
    s.num.forEach((n, i) => { own[n] = i; });
    return { own, lit: [String(s.num[g.p])] };
  },
  aim(s, g) {
    const p = g.p, left = g.dartsPerTurn - g.darts.length;
    if (s.home.length) return S(s.num[p]);
    let foe = -1;
    for (let q = 0; q < g.n; q++) if (q !== p && !s.safe[q] && s.h[q] >= s.top - 3 && s.h[q] > s.h[p] && (foe < 0 || s.h[q] > s.h[foe])) foe = q;
    if (foe >= 0 && s.top - s.h[p] > left) return S(s.num[foe]);
    return S(s.num[p]);
  },
  stats: (s, p) => ({ 'Bricks laid': s.laid[p], 'Bricks knocked off': s.smashed[p], 'Tallest tower': s.peak[p] }),
};
