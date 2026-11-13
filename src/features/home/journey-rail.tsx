'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useLoopRail } from './use-loop-rail';
import { ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import { Photo } from '@/components/ui';

const journeys = [
  ['arches', 'Belajar jadi bijak', 'Musa & Khidir · Al-Kahf', 'kebijaksanaan'],
  ['quran', 'Karakter mukmin', 'Al-Furqan · 63–77', 'karakter'],
  ['editorial-book', 'Awali Al-Fatihah', 'Pembuka · 7 ayat', 'fatihah'],
];

export default function JourneyRail() {
  const { rail, paused, dragged } = useLoopRail(true);
  const [userPaused, setUserPaused] = useState(false);

  return (
    <div className="journey-showcase">
      <div className="section-heading">
        <h2>Pilih perjalananmu</h2>
        <div className="journey-rail-actions">
          <button
            type="button"
            className="journey-motion-toggle"
            aria-label={userPaused ? 'Lanjutkan pergeseran otomatis' : 'Jeda pergeseran otomatis'}
            aria-pressed={userPaused}
            onClick={() => {
              paused.current = !userPaused;
              setUserPaused(!userPaused);
            }}
          >
            {userPaused ? <Play size={14} /> : <Pause size={14} />}
          </button>
          <Link prefetch={false} className="text-link" href="/perjalanan">
            Jelajahi <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
      <div
        ref={rail}
        className="poster-rail journey-rail"
        role="region"
        aria-label="Perjalanan pilihan"
        tabIndex={0}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => {
          if (dragged.current) {
            event.preventDefault();
            event.stopPropagation();
            dragged.current = false;
          }
        }}
      >
        {[0, 1, 2].map((copy) => (
          <div
            className="journey-cycle loop-cycle"
            key={copy}
            aria-hidden={copy !== 1 ? true : undefined}
          >
            {journeys.map(([photo, title, meta, id]) => (
              <Link
                prefetch={false}
                key={id}
                className="poster-card"
                href={`/perjalanan/${id}`}
                tabIndex={copy === 1 ? undefined : -1}
              >
                <Photo name={photo} />
                <span className="poster-tag">Jelajahi</span>
                <div>
                  <h3>{title}</h3>
                  <p>{meta}</p>
                  <span>
                    Lihat perjalanan <ArrowUpRight size={15} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
