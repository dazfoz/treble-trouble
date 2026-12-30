import type { Session } from '../engine/session';
import type { Tally } from './store';
import { pts } from '../engine/hits';

export const TROPHIES: { id: string; name: string; how: string }[] = [
  { id: 'first', name: 'Off the mark', how: 'Win your first game' },
  { id: 'ton', name: 'Ton up', how: 'Score 100 or more with three darts' },
  { id: '180', name: 'One hundred and eighty', how: 'Hit three treble 20s in a turn' },
  { id: 'bed', name: 'Three in a bed', how: 'Three darts in the same double or treble' },
  { id: 'hat', name: 'Hat trick', how: 'Three bulls in one turn' },
  { id: 'bag', name: 'Breakfast', how: 'Score 26 with 20, 5 and 1' },
  { id: 'bull', name: 'Bully', how: 'Hit an inner bull' },
  { id: 'fifty', name: 'Regular', how: 'Play 50 games' },
  { id: 'arm', name: 'Rubber arm', how: 'Throw 1,000 darts' },
  { id: 'tour', name: 'Explorer', how: 'Play 10 different games' },
  { id: 'champ', name: 'Champion', how: 'Win 25 games' },
  { id: 'robot', name: 'Unplugged', how: 'Beat The Machine' },
];

/** Trophies this game just unlocked for player p. */
export function newTrophies(s: Session, p: number, t: Tally, machine: boolean): string[] {
  const got: string[] = [], add = (id: string, ok: boolean) => { if (ok && !t.trophies[id]) got.push(id); };
  const won = s.g.winners.includes(p), others = s.g.winners.length < s.names.length;
  const turns = s.turns.filter(u => u.p === p && u.darts.length === 3).map(u => u.darts);
  const sum = (d: typeof turns[0]) => d.reduce((a, h) => a + pts(h), 0);
  add('first', won && t.wins === 0);
  const typed = s.turns.filter(u => u.p === p && u.typed !== undefined).map(u => u.typed!);
  add('ton', turns.some(d => sum(d) >= 100) || typed.some(v => v >= 100));
  add('180', turns.some(d => sum(d) === 180) || typed.includes(180));
  add('bed', turns.some(d => d[0].m >= 2 && d.every(h => h.n === d[0].n && h.m === d[0].m)));
  add('hat', turns.some(d => d.every(h => h.n === 25)));
  add('bag', turns.some(d => d.map(h => h.m === 1 ? h.n : 0).sort((a, b) => a - b).join() === '1,5,20'));
  add('bull', s.thrown[p].some(h => h.n === 25 && h.m === 2));
  add('fifty', t.games + 1 >= 50);
  add('arm', t.darts + s.thrown[p].length + typed.length * 3 >= 1000);
  add('tour', new Set([...Object.keys(t.byGame), s.def.id]).size >= 10);
  add('champ', t.wins + (won ? 1 : 0) >= 25);
  add('robot', won && machine && others);
  return got;
}
