import type { GameModule, StageProps } from '../../engine/types';
import { GRID, noughts, type Noughts } from './logic';
import './noughts.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const C = 152, X0 = 77, Y0 = 32, mid = (i: number): [number, number] => [X0 + (i % 3) * C + C / 2, Y0 + Math.floor(i / 3) * C + C / 2];
const Cross = ({ c }: { c: string }) => <><path d="M-42 -42 42 42M42 -42-42 42" stroke={INK} stroke-width="38" stroke-linecap="round" /><path d="M-42 -42 42 42M42 -42-42 42" stroke={c} stroke-width="22" stroke-linecap="round" /></>;
const Nought = ({ c }: { c: string }) => <><circle r="46" fill="none" stroke={INK} stroke-width="38" /><circle r="46" fill="none" stroke={c} stroke-width="22" /></>;

/** The grid, with each square's number waiting to be claimed. Crosses for the first player, noughts for the second. */
function Stage({ s, g, colours }: StageProps<Noughts>) {
  const dbl = g.opts.beds === 'doubles';
  const [a, b] = s.line.length ? [mid(s.line[0]), mid(s.line[2])] : [[0, 0], [0, 0]];
  return (
    <svg class="svgstage" viewBox="0 0 610 520">
      <rect x={X0 - 22} y={Y0 - 12} width={C * 3 + 44} height={C * 3 + 36} rx="40" fill={INK} />
      <rect x={X0 - 22} y={Y0 - 22} width={C * 3 + 44} height={C * 3 + 36} rx="40" fill={CREAM} stroke={INK} stroke-width="6" />
      <path d={`M${X0 + C} ${Y0 + 4}V${Y0 + C * 3 - 12}M${X0 + C * 2} ${Y0 + 4}V${Y0 + C * 3 - 12}M${X0 + 8} ${Y0 + C - 4}H${X0 + C * 3 - 8}M${X0 + 8} ${Y0 + C * 2 - 4}H${X0 + C * 3 - 8}`} stroke={INK} stroke-width="11" stroke-linecap="round" />
      {GRID.map((n, i) => {
        const [x, y] = mid(i), o = s.cells[i];
        return (
          <g key={i} transform={`translate(${x} ${y - 4})`}>
            {o < 0 ? (n === 25
              ? <g><circle r="50" fill="#35c9a5" stroke={INK} stroke-width="6" /><circle r="22" fill="#ff6f59" stroke={INK} stroke-width="6" /></g>
              : <g><text y={dbl ? 14 : 0} dy=".35em" text-anchor="middle" font-size={dbl ? 82 : 96} fill={INK} style={{ letterSpacing: '-.04em', fontStretch: '85%' }}>{n}</text>{dbl && <text class="f" y="-40" text-anchor="middle" font-size="23" fill={INK}>double</text>}</g>)
              : <g class={'nx-piece' + (s.last === i ? ' new' : '')} key={o + ':' + (s.last === i ? s.seq : 0)}>
                {o ? <Nought c={colours[1]} /> : <Cross c={colours[0]} />}
                <g transform="translate(52 54)"><rect x="-23" y="-17" width="46" height="34" rx="11" fill={CREAM} stroke={INK} stroke-width="4" /><text dy=".36em" text-anchor="middle" font-size={n === 25 ? 17 : 23} fill={INK}>{n === 25 ? 'Bull' : n}</text></g>
              </g>}
          </g>
        );
      })}
      {s.line.length > 0 && <g class="nx-line"><path d={`M${a[0]} ${a[1] - 4}L${b[0]} ${b[1] - 4}`} stroke={INK} stroke-width="30" stroke-linecap="round" /><path d={`M${a[0]} ${a[1] - 4}L${b[0]} ${b[1] - 4}`} stroke="#ffc23d" stroke-width="14" stroke-linecap="round" /></g>}
    </svg>
  );
}

const Art = () => (
  <g stroke={INK} stroke-linecap="round" stroke-linejoin="round">
    <path d="M44 12v96M76 12v96M12 44h96M12 76h96" stroke-width="7" />
    <path d="M17 17l18 18M35 17 17 35M49 49l22 22M71 49 49 71M85 85l18 18M103 85 85 103" stroke-width="11" /><path d="M17 17l18 18M35 17 17 35M49 49l22 22M71 49 49 71M85 85l18 18M103 85 85 103" stroke="#ffc23d" stroke-width="5" />
    <circle cx="94" cy="26" r="10" fill="none" stroke-width="11" /><circle cx="94" cy="26" r="10" fill="none" stroke="#62b6ff" stroke-width="5" />
    <circle cx="26" cy="60" r="10" fill="none" stroke-width="11" /><circle cx="26" cy="60" r="10" fill="none" stroke="#62b6ff" stroke-width="5" />
  </g>
);
export default { def: noughts, Stage, Art, order: 12 } satisfies GameModule<Noughts>;
