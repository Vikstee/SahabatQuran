import type { SurahDetail } from '@/lib/types';
import type { AudioTrack } from './audio-provider';

export function readerVerseTracks(surah: SurahDetail): AudioTrack[] {
  return surah.ayat.map((ayah) => ({
    id: `verse-${surah.nomor}-${ayah.nomorAyat}`,
    surah: surah.nomor,
    verse: ayah.nomorAyat,
    name: surah.namaLatin,
    arabicName: surah.nama,
    meaning: surah.arti,
    audio: ayah.audio,
    followText: true,
  }));
}
