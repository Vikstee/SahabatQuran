'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Headphones,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { ButtonLink, ErrorMessage, Loading } from '@/components/ui';
import type { Surah } from '@/lib/types';
import { useQuran } from './use-quran';
import { audioTime, useAudio, type AudioTrack } from './audio-provider';
import { qaris } from './qari';
export default function AudioPlayer() {
  const { data: settings, setData } = useApp(),
    p = useAudio();
  const { data: list, error } = useQuran<Surah[]>();
  const [query, setQuery] = useState('');
  if (!list) return error ? <ErrorMessage>{error}</ErrorMessage> : <Loading />;
  const queue: AudioTrack[] = list.map((s) => ({
    id: `surah-${s.nomor}`,
    surah: s.nomor,
    name: s.namaLatin,
    arabicName: s.nama,
    meaning: s.arti,
    audio: s.audioFull,
  }));
  const selected = p.track ?? queue[0];
  return (
    <>
      <div className="page-intro">
        <span className="eyebrow">RUANG MUROTTAL</span>
        <h1>
          Dengarkan ayat.
          <br />
          Tenangkan hati.
        </h1>
      </div>
      <div className="audio-layout">
        <section className="full-player">
          <div className="album-cover">
            <span className="album-brand">
              Sahabat Qur’an <Headphones size={18} />
            </span>
            <span className="album-name" lang="ar" dir="rtl">
              {selected.arabicName}
            </span>
            <div className="album-footer">
              <span>MUROTTAL AL-QUR’AN</span>
              <span>{String(selected.surah).padStart(3, '0')}</span>
            </div>
          </div>
          <div className="player-title">
            <span className="eyebrow">{p.playing ? 'SEDANG DIPUTAR' : 'PILIHAN BACAAN'}</span>
            <h2>
              {selected.name}
              {selected.verse ? ` · ayat ${selected.verse}` : ''}
            </h2>
            <p>{selected.meaning}</p>
          </div>
          <label className="web-field">
            Qari
            <select
              value={settings.qari}
              onChange={(e) => setData((d) => ({ ...d, qari: e.target.value }))}
            >
              {qaris.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <div className="player-transport">
            <button
              className={`transport-sub ${p.shuffle ? 'selected' : ''}`}
              aria-label="Acak antrean"
              aria-pressed={p.shuffle}
              onClick={() => p.setShuffle(!p.shuffle)}
            >
              <Shuffle size={20} />
            </button>
            <button aria-label="Surah sebelumnya" onClick={p.previous} disabled={!p.track}>
              <SkipBack size={23} />
            </button>
            <button
              className="transport-play"
              aria-label={p.playing ? 'Jeda audio' : 'Putar audio'}
              onClick={() => {
                if (p.track) p.toggle();
                else p.play(selected, queue);
              }}
            >
              {p.playing ? (
                <Pause size={29} fill="currentColor" />
              ) : (
                <Play size={29} fill="currentColor" />
              )}
            </button>
            <button aria-label="Surah berikutnya" onClick={p.next} disabled={!p.track}>
              <SkipForward size={23} />
            </button>
            <button
              className={`transport-sub ${p.repeat !== 'off' ? 'selected' : ''}`}
              aria-label={`Ulangi: ${p.repeat === 'off' ? 'mati' : p.repeat === 'one' ? 'satu audio' : 'semua'}`}
              onClick={() =>
                p.setRepeat(p.repeat === 'off' ? 'all' : p.repeat === 'all' ? 'one' : 'off')
              }
            >
              {p.repeat === 'one' ? <Repeat1 size={20} /> : <Repeat size={20} />}
            </button>
          </div>
          <label className="sr-only" htmlFor="audio-seek">
            Posisi pemutaran
          </label>
          <input
            className="audio-seek"
            id="audio-seek"
            type="range"
            min={0}
            max={p.duration || 0}
            step={1}
            value={Math.min(p.position, p.duration || 0)}
            onChange={(e) => p.seek(Number(e.target.value))}
            disabled={!p.duration}
          />
          <div className="player-times">
            <time>{audioTime(p.position)}</time>
            <time>{audioTime(p.duration)}</time>
          </div>
          <div className="player-footer">
            <Link
              prefetch={false}
              href={`/quran/${selected.surah}?ayat=${selected.verse ?? 1}`}
              className="text-link"
            >
              <BookOpen size={16} />
              Buka ayat & makna
            </Link>
            <label>
              Kecepatan
              <select value={p.speed} onChange={(e) => p.setSpeed(Number(e.target.value))}>
                {[0.75, 1, 1.25, 1.5].map((n) => (
                  <option key={n} value={n}>
                    {n}×
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="tiny-source">
            Audio memerlukan internet dan tetap diputar saat berpindah halaman di aplikasi ini.
          </p>
        </section>
        <section className="audio-queue">
          <h2>Antrean surah</h2>
          <label className="search-field">
            <Search size={18} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari surah…"
              aria-label="Cari antrean surah"
            />
          </label>
          <div className="queue-list">
            {queue
              .filter((t) => `${t.name} ${t.surah}`.toLowerCase().includes(query.toLowerCase()))
              .map((t) => (
                <button
                  className={`queue-track ${p.track?.id === t.id ? 'selected' : ''}`}
                  key={t.id}
                  onClick={() => p.play(t, queue)}
                >
                  <span>
                    {p.track?.id === t.id && p.playing ? (
                      <span className="equalizer">
                        <i />
                        <i />
                        <i />
                      </span>
                    ) : (
                      String(t.surah).padStart(2, '0')
                    )}
                  </span>
                  <div>
                    <strong>{t.name}</strong>
                    <small>{t.meaning}</small>
                  </div>
                  <Play size={15} />
                </button>
              ))}
          </div>
        </section>
      </div>
      <ButtonLink href="/quran" secondary>
        Kembali ke daftar Al-Qur’an
      </ButtonLink>
    </>
  );
}
