'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, Play, Search } from 'lucide-react';
import { Art, ButtonLink, Card, Empty, ErrorMessage, Loading, Photo } from '@/components/ui';
import type { FeatureProps } from '@/components/feature-router';
type Doa = {
  id: number;
  nama: string;
  ar: string;
  tr: string;
  idn: string;
  grup: string;
  tag: string[];
  tentang: string;
};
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
function Doas({ id }: { id?: string }) {
  const [doas, setDoas] = useState<Doa[] | null>(null),
    [error, setError] = useState(''),
    [query, setQuery] = useState(''),
    [group, setGroup] = useState('Semua');
  useEffect(() => {
    const c = new AbortController();
    fetch('/data/doas.json', { signal: c.signal })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => {
        if (!Array.isArray(d)) throw new Error();
        setDoas(d);
      })
      .catch(() => {
        if (!c.signal.aborted) setError('Doa belum dapat dimuat. Coba muat ulang halaman.');
      });
    return () => c.abort();
  }, []);
  if (!doas) return error ? <ErrorMessage>{error}</ErrorMessage> : <Loading />;
  const selected = doas.find((d) => String(d.id) === id);
  if (id)
    return selected ? (
      <>
        <span className="eyebrow">{selected.grup}</span>
        <h1>{selected.nama}</h1>
        <Card className="scripture-feature">
          <p className="arabic" lang="ar" dir="rtl">
            {selected.ar}
          </p>
          <p className="verse-latin">{selected.tr}</p>
          <p>{selected.idn}</p>
        </Card>
        <details className="disclosure" open>
          <summary>Rujukan & keterangan</summary>
          <div className="disclosure-body">
            <p className="saved-text">
              {selected.tentang?.replace(/<[^>]*>/g, '') ||
                'Rincian rujukan belum disediakan penyedia untuk bacaan ini.'}
            </p>
            <p className="tiny-source">Sumber: EQuran.id · Doa & Dzikir API</p>
          </div>
        </details>
        <ButtonLink href="/doa" secondary>
          Kembali ke kumpulan doa
        </ButtonLink>
      </>
    ) : (
      <Empty art="book" title="Doa tidak ditemukan.">
        <ButtonLink href="/doa">Kumpulan doa</ButtonLink>
      </Empty>
    );
  const found = doas.filter(
    (d) =>
      (group === 'Semua' || d.grup === group) &&
      `${d.nama} ${d.idn} ${d.tag?.join(' ')}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="page-intro illustrated-intro">
        <span className="eyebrow">DEKAT DALAM SETIAP KEADAAN</span>
        <h1>
          Doa yang menyertai
          <br />
          hari-harimu.
        </h1>
        <Art name="book" />
      </div>
      <label className="search-field">
        <Search size={19} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari doa, keadaan, atau kata…"
          aria-label="Cari doa"
        />
      </label>
      <label className="web-field">
        Kategori
        <select value={group} onChange={(e) => setGroup(e.target.value)}>
          <option>Semua</option>
          {[...new Set(doas.map((d) => d.grup))].filter(Boolean).map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </label>
      <p className="quiet-note" role="status">
        {found.length} bacaan doa & dzikir
      </p>
      {found.map((d) => (
        <Link prefetch={false} key={d.id} className="doa-row" href={`/doa/${d.id}`}>
          <span className="row-icon">
            <BookOpen size={21} />
          </span>
          <span>
            <strong>{d.nama}</strong>
            <small>{d.grup}</small>
          </span>
          <ArrowUpRight size={17} />
        </Link>
      ))}
      {!found.length && (
        <Empty art="book" title="Belum menemukan doa itu.">
          <p>Coba kata atau kategori lainnya.</p>
        </Empty>
      )}
      <p className="reader-source">
        Teks, latin, arti, dan rujukan dari EQuran.id. Bacaan dan rujukan ditampilkan sesuai data
        sumber.
      </p>
    </>
  );
}
