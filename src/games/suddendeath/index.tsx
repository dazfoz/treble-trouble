import type { GameModule, StageProps } from '../../engine/types';
import { lowest, suddendeath, type SuddenDeath } from './logic';
import './suddendeath.css';

const INK = '#2b1038';
const Heart = ({ on }: { on: boolean }) => <svg viewBox="0 0 40 36" class={on ? 'on' : ''}><path d="M20 33C2 21 4 5 13 5q5 0 7 5 2-5 7-5c9 0 11 16-7 28z" stroke={INK} stroke-width="4" stroke-linejoin="round" /></svg>;
const Stripes = () => (
  <svg class="sd-stripes" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">
    <rect width="200" height="20" fill="#ffc23d" />
    {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${i * 25 - 10} 20l12-20h12l-12 20z`} fill={INK} />)}
  </svg>
);

/** Everyone stands on a trapdoor. This round's totals go up as they throw, and the lowest one drops. */
function Stage({ s, g, colours }: StageProps<SuddenDeath>) {
  const cols = g.n <= 4 ? g.n : Math.ceil(g.n / 2), judged = s.fresh || g.over;
  const { low, who } = lowest(s, g.out), v = s.verdict;
  const round = judged && v ? v.round : g.round;
  const head = judged && v
    ? v.kind === 'tie' ? 'Tied for lowest: all safe' : `${g.names[v.who[0]]} ${v.kind === 'out' ? 'is out' : 'loses a life'}`
    : low < 0 ? 'Lowest score goes out' : who.length > 1 ? `${low} is lowest, and tied` : `${low} is the score to beat`;
  return (
    <div class={'sd n' + g.n}>
      <div class="sd-top"><b>Round {round}</b><span>{head}</span></div>
      <ul style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {g.names.map((n, p) => {
          const me = p === g.p && !judged, out = g.out[p], fell = judged && !!v && v.kind !== 'tie' && v.who[0] === p;
          const shown = out && !fell ? null : me && !g.awaiting ? s.turn : s.cur[p] >= 0 ? s.cur[p] : null;
          const bottom = !out && !judged && s.cur[p] >= 0 && who.includes(p) && low >= 0 && (who.length > 1 || s.cur.some((c, q) => q !== p && c >= 0 && !g.out[q]));
          return (
            <li key={p} class={(me ? 'me ' : '') + (out ? 'dead ' : '') + (fell ? 'fell ' : '') + (bottom ? (who.length > 1 ? 'tied ' : 'low ') : '')} style={{ '--c': colours[p] }}>
              <div class="sd-card" key={fell ? 'f' + s.drops : 'c'}>
                <span class="sd-name">{n}</span>
                <b class={'sd-num' + (shown === null && !out ? ' wait' : '')} key={String(shown)}>{out && !fell ? 'Out' : shown ?? '–'}</b>
                {s.max > 1 && <span class="sd-lives">{Array.from({ length: s.max }, (_, i) => <Heart key={i} on={s.lives[p] > i} />)}</span>}
                {(bottom || fell) && <span class="sd-flag">{fell ? (out ? 'Out!' : 'Life lost') : who.length > 1 ? 'Tied' : 'Lowest'}</span>}
              </div>
              <Stripes />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 74h34M80 74h34" stroke-width="8" />
    <path d="M40 74 52 104M80 74 68 104" stroke-width="6" />
    <circle cx="22" cy="46" r="13" fill="#35c9a5" /><path d="M10 72q0-13 12-13t12 13z" fill="#35c9a5" />
    <circle cx="98" cy="46" r="13" fill="#ffc23d" /><path d="M86 72q0-13 12-13t12 13z" fill="#ffc23d" />
    <g transform="rotate(14 60 84)"><circle cx="60" cy="70" r="13" fill="#ff6f59" /><path d="M48 98q0-14 12-14t12 14v12H48z" fill="#ff6f59" /><path d="M55 68l3 3M58 68l-3 3M62 68l3 3M65 68l-3 3" stroke-width="2.500" /></g>
    <path d="M44 40l-6-10M60 34V22M76 40l6-10" stroke-width="3" />
    <text x="60" y="18" text-anchor="middle" font-family="Shrikhand" font-size="15" fill={INK} stroke="none">Aaargh!</text>
  </g>
);
export default { def: suddendeath, Stage, Art, order: 14, ownRail: true } satisfies GameModule<SuddenDeath>;
