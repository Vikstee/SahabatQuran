'use client';
import { clockTime, countdown, nextPrayer, prayerSchedule, sameLocalDay } from '@/lib/prayer';
import type { Place } from '@/lib/types';
import { dayCycle } from './day-cycle';
import { hijriDate, lunarPhase, MoonShape } from './lunar';
export function PrayerWidget({ place, now }: { place: Place; now: Date }) {
  const next = nextPrayer(place, now);
  const tomorrow = !sameLocalDay(now, next.time, place.timezone);
  const schedule = prayerSchedule(place, next.time).filter((p) => p.name !== 'Terbit');
  const sky = dayCycle(place, now);
  const hijri = hijriDate(place, now);
  const moon = lunarPhase(hijri.day);
  const progress = sky.progress;
  const point = (t: number) => ({
    x: 20 * (1 - t) ** 3 + 375 * (1 - t) ** 2 * t + 705 * (1 - t) * t ** 2 + 340 * t ** 3,
    y: 100 - 306 * t * (1 - t),
  });
  const { x, y } = point(progress);
  const date = new Intl.DateTimeFormat('id-ID', {
    timeZone: place.timezone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(now);
  return (
    <section
      className="prayer-widget"
      data-phase={sky.phase}
      data-body={sky.body}
      aria-label={`Salat berikutnya ${next.name} pukul ${clockTime(next.time, place.timezone)}`}
    >
      <div className="prayer-widget-top">
        <span>
          <strong>Waktu Salat</strong> <small>{place.name}</small>
        </span>
        <span className="widget-live" role="img" aria-label="Diperbarui langsung" />
        <time dateTime={now.toISOString()}>
          {date} <b>{clockTime(now, place.timezone)}</b>
        </time>
      </div>
      <div className="prayer-widget-body">
        <div className="next-prayer">
          <small>BERIKUTNYA{tomorrow ? ' · BESOK' : ''}</small>
          <h2>{next.name}</h2>
          <strong>{clockTime(next.time, place.timezone)}</strong>
          <p>{countdown(next.time, now)}</p>
          <div className="widget-progress">
            <span style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
        <div className="prayer-curve">
          <div
            className="lunar-preview"
            role="img"
            aria-label={`Ilustrasi ${moon.label}, ${hijri.label}`}
          >
            <svg viewBox="-28 -28 56 56" aria-hidden="true">
              <MoonShape day={hijri.day} />
            </svg>
            <span>
              {hijri.day} {hijri.month}
              <small>{hijri.year} H</small>
            </span>
          </div>
          <span className="sky-state">
            {sky.label} · {sky.body === 'moon' ? moon.label : 'Matahari'}
          </span>
          <svg viewBox="0 0 360 120" aria-hidden="true">
            <defs>
              <linearGradient id="prayer-line">
                <stop stopColor="#29cbf5" />
                <stop offset=".65" stopColor="#5c6bff" />
                <stop offset="1" stopColor="#b9b6ed" />
              </linearGradient>
              <linearGradient id="prayer-fill" x2="0" y2="1">
                <stop stopColor="#4968fd" stopOpacity=".5" />
                <stop offset="1" stopColor="#4968fd" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="sun-glow">
                <stop stopColor="#fffce2" />
                <stop offset=".35" stopColor="#f2dc8e" stopOpacity=".9" />
                <stop offset="1" stopColor="#ffdb81" stopOpacity="0" />
              </radialGradient>
            </defs>
            <path d="M20 100 C125 -2 235 -2 340 100 L340 110 L20 110 Z" fill="url(#prayer-fill)" />
            <path
              d="M20 100 C125 -2 235 -2 340 100"
              fill="none"
              stroke="url(#prayer-line)"
              strokeWidth="3"
            />
            <path d="M20 110H340" stroke="#ffffff20" />
            {sky.body === 'moon' &&
              [
                [45, 24],
                [114, 9],
                [205, 14],
                [278, 7],
                [320, 39],
              ].map(([cx, cy], i) => (
                <circle
                  key={i}
                  className="sky-star"
                  cx={cx}
                  cy={cy}
                  r="1.2"
                  fill="#d9e3ff"
                  style={{ animationDelay: `${i * 0.7}s` }}
                />
              ))}
            <g className="prayer-sun" style={{ transform: `translate(${x}px, ${y}px)` }}>
              {sky.body === 'moon' ? (
                <>
                  <circle r="18" fill="#a6bcff" opacity=".09" />
                  <MoonShape day={hijri.day} radius={10} />
                </>
              ) : (
                <>
                  <circle r="19" fill="url(#sun-glow)" />
                  <circle r="5.5" fill="#fff9dd" />
                </>
              )}
            </g>
          </svg>
          <div className="curve-labels">
            {schedule.map((p) => (
              <div key={p.name} className={+p.time === +next.time ? 'upcoming' : ''}>
                <span>{p.name}</span>
                <small>{clockTime(p.time, place.timezone)}</small>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="widget-zone">
        {place.timezone} · {tomorrow ? 'jadwal besok' : 'waktu setempat'}
      </p>
    </section>
  );
}
