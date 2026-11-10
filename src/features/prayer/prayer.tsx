'use client';
import { useState } from 'react';
import {
  Bell,
  Compass,
  LocateFixed,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Check,
  Download,
} from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { ButtonLink, Card, ErrorMessage } from '@/components/ui';
import type { FeatureProps } from '@/components/feature-router';
import { cities, clockTime, nextPrayer, prayerSchedule, qibla } from '@/lib/prayer';
import { useNow } from './use-now';
import { PrayerWidget } from './prayer-widget';
import dynamic from 'next/dynamic';
const Monthly = dynamic(() => import('./monthly'));
export default function Prayer(props: FeatureProps) {
  if (props.segments[0] === 'bulanan') return <Monthly />;
  return <PrayerDay feature={props.feature} />;
}
function PrayerDay({ feature }: { feature: string }) {
  const { data, setData, toast } = useApp();
  const now = useNow();
  const [offset, setOffset] = useState(0);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const [reminders, setReminders] = useState(false);
  const place = data.location;
  const times = prayerSchedule(place, now, offset);
  const next = nextPrayer(place, now);
  const kiblat = qibla(place);
  function locate() {
    setError('');
    if (!navigator.geolocation) {
      setError('Browser ini tidak mendukung lokasi. Pilih kota di bawah.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setData((d) => ({
          ...d,
          location: {
            name: 'Lokasi saya',
            latitude: coords.latitude,
            longitude: coords.longitude,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          },
        }));
        setLocating(false);
        toast('Lokasi diperbarui. Jadwal dan arah kiblat dihitung ulang.');
      },
      () => {
        setLocating(false);
        setError('Lokasi tidak tersedia atau izin ditolak. Pilih kota secara manual.');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 300000 },
    );
  }
  function exportCalendar() {
    const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const events = times
      .filter((p) => p.name !== 'Terbit')
      .map((p) =>
        [
          'BEGIN:VEVENT',
          `UID:${+p.time}-${p.name}@sahabatquran.local`,
          `DTSTAMP:${stamp(now)}`,
          `DTSTART:${stamp(p.time)}`,
          `DTEND:${stamp(new Date(+p.time + 10 * 60000))}`,
          `SUMMARY:Salat ${p.name}`,
          `DESCRIPTION:Jadwal perhitungan astronomis untuk ${place.name}. Sesuaikan dengan masjid setempat.`,
          'BEGIN:VALARM',
          'TRIGGER:-PT5M',
          'ACTION:DISPLAY',
          `DESCRIPTION:Salat ${p.name} 5 menit lagi`,
          'END:VALARM',
          'END:VEVENT',
        ].join('\r\n'),
      );
    const blob = new Blob(
      [
        [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//SahabatQuran//Prayer//ID',
          'CALSCALE:GREGORIAN',
          ...events,
          'END:VCALENDAR',
        ].join('\r\n'),
      ],
      { type: 'text/calendar;charset=utf-8' },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'jadwal-salat.ics';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Jadwal diunduh. Impor berkas ke kalender untuk memasang pengingat.');
  }
  const locationControl = (
    <Card className="location-settings">
      <h2>Lokasi ibadahmu</h2>
      <label className="web-field">
        Pilih kota
        <select
          aria-label="Pilih kota"
          value={place.name === 'Lokasi saya' ? 'gps' : place.name}
          onChange={(e) => {
            const city = cities.find((c) => c.name === e.target.value);
            if (city) setData((d) => ({ ...d, location: city }));
          }}
        >
          {place.name === 'Lokasi saya' && <option value="gps">Lokasi saya</option>}
          {cities.map((city) => (
            <option key={city.name}>{city.name}</option>
          ))}
        </select>
      </label>
      <button className="button secondary" onClick={locate} disabled={locating}>
        <LocateFixed size={18} />
        {locating ? 'Mencari lokasi…' : 'Gunakan lokasi saya'}
      </button>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <p className="tiny-source">
        {place.latitude.toFixed(4)}, {place.longitude.toFixed(4)} · {place.timezone}
      </p>
    </Card>
  );
  if (feature === 'kiblat')
    return (
      <>
        <div className="qibla-heading">
          <div>
            <span className="eyebrow">MENGHADAP RUMAH ALLAH</span>
            <h1>
              Temukan arah
              <br />
              kiblatmu.
            </h1>
            <p className="qibla-location">
              <MapPin size={14} />
              {place.name}
            </p>
          </div>
        </div>
        <div className="qibla-mode">
          <span>Orientasi peta · utara di atas</span>
        </div>
        <div className="qibla-dial">
          <svg
            viewBox="0 0 360 360"
            role="img"
            aria-label={`Kiblat ${kiblat.bearing.toFixed(1)} derajat dari utara`}
          >
            <defs>
              <radialGradient id="dial-face">
                <stop stopColor="#fff" />
                <stop offset="1" stopColor="#e0ece3" />
              </radialGradient>
              <linearGradient id="needle-face">
                <stop stopColor="#31ab83" />
                <stop offset=".5" stopColor="#13765a" />
                <stop offset="1" stopColor="#084c3d" />
              </linearGradient>
            </defs>
            <ellipse cx="180" cy="338" rx="118" ry="11" fill="#234f3c" opacity=".06" />
            <circle cx="180" cy="180" r="164" fill="#f9fffb" stroke="#d4e5db" strokeWidth="4" />
            <circle cx="180" cy="180" r="153" fill="url(#dial-face)" />
            <circle cx="180" cy="180" r="112" fill="none" stroke="#cbded0" />
            {Array.from({ length: 72 }, (_, i) => (
              <line
                key={i}
                x1="180"
                y1={i % 6 === 0 ? 39 : 43}
                x2="180"
                y2={i % 6 === 0 ? 52 : 49}
                transform={`rotate(${i * 5} 180 180)`}
                stroke={i % 6 === 0 ? '#719182' : '#b9cec1'}
                strokeWidth={i % 6 === 0 ? 2 : 1}
              />
            ))}
            <g fontSize="13" fontWeight="700" textAnchor="middle" fill="#6c8878">
              <text x="180" y="77">
                U
              </text>
              <text x="180" y="295">
                S
              </text>
              <text x="69" y="185">
                B
              </text>
              <text x="291" y="185">
                T
              </text>
            </g>
            <g transform={`rotate(${kiblat.bearing} 180 180)`}>
              <path d="M180 180 155 175 180 92 205 175Z" fill="url(#needle-face)" />
              <path d="M180 244 168 184 180 180 192 184Z" fill="#b9cec0" />
              <g transform="translate(180 69)">
                <circle r="24" fill="#fffdf4" stroke="#e2ce93" />
                <rect x="-13" y="-13" width="26" height="26" rx="3" fill="#153f32" />
                <path d="M-13-5H13" stroke="#efcf75" strokeWidth="5" />
              </g>
            </g>
            <circle cx="180" cy="180" r="13" fill="#f3d98c" stroke="#fff" strokeWidth="3" />
          </svg>
        </div>
        <div className="qibla-readout">
          <span className="eyebrow">ARAH MENUJU KA’BAH</span>
          <strong>{kiblat.bearing.toFixed(1).replace('.', ',')}°</strong>
          <p>Diukur searah jarum jam dari utara sejati</p>
        </div>
        <div className="qibla-facts">
          <div>
            <strong>{Math.round(kiblat.distance).toLocaleString('id-ID')} km</strong>
            <span>Jarak ke Ka’bah</span>
          </div>
          <div>
            <strong>Makkah</strong>
            <span>Al-Mukarramah</span>
          </div>
        </div>
        <p className="qibla-tip">
          Sejajarkan utara pada tampilan dengan utara pada kompas. Tampilan ini tidak membaca sensor
          putaran perangkat.
        </p>
        {locationControl}
        <ButtonLink href="/salat" secondary>
          Kembali ke jadwal salat
        </ButtonLink>
      </>
    );
  return (
    <>
      <div className="page-intro">
        <span className="eyebrow">JAGA RITME IBADAHMU</span>
        <h1>
          Waktu untuk
          <br />
          kembali dekat.
        </h1>
        <p className="muted">
          <MapPin size={14} /> {place.name} · {place.timezone}
        </p>
      </div>
      <PrayerWidget place={place} now={now} />
      <div className="between calendar-day">
        <button
          className="icon-button"
          aria-label="Hari sebelumnya"
          onClick={() => setOffset((o) => o - 1)}
        >
          <ChevronLeft size={20} />
        </button>
        <div>
          <strong>
            {new Intl.DateTimeFormat('id-ID', {
              timeZone: place.timezone,
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            }).format(times[2].time)}
          </strong>
          <small>
            {new Intl.DateTimeFormat('id-ID-u-ca-islamic', {
              timeZone: place.timezone,
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            }).format(times[2].time)}
          </small>
        </div>
        <button
          className="icon-button"
          aria-label="Hari berikutnya"
          onClick={() => setOffset((o) => o + 1)}
        >
          <ChevronRight size={20} />
        </button>
      </div>
      {offset !== 0 && (
        <button className="text-link" onClick={() => setOffset(0)}>
          Kembali ke hari ini
        </button>
      )}
      <section className="prayer-list">
        {times.map((p) => (
          <div
            key={p.name}
            className={`prayer-row ${offset === 0 && p.name === next.name ? 'next' : ''}`}
          >
            <span className="prayer-row-symbol">
              {offset === 0 && p.name === next.name ? <Bell size={19} /> : <Check size={17} />}
            </span>
            <strong>{p.name}</strong>
            <time>{clockTime(p.time, place.timezone)}</time>
            {offset === 0 && p.name === next.name && <span className="badge">Berikutnya</span>}
          </div>
        ))}
      </section>
      <div className="prayer-actions">
        <ButtonLink href="/kiblat" secondary>
          <Compass size={18} />
          Arah kiblat
        </ButtonLink>
        <button className="button secondary" onClick={exportCalendar}>
          <Download size={18} />
          Simpan ke kalender
        </button>
      </div>
      <ButtonLink href="/salat/bulanan" secondary>
        Lihat jadwal bulanan & imsak
      </ButtonLink>
      {locationControl}
      <details className="disclosure">
        <summary>Metode & pengingat salat</summary>
        <div className="disclosure-body">
          <p>
            Perhitungan Adhan: Subuh −20°, Isya −18°, Asar Syafi’i; tambahan 2 menit untuk waktu
            salat. Ini hasil perhitungan astronomis, bukan jadwal resmi Kemenag. Cocokkan dengan
            jadwal masjid setempat.
          </p>
          <p>
            Tanggal Hijriah memakai kalender perhitungan browser dan dapat berbeda dari penetapan
            resmi. Berkas kalender berisi pengingat 5 menit sebelum salat untuk tanggal yang
            dipilih.
          </p>
          <button className="button secondary" onClick={() => setReminders((r) => !r)}>
            {reminders ? 'Tutup panduan pengingat' : 'Cara memasang pengingat'}
          </button>
          {reminders && (
            <p>
              Unduh jadwal, buka berkas .ics dengan Apple Calendar, Google Calendar, atau Outlook,
              lalu konfirmasikan impor. Pengingat dikirim oleh aplikasi kalender, termasuk ketika
              Sahabat Qur’an ditutup.
            </p>
          )}
        </div>
      </details>
    </>
  );
}
