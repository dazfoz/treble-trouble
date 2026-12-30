import { useEffect, useState } from 'preact/hooks';
import { Btn, Burst, HUES } from '../ui/bits';
import { Face } from '../ui/faces';
import { gameById } from '../games/registry';
import { commit, cur, earned, leave, nightNext, rematch, sess, undo } from '../store/play';
import type { Night } from '../store/store';
import { TROPHIES } from '../store/trophies';
import { burst } from '../ui/fx';
import { sfx } from '../audio/audio';

export function Results() {
  const s = sess!, l = cur!, g = s.g, w = g.winners;
  const [table, setTable] = useState<Night | null>(null);
  const [got] = useState(earned);
  useEffect(() => { if (got.length) setTimeout(() => sfx('great'), 900); }, []);
  const finalNight = table ?? (l.night && l.night.i >= l.night.games.length ? l.night : null);
  if (finalNight) return <NightTable night={finalNight} />;
  const all = w.length === l.players.length && w.length > 1;
  const title = s.def.coop ? w.length ? 'You did it!' : 'Beaten!' : !w.length ? l.players.length > 1 ? 'Nobody wins' : 'Game over'
    : l.players.length === 1 ? 'Finished!' : w.length > 1 ? 'It’s a draw!' : `${l.players[w[0]].name} wins!`;
  const order = l.players.map((_, i) => i).sort((a, b) => +w.includes(b) - +w.includes(a));
  const stats = l.players.map((_, i) => s.def.stats?.(s.s, i, g) ?? {});
  const keys = [...new Set(stats.flatMap(Object.keys))].slice(0, 5);
  const heroes = w.length ? w.slice(0, all ? 4 : 3) : [];
  return (
    <div class="results" role="dialog" aria-label="Results">
      <Burst colour={w.length ? l.players[w[0]].colour : HUES.grape} cx="50%" cy="30%" turn={3} />
      <div class="podium">{heroes.map(i => <Face key={i} pl={l.players[i]} size="170px" />)}</div>
      <h1>{title}</h1>
      <div class="rtable"><table>
        <thead><tr><th>Player</th><th>{s.def.name}</th>{keys.map(k => <th key={k}>{k}</th>)}</tr></thead>
        <tbody>{order.map(i => <tr key={i} class={w.includes(i) ? 'win' : ''}><td><Face pl={l.players[i]} size="44px" />{l.players[i].name}</td><td><b>{s.def.score(s.s, i, g).main}</b></td>
          {keys.map(k => <td key={k}>{stats[i][k] === undefined ? '–' : Math.round(stats[i][k] * 10) / 10}</td>)}</tr>)}</tbody>
      </table></div>
      {!!got.length && <ul class="got">{got.slice(0, 4).map(e => { const t = TROPHIES.find(x => x.id === e.id)!; return <li key={e.p + e.id}><Medal id={t.id} /><span><b>{t.name}</b>{l.players[e.p].name}: {t.how.toLowerCase()}</span></li>; })}</ul>}
      <div class="racts">
        <Btn onClick={undo}>Undo last dart</Btn>
        {l.night ? <Btn kind="go" onClick={() => { const n = nightNext(); if (n.i >= n.games.length) { setTable(n); burst(160, '#ffc23d'); sfx('win'); } }}>{l.night.i + 1 < l.night.games.length ? `Next up: ${gameById(l.night.games[l.night.i + 1])!.def.name}` : 'See the final table'}</Btn>
          : <><Btn onClick={() => { commit(); leave(); }}>All games</Btn><Btn kind="go" onClick={rematch}>Play again</Btn></>}
      </div>
      {l.night && <p class="ntally">{l.players.map((p, i) => `${p.name} ${l.night!.points[i] + (w.includes(i) ? 1 : 0)}`).join(',  ')}</p>}
    </div>
  );
}

function NightTable({ night }: { night: Night }) {
  const l = cur!, best = Math.max(...night.points);
  const order = l.players.map((_, i) => i).sort((a, b) => night.points[b] - night.points[a]);
  const champs = order.filter(i => night.points[i] === best);
  return (
    <div class="results" role="dialog" aria-label="Party night results">
      <Burst colour="#ffc23d" cx="50%" cy="30%" />
      <div class="podium">{champs.slice(0, 3).map(i => <Face key={i} pl={l.players[i]} size="190px" />)}</div>
      <h1>{champs.length > 1 ? 'Honours shared!' : `${l.players[champs[0]].name} wins the night!`}</h1>
      <div class="rtable"><table><tbody>{order.map(i => <tr key={i} class={champs.includes(i) ? 'win' : ''}><td><Face pl={l.players[i]} size="44px" />{l.players[i].name}</td><td><b>{night.points[i]}</b> {night.points[i] === 1 ? 'win' : 'wins'}</td></tr>)}</tbody></table></div>
      <div class="racts"><Btn kind="go" onClick={leave}>Back to the games</Btn></div>
    </div>
  );
}

export function Medal({ id, dim }: { id: string; dim?: boolean }) {
  const i = TROPHIES.findIndex(t => t.id === id), c = Object.values(HUES)[i % 8];
  return <svg class={'medal' + (dim ? ' dim' : '')} viewBox="0 0 60 60" aria-hidden="true"><path d="M18 34 10 58l12-5 8 6 8-6 12 5-8-24z" fill={c} stroke="#2b1038" stroke-width="3" stroke-linejoin="round" /><circle cx="30" cy="24" r="20" fill={dim ? '#cdbfd6' : '#ffc23d'} stroke="#2b1038" stroke-width="4" /><path d="M30 12l3.500 8 8.500 1-6.500 5.500 2 8.500-7.500-4.500-7.500 4.500 2-8.500L18 21l8.500-1z" fill={c} stroke="#2b1038" stroke-width="2.500" stroke-linejoin="round" /></svg>;
}
