import type { G, GameDef } from '../../engine/types';
import { S } from '../../engine/hits';

export interface Zom { id: number; n: number; hp: number; max: number; d: number; hurt: number }
export interface Zombies {
  lanes: (Zom | null)[]; wave: number; waves: number; queue: number[]; lives: number;
  ids: number; ev: number; tick: number;
  /** tick of the last bite, for the door animation */
  bit: number; kills: number[]; dmg: number[]; total: number;
}
export const LANES = 5, FAR = 5, LIVES = 5;
const level = (g: G) => String(g.opts.level ?? 'normal');

/** How many zombies a wave holds and how tough they are. Waves build to the same peak whatever the number of waves. */
function horde(w: number, waves: number, g: G): number[] {
  const lv = level(g), x = waves > 1 ? (w - 1) / (waves - 1) : 1;
  const count = (lv === 'hard' ? 6 : lv === 'easy' ? 4 : 5) + Math.round(4 * x), tough = 0.64 * x + (lv === 'hard' ? 0.22 : lv === 'easy' ? -0.1 : 0);
  return Array.from({ length: count }, () => { const r = g.rand(); return r < tough * 0.3 ? 3 : r < tough ? 2 : 1; });
}
function spawn(s: Zombies, g: G): boolean {
  const free = s.lanes.flatMap((z, i) => z ? [] : [i]);
  if (!s.queue.length || !free.length) return false;
  const used = new Set(s.lanes.map(z => z?.n));
  let n = 1 + g.int(20);
  while (used.has(n)) n = 1 + g.int(20);
  const hp = s.queue.shift()!;
  s.lanes[free[g.int(free.length)]] = { id: ++s.ids, n, hp, max: hp, d: FAR, hurt: 0 };
  return true;
}
const empty = (s: Zombies) => s.lanes.every(z => !z);
const everyone = (g: G) => g.names.map((_, i) => i);
/** Keep something on the street: the next of this wave, or the next wave, or the win. Returns true when the game is won. */
function refill(s: Zombies, g: G): boolean {
  if (!empty(s)) return false;
  if (s.queue.length) { spawn(s, g); return false; }
  if (s.wave >= s.waves) {
    g.fx({ k: 'win', text: 'Pub saved!', say: 'The pub is saved! Last orders for everyone.' });
    g.win(everyone(g));
    return true;
  }
  s.wave++;
  const heal = s.lives < LIVES;
  if (heal) s.lives++;
  g.fx({ k: 'great', text: `Wave ${s.wave}!`, say: `Wave ${s.wave - 1} cleared.${heal ? ' One life back.' : ''} Here they come again.` });
  s.queue = horde(s.wave, s.waves, g);
  spawn(s, g); spawn(s, g);
  return false;
}
function hurt(s: Zombies, i: number, by: number, g: G) {
  const z = s.lanes[i]!, k = Math.min(by, z.hp);
  z.hp -= k; z.hurt = ++s.ev; s.dmg[g.p] += k;
  if (z.hp > 0) return;
  s.lanes[i] = null; s.kills[g.p]++; s.total++;
}

export const zombies: GameDef<Zombies> = {
  id: 'zombies', name: 'Zombie Siege', tag: 'Team up and keep the zombies out of the pub.', group: 'party', colour: 'grape', min: 1, max: 8, coop: true, mins: '12 min',
  rules: {
    goal: 'Work together to stop the zombies reaching the pub door until every wave has been seen off.',
    turn: [
      'Each zombie carries a number and starts 5 steps from the door. Their numbers are lit on the board.',
      'Hit a zombie’s number to hurt it. Most zombies drop after one hit, big ones take two or three.',
      'When your three darts are thrown, every zombie still standing shuffles one step closer and a new one joins the queue.',
      'A zombie that reaches the door takes a bite: the pub loses one of its 5 shared lives and that zombie is gone.',
    ],
    scoring: [
      ['A zombie’s number, single', '1 damage'], ['A zombie’s number, double', '2 damage'], ['A zombie’s number, treble', '3 damage'],
      ['Outer bull', '1 damage to every zombie on the street'], ['Inner bull', '2 damage to every zombie on the street'], ['Anything else', 'Nothing happens'],
    ],
    win: 'Everyone wins together if the last zombie of the last wave is dealt with while the pub still has a life left. Everyone loses together the moment the fifth life is bitten off. Your own score is the number of zombies you finished off.',
    notes: [
      { q: 'When exactly do zombies move?', a: 'Once after every player’s turn, however many players there are. A zombie one step from the door bites at the end of that turn unless it’s knocked down first.' },
      { q: 'What happens when a wave is cleared?', a: 'The next wave starts straight away, even in the middle of your turn, and the pub gets one life back, up to the full 5. Later waves have more zombies and more big ones.' },
      { q: 'What if I knock down every zombie on the street?', a: 'The next one in the wave steps out at once, so there is always something to throw at.' },
      { q: 'Is extra damage carried over to another zombie?', a: 'No. A treble on a one-hit zombie is just a very thorough job.' },
      { q: 'What do the options change?', a: 'Waves sets how long the siege lasts. Easy has smaller waves of softer zombies arriving more slowly, hard has bigger waves, more big zombies and extra arrivals.' },
    ],
    tip: 'Always deal with the zombie nearest the door first, and talk to each other. It’s a team game.',
  },
  options: [
    { key: 'level', label: 'How hard', def: 'normal', choices: [{ v: 'easy', label: 'Easy' }, { v: 'normal', label: 'Normal' }, { v: 'hard', label: 'Hard' }], help: 'Easy suits new throwers. Hard is for players who hit most of what they aim at.' },
    { key: 'waves', label: 'Waves', def: 5, choices: [{ v: 3, label: '3 waves' }, { v: 5, label: '5 waves' }, { v: 8, label: '8 waves' }] },
  ],
  init(g) {
    const z = () => Array(g.n).fill(0);
    const s: Zombies = { lanes: Array(LANES).fill(null), wave: 1, waves: Number(g.opts.waves) || 5, queue: [], lives: LIVES, ids: 0, ev: 0, tick: 0, bit: 0, kills: z(), dmg: z(), total: 0 };
    s.queue = horde(1, s.waves, g);
    spawn(s, g); spawn(s, g);
    return s;
  },
  dart(s, h, g) {
    if (!h.m) return;
    const before = s.total;
    if (h.n === 25) {
      s.lanes.forEach((z, i) => { if (z) hurt(s, i, h.m, g); });
      g.fx({ k: 'boom', text: h.m === 2 ? 'Bullseye blast!' : 'Blast!', say: 'Bull! Every zombie takes a hit' });
    } else {
      const i = s.lanes.findIndex(z => z?.n === h.n);
      if (i < 0) return;
      hurt(s, i, h.m, g);
      g.fx(s.total > before ? { k: 'splat', say: 'Zombie down' } : { k: 'zap' });
    }
    refill(s, g);
  },
  turnEnd(s, g) {
    s.tick++;
    let bites = 0;
    s.lanes.forEach((z, i) => { if (z && --z.d <= 0) { s.lanes[i] = null; bites++; } });
    if (bites) {
      s.lives = Math.max(0, s.lives - bites); s.bit = ++s.ev;
      if (s.lives <= 0) { g.fx({ k: 'out', text: 'Overrun!', say: 'They’re in! The pub is overrun.' }); g.win([]); return; }
      g.fx({ k: 'bad', text: 'Bitten!', say: s.lives === 1 ? 'Bitten! One life left' : `Bitten! ${s.lives} lives left` });
    }
    const lv = level(g);
    if (lv !== 'easy' || s.tick % 3) spawn(s, g);
    if (lv === 'hard' && s.tick % 2 === 0) spawn(s, g);
    refill(s, g);
  },
  score: (s, p) => ({ main: s.kills[p], sub: s.kills[p] === 1 ? 'zombie' : 'zombies' }),
  prompt(s) {
    const z = nearest(s);
    return z ? `Hit ${z.n}, it’s ${z.d === 1 ? 'at the door' : `${z.d} steps away`}` : 'Hit a zombie’s number';
  },
  paint(s) {
    const tint: Record<string, string> = {}, z = nearest(s);
    for (const o of s.lanes) if (o) tint[o.n] = o.d <= 1 ? '#ff6f59' : '#b5dd4c';
    return { tint, lit: z ? [String(z.n)] : [] };
  },
  aim(s) { const z = nearest(s); return z ? S(z.n) : S(20); },
  stats: (s, p) => ({ 'Zombies finished off': s.kills[p], 'Damage dealt': s.dmg[p], 'Waves survived': s.wave - 1 + (s.lives > 0 && empty(s) && !s.queue.length ? 1 : 0) }),
};
/** The zombie to deal with first: nearest the door, then the weakest. */
export function nearest(s: Zombies): Zom | null {
  let best: Zom | null = null;
  for (const z of s.lanes) if (z && (!best || z.d < best.d || (z.d === best.d && z.hp < best.hp))) best = z;
  return best;
}
