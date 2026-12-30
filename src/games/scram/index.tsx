import type { GameModule, StageProps } from '../../engine/types';
import { CAP, openCount, scram, type Scram } from './logic';
import './scram.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const short = (n: string, k: number) => n.length > k ? n.slice(0, k - 1) + '…' : n;

/** Two score cards over a wall of twenty doors. Shut doors drop a shutter with a padlock. */
function Stage({ s, g, colours }: StageProps<Scram>) {
  const W = 118, H = 100, open = openCount(s);
  return (
    <svg class="svgstage" viewBox="0 0 610 650">
      {[0, 1].map(p => {
        const on = p === g.p && !g.over, x = p * 310;
        return (
          <g key={p} class="scram-card" style={{ transform: on ? 'translateY(0)' : 'translateY(6px) scale(.95)' }}>
            <rect x={x + 4} y="12" width="292" height="150" rx="24" fill={INK} />
            <rect x={x + 4} y="4" width="292" height="150" rx="24" fill={colours[p]} stroke={INK} stroke-width="6" />
            {on && <rect x={x + 13} y="13" width="274" height="132" rx="16" fill="none" stroke={CREAM} stroke-width="6" />}
            <text class="f" x={x + 24} y="52" font-size="30" fill={INK}>{short(g.names[p], 8)}</text>
            <g transform={`translate(${x + 174} 22)`}>
              <rect width="108" height="38" rx="19" fill={s.stopper === p ? INK : CREAM} stroke={INK} stroke-width="4" />
              <text x="54" y="19" dy=".36em" text-anchor="middle" font-size="21" fill={s.stopper === p ? CREAM : INK}>{s.stopper === p ? 'Stopper' : 'Scorer'}</text>
            </g>
            <text key={s.pts[p]} class="scram-pts" x={x + 24} y="138" font-size="92" fill={INK} style={{ letterSpacing: '-.03em' }}>{s.pts[p]}</text>
          </g>
        );
      })}
      <g transform="translate(0 174)">
        <rect x="4" y="2" width="602" height="46" rx="23" fill={INK} />
        <text class="f" x="26" y="25" dy=".36em" font-size="26" fill="#ffc23d">{s.half === 1 ? 'First half' : 'Second half'}</text>
        <text x="305" y="25" dy=".36em" text-anchor="middle" font-size="24" fill={CREAM}>{open} still open</text>
        <text x="584" y="25" dy=".36em" text-anchor="end" font-size="22" fill={CREAM}>{CAP - s.turns} turns left</text>
      </g>
      {Array.from({ length: 20 }, (_, i) => {
        const n = 20 - i, x = 4 + (i % 5) * 121.5, y = 236 + Math.floor(i / 5) * 104, shut = s.closed[n];
        return (
          <g key={n} transform={`translate(${x} ${y})`}>
            <rect x="0" y="6" width={W} height={H - 8} rx="14" fill={INK} />
            <rect x="0" y="0" width={W} height={H - 8} rx="14" fill={CREAM} stroke={INK} stroke-width="5" />
            <text x={W / 2} y={(H - 8) / 2} dy=".36em" text-anchor="middle" font-size="62" fill={INK} style={{ letterSpacing: '-.03em' }}>{n}</text>
            {shut && (
              <g key={s.last === n ? 'slam' + s.slams : 'shut'} class={'scram-door' + (s.last === n ? ' scram-slam' : '')}>
                <rect x="0" y="0" width={W} height={H - 8} rx="14" fill="#ff6f59" stroke={INK} stroke-width="5" />
                {[20, 38, 56, 74].map(yy => <path key={yy} d={`M6 ${yy}H${W - 6}`} stroke={INK} stroke-width="4" opacity=".45" />)}
                <text x="14" y="24" dy=".36em" font-size="24" fill={INK}>{n}</text>
                <g transform={`translate(${W / 2} 52)`} stroke={INK} stroke-width="5" stroke-linejoin="round">
                  <path d="M-11 -4v-10a11 11 0 0 1 22 0v10" fill="none" stroke-width="6" />
                  <rect x="-19" y="-6" width="38" height="30" rx="7" fill="#ffc23d" />
                  <path d="M0 5v8" stroke-linecap="round" />
                </g>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <rect x="22" y="14" width="76" height="98" rx="8" fill={INK} />
    <rect x="18" y="10" width="76" height="98" rx="8" fill="#fff4dc" />
    <rect x="26" y="18" width="60" height="82" rx="4" fill="#62b6ff" />
    {[32, 46, 60, 74, 88].map(y => <path key={y} d={`M26 ${y}H86`} />)}
    <path d="M70 62V50a16 16 0 0 1 32 0v12" fill="none" stroke-width="7" />
    <rect x="58" y="60" width="56" height="44" rx="9" fill="#ffc23d" stroke-width="5" />
    <circle cx="86" cy="77" r="5" fill={INK} /><path d="M86 78v12" stroke-width="5" />
    <path d="M8 30 2 26M8 44H1M8 58 2 62" />
  </g>
);
export default { def: scram, Stage, Art, order: 15, ownRail: true } satisfies GameModule<Scram>;
