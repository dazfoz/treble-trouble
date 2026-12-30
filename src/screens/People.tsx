import { useState } from 'preact/hooks';
import { Btn, Burst, Icon } from '../ui/bits';
import { Face } from '../ui/faces';
import { Board } from '../ui/Board';
import { EditPlayer } from './PlayerPick';
import { Medal } from './Results';
import { gameById } from '../games/registry';
import { blankTally, history, players, tallies } from '../store/store';
import { go } from '../store/play';
import { TROPHIES } from '../store/trophies';

export function People() {
  const [adding, setAdding] = useState(false);
  const rows = players.value.map(p => ({ p, t: tallies.value[p.id] ?? blankTally() })).sort((a, b) => b.t.wins - a.t.wins || b.t.games - a.t.games);
  return (
    <main class="page"><Burst colour="#35c9a5" cx="85%" cy="20%" />
      <header class="phead"><Btn kind="round" label="Back to games" onClick={() => go({ s: 'home' })}><Icon n="back" /></Btn><h1>Players</h1><span class="sp" /><Btn kind="mustard" onClick={() => setAdding(true)}><Icon n="plus" />Add player</Btn></header>
      <div class="scroll">
        {!rows.length && <p class="empty">Add everyone who throws here. Each player gets their own stats, trophies and walk-on tune.</p>}
        <ul class="league">{rows.map(({ p, t }, i) => <li key={p.id}><button onClick={() => go({ s: 'player', id: p.id })}><i>{i + 1}</i><Face pl={p} size="68px" /><b>{p.name}</b><span><strong>{t.wins}</strong>won</span><span><strong>{t.games}</strong>played</span><span><strong>{t.darts ? (t.points / t.darts * 3).toFixed(1) : '–'}</strong>per turn</span></button></li>)}</ul>
        {!!history.value.length && <><h2>Recent games</h2><ul class="hist">{history.value.slice(0, 20).map(h => <li key={h.at}><b>{gameById(h.game)?.def.name ?? h.game}</b><span>{h.names.map((n, i) => `${n} ${h.scores[i]}`).join(', ')}</span><em>{h.winners.length ? h.winners.map(i => h.names[i]).join(' and ') + ' won' : 'No winner'}</em></li>)}</ul></>}
      </div>
      {adding && <EditPlayer onClose={() => setAdding(false)} />}
    </main>
  );
}

function mix(t: number) { // cool to hot, for the heat board
  const a = [75, 42, 92], b = [255, 194, 61];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * Math.sqrt(t))).join()})`;
}
export function Profile({ id }: { id: string }) {
  const [edit, setEdit] = useState(false);
  const p = players.value.find(q => q.id === id);
  if (!p) { queueMicrotask(() => go({ s: 'players' })); return null; }
  const t = tallies.value[id] ?? blankTally(), top = Math.max(1, ...Object.entries(t.segs).filter(([k]) => k !== 'M').map(e => e[1]));
  const tint: Record<string, string> = {};
  for (const r of ['S', 'D', 'T']) for (let n = 1; n <= 20; n++) tint[r + n] = mix((t.segs[r + n] ?? 0) / top);
  tint.OB = mix((t.segs.S25 ?? 0) / top); tint.IB = mix((t.segs.D25 ?? 0) / top);
  const fav = Object.entries(t.byGame).sort((a, b) => b[1][0] - a[1][0])[0];
  const best = Object.entries(t.best).filter(([k]) => gameById(k.split('|')[0])).slice(0, 12);
  const nums: [string | number, string][] = [[t.wins, 'games won'], [t.games ? Math.round(t.wins / t.games * 100) + '%' : '–', 'win rate'], [t.darts ? (t.points / t.darts * 3).toFixed(1) : '–', 'points per turn'], [t.darts.toLocaleString('en-GB'), 'darts thrown'], [t.n180, '180s'], [t.n140, 'scores of 140+'], [t.n100, 'scores of 100+'], [fav ? gameById(fav[0])?.def.name ?? '–' : '–', 'most played']];
  return (
    <main class="page"><Burst colour={p.colour} cx="20%" cy="20%" />
      <header class="phead"><Btn kind="round" label="Back to players" onClick={() => go({ s: 'players' })}><Icon n="back" /></Btn><Face pl={p} size="72px" /><h1>{p.name}</h1><span class="sp" /><Btn onClick={() => setEdit(true)}>Edit player</Btn></header>
      <div class="scroll prof">
        <section class="card heat"><h2>Where the darts land</h2>{t.darts ? <Board paint={{ tint }} disabled /> : <p>Play a game and this board lights up with your favourite spots.</p>}</section>
        <section class="card"><h2>The numbers</h2><dl class="nums">{nums.map(([v, k]) => <div key={k}><dd>{v}</dd><dt>{k}</dt></div>)}</dl></section>
        <section class="card wide"><h2>Trophies</h2><ul class="cab">{TROPHIES.map(x => <li key={x.id} class={t.trophies[x.id] ? '' : 'locked'}><Medal id={x.id} dim={!t.trophies[x.id]} /><b>{x.name}</b><span>{x.how}</span></li>)}</ul></section>
        {!!best.length && <section class="card wide"><h2>Personal records</h2><ul class="recs">{best.map(([k, v]) => <li key={k}><span>{gameById(k.split('|')[0])!.def.name}, {k.split('|')[1].toLowerCase()}</span><b>{Math.round(v * 10) / 10}</b></li>)}</ul></section>}
      </div>
      {edit && <EditPlayer player={p} onClose={() => setEdit(false)} />}
    </main>
  );
}
