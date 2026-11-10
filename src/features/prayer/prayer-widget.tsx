'use client';
import { clockTime, countdown, nextPrayer, prayerSchedule } from '@/lib/prayer';
import type { Place } from '@/lib/types';
export function PrayerWidget({ place, now }: { place: Place; now: Date }) {
  const next = nextPrayer(place, now);
  const schedule = prayerSchedule(place, now).filter((p) => p.name !== 'Terbit');
  const start = +schedule[0].time,
    end = +schedule[4].time;
  const progress = Math.max(0, Math.min(1, (+now - start) / (end - start)));
  const x = 20 + progress * 320,
    y = 100 - Math.sin(progress * Math.PI) * 76;
  const date = new Intl.DateTimeFormat('id-ID', {
    timeZone: place.timezone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(now);
  return (
    <section
      className="prayer-widget"
      aria-label={`Salat berikutnya ${next.name} pukul ${clockTime(next.time, place.timezone)}`}
    >
      <div className="prayer-widget-top">
        <span>
          <strong>Waktu Salat</strong> <small>{place.name}</small>
        </span>
        <span className="widget-live" role="img" aria-label="Diperbarui langsung" />
        <time>
          {date} <b>{clockTime(now, place.timezone)}</b>
        </time>
      </div>
      <div className="prayer-widget-body">
        <div className="next-prayer">
          <small>BERIKUTNYA</small>
          <h2>{next.name}</h2>
          <strong>{clockTime(next.time, place.timezone)}</strong>
          <p>{countdown(next.time, now)}</p>
          <div className="widget-progress">
            <span style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
        <div className="prayer-curve">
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
            {schedule.map((p, i) => {
              const t = (+p.time - start) / (end - start);
              return (
                <circle
                  key={p.name}
                  cx={20 + t * 320}
                  cy={100 - Math.sin(t * Math.PI) * 76}
                  r={i === 0 || i === 4 ? 3 : 3.5}
                  fill="#cac5f5"
                />
              );
            })}
            <circle cx={x} cy={y} r="19" fill="url(#sun-glow)" />
            <circle cx={x} cy={y} r="5.5" fill="#fff9dd" />
          </svg>
          <div className="curve-labels">
            {schedule.map((p) => (
              <div key={p.name} className={p.name === next.name ? 'upcoming' : ''}>
                <span>{p.name}</span>
                <small>{clockTime(p.time, place.timezone)}</small>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="widget-zone">{place.timezone} · waktu setempat</p>
    </section>
  );
}
