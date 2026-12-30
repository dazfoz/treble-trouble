import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { callerDelivery, clearCaller, pickVoice, say } from '../src/audio/audio';
import { settings } from '../src/store/store';

const voice = (name: string, lang = 'en-GB', localService = true) => ({ name, lang, localService, voiceURI: name, default: false }) as SpeechSynthesisVoice;
class Utterance { constructor(public text: string) {} onend?: () => void; onerror?: () => void; }
const synth = { speaking: false, pending: false, getVoices: () => [voice('Daniel')], speak: vi.fn<(u: Utterance) => void>(), cancel: vi.fn() };
beforeEach(() => {
  vi.useFakeTimers(); vi.stubGlobal('speechSynthesis', synth); vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
  synth.speak.mockImplementation(() => { synth.speaking = true; });
  synth.cancel.mockImplementation(() => { synth.speaking = false; });
  clearCaller(); synth.speak.mockClear(); synth.cancel.mockClear(); settings.value = { ...settings.value, voice: true, callerStyle: 'arena' };
});
afterEach(() => { clearCaller(); vi.clearAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); });

it('prefers an offline enhanced British voice and honours an explicit selection', () => {
  const online = voice('British Natural', 'en-GB', false), us = voice('Alex', 'en-US'), basic = voice('Daniel'), enhanced = voice('Daniel Enhanced');
  expect(pickVoice([online, us, basic, enhanced], '')).toBe(enhanced);
  expect(pickVoice([online, us, basic, enhanced], 'Alex')).toBe(us);
  expect(pickVoice([], '')).toBeNull();
  expect(callerDelivery('arena', true).pitch).toBeLessThan(callerDelivery('pub', true).pitch);
});
it('preserves a huge score call before announcing the next thrower', () => {
  say('One hundred and eighty!', true); vi.runOnlyPendingTimers();
  const huge = synth.speak.mock.calls[0][0]; expect(huge.text).toBe('One hundred and eighty!');
  say('Sam, to the oche.'); expect(synth.cancel).not.toHaveBeenCalled();
  synth.speaking = false; huge.onend!(); vi.advanceTimersByTime(200);
  expect(synth.speak.mock.calls[1][0].text).toBe('Sam, to the oche.');
});
it('muting or leaving clears scheduled speech and queued names', () => {
  say('Huge checkout!', true); say('Sam, to the oche.'); clearCaller(); vi.runAllTimers();
  expect(synth.speak).not.toHaveBeenCalled();
});
it('a faster routine update replaces an older unsaid routine call', () => {
  say('Twenty'); say('Sixty'); vi.advanceTimersByTime(200);
  expect(synth.speak).toHaveBeenCalledTimes(1); expect(synth.speak.mock.calls[0][0].text).toBe('Sixty');
});
