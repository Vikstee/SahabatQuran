import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  calendarDate,
  cities,
  clockTime,
  nextPrayer,
  prayerSchedule,
  prayerScheduleForDate,
  prayerStatus,
  provinceTimezone,
  sameLocalDay,
  qibla,
} from '../src/lib/prayer';
import { freshData, validData } from '../src/lib/data';
import { makeRounds } from '../src/features/quran/game-logic';
import type { Surah, SurahDetail } from '../src/lib/types';
import { surahArtwork, surahThemes } from '../src/features/quran/surah-artwork';
import { courseStep } from '../src/features/journey/progress';
test('complete corpus contains 114 ordered surahs and 6236 ordered, nonempty verses', () => {
  const list: Surah[] = JSON.parse(readFileSync('public/data/surahs.json', 'utf8'));
  assert.equal(list.length, 114);
  let total = 0;
  list.forEach((s, i) => {
    assert.equal(s.nomor, i + 1);
    const detail: SurahDetail = JSON.parse(
      readFileSync(`public/data/surah-${s.nomor}.json`, 'utf8'),
    );
    assert.equal(detail.ayat.length, s.jumlahAyat);
    detail.ayat.forEach((v, n) => {
      assert.equal(v.nomorAyat, n + 1);
      assert.match(v.teksArab, /[\u0600-\u06ff]/);
      assert.ok(v.teksIndonesia.trim());
      assert.ok(Object.values(v.audio).every((url) => url.startsWith('https://')));
    });
    total += detail.ayat.length;
  });
  assert.equal(total, 6236);
});
test('calendar follows selected place rather than UTC or device date', () => {
  const instant = new Date('2026-11-10T17:30:00Z');
  assert.deepEqual(calendarDate(instant, 'Asia/Jakarta'), { year: 2026, month: 11, day: 11 });
  assert.deepEqual(calendarDate(instant, 'America/New_York'), { year: 2026, month: 11, day: 10 });
});
test('monthly dates are calculated from the selected calendar day without a UTC shortcut', () => {
  const place = {
    name: 'Honolulu',
    latitude: 21.3069,
    longitude: -157.8583,
    timezone: 'Pacific/Honolulu',
  };
  const schedule = prayerScheduleForDate(place, 2026, 11, 1);
  schedule.forEach((p) =>
    assert.deepEqual(calendarDate(p.time, place.timezone), { year: 2026, month: 11, day: 1 }),
  );
});
test('prayer times remain ordered across Indonesian cities and future years', () => {
  for (const city of cities)
    for (const year of [2026, 2027, 2036, 2099])
      for (const month of [0, 5, 11]) {
        const now = new Date(Date.UTC(year, month, 15, 3));
        const times = prayerSchedule(city, now);
        assert.equal(times.length, 6);
        times.forEach((t, i) => {
          assert.ok(Number.isFinite(+t.time));
          if (i) assert.ok(t.time > times[i - 1].time);
          assert.match(clockTime(t.time, city.timezone), /^\d{2}:\d{2}$/);
        });
      }
});
test('after Isya, next prayer is Subuh of the next local day', () => {
  const city = cities[0],
    now = new Date('2026-11-10T16:30:00Z');
  const next = nextPrayer(city, now);
  assert.equal(next.name, 'Subuh');
  assert.ok(next.time > now);
  assert.deepEqual(calendarDate(next.time, city.timezone), { year: 2026, month: 11, day: 11 });
  assert.equal(sameLocalDay(now, next.time, city.timezone), false);
  const today = prayerSchedule(city, now);
  assert.ok(today.every((p) => prayerStatus(p.time, now, next.time) === 'passed'));
  assert.equal(prayerStatus(next.time, now, next.time), 'next');
});
test('highlight changes at each prayer boundary in WIB, WITA and WIT', () => {
  for (const city of [cities[0], cities[5], cities[7]]) {
    const times = prayerSchedule(city, new Date('2026-11-10T03:00:00Z'));
    for (const time of times.filter((p) => p.name !== 'Terbit')) {
      const before = new Date(+time.time - 1000);
      const after = new Date(+time.time + 1000);
      assert.equal(+nextPrayer(city, before).time, +time.time);
      assert.equal(prayerStatus(time.time, before, nextPrayer(city, before).time), 'next');
      assert.equal(prayerStatus(time.time, after, nextPrayer(city, after).time), 'passed');
      assert.ok(+nextPrayer(city, after).time > +time.time);
    }
  }
});
test('province highlights use the province zone even if the device is elsewhere', () => {
  assert.equal(provinceTimezone('Jawa Barat'), 'Asia/Jakarta');
  for (const province of ['Bali', 'Kalimantan Timur', 'Sulawesi Selatan'])
    assert.equal(provinceTimezone(province), 'Asia/Makassar');
  for (const province of ['Papua Barat', 'Maluku Utara'])
    assert.equal(provinceTimezone(province), 'Asia/Jayapura');
  const instant = new Date('2026-11-10T16:30:00Z');
  assert.equal(calendarDate(instant, provinceTimezone('DKI Jakarta')).day, 10);
  assert.equal(calendarDate(instant, provinceTimezone('Bali')).day, 11);
});
test('journey resumes the first unfinished step instead of a fixed second step', () => {
  assert.equal(courseStep('keteguhan', []), 1);
  assert.equal(courseStep('keteguhan', ['keteguhan:read']), 2);
  assert.equal(courseStep('keteguhan', ['keteguhan:read', 'keteguhan:quiz']), 3);
  assert.equal(courseStep('keteguhan', ['keteguhan']), 4);
  assert.equal(courseStep('kebijaksanaan', ['keteguhan:quiz']), 1);
});
test('every surah has a local photo and different themes have different backgrounds', () => {
  for (let surah = 1; surah <= 114; surah++) assert.ok(existsSync(`public${surahArtwork(surah)}`));
  assert.equal(new Set([1, 18, 55, 67, 89, 112].map(surahArtwork)).size, 6);
  const assigned = surahThemes.flatMap(([, surahs]) => surahs).sort((a, b) => a - b);
  assert.deepEqual(
    assigned,
    Array.from({ length: 114 }, (_, i) => i + 1),
  );
  assert.equal(new Set(Array.from({ length: 114 }, (_, i) => surahArtwork(i + 1))).size, 20);
  for (const [surah, theme] of [
    [16, 'bee'],
    [18, 'cave'],
    [24, 'lantern'],
    [29, 'web'],
    [54, 'moon'],
    [57, 'iron'],
    [91, 'sun'],
    [95, 'olive'],
  ] as const)
    assert.equal(surahArtwork(surah), `/assets/surah-${theme}.webp`);
});
test('sunrise is excluded from the next obligatory prayer', () => {
  const city = cities[0],
    times = prayerSchedule(city, new Date('2026-11-10T03:00:00Z'));
  const now = new Date(+times[0].time + 60000);
  assert.equal(nextPrayer(city, now).name, 'Zuhur');
});
test('Jakarta qibla agrees with supplied design bearing and distance', () => {
  const value = qibla(cities[0]);
  assert.ok(Math.abs(value.bearing - 295.1) < 0.2);
  assert.ok(Math.abs(value.distance - 7917) < 5);
});
test('invalid backup data is rejected and validation never accepts malformed nested records', () => {
  assert.ok(validData(freshData()));
  for (const value of [
    null,
    {},
    { ...freshData(), bookmarks: [null] },
    { ...freshData(), entries: [null] },
    {
      ...freshData(),
      location: { latitude: NaN, longitude: 0, timezone: 'invalid', name: 'test' },
    },
    { ...freshData(), messages: [{ text: 'forged' }] },
    { ...freshData(), qari: '99' },
    {
      ...freshData(),
      prayerReminders: { enabled: true, prayers: ['Subuh', 'Subuh'], minutesBefore: 5 },
    },
    { ...freshData(), prayerReminders: { enabled: true, prayers: ['Dhuha'], minutesBefore: 5 } },
    { ...freshData(), prayerReminders: { enabled: true, prayers: ['Subuh'], minutesBefore: -5 } },
  ])
    assert.equal(validData(value), false);
});
test('backup accepts optional reminder sounds and rejects malformed tone maps', () => {
  const reminder = { enabled: true, prayers: ['Imsak', 'Terbit'], minutesBefore: 0 };
  assert.ok(
    validData({
      ...freshData(),
      prayerReminders: { ...reminder, sounds: { Imsak: { tone: 'chime', duration: 15 } } },
    }),
  );
  for (const sounds of [
    null,
    [],
    { Dhuha: { tone: 'bell', duration: 20 } },
    { Subuh: null },
    { Subuh: { tone: 'unknown', duration: 20 } },
    { Subuh: { tone: 'soft', duration: 3600 } },
  ])
    assert.equal(validData({ ...freshData(), prayerReminders: { ...reminder, sounds } }), false);
});
test('games provide unique questions and choices with exactly one canonical answer', () => {
  const surah: SurahDetail = JSON.parse(readFileSync('public/data/surah-1.json', 'utf8'));
  for (const mode of ['sambung', 'tebak'] as const)
    for (let i = 0; i < 20; i++) {
      const rounds = makeRounds(surah, mode);
      assert.equal(rounds.length, mode === 'sambung' ? 6 : 7);
      assert.equal(new Set(rounds.map((r) => r.prompt)).size, rounds.length);
      for (const round of rounds) {
        assert.equal(new Set(round.options).size, 4);
        assert.equal(round.options.filter((n) => n === round.answer).length, 1);
        assert.equal(round.answer, mode === 'sambung' ? round.prompt + 1 : round.prompt);
        assert.ok(round.options.every((n) => n >= 1 && n <= 7));
      }
    }
});
