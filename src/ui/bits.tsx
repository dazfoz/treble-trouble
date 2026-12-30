import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { GameModule } from '../engine/types';
import { sfx } from '../audio/audio';

export const HUES: Record<string, string> = {
  tomato: '#ff6f59', mustard: '#ffc23d', teal: '#35c9a5', pink: '#ff8fc0', sky: '#62b6ff', grape: '#b794ff', lime: '#b5dd4c', tangerine: '#ff9e45',
};

/** Twenty wedges, two close tones of one colour: the app's backdrop. */
export function Burst({ colour, turn = 0, cx = '50%', cy = '50%' }: { colour: string; turn?: number; cx?: string; cy?: string }) {
  return (
    <div class="burst" style={{ backgroundColor: colour }} aria-hidden="true">
      <div class="rays" style={{ left: cx, top: cy, transform: `translate(-50%,-50%) rotate(${turn * 18}deg)` }} />
    </div>
  );
}

export function Btn({ children, onClick, kind = '', disabled, label }: { children: ComponentChildren; onClick: () => void; kind?: string; disabled?: boolean; label?: string }) {
  return <button class={'btn ' + kind} disabled={disabled} aria-label={label} onClick={() => { sfx('tap'); onClick(); }}>{children}</button>;
}

const ICONS: Record<string, string> = {
  back: 'M15 5 7 12l8 7', close: 'M6 6l12 12M18 6 6 18', undo: 'M8 5 3 10l5 5M4 10h10a5 5 0 0 1 0 10h-3',
  rules: 'M5 4h11l3 3v13H5zM9 10h6M9 14h6', cog: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', sound: 'M4 9h4l5-4v14l-5-4H4zM16 9q3 3 0 6M18.500 6.500q5 5.500 0 11',
  mute: 'M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6', plus: 'M12 5v14M5 12h14', heart: 'M12 20C2 13 4 5 9 5q2 0 3 2 1-2 3-2c5 0 7 8-3 15z', cup: 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H3q0 5 4 5M17 6h4q0 5-4 5M12 15v4M8 20h8',
};
export function Icon({ n, fill }: { n: keyof typeof ICONS | string; fill?: string }) {
  return <svg class="icon" viewBox="0 0 24 24" fill={fill ?? 'none'} stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={ICONS[n]} /></svg>;
}

export function Sheet({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ComponentChildren; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', k);
    return () => { removeEventListener('keydown', k); prev?.focus?.(); };
  }, []);
  return (
    <div class="scrim" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div class={'sheet' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <header><h2>{title}</h2><Btn kind="round" label="Close" onClick={onClose}><Icon n="close" /></Btn></header>
        <div class="scroll">{children}</div>
      </div>
    </div>
  );
}

export function RulesBody({ mod }: { mod: GameModule }) {
  const { rules: r, options, min, max, mins, coop } = mod.def;
  return (
    <div class="rules">
      <p class="goal">{r.goal}</p>
      <p class="facts">{coop ? 'Everyone plays together' : min === max ? `${min} players` : `${min} to ${max} players`}, about {mins}</p>
      <h3>On your turn</h3>
      <ol>{r.turn.map(t => <li key={t}>{t}</li>)}</ol>
      {r.scoring && <><h3>What each hit does</h3><dl>{r.scoring.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></>}
      <h3>How it ends</h3><p>{r.win}</p>
      {!!r.notes?.length && <><h3>Settling arguments</h3>{r.notes.map(n => <div class="qa" key={n.q}><b>{n.q}</b><p>{n.a}</p></div>)}</>}
      {!!options?.length && <><h3>Options</h3>{options.map(o => <div class="qa" key={o.key}><b>{o.label}</b><p>{o.help ? o.help + ' ' : ''}Choose from {o.choices.map(c => c.label).join(', ')}.</p></div>)}</>}
      {r.tip && <p class="tip"><b>Tip.</b> {r.tip}</p>}
    </div>
  );
}
export function RulesSheet({ mod, onClose }: { mod: GameModule; onClose: () => void }) {
  return <Sheet title={`${mod.def.name} rules`} onClose={onClose}><RulesBody mod={mod} /></Sheet>;
}

export function Poster({ mod, onClick, fav }: { mod: GameModule; onClick?: () => void; fav?: boolean }) {
  const { Art, def } = mod;
  return (
    <button class="poster" style={{ '--c': HUES[def.colour] }} onClick={() => { sfx('tap'); onClick?.(); }}>
      <span class="pic"><svg viewBox="0 0 120 120" aria-hidden="true"><Art /></svg></span>
      <strong>{def.name}</strong><span class="ptag">{def.tag}</span>
      {fav && <span class="pfav"><Icon n="heart" fill="#ff6f59" /></span>}
    </button>
  );
}
export function Seg<T extends string | number>({ value, options, onChange, label }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div class="seg" role="radiogroup" aria-label={label}>
      {options.map(o => <button key={String(o.v)} role="radio" aria-checked={o.v === value} class={o.v === value ? 'on' : ''} onClick={() => { sfx('tap'); onChange(o.v); }}>{o.label}</button>)}
    </div>
  );
}
