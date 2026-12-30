import type { GameModule, StageProps } from '../../engine/types';
import { LADDERS, LAST, SNAKES, STEP, snakes, type Snakes } from './logic';
import './snakes.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const CW = 58, CH = 76, X0 = 20, Y0 = 104;
/** Centre of a square. The board snakes up from bottom left, 10 to a row. */
function at(sq: number): [number, number] {
  const k = Math.max(1, Math.min(LAST, sq)) - 1, row = Math.floor(k / 10), i = k % 10, col = row % 2 ? 9 - i : i;
  return [X0 + col * CW + CW / 2, Y0 + (4 - row) * CH + CH / 2];
}
const HUES = ['#b794ff', '#ff8fc0', '#35c9a5', '#ff6f59', '#62b6ff'];

function Snake({ head, tail, c }: { head: number; tail: number; c: string }) {
  const [hx, hy] = at(head), [tx, ty] = at(tail), dx = tx - hx, dy = ty - hy, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  const waves = Math.max(2, Math.round(len / 70)), pts: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, w = Math.sin(t * Math.PI * waves) * 13 * Math.min(1, t * 5);
    pts.push(`${(hx + dx * t + nx * w).toFixed(1)} ${(hy + dy * t + ny * w).toFixed(1)}`);
  }
  const d = 'M' + pts.join('L'), a = Math.atan2(-dy, -dx) * 180 / Math.PI;
  return (
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d={d} stroke={INK} stroke-width="21" /><path d={d} stroke={c} stroke-width="12" />
      <path d={d} stroke={CREAM} stroke-width="12" stroke-dasharray="3 15" stroke-linecap="butt" />
      <g transform={`translate(${hx} ${hy}) rotate(${a})`}>
        <path class="snk-tongue" d="M14 0h13l5-4M27 0l5 4" stroke="#ff3f4f" stroke-width="3.5" />
        <ellipse rx="17" ry="14" fill={c} stroke={INK} stroke-width="4.500" />
        <circle cx="5" cy="-7" r="5" fill={CREAM} stroke={INK} stroke-width="2.500" /><circle cx="5" cy="7" r="5" fill={CREAM} stroke={INK} stroke-width="2.500" />
        <circle cx="6.500" cy="-7" r="1.800" fill={INK} stroke="none" /><circle cx="6.500" cy="7" r="1.800" fill={INK} stroke="none" />
      </g>
    </g>
  );
}
function Ladder({ foot, top }: { foot: number; top: number }) {
  const [ax, ay] = at(foot), [bx, by] = at(top), dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy * 11, ny = ux * 11;
  const x1 = ax - ux * 14, y1 = ay - uy * 14, x2 = bx + ux * 14, y2 = by + uy * 14, n = Math.round(len / 22);
  const rails = `M${x1 + nx} ${y1 + ny}L${x2 + nx} ${y2 + ny}M${x1 - nx} ${y1 - ny}L${x2 - nx} ${y2 - ny}`;
  const rungs = Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; return `M${x + nx} ${y + ny}L${x - nx} ${y - ny}`; }).join('');
  return (
    <g fill="none" stroke-linecap="round">
      <path d={rungs + rails} stroke={INK} stroke-width="11" /><path d={rungs} stroke="#ff9e45" stroke-width="4" /><path d={rails} stroke="#ffc23d" stroke-width="4.500" />
    </g>
  );
}

function Stage({ s, g, colours }: StageProps<Snakes>) {
  const me = g.p, here = new Map<number, number>();
  return (
    <svg class="svgstage" viewBox="0 0 620 524">
      <g key={me + ':' + s.lit} class="snk-lit">
        <path d="M70 4 83 21 103 12 104 34 126 37 114 55 130 70 109 78 111 100 90 94 78 113 64 96 43 103 44 81 22 75 36 58 23 41 45 37 47 15 66 22z" fill="#ffc23d" stroke={INK} stroke-width="5" stroke-linejoin="round" />
        <text x="76" y="59" dy=".36em" text-anchor="middle" font-size="58" fill={INK}>{s.lit}</text>
      </g>
      <text class="f" x="142" y="44" font-size="34" fill={INK}>{g.over ? 'Game over' : s.home.length ? 'Last chance!' : `${g.names[me]}’s number`}</text>
      <g font-size="19" fill={INK}>
        <text x="142" y="74">Single {STEP}, double {STEP * 2}, treble {STEP * 3} squares</text>
        <text x="142" y="97">Any other number 1, bull 5, bullseye 10</text>
      </g>
      <rect x={X0 - 5} y={Y0 - 5} width={CW * 10 + 10} height={CH * 5 + 10} rx="14" fill={INK} />
      {Array.from({ length: LAST }, (_, k) => {
        const sq = k + 1, [x, y] = at(sq), home = sq === LAST, up = LADDERS[sq], down = SNAKES[sq];
        return (
          <g key={sq}>
            <rect x={x - CW / 2 + 2} y={y - CH / 2 + 2} width={CW - 4} height={CH - 4} rx="7" fill={home ? '#ffc23d' : up ? '#c9ec7a' : down ? '#ffb5a8' : (Math.floor(k / 10) + k) % 2 ? CREAM : '#ffe3b3'} />
            <text x={x - CW / 2 + 8} y={y - CH / 2 + 21} font-size="15" fill={INK} opacity={home ? 0 : .7}>{sq}</text>
          </g>
        );
      })}
      <text class="f" x={at(LAST)[0]} y={at(LAST)[1] - 20} dy=".36em" text-anchor="middle" font-size="19" fill={INK}>Home</text>
      {Object.entries(LADDERS).map(([a, b]) => <Ladder key={a} foot={+a} top={b} />)}
      {Object.entries(SNAKES).map(([a, b], i) => <Snake key={a} head={+a} tail={b} c={HUES[i]} />)}
      <text class="f" x={X0} y="514" font-size="20" fill={INK}>Start</text>
      {g.names.map((_, p) => p).sort((a, b) => +(a === me) - +(b === me)).map(p => {
        const sq = s.at[p], t = s.trail[p], k = here.get(sq) ?? 0, crowd = s.at.filter(a => a === sq).length;
        here.set(sq, k + 1);
        const pos = (q: number, spread: boolean): [number, number] => {
          if (q <= 0) return [X0 + 78 + p * 34, 507];
          const [x, y] = at(q);
          return spread && crowd > 1 ? [x - 14 + (k % 2) * 28, y + 6 + (Math.floor(k / 2) - (crowd > 2 ? .5 : 0)) * 24] : [x, y + 8];
        };
        const a = pos(t.ev ? t.from : sq, false), b = pos(t.ev ? t.via : sq, false), c = pos(sq, true), on = p === me && !g.over;
        return (
          <g key={p + ':' + t.ev} class="snk-c" style={{ '--x0': a[0] + 'px', '--y0': a[1] + 'px', '--x1': b[0] + 'px', '--y1': b[1] + 'px', '--x2': c[0] + 'px', '--y2': c[1] + 'px', transform: `translate(${c[0]}px, ${c[1]}px)` }}>
            <g class={on ? 'snk-me' : ''}>
              <ellipse cy="6" rx={on ? 19 : 16} ry={on ? 17 : 14} fill={INK} />
              <circle r={on ? 17 : 14} fill={colours[p]} stroke={INK} stroke-width="5" />
              {on && <circle r="6" fill={CREAM} stroke={INK} stroke-width="3.500" />}
            </g>
          </g>
        );
      })}
    </svg>
  );
}
const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M22 108 46 14M50 108 74 14" stroke-width="7" /><path d="M26 92h28M30 74h29M35 56h28M39 38h29M44 22h28" stroke-width="6" />
    <path d="M22 108 46 14M50 108 74 14" stroke="#ffc23d" stroke-width="2.500" />
    <path d="M96 22C70 34 112 52 86 66S92 96 70 104" fill="none" stroke-width="19" /><path d="M96 22C70 34 112 52 86 66S92 96 70 104" fill="none" stroke="#b794ff" stroke-width="11" />
    <path d="M96 22C70 34 112 52 86 66S92 96 70 104" fill="none" stroke="#fff4dc" stroke-width="11" stroke-dasharray="3 13" stroke-linecap="butt" />
    <path d="M104 8l6-6M104 8l8 1" stroke="#ff3f4f" stroke-width="3" /><ellipse cx="97" cy="19" rx="14" ry="12" fill="#b794ff" transform="rotate(-35 97 19)" />
    <circle cx="94" cy="13" r="4" fill="#fff4dc" stroke-width="2.500" /><circle cx="103" cy="20" r="4" fill="#fff4dc" stroke-width="2.500" />
  </g>
);
export default { def: snakes, Stage, Art, order: 1 } satisfies GameModule<Snakes>;
