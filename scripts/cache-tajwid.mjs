import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { parseTajwid } from '../src/features/quran/tajwid.ts';
const source = 'https://api.alquran.cloud/v1/quran/quran-tajweed';
const data = process.argv.includes('--cached')
  ? JSON.parse(await readFile('artifacts/tajwid-source/quran.json', 'utf8'))
  : (await (await fetch(source, { signal: AbortSignal.timeout(30000) })).json()).data;
const surahs = JSON.parse(await readFile('public/data/surahs.json', 'utf8'));
if (data.surahs.length !== 114) throw new Error('Incomplete tajwid corpus');
await mkdir('public/data/tajwid', { recursive: true });
const index = { source, missing: [], surahs: {} };
let count = 0;
for (const s of data.surahs) {
  if (s.ayahs.length !== surahs[s.number - 1].jumlahAyat) throw new Error('Verse count mismatch');
  const verses = {},
    rules = {};
  for (const [i, a] of s.ayahs.entries()) {
    if (a.numberInSurah !== i + 1) throw new Error('Verse ordering mismatch');
    count++;
    try {
      const segments = parseTajwid(a.text);
      verses[a.numberInSurah] = segments;
      for (const rule of new Set(segments.map((s) => s.rule).filter(Boolean)))
        rules[rule] = (rules[rule] ?? 0) + 1;
    } catch {
      verses[a.numberInSurah] = null;
      index.missing.push(`${s.number}:${a.numberInSurah}`);
    }
  }
  index.surahs[s.number] = rules;
  await writeFile(
    `public/data/tajwid/${s.number}.json`,
    JSON.stringify({ number: s.number, verses }) + '\n',
  );
}
if (count !== 6236) throw new Error('Incomplete verses');
await writeFile('public/data/tajwid/index.json', JSON.stringify(index) + '\n');
console.log({
  surahs: 114,
  verses: count,
  annotated: count - index.missing.length,
  unavailable: index.missing,
});
