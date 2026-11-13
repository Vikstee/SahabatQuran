'use client';
import { useState, useSyncExternalStore, type RefObject } from 'react';
import { Bell, CalendarPlus } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { ErrorMessage } from '@/components/ui';
import type { PrayerReminderSettings } from '@/lib/types';
import {
  defaultReminders,
  downloadCalendar,
  prayerCalendar,
  reminderNames,
  prayerLabel,
} from './reminders';
import {
  alarmServerSnapshot,
  alarmSnapshot,
  subscribeAlarm,
  unlockAlarm,
  stopAlarm,
} from './alarm-audio';

export function ReminderSettings({
  panel,
  date,
}: {
  panel: RefObject<HTMLDetailsElement | null>;
  date: Date;
}) {
  const { data, setData, toast } = useApp();
  const settings = data.prayerReminders ?? defaultReminders;
  const audio = useSyncExternalStore(subscribeAlarm, alarmSnapshot, alarmServerSnapshot);
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const [calendarPeriod, setCalendarPeriod] = useState('day');
  const [permission, setPermission] = useState(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  );
  const all = settings.prayers.length === reminderNames.length;
  async function enable() {
    setError('');
    if (settings.enabled) {
      stopAlarm();
      setData((d) => ({ ...d, prayerReminders: { ...settings, enabled: false } }));
      return;
    }
    setBusy(true);
    const soundReady = unlockAlarm().catch(() => false);
    try {
      let result: NotificationPermission | 'unsupported' = 'unsupported';
      try {
        if ('Notification' in window && window.isSecureContext)
          result = await Notification.requestPermission();
      } catch {
        /* In-app audio can still be used. */
      }
      setPermission(result);
      const audible = await soundReady;
      if (result !== 'granted' && !audible) {
        setError(
          'Izin notifikasi belum diberikan. Aktifkan melalui pengaturan browser, atau gunakan kalender.',
        );
        return;
      }
      setData((d) => ({ ...d, prayerReminders: { ...settings, enabled: true } }));
      toast(
        result === 'granted'
          ? 'Pengingat aktif saat aplikasi terbuka.'
          : 'Pengingat suara aktif di aplikasi. Notifikasi sistem belum diizinkan.',
      );
    } catch {
      setError(
        'Notifikasi belum tersedia. Pada iPhone, coba melalui aplikasi yang ditambahkan ke layar utama, atau gunakan kalender.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <details ref={panel} className="reminder-settings">
      <summary>
        <Bell size={19} />
        <span>
          Pengingat & kalender
          <small>
            {settings.enabled && permission === 'granted'
              ? `${settings.prayers.length} waktu · notifikasi aktif`
              : settings.enabled && audio.ready
                ? `${settings.prayers.length} waktu · suara aplikasi aktif`
                : 'Atur suara & waktu pengingat'}
          </small>
        </span>
      </summary>
      <div className="reminder-body">
        <div className="between">
          <strong>Ingatkan untuk</strong>
          <button
            className="text-link"
            aria-pressed={all}
            onClick={() => {
              if (all) stopAlarm();
              setData((d) => ({
                ...d,
                prayerReminders: {
                  ...settings,
                  prayers: all ? [] : [...reminderNames],
                  enabled: all ? false : settings.enabled,
                },
              }));
            }}
          >
            {all ? 'Batalkan semua' : 'Pilih semua waktu'}
          </button>
        </div>
        <p className="reminder-note">
          {settings.prayers.length
            ? `Terpilih: ${settings.prayers.map((name) => prayerLabel(name, date, data.location.timezone)).join(', ')}.`
            : 'Belum ada waktu dipilih.'}{' '}
          Tekan ikon suara pada jadwal untuk mengubah pilihan. Ikon durasi membuka nada dan lama
          dering.
        </p>
        <label className="web-field">
          Waktu pengingat
          <select
            aria-label="Waktu pengingat"
            value={settings.minutesBefore}
            onChange={(e) =>
              setData((d) => ({
                ...d,
                prayerReminders: {
                  ...settings,
                  minutesBefore: Number(e.target.value) as PrayerReminderSettings['minutesBefore'],
                },
              }))
            }
          >
            {[0, 5, 10, 15].map((minutes) => (
              <option key={minutes} value={minutes}>
                {minutes ? `${minutes} menit sebelum salat` : 'Saat masuk waktu salat'}
              </option>
            ))}
          </select>
        </label>
        <button
          className="button"
          onClick={() => void enable()}
          disabled={busy || !settings.prayers.length}
        >
          {busy ? 'Meminta izin…' : settings.enabled ? 'Matikan pengingat' : 'Aktifkan pengingat'}
        </button>
        {!audio.ready && settings.enabled && (
          <button
            className="button secondary"
            onClick={async () => {
              try {
                if (!(await unlockAlarm()))
                  setError('Suara belum siap. Coba kembali melalui tombol ini.');
              } catch {
                setError('Audio belum tersedia pada browser ini.');
              }
            }}
          >
            Aktifkan suara sesi ini
          </button>
        )}
        <p className="reminder-note">
          Notifikasi browser membutuhkan aplikasi aktif. Jadwal mengikuti {data.location.name} ·{' '}
          {data.location.timezone}.
        </p>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <div className="reminder-calendar">
          <CalendarPlus size={22} />
          <div>
            <strong>Simpan jadwal ke kalender</strong>
            <p>
              Pilih jadwal satu hari atau pengingat 30 hari. Alarm mengikuti salat pilihanmu dan
              jeda waktu di atas, melalui aplikasi kalender saat aplikasi ini ditutup.
            </p>
          </div>
        </div>
        <label className="web-field">
          Periode kalender
          <select
            value={calendarPeriod}
            onChange={(event) => setCalendarPeriod(event.target.value)}
          >
            <option value="day">Tanggal terpilih · semua salat</option>
            <option value="30">30 hari dari tanggal terpilih · salat pilihan</option>
          </select>
        </label>
        <button
          className="button secondary"
          disabled={calendarPeriod === '30' && !settings.prayers.length}
          onClick={() => {
            downloadCalendar(
              prayerCalendar(
                data.location,
                date,
                calendarPeriod === '30' ? 30 : 1,
                settings,
                calendarPeriod === '30',
              ),
              calendarPeriod === '30' ? 'pengingat-salat-30-hari.ics' : 'jadwal-salat.ics',
            );
            toast('Impor berkas ke kalender dan izinkan pengingat di aplikasi kalender.');
          }}
        >
          Simpan ke kalender
        </button>
        <p className="reminder-note">
          Imsak dan Syuruq bersifat opsional; Imsak diperkirakan 10 menit sebelum Subuh. Unduh ulang
          kalender setelah mengganti wilayah atau pilihan pengingat.
        </p>
      </div>
    </details>
  );
}
