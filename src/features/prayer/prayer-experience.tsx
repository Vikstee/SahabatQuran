'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Moon, Sun } from 'lucide-react';
import { clockTime, nextPrayer } from '@/lib/prayer';
import type { Place } from '@/lib/types';
import { dayCycle } from './day-cycle';
import { PrayerAtmosphere } from './prayer-atmosphere';

export function PrayerExperience({
  place,
  now,
  card,
  children,
}: {
  place: Place;
  now: Date;
  card: ReactNode;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [raised, setRaised] = useState(false);
  const raisedRef = useRef(false);
  const drag = useRef<{
    y: number;
    start: number;
    progress: number;
    travel: number;
    moved: boolean;
  } | null>(null);
  const ignoreClickUntil = useRef(0);
  const sky = dayCycle(place, now);
  const next = nextPrayer(place, now);
  const minutes = Math.max(1, Math.ceil((+next.time - +now) / 60000));
  const SkyIcon = sky.body === 'moon' ? Moon : Sun;
  function snap(value: boolean) {
    raisedRef.current = value;
    if (root.current) {
      delete root.current.dataset.dragging;
      root.current.style.setProperty('--sheet-progress', value ? '1' : '0');
      const scroller = root.current.closest('.scroll');
      if (scroller)
        scroller.scrollTo({
          top:
            scroller.scrollTop +
            root.current.getBoundingClientRect().top -
            scroller.getBoundingClientRect().top,
          behavior: 'instant',
        });
    }
    setRaised(value);
  }
  useEffect(() => {
    const element = root.current;
    const scroller = element?.closest('.scroll');
    if (!element || !scroller) return;
    let lastScrollInput = -Infinity;
    const onScrollInput = (event: Event) => {
      if (event.type === 'pointerdown' && event.target !== scroller) return;
      if (
        event instanceof KeyboardEvent &&
        !['ArrowDown', 'PageDown', 'End', ' '].includes(event.key)
      )
        return;
      lastScrollInput = performance.now();
    };
    const onScroll = () => {
      if (
        raisedRef.current ||
        element.dataset.dragging === 'true' ||
        performance.now() - lastScrollInput > 600
      )
        return;
      const origin =
        scroller.scrollTop +
        element.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top;
      if (scroller.scrollTop - origin > 12) {
        lastScrollInput = -Infinity;
        snap(true);
      }
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });
    for (const event of ['wheel', 'touchmove', 'keydown', 'pointerdown'])
      scroller.addEventListener(event, onScrollInput, { passive: true });
    return () => {
      scroller.removeEventListener('scroll', onScroll);
      for (const event of ['wheel', 'touchmove', 'keydown', 'pointerdown'])
        scroller.removeEventListener(event, onScrollInput);
    };
  }, []);
  return (
    <div ref={root} className="prayer-experience" data-sky={sky.phase} data-raised={raised}>
      <div className="experience-hero">
        <h1 className="sr-only">Jadwal salat</h1>
        <PrayerAtmosphere place={place} now={now} />
        <div className="experience-card" aria-hidden={raised} inert={raised}>
          {card}
        </div>
        <div className="experience-compact" aria-hidden={!raised}>
          <SkyIcon size={24} aria-hidden="true" />
          <div>
            <h2>Menuju Salat {next.name}</h2>
            <p>
              <time dateTime={next.time.toISOString()}>{clockTime(next.time, place.timezone)}</time>
              <span>
                {minutes >= 60
                  ? `${Math.floor(minutes / 60)} jam ${minutes % 60} menit lagi`
                  : `${minutes} menit lagi`}
              </span>
            </p>
          </div>
        </div>
      </div>
      <div className="experience-sheet" id="prayer-schedule">
        <button
          className="experience-handle"
          aria-expanded={raised}
          aria-label={raised ? 'Tampilkan kartu waktu salat' : 'Perluas jadwal salat'}
          aria-controls="prayer-schedule-content"
          onClick={(event) => {
            if (event.detail === 0 || performance.now() > ignoreClickUntil.current) snap(!raised);
          }}
          onPointerDown={(event) => {
            const hero = root.current!.querySelector('.experience-hero')!;
            drag.current = {
              y: event.clientY,
              start: raised ? 1 : 0,
              progress: raised ? 1 : 0,
              travel: Math.max(
                1,
                (parseFloat(getComputedStyle(hero).maxHeight) || 640) -
                  parseFloat(getComputedStyle(hero).minHeight),
              ),
              moved: false,
            };
            root.current!.dataset.dragging = 'true';
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!drag.current) return;
            const delta = drag.current.y - event.clientY;
            drag.current.moved ||= Math.abs(delta) > 6;
            drag.current.progress = Math.max(
              0,
              Math.min(1, drag.current.start + delta / drag.current.travel),
            );
            root.current!.style.setProperty('--sheet-progress', String(drag.current.progress));
          }}
          onPointerUp={() => {
            if (drag.current?.moved) {
              ignoreClickUntil.current = performance.now() + 250;
              snap(drag.current.progress >= 0.5);
            } else if (root.current) delete root.current.dataset.dragging;
            drag.current = null;
          }}
          onPointerCancel={() => {
            snap(raised);
            drag.current = null;
          }}
        >
          <i aria-hidden="true" />
        </button>
        <div className="experience-sheet-content" id="prayer-schedule-content">
          {children}
        </div>
      </div>
    </div>
  );
}
