import { useEffect, useRef, useState } from 'preact/hooks';
import { gameById } from '../games/registry';
import { label, pts } from '../engine/hits';
import type { Hit } from '../engine/types';
import { Board, Keys, TotalPad } from '../ui/Board';
import { Btn, Burst, Icon, RulesSheet, Sheet } from '../ui/bits';
import { Face } from '../ui/faces';
import { setCanvas } from '../ui/fx';
import { settings } from '../store/store';
import { act, autoLeft, callout, cur, dismissCallout, editing, fixDart, leave, park, pause, sess, showResults, stepUp, tick, undo } from '../store/play';
import { clearCaller, sfx, stopRiff } from '../audio/audio';
import { Results } from './Results';

export function Play() {
  void tick.value;
  const [sheet, setSheet] = useState<'' | 'rules' | 'menu' | 'end'>('');
  const turns = useRef({ p: -1, n: 0 });
  const s = sess!, l = cur!;
  if (!s || !l) return null;
  const mod = gameById(l.game)!, g = s.g, def = s.def, me = l.players[g.p];
  if (turns.current.p !== g.p) turns.current = { p: g.p, n: turns.current.n + 1 };
  const totals = settings.value.totals;
  const colours = l.players.map(p => p.colour);
  const bot = !!me.bot, paint = s.paint();
  const canTotal = !!def.total && !bot, onTotal = canTotal && totals;
  const mode = settings.value.input, ed = editing.value;
  const open = (x: 'rules' | 'menu') => { setSheet(x); pause(true); };
  const close = () => { setSheet(''); pause(false); };
  const hit = (h: Hit) => ed !== null ? fixDart(ed, h) : act({ t: 'd', h });
  const blocked = (bot || g.over || (g.awaiting && ed === null));
  const slots = Array.from({ length: Math.max(g.dartsPerTurn, g.darts.length) }, (_, i) => g.darts[i]);
  const sum = s.typed ?? g.darts.reduce((a, h) => a + pts(h), 0);
  const choices = !g.awaiting && !g.over && !bot ? def.choices?.(s.s, g) ?? [] : [];
  const nx = s.nextUp().p, Stage = mod.Stage;
  const prompt = g.over ? '' : def.prompt?.(s.s, g);
  return (
    <main class="play" style={{ '--me': me.colour }}>
      <Burst colour={me.colour} turn={turns.current.n} cx="76%" cy="56%" />
      <header class="bar">
        <Btn kind="round" label="Pause menu" onClick={() => open('menu')}><Icon n="close" /></Btn>
        <h1>{def.name}</h1>
        {l.night && <span class="nightno">Game {Math.min(l.night.i + 1, l.night.games.length)} of {l.night.games.length}</span>}
        <span class="sp" />
        <Btn kind="round" label={settings.value.sound ? 'Mute sounds' : 'Unmute sounds'} onClick={() => { const on = !settings.value.sound; settings.value = { ...settings.value, sound: on, voice: on }; if (!on) { stopRiff(); clearCaller(); } }}><Icon n={settings.value.sound ? 'sound' : 'mute'} /></Btn>
        <Btn onClick={() => open('rules')}><Icon n="rules" />Rules</Btn>
        <Btn kind="mustard" disabled={!s.canUndo()} onClick={undo}><Icon n="undo" />Undo</Btn>
      </header>
      <section class="left">
        {!mod.ownRail && (
          <ul class={'rail n' + g.n}>
            {l.players.map((p, i) => {
              const sc = def.score(s.s, i, g), on = i === g.p && !g.over;
              return <li key={p.id} class={(on ? 'on' : '') + (g.out[i] ? ' dead' : '')} style={{ '--c': p.colour }}>
                <Face pl={p} /><span class="rn">{p.name}</span><b key={String(sc.main)}>{sc.main}</b>{sc.sub && <small>{sc.sub}</small>}</li>;
            })}
          </ul>
        )}
        <div class="stage"><Stage s={s.s} g={g} colours={colours} /></div>
      </section>
      <section class="right">
        <div class="slots">
          <p class="prompt">{ed !== null ? `Dart ${ed + 1}: tap where it really landed` : prompt ?? (bot ? `${me.name} is throwing` : 'Throw three darts')}</p>
          <div class="chips">
            {slots.map((h, i) => <button key={i + ':' + g.darts.length} class={'slot' + (h ? ' full' : i === g.darts.length && !g.awaiting ? ' next' : '') + (ed === i ? ' ed' : '')} disabled={!h || bot} aria-label={h ? `Dart ${i + 1}, ${label(h)}. Tap to correct` : `Dart ${i + 1}`} onClick={() => { editing.value = ed === i ? null : i; sfx('tap'); }}>{h ? label(h) : ''}</button>)}
            <output class="sum" aria-label="Turn total">{sum}</output>
          </div>
        </div>
        <div class={'input ' + (onTotal ? 'it' : 'i' + mode)}>
          {onTotal && ed === null ? <TotalPad disabled={blocked || !!g.darts.length} check={v => def.checkTotal?.(s.s, v, g) ?? null} onTotal={v => act({ t: 's', v })} />
            : mode === 'keys' && !bot ? <Keys paint={ed === null ? paint : undefined} onHit={hit} disabled={blocked} />
            : <Board paint={paint} colours={colours} darts={g.darts} dartColour={me.colour} onHit={hit} disabled={blocked} />}
          {g.awaiting && ed === null && !g.over && (
            <button class="nextup" style={{ '--c': l.players[nx].colour }} onClick={() => act({ t: 'n' })}>
              <span class="nscore">{sum}</span>
              <span class="nwho"><Face pl={l.players[nx]} size="84px" /><b>{g.n > 1 ? `${l.players[nx].name}’s turn` : 'Next turn'}</b></span>
              <small>{bot ? 'One moment' : autoLeft.value ? `Moving on in ${autoLeft.value}, or tap now` : 'Tap when the darts are out'}</small>
            </button>
          )}
        </div>
        <footer class="tools">
          {ed !== null ? <Btn onClick={() => { editing.value = null; }}>Leave it as {label(g.darts[ed])}</Btn> : <>
            {choices.map(c => <Btn key={c.v} kind="go2" onClick={() => act({ t: 'c', v: c.v })}>{c.label}</Btn>)}
            {!blocked && !g.darts.length && canTotal && <Btn onClick={() => { settings.value = { ...settings.value, totals: !totals }; }}>{totals ? 'Score each dart' : 'Type the total'}</Btn>}
            {!onTotal && !bot && !choices.length && <Btn onClick={() => { settings.value = { ...settings.value, input: mode === 'board' ? 'keys' : 'board' }; }}>{mode === 'board' ? 'Use keys' : 'Use board'}</Btn>}
            {!blocked && !onTotal && mode === 'board' && <Btn onClick={() => hit({ n: 0, m: 0 })}>Miss</Btn>}
            {!blocked && !onTotal && !choices.length && !!g.darts.length && <Btn onClick={() => act({ t: 'n' })}>End turn</Btn>}
          </>}
        </footer>
      </section>
      {stepUp.value && <StepUp key={stepUp.value.id} p={stepUp.value.p} />}
      {callout.value && <button key={callout.value.id} class={`callout ${callout.value.k}${callout.value.big ? ' big' : ''}`} style={{ '--c': callout.value.colour }} onClick={dismissCallout} aria-live="polite"><span data-t={callout.value.text}>{callout.value.text}</span></button>}
      <canvas class="confetti" ref={c => setCanvas(c)} />
      {showResults.value && g.over && <Results />}
      {sheet === 'rules' && <RulesSheet mod={mod} onClose={close} />}
      {sheet === 'menu' && (
        <Sheet title="Game paused" onClose={close}>
          <div class="stack">
            <Btn kind="mustard big" onClick={close}>Carry on</Btn>
            <Btn kind="big" onClick={() => { setSheet(''); pause(false); park(); }}>Save it and go to the menu</Btn>
            <Btn kind="big tomato" onClick={() => { setSheet('end'); }}>End this game</Btn>
          </div>
        </Sheet>
      )}
      {sheet === 'end' && <Sheet title="End this game?" onClose={close}>
        <div class="stack"><p>This game and any unfinished party night will be lost.</p>
          <Btn kind="mustard big" onClick={close}>Carry on</Btn>
          <Btn kind="big" onClick={() => { setSheet(''); park(); }}>Save it and go to the menu</Btn>
          <Btn kind="big tomato" onClick={leave}>End game without saving</Btn>
        </div>
      </Sheet>}
    </main>
  );
}

function StepUp({ p }: { p: number }) {
  const [on, setOn] = useState(true);
  useEffect(() => { const t = setTimeout(() => setOn(false), 1250); return () => clearTimeout(t); }, []);
  const pl = cur?.players[p];
  if (!on || !pl) return null;
  return <div class="stepup" style={{ '--c': pl.colour }} aria-hidden="true"><div><Face pl={pl} size="150px" /><b>{pl.name}</b></div></div>;
}
