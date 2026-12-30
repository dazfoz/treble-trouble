import type { GameModule, StageProps } from '../../engine/types';
import { chances, gotcha, target, type Gotcha } from './logic';
import './gotcha.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const short = (n: string, k: number) => n.length > k ? n.slice(0, k - 1) + '…' : n;

/** A boxing glove punching to the right, wrist at the origin. About 60 wide. */
function Glove({ sw = 5 }: { sw?: number }) {
  return (
    <g stroke={INK} stroke-width={sw} stroke-linejoin="round" stroke-linecap="round">
      <rect x="-2" y="-14" width="16" height="28" rx="4" fill={CREAM} />
      <path d="M14-18h20c16 0 26 8 26 19S50 20 34 20H14z" fill="#ff6f59" />
      <path d="M22-18c0-12 20-12 22-2" fill="#ff6f59" /><path d="M40 4q8 0 12-6" fill="none" stroke-width={sw * .7} />
    </g>
  );
}

/** The thrower's total, who they can catch, and a lane for every player from nought to the target. */
function Stage({ s, g, colours }: StageProps<Gotcha>) {
  const T = target(g), me = g.p, ch = chances(s, g), left = T - s.pts[me];
  const lane = Math.min(46, 250 / g.n), y0 = 244 + (250 - lane * g.n) / 2, X0 = 34, X1 = 560, r = Math.min(17, lane * .42);
  const x = (v: number) => X0 + (X1 - X0) * v / T;
  const ahead = g.names.map((_, q) => q).filter(q => s.pts[q] > s.pts[me]).sort((a, b) => s.pts[a] - s.pts[b])[0];
  return (
    <svg class="svgstage" viewBox="0 0 610 507">
      <text key={s.pts[me]} class="gotcha-big" x="6" y="136" font-size="166" fill={INK} stroke={CREAM} stroke-width="10" paint-order="stroke" stroke-linejoin="round" style={{ letterSpacing: '-.045em' }}>{s.pts[me]}</text>
      <text x="12" y="188" font-size="28" fill={INK}>{left} to go</text>
      <g transform="translate(318 8)">
        {ch.length === 0 && (
          <g>
            <rect x="0" y="34" width="288" height="118" rx="22" fill={INK} />
            <text class="f" x="144" y="78" text-anchor="middle" font-size="28" fill="#ffc23d">{ahead === undefined ? 'Out in front' : 'Nobody in range'}</text>
            <text x="144" y="120" text-anchor="middle" font-size="23" fill={CREAM}>{ahead === undefined ? 'Watch your back!' : `${short(g.names[ahead], 9)} is ${s.pts[ahead] - s.pts[me]} ahead`}</text>
          </g>
        )}
        {ch.slice(0, 3).map((c, i) => (
          <g key={c.q} transform={`translate(0 ${i * 62 + (3 - Math.min(3, ch.length)) * 31})`}>
            <rect x="0" y="6" width="288" height="52" rx="16" fill={INK} />
            <rect x="0" y="0" width="288" height="52" rx="16" fill={colours[c.q]} stroke={INK} stroke-width="5" />
            <text x="14" y="27" dy=".36em" font-size="40" fill={INK} style={{ letterSpacing: '-.03em' }}>{c.d}</text>
            <g transform="translate(88 26) scale(.78)"><g class="gotcha-glove"><Glove /></g></g>
            <text class="f" x="148" y="27" dy=".36em" font-size="25" fill={INK}>{short(g.names[c.q], 8)}</text>
          </g>
        ))}
      </g>
      <rect x="4" y={y0 - 12} width="602" height={lane * g.n + 24} rx="20" fill={INK} opacity=".16" />
      <path d={`M${X1} ${y0 - 12}v${lane * g.n + 24}`} stroke={INK} stroke-width="6" stroke-dasharray="8 6" />
      <text class="f" x="600" y={y0 - 20} text-anchor="end" font-size="26" fill={INK}>{T}</text>
      <text class="f" x={X0 - 22} y={y0 - 20} font-size="26" fill={INK}>0</text>
      {g.names.map((_, q) => {
        const y = y0 + lane * q + lane / 2, on = q === me, c = ch.find(k => k.q === q);
        return (
          <g key={q}>
            <path d={`M${X0} ${y}H${X1}`} stroke={INK} stroke-width="4" opacity=".4" stroke-linecap="round" />
            <g clip-path="url(#gotcha-clip)"><path class="gotcha-peg" d={`M${X0 - X1 + X0} ${y}H${X0}`} stroke={colours[q]} stroke-width={Math.max(6, r * .7)} stroke-linecap="round" style={{ transform: `translateX(${x(s.pts[q]) - X0}px)` }} /></g>
            <g class="gotcha-peg" style={{ transform: `translate(${x(s.pts[q])}px, ${y}px)` }}>
              <g key={'h' + s.hit[q]} class={s.hit[q] ? 'gotcha-bonk' : undefined}>
                {c && <circle class="gotcha-mark" r={r + 8} fill="none" stroke={INK} stroke-width="5" stroke-dasharray="7 6" />}
                <circle r={on ? r + 2 : r} fill={colours[q]} stroke={INK} stroke-width="5" />
                {on && <circle r={r * .36} fill={INK} />}
              </g>
              <text x={x(s.pts[q]) > 470 ? -r - 12 : r + 12} y="0" dy=".36em" text-anchor={x(s.pts[q]) > 470 ? 'end' : 'start'} font-size={Math.min(26, lane * .62)} fill={INK}>{s.pts[q]}</text>
            </g>
          </g>
        );
      })}
      <clipPath id="gotcha-clip"><rect x={X0 - 8} y="0" width={X1 - X0 + 16} height="507" /></clipPath>
    </svg>
  );
}
const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M10 108V76h34v32z" fill="#ffc23d" /><path d="M10 76l10-10h34l-10 10M54 66v32l-10 10" fill="#ffc23d" />
    <path d="M30 70 40 62 26 56 42 48 30 42" fill="none" stroke-width="6" />
    <g transform="translate(32 40) rotate(-28) scale(1.15)"><Glove sw={3.800} /></g>
    <path d="M98 34l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1z" fill="#fff4dc" transform="translate(4 -22)" />
    <path d="M92 60l10 6M88 70l8 10M104 52l10-2" />
  </g>
);
export default { def: gotcha, Stage, Art, order: 21 } satisfies GameModule<Gotcha>;
