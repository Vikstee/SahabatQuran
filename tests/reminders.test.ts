import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cities, prayerSchedule } from '../src/lib/prayer';
import {
  dueReminders,
  prayerCalendar,
  withImsak,
  prayerSound,
} from '../src/features/prayer/reminders';
import type { PrayerReminderSettings } from '../src/lib/types';

test('reminders honor per-prayer selection, lead time, region and a one-minute delivery window', () => {
  const settings: PrayerReminderSettings = { enabled: true, prayers: ['Subuh'], minutesBefore: 10 };
  for (const place of [cities[0], cities[5], cities[7]]) {
    const fajr = prayerSchedule(place, new Date('2026-11-10T00:00:00Z'))[0].time;
    const trigger = +fajr - 10 * 60000;
    assert.equal(dueReminders(place, settings, new Date(trigger - 1)).length, 0);
    const due = dueReminders(place, settings, new Date(trigger + 1000));
    assert.equal(due.length, 1);
    assert.equal(due[0].name, 'Subuh');
    assert.equal(dueReminders(place, settings, new Date(trigger + 60000)).length, 0);
    assert.equal(dueReminders(place, { ...settings, enabled: false }, new Date(trigger)).length, 0);
    assert.equal(
      dueReminders(place, { ...settings, prayers: ['Isya'] }, new Date(trigger)).length,
      0,
    );
  }
});
test('30-day calendar contains only selected times and individual alarms', () => {
  const settings: PrayerReminderSettings = {
    enabled: false,
    prayers: ['Subuh', 'Isya'],
    minutesBefore: 5,
  };
  const place = { ...cities[0], name: 'Test, place;\nSUMMARY:forged' };
  const calendar = prayerCalendar(place, new Date('2026-11-10T03:00:00Z'), 30, settings, true);
  assert.equal(calendar.match(/BEGIN:VEVENT/g)?.length, 60);
  assert.equal(calendar.match(/BEGIN:VALARM/g)?.length, 60);
  assert.equal(calendar.match(/TRIGGER:-PT5M/g)?.length, 60);
  assert.equal(new Set([...calendar.matchAll(/UID:(.+)/g)].map((m) => m[1])).size, 60);
  assert.ok(!calendar.includes('Salat Terbit'));
  assert.ok(!calendar.includes('\nSUMMARY:forged'));
  const today = prayerCalendar(cities[0], new Date('2026-11-10T03:00:00Z'), 1, settings, false);
  assert.equal(today.match(/BEGIN:VEVENT/g)?.length, 7);
  assert.equal(today.match(/BEGIN:VALARM/g)?.length, 2);
});
test('Imsak and Syuruq are opt-in alerts, with Imsak ten minutes before Subuh', () => {
  const place = cities[0],
    date = new Date('2026-11-10T00:00:00Z');
  const schedule = withImsak(prayerSchedule(place, date));
  assert.equal(schedule.length, 7);
  assert.equal(+schedule[1].time - +schedule[0].time, 10 * 60000);
  for (const index of [0, 2]) {
    const prayer = schedule[index];
    const settings: PrayerReminderSettings = {
      enabled: true,
      prayers: [prayer.name],
      minutesBefore: 0,
    };
    assert.deepEqual(
      dueReminders(place, settings, prayer.time).map((p) => p.name),
      [prayer.name],
    );
    assert.equal(dueReminders(place, { ...settings, prayers: ['Zuhur'] }, prayer.time).length, 0);
    const calendar = prayerCalendar(place, date, 1, settings, true);
    assert.equal(calendar.match(/BEGIN:VEVENT/g)?.length, 1);
    assert.ok(calendar.includes(`SUMMARY:${index === 0 ? 'Imsak' : 'Syuruq'}`));
  }
  const settings: PrayerReminderSettings = {
    enabled: false,
    prayers: [],
    minutesBefore: 5,
    sounds: { Subuh: { tone: 'bell', duration: 30 } },
  };
  assert.deepEqual(prayerSound(settings, 'Subuh'), { tone: 'bell', duration: 30 });
  assert.equal(prayerSound(settings, 'Terbit').duration, 5);
});
