import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshData, validData } from '../src/lib/data';
import {
  activeCycle,
  beginCycle,
  beginDraft,
  coverage,
  idsInRange,
  juzRanges,
  progress,
  quranSurahs,
  ranges,
  removeSession,
  saveSession,
  validKhatam,
  verseCount,
  verseId,
  verseRef,
  weights,
} from '../src/features/journey/khatam/progress';
import {
  canWalk,
  cityAccess,
  cityCenter,
  regionRadius,
  standingCity,
  walk,
} from '../src/features/journey/khatam/exploration';
import { locations } from '../src/features/journey/khatam/locations';
const at = '2026-11-13T03:00:00.000Z';
const start = () => beginCycle(freshData(), null, 'cycle-1', at);
const session = (id: string, verses: number[]) => ({
  id,
  at,
  source: 'manual' as const,
  verses,
  activeSeconds: 0,
});

test('all 30 visual themes refer to real passages within their assigned juz', () => {
  assert.equal(locations.length, 30);
  assert.equal(new Set(locations.map((location) => location.scene)).size, 30);
  locations.forEach((location, index) => {
    assert.ok(
      verseId(location.surah, location.ayah) >= juzRanges[index].from,
      `Juz ${index + 1} starts before its reference`,
    );
    assert.ok(
      verseId(location.surah, location.through) <= juzRanges[index].to,
      `Juz ${index + 1} ends after its reference`,
    );
    assert.ok(location.through >= location.ayah);
  });
});

test('cities open only after complete preceding juz, and close again when confirmation is removed', () => {
  let data = start();
  const open = () => cityAccess(coverage(activeCycle(data))).filter((city) => city.open).length;
  assert.equal(open(), 1);
  data = saveSession(data, session('later-juz', idsInRange(juzRanges[1].from, juzRanges[1].to)));
  assert.equal(open(), 1);
  data = saveSession(data, session('almost-first', idsInRange(2, juzRanges[0].to)));
  assert.equal(open(), 1);
  data = saveSession(data, session('missing-verse', [1]));
  assert.equal(open(), 3);
  data = removeSession(data, 'missing-verse');
  assert.equal(open(), 1);
});

test('walking follows the open landscape and connecting route without changing reading data', () => {
  const data = start(),
    before = JSON.stringify(data),
    center = cityCenter(0);
  let position = { ...center };
  for (let i = 0; i < 400; i++) position = walk(position, 1, 0, 0.04, 1);
  assert.equal(standingCity(position, 1), 0);
  assert.ok(Math.hypot(position.x - center.x, position.z - center.z) <= regionRadius);
  assert.equal(canWalk(cityCenter(1), 1), false);
  assert.equal(canWalk(cityCenter(1), 2), true);
  position = { ...center };
  const nextCenter = cityCenter(1),
    direction = { x: nextCenter.x - center.x, z: nextCenter.z - center.z };
  const length = Math.hypot(direction.x, direction.z);
  for (let i = 0; i < Math.round(length / 0.18); i++)
    position = walk(position, direction.x / length, direction.z / length, 0.04, 2);
  assert.equal(standingCity(position, 2), 1);
  const diagonal = walk(center, 1, 1, 0.04, 1);
  assert.ok(Math.abs(Math.hypot(diagonal.x - center.x, diagonal.z - center.z) - 0.18) < 1e-8);
  assert.deepEqual(walk(center, NaN, 0, 10, 1), center);
  assert.equal(JSON.stringify(data), before);
});

test('khatam metadata covers the existing corpus and all 30 consecutive juz exactly once', () => {
  assert.equal(quranSurahs.length, 114);
  assert.equal(weights.length, verseCount);
  assert.ok(weights.every((weight) => Number.isInteger(weight) && weight > 0));
  assert.equal(verseId(2, 142), juzRanges[1].from);
  assert.equal(verseId(78, 1), juzRanges[29].from);
  assert.equal(verseId(1, 8), 0);
  assert.equal(verseId(114, 7), 0);
  assert.deepEqual(
    juzRanges.flatMap(({ from, to }) => idsInRange(from, to)),
    idsInRange(1, 6236),
  );
  for (let id = 1; id <= 6236; id++) {
    const ref = verseRef(id);
    assert.equal(verseId(ref.surah, ref.ayah), id);
  }
});
test('opened verses and last-read anchors never implicitly award khatam coverage', () => {
  const data = start();
  data.lastRead = { surah: 2, ayah: 50, name: 'Al-Baqarah' };
  data.readingHistory = [{ ...data.lastRead, updatedAt: at, ayahs: [1, 50] }];
  assert.equal(coverage(activeCycle(data)).size, 0);
  assert.equal(validData(data), true);
});
test('confirmation preserves skipped gaps and re-reading does not duplicate coverage', () => {
  let data = saveSession(start(), session('a', [1, 2, 3, 50]));
  assert.deepEqual(ranges([...coverage(activeCycle(data))]), [
    { from: 1, to: 3 },
    { from: 50, to: 50 },
  ]);
  assert.equal(progress(activeCycle(data)).next, 4);
  const fraction = progress(activeCycle(data)).fraction;
  data = saveSession(data, session('b', [1, 2, 3]));
  assert.equal(coverage(activeCycle(data)).size, 4);
  assert.equal(progress(activeCycle(data)).fraction, fraction);
  data = removeSession(data, 'a');
  assert.deepEqual([...coverage(activeCycle(data))], [1, 2, 3]);
  assert.equal(validData(data), true);
});
test('all verses, not the final verse alone, complete a cycle; the next cycle preserves history', () => {
  const lastOnly = saveSession(start(), session('last', [6236]));
  assert.equal(activeCycle(lastOnly)!.completedAt, null);
  const all = saveSession(start(), session('all', idsInRange(1, 6236)));
  assert.equal(progress(activeCycle(all)).fraction, 1);
  assert.equal(activeCycle(all)!.completedAt, at);
  assert.equal(saveSession(all, session('all', idsInRange(1, 6236))), all);
  assert.equal(validData(all), true);
  const next = beginCycle(all, '2026-12-13', 'cycle-2', at);
  assert.equal(next.khatam!.cycles.length, 2);
  assert.equal(coverage(activeCycle(next)).size, 0);
  assert.equal(coverage(next.khatam!.cycles[1]).size, 6236);
  assert.equal(validData(next), true);
  assert.equal(activeCycle(removeSession(all, 'all'))!.completedAt, null);
});
test('legacy backups remain valid and malformed khatam cycles/drafts are refused', () => {
  assert.equal(validData(freshData()), true);
  assert.equal(validKhatam(null), false);
  const base = beginDraft(start(), 'draft', at).khatam!;
  for (const patch of [
    { activeId: 'missing' },
    { cycles: [null] },
    { cycles: [{ ...base.cycles[0], completedAt: at }] },
    { cycles: [{ ...base.cycles[0], cursor: { verse: 6237, part: 0 } }] },
    { cycles: [{ ...base.cycles[0], targetDate: '2026-02-31' }] },
    { cycles: [{ ...base.cycles[0], sessions: [session('bad', [1, 1])] }] },
    { draft: { ...base.draft, cycleId: 'wrong' } },
    { draft: { ...base.draft, parts: { 1: [500] } } },
    { draft: { ...base.draft, detected: [6237] } },
    { draft: { ...base.draft, method: 'unsupported' } },
  ])
    assert.equal(validData({ ...freshData(), khatam: { ...base, ...patch } }), false);
  assert.throws(() => idsInRange(0, 1));
  assert.throws(() => idsInRange(50, 2));
});
