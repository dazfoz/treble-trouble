import { useState } from 'preact/hooks';
import type { Player } from '../../store/store';
import { Btn, Sheet } from '../../ui/bits';
import { Face } from '../../ui/faces';
import './killer.css';

/** Select physical throws before scoring begins; bots get a free, unclaimed number. */
export function KillerNumberPick({ players, onClose, onDone }: { players: Player[]; onClose: () => void; onDone: (numbers: number[]) => void }) {
  const humans = players.filter(p => !p.bot);
  const [picks, setPicks] = useState<number[]>([]);
  const current = humans[picks.length];
  const taken = new Set(picks);
  const complete = () => {
    const pool = Array.from({ length: 20 }, (_, i) => i + 1).filter(n => !taken.has(n));
    let i = 0;
    onDone(players.map(p => p.bot ? pool.splice(Math.floor(Math.random() * pool.length), 1)[0] : picks[i++]));
  };
  return <Sheet title="Throw for your numbers" onClose={onClose}>
    <div class="killer-pick stack">
      <p>Use your other hand (left hand if you usually throw right-handed). One dart each. Rethrow a bull, a miss or a number that is already taken. Singles, doubles and trebles all claim the same number.</p>
      <div class="killer-pick-roster">{humans.map((p, i) => <span key={p.id} class={i === picks.length ? 'current' : ''} style={{ background: p.colour }}><Face pl={p} size="38px" />{p.name}<b>{picks[i] ?? '—'}</b></span>)}</div>
      {current ? <><h3>{current.name}, what did you hit?</h3>
        <div class="killer-pick-grid" aria-label="Choose the number you hit">
          {Array.from({ length: 20 }, (_, i) => i + 1).map(n => <Btn key={n} disabled={taken.has(n)} kind={taken.has(n) ? '' : 'mustard'} label={`${n}${taken.has(n) ? ', already taken' : ''}`} onClick={() => setPicks(old => old.includes(n) || old.length >= humans.length ? old : [...old, n])}>{n}</Btn>)}
        </div>
      </> : <h3>All numbers assigned. Game on?</h3>}
      <div class="killer-pick-actions"><Btn disabled={!picks.length} onClick={() => setPicks(old => old.slice(0, -1))}>Undo last number</Btn><Btn kind="go" disabled={!!current} onClick={complete}>Game on!</Btn></div>
    </div>
  </Sheet>;
}
