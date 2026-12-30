import type { GameModule, StageProps } from '../../engine/types';
import { height, invaders, type Inv } from './logic';
import './invaders.css';

const INK = '#2b1038', CREAM = '#fff4dc', NIGHT = '#2b1038';
const HUE = ['#b5dd4c', '#ff8fc0', '#62b6ff'];
const GROUND = 520, ROW = 43, TOP = 62;

/** Three home-grown species, one per row of a column. Each is drawn about 56 wide and 32 tall around (0,0). */
function Alien({ k }: { k: number }) {
  const c = HUE[k % 3];
  if (k % 3 === 0) return ( // Blip: one big eye, two feelers, three stubby feet
    <g stroke={CREAM} stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-9 -12-15 -19M9 -12 15 -19" fill="none" /><circle cx="-16" cy="-20" r="3" fill={c} /><circle cx="16" cy="-20" r="3" fill={c} />
      <path d="M-22 4a22 17 0 0 1 44 0v6h-9l-4 6-4-6h-10l-4 6-4-6h-9z" fill={c} />
      <circle cy="-1" r="8" fill={CREAM} stroke="none" /><circle cx="1" cy="0" r="4" fill={INK} stroke="none" />
    </g>
  );
  if (k % 3 === 1) return ( // Crabbo: wide shell, pincers up, two eyes on stalks
    <g stroke={CREAM} stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-20 -2-28 -12l5 -6M20 -2 28 -12l-5 -6" fill="none" />
      <path d="M-24 8q0-20 24-20t24 20l-8 6-8-5-8 5-8-5-8 5z" fill={c} />
      <circle cx="-9" cy="-1" r="5.500" fill={CREAM} stroke="none" /><circle cx="9" cy="-1" r="5.500" fill={CREAM} stroke="none" />
      <circle cx="-8" cy="0" r="2.500" fill={INK} stroke="none" /><circle cx="10" cy="0" r="2.500" fill={INK} stroke="none" />
    </g>
  );
  return ( // Squidge: dome head, wavy tentacles
    <g stroke={CREAM} stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-14 4q-6 6-2 12M-5 5q-4 6 0 11M5 5q4 6 0 11M14 4q6 6 2 12" fill="none" />
      <path d="M-20 6q-2-24 20-24t20 24z" fill={c} />
      <path d="M-13 -3h9v6h-9zM4 -3h9v6H4z" fill={INK} stroke="none" /><path d="M-11 -1h3M6 -1h3" stroke={CREAM} stroke-width="2.500" />
    </g>
  );
}
const Shield = ({ on }: { on: boolean }) => (
  <path d="M0 -15 13 -10v9q0 11-13 17-13-6-13-17v-9z" fill={on ? '#35c9a5' : 'none'} stroke={on ? CREAM : '#fff4dc'} stroke-opacity={on ? 1 : 0.35} stroke-width="3.500" stroke-linejoin="round" stroke-dasharray={on ? undefined : '5 4'} />
);

/** A night sky of alien columns coming down on the city. Each column has a gun turret wearing its number. */
function Stage({ s, g, colours }: StageProps<Inv>) {
  const k = s.cols.length, cx = (i: number) => 305 + (i - (k - 1) / 2) * (560 / Math.max(k, 5));
  const yAt = (h: number) => GROUND - 30 - h * ROW;
  const n = g.n, cw = 594 / n;
  return (
    <svg class="svgstage" viewBox="0 0 610 650">
      <rect x="4" y="9" width="602" height="560" rx="30" fill={INK} />
      <rect x="4" y="3" width="602" height="560" rx="30" fill={NIGHT} stroke={INK} stroke-width="6" />
      <clipPath id="inv-sky"><rect x="7" y="6" width="596" height="554" rx="27" /></clipPath>
      <g clip-path="url(#inv-sky)">
        {[[40, 90], [120, 190], [230, 120], [330, 250], [470, 100], [560, 210], [80, 330], [520, 380], [200, 400], [400, 440], [300, 80], [585, 300]].map(([x, y], i) => (
          <path key={i} class="inv-twinkle" style={{ animationDelay: -i * 0.37 + 's' }} d={`M${x} ${y - 5}l1.500 3.500 3.500 1.500-3.500 1.500-1.500 3.500-1.500-3.500-3.500-1.500 3.500-1.500z`} fill={CREAM} />
        ))}
        <path d="M7 563V512h30v-22h26v30h34v-46h22v16h20v30h30v-18h40v26h28v-40h30v24h36v-14h26v-26h24v44h30v-20h38v28h30v-36h26v20h30v-12h36v43z" fill="#5a3a78" />
        <g fill="#ffc23d">{[[46, 500], [106, 486], [106, 506], [300, 500], [300, 516], [420, 478], [420, 498], [528, 492], [570, 520], [216, 520]].map(([x, y], i) => <rect key={i} x={x} y={y} width="7" height="8" />)}</g>
        <g key={'w' + s.wave} class="inv-in">
          {s.cols.map((c, i) => {
            const h = height(s, c), low = c.left > 0 && h <= 1, x = cx(i), gone = c.size - c.left;
            return (
              <g key={c.num} class={low ? 'inv-low' : ''}>
                {c.left > 0 && <path d={`M${x} ${GROUND - 40}V${yAt(h) + 24}`} stroke={low ? '#ff6f59' : CREAM} stroke-opacity={low ? 0.9 : 0.16} stroke-width="3" stroke-dasharray="3 9" />}
                {Array.from({ length: c.size }, (_, j) => j >= gone && (
                  <g key={j} class="inv-alien" style={{ transform: `translate(${x}px, ${yAt(c.gap - s.drop + j)}px)` }}>
                    <g class="inv-bob" style={{ animationDelay: -((i * 3 + j) % 4) * 0.35 + 's' }}><g transform="scale(1.25)"><Alien k={j} /></g></g>
                  </g>
                ))}
                {c.zap > 0 && !c.landed && (
                  <g key={'z' + c.zap} style={{ pointerEvents: 'none' }}>
                    <path class="inv-beam" d={`M${x} ${GROUND - 44}V${yAt(c.gap - s.drop + gone - 1)}`} stroke="#ffc23d" stroke-width="7" stroke-linecap="round" />
                    <g transform={`translate(${x} ${yAt(c.gap - s.drop + gone - 1)})`}><path class="inv-zap" d="M0 -26 7 -9 25 -12 13 1 24 16 7 12 0 28-7 12-24 16-13 1-25 -12-7 -9z" fill="#ffc23d" stroke={CREAM} stroke-width="3" stroke-linejoin="round" /></g>
                  </g>
                )}
                {c.landed && (
                  <g transform={`translate(${x} ${GROUND - 26})`} key={'x' + s.lost}>
                    <path class="inv-crash" d="M0 -40 10 -14 36 -22 18 0 38 18 12 14 0 40-12 14-38 18-18 0-36 -22-10 -14z" fill="#ff6f59" stroke={CREAM} stroke-width="3.500" stroke-linejoin="round" />
                  </g>
                )}
                <g transform={`translate(${x} ${GROUND})`}>
                  {c.left > 0 && <path d="M0 -26V-44" stroke={CREAM} stroke-width="9" stroke-linecap="round" />}
                  <rect x="-33" y="-27" width="66" height="54" rx="15" fill={c.left > 0 ? (low ? '#ff6f59' : '#ffc23d') : '#5a3a78'} stroke={CREAM} stroke-width="4" />
                  <text dy=".36em" text-anchor="middle" font-size="36" fill={c.left > 0 ? INK : CREAM} fill-opacity={c.left > 0 ? 1 : 0.4} style={{ fontStretch: '80%' }}>{c.num}</text>
                </g>
              </g>
            );
          })}
        </g>
        <rect x="7" y="6" width="596" height={TOP - 12} fill={NIGHT} />
        <path d={`M7 ${TOP - 6}H603`} stroke={CREAM} stroke-opacity=".25" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" />
      </g>
      <text class="f" x="24" y="31" dy=".35em" font-size="27" fill={CREAM}>Wave {s.wave} of {s.waves}</text>
      <g transform="translate(440 30)" key={'s' + s.shields}>
        {[0, 1, 2].map(i => <g key={i} transform={`translate(${i * 34} 0)`}><Shield on={s.shields > i} /></g>)}
      </g>
      <g transform="translate(566 30)">
        <circle r="17" fill={s.bomb ? '#35c9a5' : 'none'} stroke={CREAM} stroke-opacity={s.bomb ? 1 : 0.35} stroke-width="3.500" stroke-dasharray={s.bomb ? undefined : '5 4'} />
        {s.bomb && <circle r="7" fill="#ff6f59" stroke={CREAM} stroke-width="3" />}
      </g>
      {g.names.map((name, p) => {
        const on = p === g.p && !g.over;
        return (
          <g key={p} transform={`translate(${8 + p * cw} 578)`}>
            <rect x="2" y="5" width={cw - 4} height="64" rx="14" fill={INK} />
            <rect x="2" y="0" width={cw - 4} height="64" rx="14" fill={on ? CREAM : colours[p]} stroke={INK} stroke-width={on ? 6 : 4} />
            {on && <rect x="2" y="0" width="16" height="64" rx="0" fill={colours[p]} stroke={INK} stroke-width="4" clip-path="inset(0 round 14px 0 0 14px)" />}
            <text x={cw / 2 + (on ? 7 : 0)} y="19" dy=".35em" text-anchor="middle" font-size={n > 6 ? 14 : n > 4 ? 16 : 19} fill={INK}>{name.length > (n > 5 ? 7 : 11) ? name.slice(0, n > 5 ? 6 : 10) + '…' : name}</text>
            <text x={cw / 2 + (on ? 7 : 0)} y="45" dy=".35em" text-anchor="middle" font-size="30" fill={INK} key={s.zaps[p]}>{s.zaps[p]}</text>
          </g>
        );
      })}
    </svg>
  );
}

const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M12 20l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM104 10l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff4dc" stroke-width="3" />
    <path d="M44 34 32 18M76 34 88 18" /><circle cx="30" cy="15" r="6" fill="#ffc23d" /><circle cx="90" cy="15" r="6" fill="#ffc23d" />
    <path d="M18 70q0-40 42-40t42 40v12H86l-8 12-8-12H50l-8 12-8-12H18z" fill="#b5dd4c" />
    <circle cx="60" cy="58" r="17" fill="#fff4dc" /><circle cx="63" cy="60" r="8" fill={INK} stroke="none" /><circle cx="60" cy="56" r="3" fill="#fff4dc" stroke="none" />
    <path d="M60 115v-13" stroke-width="11" /><path d="M60 115v-13" stroke="#ff6f59" stroke-width="5" /><path d="M36 112l6-8M84 112l-6-8" stroke-width="3.500" />
  </g>
);
export default { def: invaders, Stage, Art, order: 10, ownRail: true } satisfies GameModule<Inv>;
