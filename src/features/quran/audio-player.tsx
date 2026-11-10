'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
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
import { audioTime, useAudio, useAudioControls, type AudioTrack } from './audio-provider';
import { qaris } from './qari';
import { surahArtwork } from './surah-artwork';
import { SurahName } from './surah-name';
import { AudioSeek } from './audio-seek';
export default function AudioPlayer() {
  const { data: settings, setData } = useApp(),
    p = useAudioControls();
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
          <div
            className="surah-backdrop"
            style={{ backgroundImage: `url('${surahArtwork(selected.surah)}')` }}
            aria-hidden="true"
          />
          <SurahName name={selected.arabicName} className="player-arabic-name" />
          <div className="player-title">
            <span className="eyebrow">
              {p.buffering ? 'MEMUAT AUDIO…' : p.playing ? 'SEDANG DIPUTAR' : 'PILIHAN BACAAN'}
            </span>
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
            <button
              aria-label={selected.verse ? 'Ayat sebelumnya' : 'Surah sebelumnya'}
              onClick={p.previous}
              disabled={!p.track}
            >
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
            <button
              aria-label={selected.verse ? 'Ayat berikutnya' : 'Surah berikutnya'}
              onClick={p.next}
              disabled={!p.canNext}
            >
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
          <PlayerTimeline />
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
                  className={`queue-track ${p.track?.surah === t.surah ? 'selected' : ''}`}
                  aria-current={p.track?.surah === t.surah ? 'true' : undefined}
                  key={t.id}
                  onClick={() => p.play(t, queue)}
                >
                  <span>
                    {p.track?.surah === t.surah && p.playing ? (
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
function PlayerTimeline() {
  const p = useAudio();
  return (
    <>
      <label className="sr-only" htmlFor="audio-seek">
        Posisi pemutaran
      </label>
      <AudioSeek
        key={p.track?.id ?? 'initial'}
        className="audio-seek"
        id="audio-seek"
        position={p.position}
        duration={p.duration}
        onSeek={p.seek}
      />
      <div className="player-times">
        <time>{audioTime(p.position)}</time>
        <time>{audioTime(p.duration)}</time>
      </div>
    </>
  );
}
