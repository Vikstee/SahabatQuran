'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, RotateCcw, Search } from 'lucide-react';
import { ButtonLink, Empty, ErrorMessage, Loading } from '@/components/ui';
import DuaAnimation from './dua-animation';
import { duaTheme, type Dua } from './dua-themes';

export default function Doas({ id }: { id?: string }) {
  const [doas, setDoas] = useState<Dua[] | null>(null),
    [error, setError] = useState(''),
    [query, setQuery] = useState(''),
    [group, setGroup] = useState('Semua');
  useEffect(() => {
    const controller = new AbortController();
    fetch('/data/doas.json', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((value) => {
        if (!Array.isArray(value)) throw new Error();
        setDoas(value);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError('Doa belum dapat dimuat. Coba muat ulang halaman.');
      });
    return () => controller.abort();
  }, []);
  if (!doas) return error ? <ErrorMessage>{error}</ErrorMessage> : <Loading />;
  if (id) {
    const index = doas.findIndex((doa) => String(doa.id) === id);
    return index < 0 ? (
      <Empty art="book" title="Doa tidak ditemukan.">
        <ButtonLink href="/doa">Kumpulan doa</ButtonLink>
      </Empty>
    ) : (
      <DuaDetail key={id} doa={doas[index]} previous={doas[index - 1]} next={doas[index + 1]} />
    );
  }
  const found = doas.filter(
    (doa) =>
      (group === 'Semua' || doa.grup === group) &&
      `${doa.nama} ${doa.idn} ${doa.tag?.join(' ')}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="dua-library">
      <header className="dua-library-heading">
        <span className="eyebrow">UNTUK SETIAP KEADAAN</span>
        <h1>Doa & dzikir</h1>
      </header>
      <div className="dua-filters">
        <label className="search-field">
          <Search size={19} aria-hidden="true" />
          <input
            type="search"
            aria-label="Cari doa"
            placeholder="Cari doa atau dzikir"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className="web-field">
          Kategori
          <select value={group} onChange={(event) => setGroup(event.target.value)}>
            <option>Semua</option>
            {[...new Set(doas.map((doa) => doa.grup))].filter(Boolean).map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="dua-result-count" role="status">
        {found.length} bacaan
      </p>
      <div className="dua-grid">
        {found.map((doa) => (
          <Link prefetch={false} key={doa.id} className="dua-card" href={`/doa/${doa.id}`}>
            <span className="dua-card-art">
              <Image
                src={`/assets/dua-clips-action/${duaTheme(doa)}.png`}
                alt=""
                width={1280}
                height={880}
                sizes="104px"
                className="dua-card-thumbnail"
              />
            </span>
            <span className="dua-card-copy">
              <strong>{doa.nama}</strong>
              <small>{doa.grup}</small>
            </span>
            <ChevronRight size={17} aria-hidden="true" />
          </Link>
        ))}
      </div>
      {!found.length && (
        <Empty art="book" title="Doa belum ditemukan.">
          <p>Coba kata atau kategori lainnya.</p>
        </Empty>
      )}
      <p className="reader-source">Sumber: EQuran.id.</p>
    </div>
  );
}

function DuaDetail({ doa, previous, next }: { doa: Dua; previous?: Dua; next?: Dua }) {
  const [count, setCount] = useState(0);
  const [latin, setLatin] = useState(true),
    [translation, setTranslation] = useState(true);
  const theme = duaTheme(doa),
    dhikr = /dzikir|istighfar/i.test(doa.grup);
  return (
    <article className="dua-detail">
      <header className="dua-detail-heading">
        <span className="eyebrow">{doa.grup}</span>
        <h1>{doa.nama}</h1>
      </header>
      <DuaAnimation theme={theme} title={doa.nama} />
      <section className="dua-reading" aria-label="Bacaan doa">
        <div className="dua-reading-options">
          <label>
            <input
              type="checkbox"
              checked={latin}
              onChange={(event) => setLatin(event.target.checked)}
            />
            Latin
          </label>
          <label>
            <input
              type="checkbox"
              checked={translation}
              onChange={(event) => setTranslation(event.target.checked)}
            />
            Arti
          </label>
        </div>
        <p className="arabic" lang="ar" dir="rtl">
          {doa.ar}
        </p>
        {latin && <p className="verse-latin">{doa.tr}</p>}
        {translation && <p className="dua-translation">{doa.idn}</p>}
      </section>
      {dhikr && (
        <section className="dua-counter" aria-label="Penghitung dzikir">
          <div>
            <h2>Penghitung dzikir</h2>
            <button className="text-link" disabled={!count} onClick={() => setCount(0)}>
              <RotateCcw size={15} />
              Reset
            </button>
          </div>
          <button
            className="dua-counter-tap"
            onClick={() => setCount((value) => value + 1)}
            aria-label="Tambah hitungan dzikir"
          >
            <strong key={count} className="dua-count-number">
              {count}
            </strong>
            <span>Ketuk untuk menghitung</span>
          </button>
          <span className="sr-only" role="status">
            {count} hitungan
          </span>
        </section>
      )}
      <details className="disclosure">
        <summary>Rujukan & keterangan</summary>
        <div className="disclosure-body">
          <p className="saved-text">
            {doa.tentang?.replace(/<[^>]*>/g, '') ||
              'Rincian rujukan belum disediakan penyedia untuk bacaan ini.'}
          </p>
          <p className="tiny-source">Sumber: EQuran.id · Doa & Dzikir API</p>
        </div>
      </details>
      <nav className="dua-pagination" aria-label="Bacaan doa lainnya">
        {previous && (
          <Link prefetch={false} href={`/doa/${previous.id}`}>
            <ArrowLeft size={17} />
            <span>
              Sebelumnya<small>{previous.nama}</small>
            </span>
          </Link>
        )}
        {next && (
          <Link prefetch={false} href={`/doa/${next.id}`}>
            <span>
              Berikutnya<small>{next.nama}</small>
            </span>
            <ArrowRight size={17} />
          </Link>
        )}
      </nav>
      <ButtonLink href="/doa" secondary>
        Kumpulan doa & dzikir
      </ButtonLink>
    </article>
  );
}
