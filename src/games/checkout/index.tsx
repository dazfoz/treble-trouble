import type { GameModule, StageProps } from '../../engine/types';
import { label } from '../../engine/hits';
import { RUNGS, checkout, plan, rung, type Checkout } from './logic';
import './checkout.css';

const INK = '#2b1038', CREAM = '#fff4dc';

/** A ladder of ten finishes on the left; what is left, and a way to take it out, on the right. */
function Stage({ s, g, colours }: StageProps<Checkout>) {
  const p = g.p, r = rung(g), res = s.res[p][r - 1], over = res !== undefined, pl = plan(s, g);
  const ry = (i: number) => 472 - i * 47.500;
  const step = Math.min(23, 52 / Math.max(1, g.n - 1)), dots = Math.min(9, step / 2 - 1.5);
  return (
    <svg class="svgstage" viewBox="0 0 610 507">
      <path d="M36 500V8M186 500V8" stroke={INK} stroke-width="16" stroke-linecap="round" />
      <path d="M36 500V8M186 500V8" stroke="#ff9e45" stroke-width="6" stroke-linecap="round" />
      {s.ladder.map((n, i) => {
        const y = ry(i), on = i === r - 1, past = i < r - 1;
        return (
          <g key={i} transform={`translate(0 ${y})`}>
            <rect x={on ? 14 : 22} y={on ? -19 : -15} width={on ? 194 : 178} height={on ? 44 : 36} rx="10" fill={INK} />
            <rect x={on ? 14 : 22} y={on ? -23 : -18} width={on ? 194 : 178} height={on ? 44 : 36} rx="10" fill={on ? '#ffc23d' : past ? INK : CREAM} stroke={INK} stroke-width="5" />
            <text x="111" y={on ? -1 : 0} dy=".36em" text-anchor="middle" font-size={on ? 36 : 26} fill={past ? CREAM : INK} opacity={past ? .75 : 1}>{n}</text>
            {g.names.map((_, q) => {
              const v = s.res[q][i];
              return v === undefined ? null : <circle key={q} cx={228 + q * step} cy="0" r={dots} fill={v ? colours[q] : 'none'} stroke={INK} stroke-width={v ? 4 : 3} opacity={v ? 1 : .6} />;
            })}
          </g>
        );
      })}
      <text class="f" x="304" y="46" font-size="36" fill={INK}>Rung {r} of {RUNGS}</text>
      <text x="304" y="82" font-size="21" fill={INK}>Worth {r * 10} + 5 a spare dart</text>
      <g transform="translate(296 100)">
        <rect x="0" y="8" width="310" height="210" rx="28" fill={INK} />
        <rect x="0" y="0" width="310" height="210" rx="28" fill={over ? (res ? '#35c9a5' : '#ff6f59') : CREAM} stroke={INK} stroke-width="6" />
        {over
          ? <><text class="f" x="155" y="82" text-anchor="middle" font-size="50" fill={INK}>{res ? 'Game shot!' : 'Not this time'}</text>
            <text x="155" y="168" text-anchor="middle" font-size={res ? 88 : 40} fill={INK} style={{ letterSpacing: '-.03em' }}>{res ? `+${res}` : `${s.left} left`}</text></>
          : <><text key={s.left} class="checkout-left" x="22" y="150" font-size="170" fill={INK} style={{ letterSpacing: '-.045em' }}>{s.left}</text>
            <text x="288" y="186" text-anchor="end" font-size="22" fill={INK}>left</text></>}
      </g>
      {!over && (
        <g transform="translate(296 336)">
          <text class="f" x="2" y="8" font-size="26" fill={INK}>{pl.finish ? 'Take it out' : 'Set it up'}</text>
          {pl.darts.map((h, i) => {
            const w = pl.darts.length > 2 ? 98 : 124;
            return (
              <g key={i} transform={`translate(${i * (w + 8)} 24)`}><g key={label(h)} class="checkout-chip" style={{ animationDelay: `${i * 70}ms` }}>
                <rect x="0" y="6" width={w} height="74" rx="18" fill={INK} />
                <rect x="0" y="0" width={w} height="74" rx="18" fill={i ? INK : '#ffc23d'} stroke={INK} stroke-width="5" />
                <text x={w / 2} y="38" dy=".36em" text-anchor="middle" font-size={label(h).length > 3 ? 36 : 44} fill={i ? '#ffc23d' : INK}>{label(h)}</text>
              </g></g>
            );
          })}
          <text x="2" y="150" font-size="22" fill={INK}>{g.dartsPerTurn - g.darts.length} {g.dartsPerTurn - g.darts.length === 1 ? 'dart' : 'darts'} left{Number(g.opts.darts) === 6 ? `, visit ${g.darts.length < 3 ? 1 : 2} of 2` : ''}</text>
        </g>
      )}
    </svg>
  );
}
const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <g transform="translate(-8 4) rotate(12 60 60)">
      <path d="M40 114V14M80 114V14" stroke-width="11" /><path d="M40 114V14M80 114V14" stroke="#ff9e45" stroke-width="4" />
      {[98, 76, 54, 32].map((y, i) => <rect key={y} x="34" y={y - 7} width="52" height="14" rx="4" fill={i === 3 ? '#ffc23d' : '#fff4dc'} />)}
    </g>
    <path d="M96 10l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#ffc23d" />
  </g>
);
export default { def: checkout, Stage, Art, order: 2 } satisfies GameModule<Checkout>;
