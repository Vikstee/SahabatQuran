'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  MapPin,
  MoveHorizontal,
  Smartphone,
} from 'lucide-react';
import type { Place } from '@/lib/types';
import { ErrorMessage, Loading } from '@/components/ui';
import { compassHeading, headingDifference, normalizeHeading } from './qibla-heading';
const Scene = dynamic(() => import('./qibla-scene'), { ssr: false, loading: Loading });

export default function QiblaRoom({
  place,
  bearing,
  distance,
}: {
  place: Place;
  bearing: number;
  distance: number;
}) {
  const [heading, setHeading] = useState(0),
    [mode, setMode] = useState<'manual' | 'sensor'>('manual');
  const [received, setReceived] = useState(false),
    [error, setError] = useState(''),
    [unavailable, setUnavailable] = useState(false),
    [busy, setBusy] = useState(false);
  const pointer = useRef<{ x: number; heading: number } | null>(null);
  const failed = useCallback(() => setUnavailable(true), []);
  const difference = headingDifference(bearing, heading),
    aligned = Math.abs(difference) <= 5;
  useEffect(() => {
    if (mode !== 'sensor') return;
    let lastReading = 0,
      lastUpdate = 0;
    function update(event: DeviceOrientationEvent) {
      const value = compassHeading(event, screen.orientation?.angle ?? 0);
      if (value === null) return;
      lastReading = Date.now();
      if (lastReading - lastUpdate < 40) return;
      lastUpdate = lastReading;
      setHeading(value);
      setReceived(true);
      setError('');
    }
    const start = Date.now();
    window.addEventListener('deviceorientationabsolute', update);
    window.addEventListener('deviceorientation', update);
    const watchdog = setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - (lastReading || start) > 8000) {
        setMode('manual');
        setReceived(false);
        setError(
          'Arah kompas absolut belum tersedia. Gunakan mode manual atau coba sensor kembali.',
        );
      }
    }, 1000);
    return () => {
      window.removeEventListener('deviceorientationabsolute', update);
      window.removeEventListener('deviceorientation', update);
      clearInterval(watchdog);
    };
  }, [mode]);
  async function enableSensor() {
    setError('');
    if (!window.isSecureContext || typeof DeviceOrientationEvent === 'undefined') {
      setError(
        'Sensor memerlukan browser yang mendukung dan koneksi HTTPS. Mode manual tetap tersedia.',
      );
      return;
    }
    setBusy(true);
    try {
      const Orientation = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
        requestPermission?: (absolute?: boolean) => Promise<PermissionState>;
      };
      if (
        Orientation.requestPermission &&
        (await Orientation.requestPermission(true)) !== 'granted'
      ) {
        setError('Izin sensor belum diberikan. Kamu tetap bisa menjelajahi ruang secara manual.');
        return;
      }
      setReceived(false);
      setMode('sensor');
    } catch {
      setError('Sensor belum dapat diaktifkan. Periksa izin gerakan pada browser.');
    } finally {
      setBusy(false);
    }
  }
  function rotate(degrees: number) {
    setMode('manual');
    setReceived(false);
    setHeading((h) => normalizeHeading(h + degrees));
  }
  return (
    <>
      <div className="page-intro">
        <span className="eyebrow">MENGHADAP RUMAH ALLAH</span>
        <h1>
          Temukan arah
          <br />
          kiblatmu.
        </h1>
        <p className="muted">
          <MapPin size={14} />
          {place.name}
        </p>
      </div>
      <div className="qibla-view-modes" role="group" aria-label="Mode ruang kiblat">
        <button
          className={`pill ${mode === 'sensor' ? 'selected' : ''}`}
          aria-pressed={mode === 'sensor'}
          onClick={() => void enableSensor()}
          disabled={busy}
        >
          <Smartphone size={16} />
          {busy ? 'Meminta izin…' : 'Aktifkan sensor'}
        </button>
        <button
          className={`pill ${mode === 'manual' ? 'selected' : ''}`}
          aria-pressed={mode === 'manual'}
          onClick={() => {
            setMode('manual');
            setReceived(false);
            setError('');
          }}
        >
          <MoveHorizontal size={16} />
          Jelajah manual
        </button>
      </div>
      <section
        className={`qibla-room ${aligned ? 'is-aligned' : ''}`}
        data-mode={mode}
        aria-label="Ruang kiblat 3D, gunakan tombol arah atau geser untuk berputar"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            rotate(e.key === 'ArrowLeft' ? -10 : 10);
          }
        }}
        onPointerDown={(e) => {
          if (mode === 'manual' && !(e.target as HTMLElement).closest('button')) {
            pointer.current = { x: e.clientX, heading };
            e.currentTarget.setPointerCapture(e.pointerId);
          }
        }}
        onPointerMove={(e) => {
          if (pointer.current)
            setHeading(
              normalizeHeading(pointer.current.heading - (e.clientX - pointer.current.x) * 0.35),
            );
        }}
        onPointerUp={() => {
          pointer.current = null;
        }}
        onPointerCancel={() => {
          pointer.current = null;
        }}
      >
        {unavailable ? (
          <div className="qibla-fallback">
            <svg
              viewBox="0 0 300 300"
              aria-label="Arah peta kiblat relatif terhadap tampilan"
              role="img"
            >
              <circle cx="150" cy="150" r="115" fill="none" stroke="#6b9c88" strokeWidth="2" />
              <text x="150" y="24" textAnchor="middle" fill="#365b46">
                U
              </text>
              <path
                d="M150 60 170 172 150 156 130 172Z"
                fill="#357a58"
                transform={`rotate(${difference} 150 150)`}
              />
            </svg>
            <p>Mode peta · WebGL 3D tidak tersedia</p>
          </div>
        ) : (
          <Scene bearing={bearing} heading={heading} aligned={aligned} onUnavailable={failed} />
        )}
        <div className="qibla-room-top">
          <span>
            <Compass size={13} />
            MASJIDIL HARAM · 3D
          </span>
          <span>{Math.round(heading)}°</span>
        </div>
        <div className="qibla-crosshair" aria-hidden="true">
          <i />
          <i />
        </div>
        <div className="qibla-direction" role="status">
          {mode === 'sensor' && !received ? (
            <>
              <strong>Menunggu kompas…</strong>
              <span>Pegang ponsel tegak dan putar perlahan.</span>
            </>
          ) : aligned ? (
            <>
              <Check size={22} />
              <strong>{mode === 'sensor' ? 'Perkiraan arah sejajar' : 'Tampilan sejajar'}</strong>
              <span>
                {mode === 'sensor'
                  ? 'Pertahankan posisi ponsel.'
                  : 'Mode manual tidak mengukur arah ponsel.'}
              </span>
            </>
          ) : (
            <>
              <strong>
                {difference < 0 ? 'Putar ke kiri' : 'Putar ke kanan'}{' '}
                {Math.abs(Math.round(difference))}°
              </strong>
              <span>
                {mode === 'sensor'
                  ? 'Putar badan bersama ponsel secara perlahan.'
                  : 'Geser ruang untuk menemukan Ka’bah.'}
              </span>
            </>
          )}
        </div>
        <div className="qibla-turn-controls">
          <button aria-label="Putar tampilan ke kiri" onClick={() => rotate(-15)}>
            <ArrowLeft size={20} />
          </button>
          <span>{mode === 'sensor' && received ? 'Sensor aktif' : 'Simulasi manual'}</span>
          <button aria-label="Putar tampilan ke kanan" onClick={() => rotate(15)}>
            <ArrowRight size={20} />
          </button>
        </div>
      </section>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="qibla-facts">
        <div>
          <strong>{bearing.toFixed(1).replace('.', ',')}°</strong>
          <span>Kiblat dari utara sejati</span>
        </div>
        <div>
          <strong>{Math.round(distance).toLocaleString('id-ID')} km</strong>
          <span>Jarak menuju Ka’bah</span>
        </div>
      </div>
      <p className="qibla-instruction">
        Ruang 3D tanpa kamera. Aktifkan sensor untuk mengikuti putaran ponsel; mode manual hanya
        mengubah tampilan. Jauhkan ponsel dari benda magnet dan kalibrasi kompas bila arahnya
        melompat. Pembacaan sensor dapat memakai utara magnetik.
      </p>
    </>
  );
}
