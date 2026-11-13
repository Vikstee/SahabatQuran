'use client';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronRight } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { Art, Photo, SectionHeading } from '@/components/ui';
import { AllFeaturesIcon, FeatureIcon } from '@/components/feature-icon';
import { appFeatures, defaultHomeFeatures } from '@/lib/features';
import { useNow } from '@/features/prayer/use-now';
import { PrayerWidget } from '@/features/prayer/prayer-widget';
import { dayCycle } from '@/features/prayer/day-cycle';
import HomeDaylight from './daylight';
import { resumeReading } from '@/features/journey/khatam/reading-checks';
import { studies } from '@/features/discover/studies';
import VideoCard from '@/features/discover/study-video-card';
export default function Home() {
  const { data } = useApp();
  const now = useNow();
  const sky = dayCycle(data.location, now);
  const last = resumeReading(data);
  return (
    <>
      <section className="home-masthead" data-phase={sky.phase}>
        {sky.phase !== 'night' && <HomeDaylight />}
        <div className="fresh-greeting">
          <div>
            <p>Assalamu’alaikum,</p>
            <h1>{data.name}</h1>
          </div>
        </div>
        <Link
          prefetch={false}
          className="home-prayer-link"
          href="/salat"
          aria-label="Buka jadwal salat"
        >
          <PrayerWidget place={data.location} now={now} />
        </Link>
      </section>
      <section className="service-dock" aria-label="Akses cepat">
        <div className="quick-grid">
          {(data.homeFeatures ?? defaultHomeFeatures)
            .map((id) => appFeatures.find((feature) => feature.id === id)!)
            .map((feature) => (
              <Link prefetch={false} className="quick-action" key={feature.id} href={feature.href}>
                <FeatureIcon name={feature.art} />
                <span>{feature.label}</span>
              </Link>
            ))}
          <Link prefetch={false} className="quick-action" href="/fitur">
            <AllFeaturesIcon />
            <span>Lihat semua</span>
          </Link>
        </div>
      </section>
      <section className="home-discovery">
        {last && (
          <Link
            prefetch={false}
            className="khatam-reader-link"
            href={`/quran/${last.surah}?ayat=${last.ayah}&khatam=1`}
          >
            <Art name="book" />
            <span>
              Lanjutkan bacaan
              <small>
                {last.name} · ayat {last.ayah}
              </small>
            </span>
            <ArrowRight size={17} />
          </Link>
        )}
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
          <Art name="learning-video" />
          <div>
            <strong>Belajar dari sumber tepercaya</strong>
            <small>Tafsir, ilmu, dan hikmah · LPMQ Kemenag</small>
          </div>
          <span className="line-go">
            <ChevronRight size={19} />
          </span>
        </Link>
        <div
          className="home-study-rail"
          role="region"
          aria-label="Video kajian pilihan"
          tabIndex={0}
        >
          {studies.map((study) => (
            <VideoCard key={study.id} study={study} />
          ))}
        </div>
        <nav className="home-extra-links" aria-label="Fitur harian">
          <Link prefetch={false} href="/doa">
            <FeatureIcon name="dua" />
            <span>Doa harian</span>
            <ChevronRight size={15} aria-hidden="true" />
          </Link>
          <Link prefetch={false} href="/mulai">
            <FeatureIcon name="target" />
            <span>Ritme belajar</span>
            <ChevronRight size={15} aria-hidden="true" />
          </Link>
        </nav>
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
