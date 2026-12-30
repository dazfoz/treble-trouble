import type { GameModule, StageProps } from '../../engine/types';
import { limbo, type Limbo } from './logic';
import './limbo.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const FLOOR = 446;
/** Screen height for a score: low scores are spread out, big ones squash up towards the top of the poles. */
const lift = (v: number) => 330 * (1 - Math.exp(-Math.max(0, v) / 48));

/** A beach limbo: the bar sits at the score to get under, and the dancer stands taller with every point scored. */
function Stage({ s, g, colours }: StageProps<Limbo>) {
  const me = g.p, c = colours[me], bar = s.bar, barY = FLOOR - lift(bar);
  const live = !g.awaiting && !g.over, failed = !!s.fail;
  // the dancer's head rides at the running total; before the first dart they're flat out on the sand
  const top = FLOOR - Math.max(lift(s.sum), 34), hx = 392 - Math.min(1, lift(s.sum) / 300) * 62, hy = top + 30;
  const fx = 300, fy = FLOOR - 8, len = Math.hypot(hx - fx, hy - fy), ang = Math.atan2(hy - fy, hx - fx) * 180 / Math.PI;
  const under = s.done && !failed;
  const word = failed ? (s.fail === 'miss' ? 'Off the board!' : 'Clang!') : under ? 'Under!' : g.darts.length ? `${s.bar - s.sum - 1} to spare` : 'How low can you go?';
  return (
    <svg class="svgstage" viewBox="0 0 610 510">
      <rect x="4" y="9" width="602" height="497" rx="34" fill={INK} />
      <rect x="4" y="3" width="602" height="497" rx="34" fill="#62b6ff" stroke={INK} stroke-width="6" />
      <clipPath id="lmb-c"><rect x="7" y="6" width="596" height="491" rx="31" /></clipPath>
      <g clip-path="url(#lmb-c)">
        <circle cx="520" cy="70" r="44" fill="#ffc23d" stroke={INK} stroke-width="5" />
        <path d="M0 400q150-26 305-6t305-8v130H0z" fill="#35c9a5" stroke={INK} stroke-width="5" />
        <path d={`M0 ${FLOOR}H610V520H0z`} fill={CREAM} stroke={INK} stroke-width="5" />
        <g transform="translate(46 446)">
          <path d="M0 0q-4-80 14-150" fill="none" stroke={INK} stroke-width="16" stroke-linecap="round" /><path d="M0 0q-4-80 14-150" fill="none" stroke="#ff9e45" stroke-width="7" stroke-linecap="round" />
          <g transform="translate(14 -150)"><g class="lmb-sway">
            <path d="M0 0q-40-34-78-6 44-6 78 6zM0 0q34-40 78-18-46 0-78 18zM0 0q-16-48-58-50 34 16 58 50zM0 0q22-46 60-44-34 14-60 44z" fill="#b5dd4c" stroke={INK} stroke-width="4" stroke-linejoin="round" />
          </g></g>
        </g>
        <g transform="translate(196 96)"><g class="lmb-note" fill={INK}><path d="M246 58v-34l26-7v34" fill="none" stroke={INK} stroke-width="4" stroke-linejoin="round" /><ellipse cx="239" cy="58" rx="8" ry="6" /><ellipse cx="265" cy="51" rx="8" ry="6" /></g></g>
      </g>
      {[150, 572].map(x => (
        <g key={x}>
          <path d={`M${x} ${FLOOR + 6}V96`} stroke={INK} stroke-width="20" stroke-linecap="round" /><path d={`M${x} ${FLOOR + 6}V96`} stroke="#ff9e45" stroke-width="10" stroke-linecap="round" />
          {[150, 220, 290, 360, 420].map(y => <path key={y} d={`M${x - 8} ${y}h16`} stroke={INK} stroke-width="4" />)}
          <ellipse cx={x} cy={FLOOR + 8} rx="26" ry="9" fill={INK} />
        </g>
      ))}
      <g class="lmb-move" style={{ transform: `translate(0px, ${barY}px)` }}>
        <g key={'b' + s.ticks + s.fail} class={failed && live ? 'lmb-clang' : ''} style={{ transformOrigin: '572px 0' }}>
          <path d="M118 0H598" stroke={INK} stroke-width="22" stroke-linecap="round" /><path d="M118 0H598" stroke="#ff6f59" stroke-width="11" stroke-linecap="round" />
          <path d="M190 0h34M300 0h34M410 0h34M520 0h34" stroke={CREAM} stroke-width="11" />
          <rect x="6" y="-52" width="130" height="112" rx="26" fill={INK} />
          <rect x="6" y="-58" width="130" height="112" rx="26" fill="#ffc23d" stroke={INK} stroke-width="6" />
          <text class="f" x="71" y="-35" dy=".35em" text-anchor="middle" font-size="19" fill={INK}>{s.done ? 'New bar' : 'Get under'}</text>
          <text key={bar} class="lmb-num" x="71" y="10" dy=".36em" text-anchor="middle" font-size={bar > 99 ? 56 : 74} fill={INK} style={{ fontStretch: '80%', letterSpacing: '-.03em' }}>{bar}</text>
          {s.setBy >= 0 && <circle cx="130" cy="46" r="13" fill={colours[s.setBy]} stroke={INK} stroke-width="5" />}
        </g>
      </g>
      <g class="lmb-move" style={{ transform: `translate(${fx}px, ${fy}px) rotate(${ang}deg) scaleX(${len / 100})` }}>
        <path d="M0 0H100" stroke={INK} stroke-width="40" stroke-linecap="round" vector-effect="non-scaling-stroke" /><path d="M0 0H100" stroke={c} stroke-width="28" stroke-linecap="round" vector-effect="non-scaling-stroke" />
      </g>
      <path d={`M${fx - 4} ${fy + 4}h-34M${fx + 6} ${fy + 4}h-10`} stroke={INK} stroke-width="16" stroke-linecap="round" />
      <g class="lmb-move" style={{ transform: `translate(${hx}px, ${hy}px)` }}>
        <path d="M-14 16-50 34M18 14 58 6" stroke={INK} stroke-width="13" stroke-linecap="round" /><path d="M-14 16-50 34M18 14 58 6" stroke={c} stroke-width="5" stroke-linecap="round" />
        <circle r="30" fill={c} stroke={INK} stroke-width="5" />
        {failed
          ? <path d="M-17 -10l9 9m0-9-9 9M6 -10l9 9m0-9-9 9M-10 14q10-9 20 0" fill="none" stroke={INK} stroke-width="4" stroke-linecap="round" />
          : <g><circle cx="-10" cy="-5" r="4.500" fill={INK} /><circle cx="11" cy="-5" r="4.500" fill={INK} /><path d={under ? 'M-12 7q12 14 24 0z' : 'M-10 9q10 8 20 0'} fill={under ? CREAM : 'none'} stroke={INK} stroke-width="4" stroke-linecap="round" stroke-linejoin="round" /></g>}
        <g transform="translate(96 -4)">
          <rect x="-48" y="-36" width="96" height="72" rx="22" fill={CREAM} stroke={INK} stroke-width="5" />
          <text key={s.sum} class="lmb-num" dy=".36em" text-anchor="middle" font-size={s.sum > 99 ? 50 : 62} fill={INK} style={{ fontStretch: '80%' }}>{s.sum}</text>
        </g>
      </g>
      <g transform="translate(296 44)" key={word}>
        <text class="f lmb-num" dy=".35em" text-anchor="middle" font-size="35" fill={INK} stroke={CREAM} stroke-width="8" paint-order="stroke" stroke-linejoin="round">{word}</text>
      </g>
    </svg>
  );
}

const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M16 108V22M104 108V22" stroke-width="9" /><path d="M16 108V22M104 108V22" stroke="#ff9e45" stroke-width="3" />
    <path d="M8 46h104" stroke-width="10" /><path d="M8 46h104" stroke="#ff6f59" stroke-width="4" />
    <path d="M44 104 58 88 80 78" stroke-width="13" /><path d="M44 104 58 88 80 78" stroke="#ff8fc0" stroke-width="6" />
    <path d="M34 106h14" stroke-width="8" />
    <circle cx="88" cy="72" r="13" fill="#ffc23d" /><path d="M84 70v.5M92 68v.5M85 77q5 2 8-2" stroke-width="3" />
    <path d="M66 82 54 66M72 80l-2-18" stroke-width="5" />
  </g>
);
export default { def: limbo, Stage, Art, order: 13 } satisfies GameModule<Limbo>;
