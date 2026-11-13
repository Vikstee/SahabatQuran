'use client';
import Link from 'next/link';
import { ArrowUpRight, Pause, Play } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import type { SurahDetail } from '@/lib/types';
import { audioTime, useAudio } from './audio-provider';
import { qaris } from './qari';
import { surahArtwork } from './surah-artwork';
import { SurahName } from './surah-name';
import { AudioSeek } from './audio-seek';
import { readerVerseTracks } from './reader-tracks';
export default function ReaderPlayer({ surah }: { surah: SurahDetail }) {
  const { data, setData } = useApp(),
    p = useAudio();
  const active = p.track?.surah === surah.nomor;
  const current = active ? p.position : 0,
    duration = active ? p.duration : 0;
  return (
    <section className="quran-player-widget" aria-label={`Pemutar murottal ${surah.namaLatin}`}>
      <div
        className="surah-backdrop"
        style={{ backgroundImage: `url('${surahArtwork(surah.nomor)}')` }}
        aria-hidden="true"
      />
      <div className="qp-top">
        <span>
          MUROTTAL <i />
        </span>
        <label>
          <span className="sr-only">Qari murottal</span>
          <select
            aria-label="Qari murottal"
            value={data.qari}
            onChange={(e) => setData((d) => ({ ...d, qari: e.target.value }))}
          >
            {qaris.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="qp-grid">
        <div className="qp-track">
          <span>
            {active && p.buffering
              ? 'MEMUAT AUDIO…'
              : active && p.track?.verse
                ? `AYAT ${p.track.verse}`
                : active && p.cursor
                  ? `AYAT ${p.cursor.ayah}${p.cursor.word ? ` · KATA ${p.cursor.word}` : ''}`
                  : 'SURAH LENGKAP'}
          </span>
          <h2>{surah.namaLatin}</h2>
          <p>
            {surah.jumlahAyat} ayat · {surah.tempatTurun}
          </p>
          <button
            className="qp-play"
            aria-label={active && p.playing ? 'Jeda murottal' : 'Putar murottal'}
            onClick={() => {
              if (active) p.toggle();
              else
                p.play({
                  id: `surah-${surah.nomor}`,
                  surah: surah.nomor,
                  name: surah.namaLatin,
                  arabicName: surah.nama,
                  meaning: surah.arti,
                  audio: surah.audioFull,
                  followText: true,
                  verses: readerVerseTracks(surah),
                });
            }}
          >
            {active && p.playing ? (
              <Pause size={15} fill="currentColor" />
            ) : (
              <Play size={15} fill="currentColor" />
            )}
            {active && p.playing ? 'Jeda' : 'Dengarkan'}
          </button>
        </div>
        <div className="qp-timeline">
          <SurahName name={surah.nama} className="qp-arabic-name" />
          <label className="sr-only" htmlFor="reader-audio-seek">
            Posisi murottal
          </label>
          <AudioSeek
            key={p.track?.id ?? surah.nomor}
            id="reader-audio-seek"
            position={current}
            duration={duration}
            disabled={!active || !duration}
            onSeek={p.seek}
          />
          <div className="qp-times">
            <span>{audioTime(current)}</span>
            <span>{duration ? audioTime(duration) : '—:—'}</span>
          </div>
          <Link prefetch={false} href="/quran/audio">
            Buka pemutar <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>
    </section>
  );
}
