import { EQuran } from 'equran';
import { createClient } from '@supabase/supabase-js';
const provider = new EQuran({ timeout: 10000, cache: { ttl: 86400000, maxSize: 120 } });
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const db =
  url && key
    ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    : null;
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ parts?: string[] }> },
) {
  const { parts = [] } = await params;
  const [raw, detail] = parts;
  const id = raw === undefined ? undefined : Number(raw);
  if (
    parts.length > 2 ||
    (id !== undefined && (!/^\d+$/.test(raw) || !Number.isInteger(id) || id < 1 || id > 114)) ||
    (detail && detail !== 'tafsir')
  )
    return Response.json({ error: 'Nomor surah tidak valid.' }, { status: 400 });
  const headers = { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' };
  try {
    if (detail === 'tafsir')
      return Response.json(
        { data: await provider.getTafsir(id!), source: 'EQuran.id / Kemenag RI' },
        { headers },
      );
    if (db) {
      if (!id) {
        const { data, error } = await db.from('quran_surahs').select('*').order('number');
        if (!error && data?.length === 114)
          return Response.json(
            { data: data.map(mapSurah), source: 'Supabase / EQuran.id / Kemenag RI' },
            { headers },
          );
      } else {
        const [{ data: s, error }, { data: verses, error: ve }] = await Promise.all([
          db.from('quran_surahs').select('*').eq('number', id).maybeSingle(),
          db.from('quran_verses').select('*').eq('surah_number', id).order('number'),
        ]);
        if (!error && !ve && s && verses?.length === s.verse_count)
          return Response.json(
            {
              data: {
                ...mapSurah(s),
                ayat: verses.map((v) => ({
                  nomorAyat: v.number,
                  teksArab: v.arabic,
                  teksLatin: v.transliteration,
                  teksIndonesia: v.translation,
                  audio: v.audio,
                })),
              },
              source: 'Supabase / EQuran.id / Kemenag RI',
            },
            { headers },
          );
      }
    }
    const data = id ? await provider.getSurat(id) : await provider.getAllSurat();
    return Response.json({ data, source: 'EQuran.id / Kemenag RI' }, { headers });
  } catch {
    return Response.json(
      { error: 'Bacaan belum dapat dimuat. Periksa koneksi atau buka bacaan yang tersimpan.' },
      { status: 503 },
    );
  }
}
function mapSurah(s: Record<string, unknown>) {
  return {
    nomor: s.number,
    namaLatin: s.name,
    nama: s.arabic_name,
    arti: s.meaning,
    tempatTurun: s.revelation_place,
    jumlahAyat: s.verse_count,
    deskripsi: s.description,
    audioFull: s.audio,
  };
}
