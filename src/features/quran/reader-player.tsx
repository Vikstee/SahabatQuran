'use client';
import Link from 'next/link';
import { ArrowUpRight, Pause, Play } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import type { SurahDetail } from '@/lib/types';
import { audioTime, useAudio } from './audio-provider';
import { qaris } from './qari';
export default function ReaderPlayer({ surah }: { surah: SurahDetail }) {
  const { data, setData } = useApp(),
    p = useAudio();
  const active = p.track?.surah === surah.nomor;
  const progress = active && p.duration ? Math.min(1, p.position / p.duration) : 0;
  const current = active ? p.position : 0,
    duration = active ? p.duration : 0;
  return (
    <section className="quran-player-widget" aria-label={`Pemutar murottal ${surah.namaLatin}`}>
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
          <span>{active && p.track?.verse ? `AYAT ${p.track.verse}` : 'SURAH LENGKAP'}</span>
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
          <div className={`qp-wave ${active && p.playing ? 'is-playing' : ''}`} aria-hidden="true">
            {Array.from({ length: 31 }, (_, i) => (
              <span
                key={i}
                style={{
                  height: `${13 + Math.sin(i * 0.6) ** 2 * 27 + Math.sin(i * 1.8) ** 2 * 18}px`,
                  opacity: i / 31 <= progress ? 1 : 0.4,
                }}
              />
            ))}
          </div>
          <label className="sr-only" htmlFor="reader-audio-seek">
            Posisi murottal
          </label>
          <input
            id="reader-audio-seek"
            type="range"
            min={0}
            max={duration || 1}
            value={current}
            step={1}
            disabled={!active || !duration}
            onChange={(e) => p.seek(Number(e.target.value))}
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
