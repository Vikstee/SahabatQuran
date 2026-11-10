import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  calendarDate,
  cities,
  clockTime,
  nextPrayer,
  prayerSchedule,
  qibla,
} from '../src/lib/prayer';
import { freshData, validData } from '../src/lib/data';
import { makeRounds } from '../src/features/quran/game-logic';
import type { Surah, SurahDetail } from '../src/lib/types';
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
  ])
    assert.equal(validData(value), false);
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
