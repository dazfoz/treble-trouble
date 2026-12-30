import { cur, go, sess, showResults, startGame, tick } from './store/play';
import { GAMES, gameById } from './games/registry';
import { defaults } from './engine/session';
import { botThrow } from './engine/bot';
import { COLOURS } from './store/store';

/** Dev-only helpers used by tools/shot.mjs. */
const NAMES = ['Daz', 'Priya', 'Big Kev', 'Maureen', 'Theo', 'Jas', 'Nan', 'Olu'];
function demo(id: string, n: number, turns: number, opts: object) {
  const def = gameById(id)!.def;
  n = Math.min(def.max, Math.max(def.min, n));
  startGame({ game: id, opts: { ...defaults(def), ...opts }, seed: 42, first: 0, log: [], players: NAMES.slice(0, n).map((name, i) => ({ id: 'demo' + i, name, colour: COLOURS[i], face: i, riff: i })) });
  const s = sess!;
  for (let guard = 0, t = 0; t < turns && !s.g.over && guard < 5000; guard++) {
    if (s.g.awaiting) { s.apply({ t: 'n' }); t++; continue; }
    const c = def.choices?.(s.s, s.g).length ? def.botChoice?.(s.s, s.g) : null;
    if (c) s.apply({ t: 'c', v: c }); else s.apply({ t: 'd', h: botThrow(def.aim(s.s, s.g), 30) });
  }
  if (!s.g.over) s.apply({ t: 'd', h: botThrow(def.aim(s.s, s.g), 30) });
  s.takeFx(); showResults.value = s.g.over; tick.value++;
}
Object.assign(window, { tt: { go, demo, ids: GAMES.map(g => [g.def.id, g.def.min, g.def.max]), get sess() { return sess; }, get cur() { return cur; } } });
