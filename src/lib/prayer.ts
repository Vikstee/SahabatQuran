import { Coordinates, CalculationParameters, PrayerTimes, Qibla, Madhab } from 'adhan';
import type { Place } from './types';

export const cities: Place[] = [
  { name: 'Jakarta', latitude: -6.1754, longitude: 106.8272, timezone: 'Asia/Jakarta' },
  { name: 'Bandung', latitude: -6.9175, longitude: 107.6191, timezone: 'Asia/Jakarta' },
  { name: 'Surabaya', latitude: -7.2575, longitude: 112.7521, timezone: 'Asia/Jakarta' },
  { name: 'Yogyakarta', latitude: -7.7956, longitude: 110.3695, timezone: 'Asia/Jakarta' },
  { name: 'Medan', latitude: 3.5952, longitude: 98.6722, timezone: 'Asia/Jakarta' },
  { name: 'Makassar', latitude: -5.1477, longitude: 119.4327, timezone: 'Asia/Makassar' },
  { name: 'Denpasar', latitude: -8.65, longitude: 115.2167, timezone: 'Asia/Makassar' },
  { name: 'Jayapura', latitude: -2.5916, longitude: 140.669, timezone: 'Asia/Jayapura' },
];
export const defaultPlace = cities[0];
export const prayerNames = ['Subuh', 'Terbit', 'Zuhur', 'Asar', 'Magrib', 'Isya'] as const;
export function calendarDate(now: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const value = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: value('year'), month: value('month'), day: value('day') };
}
export function prayerSchedule(place: Place, now = new Date(), dayOffset = 0) {
  const { year, month, day } = calendarDate(now, place.timezone);
  return prayerScheduleForDate(place, year, month, day + dayOffset);
}
export function prayerScheduleForDate(place: Place, year: number, month: number, day: number) {
  // Adhan reads calendar components in the runtime zone; the returned instants are UTC.
  const date = new Date(year, month - 1, day, 12);
  const parameters = new CalculationParameters('Other', 20, 18);
  parameters.madhab = Madhab.Shafi;
  parameters.adjustments = { fajr: 2, sunrise: 0, dhuhr: 2, asr: 2, maghrib: 2, isha: 2 };
  const times = new PrayerTimes(new Coordinates(place.latitude, place.longitude), date, parameters);
  return [times.fajr, times.sunrise, times.dhuhr, times.asr, times.maghrib, times.isha].map(
    (time, index) => ({ name: prayerNames[index], time }),
  );
}
export function nextPrayer(place: Place, now: Date) {
  const today = prayerSchedule(place, now);
  return today.find((p) => p.name !== 'Terbit' && p.time > now) ?? prayerSchedule(place, now, 1)[0];
}
export function sameLocalDay(a: Date, b: Date, timezone: string) {
  const first = calendarDate(a, timezone),
    second = calendarDate(b, timezone);
  return first.year === second.year && first.month === second.month && first.day === second.day;
}
export function prayerStatus(time: Date, now: Date, next: Date) {
  if (+time === +next) return 'next';
  return time <= now ? 'passed' : 'upcoming';
}
export function provinceTimezone(province: string) {
  if (/^(Papua|Maluku)/.test(province)) return 'Asia/Jayapura';
  if (/^(Bali|Nusa Tenggara|Sulawesi|Gorontalo|Kalimantan (Selatan|Timur|Utara))/.test(province))
    return 'Asia/Makassar';
  return 'Asia/Jakarta';
}
export function clockTime(date: Date, timezone: string) {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .format(date)
    .replace('.', ':');
}
export function countdown(target: Date, now: Date) {
  const seconds = Math.max(0, Math.ceil((+target - +now) / 1000));
  return `${Math.floor(seconds / 3600)} j ${Math.floor((seconds % 3600) / 60)} m ${String(seconds % 60).padStart(2, '0')} d`;
}
export function qibla(place: Place) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((21.422487 - place.latitude) * rad) / 2) ** 2 +
    Math.cos(place.latitude * rad) *
      Math.cos(21.422487 * rad) *
      Math.sin(((39.826206 - place.longitude) * rad) / 2) ** 2;
  return {
    bearing: Qibla(new Coordinates(place.latitude, place.longitude)),
    distance: 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, a))),
  };
}
