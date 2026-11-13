'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { useApp } from '@/components/app-provider';
import { clockTime } from '@/lib/prayer';
import { defaultReminders, dueReminders, prayerLabel, prayerSound } from './reminders';
import {
  alarmServerSnapshot,
  alarmSnapshot,
  playAlarm,
  stopAlarm,
  subscribeAlarm,
} from './alarm-audio';
import { useAudioControls } from '@/features/quran/audio-provider';

export default function PrayerNotifications() {
  const { data, ready, user, toast } = useApp();
  const settings = data.prayerReminders ?? defaultReminders;
  const audio = useSyncExternalStore(subscribeAlarm, alarmSnapshot, alarmServerSnapshot);
  const player = useAudioControls();
  useEffect(() => {
    if (!ready || !settings.enabled) return;
    let disposed = false;
    const key = `sq:reminders:${user?.id ?? 'guest'}`;
    const sent = new Set<string>();
    const pending = new Set<string>();
    let warned = false;
    try {
      for (const id of JSON.parse(localStorage.getItem(key) ?? '[]'))
        if (typeof id === 'string') sent.add(id);
    } catch {
      /* Delivery can continue without storage. */
    }
    async function check() {
      const now = new Date();
      for (const prayer of dueReminders(data.location, settings, now)) {
        if (disposed || sent.has(prayer.key) || pending.has(prayer.key)) continue;
        pending.add(prayer.key);
        let notified = false;
        try {
          const label = prayerLabel(prayer.name, prayer.time, data.location.timezone);
          const title = prayer.advance
            ? `${label} ${settings.minutesBefore} menit lagi`
            : `Waktunya ${prayer.name === 'Imsak' || prayer.name === 'Terbit' ? label : `salat ${label.replace(/^Salat /, '')}`}`;
          const configured = prayerSound(settings, prayer.name);
          const sound =
            prayer.advance && configured.tone === 'adhan'
              ? { tone: 'soft' as const, duration: 5 as const }
              : configured;
          const canNotify = 'Notification' in window && Notification.permission === 'granted';
          if (!canNotify && (!alarmSnapshot().ready || sound.tone === 'silent'))
            throw new Error('No available reminder channel');
          const options = {
            body: `${clockTime(prayer.time, data.location.timezone)} · ${data.location.name}`,
            tag: prayer.key,
            icon: '/icons/icon-192.png',
            data: { url: '/salat' },
            silent: sound.tone === 'silent' || alarmSnapshot().ready,
          };
          const registration =
            'serviceWorker' in navigator
              ? await navigator.serviceWorker.getRegistration()
              : undefined;
          if (canNotify) {
            if (registration) await registration.showNotification(title, options);
            else new Notification(title, options);
            notified = true;
          }
          const audible = await playAlarm(sound, label, 'reminder', prayer.name);
          sent.add(prayer.key);
          if (audible && player.playing) player.toggle();
          try {
            localStorage.setItem(key, JSON.stringify([...sent].slice(-30)));
          } catch {
            /* No durable deduplication when browser storage is unavailable. */
          }
        } catch {
          if (notified) {
            sent.add(prayer.key);
            try {
              localStorage.setItem(key, JSON.stringify([...sent].slice(-30)));
            } catch {
              /* Delivery continues without durable storage. */
            }
          }
          if (!warned) toast('Notifikasi tidak dapat dikirim. Gunakan pengingat kalender.');
          warned = true;
        } finally {
          pending.delete(prayer.key);
        }
      }
    }
    void check();
    const interval = setInterval(() => void check(), 15000);
    const resume = () => {
      if (document.visibilityState === 'visible') void check();
    };
    document.addEventListener('visibilitychange', resume);
    return () => {
      disposed = true;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [ready, settings, data.location, user?.id, toast, audio.ready, player.playing, player.toggle]);
  return audio.kind === 'reminder' ? (
    <div className="prayer-alarm-banner" role="alert">
      <span>
        <strong>Pengingat {audio.label}</strong>
        <small>Suara sedang diputar</small>
      </span>
      <button onClick={stopAlarm}>Hentikan dering</button>
    </div>
  ) : null;
}
