'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Pause, Play, SkipForward, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useAudio } from './audio-provider';
export default function MiniPlayer() {
  const p = useAudio(),
    pathname = usePathname();
  const drag = useRef<{ x: number; y: number; delta: number; active: boolean } | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ignoreClickUntil = useRef(0);
  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );
  if (!p.track || pathname === '/quran/audio') return null;
  return (
    <section
      className="global-player"
      aria-label="Pemutar murottal"
      onPointerDown={(event) => {
        if (
          event.isPrimary &&
          event.button === 0 &&
          !(event.target as HTMLElement).closest('button')
        )
          drag.current = { x: event.clientX, y: event.clientY, delta: 0, active: false };
      }}
      onPointerMove={(event) => {
        if (!drag.current) return;
        const dx = event.clientX - drag.current.x,
          dy = event.clientY - drag.current.y;
        if (!drag.current.active && Math.abs(dy) > Math.abs(dx) + 8) {
          drag.current = null;
          return;
        }
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
          drag.current.active = true;
          drag.current.delta = dx;
          event.currentTarget.setPointerCapture(event.pointerId);
          event.currentTarget.dataset.swiping = 'true';
          event.currentTarget.style.translate = `${dx}px 0`;
          event.currentTarget.style.opacity = String(
            Math.max(0.25, 1 - Math.abs(dx) / event.currentTarget.clientWidth),
          );
        }
      }}
      onPointerUp={(event) => {
        if (!drag.current) return;
        delete event.currentTarget.dataset.swiping;
        if (drag.current.active) ignoreClickUntil.current = performance.now() + 300;
        if (
          drag.current.active &&
          Math.abs(drag.current.delta) > Math.min(80, event.currentTarget.clientWidth * 0.25)
        ) {
          event.currentTarget.style.translate = `${Math.sign(drag.current.delta) * (event.currentTarget.clientWidth + 40)}px 0`;
          event.currentTarget.style.opacity = '0';
          closeTimer.current = setTimeout(p.stop, 180);
        } else {
          event.currentTarget.style.translate = '';
          event.currentTarget.style.opacity = '';
        }
        drag.current = null;
      }}
      onPointerCancel={(event) => {
        drag.current = null;
        delete event.currentTarget.dataset.swiping;
        event.currentTarget.style.translate = '';
        event.currentTarget.style.opacity = '';
      }}
      onClickCapture={(event) => {
        if (performance.now() < ignoreClickUntil.current) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <Link
        prefetch={false}
        href="/quran/audio"
        draggable={false}
        className="mini-art"
        aria-label="Buka pemutar lengkap"
      >
        <span lang="ar" dir="rtl">
          {p.track.arabicName}
        </span>
      </Link>
      <Link prefetch={false} href="/quran/audio" draggable={false} className="mini-info">
        <strong>
          {p.track.name}
          {p.track.verse ? ` · ${p.track.verse}` : ''}
        </strong>
        <small>
          {p.buffering
            ? 'Memuat audio…'
            : p.playing && p.cursor
              ? `Ayat ${p.cursor.ayah}${p.cursor.word ? ` · kata ${p.cursor.word}` : ''}`
              : p.playing
                ? 'Sedang diputar'
                : 'Murottal dijeda'}
        </small>
      </Link>
      <button aria-label={p.playing ? 'Jeda murottal' : 'Putar murottal'} onClick={p.toggle}>
        {p.playing ? <Pause size={20} /> : <Play size={20} />}
      </button>
      <button aria-label="Audio berikutnya" onClick={p.next} disabled={!p.canNext}>
        <SkipForward size={20} />
      </button>
      <button aria-label="Tutup pemutar murottal" onClick={p.stop}>
        <X size={18} />
      </button>
      <div className="mini-progress">
        <span style={{ width: `${p.duration ? (p.position / p.duration) * 100 : 0}%` }} />
      </div>
    </section>
  );
}
