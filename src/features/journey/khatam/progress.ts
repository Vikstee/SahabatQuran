import index from './quran-index.json';
import type { AppData, KhatamCycle, KhatamData, KhatamSession } from '@/lib/types';

export const quranSurahs = index.surahs;
export const verseCount = 6236;
const offsets = quranSurahs.map((_, i) =>
  quranSurahs.slice(0, i).reduce((total, surah) => total + surah.words.length, 0),
);
export const weights = quranSurahs.flatMap((surah) => surah.words);
export const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
export function verseId(surah: number, ayah: number) {
  return Number.isInteger(surah) &&
    Number.isInteger(ayah) &&
    surah >= 1 &&
    surah <= 114 &&
    ayah >= 1 &&
    ayah <= quranSurahs[surah - 1].words.length
    ? offsets[surah - 1] + ayah
    : 0;
}
export function verseRef(id: number) {
  if (!isVerse(id)) throw new Error('Ayat tidak valid.');
  const i = offsets.findLastIndex((offset) => offset < id);
  return { surah: i + 1, ayah: id - offsets[i], name: quranSurahs[i].name };
}
export function partCount(id: number) {
  return Math.ceil((weights[id - 1] ?? 1) / 10);
}
export function activeCycle(data: Pick<AppData, 'khatam'>) {
  return data.khatam?.cycles.find((cycle) => cycle.id === data.khatam?.activeId);
}
export function coverage(cycle?: KhatamCycle) {
  return new Set(cycle?.sessions.flatMap((session) => session.verses) ?? []);
}
export function progress(cycle?: KhatamCycle) {
  const read = coverage(cycle);
  const weight = [...read].reduce((sum, id) => sum + weights[id - 1], 0);
  return {
    read,
    weight,
    fraction: weight / totalWeight,
    next: weights.findIndex((_, i) => !read.has(i + 1)) + 1,
  };
}
export const juzRanges = index.juzStarts.map(([surah, ayah], i, starts) => ({
  from: verseId(surah, ayah),
  to: i === 29 ? verseCount : verseId(starts[i + 1][0], starts[i + 1][1]) - 1,
}));
export function ranges(ids: number[]) {
  const result: { from: number; to: number }[] = [];
  for (const id of [...new Set(ids)].sort((a, b) => a - b)) {
    const last = result.at(-1);
    if (last && last.to + 1 === id) last.to = id;
    else result.push({ from: id, to: id });
  }
  return result;
}
export function rangeLabel(from: number, to = from) {
  const a = verseRef(from),
    b = verseRef(to);
  return a.surah === b.surah
    ? `${a.name} · ayat ${a.ayah}${to === from ? '' : `–${b.ayah}`}`
    : `${a.name} ${a.ayah} – ${b.name} ${b.ayah}`;
}
export function idsInRange(from: number, to: number) {
  if (!isVerse(from) || !isVerse(to) || to < from) throw new Error('Rentang ayat tidak valid.');
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}
export function beginCycle(
  data: AppData,
  targetDate: string | null,
  id: string,
  at = new Date().toISOString(),
): AppData {
  if (targetDate !== null && !isDay(targetDate)) throw new Error('Tanggal target tidak valid.');
  const current = activeCycle(data);
  if (current && !current.completedAt)
    throw new Error('Selesaikan perjalanan aktif sebelum memulai khatam berikutnya.');
  if ((data.khatam?.cycles.length ?? 0) >= 20)
    throw new Error('Batas 20 perjalanan tercapai. Simpan cadangan riwayatmu.');
  return {
    ...data,
    khatam: {
      version: 1,
      activeId: id,
      draft: null,
      cycles: [
        {
          id,
          startedAt: at,
          targetDate,
          completedAt: null,
          cursor: { verse: 1, part: 0 },
          sessions: [],
          visited: [],
        },
        ...(data.khatam?.cycles ?? []),
      ],
    },
  };
}
export function beginDraft(data: AppData, id: string, at = new Date().toISOString()): AppData {
  const cycle = activeCycle(data);
  if (!data.khatam || !cycle || cycle.completedAt || data.khatam.draft) return data;
  return {
    ...data,
    khatam: {
      ...data.khatam,
      draft: {
        id,
        cycleId: cycle.id,
        startedAt: at,
        activeSeconds: 0,
        paused: false,
        method: 'manual',
        detected: [],
        parts: {},
      },
    },
  };
}
export function saveSession(data: AppData, session: KhatamSession, fromDraft = false): AppData {
  const state = data.khatam,
    cycle = activeCycle(data);
  const verses = [...new Set(session.verses)].sort((a, b) => a - b);
  if (!state || !cycle || !verses.length || !verses.every(isVerse))
    throw new Error('Pilih bacaan yang sudah selesai.');
  if (cycle.sessions.some((row) => row.id === session.id)) return data;
  if (cycle.completedAt)
    throw new Error('Perjalanan ini sudah khatam. Mulai perjalanan berikutnya.');
  if (fromDraft && state.draft?.id !== session.id) return data;
  if (
    cycle.sessions.length >= 2000 ||
    state.cycles.reduce(
      (n, row) => n + row.sessions.reduce((s, item) => s + item.verses.length, 0),
      0,
    ) +
      verses.length >
      100000
  )
    throw new Error('Batas riwayat lokal tercapai. Unduh cadangan sebelum menambah sesi.');
  const updated = { ...cycle, sessions: [{ ...session, verses }, ...cycle.sessions] };
  if (coverage(updated).size === verseCount) updated.completedAt = session.at;
  return {
    ...data,
    khatam: {
      ...state,
      draft: fromDraft || updated.completedAt ? null : state.draft,
      cycles: state.cycles.map((row) => (row.id === cycle.id ? updated : row)),
    },
  };
}
export function removeSession(data: AppData, id: string): AppData {
  const state = data.khatam,
    cycle = activeCycle(data);
  if (!state || !cycle) return data;
  const updated = { ...cycle, sessions: cycle.sessions.filter((session) => session.id !== id) };
  if (coverage(updated).size < verseCount) updated.completedAt = null;
  return {
    ...data,
    khatam: { ...state, cycles: state.cycles.map((row) => (row.id === cycle.id ? updated : row)) },
  };
}

function isVerse(id: unknown): id is number {
  return Number.isInteger(id) && (id as number) >= 1 && (id as number) <= verseCount;
}
function isStamp(value: unknown) {
  return typeof value === 'string' && value.length <= 64 && Number.isFinite(Date.parse(value));
}
function isId(value: unknown) {
  return typeof value === 'string' && value.length > 0 && value.length <= 100;
}
function isDay(value: unknown) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    isStamp(value) &&
    new Date(value).toISOString().startsWith(value)
  );
}
function uniqueInts(
  value: unknown,
  maxLength: number,
  check: (n: number) => boolean,
): value is number[] {
  return (
    Array.isArray(value) &&
    value.length <= maxLength &&
    new Set(value).size === value.length &&
    value.every((n) => Number.isInteger(n) && check(n))
  );
}
export function validKhatam(value: unknown): value is KhatamData {
  if (!value || typeof value !== 'object') return false;
  const k = value as KhatamData;
  if (
    k.version !== 1 ||
    !isId(k.activeId) ||
    !Array.isArray(k.cycles) ||
    k.cycles.length < 1 ||
    k.cycles.length > 20 ||
    new Set(k.cycles.map((c) => c?.id)).size !== k.cycles.length
  )
    return false;
  let references = 0;
  for (const c of k.cycles) {
    if (
      !c ||
      !isId(c.id) ||
      !isStamp(c.startedAt) ||
      (c.targetDate !== null && !isDay(c.targetDate)) ||
      (c.completedAt !== null && !isStamp(c.completedAt)) ||
      !c.cursor ||
      !isVerse(c.cursor.verse) ||
      !Number.isInteger(c.cursor.part) ||
      c.cursor.part < 0 ||
      c.cursor.part >= partCount(c.cursor.verse) ||
      !uniqueInts(c.visited, 30, (n) => n >= 1 && n <= 30) ||
      !Array.isArray(c.sessions) ||
      c.sessions.length > 2000 ||
      new Set(c.sessions.map((s) => s?.id)).size !== c.sessions.length
    )
      return false;
    for (const s of c.sessions) {
      if (
        !s ||
        !isId(s.id) ||
        !isStamp(s.at) ||
        !['reader', 'manual', 'voice'].includes(s.source) ||
        !Number.isInteger(s.activeSeconds) ||
        s.activeSeconds < 0 ||
        s.activeSeconds > 360000 ||
        !uniqueInts(s.verses, verseCount, isVerse) ||
        !s.verses.length
      )
        return false;
      references += s.verses.length;
      if (references > 100000) return false;
    }
    if ((coverage(c).size === verseCount) !== (c.completedAt !== null)) return false;
  }
  if (!k.cycles.some((c) => c.id === k.activeId)) return false;
  const target = k.readingTarget;
  if (target !== undefined && target !== null) {
    if (
      !isId(target.id) ||
      target.cycleId !== k.activeId ||
      !['surahs', 'juz', 'verses'].includes(target.kind) ||
      !isVerse(target.from) ||
      !isVerse(target.to) ||
      target.to < target.from ||
      typeof target.label !== 'string' ||
      !target.label.trim() ||
      target.label.length > 160 ||
      (target.announcedAt !== null && !isStamp(target.announcedAt))
    )
      return false;
    if (target.kind === 'surahs') {
      const first = verseRef(target.from),
        last = verseRef(target.to);
      if (first.ayah !== 1 || last.ayah !== quranSurahs[last.surah - 1].words.length) return false;
    }
    if (
      target.kind === 'juz' &&
      (!juzRanges.some((range) => range.from === target.from) ||
        !juzRanges.some((range) => range.to === target.to))
    )
      return false;
  }
  if (k.draft === null) return true;
  if (k.cycles.find((cycle) => cycle.id === k.activeId)?.completedAt) return false;
  const d = k.draft;
  if (
    !d ||
    !isId(d.id) ||
    d.cycleId !== k.activeId ||
    !isStamp(d.startedAt) ||
    typeof d.paused !== 'boolean' ||
    (d.method !== undefined && !['manual', 'voice'].includes(d.method)) ||
    !Number.isInteger(d.activeSeconds) ||
    d.activeSeconds < 0 ||
    d.activeSeconds > 360000 ||
    !uniqueInts(d.detected, verseCount, isVerse) ||
    !d.parts ||
    typeof d.parts !== 'object' ||
    Array.isArray(d.parts) ||
    Object.keys(d.parts).length > verseCount
  )
    return false;
  return Object.entries(d.parts).every(
    ([id, parts]) =>
      isVerse(Number(id)) &&
      String(Number(id)) === id &&
      uniqueInts(parts, partCount(Number(id)), (n) => n >= 0 && n < partCount(Number(id))),
  );
}
