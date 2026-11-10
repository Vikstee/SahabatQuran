// Illustrative photo themes, not depictions of events or an interpretation of the surah.
const themes: [string, number[]][] = [
  ['surah-dawn.webp', [89, 91, 93, 94, 103, 113]],
  [
    'surah-night.webp',
    [17, 36, 37, 44, 50, 51, 53, 54, 67, 70, 72, 73, 74, 75, 81, 82, 83, 84, 85, 86, 92, 97],
  ],
  ['surah-forest.webp', [2, 6, 13, 16, 27, 29, 35, 55, 76, 95, 105]],
  ['mountains.jpg', [7, 15, 18, 46, 52, 77, 78, 79, 88, 90, 99, 101]],
  [
    'arches.jpg',
    [
      1, 3, 4, 5, 8, 9, 10, 11, 12, 14, 19, 20, 21, 22, 24, 26, 28, 30, 33, 34, 38, 40, 47, 48, 49,
      57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 71, 98, 106,
    ],
  ],
];

export function surahArtwork(surah: number) {
  return `/assets/${themes.find(([, surahs]) => surahs.includes(surah))?.[0] ?? 'quran.jpg'}`;
}
