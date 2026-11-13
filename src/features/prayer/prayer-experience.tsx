'use client';
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Moon, Sun } from 'lucide-react';
import { clockTime, nextPrayer } from '@/lib/prayer';
import type { Place } from '@/lib/types';
import { dayCycle } from './day-cycle';
import { prayerLabel } from './reminders';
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
  const content = useRef<HTMLDivElement>(null);
  const [raised, setRaised] = useState(false);
  const [shortScreen, setShortScreen] = useState(false);
  const raisedRef = useRef(false);
  const desktop = useRef(false);
  const progress = useRef(0);
  const motion = useRef(0);
  const drag = useRef<{
    y: number;
    start: number;
    progress: number;
    travel: number;
    moved: boolean;
    started: number;
  } | null>(null);
  const ignoreClickUntil = useRef(0);
  const sky = dayCycle(place, now);
  const next = nextPrayer(place, now);
  const minutes = Math.max(1, Math.ceil((+next.time - +now) / 60000));
  const SkyIcon = sky.body === 'moon' ? Moon : Sun;
  function setProgress(value: number) {
    progress.current = Math.max(0, Math.min(1, value));
    root.current?.style.setProperty('--sheet-progress', String(progress.current));
  }
  function snap(value: boolean) {
    if (desktop.current) return;
    cancelAnimationFrame(motion.current);
    raisedRef.current = value;
    setRaised(value);
    if (root.current) {
      delete root.current.dataset.dragging;
      delete root.current.dataset.settling;
    }
    if (!value && content.current) content.current.scrollTop = 0;
    const target = value ? 1 : 0,
      from = progress.current;
    if (Math.abs(target - from) < 0.001 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setProgress(target);
      return;
    }
    root.current!.dataset.settling = 'true';
    const started = performance.now();
    function frame(time: number) {
      const elapsed = Math.min(1, (time - started) / 380);
      setProgress(from + (target - from) * (1 - (1 - elapsed) ** 3));
      if (elapsed < 1) motion.current = requestAnimationFrame(frame);
      else if (root.current) delete root.current.dataset.settling;
    }
    motion.current = requestAnimationFrame(frame);
  }
  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (desktop.current || shortScreen || !event.isPrimary || event.button !== 0) return;
    const target = event.target as Element;
    if (
      !target.closest('.experience-handle') &&
      (raisedRef.current || target.closest('button, a, summary, input, textarea, select, dialog'))
    )
      return;
    cancelAnimationFrame(motion.current);
    delete root.current!.dataset.settling;
    const hero = root.current!.querySelector<HTMLElement>('.experience-hero')!;
    const sheet = root.current!.querySelector<HTMLElement>('.experience-sheet')!;
    drag.current = {
      y: event.clientY,
      start: progress.current,
      progress: progress.current,
      travel: Math.max(1, hero.offsetHeight - sheet.offsetTop - 28),
      moved: false,
      started: performance.now(),
    };
    root.current!.dataset.dragging = 'true';
  }
  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current) return;
    const delta = current.y - event.clientY;
    current.moved ||= Math.abs(delta) > 6;
    if (!current.moved) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    current.progress = Math.max(0, Math.min(1, current.start + delta / current.travel));
    setProgress(current.progress);
  }
  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current) return;
    drag.current = null;
    if (current.moved) {
      ignoreClickUntil.current = performance.now() + 300;
      const velocity =
        (current.y - event.clientY) / Math.max(1, performance.now() - current.started);
      snap(Math.abs(velocity) > 0.45 ? velocity > 0 : current.progress >= 0.5);
    } else if (root.current) delete root.current.dataset.dragging;
  }
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => {
      if (!desktop.current && !raisedRef.current && event.deltaY > 0) {
        event.preventDefault();
        snap(true);
      }
    };
    element.addEventListener('wheel', wheel, { passive: false });
    const card = element.querySelector<HTMLElement>('.experience-card')!;
    const measure = () => element.style.setProperty('--card-height', `${card.offsetHeight}px`);
    const observer = new ResizeObserver(measure);
    observer.observe(card);
    measure();
    const shortScreen = matchMedia('(max-height: 600px)');
    const wideScreen = matchMedia('(min-width: 1200px) and (min-height: 601px)');
    const fit = () => {
      const wasDesktop = desktop.current;
      desktop.current = wideScreen.matches;
      setShortScreen(shortScreen.matches);
      if (shortScreen.matches || desktop.current || wasDesktop) {
        cancelAnimationFrame(motion.current);
        drag.current = null;
        delete element.dataset.dragging;
        delete element.dataset.settling;
        const compact = shortScreen.matches && !desktop.current;
        raisedRef.current = compact;
        setRaised(compact);
        setProgress(compact ? 1 : 0);
        if (wasDesktop && !desktop.current && content.current) content.current.scrollTop = 0;
      }
    };
    fit();
    shortScreen.addEventListener('change', fit);
    wideScreen.addEventListener('change', fit);
    return () => {
      element.removeEventListener('wheel', wheel);
      observer.disconnect();
      shortScreen.removeEventListener('change', fit);
      wideScreen.removeEventListener('change', fit);
      cancelAnimationFrame(motion.current);
    };
  }, []);
  return (
    <div
      ref={root}
      className="prayer-experience"
      data-sky={sky.phase}
      data-raised={raised}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={() => {
        drag.current = null;
        snap(raisedRef.current);
      }}
      onClickCapture={(event) => {
        if (event.detail && performance.now() < ignoreClickUntil.current) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      onClick={(event) => {
        if (!raisedRef.current && (event.target as Element).closest('.experience-sheet-content'))
          snap(true);
      }}
    >
      <div className="experience-hero">
        <h1 className="sr-only">Jadwal salat</h1>
        <PrayerAtmosphere place={place} now={now} />
        <div className="experience-card" aria-hidden={raised} inert={raised}>
          {card}
        </div>
        <div className="experience-compact" aria-hidden={!raised}>
          <SkyIcon size={24} aria-hidden="true" />
          <div>
            <h2>
              Menuju Salat{' '}
              {prayerLabel(next.name, next.time, place.timezone).replace(/^Salat /, '')}
            </h2>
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
          disabled={shortScreen}
          aria-expanded={raised}
          aria-label={raised ? 'Tampilkan kartu waktu salat' : 'Perluas jadwal salat'}
          aria-controls="prayer-schedule-content"
          onClick={(event) => {
            if (event.detail === 0 || performance.now() > ignoreClickUntil.current) snap(!raised);
          }}
        >
          <i aria-hidden="true" />
        </button>
        <div
          ref={content}
          className="experience-sheet-content"
          id="prayer-schedule-content"
          role="region"
          aria-label="Jadwal dan pengaturan salat"
          tabIndex={0}
          onScroll={() => {
            if (!raisedRef.current && content.current!.scrollTop > 0) snap(true);
          }}
          onFocusCapture={(event) => {
            if (!raisedRef.current && (event.target as Element).matches(':focus-visible'))
              snap(true);
          }}
          onKeyDown={(event) => {
            if (
              !desktop.current &&
              !raisedRef.current &&
              ['PageDown', 'End', 'ArrowDown', ' '].includes(event.key) &&
              event.target === event.currentTarget
            ) {
              event.preventDefault();
              snap(true);
            }
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
