import type { GameModule, StageProps } from '../../engine/types';
import { knockout, type Knockout } from './logic';
import './knockout.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const Glove = ({ c }: { c: string }) => (
  <g stroke={INK} stroke-width="6" stroke-linejoin="round">
    <rect x="-128" y="-40" width="62" height="80" rx="12" fill={CREAM} />
    <path d="M-124 -14h54M-124 14h54" stroke-width="4" />
    <path d="M-70 -52H18q62 0 62 56T18 60H-70z" fill={c} />
    <path d="M-34 -52q-18-38 22-38 30 0 30 38" fill={c} />
    <path d="M56 -16q10 20 0 40" fill="none" stroke-width="5" stroke-linecap="round" />
  </g>
);

/** A punch bag wearing the score to beat, and the thrower's glove closing in on it. */
function Stage({ s, g, colours }: StageProps<Knockout>) {
  const me = g.p, wait = g.awaiting || g.over, free = s.target < 0, t = Math.max(0, s.target), v = s.turn, lost = wait && s.fell;
  const prog = wait ? 0.15 : s.through ? 1 : free ? 0.3 : Math.min(0.92, v / (t + 1));
  const gx = 122 + prog * 150;
  const line = wait ? (lost ? (g.out[me] ? 'Knocked out!' : 'Not enough. Life lost') : `${v} is the score to beat`)
    : free ? 'Free turn: set the score' : s.through ? 'Safe! Now pile it on' : t >= 180 ? 'It can’t be beaten!' : `${t - v + 1} more to be safe`;
  const bad = lost || (!wait && !free && !s.through);
  const hit = s.through && !wait;
  return (
    <svg class="svgstage" viewBox="0 0 610 520">
      <path d="M250 22H600" stroke={INK} stroke-width="16" stroke-linecap="round" />
      <g class={'ko-bag' + (hit ? ' hit' : '')} key={hit ? 'h' : 'i' + t}>
        <path d="M448 28V70M420 96l28-28 28 28" fill="none" stroke={INK} stroke-width="7" stroke-linejoin="round" />
        <rect x="340" y="92" width="216" height="318" rx="56" fill="#ff6f59" stroke={INK} stroke-width="7" />
        <path d="M343 142H553M343 360H553" stroke={INK} stroke-width="5" />
        <rect x="343" y="170" width="210" height="162" fill={CREAM} stroke={INK} stroke-width="5" />
        <text class="f" x="448" y="126" dy=".3em" text-anchor="middle" font-size="27" fill={INK}>{free ? 'First go' : wait ? 'New score' : 'Beat this'}</text>
        <text x="448" y="252" dy=".35em" text-anchor="middle" font-size={free ? 64 : t > 99 ? 112 : 140} fill={INK} class={free ? 'f' : ''} style={{ letterSpacing: '-.04em', fontStretch: '80%' }}>{free ? 'Free' : t}</text>
        {s.setter >= 0 && <g transform="translate(448 386)"><circle r="15" fill={colours[s.setter]} stroke={INK} stroke-width="5" /></g>}
      </g>
      <g style={{ transform: `translate(${gx}px, 250px)`, transition: 'transform .35s cubic-bezier(.2,1.5,.4,1)' }}>
        <g class={hit ? 'ko-punch' : ''}><Glove c={colours[me]} /></g>
        <text x="-10" y="6" dy=".35em" text-anchor="middle" font-size={v > 99 ? 58 : 70} fill={INK} key={v} class="ko-num" style={{ fontStretch: '80%' }}>{v}</text>
      </g>
      <rect x="8" y="436" width="594" height="76" rx="24" fill={INK} />
      <rect x="8" y="428" width="594" height="76" rx="24" fill={bad ? '#ffc23d' : '#35c9a5'} stroke={INK} stroke-width="6" />
      <text class="f" x="305" y="466" dy=".35em" text-anchor="middle" font-size={line.length > 22 ? 34 : 40} fill={INK}>{line}</text>
    </svg>
  );
}

const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M50 8h64" stroke-width="6" /><path d="M86 10v12" />
    <g transform="rotate(14 86 22)">
      <rect x="66" y="22" width="40" height="78" rx="16" fill="#ffc23d" /><path d="M66 38h40M66 84h40" stroke-width="3" />
    </g>
    <g transform="rotate(-12 40 70)">
      <rect x="2" y="60" width="16" height="26" rx="4" fill="#fff4dc" />
      <path d="M18 54h26q22 0 22 20T44 94H18z" fill="#62b6ff" /><path d="M30 54q-6-14 9-14 11 0 11 14" fill="#62b6ff" />
    </g>
    <path d="M72 52l8-10M78 62l12-4M70 44l2-12" stroke-width="3" />
  </g>
);
export default { def: knockout, Stage, Art, order: 13 } satisfies GameModule<Knockout>;
