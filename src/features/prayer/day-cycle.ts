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
  const evening = time < sunrise ? prayerSchedule(place, now, -1) : today;
  const morning = time >= sunset ? prayerSchedule(place, now, 1) : today;
  const start = moon ? +evening[4].time : sunrise;
  const end = moon ? +morning[1].time : sunset;
  const nightCurve = phase === 'night';
  const curveStart = nightCurve ? +evening[4].time : fajr;
  const curveEnd = nightCurve ? +morning[0].time : isya;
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
      prayers: nightCurve
        ? [evening[4], evening[5], morning[0]]
        : today.filter((p) => p.name !== 'Terbit'),
      progress: Math.max(0, Math.min(1, (time - curveStart) / (curveEnd - curveStart))),
    },
  };
}
