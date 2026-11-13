import catalog from './studies.json';

const titles: Record<string, string> = {
  'tafsir-ilmi': 'Penciptaan jagad raya dalam Al-Qur’an dan sains',
  'al-fatihah': 'Mengapa Al-Fatihah menjadi surah pertama?',
  'ar-rahman': 'Mengenal Surah Ar-Rahman · MESRA 26',
  air: 'Mengulik makna air dalam Al-Qur’an dan sains',
  'al-waqiah': 'Mengenal Surah Al-Waqi’ah · MESRA 27',
  'al-hujurat': 'Mengenal Surah Al-Hujurat · MESRA 20',
  lebah: 'Keajaiban koloni lebah dalam Al-Qur’an dan sains',
  bencana: 'Bencana di Indonesia: takdir atau dosa yang disengaja?',
};
export const studies = catalog.map((video) => ({
  ...video,
  title: titles[video.id] ?? video.title,
  poster: `/assets/kajian/${video.id}.jpg`,
}));
export type Study = (typeof studies)[number];
export function filterStudies(query: string, category = 'Semua') {
  const term = query.trim().toLocaleLowerCase('id');
  return studies.filter(
    (video) =>
      (category === 'Semua' || video.category === category) &&
      `${video.title} ${video.channel} ${video.category}`.toLocaleLowerCase('id').includes(term),
  );
}
