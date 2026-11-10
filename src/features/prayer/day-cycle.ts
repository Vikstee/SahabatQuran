import { prayerSchedule } from '@/lib/prayer';
import type { Place } from '@/lib/types';

export function dayCycle(place: Place, now: Date) {
  const today = prayerSchedule(place, now);
  const [fajr, sunrise, noon, asr, sunset, isya] = today.map((p) => +p.time);
  const time = +now;
  const phase =
    time < fajr
      ? 'night'
      : time < sunrise
        ? 'dawn'
        : time < noon
          ? 'morning'
          : time < asr
            ? 'day'
            : time < sunset
              ? 'afternoon'
              : time < isya
                ? 'dusk'
                : 'night';
  const moon = time < sunrise || time >= sunset;
  const start = moon
    ? time >= sunset
      ? sunset
      : +prayerSchedule(place, now, -1)[4].time
    : sunrise;
  const end = moon ? (time >= sunset ? +prayerSchedule(place, now, 1)[1].time : sunrise) : sunset;
  return {
    phase,
    body: moon ? 'moon' : 'sun',
    label: {
      night: 'Malam',
      dawn: 'Fajar',
      morning: 'Pagi',
      day: 'Siang',
      afternoon: 'Sore',
      dusk: 'Senja',
    }[phase],
    progress: Math.max(0, Math.min(1, (time - start) / (end - start))),
  };
}
