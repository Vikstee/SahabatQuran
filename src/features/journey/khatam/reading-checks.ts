import type { AppData } from '@/lib/types';
import { activeCycle, coverage, verseCount, verseId, verseRef } from './progress';

export function resumeReading(data: AppData) {
  const last = data.lastRead,
    cycle = activeCycle(data);
  if (!last || cycle?.completedAt) return null;
  if (!cycle) return last;
  const id = verseId(last.surah, last.ayah),
    read = coverage(cycle);
  if (!id) return null;
  if (!read.has(id)) return last;
  for (let next = id + 1; next <= verseCount; next++) if (!read.has(next)) return verseRef(next);
  for (let next = 1; next < id; next++) if (!read.has(next)) return verseRef(next);
  return null;
}

export function markRead(
  data: AppData,
  verse: number,
  checked: boolean,
  sessionId: string,
  source: 'manual' | 'voice',
  at = new Date().toISOString(),
): AppData {
  verseRef(verse);
  const cycle = activeCycle(data),
    state = data.khatam;
  if (!cycle || !state) return data;
  const already = coverage(cycle).has(verse);
  if (already === checked) return data;
  let sessions = cycle.sessions;
  if (checked) {
    if (
      state.cycles.reduce(
        (n, item) => n + item.sessions.reduce((total, session) => total + session.verses.length, 0),
        0,
      ) >= 100000
    )
      return data;
    const session = sessions.find((item) => item.id === sessionId);
    if (!session && sessions.length >= 2000) return data;
    sessions = session
      ? sessions.map((item) =>
          item.id === sessionId
            ? { ...item, verses: [...item.verses, verse].sort((a, b) => a - b) }
            : item,
        )
      : [{ id: sessionId, at, source, verses: [verse], activeSeconds: 0 }, ...sessions];
  } else
    sessions = sessions
      .map((item) => ({ ...item, verses: item.verses.filter((id) => id !== verse) }))
      .filter((item) => item.verses.length);
  const updated = {
    ...cycle,
    sessions,
    cursor: { verse, part: 0 },
    completedAt: null as string | null,
  };
  if (coverage(updated).size === verseCount) updated.completedAt = at;
  const ref = verseRef(verse);
  const draft =
    state.draft && !checked
      ? {
          ...state.draft,
          detected: state.draft.detected.filter((id) => id !== verse),
          parts: Object.fromEntries(
            Object.entries(state.draft.parts).filter(([id]) => Number(id) !== verse),
          ),
        }
      : state.draft;
  return {
    ...data,
    lastRead: { surah: ref.surah, ayah: ref.ayah, name: ref.name },
    khatam: {
      ...state,
      draft: updated.completedAt ? null : draft,
      cycles: state.cycles.map((item) => (item.id === cycle.id ? updated : item)),
    },
  };
}
export function resetReading(data: AppData): AppData {
  const cycle = activeCycle(data),
    state = data.khatam;
  if (!cycle || !state) return data;
  return {
    ...data,
    lastRead: { surah: 1, ayah: 1, name: 'Al-Fatihah' },
    khatam: {
      ...state,
      draft: null,
      readingTarget: null,
      cycles: state.cycles.map((item) =>
        item.id === cycle.id
          ? { ...item, sessions: [], visited: [], cursor: { verse: 1, part: 0 }, completedAt: null }
          : item,
      ),
    },
  };
}
