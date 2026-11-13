'use client';
import { useRef, useState } from 'react';
import {
  Compass,
  LocateFixed,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Volume2,
  VolumeX,
  Sunrise,
  Sun,
  CloudSun,
  Moon,
} from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { ButtonLink, Card, ErrorMessage, Loading } from '@/components/ui';
import type { FeatureProps } from '@/components/feature-router';
import {
  cities,
  clockTime,
  calendarDate,
  prayerScheduleForDate,
  qibla,
  sameLocalDay,
} from '@/lib/prayer';
import type { PrayerAlertName } from '@/lib/types';
import { useNow } from './use-now';
import { PrayerWidget } from './prayer-widget';
import { PrayerExperience } from './prayer-experience';
import { hijriDate } from './lunar';
import { ReminderSettings } from './reminder-settings';
import {
  defaultReminders,
  nextPrayerAgenda,
  prayerLabel,
  prayerSound,
  withImsak,
} from './reminders';
import { unlockAlarm, alarmSnapshot, stopAlarm } from './alarm-audio';
import dynamic from 'next/dynamic';
const Monthly = dynamic(() => import('./monthly'));
const QiblaRoom = dynamic(() => import('./qibla-room'), { ssr: false, loading: Loading });
const SoundSettings = dynamic(() =>
  import('./prayer-sound-settings').then((module) => module.PrayerSoundSettings),
);
export default function Prayer(props: FeatureProps) {
  if (props.segments[0] === 'bulanan') return <Monthly />;
  return <PrayerDay feature={props.feature} />;
}
function PrayerDay({ feature }: { feature: string }) {
  const { data, setData, toast } = useApp();
  const now = useNow();
  const [selectedDay, setSelectedDay] = useState<ReturnType<typeof calendarDate> | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const [soundName, setSoundName] = useState<PrayerAlertName | null>(null);
  const panel = useRef<HTMLDetailsElement>(null);
  const place = data.location;
  const day = selectedDay ?? calendarDate(now, place.timezone);
  const times = withImsak(prayerScheduleForDate(place, day.year, day.month, day.day));
  const today = sameLocalDay(times[3].time, now, place.timezone);
  const reminders = data.prayerReminders ?? defaultReminders;
  const nextTime = nextPrayerAgenda(place, now);
  const kiblat = qibla(place);
  function moveDay(offset: number) {
    const date = new Date(Date.UTC(day.year, day.month - 1, day.day + offset));
    setSelectedDay({
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
    });
  }
  function toggleReminder(name: PrayerAlertName) {
    setData((d) => {
      const settings = d.prayerReminders ?? defaultReminders;
      const prayers = settings.prayers.includes(name)
        ? settings.prayers.filter((p) => p !== name)
        : [...settings.prayers, name];
      return {
        ...d,
        prayerReminders: { ...settings, prayers, enabled: prayers.length > 0 && settings.enabled },
      };
    });
  }
  function locate() {
    setError('');
    if (!navigator.geolocation) {
      setError('Browser ini tidak mendukung lokasi. Pilih kota di bawah.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setData((d) => ({
          ...d,
          location: {
            name: 'Lokasi saya',
            latitude: coords.latitude,
            longitude: coords.longitude,
            timezone: d.location.timezone,
          },
        }));
        setLocating(false);
        toast('Koordinat diperbarui. Periksa zona waktu lokasi di pengaturan wilayah.');
      },
      () => {
        setLocating(false);
        setError('Lokasi tidak tersedia atau izin ditolak. Pilih kota secara manual.');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 300000 },
    );
  }
  const locationControl = (
    <Card className="location-settings">
      <h2>Lokasi ibadahmu</h2>
      <label className="web-field">
        Pilih kota
        <select
          aria-label="Pilih kota"
          value={place.name === 'Lokasi saya' ? 'gps' : place.name}
          onChange={(e) => {
            const city = cities.find((c) => c.name === e.target.value);
            if (city) setData((d) => ({ ...d, location: city }));
          }}
        >
          {place.name === 'Lokasi saya' && <option value="gps">Lokasi saya</option>}
          {cities.map((city) => (
            <option key={city.name}>{city.name}</option>
          ))}
        </select>
      </label>
      <label className="web-field">
        Zona waktu lokasi
        <select
          aria-label="Zona waktu lokasi"
          value={place.timezone}
          onChange={(e) =>
            setData((d) => ({ ...d, location: { ...d.location, timezone: e.target.value } }))
          }
        >
          {[...new Set([place.timezone, ...Intl.supportedValuesOf('timeZone')])]
            .sort()
            .map((zone) => (
              <option key={zone}>{zone}</option>
            ))}
        </select>
      </label>
      <button className="button secondary" onClick={locate} disabled={locating}>
        <LocateFixed size={18} />
        {locating ? 'Mencari lokasi…' : 'Gunakan lokasi saya'}
      </button>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {place.name === 'Lokasi saya' && (
        <p className="tiny-source">
          GPS menentukan koordinat. Pilih zona waktu sesuai wilayah lokasi tersebut.
        </p>
      )}
      <p className="tiny-source">
        {place.latitude.toFixed(4)}, {place.longitude.toFixed(4)} · {place.timezone}
      </p>
    </Card>
  );
  if (feature === 'kiblat')
    return (
      <>
        <QiblaRoom place={place} bearing={kiblat.bearing} distance={kiblat.distance} />
        {locationControl}
        <ButtonLink href="/salat" secondary>
          Kembali ke jadwal salat
        </ButtonLink>
      </>
    );

  return (
    <PrayerExperience place={place} now={now} card={<PrayerWidget place={place} now={now} />}>
      <details className="location-disclosure">
        <summary>
          <MapPin size={18} />
          <span>
            <strong className="location-name">{place.name}</strong>
            <small className="location-zone">{place.timezone}</small>
          </span>
          <ChevronDown size={17} />
        </summary>
        {locationControl}
      </details>
      <div className="between calendar-day">
        <button className="icon-button" aria-label="Hari sebelumnya" onClick={() => moveDay(-1)}>
          <ChevronLeft size={20} />
        </button>
        <div>
          <strong>
            {new Intl.DateTimeFormat('id-ID', {
              timeZone: place.timezone,
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            }).format(times[3].time)}
          </strong>
          <small>{hijriDate(place, today ? now : times[3].time).label}</small>
        </div>
        <button className="icon-button" aria-label="Hari berikutnya" onClick={() => moveDay(1)}>
          <ChevronRight size={20} />
        </button>
      </div>
      {!today && (
        <button className="text-link" onClick={() => setSelectedDay(null)}>
          Kembali ke hari ini
        </button>
      )}
      <section className="prayer-list">
        {times.map((p) => {
          const status =
            p.time <= now
              ? 'passed'
              : nextTime && +p.time === +nextTime.time && p.name === nextTime.name
                ? 'next'
                : 'upcoming';
          const label = prayerLabel(p.name, p.time, place.timezone);
          const Icon = {
            Imsak: Moon,
            Subuh: Sunrise,
            Terbit: Sun,
            Zuhur: Sun,
            Asar: CloudSun,
            Magrib: Moon,
            Isya: Moon,
          }[p.name];
          const selected = reminders.prayers.includes(p.name);
          const sound = prayerSound(reminders, p.name);
          return (
            <div
              key={p.name}
              data-prayer={p.name}
              className={`prayer-row ${status}`}
              aria-current={status === 'next' ? 'time' : undefined}
            >
              <span className="prayer-row-symbol">
                <Icon size={22} aria-hidden="true" />
              </span>
              <div className="prayer-row-copy">
                <strong>{label}</strong>
                <small className={status === 'next' ? undefined : 'sr-only'}>
                  {status === 'next'
                    ? 'Berikutnya'
                    : status === 'passed'
                      ? 'Sudah lewat'
                      : 'Belum tiba'}
                </small>
              </div>
              <time dateTime={p.time.toISOString()}>{clockTime(p.time, place.timezone)}</time>
              <button
                className={`prayer-reminder-toggle ${selected ? 'is-selected' : ''}`}
                aria-label={`Pengingat ${label}`}
                aria-pressed={selected}
                onClick={() => {
                  toggleReminder(p.name);
                  if (!selected)
                    void unlockAlarm().catch(() =>
                      toast('Suara belum siap. Periksa pengaturan audio browser.'),
                    );
                  if (selected && alarmSnapshot().label === label) stopAlarm();
                  if (!selected && !reminders.enabled)
                    toast(
                      'Waktu dipilih. Aktifkan pengingat atau tambahkan ke kalender di panel pengingat.',
                    );
                  if (panel.current && !reminders.enabled) panel.current.open = true;
                }}
              >
                {selected && sound.tone !== 'silent' ? (
                  <Volume2 size={21} />
                ) : (
                  <VolumeX size={21} />
                )}
              </button>
              <button
                className="prayer-duration-button"
                aria-label={`Atur suara ${label}`}
                onClick={() => setSoundName(p.name)}
              >
                <svg viewBox="0 0 32 34" aria-hidden="true">
                  <path
                    d="M7 4 3 7M25 4l4 3M13 2h6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="16"
                    cy="19"
                    r="11"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  />
                  <text
                    x="16"
                    y="22.5"
                    textAnchor="middle"
                    fill="currentColor"
                    fontSize="10"
                    fontWeight="700"
                  >
                    {sound.duration || '∞'}
                  </text>
                </svg>
              </button>
            </div>
          );
        })}
      </section>
      <ReminderSettings panel={panel} date={times[3].time} />
      {soundName && (
        <SoundSettings
          key={soundName}
          name={soundName}
          date={times[3].time}
          onClose={() => setSoundName(null)}
        />
      )}
      <ButtonLink href="/kiblat" secondary>
        <Compass size={18} />
        Arah kiblat
      </ButtonLink>
      <ButtonLink href="/salat/bulanan" secondary>
        Lihat jadwal bulanan & imsak
      </ButtonLink>
      <details className="disclosure">
        <summary>Metode & pengingat salat</summary>
        <div className="disclosure-body">
          <p>
            Perhitungan Adhan: Subuh −20°, Isya −18°, Asar Syafi’i; tambahan 2 menit untuk waktu
            salat. Ini hasil perhitungan astronomis, bukan jadwal resmi Kemenag. Cocokkan dengan
            jadwal masjid setempat.
          </p>
          <p>
            Tanggal Hijriah memakai kalender sipil perhitungan (islamic-civil) dan dapat berbeda
            dari penetapan resmi. Hari berganti setelah Magrib; fase bulan merupakan ilustrasi dari
            tanggal Hijriah, bukan pengamatan astronomis. Berkas kalender mengikuti wilayah dan
            pengaturan pengingat.
          </p>
          <p>
            Pengingat kalender mengikuti salat dan jeda waktu pilihanmu. Impor berkas .ics ke Apple
            Calendar, Google Calendar, atau Outlook, lalu konfirmasikan izin pengingat di aplikasi
            kalender.
          </p>
        </div>
      </details>
    </PrayerExperience>
  );
}
