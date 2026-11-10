'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Pause, Play, SkipForward } from 'lucide-react';
import { useAudio } from './audio-provider';
export default function MiniPlayer() {
  const p = useAudio(),
    pathname = usePathname();
  if (!p.track || pathname === '/quran/audio') return null;
  return (
    <section className="global-player" aria-label="Pemutar murottal">
      <Link
        prefetch={false}
        href="/quran/audio"
        className="mini-art"
        aria-label="Buka pemutar lengkap"
      >
        <span lang="ar" dir="rtl">
          {p.track.arabicName}
        </span>
      </Link>
      <Link prefetch={false} href="/quran/audio" className="mini-info">
        <strong>
          {p.track.name}
          {p.track.verse ? ` · ${p.track.verse}` : ''}
        </strong>
        <small>{p.playing ? 'Sedang diputar' : 'Murottal dijeda'}</small>
      </Link>
      <button aria-label={p.playing ? 'Jeda murottal' : 'Putar murottal'} onClick={p.toggle}>
        {p.playing ? <Pause size={20} /> : <Play size={20} />}
      </button>
      <button aria-label="Audio berikutnya" onClick={p.next} disabled={p.queue.length < 2}>
        <SkipForward size={20} />
      </button>
      <div className="mini-progress">
        <span style={{ width: `${p.duration ? (p.position / p.duration) * 100 : 0}%` }} />
      </div>
    </section>
  );
}
