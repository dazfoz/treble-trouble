import { useRef, useState } from 'preact/hooks';
import type { BoardPaint, Hit } from '../engine/types';
import { ORDER, label, segKey } from '../engine/hits';
import { centreOf, DRAWN, hitAt } from '../engine/geometry';

const INK = '#2b1038', SISAL = '#ffedc9', DARK = '#4b2a5c', RED = '#f2503b', GREEN = '#12a383';

function wedge(i: number, r0: number, r1: number) {
  const a = (i * 18 - 9) * Math.PI / 180, b = (i * 18 + 9) * Math.PI / 180;
  const p = (r: number, t: number) => `${(Math.sin(t) * r).toFixed(2)} ${(-Math.cos(t) * r).toFixed(2)}`;
  return `M${p(r0, a)}L${p(r1, a)}A${r1} ${r1} 0 0 1 ${p(r1, b)}L${p(r0, b)}A${r0} ${r0} 0 0 0 ${p(r0, a)}Z`;
}
interface Bed { keys: string[]; d: string; base: string }
const { ib, ob, t0, t1, d0, d1 } = DRAWN;
const BEDS: Bed[] = ORDER.flatMap((n, i) => {
  const dark = i % 2 === 0, single = dark ? DARK : SISAL, ring = dark ? RED : GREEN;
  return [
    { keys: ['S' + n, '' + n], d: wedge(i, ob, t0) + wedge(i, t1, d0), base: single },
    { keys: ['T' + n, '' + n], d: wedge(i, t0, t1), base: ring },
    { keys: ['D' + n, '' + n], d: wedge(i, d0, d1), base: ring },
  ];
});
const has = (keys: string[], set?: Set<string>) => !!set && keys.some(k => set.has(k));

interface Props {
  paint?: BoardPaint; colours?: string[]; darts?: readonly Hit[]; dartColour?: string;
  onHit?: (h: Hit) => void; disabled?: boolean;
}
export function Board({ paint, colours = [], darts = [], dartColour = '#ffc23d', onHit, disabled }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const pointer = useRef<number | null>(null);
  const [aim, setAim] = useState<Hit | null>(null);
  const lit = paint?.lit?.length ? new Set(paint.lit) : undefined;
  const look = (keys: string[]) => {
    for (const k of keys) {
      if (paint?.tint?.[k]) return paint.tint[k];
      if (paint?.own?.[k] !== undefined) return colours[paint.own[k]];
    }
    return null;
  };
  const at = (e: PointerEvent): Hit => {
    const r = ref.current!.getBoundingClientRect(), k = 420 / Math.min(r.width, r.height);
    return hitAt(Math.round((e.clientX - r.left - r.width / 2) * k), Math.round((e.clientY - r.top - r.height / 2) * k), DRAWN);
  };
  const down = (e: PointerEvent) => {
    if (disabled || !onHit || pointer.current !== null || !e.isPrimary || e.button !== 0) return;
    e.preventDefault(); pointer.current = e.pointerId;
    ref.current?.setPointerCapture?.(e.pointerId); setAim(at(e));
  };
  const up = (e: PointerEvent) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    const h = at(e); setAim(null);
    if (!disabled) onHit?.(h);
  };
  const cancel = (e: PointerEvent) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null; setAim(null);
  };
  const aimKey = aim && segKey(aim);
  const bed = (keys: string[], base: string) => ({
    fill: look(keys) ?? base,
    class: 'bed' + (lit ? has(keys, lit) ? look(keys) ? ' lit own' : ' lit' : look(keys) || paint?.hint ? '' : ' dim' : '') + (aimKey === keys[0] ? ' aimed' : ''),
  });
  return (
    <svg ref={ref} class={'board' + (disabled ? ' off' : '')} viewBox="-210 -210 420 420" role="img" aria-label="Dartboard. Tap where the dart landed."
      onPointerDown={down} onPointerMove={e => pointer.current === e.pointerId && setAim(at(e))} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={cancel}>
      <circle r="207" fill={INK} />
      <circle r="203" fill="none" stroke="#fff4dc" stroke-opacity=".16" stroke-width="1.5" />
      {BEDS.map(b => <path key={b.keys[0]} d={b.d} {...bed(b.keys, b.base)} />)}
      <circle r={ob} {...bed(['OB', '25'], GREEN)} />
      <circle r={ib} {...bed(['IB', '25'], RED)} />
      {ORDER.map((n, i) => {
        const a = i * 18 * Math.PI / 180, on = lit && ['' + n, 'S' + n, 'D' + n, 'T' + n].some(k => lit.has(k));
        return <text key={n} x={Math.sin(a) * 189} y={-Math.cos(a) * 189} class={'num' + (lit ? on ? ' on' : paint?.hint ? '' : ' faint' : '')} dy=".36em">{n}</text>;
      })}
      {darts.map((h, i) => {
        const [x, y] = h.x !== undefined ? [h.x, h.y!] : centreOf(h, DRAWN);
        return (
          <g key={i} transform={`translate(${x} ${y})`} style={{ pointerEvents: 'none' }}>
            <g class="dart">
              <path d="M0 0 13 -13" stroke={INK} stroke-width="7" stroke-linecap="round" /><path d="M0 0 13 -13" stroke="#e9e3f1" stroke-width="3" stroke-linecap="round" />
              <path d="M11 -11 13 -27 23 -33 24 -24 33 -23 27 -13Z" fill={dartColour} stroke={INK} stroke-width="3" stroke-linejoin="round" />
            </g>
          </g>
        );
      })}
      {aim && (() => {
        const x = aim.x!, y = aim.y!, up = y > -80 ? -78 : 78, bx = Math.max(-150, Math.min(150, x));
        return (
          <g style={{ pointerEvents: 'none' }}>
            <circle cx={x} cy={y} r="9" fill="none" stroke="#fff" stroke-width="3" /><circle cx={x} cy={y} r="11" fill="none" stroke={INK} stroke-width="2" />
            <rect x={bx - 54} y={y + up - 30} width="108" height="60" rx="16" fill="#ffc23d" stroke={INK} stroke-width="5" />
            <text x={bx} y={y + up} dy=".35em" class="loupe">{label(aim)}</text>
          </g>
        );
      })()}
    </svg>
  );
}

/** One tap per dart: single, double and treble for every number. */
export function Keys({ paint, onHit, disabled }: { paint?: BoardPaint; onHit: (h: Hit) => void; disabled?: boolean }) {
  const lit = paint?.lit?.length ? new Set(paint.lit) : undefined;
  const cls = (n: number, m: number) => {
    if (!lit) return '';
    const k = n === 25 ? ['', 'OB', 'IB'][m] : 'SDT'[m - 1] + n;
    return lit.has(k) || lit.has('' + n) ? ' lit' : paint?.hint ? '' : ' dim';
  };
  const row = (n: number) => (
    <div class="krow" key={n}>
      {[1, 2, 3].map(m => (
        <button key={m} disabled={disabled} class={'key k' + m + cls(n, m)} onClick={() => onHit({ n, m: m as 1 | 2 | 3 })}
          aria-label={['', '', 'Double ', 'Treble '][m] + n}>{['', '', 'D', 'T'][m]}{n}</button>
      ))}
    </div>
  );
  return (
    <div class="keys">
      <div class="kcol">{[20, 19, 18, 17, 16, 15, 14, 13, 12, 11].map(row)}</div>
      <div class="kcol">{[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map(row)}</div>
      <div class="kfoot">
        <button disabled={disabled} class="key miss" onClick={() => onHit({ n: 0, m: 0 })}>Miss</button>
        <button disabled={disabled} class={'key k2' + cls(25, 1)} onClick={() => onHit({ n: 25, m: 1 })}>25</button>
        <button disabled={disabled} class={'key k3' + cls(25, 2)} onClick={() => onHit({ n: 25, m: 2 })}>Bull</button>
      </div>
    </div>
  );
}

/** Whole-turn totals, X01 only. */
export function TotalPad({ onTotal, check, disabled }: { onTotal: (v: number) => void; check: (v: number) => string | null; disabled?: boolean }) {
  const [v, setV] = useState('');
  const err = v ? check(+v) : null;
  const send = (x: number) => { onTotal(x); setV(''); };
  return (
    <div class="total">
      <output class={'tv' + (err ? ' bad' : '')}>{v || '–'}</output>
      <p class="terr" role="status">{err ?? 'Type the score for all three darts'}</p>
      <div class="hot">{[26, 41, 45, 60, 81, 85, 100, 140, 180].map(x => <button key={x} class="key k2" disabled={disabled || !!check(x)} onClick={() => send(x)}>{x}</button>)}</div>
      <div class="pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => <button key={d} class="key" disabled={disabled} onClick={() => setV(s => (s + d).slice(0, 3))}>{d}</button>)}
        <button class="key miss" disabled={disabled || !v} onClick={() => setV(s => s.slice(0, -1))} aria-label="Delete last digit">Del</button>
        <button class="key" disabled={disabled} onClick={() => setV(s => (s + '0').slice(0, 3))}>0</button>
        <button class="key k3" disabled={disabled || !v || !!err} onClick={() => send(+v)}>Enter</button>
      </div>
    </div>
  );
}
