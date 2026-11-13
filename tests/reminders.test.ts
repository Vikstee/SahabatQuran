import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cities, prayerSchedule } from '../src/lib/prayer';
import {
  dueReminders,
  prayerCalendar,
  withImsak,
  prayerSound,
  prayerLabel,
  nextPrayerAgenda,
} from '../src/features/prayer/reminders';
import type { PrayerReminderSettings } from '../src/lib/types';

test('next agenda is anchored to now, rather than the browsed future date', () => {
  for (const place of [cities[0], cities[5], cities[7]]) {
    const now = new Date('2026-11-10T16:54:00Z');
    const agenda = nextPrayerAgenda(place, now)!;
    assert.ok(+agenda.time > +now);
    const future = withImsak(prayerSchedule(place, now, 3));
    assert.equal(
      future.some((p) => +p.time === +agenda.time && p.name === agenda.name),
      false,
    );
    const after = nextPrayerAgenda(place, agenda.time)!;
    assert.ok(+after.time > +agenda.time);
  }
});

test('Friday labels follow the selected timezone and calendar exports avoid duplicated Salat', () => {
  const boundary = new Date('2026-11-12T16:30:00Z');
  assert.equal(prayerLabel('Zuhur', boundary, 'Asia/Jayapura'), 'Salat Jumat');
  assert.equal(prayerLabel('Zuhur', boundary, 'Asia/Jakarta'), 'Zuhur');
  assert.equal(
    prayerLabel('Zuhur', new Date('2026-11-13T05:00:00Z'), 'Asia/Jakarta'),
    'Salat Jumat',
  );
  assert.equal(prayerLabel('Zuhur', new Date('2026-11-14T05:00:00Z'), 'Asia/Jakarta'), 'Zuhur');
  const calendar = prayerCalendar(
    cities[0],
    new Date('2026-11-13T00:00:00Z'),
    1,
    { enabled: false, prayers: [], minutesBefore: 0 },
    false,
  );
  assert.ok(calendar.includes('SUMMARY:Salat Jumat'));
  assert.ok(!calendar.includes('Salat Salat'));
});

test('recorded azan has its own actual-time trigger after an advance reminder', () => {
  const now = new Date('2026-11-10T00:00:00Z'),
    place = cities[0];
  const settings: PrayerReminderSettings = { enabled: true, prayers: ['Subuh'], minutesBefore: 5 };
  const fajr = prayerSchedule(place, now)[0].time;
  assert.deepEqual(prayerSound(settings, 'Subuh'), { tone: 'adhan', duration: 0 });
  const early = dueReminders(place, settings, new Date(+fajr - 5 * 60000 + 1000));
  const actual = dueReminders(place, settings, fajr);
  assert.equal(early.length, 1);
  assert.equal(early[0].advance, true);
  assert.equal(actual.length, 1);
  assert.equal(actual[0].advance, false);
  assert.notEqual(early[0].key, actual[0].key);
  assert.equal(dueReminders(place, { ...settings, minutesBefore: 0 }, fajr).length, 1);
  assert.equal(
    dueReminders(place, { ...settings, sounds: { Subuh: { tone: 'bell', duration: 5 } } }, fajr)
      .length,
    0,
  );
});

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
