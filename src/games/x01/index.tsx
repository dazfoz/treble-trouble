import type { GameModule, StageProps } from '../../engine/types';
import { label } from '../../engine/hits';
import { plan, x301, x501, xAny, type X01 } from './logic';
import './x01.css';

function Stage({ s, g, colours }: StageProps<X01>) {
  const r = plan(s, g), me = g.p, avg = (p: number) => s.thrown[p] ? (s.scored[p] / s.thrown[p] * 3).toFixed(1) : '–';
  const legs = Number(g.opts.legs) > 1 || Number(g.opts.sets) > 1;
  const tag = (p: number) => legs ? `${Number(g.opts.sets) > 1 ? `Sets ${s.sets[p]}, ` : ''}legs ${s.legs[p]}` : '';
  return (
    <div class={'x01 n' + g.n}>
      <div class="xme">
        <div class="xname"><b>{g.names[me]}</b><span>{tag(me)}</span></div>
        <div class="xbig" key={s.left[me]} style={{ '--len': String(s.left[me]).length }}>{s.left[me]}</div>
        <div class="xroute">{r ? r.map((h, i) => <b key={i}>{label(h)}</b>) : <span>Average {avg(me)}{s.last[me] >= 0 ? `, last turn ${s.last[me]}` : ''}</span>}</div>
      </div>
      {g.n > 1 && <ul class="xrest">{g.names.map((n, p) => p === me ? null : (
        <li key={p} style={{ background: colours[p] }}><span>{n}</span><b>{s.left[p]}</b><small>{legs ? tag(p) : `Average ${avg(p)}`}</small></li>))}</ul>}
    </div>
  );
}
const Num = ({ t, a, b }: { t: string; a: string; b: string }) => (
  <g transform="rotate(-8 60 60)" font-family="Shrikhand" text-anchor="middle" stroke="#2b1038" stroke-linejoin="round">
    <text x="64" y="81" font-size={t.length > 3 ? 46 : 54} fill="#2b1038" stroke-width="9">{t}</text>
    <text x="60" y="77" font-size={t.length > 3 ? 46 : 54} fill={a} stroke-width="7" paint-order="stroke">{t}</text>
    <path d="M14 95 106 95" stroke={b} stroke-width="7" stroke-linecap="round" />
  </g>
);
const mods: GameModule<X01>[] = [
  { def: x501, Stage, order: 1, ownRail: true, Art: () => <Num t="501" a="#fff4dc" b="#ffc23d" /> },
  { def: x301, Stage, order: 2, ownRail: true, Art: () => <Num t="301" a="#ff6f59" b="#fff4dc" /> },
  { def: xAny, Stage, order: 7, ownRail: true, Art: () => <Num t="701" a="#b5dd4c" b="#ff8fc0" /> },
];
export default mods;
