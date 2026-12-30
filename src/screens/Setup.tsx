import { useState } from 'preact/hooks';
import { gameById } from '../games/registry';
import { defaults } from '../engine/session';
import { Btn, Burst, HUES, Icon, RulesSheet, Seg, Sheet } from '../ui/bits';
import { favs, lastSetup, live } from '../store/store';
import { go, newSeed, startGame } from '../store/play';
import { byId, PlayerPick, spreadColours } from './PlayerPick';
import { KillerNumberPick } from '../games/killer/NumberPick';

export function Setup({ id }: { id: string }) {
  const mod = gameById(id)!, { def, Art } = mod;
  const [ids, setIds] = useState(() => lastSetup.value.ids.filter(byId).slice(0, def.max));
  const [opts, setOpts] = useState<Record<string, string | number>>(() => ({ ...defaults(def), ...lastSetup.value.opts[id] }));
  const [rules, setRules] = useState(false);
  const [replace, setReplace] = useState(false);
  const [pickNumbers, setPickNumbers] = useState(false);
  const fav = favs.value.includes(id), short = def.min - ids.length;
  const selected = spreadColours(ids.map(i => byId(i)!));
  const begin = (numbers?: number[]) => {
    const gameOpts = numbers ? { ...opts, numbers: numbers.join(',') } : opts;
    lastSetup.value = { ids, opts: { ...lastSetup.value.opts, [id]: opts } };
    startGame({ game: id, opts: gameOpts, seed: newSeed(), first: 0, players: selected, log: [] });
  };
  const start = () => {
    setReplace(false);
    if (id === 'killer' && opts.assignment === 'throw' && selected.some(p => !p.bot)) setPickNumbers(true);
    else begin();
  };
  return (
    <main class="setup">
      <Burst colour={HUES[def.colour]} cx="24%" cy="40%" />
      <div class="sleft">
        <div class="srow"><Btn kind="round" label="Back to games" onClick={() => go({ s: 'home' })}><Icon n="back" /></Btn>
          <Btn kind="round" label={fav ? 'Remove from favourites' : 'Add to favourites'} onClick={() => { favs.value = fav ? favs.value.filter(f => f !== id) : [...favs.value, id]; }}><Icon n="heart" fill={fav ? '#ff6f59' : undefined} /></Btn></div>
        <svg class="sart" viewBox="0 0 120 120" aria-hidden="true"><Art /></svg>
        <h1>{def.name}</h1>
        <p class="sgoal">{def.rules.goal}</p>
        <Btn onClick={() => setRules(true)}><Icon n="rules" />Read the rules</Btn>
      </div>
      <div class="sright">
        <div class="scroll">
          <h2>Who’s playing?</h2>
          <PlayerPick ids={ids} onChange={setIds} max={def.max} />
          {!!def.options?.length && <h2>Options</h2>}
          {def.options?.map(o => (
            <div class="opt" key={o.key}><h3>{o.label}</h3>{o.help && <p>{o.help}</p>}
              <Seg label={o.label} value={opts[o.key]} options={o.choices} onChange={v => setOpts({ ...opts, [o.key]: v })} /></div>
          ))}
        </div>
        <footer>
          {live.value.v && <p>Starting a new game ends the {gameById(live.value.v.game)?.def.name} game in progress.</p>}
          <Btn kind="go" disabled={short > 0} onClick={() => live.value.v ? setReplace(true) : start()}>{short > 0 ? `Pick ${short} more ${short > 1 ? 'players' : 'player'}` : 'Game on!'}</Btn>
        </footer>
      </div>
      {replace && <Sheet title="Replace the saved game?" onClose={() => setReplace(false)}><div class="stack"><p>Your previous game or party night will be lost.</p><Btn kind="mustard big" onClick={() => setReplace(false)}>Keep the saved game</Btn><Btn kind="big tomato" onClick={start}>Start new game</Btn></div></Sheet>}
      {pickNumbers && <KillerNumberPick players={selected} onClose={() => setPickNumbers(false)} onDone={begin} />}
      {rules && <RulesSheet mod={mod} onClose={() => setRules(false)} />}
    </main>
  );
}
