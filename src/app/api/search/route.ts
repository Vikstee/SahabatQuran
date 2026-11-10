import { createClient } from '@supabase/supabase-js';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { SurahDetail } from '@/lib/types';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const db =
  url && key
    ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    : null;
type Hit = { surah: number; ayah: number; name: string; arabic: string; translation: string };
let corpus: Hit[] | undefined;
async function localCorpus() {
  if (corpus) return corpus;
  const all = await Promise.all(
    Array.from({ length: 114 }, async (_, i) => {
      const s: SurahDetail = JSON.parse(
        await readFile(path.join(process.cwd(), 'public', 'data', `surah-${i + 1}.json`), 'utf8'),
      );
      return s.ayat.map((v) => ({
        surah: s.nomor,
        ayah: v.nomorAyat,
        name: s.namaLatin,
        arabic: v.teksArab,
        translation: v.teksIndonesia,
      }));
    }),
  );
  corpus = all.flat();
  return corpus;
}
const stopwords = new Set([
  'ayat',
  'tentang',
  'bagaimana',
  'mengapa',
  'adalah',
  'dalam',
  'dengan',
  'untuk',
  'yang',
  'saya',
  'apa',
  'dan',
  'dari',
  'cara',
  'quran',
  'allah',
]);
export async function POST(request: Request) {
  let query: string;
  try {
    if (Number(request.headers.get('content-length') ?? 0) > 2000) throw new Error();
    const json = await request.json();
    if (typeof json.query !== 'string' || json.query.trim().length < 3 || json.query.length > 200)
      throw new Error();
    query = json.query.trim();
  } catch {
    return Response.json({ error: 'Tulis pertanyaan antara 3–200 karakter.' }, { status: 400 });
  }
  let references: { surah: number; ayah: number }[] = [],
    mode = 'semantic';
  try {
    const response = await fetch('https://equran.id/api/vector', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cari: query, batas: 5, tipe: ['ayat', 'tafsir'], skorMin: 0.5 }),
      signal: AbortSignal.timeout(10000),
      next: { revalidate: 300 },
    });
    if (!response.ok) throw new Error();
    const json = await response.json();
    if (!Array.isArray(json.hasil)) throw new Error();
    references = json.hasil
      .map((h: { data?: Record<string, unknown> }) => ({
        surah: Number(h.data?.id_surat),
        ayah: Number(h.data?.nomor_ayat),
      }))
      .filter(
        (r: { surah: number; ayah: number }) =>
          Number.isInteger(r.surah) &&
          r.surah >= 1 &&
          r.surah <= 114 &&
          Number.isInteger(r.ayah) &&
          r.ayah >= 1 &&
          r.ayah <= 286,
      );
  } catch {
    mode = 'keyword';
  }
  try {
    const all = await localCorpus();
    const unique = [...new Map(references.map((r) => [`${r.surah}:${r.ayah}`, r])).values()];
    let results = unique
      .map((r) => all.find((v) => v.surah === r.surah && v.ayah === r.ayah))
      .filter((v): v is Hit => !!v);
    if (!results.length) {
      mode = 'keyword';
      const words = query
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !stopwords.has(w));
      if (words.length) {
        results = all
          .map((v) => ({
            v,
            score: words.reduce(
              (sum, w) => sum + (v.translation.toLowerCase().includes(w) ? 1 : 0),
              0,
            ),
          }))
          .filter((x) => x.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 5)
          .map((x) => x.v);
      }
    }
    return Response.json(
      { results, mode, source: 'Ayat diverifikasi terhadap korpus EQuran.id / Kemenag RI' },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    if (db) {
      const words = query
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !stopwords.has(w));
      const word = words[0]?.replace(/[%_\\]/g, '');
      if (word) {
        const { data, error } = await db
          .from('quran_verses')
          .select('surah_number,number,arabic,translation')
          .ilike('translation', `%${word}%`)
          .limit(5);
        if (!error)
          return Response.json({
            results: data.map((v) => ({
              surah: v.surah_number,
              ayah: v.number,
              name: `Surah ${v.surah_number}`,
              arabic: v.arabic,
              translation: v.translation,
            })),
            mode: 'keyword',
            source: 'Supabase / EQuran.id / Kemenag RI',
          });
      }
    }
    return Response.json(
      { error: 'Rujukan belum dapat dicari. Coba lagi saat koneksi tersedia.' },
      { status: 503 },
    );
  }
}
