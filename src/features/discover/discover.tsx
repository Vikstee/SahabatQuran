'use client';
import Link from 'next/link';
import { ArrowUpRight, BookOpen, Play } from 'lucide-react';
import { ButtonLink, Card, Empty, Photo } from '@/components/ui';
import type { FeatureProps } from '@/components/feature-router';
import Doas from './doas';
const studies = [
  {
    id: 'tafsir-ilmi',
    title: 'Mengenal ayat-ayat semesta',
    category: 'Tafsir Ilmi',
    photo: 'mountains',
    description:
      'Video kajian tafsir ilmi dari Lajnah Pentashihan Mushaf Al-Qur’an, Kementerian Agama RI.',
    url: 'https://quran.kemenag.go.id/channel-lpmq',
    source: 'LPMQ Kemenag RI',
  },
  {
    id: 'pustaka',
    title: 'Pustaka untuk memahami makna',
    category: 'Buku & tafsir',
    photo: 'quran',
    description:
      'Koleksi resmi buku tafsir, kajian tematik, serta panduan membaca dari Pustaka Lajnah.',
    url: 'https://pustakalajnah.kemenag.go.id/',
    source: 'Pustaka Lajnah Kemenag RI',
  },
  {
    id: 'quran-kemenag',
    title: 'Baca tafsir dari rujukan resmi',
    category: 'Al-Qur’an',
    photo: 'arches',
    description: 'Bacaan, terjemahan, dan tafsir melalui layanan Qur’an Kemenag.',
    url: 'https://quran.kemenag.go.id/',
    source: 'Kementerian Agama RI',
  },
];
export default function Discover({ feature, segments }: FeatureProps) {
  if (feature === 'doa') return <Doas id={segments[0]} />;
  const study = studies.find((s) => s.id === segments[0]);
  if (segments[0] && !study)
    return (
      <Empty title="Kajian tidak ditemukan.">
        <ButtonLink href="/kajian">Daftar kajian</ButtonLink>
      </Empty>
    );
  if (study)
    return (
      <>
        <section className="course-hero">
          <div className="detail-cover">
            <Photo name={study.photo} eager />
            <span className="badge">{study.category}</span>
          </div>
          <div className="course-hero-copy">
            <span className="eyebrow">BELAJAR DARI SUMBERNYA</span>
            <h1>{study.title}</h1>
          </div>
        </section>
        <Card>
          <span className="badge">{study.source}</span>
          <p>{study.description}</p>
          <a href={study.url} className="button" target="_blank" rel="noopener noreferrer">
            Buka sumber resmi <ArrowUpRight size={17} />
          </a>
          <p className="quiet-note">
            Materi dibuka pada situs penyedia. Katalog ini tidak menjadwalkan acara atau mengklaim
            adanya kajian langsung.
          </p>
        </Card>
        <ButtonLink href="/jurnal/baru" secondary>
          Tulis hikmah setelah belajar
        </ButtonLink>
      </>
    );
  return (
    <>
      <div className="page-intro">
        <p className="eyebrow">RUANG BELAJAR & INSPIRASI</p>
        <h1>
          Ilmu yang dekat.
          <br />
          Hati yang bertumbuh.
        </h1>
        <p className="muted">Video, tafsir, dan pustaka dari lembaga resmi.</p>
      </div>
      {studies.map((s) => (
        <Link prefetch={false} key={s.id} className="study-card" href={`/kajian/${s.id}`}>
          <Photo name={s.photo} />
          <span className="study-card-play">
            <Play size={22} />
          </span>
          <div>
            <span className="badge">{s.category}</span>
            <h2>{s.title}</h2>
            <p>{s.source}</p>
            <span className="text-link">
              Lihat kajian <ArrowUpRight size={16} />
            </span>
          </div>
        </Link>
      ))}
      <ButtonLink href="/perjalanan" secondary>
        <BookOpen size={17} />
        Sesi belajar terpandu
      </ButtonLink>
    </>
  );
}
