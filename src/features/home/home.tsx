'use client';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronRight, Sun, Play, BookOpen } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { Art, Photo, SectionHeading } from '@/components/ui';
import { useNow } from '@/features/prayer/use-now';
import { clockTime, nextPrayer } from '@/lib/prayer';
export default function Home() {
  const { data } = useApp();
  const now = useNow();
  const next = nextPrayer(data.location, now);
  const completed = data.completed.includes('keteguhan');
  return (
    <>
      <section className="home-masthead">
        <div className="fresh-greeting">
          <div>
            <p>Assalamu’alaikum,</p>
            <h1>{data.name}</h1>
          </div>
          <Link
            prefetch={false}
            href="/pengaturan"
            className="fresh-avatar"
            aria-label="Buka profil"
          >
            {data.name.slice(0, 2).toUpperCase()}
          </Link>
        </div>
        <Link prefetch={false} href="/salat" className="prayer-ribbon">
          <Sun size={16} aria-hidden="true" />
          <span>
            {next.name} <strong>{clockTime(next.time, data.location.timezone)}</strong>
          </span>
          <small>{data.location.name}</small>
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
        <Link
          prefetch={false}
          className="cinema-hero feature-tile"
          href={completed ? '/jurnal' : '/perjalanan/keteguhan'}
        >
          <Photo name="mountains" className="cinema-cover" eager />
          <div className="cinema-top">
            <span>PERJALANAN AL-KAHF</span>
            <span className="cinema-duration">15 menit</span>
          </div>
          <div className="cinema-copy">
            <small>{completed ? 'SESI HARI INI SELESAI' : 'SATU LANGKAH UNTUK HARI INI'}</small>
            <h2>
              {completed ? (
                <>
                  Hikmah hari ini,
                  <br />
                  sudah tersimpan.
                </>
              ) : (
                <>
                  Melihat nikmat
                  <br />
                  dengan hati.
                </>
              )}
            </h2>
            <div className="cinema-cta">
              <span>{completed ? 'Buka refleksimu' : 'Mulai sesi hari ini'}</span>
              <span className="round-go">
                <ArrowRight size={19} />
              </span>
            </div>
          </div>
        </Link>
      </section>
      <section className="service-dock" aria-label="Akses cepat">
        <div className="quick-grid">
          {[
            ['/quran', 'book', 'Al-Qur’an'],
            ['/salat', 'clock', 'Salat'],
            ['/kiblat', 'compass', 'Kiblat'],
            ['/tersimpan', 'bookmark', 'Tersimpan'],
          ].map(([href, art, label]) => (
            <Link prefetch={false} className="quick-action" key={href} href={href}>
              <Art name={art} />
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </section>
      <section className="home-discovery">
        <SectionHeading title="Pilih perjalananmu" href="/perjalanan" label="Jelajahi" />
        <div className="poster-rail" aria-label="Perjalanan pilihan" tabIndex={0}>
          {[
            ['arches', 'Belajar jadi bijak', 'Musa & Khidir · Al-Kahf', 'kebijaksanaan'],
            ['quran', 'Karakter mukmin', 'Al-Furqan · 63–77', 'karakter'],
            ['editorial-book', 'Awali Al-Fatihah', 'Pembuka · 7 ayat', 'fatihah'],
          ].map(([photo, title, meta, id]) => (
            <Link prefetch={false} key={id} className="poster-card" href={`/perjalanan/${id}`}>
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
      </section>
      <Link prefetch={false} className="journal-ribbon" href="/jurnal">
        <div>
          <span className="eyebrow">RUANG PRIBADIMU</span>
          <h2>
            Satu hikmah,
            <br />
            untuk diingat.
          </h2>
          <p>
            {data.entries.length} catatan tersimpan <ArrowRight size={15} />
          </p>
        </div>
        <Art name="journal" className="journal-object" />
      </Link>
      <section className="home-discovery">
        <SectionHeading title="Kajian untuk hati" href="/kajian" />
        <Link prefetch={false} className="community-line" href="/kajian">
          <span className="row-icon">
            <Play size={23} />
          </span>
          <div>
            <strong>Belajar dari sumber tepercaya</strong>
            <small>Tafsir, ilmu, dan hikmah · LPMQ Kemenag</small>
          </div>
          <span className="line-go">
            <ChevronRight size={19} />
          </span>
        </Link>
        <div className="home-extra-links">
          <Link prefetch={false} href="/doa">
            <BookOpen size={17} />
            Doa harian
          </Link>
          <Link prefetch={false} href="/mulai">
            Atur ritme belajarmu <ArrowRight size={15} />
          </Link>
        </div>
      </section>
      <section className="home-community">
        <SectionHeading title="Belajar bersama" href="/kelompok" label="Kelompok" />
        <Link prefetch={false} className="community-line" href="/kelompok">
          <Art name="community" />
          <div>
            <strong>{data.groups[0]?.name ?? 'Temukan lingkaran belajarmu'}</strong>
            <small>Ruang berbagi & bertumbuh</small>
          </div>
          <span className="line-go">
            <ChevronRight size={19} />
          </span>
        </Link>
      </section>
    </>
  );
}
