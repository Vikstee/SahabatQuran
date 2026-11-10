'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  Home,
  NotebookPen,
  Route,
  Users,
  UserRound,
  Play,
  Compass,
  BookMarked,
  Download,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useApp } from './app-provider';
import { Loading } from './ui';
import { useAudioControls as useAudio } from '@/features/quran/audio-provider';
import dynamic from 'next/dynamic';
const MiniPlayer = dynamic(() => import('@/features/quran/mini-player'));
const PrayerNotifications = dynamic(() => import('@/features/prayer/notifications'));
const items = [
  ['/', 'Beranda', Home],
  ['/quran', 'Al-Qur’an', BookOpen],
  ['/perjalanan', 'Perjalanan', Route],
  ['/kelompok', 'Kelompok', Users],
  ['/jurnal', 'Jurnal', NotebookPen],
] as const;
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const home = pathname === '/';
  const player = useAudio();
  const { ready, data, user, storageAvailable } = useApp();
  const scroll = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [online, setOnline] = useState(true);
  const [install, setInstall] = useState<(Event & { prompt: () => Promise<void> }) | null>(null);
  const titles: Record<string, string> = {
    quran: 'Al-Qur’an',
    salat: 'Jadwal salat',
    kiblat: 'Arah kiblat',
    perjalanan: 'Perjalanan belajar',
    kelompok: 'Belajar bersama',
    jurnal: 'Jurnal pribadi',
    pengaturan: 'Ruang pribadimu',
    mulai: 'Selamat datang',
    kajian: 'Kajian pilihan',
    doa: 'Doa harian',
    akun: 'Akun Sahabat Qur’an',
    tersimpan: 'Ayat tersimpan',
  };
  const section = pathname.split('/')[1];
  const title = home ? 'Sahabat Qur’an' : (titles[section] ?? 'Sahabat Qur’an');
  const screen = home
    ? '04'
    : ((
        {
          quran: pathname.split('/')[2] ? '09' : '07',
          perjalanan: '12',
          kelompok: '19',
          jurnal: '23',
          pengaturan: '25',
          salat: '05',
          kiblat: '06',
        } as Record<string, string>
      )[section] ?? '01');
  useEffect(() => {
    scroll.current?.scrollTo(0, 0);
    const active = document.activeElement;
    const interacting =
      active instanceof HTMLElement &&
      (active.isContentEditable || !!active.closest('a, button, summary, input, textarea, select'));
    if (!interacting) titleRef.current?.focus({ preventScroll: true });
    document.title = `${title} · Sahabat Qur’an`;
  }, [pathname, title]);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    const capture = (event: Event) => {
      event.preventDefault();
      setInstall(event as Event & { prompt: () => Promise<void> });
    };
    window.addEventListener('beforeinstallprompt', capture);
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production')
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      window.removeEventListener('beforeinstallprompt', capture);
    };
  }, []);
  return (
    <div className="app-layout">
      <a href="#main-content" className="skip-link">
        Langsung ke konten
      </a>
      <aside className="desktop-sidebar">
        <Link prefetch={false} href="/" className="desktop-brand">
          <span className="brandmark">
            <BookOpen size={23} />
          </span>
          Sahabat Qur’an
          <span className="brand-dot" />
        </Link>
        <p className="sidebar-tagline">
          Dekat dengan ayat.
          <br />
          Dekat dengan hati.
        </p>
        <nav aria-label="Navigasi desktop">
          {items.map(([href, label, Icon]) => (
            <Link
              prefetch={false}
              key={href}
              href={href}
              className={(href === '/' ? home : pathname.startsWith(href)) ? 'selected' : ''}
            >
              <Icon size={20} aria-hidden="true" />
              {label}
            </Link>
          ))}
          <Link prefetch={false} href="/salat">
            <Compass size={20} aria-hidden="true" />
            Salat & kiblat
          </Link>
          <Link prefetch={false} href="/kajian">
            <Play size={20} aria-hidden="true" />
            Kajian pilihan
          </Link>
          <Link prefetch={false} href="/doa">
            <BookMarked size={20} aria-hidden="true" />
            Doa harian
          </Link>
          <Link prefetch={false} href="/quran/audio">
            <Play size={20} aria-hidden="true" />
            Pemutar audio
          </Link>
          <Link prefetch={false} href="/game">
            <BookMarked size={20} aria-hidden="true" />
            Game edukatif
          </Link>
          <Link prefetch={false} href="/asisten">
            <BookOpen size={20} aria-hidden="true" />
            Asisten Al-Qur’an
          </Link>
          <Link prefetch={false} href="/panduan">
            <NotebookPen size={20} aria-hidden="true" />
            Blog & panduan
          </Link>
        </nav>
        <div className="sidebar-bottom">
          <span className="eyebrow">SATU AYAT, SATU HIKMAH</span>
          <p>
            Luangkan waktu kecil.
            <br />
            Temukan makna yang tinggal.
          </p>
          {install && (
            <button
              className="button secondary"
              onClick={() => {
                void install.prompt();
                setInstall(null);
              }}
            >
              <Download size={17} />
              Pasang aplikasi
            </button>
          )}
          <Link prefetch={false} href="/pengaturan" className="sidebar-account">
            <span className="avatar">{data.name.slice(0, 2).toUpperCase()}</span>
            <span>
              <strong>{data.name}</strong>
              <small>{user ? 'Akun terhubung' : 'Ruang pribadi di perangkat ini'}</small>
            </span>
            <UserRound size={18} />
          </Link>
        </div>
      </aside>
      <main
        className={`phone fresh-edition ${home ? 'is-home' : ''} ${data.showTranslation ? '' : 'hide-translation'}`}
        data-audio={player.track && pathname !== '/quran/audio' ? 'true' : undefined}
        data-ui-screen={screen}
        data-reader={section === 'quran' && pathname.split('/')[2] ? 'true' : undefined}
        data-large={data.largeArabic}
      >
        <header className="app-header">
          {home ? (
            <span className="brandmark">
              <BookOpen size={21} aria-hidden="true" />
            </span>
          ) : (
            <Link
              prefetch={false}
              href={pathname.split('/').length > 2 ? `/${section}` : '/'}
              className="icon-button"
              aria-label="Kembali"
            >
              <ArrowLeft size={21} />
            </Link>
          )}
          <h2 ref={titleRef} tabIndex={-1}>
            {title}
          </h2>
          <details className="app-menu">
            <summary aria-label="Buka menu profil">
              <span className="header-avatar" aria-hidden="true">
                {data.name.slice(0, 2).toUpperCase()}
              </span>
            </summary>
            <nav aria-label="Menu profil dan fitur">
              {[
                ['/pengaturan', 'Profil & pengaturan'],
                ['/akun', user ? 'Kelola akun' : 'Masuk / daftar'],
                ['/quran/audio', 'Pemutar audio'],
                ['/game', 'Game edukatif'],
                ['/asisten', 'Asisten Al-Qur’an'],
                ['/panduan', 'Blog & panduan'],
                ['/doa', 'Doa & dzikir'],
                ['/salat/bulanan', 'Jadwal bulanan'],
              ].map(([href, label]) => (
                <Link
                  prefetch={false}
                  key={href}
                  href={href}
                  onClick={(e) => e.currentTarget.closest('details')?.removeAttribute('open')}
                >
                  {label}
                </Link>
              ))}
            </nav>
          </details>
        </header>
        {!online && (
          <div className="connection-banner" role="status">
            Sedang offline · bacaan yang tersimpan tetap bisa dibuka.
          </div>
        )}
        {!storageAvailable && (
          <div className="connection-banner" role="alert">
            Penyimpanan tidak tersedia. Unduh catatanmu agar tidak hilang.
          </div>
        )}
        <div className="scroll" ref={scroll}>
          <div className="content" id="main-content">
            {ready ? children : <Loading />}
          </div>
        </div>
        <MiniPlayer />
        {ready && <PrayerNotifications />}
        <nav className="bottom-nav" aria-label="Navigasi utama">
          {items.map(([href, label, Icon]) => {
            const active = href === '/' ? home : pathname.startsWith(href);
            return (
              <Link
                prefetch={false}
                key={href}
                href={href}
                className={`nav-item ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="icon" size={21} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </main>
    </div>
  );
}
