import { prayerSchedule } from '@/lib/prayer';
import type { Place } from '@/lib/types';

export function hijriDate(place: Place, now: Date) {
  const sunset = prayerSchedule(place, now)[4].time;
  const date = new Date(+now + (now >= sunset ? 86400000 : 0));
  const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-civil-nu-latn', {
    timeZone: place.timezone,
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  });
  const parts = formatter.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';
  const day = Number(part('day'));
  const month = [
    'Muharam',
    'Safar',
    'Rabiulawal',
    'Rabiulakhir',
    'Jumadilawal',
    'Jumadilakhir',
    'Rajab',
    'Syakban',
    'Ramadan',
    'Syawal',
    'Zulkaidah',
    'Zulhijah',
  ][Number(part('month')) - 1];
  const year = part('year');
  return { day, month, year, label: `${day} ${month} ${year} H` };
}

export function lunarPhase(day: number) {
  // shortcut: calendar-day illustration, use ephemerides if observed lunar geometry is needed.
  const fraction = Math.max(0, Math.min(1, (day - 0.5) / 29.530588));
  const waxing = fraction <= 0.5;
  const terminator = Math.cos(2 * Math.PI * (waxing ? fraction : 1 - fraction));
  return {
    waxing,
    path: `M 0 -24 A 24 24 0 0 1 0 24 A ${Math.max(0.01, Math.abs(terminator) * 24)} 24 0 0 ${terminator >= 0 ? 0 : 1} 0 -24 Z`,
    label:
      day <= 6
        ? 'Sabit muda'
        : day <= 8
          ? 'Perbani awal'
          : day <= 13
            ? 'Cembung awal'
            : day <= 16
              ? 'Purnama'
              : day <= 21
                ? 'Cembung akhir'
                : day <= 23
                  ? 'Perbani akhir'
                  : day <= 28
                    ? 'Sabit tua'
                    : 'Bulan baru',
  };
}

export function MoonShape({ day, radius = 24 }: { day: number; radius?: number }) {
  const phase = lunarPhase(day);
  return (
    <g transform={`scale(${(phase.waxing ? radius : -radius) / 24} ${radius / 24})`}>
      <circle r="24" fill="#293650" stroke="#9bacc4" strokeWidth=".5" />
      <path d={phase.path} fill="#f2efdc" />
      <g fill="#627080" opacity=".15">
        <circle cx="9" cy="-9" r="4" />
        <circle cx="-7" cy="8" r="6" />
        <circle cx="11" cy="11" r="3" />
      </g>
    </g>
  );
}
