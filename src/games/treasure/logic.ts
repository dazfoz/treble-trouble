import type { G, GameDef } from '../../engine/types';
import { S, neighbours, ORDER } from '../../engine/hits';

/** k: g gold, s skull, b grenade, h hook, y spyglass */
export interface Spot { k: string; v: number; by: number; seen: boolean; got: number; stamp: number }
export interface Treasure {
  /** index = board number - 1 */
  spots: Spot[];
  gold: number[]; digs: number[]; best: number[];
  island: number; rounds: number;
  next: boolean;        // this island is dug out; sail on when the next player steps up
  /** the latest find, for the stage */
  last: { n: number; k: string; v: number; p: number; id: number } | null;
  ticks: number;
}
const LOOT = [10, 6, 6, 4, 4, 4, 2, 2, 2, 2];
const ROUNDS: Record<string, number[]> = { quick: [5, 6, 6, 5, 4, 4, 3, 3], normal: [8, 10, 10, 8, 7, 6, 5, 5], long: [12, 15, 15, 12, 10, 9, 8, 8] };
export const roundsFor = (n: number, len: string) => (ROUNDS[len] ?? ROUNDS.normal)[Math.max(0, Math.min(7, n - 1))];

function island(s: Treasure, g: G) {
  const bag: [string, number][] = [...LOOT.map(v => ['g', v] as [string, number]), ['s', 0], ['s', 0], ['s', 0], ['s', 0], ['b', 0], ['b', 0], ['b', 0], ['y', 0], ['y', 0], g.n > 1 ? ['h', 0] : ['g', 2]];
  for (let i = bag.length - 1; i > 0; i--) { const j = g.int(i + 1); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  s.spots = bag.map(([k, v]) => ({ k, v, by: -1, seen: false, got: 0, stamp: 0 }));
}
const left = (s: Treasure) => s.spots.filter(x => x.k === 'g' && x.by < 0);
function peek(s: Treasure, g: G, k: number) {
  let n = 0;
  for (let i = 0; i < k; i++) {
    const hid = s.spots.filter(x => x.by < 0 && !x.seen);
    if (!hid.length) break;
    const x = hid[g.int(hid.length)];
    x.seen = true; x.stamp = ++s.ticks; n++;
  }
  return n;
}
function richest(s: Treasure, g: G) {
  const rivals = g.names.map((_, q) => q).filter(q => q !== g.p && s.gold[q] > 0);
  if (!rivals.length) return -1;
  const top = Math.max(...rivals.map(q => s.gold[q])), best = rivals.filter(q => s.gold[q] === top);
  return best[g.int(best.length)];
}
function finish(s: Treasure, g: G) {
  const top = Math.max(...s.gold), w = s.gold.flatMap((v, i) => v === top ? [i] : []);
  g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'A tie!' : 'Richest pirate!', say: w.length > 1 ? 'It’s a tie!' : `${g.names[w[0]]} wins with ${top} gold` });
  g.win(w);
}
function dig(s: Treasure, n: number, ring: number, g: G) {
  const p = g.p, x = s.spots[n - 1];
  x.by = p; x.seen = true; x.stamp = ++s.ticks; s.digs[p]++;
  let v = 0;
  if (x.k === 'g') {
    v = x.v * ring; s.gold[p] += v; if (v > s.best[p]) s.best[p] = v;
    g.fx(x.v === 10 ? { k: 'great', text: 'The chest!', say: `The treasure chest! ${v} gold` } : { k: 'coin', text: ring > 1 ? `${v} gold!` : undefined, say: `${v} gold` });
  } else if (x.k === 's') {
    g.fx({ k: 'bad', text: 'Cursed!', say: 'A skull. Cursed!' }); g.endTurn();
  } else if (x.k === 'b') {
    v = Math.floor(s.gold[p] / 2); s.gold[p] -= v;
    g.fx({ k: 'boom', text: 'Boom!', say: v ? `Grenade! ${v} gold gone` : 'Grenade!' }); g.endTurn();
  } else if (x.k === 'h') {
    const q = richest(s, g);
    if (q >= 0) { v = Math.min(3 * ring, s.gold[q]); s.gold[q] -= v; s.gold[p] += v; g.fx({ k: 'zap', p: q, text: 'Yoink!', say: `The hook! ${v} gold nicked from ${g.names[q]}` }); }
    else g.fx({ k: 'tick', say: 'A hook, but nobody has any gold to pinch' });
  } else {
    peek(s, g, 3);
    g.fx({ k: 'good', text: 'Spyglass!', say: 'A spyglass. Have a peek.' });
  }
  x.got = v;
  s.last = { n, k: x.k, v, p, id: s.ticks };
  if (left(s).length) return;
  s.next = true;
  g.fx({ k: 'good', say: 'That’s all the gold here. On to the next island.' });
  g.endTurn();
}

export const treasure: GameDef<Treasure> = {
  id: 'treasure', name: 'Buried Treasure', tag: 'Dig up loot. Dodge the skulls and grenades.', group: 'party', colour: 'sky', min: 1, max: 8, mins: '10 min',
  rules: {
    goal: 'Dig up more gold than anyone else. Something is buried under every number, and nobody knows what.',
    turn: [
      'Everyone digs on the same island. Hit a number that hasn’t been dug yet and you dig it up.',
      'Whatever you find is shown on the map, and it stays dug: each number can only be dug once per island.',
      'Find a skull or a grenade and your turn ends on the spot.',
      'When all ten lots of gold on the island have been found, you sail to a fresh island with everything buried again.',
    ],
    scoring: [
      ['Gold', 'Each island hides a chest of 10, two lots of 6, three of 4 and four of 2'],
      ['Double or treble on gold', 'You dig deeper: twice or three times the gold'],
      ['Skull (4 per island)', 'Cursed: your turn ends. You keep your gold'],
      ['Grenade (3 per island)', 'You lose half your gold, rounded in your favour, and your turn ends'],
      ['Hook (1 per island)', 'You steal 3 gold from the richest rival; 6 with a double, 9 with a treble'],
      ['Spyglass (2 per island)', 'Shows everyone what is under three more numbers, picked at random'],
      ['Outer bull', 'Shows what is under two numbers'],
      ['Inner bull', 'Digs up the biggest gold still buried, for you'],
      ['A number already dug', 'Nothing'],
    ],
    win: 'When the last round ends the richest pirate wins, however much of the island is left. Players level on gold share the win.',
    notes: [
      { q: 'How many rounds?', a: 'On your own 8, with 2 or 3 players 10, with 4 players 8, with 5 players 7, with 6 players 6, and with 7 or 8 players 5. Quick is a bit over half as many and long is half as many again. The map shows the round you’re on.' },
      { q: 'What does a spyglass or outer bull actually show?', a: 'The map marks those numbers with what is under them, for everyone to see. They still need digging: aim for the gold and steer clear of the rest. On the board, numbers already dug go dark, spotted skulls and grenades are painted red, and anything else spotted is painted gold.' },
      { q: 'Does the island change in the middle of a turn?', a: 'No. Digging the last gold ends your turn, and the next player steps up to the new island.' },
      { q: 'The hook came up but nobody has any gold.', a: 'Then it steals nothing. It never takes more than the richest rival has. If rivals are level it picks one at random.' },
      { q: 'I hit a grenade with 7 gold.', a: 'You lose 3 and keep 4. With no gold it’s just a loud bang, but your turn still ends.' },
      { q: 'What changes when I play on my own?', a: 'There’s no hook: an extra 2 gold is buried instead. Try to beat your best haul.' },
    ],
    tip: 'Once a spyglass has shown a grenade, the unknown numbers either side of it on the board are the ones to leave alone.',
  },
  options: [{ key: 'len', label: 'Game length', def: 'normal', choices: [{ v: 'quick', label: 'Quick' }, { v: 'normal', label: 'Normal' }, { v: 'long', label: 'Long' }], help: 'How many rounds are played. Bigger groups get fewer rounds.' }],
  init(g) {
    const s: Treasure = { spots: [], gold: Array(g.n).fill(0), digs: Array(g.n).fill(0), best: Array(g.n).fill(0), island: 1, rounds: roundsFor(g.n, String(g.opts.len)), next: false, last: null, ticks: 0 };
    island(s, g);
    return s;
  },
  turnStart(s, g) {
    if (!s.next) return;
    s.next = false; s.island++; s.last = null;
    island(s, g);
  },
  dart(s, h, g) {
    if (!h.m) return;
    if (h.n === 25) {
      if (h.m === 1) { if (peek(s, g, 2)) g.fx({ k: 'good', text: 'Spyglass!' }); return; }
      const rest = left(s), top = Math.max(...rest.map(x => x.v));
      dig(s, s.spots.indexOf(rest.find(x => x.v === top)!) + 1, 1, g);
      return;
    }
    if (s.spots[h.n - 1].by < 0) dig(s, h.n, h.m, g);
  },
  roundEnd(s, g) { if (g.round >= s.rounds) finish(s, g); },
  score: (s, p) => ({ main: s.gold[p], sub: 'gold' }),
  prompt(s) {
    const seen = s.spots.map((x, i) => ({ x, n: i + 1 })).filter(o => o.x.by < 0 && o.x.seen && o.x.k === 'g').sort((a, b) => b.x.v - a.x.v);
    return seen.length ? `${seen[0].x.v} gold spotted under ${seen[0].n}!` : 'Hit an undug number to dig it up';
  },
  paint(s) {
    const tint: Record<string, string> = {};
    s.spots.forEach((x, i) => {
      if (x.by >= 0) tint[i + 1] = '#2b1038';
      else if (x.seen) tint[i + 1] = x.k === 's' || x.k === 'b' ? '#ff6f59' : '#ffc23d';
    });
    return { tint };
  },
  aim(s, g) {
    const val = (n: number) => {
      const x = s.spots[n - 1];
      if (x.by >= 0) return 0;
      if (!x.seen) return 1.6;
      return x.k === 'g' ? x.v + 1 : x.k === 'b' ? (s.gold[g.p] > 3 ? -6 : -1) : x.k === 's' ? -2 : x.k === 'h' ? 3 : 2;
    };
    let best = 20, bv = -99;
    for (const n of ORDER) {
      const [a, b] = neighbours(n), v = val(n) + 0.25 * (val(a) + val(b));
      if (v > bv && s.spots[n - 1].by < 0) { bv = v; best = n; }
    }
    return S(best);
  },
  stats: (s, p) => ({ Gold: s.gold[p], 'Best find': s.best[p], 'Holes dug': s.digs[p] }),
};
