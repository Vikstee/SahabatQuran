import type { ReadingTarget } from '@/lib/types';
import { idsInRange, juzRanges, quranSurahs, rangeLabel, verseId, verseRef } from './progress';

export type TargetRange = Pick<ReadingTarget, 'kind' | 'from' | 'to' | 'label'>;
export type TargetChoice = {
  kind: 'none' | ReadingTarget['kind'];
  fromSurah: number;
  fromAyah: number;
  toSurah: number;
  toAyah: number;
  fromJuz: number;
  count: number;
};
export function targetChoice(
  target: TargetRange | null | undefined,
  surah: number,
  ayah = 1,
): TargetChoice {
  const first = target ? verseRef(target.from) : { surah, ayah },
    last = target ? verseRef(target.to) : { surah, ayah };
  const fromJuz = juzRanges.findIndex(
    (range) => range.to >= (target?.from ?? verseId(surah, ayah)),
  );
  return {
    kind: target?.kind ?? 'none',
    fromSurah: first.surah,
    fromAyah: first.ayah,
    toSurah: last.surah,
    toAyah: last.ayah,
    fromJuz: fromJuz + 1,
    count:
      target?.kind === 'surahs'
        ? last.surah - first.surah + 1
        : target?.kind === 'juz'
          ? juzRanges.findIndex((range) => range.to === target.to) - fromJuz + 1
          : 1,
  };
}
export function targetRange(choice: TargetChoice): TargetRange | null {
  if (choice.kind === 'none') return null;
  if (choice.kind === 'verses') {
    const from = verseId(choice.fromSurah, choice.fromAyah),
      to = verseId(choice.toSurah, choice.toAyah);
    idsInRange(from, to);
    return { kind: 'verses', from, to, label: rangeLabel(from, to) };
  }
  const start = choice.kind === 'surahs' ? choice.fromSurah : choice.fromJuz,
    max = choice.kind === 'surahs' ? 114 : 30;
  if (
    !Number.isInteger(start) ||
    start < 1 ||
    start > max ||
    !Number.isInteger(choice.count) ||
    choice.count < 1 ||
    start + choice.count - 1 > max
  )
    throw new Error(
      `Pilih jumlah ${choice.kind === 'surahs' ? 'surah' : 'juz'} yang masih tersedia dari titik awal.`,
    );
  const end = start + choice.count - 1;
  const from = choice.kind === 'surahs' ? verseId(start, 1) : juzRanges[start - 1].from,
    to =
      choice.kind === 'surahs'
        ? verseId(end, quranSurahs[end - 1].words.length)
        : juzRanges[end - 1].to;
  return {
    kind: choice.kind,
    from,
    to,
    label:
      choice.kind === 'surahs'
        ? `${choice.count} surah · ${quranSurahs[start - 1].name}${end === start ? '' : ` – ${quranSurahs[end - 1].name}`}`
        : `${choice.count} juz · Juz ${start}${end === start ? '' : `–${end}`}`,
  };
}
export function targetProgress(
  target: Pick<TargetRange, 'from' | 'to'>,
  read: ReadonlySet<number>,
) {
  const total = target.to - target.from + 1;
  let done = 0;
  for (let id = target.from; id <= target.to; id++) if (read.has(id)) done++;
  return { done, total, complete: done === total };
}
export function completedSurahs(read: ReadonlySet<number>) {
  return quranSurahs.flatMap((surah, index) => {
    const from = verseId(index + 1, 1);
    for (let id = from; id < from + surah.words.length; id++) if (!read.has(id)) return [];
    return [index + 1];
  });
}
