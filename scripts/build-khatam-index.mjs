import { readFile, writeFile, mkdir } from 'node:fs/promises';

// Public division metadata only. Quran text remains the existing local EQuran corpus.
const response = await fetch('https://api.alquran.cloud/v1/meta');
if (!response.ok) throw new Error(`Metadata request failed: ${response.status}`);
const { data } = await response.json();
if (data.juzs?.references?.length !== 30 || data.surahs?.references?.length !== 114)
  throw new Error('Unexpected Quran divisions');
const surahs = [];
for (let number = 1; number <= 114; number++) {
  const json = JSON.parse(await readFile(`public/data/surah-${number}.json`, 'utf8'));
  const surah = json.data ?? json;
  if (surah.ayat.length !== data.surahs.references[number - 1].numberOfAyahs)
    throw new Error(`Verse count mismatch: ${number}`);
  surahs.push({
    name: surah.namaLatin,
    words: surah.ayat.map((verse, index) => {
      if (verse.nomorAyat !== index + 1) throw new Error(`Unordered verse: ${number}`);
      return verse.teksArab.split(/\s+/u).filter((word) => /\p{Letter}/u.test(word)).length || 1;
    }),
  });
}
if (surahs.reduce((sum, row) => sum + row.words.length, 0) !== 6236)
  throw new Error('Incomplete Quran corpus');
const index = {
  version: 1,
  source: 'https://api.alquran.cloud/v1/meta',
  textSource: 'Existing EQuran.id/Kemenag local corpus',
  surahs,
  juzStarts: data.juzs.references.map(({ surah, ayah }) => [surah, ayah]),
};
await mkdir('src/features/journey/khatam', { recursive: true });
await writeFile('src/features/journey/khatam/quran-index.json', JSON.stringify(index) + '\n');
console.log('Built local index: 114 surahs, 6236 verses, 30 juz. Quran text unchanged.');
