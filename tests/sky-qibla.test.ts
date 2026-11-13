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

test('the illustrated sun starts at Subuh, becomes the moon at Magrib and continues after Isya', () => {
  for (const place of [cities[0], cities[5], cities[7]]) {
    const schedule = prayerSchedule(place, new Date('2026-11-10T03:00:00Z'));
    const fajr = +schedule[0].time,
      sunset = +schedule[4].time,
      isya = +schedule[5].time;
    assert.equal(dayCycle(place, new Date(fajr - 1000)).body, 'moon');
    assert.equal(dayCycle(place, new Date(fajr)).body, 'sun');
    assert.equal(dayCycle(place, new Date(sunset - 1000)).body, 'sun');
    assert.equal(dayCycle(place, new Date(sunset)).body, 'moon');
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
  assert.ok(next.timeline.progress > first.timeline.progress);
  assert.deepEqual(next.timeline.prayers, first.timeline.prayers);
});

test('after Isya the lunar timeline leads to the following Subuh in WIB, WITA and WIT', () => {
  for (const place of [cities[0], cities[5], cities[7]]) {
    const today = prayerSchedule(place, new Date('2026-11-13T03:00:00Z'));
    const tomorrow = prayerSchedule(place, today[4].time, 1);
    const expected = [...today.filter((p) => p.name !== 'Terbit'), tomorrow[0]];
    let previous = -1;
    for (const instant of [+today[5].time, +today[5].time + 1000, +tomorrow[0].time - 1000]) {
      const sky = dayCycle(place, new Date(instant));
      assert.equal(sky.body, 'moon');
      assert.equal(sky.timeline.mode, 'night');
      assert.equal(sky.timeline.offset, 1);
      assert.deepEqual(sky.timeline.prayers, expected);
      assert.ok(sky.timeline.progress > previous);
      previous = sky.timeline.progress;
    }
    assert.ok(previous > 0.999);
    const dawn = dayCycle(place, tomorrow[0].time);
    assert.equal(dawn.timeline.mode, 'day');
    assert.equal(dawn.body, 'sun');
    assert.deepEqual(dawn.timeline.prayers, [
      ...tomorrow.filter((p) => p.name !== 'Terbit'),
      prayerSchedule(place, tomorrow[0].time, 1)[0],
    ]);
    assert.equal(dawn.timeline.progress, 0);
    const beforeIsya = dayCycle(place, new Date(+today[5].time - 1000));
    const atIsya = dayCycle(place, today[5].time);
    assert.deepEqual(beforeIsya.timeline.prayers, atIsya.timeline.prayers);
    assert.ok(atIsya.timeline.progress >= beforeIsya.timeline.progress);
    assert.ok(atIsya.timeline.progress - beforeIsya.timeline.progress < 0.0001);
    assert.equal(atIsya.timeline.progress, 0.8);
  }
});

test('the daily curve includes all five prayers through Isya and keeps the dusk moon at the right', () => {
  for (const place of [cities[0], cities[5], cities[7]]) {
    const schedule = prayerSchedule(place, new Date('2026-11-13T03:00:00Z'));
    let previous = -1;
    for (const instant of [
      +schedule[0].time,
      +schedule[1].time,
      +schedule[2].time,
      +schedule[3].time,
      +schedule[4].time,
      +schedule[5].time - 1000,
    ]) {
      const sky = dayCycle(place, new Date(instant));
      assert.equal(sky.timeline.mode, 'day');
      assert.deepEqual(sky.timeline.prayers, [
        ...schedule.filter((p) => p.name !== 'Terbit'),
        prayerSchedule(place, schedule[0].time, 1)[0],
      ]);
      assert.ok(sky.timeline.progress > previous);
      assert.equal(sky.timeline.offset, 0);
      previous = sky.timeline.progress;
    }
    const dusk = dayCycle(place, schedule[4].time);
    assert.equal(dusk.body, 'moon');
    assert.ok(dusk.timeline.progress > 0.65);
    assert.ok(previous > 0.799 && previous < 0.8);
    assert.equal(dayCycle(place, schedule[5].time).timeline.mode, 'night');
  }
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
