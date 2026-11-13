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
  const moon = time < fajr || time >= sunset;
  const cycle = time < fajr ? prayerSchedule(place, now, -1) : today;
  const following = time < fajr ? today : prayerSchedule(place, now, 1);
  const start = moon ? +cycle[4].time : fajr;
  const end = moon ? +following[0].time : sunset;
  const nightCurve = phase === 'night';
  const curveStart = nightCurve ? +cycle[5].time : fajr;
  const curveEnd = nightCurve ? +following[0].time : isya;
  const interval = Math.max(0, Math.min(1, (time - curveStart) / (curveEnd - curveStart)));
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
    timeline: {
      mode: nightCurve ? 'night' : 'day',
      prayers: [...cycle.filter((p) => p.name !== 'Terbit'), following[0]],
      offset: nightCurve ? 1 : 0,
      // Reserve the last fifth of this arc for Isya through the following Subuh.
      progress: nightCurve ? 0.8 + interval * 0.2 : interval * 0.8,
    },
  };
}
