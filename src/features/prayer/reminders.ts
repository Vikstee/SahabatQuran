import { calendarDate, prayerSchedule, prayerScheduleForDate } from '@/lib/prayer';
import type { Place, PrayerAlertName, PrayerReminderSettings, PrayerSound } from '@/lib/types';

export const salatNames = ['Subuh', 'Zuhur', 'Asar', 'Magrib', 'Isya'] as const;
export const reminderNames = [
  'Imsak',
  'Subuh',
  'Terbit',
  'Zuhur',
  'Asar',
  'Magrib',
  'Isya',
] as const;
export function prayerLabel(name: PrayerAlertName, at?: Date, timezone?: string) {
  if (name === 'Terbit') return 'Syuruq';
  if (name === 'Zuhur' && at && timezone) {
    const { year, month, day } = calendarDate(at, timezone);
    if (new Date(Date.UTC(year, month - 1, day)).getUTCDay() === 5) return 'Salat Jumat';
  }
  return name;
}
export function withImsak(schedule: ReturnType<typeof prayerSchedule>) {
  return [{ name: 'Imsak' as const, time: new Date(+schedule[0].time - 10 * 60000) }, ...schedule];
}
export function nextPrayerAgenda(place: Place, now: Date) {
  return [0, 1]
    .flatMap((offset) => withImsak(prayerSchedule(place, now, offset)))
    .find((prayer) => prayer.time > now);
}
export function prayerSound(settings: PrayerReminderSettings, name: PrayerAlertName): PrayerSound {
  return (
    settings.sounds?.[name] ?? {
      tone: name === 'Imsak' || name === 'Terbit' ? 'soft' : 'adhan',
      duration: name === 'Imsak' ? 15 : name === 'Terbit' ? 5 : 0,
    }
  );
}
export const defaultReminders: PrayerReminderSettings = {
  enabled: false,
  prayers: [],
  minutesBefore: 5,
};

export function dueReminders(place: Place, settings: PrayerReminderSettings, now: Date) {
  if (!settings.enabled) return [];
  return [0, 1]
    .flatMap((offset) => withImsak(prayerSchedule(place, now, offset)))
    .filter((p) => settings.prayers.includes(p.name))
    .flatMap((p) => [
      {
        ...p,
        advance: settings.minutesBefore > 0,
        trigger: new Date(+p.time - settings.minutesBefore * 60000),
        key: `${place.latitude},${place.longitude}:${+p.time}:${settings.minutesBefore}`,
      },
      ...(settings.minutesBefore > 0 &&
      salatNames.includes(p.name as (typeof salatNames)[number]) &&
      prayerSound(settings, p.name).tone === 'adhan'
        ? [
            {
              ...p,
              advance: false,
              trigger: p.time,
              key: `${place.latitude},${place.longitude}:${+p.time}:adhan`,
            },
          ]
        : []),
    ])
    .filter((p) => +now >= +p.trigger && +now - +p.trigger < 60000);
}

export function prayerCalendar(
  place: Place,
  start: Date,
  days: number,
  settings: PrayerReminderSettings,
  onlySelected: boolean,
) {
  const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const escape = (text: string) =>
    text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&');
  const { year, month, day } = calendarDate(start, place.timezone);
  const events = Array.from({ length: days }, (_, i) =>
    withImsak(prayerScheduleForDate(place, year, month, day + i)),
  )
    .flat()
    .filter((p) => !onlySelected || settings.prayers.includes(p.name))
    .map((p) =>
      [
        'BEGIN:VEVENT',
        `UID:${+p.time}-${p.name}-${place.latitude}-${place.longitude}@sahabatquran.local`,
        `DTSTAMP:${stamp(new Date())}`,
        `DTSTART:${stamp(p.time)}`,
        `DTEND:${stamp(new Date(+p.time + 10 * 60000))}`,
        `SUMMARY:${p.name === 'Imsak' || p.name === 'Terbit' ? prayerLabel(p.name, p.time, place.timezone) : `Salat ${prayerLabel(p.name, p.time, place.timezone).replace(/^Salat /, '')}`}`,
        `DESCRIPTION:${escape(`Jadwal astronomis untuk ${place.name} (${place.timezone}). Sesuaikan dengan masjid setempat.`)}`,
        ...(settings.prayers.includes(p.name)
          ? [
              'BEGIN:VALARM',
              settings.minutesBefore ? `TRIGGER:-PT${settings.minutesBefore}M` : 'TRIGGER:PT0S',
              'ACTION:DISPLAY',
              `DESCRIPTION:Pengingat ${prayerLabel(p.name, p.time, place.timezone)}`,
              'END:VALARM',
            ]
          : []),
        'END:VEVENT',
      ].join('\r\n'),
    );
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SahabatQuran//Prayer//ID',
    'CALSCALE:GREGORIAN',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function downloadCalendar(content: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
