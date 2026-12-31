import { useState } from 'preact/hooks';
import { BOTS } from '../engine/bot';
import { Btn, Icon, Seg, Sheet } from '../ui/bits';
import { Face, FACES } from '../ui/faces';
import { COLOURS, players, tallies, uid, type Player } from '../store/store';
import { RIFFS, riff } from '../audio/audio';

export const botPlayer = (i: number): Player => ({ id: BOTS[i].id, name: BOTS[i].name, bot: BOTS[i].id, colour: COLOURS[(i * 3 + 4) % 8], face: 0, riff: 5 });
export const byId = (id: string): Player | undefined => players.value.find(p => p.id === id) ?? (BOTS.some(b => b.id === id) ? botPlayer(BOTS.findIndex(b => b.id === id)) : undefined);

/** Two players in one game never share a colour. */
export function spreadColours(ps: Player[]): Player[] {
  const used = new Set<string>();
  return ps.map(p => {
    const c = used.has(p.colour) ? COLOURS.find(k => !used.has(k)) ?? p.colour : p.colour;
    used.add(c); return { ...p, colour: c };
  });
}

async function shrink(f: File): Promise<string> {
  const img = await createImageBitmap(f), c = document.createElement('canvas'), s = Math.min(img.width, img.height);
  c.width = c.height = 160;
  c.getContext('2d')!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
  return c.toDataURL('image/jpeg', 0.8);
}

export function EditPlayer({ player, onClose, onSaved }: { player?: Player; onClose: () => void; onSaved?: (p: Player) => void }) {
  const n = players.value.length;
  const [p, set] = useState<Player>(player ?? { id: uid(), name: '', colour: COLOURS[n % 8], face: n % FACES.length, riff: n % RIFFS.length });
  const [err, setErr] = useState('');
  const [sure, setSure] = useState(false);
  const save = () => {
    const name = p.name.trim();
    if (!name) { setErr('Give the player a name.'); return; }
    if (players.value.some(q => q.id !== p.id && q.name.toLowerCase() === name.toLowerCase())) { setErr(`There’s already a ${name}. Try a nickname.`); return; }
    const done = { ...p, name };
    players.value = player ? players.value.map(q => q.id === p.id ? done : q) : [...players.value, done];
    onSaved?.(done); onClose();
  };
  return (
    <Sheet title={player ? `Edit ${player.name}` : 'New player'} onClose={onClose}>
      <div class="edit">
        <div class="ehead">
          <Face pl={p} size="120px" />
          <label>Name<input value={p.name} maxLength={12} autocomplete="off" autocapitalize="words" placeholder="Up to 12 letters"
            onInput={e => { set({ ...p, name: e.currentTarget.value }); setErr(''); }} onKeyDown={e => e.key === 'Enter' && save()} /></label>
          {err && <p class="err" role="alert">{err}</p>}
        </div>
        <h3>Face</h3>
        <div class="faces">
          {FACES.map((f, i) => <button key={f.name} class={'pickf' + (!p.photo && p.face === i ? ' on' : '')} aria-label={f.name} onClick={() => set({ ...p, face: i, photo: undefined })}><Face pl={{ colour: p.colour, face: i }} /></button>)}
          <label class={'pickf photo' + (p.photo ? ' on' : '')}>Use a photo<input type="file" accept="image/*" onChange={async e => {
            const f = e.currentTarget.files?.[0]; if (!f) return;
            try { set({ ...p, photo: await shrink(f) }); } catch { setErr('That photo couldn’t be read. Try another.'); }
          }} /></label>
        </div>
        <h3>Colour</h3>
        <div class="swatches">{COLOURS.map((c, i) => <button key={c} class={c === p.colour ? 'on' : ''} style={{ background: c }} aria-label={`Colour ${i + 1}`} onClick={() => set({ ...p, colour: c })} />)}</div>
        <h3>Walk-on tune</h3><p class="note">Tap any theme to hear it. Your tune plays when you take the oche for the first time and when you win (change this in Settings).</p>
        <Seg label="Walk-on tune" value={p.riff} options={RIFFS.map((r, i) => ({ v: i, label: r.name }))} onChange={v => { set({ ...p, riff: v }); riff(v); }} />
        <div class="efoot">
          {player && (sure
            ? <Btn kind="tomato" onClick={() => { players.value = players.value.filter(q => q.id !== p.id); const t = { ...tallies.value }; delete t[p.id]; tallies.value = t; onClose(); }}>Delete player and stats</Btn>
            : <Btn onClick={() => setSure(true)}>Delete</Btn>)}
          <Btn kind="mustard" onClick={save}>Save player</Btn>
        </div>
      </div>
    </Sheet>
  );
}

/** Tap faces to line up who's playing, in throwing order. */
export function PlayerPick({ ids, onChange, max, bots = true }: { ids: string[]; onChange: (ids: string[]) => void; max: number; bots?: boolean }) {
  const [adding, setAdding] = useState(false);
  const toggle = (id: string) => onChange(ids.includes(id) ? ids.filter(x => x !== id) : ids.length < max ? [...ids, id] : max === 1 ? [id] : ids);
  const chip = (p: Player, sub?: string) => {
    const i = ids.indexOf(p.id);
    return (
      <button key={p.id} class={'pchip' + (i >= 0 ? ' on' : '')} aria-pressed={i >= 0} disabled={i < 0 && ids.length >= max && max > 1} onClick={() => toggle(p.id)}>
        <Face pl={p} size="64px" /><span>{p.name}</span>{sub && <small>{sub}</small>}{i >= 0 && <i>{i + 1}</i>}
      </button>
    );
  };
  return (
    <div class="ppick">
      <div class="pchips">
        {players.value.map(p => chip(p))}
        <button class="pchip add" onClick={() => setAdding(true)}><span class="plus"><Icon n="plus" /></span><span>Add player</span></button>
      </div>
      {bots && <><h3>Computer players</h3><div class="pchips">{BOTS.map((b, i) => chip(botPlayer(i), `averages ${b.avg}`))}</div></>}
      {adding && <EditPlayer onClose={() => setAdding(false)} onSaved={p => { if (ids.length < max) onChange([...ids, p.id]); }} />}
    </div>
  );
}
