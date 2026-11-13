'use client';
import { clockTime, countdown, nextPrayer, sameLocalDay } from '@/lib/prayer';
import type { Place } from '@/lib/types';
import { dayCycle } from './day-cycle';
import { hijriDate, lunarPhase, MoonShape } from './lunar';
import { prayerLabel } from './reminders';
const prayerArc = 'M20 100 C125 -2 235 -2 340 100';
export function PrayerWidget({ place, now }: { place: Place; now: Date }) {
  const next = nextPrayer(place, now);
  const nextLabel = prayerLabel(next.name, next.time, place.timezone).replace(/^Salat /, '');
  const tomorrow = !sameLocalDay(now, next.time, place.timezone);
  const sky = dayCycle(place, now);
  const hijri = hijriDate(place, now);
  const moon = lunarPhase(hijri.day);
  const progress = sky.timeline.progress;
  const cycleKey = sky.timeline.prayers[0].time.toISOString();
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
      data-curve={sky.timeline.mode}
      aria-label={`Salat berikutnya ${nextLabel} pukul ${clockTime(next.time, place.timezone)}`}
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
          <h2>{nextLabel}</h2>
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
            data-body={sky.body}
            aria-label={`Ilustrasi ${sky.body === 'moon' ? moon.label : `Matahari ${sky.label.toLowerCase()}`}, ${hijri.label}`}
          >
            <svg viewBox="-28 -28 56 56" aria-hidden="true">
              {sky.body === 'moon' ? (
                <MoonShape day={hijri.day} />
              ) : (
                <>
                  <g
                    className="day-sun"
                    transform={sky.phase === 'morning' ? 'translate(-4 -4) scale(.85)' : undefined}
                  >
                    <circle r="24" fill="currentColor" opacity=".07" />
                    <circle r="13" fill="currentColor" />
                    <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M0-23v5M0 18v5M-23 0h5M18 0h5M-16-16l3.5 3.5M12.5 12.5 16 16M-16 16l3.5-3.5M12.5-12.5 16-16" />
                    </g>
                  </g>
                  {sky.phase === 'morning' && (
                    <path
                      className="day-sun-cloud"
                      transform="translate(-1 1) scale(.85)"
                      d="M-17 12c-1-6 4-11 10-10 3-9 17-10 22-1 7-1 12 4 12 10 8 0 10 6 5 8H-17c-7-1-7-7 0-7Z"
                    />
                  )}
                </>
              )}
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
            <path d={`${prayerArc} L340 110 L20 110 Z`} fill="url(#prayer-fill)" />
            <path
              className="prayer-arc"
              d={prayerArc}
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
            <g
              key={cycleKey}
              className="prayer-sun"
              style={{ offsetPath: `path('${prayerArc}')`, offsetDistance: `${progress * 100}%` }}
            >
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
            <div className="curve-labels-track" key={cycleKey}>
              {sky.timeline.prayers.map((p, index) => (
                <div
                  key={p.time.toISOString()}
                  aria-hidden={index < sky.timeline.offset || index >= sky.timeline.offset + 5}
                  className={+p.time === +next.time ? 'upcoming' : ''}
                >
                  <span>{prayerLabel(p.name, p.time, place.timezone).replace(/^Salat /, '')}</span>
                  <time dateTime={p.time.toISOString()}>{clockTime(p.time, place.timezone)}</time>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <p className="widget-zone">
        {place.timezone} · {tomorrow ? 'jadwal besok' : 'waktu setempat'}
      </p>
    </section>
  );
}
