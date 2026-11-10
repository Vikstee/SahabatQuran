import type { AppData, Bookmark } from '@/lib/types';

export function recordReading(
  data: AppData,
  verse: Bookmark,
  at = new Date().toISOString(),
): AppData {
  const previous = data.readingHistory?.find((row) => row.surah === verse.surah);
  const ayahs = [...new Set([...(previous?.ayahs ?? []), verse.ayah])].sort((a, b) => a - b);
  return {
    ...data,
    lastRead: verse,
    readingHistory: [
      { ...verse, updatedAt: at, ayahs },
      ...(data.readingHistory ?? []).filter((row) => row.surah !== verse.surah),
    ],
  };
}

export function toggleMemorized(
  data: AppData,
  verse: Bookmark,
  at = new Date().toISOString(),
): AppData {
  const previous = data.memorized ?? [];
  const exists = previous.some((row) => row.surah === verse.surah && row.ayah === verse.ayah);
  return {
    ...data,
    memorized: exists
      ? previous.filter((row) => row.surah !== verse.surah || row.ayah !== verse.ayah)
      : [{ ...verse, updatedAt: at }, ...previous],
  };
}
