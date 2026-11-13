import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshData, validData } from '../src/lib/data';
import {
  beginCycle,
  beginDraft,
  idsInRange,
  juzRanges,
  verseId,
} from '../src/features/journey/khatam/progress';
import {
  completedSurahs,
  targetChoice,
  targetProgress,
  targetRange,
} from '../src/features/journey/khatam/reading-target';
import { markRead, resetReading } from '../src/features/journey/khatam/reading-checks';

test('optional surah and juz targets cover every verse in the selected number of complete units', () => {
  const choice = targetChoice(null, 112);
  assert.equal(targetRange(choice), null);
  const surahs = targetRange({ ...choice, kind: 'surahs', count: 3 })!;
  assert.deepEqual([surahs.from, surahs.to], [verseId(112, 1), 6236]);
  assert.equal(targetChoice(surahs, 1).count, 3);
  const juz = targetRange({ ...choice, kind: 'juz', fromJuz: 29, count: 2 })!;
  assert.deepEqual([juz.from, juz.to], [juzRanges[28].from, 6236]);
  assert.equal(targetChoice(juz, 1).count, 2);
  assert.throws(() => targetRange({ ...choice, kind: 'surahs', count: 4 }));
  assert.throws(() => targetRange({ ...choice, kind: 'juz', fromJuz: 30, count: 2 }));
  assert.throws(() => targetRange({ ...choice, kind: 'surahs', count: 0 }));
  assert.throws(() => targetRange({ ...choice, kind: 'juz', count: 1.5 }));
});

test('verse ranges can cross surahs and reject reversed, empty or nonexistent ayahs', () => {
  const choice = {
    ...targetChoice(null, 1),
    kind: 'verses' as const,
    fromAyah: 6,
    toSurah: 2,
    toAyah: 2,
  };
  const target = targetRange(choice)!;
  assert.deepEqual([target.from, target.to], [6, 9]);
  assert.throws(() => targetRange({ ...choice, toSurah: 1, toAyah: 5 }));
  assert.throws(() => targetRange({ ...choice, fromAyah: 0 }));
  assert.throws(() => targetRange({ ...choice, fromAyah: 8 }));
});

test('targets and surah completion require full coverage, including gaps and undo', () => {
  const target = targetRange({ ...targetChoice(null, 1), kind: 'surahs' })!;
  const read = new Set([1, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(targetProgress(target, read), { done: 6, total: 7, complete: false });
  assert.deepEqual(completedSurahs(read), []);
  read.add(2);
  assert.equal(targetProgress(target, read).complete, true);
  assert.deepEqual(completedSurahs(read), [1]);
  read.delete(3);
  assert.equal(targetProgress(target, read).complete, false);
  const juz = targetRange({ ...targetChoice(null, 1), kind: 'juz', count: 2 })!;
  assert.equal(targetProgress(juz, new Set([juz.to])).complete, false);
  assert.equal(targetProgress(juz, new Set(idsInRange(juz.from, juz.to))).complete, true);
});

test('a completed reading target persists without ending the draft and reset removes it', () => {
  let data = beginDraft(beginCycle(freshData(), null, 'cycle'), 'reading');
  const range = targetRange({ ...targetChoice(null, 1), kind: 'verses', toAyah: 2 })!;
  data.khatam!.readingTarget = { ...range, id: 'goal', cycleId: 'cycle', announcedAt: null };
  for (const id of [1, 2]) data = markRead(data, id, true, 'reading', 'manual');
  data.khatam!.readingTarget!.announcedAt = new Date().toISOString();
  assert.equal(validData(data), true);
  assert.equal(data.khatam!.draft?.paused, false);
  data = markRead(data, 3, true, 'reading', 'voice');
  assert.equal(data.khatam!.cycles[0].sessions[0].verses.includes(3), true);
  assert.equal(validData(JSON.parse(JSON.stringify(data))), true);
  data = resetReading(data);
  assert.equal(data.khatam!.readingTarget, null);
  assert.equal(validData(data), true);
});

test('stored target validation accepts older data and rejects corrupt ranges or foreign cycles', () => {
  const data = beginCycle(freshData(), null, 'cycle');
  assert.equal(validData(data), true);
  const range = targetRange({ ...targetChoice(null, 1), kind: 'surahs' })!;
  const target = { ...range, id: 'goal', cycleId: 'cycle', announcedAt: null };
  const valid = { ...data, khatam: { ...data.khatam!, readingTarget: target } };
  assert.equal(validData(valid), true);
  for (const changes of [
    { cycleId: 'foreign' },
    { from: 0 },
    { to: 6237 },
    { from: 7, to: 1 },
    { from: 2 },
    { to: 6 },
    { label: '' },
    { announcedAt: 'bad-date' },
    { kind: 'other' },
    { kind: 'juz', from: 1, to: 7 },
  ])
    assert.equal(
      validData({ ...data, khatam: { ...data.khatam!, readingTarget: { ...target, ...changes } } }),
      false,
    );
});
