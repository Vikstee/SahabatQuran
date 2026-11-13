import { NextRequest, NextResponse } from 'next/server';
import { parseAudioTiming, timedQaris } from '@/features/quran/audio-timing';
import index from '@/features/journey/khatam/quran-index.json';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ surah: string }> },
) {
  const id = Number((await params).surah);
  const qari = request.nextUrl.searchParams.get('qari') ?? '';
  if (!Number.isInteger(id) || id < 1 || id > 114 || !Object.hasOwn(timedQaris, qari))
    return NextResponse.json({ error: 'Jadwal audio tidak tersedia.' }, { status: 400 });
  try {
    const response = await fetch(
      `https://api.quran.com/api/v4/chapter_recitations/${timedQaris[qari]}/${id}?segments=true`,
      { next: { revalidate: 86400 }, signal: AbortSignal.timeout(10000) },
    );
    if (!response.ok) throw new Error('Audio timing unavailable');
    const data = parseAudioTiming(await response.json(), id, index.surahs[id - 1].words.length);
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' },
    });
  } catch {
    return NextResponse.json({ error: 'Waktu bacaan belum tersedia.' }, { status: 502 });
  }
}
