// Illustrative photo themes, not depictions of events or an interpretation of the surah.
export const surahThemes: [string, number[]][] = [
  ['surah-dawn.webp', [89, 93, 94, 113]],
  ['surah-sun.webp', [91, 103]],
  [
    'surah-night.webp',
    [17, 36, 37, 50, 51, 53, 67, 69, 70, 72, 73, 74, 75, 81, 82, 83, 84, 85, 86, 92, 97],
  ],
  ['surah-moon.webp', [54]],
  ['surah-forest.webp', [6, 14, 27, 35, 76, 80, 105]],
  ['mountains.jpg', [7, 15, 31, 52, 77, 78, 79, 88, 90, 99, 101]],
  [
    'arches.jpg',
    [
      1, 3, 4, 8, 9, 21, 23, 30, 33, 38, 40, 47, 48, 49, 58, 59, 60, 61, 63, 64, 65, 66, 71, 98,
      106,
    ],
  ],
  ['quran.jpg', [25, 32, 39, 41, 45, 68, 96, 102, 104, 107, 109, 111, 112, 114]],
  ['prayer-hall.webp', [22, 42, 62, 87, 108, 110]],
  ['surah-cave.webp', [18]],
  ['surah-desert.webp', [11, 20, 26, 28, 46, 100]],
  ['surah-sea.webp', [10, 34, 43, 55]],
  ['surah-olive.webp', [95]],
  ['surah-web.webp', [29]],
  ['surah-rain.webp', [13, 44]],
  ['surah-bee.webp', [16]],
  ['surah-palm.webp', [12, 19]],
  ['surah-grain.webp', [2, 5, 56]],
  ['surah-iron.webp', [57]],
  ['surah-lantern.webp', [24]],
];

export function surahArtwork(surah: number) {
  return `/assets/${surahThemes.find(([, surahs]) => surahs.includes(surah))?.[0] ?? 'quran.jpg'}`;
}
