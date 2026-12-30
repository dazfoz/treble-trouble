import type { G, GameDef } from '../../engine/types';
import { ORDER, S } from '../../engine/hits';

export interface Derby {
  num: number[]; at: number[]; len: number;
  /** ticks that replay the gallop and the push-back animations */
  go: number[]; back: number[]; ev: number; safe: boolean[]; home: number[]; used: number[];
  pushes: number[]; lengths: number[]; led: number[];
}
const CAP = 20;
/** Everyone gets the same number of turns: of those who finished this round, the fewest darts wins. */
function finish(home: number[], used: number[], g: G) {
  const few = Math.min(...home.map(p => used[p])), w = home.filter(p => used[p] === few), name = `${g.names[w[0]]} wins!`;
  g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'Dead heat!' : name.length <= 16 ? name : 'Winner!', say: w.length > 1 ? 'A dead heat! They share the win.' : name });
  g.win(w);
}

const front = (s: Derby) => { const top = Math.max(...s.at); return s.at.flatMap((a, i) => a === top ? [i] : []); };
/** Numbers spread evenly round the board from a random start, so nobody's wedge touches a rival's. */
export function spread(g: G): number[] {
  const start = g.int(20);
  return Array.from({ length: g.n }, (_, i) => ORDER[(start + Math.floor(i * 20 / g.n)) % 20]);
}
function shove(s: Derby, q: number, by: number, g: G) {
  const k = s.at[q] >= s.len ? 0 : Math.min(by, s.at[q]);
  if (!k) return 0;
  s.at[q] -= k; s.back[q] = ++s.ev; s.pushes[g.p] += k;
  return k;
}

export const derby: GameDef<Derby> = {
  id: 'derby', name: 'Donkey Derby', tag: 'Race your donkey home and shove the rest back.', group: 'party', colour: 'tangerine', min: 2, max: 8, mins: '12 min',
  rules: {
    goal: 'Gallop your donkey down the track and over the finishing line before anyone else’s.',
    turn: [
      'Every donkey is given its own number, shown on its lane and coloured in on the board.',
      'Hit your own number to gallop forward.',
      'Hit a rival’s number to shove their donkey back one length.',
      'Each dart counts as it lands, so you can mix galloping and shoving in one turn.',
    ],
    scoring: [
      ['Your number, single', 'Forward 1 length'], ['Your number, double', 'Forward 2 lengths'], ['Your number, treble', 'Forward 3 lengths'],
      ['A rival’s number, any ring', 'That donkey goes back 1 length, then digs its heels in'], ['Outer bull', 'Every rival goes back 1 length'], ['Inner bull', 'Every rival goes back 2 lengths'],
      ['Anything else', 'Nothing happens'],
    ],
    win: 'Reach the finishing line and your donkey is home and can’t be shoved back. Everyone gets the same number of turns, so the round is played out. If someone else also finishes in that round, whoever needed fewer darts that turn wins, and if that’s level too they share it. If nobody has finished after 20 rounds, the donkey furthest down the track wins, and donkeys level in front share it.',
    notes: [
      { q: 'What does digging its heels in mean?', a: 'A donkey that has been shoved back by a hit on its number can’t be shoved that way again until its own player has had a turn. So each donkey loses one length a round at most, unless someone hits the bull, which shoves everybody regardless.' },
      { q: 'Can a donkey go back past the start?', a: 'No. A donkey in the starting stalls can’t be shoved any further back.' },
      { q: 'Does a double or treble shove a rival back further?', a: 'No. Any hit on a rival’s number is one length back. Only the bull shoves harder.' },
      { q: 'How are the numbers chosen?', a: 'They are spread evenly round the board from a random starting point, so no two donkeys ever have numbers next door to each other.' },
      { q: 'What does the track length option change?', a: 'Only how far the donkeys have to run: 10 lengths for a sprint, 15 for the standard race, 20 for a stayers’ race.' },
    ],
    tip: 'Leave the shoving until someone is three or four lengths from home. Before that you’re better off galloping.',
  },
  options: [{ key: 'len', label: 'Track length', def: 15, choices: [{ v: 10, label: 'Sprint, 10' }, { v: 15, label: 'Standard, 15' }, { v: 20, label: 'Stayers, 20' }], help: 'How many lengths the donkeys have to run.' }],
  init: g => {
    const z = () => Array(g.n).fill(0);
    return { num: spread(g), at: z(), len: Number(g.opts.len) || 15, go: z(), back: z(), ev: 0, safe: Array(g.n).fill(false), home: [], used: z(), pushes: z(), lengths: z(), led: z() };
  },
  dart(s, h, g) {
    const p = g.p;
    if (!h.m) return;
    if (h.n === 25) {
      let k = 0;
      for (let q = 0; q < g.n; q++) if (q !== p) k += shove(s, q, h.m, g);
      if (k) g.fx({ k: 'zap', text: 'Stampede!', say: 'Bull! Everyone else goes backwards' });
      return;
    }
    const q = s.num.indexOf(h.n);
    if (q < 0) return;
    if (q !== p) {
      if (s.safe[q]) return;
      if (shove(s, q, 1, g)) { s.safe[q] = true; g.fx({ k: 'zap', p: q, text: s.at[q] + 1 >= s.len - 3 ? 'Whoa there!' : undefined, say: `${g.names[q]} goes back` }); }
      return;
    }
    const k = Math.min(h.m, s.len - s.at[p]);
    s.at[p] += k; s.lengths[p] += k; s.go[p] = ++s.ev;
    if (s.at[p] >= s.len) { s.home.push(p); s.used[p] = g.darts.length; g.fx({ k: 'great', text: 'Past the post!', say: `${g.names[p]} is past the post!` }); g.endTurn(); return; }
    g.fx({ k: 'gallop', text: h.m === 3 ? 'Giddy up!' : undefined });
  },
  turnEnd(s, g) { s.safe[g.p] = false; const f = front(s); if (f.length === 1 && s.at[f[0]] > 0) s.led[f[0]]++; },
  roundEnd(s, g) {
    if (s.home.length) { finish(s.home, s.used, g); return; }
    if (g.round < CAP) return;
    const w = front(s);
    g.fx({ k: 'win', p: w[0], text: 'Photo finish!', say: 'That’s the last round. The donkey in front wins.' });
    g.win(w);
  },
  score: (s, p) => ({ main: s.at[p], sub: `Number ${s.num[p]}` }),
  prompt: (s, g) => s.home.length ? `Last chance! Hit ${s.num[g.p]}` : `Hit ${s.num[g.p]} to gallop`,
  paint(s, g) {
    const own: Record<string, number> = {};
    s.num.forEach((n, i) => { own[n] = i; });
    return { own, lit: [String(s.num[g.p])] };
  },
  aim(s, g) {
    const p = g.p, left = g.dartsPerTurn - g.darts.length;
    if (s.home.length) return S(s.num[p]);
    // a rival about to finish, and I can't get home first this turn: shove the one nearest the line
    let foe = -1;
    for (let q = 0; q < g.n; q++) if (q !== p && !s.safe[q] && s.at[q] >= s.len - 3 && s.at[q] > s.at[p] && (foe < 0 || s.at[q] > s.at[foe])) foe = q;
    if (foe >= 0 && s.len - s.at[p] > left) return S(s.num[foe]);
    return S(s.num[p]);
  },
  stats: (s, p) => ({ 'Lengths galloped': s.lengths[p], 'Shoves dished out': s.pushes[p], 'Turns in front': s.led[p] }),
};
