import type { G, GameDef, Hit } from '../../engine/types';
import { neighbours, pts } from '../../engine/hits';

export const LO = 30, HI = 100, PUFF = 25;
export interface Balloon {
  air: number;
  burst: number;        // hidden: the balloon pops when air reaches this
  count: number;        // which balloon we're on, from 1
  lives: number[];
  turn: number;         // air this player has added this turn
  landed: number;       // darts on the board this turn
  dared: boolean;       // the current player can't stop early
  dare: boolean;        // the next player will be dared
  /** size of the balloon that just popped, until the next player steps up; 0 otherwise */
  popped: number;
  last: number;         // what the latest dart did to the air, for the stage
  ticks: number;
  pops: number[]; pumped: number[]; dares: number[];
}
const fresh = (s: Balloon, g: G) => { s.air = 0; s.burst = LO + g.int(HI - LO + 1); s.count++; };

function pop(s: Balloon, g: G) {
  const p = g.p;
  s.popped = s.air; s.lives[p]--; s.pops[p]++; s.dare = false;
  g.fx({ k: 'boom', text: 'Pop!', say: s.lives[p] > 0 ? `Pop! ${g.names[p]} loses a life` : 'Pop!' });
  if (s.lives[p] <= 0) { g.eliminate(p); g.fx({ k: 'out', text: `${g.names[p]} is out!`, say: `${g.names[p]} is out` }); }
  fresh(s, g);
  g.endTurn();
  const alive = g.names.map((_, i) => i).filter(i => !g.out[i]);
  if (alive.length <= 1) {
    const w = alive.length ? alive : [p];
    g.fx({ k: 'win', p: w[0], text: 'Last one left!', say: `${g.names[w[0]]} wins!` });
    g.win(w);
  }
}
function puff(s: Balloon, v: number, g: G) {
  const was = s.air;
  s.air = Math.max(0, s.air + v); s.last = s.air - was; s.ticks++;
  if (v > 0) { s.turn += v; s.pumped[g.p] += v; }
  if (s.air >= s.burst) { pop(s, g); return true; }
  return false;
}

export const balloon: GameDef<Balloon> = {
  id: 'balloon', name: 'Pop!', tag: 'Pump it up. Don’t be the one who pops it.', group: 'party', colour: 'tomato', min: 2, max: 8, mins: '10 min',
  rules: {
    goal: 'Everyone pumps the same balloon. Be anywhere else when it pops.',
    turn: [
      'Every dart pumps its score into the balloon: a single 5 adds 5, a treble 20 adds 60. So aim small.',
      'Once you’ve landed at least one dart on the board you can press Stop here and pass the balloon on.',
      'The balloon has a secret bursting point. If your dart takes it there, it pops, you lose a life and a new balloon is blown up.',
      'Land all three darts without a pop and the next player is dared: they have to throw all three as well.',
    ],
    scoring: [
      ['Any number', 'Pumps in its score, doubles and trebles included'],
      ['Outer bull', 'Lets 25 out'],
      ['Inner bull', 'Lets 50 out'],
      ['Off the board', 'Doesn’t count as a dart landed. Miss with all three and the balloon gets a puff of 25'],
      ['Off the board when you’re dared', 'A puff of 25 for every dart that misses'],
    ],
    win: 'Lose your last life and you’re out. The last player left wins.',
    notes: [
      { q: 'When does it pop?', a: `Each balloon pops somewhere between ${LO} and ${HI}, picked at random and kept secret. The number on the balloon is how much air is in it. Under ${LO} it’s always safe.` },
      { q: 'How does a dare work?', a: 'If you land all three darts and the balloon survives, the next player gets no Stop here button. If they land all three and survive, the dare passes on again. A pop, or a dared player missing the board, ends the chain.' },
      { q: 'Can I duck a dare by pressing End turn?', a: 'You can, but darts you don’t throw count as misses, and when you’re dared every miss is a puff of 25.' },
      { q: 'What if I’m not dared and press End turn?', a: 'It’s the same as Stop here if you’ve landed a dart. If you haven’t landed any, it counts as three misses: one puff of 25.' },
      { q: 'Can the bull take the balloon below zero?', a: 'No. An empty balloon stays empty.' },
      { q: 'Does a new balloon carry anything over?', a: 'No. It starts empty with a new secret bursting point, and nobody is dared.' },
    ],
    tip: 'A small first dart is a gift. Stop there, or throw two more and drop the next player right in it.',
  },
  options: [{ key: 'lives', label: 'Lives', def: 3, choices: [{ v: 1, label: '1' }, { v: 2, label: '2' }, { v: 3, label: '3' }, { v: 5, label: '5' }], help: 'With six or more players, two lives keeps it snappy.' }],
  init(g) {
    const z = () => Array(g.n).fill(0);
    const s: Balloon = { air: 0, burst: 0, count: 0, lives: Array(g.n).fill(Number(g.opts.lives) || 3), turn: 0, landed: 0, dared: false, dare: false, popped: 0, last: 0, ticks: 0, pops: z(), pumped: z(), dares: z() };
    fresh(s, g);
    return s;
  },
  turnStart(s) { s.dared = s.dare; s.dare = false; s.turn = 0; s.landed = 0; s.popped = 0; s.last = 0; },
  dart(s, h, g) {
    if (!h.m) {
      if (s.dared) { if (!puff(s, PUFF, g)) g.fx({ k: 'bad', text: 'Big puff!' }); }
      else if (g.darts.length >= g.dartsPerTurn && !s.landed) { if (!puff(s, PUFF, g)) g.fx({ k: 'bad', text: 'Big puff!', say: 'Three misses. That’s a big puff.' }); }
      else s.last = 0;
      return;
    }
    s.landed++;
    if (h.n === 25) {
      const out = s.air;
      puff(s, h.m === 2 ? -50 : -25, g);
      g.fx({ k: 'heal', text: out ? 'Phew!' : undefined, say: out ? `${out - s.air} let out` : undefined });
      return;
    }
    if (puff(s, pts(h), g)) return;
    g.fx({ k: s.air >= LO ? 'alarm' : 'climb' });
  },
  turnEnd(s, g) {
    if (g.over || s.popped || s.landed < g.dartsPerTurn) return;
    s.dare = true; s.dares[g.p]++;
    g.fx({ k: 'good', text: 'Dare!', say: 'All three. That’s a dare.' });
  },
  choices: (s, g) => !s.dared && s.landed > 0 && g.darts.length < g.dartsPerTurn ? [{ v: 'stop', label: 'Stop here' }] : [],
  choose(s, v, g) { g.endTurn(); },
  botChoice: s => s.turn >= 8 ? 'stop' : null,
  score: (s, p, g) => ({ main: g.out[p] ? 'Out' : s.lives[p], sub: g.out[p] ? '' : s.lives[p] === 1 ? 'life' : 'lives' }),
  prompt(s, g) {
    if (s.dared) return 'You’re dared! Throw all three';
    return s.landed ? 'Stop here, or risk another?' : s.air >= LO ? 'Careful! It could pop any time' : 'Aim small and pump it gently';
  },
  paint: s => ({ lit: s.air >= LO ? ['25'] : [] }),
  aim(): Hit {
    const cost = (n: number) => { const [a, b] = neighbours(n); return 0.6 * n + 0.2 * (a + b); };
    let best = 1;
    for (let n = 2; n <= 20; n++) if (cost(n) < cost(best)) best = n;
    return { n: best, m: 1 };
  },
  stats: (s, p) => ({ 'Lives left': s.lives[p], 'Dares set': s.dares[p], 'Air pumped': s.pumped[p] }),
};
