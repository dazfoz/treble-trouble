import { signal } from '@preact/signals';
import { GAMES, gameById } from '../games/registry';
import { Btn, Burst, Icon, Poster, Seg } from '../ui/bits';
import { Face } from '../ui/faces';
import { Wordmark } from '../ui/Wordmark';
import { favs, live, players } from '../store/store';
import { go, startGame } from '../store/play';

type Tab = 'all' | 'classic' | 'party' | 'practice' | 'favs';
const tab = signal<Tab>('all');
const TITLES = { classic: 'The classics', party: 'Party games', practice: 'Practice' } as const;

export function Home() {
  const l = live.value.v, t = tab.value;
  const groups = (['classic', 'party', 'practice'] as const).filter(g => t === 'all' || t === g);
  const favGames = GAMES.filter(g => favs.value.includes(g.def.id));
  return (
    <main class="home">
      <Burst colour="#7b3fa0" cx="150px" cy="180px" />
      <aside>
        <Wordmark />
        {l && gameById(l.game) && (
          <button class="resume" onClick={() => startGame(l)}>
            <span class="rfaces">{l.players.slice(0, 4).map(p => <Face key={p.id} pl={p} size="38px" />)}</span>
            <b>{l.night && l.night.i >= l.night.games.length ? "Party night results" : l.night ? "Resume party night" : `Resume ${gameById(l.game)!.def.name}`}</b>
          </button>
        )}
        <Btn kind="big mustard" onClick={() => go({ s: 'night' })}><Icon n="cup" />Party night</Btn>
        <Btn kind="big" onClick={() => go({ s: 'players' })}>
          {players.value.length ? <span class="rfaces">{players.value.slice(0, 3).map(p => <Face key={p.id} pl={p} size="34px" />)}</span> : <Icon n="plus" />}
          Players
        </Btn>
        <Btn kind="big" onClick={() => go({ s: 'settings' })}><Icon n="cog" />Settings</Btn>
      </aside>
      <section class="shelf">
        <Seg label="Show" value={t} onChange={v => { tab.value = v; document.querySelector('.shelf .scroll')?.scrollTo(0, 0); }}
          options={[{ v: 'all', label: 'All games' }, { v: 'classic', label: 'Classics' }, { v: 'party', label: 'Party' }, { v: 'practice', label: 'Practice' }, { v: 'favs', label: 'Favourites' }]} />
        <div class="scroll">
          {t === 'favs' && (favGames.length
            ? <div class="posters">{favGames.map(m => <Poster key={m.def.id} mod={m} fav onClick={() => go({ s: 'setup', id: m.def.id })} />)}</div>
            : <p class="empty">Open a game and tap the heart to keep it here.</p>)}
          {groups.map(g => {
            const ms = GAMES.filter(m => m.def.group === g);
            return <div key={g}>{t === 'all' && <h2 class="shelfh">{TITLES[g]}</h2>}
              <div class="posters">{ms.map(m => <Poster key={m.def.id} mod={m} fav={favs.value.includes(m.def.id)} onClick={() => go({ s: 'setup', id: m.def.id })} />)}</div></div>;
          })}
        </div>
      </section>
    </main>
  );
}
