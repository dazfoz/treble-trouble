import { useEffect, useState } from 'preact/hooks';
import { Btn, Burst, Icon, Seg } from '../ui/bits';
import { exportData, importData, settings, type Settings as T } from '../store/store';
import { go } from '../store/play';
import { clearCaller, rebuildAudio, say, setVolume, sfx, startMusic, stopMusic, stopRiff, voices, wake } from '../audio/audio';

const ONOFF = [{ v: 1, label: 'On' }, { v: 0, label: 'Off' }];
export function Settings() {
  const s = settings.value, set = (p: Partial<T>) => { settings.value = { ...settings.value, ...p }; };
  const [msg, setMsg] = useState('');
  const row = (name: string, help: string, el: any) => <div class="set"><div><b>{name}</b><p>{help}</p></div>{el}</div>;
  const save = async () => {
    const f = new File([exportData()], 'treble-trouble-backup.json', { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] }) && navigator.maxTouchPoints > 1) { try { await navigator.share({ files: [f] }); } catch { /* cancelled */ } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  const [vs, setVs] = useState(voices);
  useEffect(() => {
    if (typeof speechSynthesis === 'undefined') return;
    const refresh = () => setVs(voices());
    speechSynthesis.addEventListener?.('voiceschanged', refresh); refresh();
    return () => speechSynthesis.removeEventListener?.('voiceschanged', refresh);
  }, []);
  return (
    <main class="page"><Burst colour="#62b6ff" cx="15%" cy="80%" />
      <header class="phead"><Btn kind="round" label="Back to games" onClick={() => go({ s: 'home' })}><Icon n="back" /></Btn><h1>Settings</h1></header>
      <div class="scroll"><div class="card sets">
        <h2>Sound</h2>
        {row('Sound effects', 'Thuds, fanfares and the crowd.', <Seg label="Sound effects" value={+s.sound} options={ONOFF} onChange={v => { set({ sound: !!v }); if (!v) stopRiff(); else sfx('great'); }} />)}
        {row('Caller', 'Reads out scores and who’s next.', <Seg label="Caller" value={+s.voice} options={ONOFF} onChange={v => { set({ voice: !!v }); if (v) say('One hundred and eighty!', true); else clearCaller(); }} />)}
        {row('Caller style', 'Arena for a big darts night, Pub for relaxed banter, Calm for a quieter game.', <Seg label="Caller style" value={s.callerStyle} options={[{ v: 'arena', label: 'Arena' }, { v: 'pub', label: 'Pub' }, { v: 'calm', label: 'Calm' }]} onChange={v => { set({ callerStyle: v }); say('One hundred and eighty! Game shot!', true); }} />)}
        {vs.length > 0 && row('Caller’s voice', 'Automatic favours downloaded English voices. Enhanced voices can be downloaded in iPad Settings.', <select value={s.voiceName} onChange={e => { set({ voiceName: e.currentTarget.value }); say('Game shot, and the match!', true); }}><option value="">Automatic</option>{vs.map(v => <option key={v.voiceURI} value={v.name}>{v.name} ({v.lang}{v.localService ? ', offline' : ''})</option>)}</select>)}
        {row('Walk-on music', 'Each player has their own original theme. Pick one in their profile.', <Seg label="Walk-on music" value={s.walkOns} options={[{ v: 'first', label: 'First turn' }, { v: 'every', label: 'Every turn' }, { v: 'off', label: 'Off' }]} onChange={v => { set({ walkOns: v }); if (v === 'off') stopRiff(); }} />)}
        {row('Menu music', 'A bit of funk while you pick a game.', <Seg label="Menu music" value={+s.music} options={ONOFF} onChange={v => { set({ music: !!v }); v ? startMusic() : stopMusic(); }} />)}
        {row('Volume', '', <input type="range" min="0" max="1" step="0.05" aria-label="Volume" value={s.volume} onInput={e => { set({ volume: +e.currentTarget.value }); setVolume(+e.currentTarget.value); }} onChange={() => sfx('good')} />)}
        {row('Play when the iPad is on silent', 'This pauses music from other apps.', <Seg label="Play on silent" value={+s.ignoreMute} options={ONOFF} onChange={v => { set({ ignoreMute: !!v }); wake(); }} />)}
        {row('Sound gone quiet?', 'iPads sometimes drop sound after being locked.', <Btn onClick={rebuildAudio}>Restart sound</Btn>)}
        <h2>Playing</h2>
        {row('Scoring with', 'You can switch during a game too.', <Seg label="Scoring with" value={s.input} options={[{ v: 'board', label: 'Board' }, { v: 'keys', label: 'Keys' }]} onChange={v => set({ input: v })} />)}
        {row('Move to the next player', 'After the third dart. Tapping always moves on sooner.', <Seg label="Move to the next player" value={s.auto} options={[{ v: 3, label: 'After 3 seconds' }, { v: 6, label: 'After 6' }, { v: 0, label: 'When I tap' }]} onChange={v => set({ auto: v })} />)}
        {row('Animation', 'Calm turns off confetti, shaking and spinning.', <Seg label="Animation" value={s.motion} options={[{ v: 'full', label: 'Full' }, { v: 'calm', label: 'Calm' }]} onChange={v => set({ motion: v })} />)}
        <h2>Your data</h2>
        {row('Back up players and stats', 'Everything is kept on this device only. Save a copy now and then.', <Btn onClick={save}>Save a backup</Btn>)}
        {row('Restore from a backup', 'Replaces the players and stats on this device.', <label class="btn">Choose a file<input type="file" accept=".json,application/json" class="hide" onChange={async e => { const f = e.currentTarget.files?.[0]; if (!f) return; try { importData(await f.text()); setMsg('Backup restored.'); } catch (x) { setMsg((x as Error).message); } }} /></label>)}
        {msg && <p role="status" class="err">{msg}</p>}
        <h2>On the iPad</h2>
        <p class="note">In Safari, tap Share, then Add to Home Screen. Treble Trouble then opens full screen, works without wifi and keeps your stats safe from Safari’s clear-outs.</p>
      </div></div>
    </main>
  );
}
