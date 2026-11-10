import type { SurahDetail } from '@/lib/types';
export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function makeRounds(surah: SurahDetail, mode: 'sambung' | 'tebak') {
  const available = mode === 'sambung' ? surah.ayat.slice(0, -1) : surah.ayat;
  return shuffle(available)
    .slice(0, 10)
    .map((verse) => {
      const answer = mode === 'sambung' ? verse.nomorAyat + 1 : verse.nomorAyat;
      const distractors = shuffle(surah.ayat.filter((v) => v.nomorAyat !== answer))
        .slice(0, 3)
        .map((v) => v.nomorAyat);
      return { prompt: verse.nomorAyat, answer, options: shuffle([answer, ...distractors]) };
    });
}
