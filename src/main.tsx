import { render } from 'preact';
import { effect, signal } from '@preact/signals';
import '@fontsource/shrikhand/latin.css';
import '@fontsource-variable/bricolage-grotesque/wdth.css';
import './ui/app.css';
import { route } from './store/play';
import { settings } from './store/store';
import { startMusic, stopMusic, wake } from './audio/audio';
import { Home } from './screens/Home';
import { Setup } from './screens/Setup';
import { Play } from './screens/Play';
import { People, Profile } from './screens/People';
import { Settings } from './screens/Settings';
import { NightSetup } from './screens/NightSetup';

const update = signal<ServiceWorker | null>(null);

function App() {
  const r = route.value;
  switch (r.s) {
    case 'setup': return <Setup key={r.id} id={r.id} />;
    case 'play': return <Play />;
    case 'players': return <People />;
    case 'player': return <Profile id={r.id} />;
    case 'settings': return <Settings />;
    case 'night': return <NightSetup />;
    default: return <><Home />{update.value && <button class="update" onClick={() => update.value!.postMessage('skip')}>New version ready. Tap to update</button>}</>;
  }
}
render(<App />, document.getElementById('app')!);

effect(() => { document.documentElement.dataset.motion = settings.value.motion; });
effect(() => { route.value.s === 'play' ? stopMusic() : settings.value.music && startMusic(); });

/* Sound must be unlocked by a tap, and again after the iPad has been locked. */
addEventListener('pointerup', () => { wake(); if (route.value.s !== 'play') startMusic(); }, { capture: true });

/* Keep the screen on during a game. */
let lock: any = null;
async function keepAwake() {
  if (route.value.s !== 'play' || document.hidden || lock) return;
  try { lock = await (navigator as any).wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); } catch { /* unsupported or low power */ }
}
addEventListener('pointerup', keepAwake);
effect(() => { if (route.value.s !== 'play') { lock?.release?.(); lock = null; } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { wake(); keepAwake(); } });

navigator.storage?.persist?.().catch(() => {});
document.addEventListener('gesturestart', e => e.preventDefault());

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloading) { reloading = true; location.reload(); } });
  navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }).then(reg => {
    const ready = () => { if (reg.waiting && navigator.serviceWorker.controller) update.value = reg.waiting; };
    ready();
    reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', ready));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}
if (import.meta.env.DEV) import('./dev');
