export const timedQaris: Record<string, number> = { '03': 3, '05': 7, '06': 97 };
export type VerseTiming = {
  ayah: number;
  from: number;
  to: number;
  words: [number, number, number][];
};
export type AudioTiming = { surah: number; url: string; verses: VerseTiming[] };

export function parseAudioTiming(value: unknown, surah: number, count: number): AudioTiming {
  const file = (value as { audio_file?: Record<string, unknown> })?.audio_file;
  if (
    !file ||
    file.chapter_id !== surah ||
    typeof file.audio_url !== 'string' ||
    !Array.isArray(file.timestamps)
  )
    throw new Error('Invalid recitation');
  const url = new URL(file.audio_url);
  if (
    url.protocol !== 'https:' ||
    !['download.quranicaudio.com', 'verses.quran.com'].includes(url.hostname)
  )
    throw new Error('Invalid audio source');
  const verses: VerseTiming[] = file.timestamps
    .map((row: Record<string, unknown>) => {
      const key = String(row.verse_key).split(':').map(Number);
      if (
        key[0] !== surah ||
        !Number.isInteger(key[1]) ||
        key[1] < 1 ||
        key[1] > count ||
        !Number.isFinite(row.timestamp_from) ||
        !Number.isFinite(row.timestamp_to) ||
        Number(row.timestamp_from) < 0 ||
        Number(row.timestamp_to) <= Number(row.timestamp_from)
      )
        throw new Error('Invalid verse timing');
      const words = (Array.isArray(row.segments) ? row.segments : []).filter(
        (part): part is [number, number, number] =>
          Array.isArray(part) &&
          part.length === 3 &&
          part.every(Number.isFinite) &&
          Number.isInteger(part[0]) &&
          part[0] > 0 &&
          part[1] >= 0 &&
          part[2] > part[1],
      );
      return {
        ayah: key[1],
        from: Number(row.timestamp_from),
        to: Number(row.timestamp_to),
        words,
      };
    })
    .sort((a, b) => a.ayah - b.ayah);
  if (
    verses.length !== count ||
    verses.some((verse, i) => verse.ayah !== i + 1 || (i > 0 && verse.from < verses[i - 1].from))
  )
    throw new Error('Incomplete verse timings');
  return { surah, url: url.href, verses };
}

export function audioCursor(timing: AudioTiming | null, seconds: number) {
  if (!timing || !Number.isFinite(seconds) || seconds < 0) return null;
  const ms = seconds * 1000;
  const verse = timing.verses.find((item) => ms >= item.from && ms < item.to);
  if (!verse) return null;
  const word = verse.words.find((item) => ms >= item[1] && ms < item[2]);
  return {
    ayah: verse.ayah,
    word: word?.[0] ?? null,
    wordCount: Math.max(0, ...verse.words.map((item) => item[0])),
    progress: word ? (ms - word[1]) / (word[2] - word[1]) : 0,
    completed: Math.max(0, ...verse.words.filter((item) => ms >= item[2]).map((item) => item[0])),
  };
}
