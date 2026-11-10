import type { PrayerAlertName, PrayerSound } from '@/lib/types';

let context: AudioContext | null = null;
const oscillators = new Set<AudioScheduledSourceNode>();
let generation = 0;
let recording: { url: string; buffer: Promise<AudioBuffer> } | null = null;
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
  generation++;
  if (timeout) clearTimeout(timeout);
  timeout = undefined;
  for (const oscillator of oscillators) {
    try {
      oscillator.stop();
    } catch {
      /* A completed source is already stopped. */
    }
    oscillator.disconnect();
  }
  oscillators.clear();
  publish({ ready: context?.state === 'running', label: '', kind: '' });
}

export async function playAlarm(
  sound: PrayerSound,
  label: string,
  kind: 'preview' | 'reminder' = 'preview',
  prayer?: PrayerAlertName,
) {
  if (sound.tone === 'silent' || !context || context.state !== 'running') return false;
  stopAlarm();
  const current = generation;
  if (sound.tone === 'adhan') {
    const url = prayer === 'Subuh' ? '/assets/audio/azan-subuh.mp3' : '/assets/audio/azan.mp3';
    publish({ ready: true, label, kind });
    if (!recording || recording.url !== url)
      recording = {
        url,
        buffer: fetch(url, { cache: 'force-cache' }).then(async (response) => {
          if (!response.ok) throw new Error('Rekaman azan belum dapat dimuat.');
          return context!.decodeAudioData(await response.arrayBuffer());
        }),
      };
    try {
      const buffer = await recording.buffer;
      if (current !== generation) return false;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      oscillators.add(source);
      source.onended = () => {
        oscillators.delete(source);
        source.disconnect();
        if (current === generation) stopAlarm();
      };
      source.start();
      if (sound.duration) timeout = setTimeout(stopAlarm, sound.duration * 1000);
      return true;
    } catch (error) {
      if (current === generation) {
        recording = null;
        stopAlarm();
        throw error;
      }
      return false;
    }
  }
  const frequencies =
    sound.tone === 'bell'
      ? [880, 1320]
      : sound.tone === 'chime'
        ? [659.25, 783.99, 987.77]
        : [523.25, 659.25];
  const duration = sound.duration || 20;
  const end = context.currentTime + duration;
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
  timeout = setTimeout(stopAlarm, duration * 1000);
  return true;
}
