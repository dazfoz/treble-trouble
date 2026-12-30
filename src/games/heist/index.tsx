import type { GameModule, StageProps } from '../../engine/types';
import { final, heist, mult, worth, type Heist } from './logic';
import './heist.css';

const INK = '#2b1038', CREAM = '#fff4dc', RED = '#ff3f4f';
const Coin = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y})`}><circle r="15" fill="#ffc23d" stroke={INK} stroke-width="4" /><path d="M0 -7v14" stroke={INK} stroke-width="4" stroke-linecap="round" /></g>;

function Stage({ s, g }: StageProps<Heist>) {
  const over = g.over, done = g.awaiting || over, tripped = done && s.trip > s.paid, paid = done && s.paid > s.trip, v = worth(s, g), m = mult(g);
  const big = tripped ? 'Lost!' : paid ? String(s.lastBag) : String(v), base = new Set(s.base);
  const cols = s.alarms.length > 10 ? 5 : s.alarms.length > 5 ? 5 : 5, cell = 50;
  return (
    <svg class="svgstage" viewBox="0 0 620 510">
      <text class="f" x="8" y="38" font-size="30" fill={INK}>{final(s, g) ? 'Last round, double!' : `Round ${g.round} of ${s.rounds}`}</text>
      <g key={'t' + s.trip} class={s.trip ? 'hst-trip' : ''}>
        <g key={'b' + g.darts.length + ':' + s.paid} class="hst-in">
          <path d="M96 150q44 26 88 0l22-58q-66-30-132 0z" fill="#c9a877" stroke={INK} stroke-width="6" stroke-linejoin="round" />
          <path d="M92 150C20 214-2 330 20 420q12 60 120 62t120-62c22-90 0-206-72-270q-48 22-96 0z" fill="#e3c08d" stroke={INK} stroke-width="6" stroke-linejoin="round" />
          <path d="M90 152q50 22 100 0" fill="none" stroke={INK} stroke-width="11" stroke-linecap="round" /><path d="M90 152q50 22 100 0" fill="none" stroke="#ff6f59" stroke-width="4" stroke-linecap="round" />
          <text class="f" x="140" y="222" text-anchor="middle" font-size="30" fill={INK}>{paid ? 'Banked' : tripped ? 'Alarm!' : 'In the bag'}</text>
          <text x="140" y="330" dy=".36em" text-anchor="middle" font-size={big.length > 3 ? 92 : big.length > 2 ? 118 : 150} fill={tripped ? RED : INK}>{big}</text>
          {!done && final(s, g) && s.bag > 0 && <text x="140" y="436" text-anchor="middle" font-size="22" fill={INK}>{s.bag} doubled</text>}
        </g>
      </g>
      {paid && <g key={'p' + s.paid}><g class="hst-paid"><Coin x={120} y={170} /><Coin x={158} y={150} /><Coin x={96} y={140} /></g></g>}
      {!done && (
        <g key={'m' + m} class="hst-a">
          <rect x="322" y="5" width="290" height="46" rx="23" fill={m === 3 ? '#ff6f59' : m === 2 ? '#ff9e45' : CREAM} stroke={INK} stroke-width="5" />
          <text x="467" y="36" text-anchor="middle" font-size="23" fill={INK}>{['First dart pays ×1', 'Second dart pays ×2', 'Third dart pays ×3'][m - 1]}</text>
        </g>
      )}
      <rect x="316" y="62" width="298" height="442" rx="24" fill="#6b5a86" stroke={INK} stroke-width="6" />
      <g key={'bell' + s.trip} transform="translate(465 96)">
        <g class={s.trip && tripped ? 'hst-bell' : ''}>
          <path d="M-26 22q4-8 4-24a22 22 0 0 1 44 0q0 16 4 24z" fill={RED} stroke={INK} stroke-width="5" stroke-linejoin="round" /><circle cy="27" r="6" fill={INK} /><circle cy="-26" r="5" fill={INK} />
        </g>
      </g>
      <text class="f" x="465" y="160" text-anchor="middle" font-size="27" fill={CREAM}>{s.alarms.length} alarmed</text>
      {s.alarms.map((n, i) => {
        const rows = Math.ceil(s.alarms.length / cols), row = Math.floor(i / cols), inRow = row === rows - 1 ? s.alarms.length - row * cols : cols;
        const x = 465 + ((i % cols) - (inRow - 1) / 2) * (cell + 5), y = 200 + row * (cell + 6);
        return (
          <g key={n} class={base.has(n) ? '' : 'hst-a'}>
            <circle cx={x} cy={y} r={cell / 2} fill={RED} stroke={INK} stroke-width="4" />
            <text x={x} y={y} dy=".36em" text-anchor="middle" font-size="27" fill={CREAM}>{n}</text>
          </g>
        );
      })}
      <g transform="translate(465 430)">
        <circle r="56" fill="#c9bfd0" stroke={INK} stroke-width="6" /><circle r="38" fill="none" stroke={INK} stroke-width="4" />
        <g stroke={INK} stroke-width="7" stroke-linecap="round"><path d="M-24 0h48M0 -24v48M-17 -17l34 34M17 -17l-34 34" /></g><circle r="10" fill="#ffc23d" stroke={INK} stroke-width="4" />
      </g>
    </svg>
  );
}
const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M46 38q14 8 28 0l8-22q-22-10-44 0z" fill="#c9a877" />
    <path d="M44 38C14 58 6 92 16 104q8 10 44 10t44-10c10-12 2-46-28-66q-16 8-32 0z" fill="#e3c08d" />
    <path d="M43 39q17 9 34 0" fill="none" stroke-width="7" /><path d="M43 39q17 9 34 0" fill="none" stroke="#ff6f59" stroke-width="2.500" />
    <text x="60" y="97" text-anchor="middle" font-family="Shrikhand" font-size="54" fill="#2b1038" stroke="none">£</text>
    <circle cx="100" cy="24" r="11" fill="#ffc23d" /><circle cx="18" cy="30" r="8" fill="#ffc23d" /><path d="M100 19v10M18 27v6" stroke-width="3" />
  </g>
);
export default { def: heist, Stage, Art, order: 7 } satisfies GameModule<Heist>;
