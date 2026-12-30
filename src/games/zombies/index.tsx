import type { GameModule, StageProps } from '../../engine/types';
import { FAR, LANES, LIVES, nearest, zombies, type Zombies } from './logic';
import './zombies.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const SKIN = ['#b5dd4c', '#35c9a5', '#b794ff'], SHIRT = ['#62b6ff', '#ff9e45', '#ff6f59'];
/** A zombie shuffling left with its arms out, feet on y = 0. */
function Zombie({ tough }: { tough: number }) {
  const c = SKIN[tough - 1], sh = SHIRT[tough - 1];
  return (
    <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-8 -22v20h-9M10 -22v20h-9" fill="none" stroke-width="9" /><path d="M-8 -22v20h-9M10 -22v20h-9" fill="none" stroke="#6b5a86" stroke-width="3" />
      <path d="M-14 -50h28l3 30h-34z" fill={sh} /><path d="M-6 -22l4-9 5 9" fill={INK} stroke="none" />
      <path d="M-12 -42h-22M-10 -34h-20" stroke-width="10" /><path d="M-12 -42h-22M-10 -34h-20" stroke={c} stroke-width="4" />
      <path d="M-17 -68q0-16 17-16t17 16v8q0 12-17 12t-17-12z" fill={c} />
      <circle cx="-8" cy="-68" r="5.500" fill={CREAM} stroke-width="3" /><circle cx="6" cy="-69" r="3.500" fill={CREAM} stroke-width="3" /><circle cx="-9" cy="-68" r="1.500" fill={INK} stroke="none" />
      <path d="M-10 -56h14M-6 -56v4M-1 -56v4" stroke-width="3" /><path d="M2 -84l4 6 5-7" fill="none" stroke-width="3" />
    </g>
  );
}

function Stage({ s, g }: StageProps<Zombies>) {
  const LH = 88, Y0 = 62, near = nearest(s), X = (d: number) => 196 + (d - 1) * 88;
  const all = s.lanes.flatMap((z, lane) => z ? [{ z, lane }] : []).sort((a, b) => a.z.id - b.z.id);
  return (
    <svg class="svgstage" viewBox="0 0 620 510">
      <text class="f" x="150" y="38" font-size="34" fill={INK}>Wave {s.wave} of {s.waves}</text>
      <text x="612" y="36" text-anchor="end" font-size="22" fill={INK}>{s.queue.length ? `${s.queue.length} more on the way` : 'Last of this wave'}</text>
      {Array.from({ length: LANES }, (_, i) => (
        <g key={i}>
          <rect x="132" y={Y0 + i * LH + 4} width="484" height={LH - 8} rx="12" fill={i % 2 ? '#e9dcf5' : CREAM} stroke={INK} stroke-width="4" />
          {Array.from({ length: FAR - 1 }, (_, k) => <path key={k} d={`M${X(k + 1) + 44} ${Y0 + i * LH + 16}v${LH - 32}`} stroke={INK} stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" opacity=".5" />)}
        </g>
      ))}
      <g key={'b' + s.bit} class={s.bit ? 'zom-bit' : ''}>
        <path d="M6 502V70l60-52 60 52v432z" fill="#ff9e45" stroke={INK} stroke-width="5" stroke-linejoin="round" />
        <path d="M0 76 66 18l66 58" fill="none" stroke={INK} stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
        <rect x="14" y="94" width="104" height="42" rx="8" fill={INK} /><text class="f" x="66" y="122" text-anchor="middle" font-size="20" fill="#ffc23d">The Bull</text>
        <path d="M34 502V396a32 32 0 0 1 64 0v106z" fill="#6b3f2a" stroke={INK} stroke-width="5" /><circle cx="86" cy="446" r="5" fill="#ffc23d" stroke={INK} stroke-width="3" />
        {Array.from({ length: LIVES }, (_, i) => {
          const on = i < s.lives, x = 30 + (i % 3) * 36 + (i > 2 ? 18 : 0), y = i > 2 ? 290 : 196;
          return (
            <g key={i} transform={`translate(${x} ${y})`} stroke={INK} stroke-width="4" stroke-linejoin="round">
              <path d="M-13 -34h26l-4 62h-18z" fill={CREAM} />
              {on ? <><path d="M-12 -18h24l-3 44h-18z" fill="#ffc23d" stroke="none" /><path d="M-15 -36h30v12h-30z" fill="#fff" /></> : <path d="M-9 -24 9 20M9 -24-9 20" stroke-width="3.500" stroke-linecap="round" opacity=".55" />}
              <path d="M-13 -34h26l-4 62h-18z" fill="none" />
            </g>
          );
        })}
        <text x="66" y="356" text-anchor="middle" font-size="19" fill={INK}>{s.lives === 1 ? '1 life left' : `${s.lives} lives left`}</text>
      </g>
      {all.map(({ z, lane }) => {
        const base = Y0 + lane * LH + LH - 9, hot = near?.id === z.id, k = z.max === 3 ? 1.06 : z.max === 2 ? .98 : .9;
        return (
          <g key={z.id} class="zom-z" style={{ transform: `translate(${X(z.d)}px, ${base}px)` }}>
            <g class="zom-in">
              <g key={z.hurt} class={z.hurt ? 'zom-hurt' : ''}>
                <g transform={`translate(-22 0) scale(${k})`}><g class="zom-sway"><Zombie tough={z.max} /></g></g>
              </g>
              <g transform="translate(34 -40)">
                <path d="M-30 6h-14" stroke={INK} stroke-width="5" stroke-linecap="round" />
                <rect x="-30" y="-32" width="60" height="62" rx="10" fill={hot ? '#ffc23d' : CREAM} stroke={INK} stroke-width={hot ? 5.500 : 4} />
                <text y="-6" dy=".36em" text-anchor="middle" font-size="40" fill={INK}>{z.n}</text>
                {Array.from({ length: z.max }, (_, i) => <circle key={i} cx={(i - (z.max - 1) / 2) * 15} cy="20" r="5" fill={i < z.hp ? '#ff3f4f' : 'none'} stroke={INK} stroke-width="3" />)}
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
const Art = () => (
  <g>
    <path d="M76 112V42l20-18 20 18v70z" fill="#ff9e45" stroke={INK} stroke-width="4" stroke-linejoin="round" /><path d="M86 112V84a10 10 0 0 1 20 0v28z" fill="#6b3f2a" stroke={INK} stroke-width="4" />
    <g transform="translate(44 112) scale(1.2)"><g transform="scale(-1 1)"><Zombie tough={1} /></g></g>
    <path d="M4 112h112" stroke={INK} stroke-width="5" stroke-linecap="round" />
  </g>
);
export default { def: zombies, Stage, Art, order: 3 } satisfies GameModule<Zombies>;
