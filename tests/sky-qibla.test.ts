import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cities, prayerSchedule } from '../src/lib/prayer';
import { dayCycle } from '../src/features/prayer/day-cycle';
import { hijriDate, lunarPhase } from '../src/features/prayer/lunar';
import {
  compassHeading,
  headingDifference,
  normalizeHeading,
} from '../src/features/prayer/qibla-heading';

test('sun and moon follow the local sunrise/sunset interval and continue moving after Isya', () => {
  for (const place of [cities[0], cities[5], cities[7]]) {
    const schedule = prayerSchedule(place, new Date('2026-11-10T03:00:00Z'));
    const sunrise = +schedule[1].time,
      sunset = +schedule[4].time,
      isya = +schedule[5].time;
    assert.equal(dayCycle(place, new Date(sunrise - 1000)).body, 'moon');
    assert.equal(dayCycle(place, new Date(sunrise + 1000)).body, 'sun');
    assert.equal(dayCycle(place, new Date(sunset + 1000)).phase, 'dusk');
    const first = dayCycle(place, new Date(isya + 1000)),
      later = dayCycle(place, new Date(isya + 1800000));
    assert.equal(first.body, 'moon');
    assert.equal(first.phase, 'night');
    assert.ok(first.progress > 0 && later.progress > first.progress && later.progress < 1);
  }
});
test('the night trajectory does not reset at local midnight', () => {
  const first = dayCycle(cities[0], new Date('2026-11-10T16:59:00Z'));
  const next = dayCycle(cities[0], new Date('2026-11-10T17:01:00Z'));
  assert.equal(first.phase, 'night');
  assert.equal(next.phase, 'night');
  assert.ok(next.progress > first.progress && next.progress - first.progress < 0.01);
});
test('Hijri date changes at local Magrib and stays consistent across midnight in WIB, WITA and WIT', () => {
  assert.equal(
    hijriDate(cities[0], new Date('2026-11-10T14:00:00Z')).label,
    '30 Jumadilawal 1448 H',
  );
  for (const place of [cities[0], cities[5], cities[7]]) {
    const sunset = prayerSchedule(place, new Date('2026-11-10T03:00:00Z'))[4].time;
    const before = hijriDate(place, new Date(+sunset - 1000));
    const after = hijriDate(place, sunset);
    assert.notEqual(before.label, after.label);
    assert.equal(after.label, hijriDate(place, new Date(+sunset + 10 * 3600000)).label);
    assert.ok(after.day >= 1 && after.day <= 30 && after.month && after.year);
  }
});
test('lunar illustration progresses through waxing, full and waning phases without invalid geometry', () => {
  assert.equal(lunarPhase(1).label, 'Sabit muda');
  assert.equal(lunarPhase(8).label, 'Perbani awal');
  assert.equal(lunarPhase(15).label, 'Purnama');
  assert.equal(lunarPhase(22).label, 'Perbani akhir');
  assert.equal(lunarPhase(28).label, 'Sabit tua');
  assert.equal(lunarPhase(30).label, 'Bulan baru');
  assert.equal(lunarPhase(8).waxing, true);
  assert.equal(lunarPhase(22).waxing, false);
  assert.notEqual(lunarPhase(1).path, lunarPhase(15).path);
  for (let day = 1; day <= 30; day++) assert.doesNotMatch(lunarPhase(day).path, /NaN|Infinity/);
});
test('compass accepts absolute or calibrated vendor readings and uses the shortest rotation across north', () => {
  const event = { alpha: 64.9, beta: 90, gamma: 0, absolute: true };
  assert.ok(Math.abs(compassHeading(event)! - 295.1) < 0.001);
  assert.equal(compassHeading({ ...event, absolute: false }), null);
  assert.equal(compassHeading({ ...event, alpha: NaN }), null);
  assert.equal(
    compassHeading({ ...event, webkitCompassHeading: 295.1, webkitCompassAccuracy: 5 }),
    295.1,
  );
  assert.equal(
    compassHeading({ ...event, webkitCompassHeading: 295.1, webkitCompassAccuracy: -1 }),
    null,
  );
  assert.equal(headingDifference(1, 359), 2);
  assert.equal(headingDifference(359, 1), -2);
  assert.equal(headingDifference(10, 1080), 10);
  assert.equal(normalizeHeading(-10), 350);
});
