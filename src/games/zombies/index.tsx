import type { GameModule, StageProps } from '../../engine/types';
import { useRef } from 'preact/hooks';
import { LANES, LIVES, nearest, zombies, type Zom, type Zombies } from './logic';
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

interface Seen { z: Zom; lane: number }
function Stage({ s, g }: StageProps<Zombies>) {
  const LH = 76, Y0 = 126, near = nearest(s), X = (d: number) => 196 + (d - 1) * 86;
  const all: Seen[] = s.lanes.flatMap((z, lane) => z ? [{ z, lane }] : []).sort((a, b) => a.lane - b.lane || a.z.id - b.z.id);
  // remember who was on the street last time, so a zombie that has gone can be shown falling over
  const mem = useRef<{ sig: string; prev: Seen[]; ghosts: Seen[] }>({ sig: '', prev: [], ghosts: [] });
  const sig = all.map(a => a.z.id).join() + ':' + s.ev + ':' + s.tick;
  if (sig !== mem.current.sig) {
    const m = mem.current;
    m.ghosts = m.sig ? m.prev.filter(a => !all.some(c => c.z.id === a.z.id)) : [];
    m.prev = all; m.sig = sig;
  }
  const lost = g.over && !g.winners.length;
  const figure = (z: Zom, hot: boolean) => {
    const k = z.max === 3 ? 1.5 : z.max === 2 ? 1.38 : 1.26;
    return (
      <>
        <g transform={`translate(-26 0) scale(${k})`}><g class="zom-sway"><Zombie tough={z.max} /></g></g>
        <g transform="translate(40 -66)">
          <path d="M-36 34-52 44" stroke={INK} stroke-width="6" stroke-linecap="round" />
          <rect x="-38" y="-38" width="76" height="76" rx="12" fill={hot ? '#ffc23d' : CREAM} stroke={INK} stroke-width={hot ? 6 : 5} />
          <text y="-8" dy=".36em" text-anchor="middle" font-size={z.n > 9 ? 46 : 52} fill={INK}>{z.n}</text>
          {Array.from({ length: z.max }, (_, i) => <circle key={i} cx={(i - (z.max - 1) / 2) * 18} cy="25" r="6" fill={i < z.hp ? '#ff3f4f' : 'none'} stroke={INK} stroke-width="3" />)}
        </g>
      </>
    );
  };
  return (
    <svg class="svgstage" viewBox="0 0 620 510">
      <rect x="3" y="3" width="614" height="504" rx="22" fill="#4b2a5c" stroke={INK} stroke-width="6" />
      <circle class="zom-moon" cx="548" cy="64" r="44" fill={CREAM} /><circle cx="532" cy="52" r="9" fill="#e9dcf5" /><circle cx="562" cy="78" r="6" fill="#e9dcf5" />
      <path d="M130 124V92l22-14 18 16V70h30v-18l14-10 14 10v40h26V64l20 8v30h34V80h22v-22h28v42h30V72l18-12 16 14v34h36V96h30v28z" fill={INK} />
      <g fill="#ffc23d"><rect x="208" y="62" width="7" height="9" /><rect x="346" y="68" width="7" height="9" /><rect x="434" y="84" width="7" height="9" /><rect x="300" y="84" width="7" height="9" /></g>
      <path d="M6 124h608v360q0 20-20 20H26q-20 0-20-20z" fill="#6b5a86" />
      {Array.from({ length: LANES - 1 }, (_, i) => <path key={i} d={`M140 ${Y0 + (i + 1) * LH}H606`} stroke={CREAM} stroke-width="4" stroke-dasharray="26 22" stroke-linecap="round" opacity=".32" />)}
      <path d="M6 124h608" stroke={INK} stroke-width="5" />
      <g stroke={INK} stroke-width="4" stroke-linejoin="round" fill="#c9bfd0"><path d="M584 124v-26a12 12 0 0 1 24 0v26z" /><path d="M556 124v-16h-7v-8h7v-9h8v9h7v8h-7v16z" /></g>
      <text class="f" x="146" y="42" font-size="32" fill={CREAM}>Wave {s.wave} of {s.waves}</text>
      <text x="147" y="68" font-size="19" fill={CREAM}>{s.queue.length ? `${s.queue.length} more on the way` : 'Last of this wave'}</text>
      <g key={'b' + s.bit} class={s.bit ? 'zom-bit' : ''}>
        <path d="M10 504V76l56-46 56 46v428z" fill="#ff9e45" stroke={INK} stroke-width="5" stroke-linejoin="round" />
        <path d="M4 82 66 30l62 52" fill="none" stroke={INK} stroke-width="10" stroke-linecap="round" stroke-linejoin="round" />
        <rect x="16" y="96" width="100" height="40" rx="8" fill={INK} /><text class="f" x="66" y="123" text-anchor="middle" font-size="20" fill="#ffc23d">The Bull</text>
        {Array.from({ length: LIVES }, (_, i) => {
          const on = i < s.lives, x = i < 4 ? 22 + (i % 2) * 52 : 48, y = 152 + Math.floor(i / 2) * 74;
          return (
            <g key={i + ':' + on}>
              <rect x={x} y={y} width="36" height="58" rx="5" fill={on ? '#ffc23d' : INK} stroke={INK} stroke-width="5" />
              {on ? <path d={`M${x + 18} ${y}v58M${x} ${y + 26}h36`} stroke={INK} stroke-width="3.500" /> : <path d={`M${x + 8} ${y + 14}l20 30M${x + 28} ${y + 14}l-20 30`} stroke="#6b5a86" stroke-width="5" stroke-linecap="round" />}
            </g>
          );
        })}
        <text x="66" y="388" text-anchor="middle" font-size="19" fill={INK}>{s.lives === 1 ? '1 life left' : `${s.lives} lives left`}</text>
        <path d="M34 504V432a32 32 0 0 1 64 0v72z" fill={s.bit && s.bit === s.ev || lost ? '#ff3f4f' : INK} stroke={INK} stroke-width="5" />
        {!lost && <g key={'d' + s.bit} class={s.bit ? 'zom-door' : ''}><path d="M37 504V432a29 29 0 0 1 58 0v72z" fill="#8a4f33" stroke={INK} stroke-width="3" /><circle cx="84" cy="462" r="5" fill="#ffc23d" stroke={INK} stroke-width="3" /></g>}
      </g>
      {mem.current.ghosts.map(({ z, lane }) => (
        <g key={'g' + z.id} transform={`translate(${X(Math.max(z.d, 0.4))} ${Y0 + lane * LH + LH - 8})`}>
          <g class={z.hp > 0 ? 'zom-gone' : 'zom-down'}>{figure(z, false)}</g>
          {z.hp <= 0 && <path class="zom-pow" d="M0 -40 10 -14 38 -22 20 0 40 20 12 16 4 42 -8 16 -36 24 -20 2 -40 -18 -12 -14z" transform="translate(-20 -70)" fill="#ffc23d" stroke={INK} stroke-width="5" stroke-linejoin="round" />}
        </g>
      ))}
      {all.map(({ z, lane }) => (
        <g key={z.id} class="zom-z" style={{ transform: `translate(${X(z.d)}px, ${Y0 + lane * LH + LH - 8}px)` }}>
          <g class="zom-in">
            <ellipse cx="-6" cy="1" rx="50" ry="9" fill={INK} opacity=".35" />
            <g key={z.hurt} class={z.hurt ? 'zom-hurt' : ''}>{figure(z, near?.id === z.id)}</g>
            {z.hurt > 0 && <g key={'p' + z.hurt} transform="translate(-26 -76)"><path class="zom-pow" d="M0 -30 8 -10 28 -16 15 0 30 15 9 12 3 32 -6 12 -27 18 -15 2 -30 -14 -9 -10z" fill="#ffc23d" stroke={INK} stroke-width="4" stroke-linejoin="round" /></g>}
          </g>
        </g>
      ))}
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
