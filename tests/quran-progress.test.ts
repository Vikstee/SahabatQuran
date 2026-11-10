import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { freshData, validData } from '../src/lib/data';
import { recordReading, toggleMemorized } from '../src/features/quran/progress';
import { parseTajwid, type TajwidIndex, type TajwidSurah } from '../src/features/quran/tajwid';

test('reading resumes the last opened verse and keeps unique verses across revisits', () => {
  let data = freshData();
  for (const ayah of [2, 3, 2])
    data = recordReading(data, { surah: 1, ayah, name: 'Al-Fatihah' }, '2026-11-11T01:00:00Z');
  data = recordReading(data, { surah: 114, ayah: 1, name: 'An-Nas' });
  assert.equal(data.lastRead?.surah, 114);
  assert.equal(data.readingHistory?.length, 2);
  assert.deepEqual(data.readingHistory?.find((row) => row.surah === 1)?.ayahs, [2, 3]);
  assert.equal(data.readingHistory?.find((row) => row.surah === 1)?.ayah, 2);
  assert.equal(validData(data), true);
});
test('memorization toggles per verse without changing reading progress or bookmarks', () => {
  const verse = { surah: 1, ayah: 2, name: 'Al-Fatihah' };
  const data = recordReading(freshData(), verse);
  const memorized = toggleMemorized(data, verse);
  assert.equal(memorized.memorized?.length, 1);
  assert.deepEqual(memorized.lastRead, data.lastRead);
  assert.deepEqual(memorized.bookmarks, []);
  assert.equal(toggleMemorized(memorized, verse).memorized?.length, 0);
});
test('legacy backups remain valid and malformed history or full-duration tones are rejected', () => {
  assert.equal(validData(freshData()), true);
  for (const patch of [
    { readingHistory: null },
    { memorized: [{ surah: 115, ayah: 1, name: 'Invalid', updatedAt: new Date().toISOString() }] },
    {
      readingHistory: [{ surah: 1, ayah: 2, name: 'Al-Fatihah', updatedAt: 'invalid', ayahs: [2] }],
    },
    {
      practiceHistory: [
        {
          id: 'x',
          surah: 1,
          name: 'Al-Fatihah',
          mode: 'sambung',
          score: 7,
          total: 6,
          completedAt: new Date().toISOString(),
        },
      ],
    },
    {
      prayerReminders: {
        enabled: false,
        prayers: [],
        minutesBefore: 5,
        sounds: { Subuh: { tone: 'soft', duration: 0 } },
      },
    },
  ])
    assert.equal(validData({ ...freshData(), ...patch }), false);
  assert.equal(
    validData({
      ...freshData(),
      prayerReminders: {
        enabled: false,
        prayers: ['Subuh'],
        minutesBefore: 5,
        sounds: { Subuh: { tone: 'adhan', duration: 0 } },
      },
    }),
    true,
  );
});
test('tajwid parser preserves nested Arabic spans and refuses unknown or broken source tags', () => {
  const parsed = parseTajwid('وَلَا تَعْتَد[o[ُوٓ[s[اْ]‌ۚ]');
  assert.equal(parsed.map((segment) => segment.text).join(''), 'وَلَا تَعْتَدُوٓاْ‌ۚ');
  assert.deepEqual(
    parsed.filter((segment) => segment.rule).map((segment) => segment.rule),
    ['o', 's', 'o'],
  );
  for (const input of ['[z[ن]', '[n[ا', 'أَمْ [ٮٰ]هُ', '[n[ا]]'])
    assert.throws(() => parseTajwid(input));
});
test('local tajwid corpus covers 114 surahs with explicit fallback for the one malformed source verse', async () => {
  const index = JSON.parse(await readFile('public/data/tajwid/index.json', 'utf8')) as TajwidIndex;
  assert.deepEqual(index.missing, ['32:3']);
  let total = 0,
    annotated = 0;
  for (let number = 1; number <= 114; number++) {
    const data = JSON.parse(
      await readFile(`public/data/tajwid/${number}.json`, 'utf8'),
    ) as TajwidSurah;
    assert.equal(data.number, number);
    total += Object.keys(data.verses).length;
    for (const verse of Object.values(data.verses)) {
      if (!verse) continue;
      annotated++;
      assert.ok(verse.map((s) => s.text).join('').length > 0);
      assert.doesNotMatch(verse.map((s) => s.text).join(''), /[\[\]<>]/);
    }
  }
  assert.equal(total, 6236);
  assert.equal(annotated, 6235);
});
