import type { GameModule, StageProps } from '../../engine/types';
import { CAP, football, type Football } from './logic';
import './football.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const short = (n: string, k: number) => n.length > k ? n.slice(0, k - 1) + '…' : n;

/** A football drawn round the origin with radius r. */
function Ball({ r = 18, sw = 4 }: { r?: number; sw?: number }) {
  const k = r / 18;
  return (
    <g stroke={INK} stroke-width={sw} stroke-linejoin="round">
      <circle r={r} fill={CREAM} />
      <path d="M0-7 6.700-2.200 4.100 5.700H-4.100L-6.700-2.200z" fill={INK} transform={`scale(${k})`} stroke="none" />
      <path d="M0-7V-17M6.700-2.200 16-6M4.100 5.700 10 14M-4.100 5.700-10 14M-6.700-2.200-16-6" transform={`scale(${k})`} stroke-width={sw * .7 / k} fill="none" />
    </g>
  );
}

/** Scoreboard on top; a pitch below. Player one shoots at the right-hand goal, player two at the left. */
function Stage({ s, g, colours }: StageProps<Football>) {
  const need = Number(g.opts.goals) || 10, cy = 418, has = s.poss;
  // where each team stands: keeper, defender, striker. Team 1 is team 0 mirrored.
  const shape = (t: number) => {
    const push = has === t ? 1 : has < 0 ? 0 : -1;
    const pts: [number, number][] = [[52, cy], [150 + push * 70 + (push > 0 ? 40 : 0), cy - 112], [236 + push * 90 + (push > 0 ? 96 : 0), cy + 74], [130 + push * 50, cy + 150], [214 + push * 80, cy - 20]];
    return pts.map(([x, y]) => [t ? 610 - x : x, t ? 2 * cy - y : y] as [number, number]);
  };
  const teams = [shape(0), shape(1)];
  const bx = has < 0 ? 305 : teams[has][2][0] + (has ? -34 : 34), by = has < 0 ? cy : teams[has][2][1] + 6;
  const goalX = s.scorer === 0 ? 590 : 20;
  return (
    <svg class="svgstage" viewBox="0 0 610 650">
      <rect x="4" y="12" width="602" height="168" rx="26" fill={INK} />
      <rect x="4" y="4" width="602" height="168" rx="26" fill={INK} stroke={INK} stroke-width="6" />
      {[0, 1].map(p => {
        const on = p === g.p && !g.over, x = p ? 372 : 12;
        return (
          <g key={p}>
            <rect x={x} y="12" width="226" height="152" rx="18" fill={colours[p]} stroke={on ? CREAM : INK} stroke-width="6" />
            <text class="f" x={x + 113} y="46" dy=".36em" text-anchor="middle" font-size="30" fill={INK}>{short(g.names[p], 10)}</text>
            <text key={s.goals[p]} class="football-num" x={x + 113} y="112" dy=".36em" text-anchor="middle" font-size="112" fill={INK} style={{ letterSpacing: '-.03em' }}>{s.goals[p]}</text>
            {has === p && <g transform={`translate(${x + (p ? 34 : 192)} 126)`}><Ball r={17} /></g>}
          </g>
        );
      })}
      <text class="f" x="305" y="62" text-anchor="middle" font-size="24" fill="#ffc23d">First to</text>
      <text x="305" y="112" text-anchor="middle" font-size="50" fill={CREAM}>{need}</text>
      <text x="305" y="148" text-anchor="middle" font-size="19" fill={CREAM}>Round {Math.min(CAP, g.round)} of {CAP}</text>

      <rect x="4" y="198" width="602" height="448" rx="22" fill={INK} />
      <rect x="4" y="190" width="602" height="448" rx="22" fill="#b5dd4c" stroke={INK} stroke-width="6" />
      {[0, 1, 2, 3, 4, 5].map(i => i % 2 ? null : <rect key={i} x={24 + i * 93.700} y="196" width="93.700" height="436" fill={INK} opacity=".07" />)}
      <g fill="none" stroke={CREAM} stroke-width="5">
        <rect x="24" y="210" width="562" height="416" rx="4" />
        <path d="M305 210V626" /><circle cx="305" cy={cy} r="62" />
        <rect x="24" y={cy - 112} width="96" height="224" /><rect x="490" y={cy - 112} width="96" height="224" />
      </g>
      {[0, 1].map(t => {
        const x = t ? 586 : 24, hit = s.scorer !== t && s.shots > 0;
        return (
          <g key={t} transform={`translate(${x} ${cy})`}>
            <g key={hit ? 'n' + s.shots : 'still'} class={hit ? 'football-net' : undefined}>
              <rect x={t ? 0 : -18} y="-52" width="18" height="104" fill={CREAM} stroke={INK} stroke-width="5" />
              <path d={`M${t ? 6 : -12} -52V52M${t ? 12 : -6} -52V52M${t ? 0 : -18} -26h18M${t ? 0 : -18} 0h18M${t ? 0 : -18} 26h18`} stroke={INK} stroke-width="2" opacity=".5" />
            </g>
          </g>
        );
      })}
      {teams.map((team, t) => team.map(([x, y], i) => (
        <g key={t + ':' + i} class="football-move" style={{ transform: `translate(${x}px, ${y}px)` }}>
          <ellipse cx="0" cy="22" rx="20" ry="7" fill={INK} opacity=".3" />
          <circle r="22" fill={colours[t]} stroke={INK} stroke-width="5" />
          <text dy=".36em" text-anchor="middle" font-size="22" fill={INK}>{[1, 5, 9, 3, 8][i]}</text>
        </g>
      )))}
      <g class="football-move" style={{ transform: `translate(${bx}px, ${by}px)` }}>
        <g key={'s' + s.shots} class={s.shots ? 'football-shot' : undefined} style={{ '--dx': `${goalX - bx}px`, '--dy': `${cy - by}px` }}>
          <g class={has < 0 ? 'football-spin' : undefined}><Ball r={17} /></g>
        </g>
      </g>
      {has < 0 && <text class="f" x="305" y={cy - 84} text-anchor="middle" font-size="30" fill={INK}>Bull to kick off</text>}
    </svg>
  );
}
const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M12 104V30h96v74" fill="none" stroke-width="7" />
    <path d="M28 34v66M44 34v66M60 34v66M76 34v66M92 34v66M14 50h92M14 68h92M14 86h92" stroke-width="2.500" opacity=".7" />
    <path d="M4 106h112" stroke-width="7" stroke="#b5dd4c" /><path d="M4 106h112" stroke-width="2" />
    <path d="M22 100q14-26 30-30" fill="none" stroke-dasharray="3 7" />
    <g transform="translate(66 62) rotate(18)"><g transform="translate(4 4)" opacity="1"><circle r="27" fill={INK} /></g><Ball r={27} sw={4.500} /></g>
  </g>
);
export default { def: football, Stage, Art, order: 18, ownRail: true } satisfies GameModule<Football>;
