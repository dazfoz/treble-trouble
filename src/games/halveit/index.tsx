import type { GameModule, StageProps } from '../../engine/types';
import { TARGETS, halveit, targetOf, type HalveIt } from './logic';
import './halveit.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const Cleaver = () => (
  <g stroke={INK} stroke-width="6" stroke-linejoin="round">
    <rect x="-13" y="-150" width="26" height="92" rx="11" fill="#ff9e45" />
    <circle cx="0" cy="-128" r="4" fill={INK} stroke="none" /><circle cx="0" cy="-86" r="4" fill={INK} stroke="none" />
    <path d="M-16 -60H74q14 0 14 14V40q0 12-12 12H-16z" fill="#e8ecf4" />
    <path d="M-16 28H88" stroke-width="4" opacity=".4" /><circle cx="64" cy="-36" r="8" fill={CREAM} />
  </g>
);

/** The round's target on a butcher's block, with the cleaver waiting for anyone who misses it. */
function Stage({ s, g }: StageProps<HalveIt>) {
  const r = Math.min(g.round, TARGETS.length), t = targetOf(r), me = g.p, safe = s.hits > 0;
  const chopped = g.awaiting && !safe && s.chopped === me && s.from > 0, now = s.score[me];
  const big = t.k === 'n' ? String(t.n) : t.k === 'b' ? 'Bull' : t.k === 'd' ? 'double' : 'treble';
  return (
    <svg class="svgstage" viewBox="0 0 610 520">
      {TARGETS.map((x, i) => {
        const on = i + 1 === r, done = i + 1 < r;
        return (
          <g key={i} transform={`translate(${37 + i * 67} ${on ? 40 : 36})`}>
            <rect x={on ? -33 : -29} y={on ? -32 : -24} width={on ? 66 : 58} height={on ? 64 : 48} rx="14" fill={on ? '#ffc23d' : done ? INK : CREAM} stroke={INK} stroke-width="4" />
            <text dy=".36em" text-anchor="middle" font-size={x.short.length > 2 ? (on ? 25 : 21) : on ? 36 : 27} fill={done ? CREAM : INK} style={{ fontStretch: '80%' }}>{x.short}</text>
          </g>
        );
      })}
      <rect x="8" y="104" width="424" height="296" rx="34" fill={INK} />
      <rect x="8" y="94" width="424" height="296" rx="34" fill="#ff9e45" stroke={INK} stroke-width="6" />
      <rect x="30" y="116" width="380" height="252" rx="20" fill={CREAM} stroke={INK} stroke-width="5" />
      <g key={r} class="hv-target">
        {t.k === 'n' && <text x="220" y="246" dy=".35em" text-anchor="middle" font-size="250" fill={INK} style={{ letterSpacing: '-.05em' }}>{big}</text>}
        {t.k === 'b' && <text class="f" x="220" y="246" dy=".35em" text-anchor="middle" font-size="150" fill={INK}>Bull</text>}
        {(t.k === 'd' || t.k === 't') && <>
          <text class="f" x="220" y="186" dy=".35em" text-anchor="middle" font-size="70" fill={INK}>Any</text>
          <text class="f" x="220" y="284" dy=".35em" text-anchor="middle" font-size="104" fill={t.k === 'd' ? '#12a17d' : '#e8452c'} stroke={INK} stroke-width="8" paint-order="stroke" stroke-linejoin="round">{big}</text>
        </>}
      </g>
      <g transform="translate(486 262)">
        <g class={'hv-cleaver' + (chopped ? ' chop' : safe ? ' safe' : ' wait')} key={chopped ? 'c' + s.chop : safe ? 's' : 'w'}><Cleaver /></g>
      </g>
      <g transform="translate(305 458)">
        <rect x="-297" y="-46" width="594" height="100" rx="26" fill={INK} />
        <rect x="-297" y="-54" width="594" height="100" rx="26" fill={safe ? '#35c9a5' : chopped || s.from > 0 ? '#ff6f59' : CREAM} stroke={INK} stroke-width="6" />
        {safe ? <>
          <text class="f" x="-270" y="-4" dy=".35em" font-size="46" fill={INK}>Safe!</text>
          <text x="272" y="-4" dy=".35em" text-anchor="end" font-size="76" fill={INK} key={s.turn} class="hv-num">+{s.turn}</text>
        </> : chopped ? <>
          <text class="f" x="-270" y="-4" dy=".35em" font-size="46" fill={INK}>Halved to</text>
          <text x="272" y="-4" dy=".35em" text-anchor="end" font-size="84" fill={INK}>{now}</text>
        </> : s.from > 0 ? <>
          <text class="f" x="-270" y="-22" dy=".35em" font-size="31" fill={INK}>Miss all three</text>
          <text class="f" x="-270" y="16" dy=".35em" font-size="31" fill={INK}>and you drop to</text>
          <text x="272" y="-4" dy=".35em" text-anchor="end" font-size="84" fill={INK}>{Math.floor(s.from / 2)}</text>
        </> : <text class="f" x="0" y="-4" dy=".35em" text-anchor="middle" font-size="38" fill={INK}>Nothing to lose yet</text>}
      </g>
    </svg>
  );
}

const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <text x="22" y="96" font-size="54" font-family="Shrikhand" fill="#fff4dc" stroke-width="7" paint-order="stroke" text-anchor="middle" transform="rotate(-9 25 80)">4</text>
    <text x="101" y="100" font-size="54" font-family="Shrikhand" fill="#fff4dc" stroke-width="7" paint-order="stroke" text-anchor="middle" transform="rotate(13 99 84)">0</text>
    <rect x="55" y="4" width="14" height="36" rx="6" fill="#ff6f59" />
    <path d="M46 38h32v62q0 8-8 8H46z" fill="#e8ecf4" /><circle cx="68" cy="50" r="4" fill="#fff4dc" stroke-width="3" />
    <path d="M46 96h32" stroke-width="3" opacity=".4" />
    <path d="M36 112h52" stroke-width="5" />
    <path d="M30 34l-8-8M94 34l8-8M22 50H12M98 50h10" stroke-width="3" />
  </g>
);
export default { def: halveit, Stage, Art, order: 8 } satisfies GameModule<HalveIt>;
