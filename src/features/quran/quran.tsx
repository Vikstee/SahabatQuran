'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronRight,
  Leaf,
  Search,
  PencilLine,
  X,
  Play,
  Share2,
  BookOpen,
  Headphones,
} from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { Art, ButtonLink, Empty, ErrorMessage, Loading, Photo } from '@/components/ui';
import type { FeatureProps } from '@/components/feature-router';
import type { Surah, SurahDetail } from '@/lib/types';
import { useQuran } from './use-quran';
import { useAudioControls as useAudio } from './audio-provider';
import ReaderPlayer from './reader-player';
import dynamic from 'next/dynamic';
const AudioPlayer = dynamic(() => import('./audio-player'), { loading: Loading });
const Games = dynamic(() => import('./games'), { loading: Loading });

export default function Quran(props: FeatureProps) {
  const { data } = useApp();
  if (props.feature === 'tersimpan')
    return (
      <>
        <div className="page-intro illustrated-intro">
          <span className="eyebrow">AYAT YANG MENEMANI</span>
          <h1>
            Simpan ayatnya.
            <br />
            Temukan lagi maknanya.
          </h1>
          <Art name="bookmark" />
        </div>
        <span className="badge">{data.bookmarks.length} penanda pribadi</span>
        {data.bookmarks.length ? (
          <div className="reader-saved-list">
            {data.bookmarks.map((b) => (
              <Link
                prefetch={false}
                key={`${b.surah}:${b.ayah}`}
                href={`/quran/${b.surah}?ayat=${b.ayah}`}
                className="saved-verse-link"
              >
                <Bookmark size={18} />
                <span>
                  {b.name} · ayat {b.ayah}
                </span>
                <ChevronRight size={18} />
              </Link>
            ))}
          </div>
        ) : (
          <Empty art="bookmark" title="Ayat bermakna, selalu dekat.">
            <p>Saat membaca, ketuk ikon penanda pada ayat yang ingin kamu simpan.</p>
          </Empty>
        )}
        <ButtonLink href="/quran">Mulai membaca</ButtonLink>
      </>
    );
  if (props.segments[0] === 'audio') return <AudioPlayer />;
  if (props.segments[0] === 'hafalan') return <Games />;
  const id = props.segments[0] ? Number(props.segments[0]) : undefined;
  if (id !== undefined && (!Number.isInteger(id) || id < 1 || id > 114))
    return (
      <Empty art="book" title="Surah tidak ditemukan.">
        <ButtonLink href="/quran">Lihat daftar surah</ButtonLink>
      </Empty>
    );
  return id ? <Reader id={id} /> : <Catalog />;
}
function Catalog() {
  const { data: settings } = useApp();
  const { data: surahs, error, retry } = useQuran<Surah[]>();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Semua');
  const [sort, setSort] = useState('mushaf');
  const last = settings.lastRead;
  const found =
    surahs
      ?.filter(
        (s) =>
          (filter === 'Semua' || s.tempatTurun === filter) &&
          `${s.nomor} ${s.namaLatin} ${s.nama} ${s.arti}`
            .toLowerCase()
            .replace(/[-’']/g, '')
            .includes(query.toLowerCase().replace(/[-’']/g, '')),
      )
      .sort((a, b) =>
        sort === 'nama' ? a.namaLatin.localeCompare(b.namaLatin) : a.nomor - b.nomor,
      ) ?? [];
  return (
    <>
      <div className="page-intro illustrated-intro">
        <p className="eyebrow">RUANG TILAWAH</p>
        <h1>
          Dekat dengan ayat.
          <br />
          Dekat dengan hati.
        </h1>
        <Art name="book" />
      </div>
      <div className="quran-cover">
        <Photo name="quran" alt="Al-Qur’an pada rehal kayu" eager />
        <div>
          <span className="badge">{last ? 'LANJUTKAN BACAAN' : 'MULAI DARI SATU AYAT'}</span>
          <h2>{last?.name ?? 'Surah Al-Fatihah'}</h2>
          <p>{last ? `Terakhir dibaca · ayat ${last.ayah}` : 'Pembukaan · 7 ayat'}</p>
          <Link
            prefetch={false}
            className="hero-pill"
            href={`/quran/${last?.surah ?? 1}?ayat=${last?.ayah ?? 1}`}
          >
            Buka bacaan <ChevronRight size={18} />
          </Link>
        </div>
      </div>
      <div className="quran-feature-tabs">
        <Link prefetch={false} href="/quran/audio">
          <Headphones size={17} />
          Pemutar murottal
        </Link>
        <Link prefetch={false} href="/game">
          <Play size={17} />
          Game edukatif
        </Link>
        <Link prefetch={false} href="/asisten">
          <Search size={17} />
          Cari makna
        </Link>
      </div>
      <label className="search-field">
        <Search size={19} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama, nomor, atau arti surah"
          aria-label="Cari surah"
        />
      </label>
      <div className="filter-row" aria-label="Filter tempat turun">
        {['Semua', 'Mekah', 'Madinah'].map((f) => (
          <button
            key={f}
            className={`pill ${filter === f ? 'selected' : ''}`}
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="between">
        <h2>Daftar surah</h2>
        <label className="sort-select">
          Urutkan
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="mushaf">Urutan mushaf</option>
            <option value="nama">Nama A–Z</option>
          </select>
        </label>
      </div>
      {!surahs && !error && <Loading />}
      {error && (
        <>
          <ErrorMessage>{error}</ErrorMessage>
          <button className="button" onClick={retry}>
            Coba lagi
          </button>
        </>
      )}
      <p className="quiet-note" role="status">
        {surahs ? `${found.length} dari 114 surah` : 'Memuat daftar surah…'}
      </p>
      <div className="surah-list-v2">
        {found.map((s) => (
          <Link prefetch={false} key={s.nomor} href={`/quran/${s.nomor}`} className="surah-item">
            <span className="surah-number">{s.nomor}</span>
            <span>
              <strong>{s.namaLatin}</strong>
              <small>
                {s.arti} · {s.jumlahAyat} ayat
              </small>
            </span>
            <span className="surah-arabic" lang="ar" dir="rtl">
              {s.nama}
            </span>
          </Link>
        ))}
      </div>
      {surahs && !found.length && (
        <Empty art="book" title="Belum menemukan surah itu.">
          <p>Coba nama, arti, atau nomor surah lainnya.</p>
        </Empty>
      )}
      <div className="prayer-actions">
        <ButtonLink href="/tersimpan" secondary>
          <Bookmark size={16} />
          Ayat tersimpan
        </ButtonLink>
        <ButtonLink href="/game" secondary>
          <BookOpen size={16} />
          Latih hafalan
        </ButtonLink>
      </div>
      <p className="reader-source">
        Teks, transliterasi, terjemahan & tafsir: Kemenag RI melalui EQuran.id. Sumber dan rincian
        tersedia di{' '}
        <Link prefetch={false} href="/pengaturan/sumber">
          halaman sumber
        </Link>
        .
      </p>
    </>
  );
}
function Reader({ id }: { id: number }) {
  const { data: settings, setData, toggleBookmark, toast } = useApp();
  const { data: surah, error, retry } = useQuran<SurahDetail>(id);
  const [tadabbur, setTadabbur] = useState(false);
  const [tafsir, setTafsir] = useState<{ ayat: number; teks: string }[] | null>(null);
  const [tafsirAyah, setTafsirAyah] = useState<number | null>(null);
  const [tafsirError, setTafsirError] = useState('');
  const player = useAudio();
  const fab = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const lastTafsirButton = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!surah) return;
    const search = new URLSearchParams(location.search);
    const query = Number(search.get('ayat') ?? 1);
    const verse = surah.ayat.some((a) => a.nomorAyat === query) ? query : 1;
    setData((d) => ({ ...d, lastRead: { surah: id, ayah: verse, name: surah.namaLatin } }));
    if (!search.has('ayat')) return;
    const timer = setTimeout(
      () => document.getElementById(`verse-${verse}`)?.scrollIntoView({ block: 'start' }),
      100,
    );
    return () => clearTimeout(timer);
  }, [id, surah, setData]);
  useEffect(() => {
    if (!tadabbur) return;
    panel.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTadabbur(false);
        fab.current?.focus();
      }
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [tadabbur]);
  useEffect(() => {
    if (tafsirAyah === null) return;
    dialog.current?.showModal();
    return () => dialog.current?.close();
  }, [tafsirAyah]);
  async function showTafsir(n: number) {
    setTafsirAyah(n);
    setTafsirError('');
    if (tafsir) return;
    try {
      const response = await fetch(`/api/quran/${id}/tafsir`);
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (!Array.isArray(result.data?.tafsir)) throw new Error();
      setTafsir(result.data.tafsir);
    } catch {
      setTafsirError('Tafsir belum dapat dimuat. Periksa koneksi dan buka kembali.');
    }
  }
  function closeTafsir() {
    setTafsirAyah(null);
    dialog.current?.close();
    lastTafsirButton.current?.focus();
  }
  function jump(n: number) {
    document.getElementById(`verse-${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (surah) setData((d) => ({ ...d, lastRead: { surah: id, ayah: n, name: surah.namaLatin } }));
  }
  if (error)
    return (
      <>
        <ErrorMessage>{error}</ErrorMessage>
        <button className="button" onClick={retry}>
          Coba lagi
        </button>
      </>
    );
  if (!surah) return <Loading />;
  return (
    <>
      <div className="reader-heading">
        <span className="eyebrow">
          SURAH {id} · {surah.tempatTurun}
        </span>
        <div className="between">
          <div>
            <h1>{surah.namaLatin}</h1>
            <p>
              {surah.arti} · {surah.jumlahAyat} ayat lengkap
            </p>
          </div>
          <span className="reader-surah-name" lang="ar" dir="rtl">
            {surah.nama}
          </span>
        </div>
      </div>
      <ReaderPlayer surah={surah} />
      <div
        className="reader-controls"
        role="group"
        aria-label="Pengaturan tampilan ayat"
        tabIndex={0}
      >
        <label>
          Ke ayat
          <select aria-label="Lompat ke ayat" onChange={(e) => jump(Number(e.target.value))}>
            {surah.ayat.map((v) => (
              <option key={v.nomorAyat}>{v.nomorAyat}</option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={settings.showTranslation}
            onChange={(e) => setData((d) => ({ ...d, showTranslation: e.target.checked }))}
          />
          Terjemahan
        </label>
        <label>
          <input
            type="checkbox"
            checked={settings.showLatin}
            onChange={(e) => setData((d) => ({ ...d, showLatin: e.target.checked }))}
          />
          Latin
        </label>
        <label>
          <input
            type="checkbox"
            checked={settings.largeArabic}
            onChange={(e) => setData((d) => ({ ...d, largeArabic: e.target.checked }))}
          />
          Arab besar
        </label>
      </div>
      <div className="reader-verses">
        {surah.ayat.map((v) => {
          const saved = settings.bookmarks.some((b) => b.surah === id && b.ayah === v.nomorAyat);
          return (
            <article className="reader-verse" key={v.nomorAyat} id={`verse-${v.nomorAyat}`}>
              <div className="reader-verse-head">
                <span className="verse-index">{v.nomorAyat}</span>
                <span>
                  {surah.namaLatin} · {v.nomorAyat}
                </span>
                <button
                  className={`icon-button verse-save ${saved ? 'is-saved' : ''}`}
                  aria-label={`${saved ? 'Hapus penanda' : 'Simpan'} ayat ${v.nomorAyat}`}
                  aria-pressed={saved}
                  onClick={() => {
                    toggleBookmark({ surah: id, ayah: v.nomorAyat, name: surah.namaLatin });
                    toast(saved ? 'Penanda dihapus.' : 'Ayat tersimpan.');
                  }}
                >
                  <Bookmark size={19} />
                </button>
              </div>
              <p className="arabic" lang="ar" dir="rtl">
                {v.teksArab}{' '}
                <span className="verse-end">۝{v.nomorAyat.toLocaleString('ar-EG')}</span>
              </p>
              {settings.showLatin && <p className="verse-latin">{v.teksLatin}</p>}
              <p className="verse-translation">{v.teksIndonesia}</p>
              <div className="verse-tools">
                <button
                  className="text-link"
                  aria-label={`Putar ayat ${v.nomorAyat}`}
                  onClick={() =>
                    player.play(
                      {
                        id: `verse-${id}-${v.nomorAyat}`,
                        surah: id,
                        verse: v.nomorAyat,
                        name: surah.namaLatin,
                        arabicName: surah.nama,
                        meaning: surah.arti,
                        audio: v.audio,
                      },
                      surah.ayat.map((a) => ({
                        id: `verse-${id}-${a.nomorAyat}`,
                        surah: id,
                        verse: a.nomorAyat,
                        name: surah.namaLatin,
                        arabicName: surah.nama,
                        meaning: surah.arti,
                        audio: a.audio,
                      })),
                    )
                  }
                >
                  <Play size={15} />
                  Dengar
                </button>
                <button
                  className="text-link"
                  onClick={(e) => {
                    lastTafsirButton.current = e.currentTarget;
                    void showTafsir(v.nomorAyat);
                  }}
                >
                  <BookOpen size={15} />
                  Tafsir
                </button>
                <Link
                  prefetch={false}
                  className="text-link"
                  href={`/jurnal/baru?surah=${id}&ayat=${v.nomorAyat}&nama=${encodeURIComponent(surah.namaLatin)}`}
                >
                  <PencilLine size={15} />
                  Catatan
                </Link>
                <button
                  className="text-link"
                  aria-label={`Bagikan ayat ${v.nomorAyat}`}
                  onClick={async () => {
                    const text = `${surah.namaLatin} (${id}): ${v.nomorAyat}\n${v.teksArab}\n${v.teksIndonesia}\nSumber: EQuran.id / Kemenag RI`;
                    try {
                      if (navigator.share) await navigator.share({ text });
                      else {
                        await navigator.clipboard.writeText(text);
                        toast('Ayat disalin.');
                      }
                    } catch {
                      toast('Ayat belum dibagikan.');
                    }
                  }}
                >
                  <Share2 size={15} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <div className="reader-end">
        <Leaf size={22} />
        <strong>Selesai membaca {surah.namaLatin}</strong>
        <span>
          {surah.jumlahAyat} dari {surah.jumlahAyat} ayat tersedia
        </span>
        <div className="prayer-actions">
          {id > 1 && (
            <ButtonLink href={`/quran/${id - 1}`} secondary>
              Surah sebelumnya
            </ButtonLink>
          )}
          {id < 114 && (
            <ButtonLink href={`/quran/${id + 1}`} secondary>
              Surah berikutnya
            </ButtonLink>
          )}
        </div>
      </div>
      <p className="reader-source">
        Teks & terjemahan: Kemenag RI melalui EQuran.id.
        <br />
        Tafsir adalah rujukan sumber; catatan adalah refleksi pribadimu.
      </p>
      <div className="reader-floating">
        {tadabbur && (
          <section
            ref={panel}
            className="tadabbur-popover"
            role="region"
            aria-label="Menu tadabbur"
          >
            <div className="between">
              <span className="eyebrow">RUANG TADABBUR</span>
              <button
                className="icon-button"
                aria-label="Tutup menu tadabbur"
                onClick={() => {
                  setTadabbur(false);
                  fab.current?.focus();
                }}
              >
                <X size={18} />
              </button>
            </div>
            <h2>Dari ayat, jadi hikmah.</h2>
            <p>Baca, pahami, lalu tulis refleksimu.</p>
            <ButtonLink href="/perjalanan">Perjalanan belajar</ButtonLink>
            <ButtonLink href="/jurnal" secondary>
              Jurnal pribadi
            </ButtonLink>
          </section>
        )}
        <button
          ref={fab}
          className="tadabbur-fab"
          aria-expanded={tadabbur}
          onClick={() => setTadabbur((o) => !o)}
        >
          <Leaf size={20} />
          Tadabbur
        </button>
      </div>
      <dialog ref={dialog} className="app-dialog" onCancel={() => setTafsirAyah(null)}>
        <div className="between">
          <h2>Tafsir · ayat {tafsirAyah}</h2>
          <button className="icon-button" aria-label="Tutup tafsir" onClick={closeTafsir}>
            <X size={19} />
          </button>
        </div>
        <p className="tiny-source">{surah.namaLatin} · Kemenag RI melalui EQuran.id</p>
        {tafsirError ? (
          <ErrorMessage>{tafsirError}</ErrorMessage>
        ) : tafsir ? (
          <p className="saved-text">
            {tafsir.find((t) => t.ayat === tafsirAyah)?.teks?.replace(/<[^>]*>/g, '') ??
              'Tafsir ayat ini belum tersedia dari sumber.'}
          </p>
        ) : (
          <Loading />
        )}
      </dialog>
    </>
  );
}
