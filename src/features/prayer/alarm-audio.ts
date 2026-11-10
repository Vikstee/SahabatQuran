import type { PrayerSound } from '@/lib/types';

let context: AudioContext | null = null;
const oscillators = new Set<OscillatorNode>();
const listeners = new Set<() => void>();
const initial = { ready: false, label: '', kind: '' as '' | 'preview' | 'reminder' };
let state = initial;
let timeout: ReturnType<typeof setTimeout> | undefined;
function publish(next: typeof state) {
  state = next;
  for (const listener of listeners) listener();
}
export const alarmSnapshot = () => state;
export const alarmServerSnapshot = () => initial;
export function subscribeAlarm(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function unlockAlarm() {
  const Audio =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Audio) throw new Error('Browser belum mendukung suara pengingat.');
  if (!context) {
    context = new Audio();
    context.onstatechange = () => publish({ ...state, ready: context?.state === 'running' });
  }
  await context.resume();
  publish({ ...state, ready: context.state === 'running' });
  return state.ready;
}

export function stopAlarm() {
  if (timeout) clearTimeout(timeout);
  timeout = undefined;
  for (const oscillator of oscillators) {
    oscillator.stop();
    oscillator.disconnect();
  }
  oscillators.clear();
  publish({ ready: context?.state === 'running', label: '', kind: '' });
}

export function playAlarm(
  sound: PrayerSound,
  label: string,
  kind: 'preview' | 'reminder' = 'preview',
) {
  if (sound.tone === 'silent' || !context || context.state !== 'running') return false;
  stopAlarm();
  const frequencies =
    sound.tone === 'bell'
      ? [880, 1320]
      : sound.tone === 'chime'
        ? [659.25, 783.99, 987.77]
        : [523.25, 659.25];
  const end = context.currentTime + sound.duration;
  for (let time = context.currentTime + 0.03; time < end; time += 2.2) {
    frequencies.forEach((frequency, index) => {
      const start = time + index * 0.18;
      if (start >= end) return;
      const finish = Math.min(start + 0.75, end);
      const oscillator = context!.createOscillator(),
        gain = context!.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.07, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, finish);
      oscillator.connect(gain);
      gain.connect(context!.destination);
      oscillators.add(oscillator);
      oscillator.onended = () => {
        oscillators.delete(oscillator);
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(finish);
    });
  }
  publish({ ready: true, label, kind });
  timeout = setTimeout(stopAlarm, sound.duration * 1000);
  return true;
}
