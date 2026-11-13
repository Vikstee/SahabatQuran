'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { X, Play, Square } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { ErrorMessage } from '@/components/ui';
import type { PrayerAlertName, PrayerSound } from '@/lib/types';
import { defaultReminders, prayerLabel, prayerSound } from './reminders';
import {
  alarmServerSnapshot,
  alarmSnapshot,
  playAlarm,
  stopAlarm,
  subscribeAlarm,
  unlockAlarm,
} from './alarm-audio';

export const toneLabels = {
  adhan: 'Azan · rekaman lengkap',
  silent: 'Tanpa suara',
  soft: 'Nada lembut',
  bell: 'Lonceng',
  chime: 'Dentang',
};
export function PrayerSoundSettings({
  name,
  date,
  onClose,
}: {
  name: PrayerAlertName;
  date: Date;
  onClose: () => void;
}) {
  const { data, setData } = useApp();
  const label = prayerLabel(name, date, data.location.timezone);
  const settings = data.prayerReminders ?? defaultReminders;
  const [sound, setSound] = useState(() => prayerSound(settings, name));
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const audio = useSyncExternalStore(subscribeAlarm, alarmSnapshot, alarmServerSnapshot);
  const preview = audio.kind === 'preview';
  useEffect(() => {
    dialog.current?.showModal();
    return () => {
      dialog.current?.close();
      if (alarmSnapshot().kind === 'preview') stopAlarm();
    };
  }, []);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <dialog
      ref={dialog}
      className="app-dialog prayer-sound-dialog"
      aria-labelledby="prayer-sound-title"
      onCancel={onClose}
    >
      <div className="between">
        <h2 id="prayer-sound-title">Pengingat {label}</h2>
        <button className="icon-button" aria-label="Tutup pengaturan suara" onClick={onClose}>
          <X size={20} />
        </button>
      </div>
      <label className="web-field">
        Nada pengingat
        <select
          value={sound.tone}
          onChange={(event) => {
            stopAlarm();
            setSound((value) => ({
              ...value,
              tone: event.target.value as PrayerSound['tone'],
              duration: event.target.value === 'adhan' ? 0 : value.duration || 20,
            }));
          }}
        >
          {Object.entries(toneLabels)
            .filter(([value]) => value !== 'adhan' || (name !== 'Imsak' && name !== 'Terbit'))
            .map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
        </select>
      </label>
      <label className="web-field">
        Lama dering
        <select
          value={sound.duration}
          disabled={sound.tone === 'silent'}
          onChange={(event) => {
            stopAlarm();
            setSound((value) => ({
              ...value,
              duration: Number(event.target.value) as PrayerSound['duration'],
            }));
          }}
        >
          {sound.tone === 'adhan' && <option value="0">Sampai azan selesai</option>}
          {[5, 10, 15, 20, 30, 60].map((seconds) => (
            <option key={seconds} value={seconds}>
              {seconds} detik
            </option>
          ))}
        </select>
      </label>
      <button
        className="button secondary"
        disabled={sound.tone === 'silent'}
        onClick={async () => {
          setError('');
          if (preview) {
            stopAlarm();
            return;
          }
          try {
            if (!(await unlockAlarm()))
              setError('Suara belum siap. Periksa izin audio browser dan coba kembali.');
            else await playAlarm(sound, `Contoh ${label}`, 'preview', name);
          } catch {
            setError('Suara belum dapat diputar. Periksa pengaturan suara browser.');
          }
        }}
      >
        {preview ? <Square size={17} /> : <Play size={17} />}{' '}
        {preview ? 'Hentikan contoh' : 'Dengarkan contoh'}
      </button>
      <p className="reminder-note">
        {sound.tone === 'adhan' && (
          <>
            {name === 'Subuh' ? 'Rekaman azan Subuh' : 'Rekaman azan standar'}. Azan diputar tepat
            pada waktu salat; pengingat awal memakai nada singkat.{' '}
          </>
        )}
        Lama dering berlaku untuk suara di aplikasi saat terbuka. Suara notifikasi sistem dan alarm
        kalender mengikuti pengaturan perangkat.
      </p>
      {sound.tone === 'adhan' && (
        <a className="tiny-source" href="/licenses/azan-audio.txt" target="_blank" rel="noreferrer">
          Sumber dan atribusi rekaman azan
        </a>
      )}
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <button
        className="button"
        onClick={() => {
          setData((current) => ({
            ...current,
            prayerReminders: {
              ...(current.prayerReminders ?? defaultReminders),
              sounds: { ...current.prayerReminders?.sounds, [name]: sound },
            },
          }));
          onClose();
        }}
      >
        Simpan suara
      </button>
    </dialog>,
    document.body,
  );
}
