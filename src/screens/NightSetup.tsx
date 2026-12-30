import { useState } from 'preact/hooks';
import { Btn, Burst, Icon, Poster, Seg, Sheet } from '../ui/bits';
import { GAMES, gameById } from '../games/registry';
import { defaults } from '../engine/session';
import { lastSetup, live } from '../store/store';
import { go, newSeed, startGame } from '../store/play';
import { byId, PlayerPick, spreadColours } from './PlayerPick';

/** Random line-up of games everyone can play; co-op games have no winner so they stay out. */
function draw(n: number, mix: string, count: number) {
  const pool = GAMES.filter(({ def: d }) => d.group !== 'practice' && !d.coop && d.min <= n && d.max >= n && (mix === 'both' || d.group === mix) && !['101', '701', '1001'].includes(d.id));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, count).map(m => m.def.id);
}
export function NightSetup() {
  const [ids, setIds] = useState(() => lastSetup.value.ids.filter(byId));
  const [replace, setReplace] = useState(false);
  const [count, setCount] = useState(5);
  const [mix, setMix] = useState('party');
  const n = Math.max(2, ids.length);
  const [games, setGames] = useState(() => draw(n, 'party', 5));
  const redo = (k = n, m = mix, c = count) => setGames(draw(k, m, c));
  const start = () => {
    const def = gameById(games[0])!.def;
    lastSetup.value = { ...lastSetup.value, ids };
    startGame({ game: def.id, opts: defaults(def), seed: newSeed(), first: 0, players: spreadColours(ids.map(i => byId(i)!)), log: [], night: { games, i: 0, points: ids.map(() => 0), players: ids } });
  };
  return (
    <main class="page"><Burst colour="#ff8fc0" cx="80%" cy="90%" />
      <header class="phead"><Btn kind="round" label="Back to games" onClick={() => go({ s: 'home' })}><Icon n="back" /></Btn><h1>Party night</h1><span class="sp" /><Btn kind="go" disabled={ids.length < 2 || !games.length} onClick={() => live.value.v ? setReplace(true) : start()}>{ids.length < 2 ? 'Pick 2 players or more' : 'Start the night'}</Btn></header>
      <div class="scroll">
        <p class="lead">A run of random games. One point for each win, and the most points takes the night.</p>
        <h2>Who’s in?</h2>
        <PlayerPick ids={ids} max={8} onChange={v => { setIds(v); redo(Math.max(2, v.length)); }} />
        <h2>The line-up</h2>
        <div class="nrow"><Seg label="How many games" value={count} options={[3, 5, 7].map(v => ({ v, label: `${v} games` }))} onChange={v => { setCount(v); redo(n, mix, v); }} />
          <Seg label="Which games" value={mix} options={[{ v: 'party', label: 'Party' }, { v: 'classic', label: 'Classics' }, { v: 'both', label: 'A mix' }]} onChange={v => { setMix(v); redo(n, v); }} />
          <Btn kind="mustard" onClick={() => redo()}>Shuffle</Btn></div>
        <div class="posters">{games.map(id => <Poster key={id} mod={gameById(id)!} onClick={() => { const d = draw(n, mix, 99).find(x => !games.includes(x)); if (d) setGames(games.map(x => x === id ? d : x)); }} />)}</div>
        <p class="note">Tap a game to swap it for another.</p>
      </div>
      {replace && <Sheet title="Replace the saved game?" onClose={() => setReplace(false)}><div class="stack"><p>Your previous game or party night will be lost.</p><Btn kind="mustard big" onClick={() => setReplace(false)}>Keep the saved game</Btn><Btn kind="big tomato" onClick={start}>Start the night</Btn></div></Sheet>}
    </main>
  );
}
