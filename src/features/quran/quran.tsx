'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronRight,
  ChevronDown,
  Leaf,
  Search,
  PencilLine,
  X,
  Play,
  Share2,
  BookOpen,
  Check,
  SlidersHorizontal,
} from 'lucide-react';
import { FeatureIcon } from '@/components/feature-icon';
import { useApp } from '@/components/app-provider';
import { Art, ButtonLink, Empty, ErrorMessage, Loading, Photo } from '@/components/ui';
import type { FeatureProps } from '@/components/feature-router';
import type { Surah, SurahDetail } from '@/lib/types';
import { useQuran } from './use-quran';
import { useAudioControls as useAudio } from './audio-provider';
import ReaderPlayer from './reader-player';
import ReadingSession, {
  ReadingCheck,
  ReadingStatus,
} from '@/features/journey/khatam/reading-session';
import { resumeReading } from '@/features/journey/khatam/reading-checks';
import TajwidLegend from './tajwid-legend';
import { recordReading, toggleMemorized } from './progress';
import { tajwidRules, type TajwidRule, type TajwidIndex, type TajwidSurah } from './tajwid';
import { useTajwid } from './use-tajwid';
import { readerVerseTracks } from './reader-tracks';
import AudioFollow from './audio-follow';
import ArabicText from './arabic-text';
import QuranNumber from './quran-number';
import { scrollReaderElement } from './scroll-reader';
import dynamic from 'next/dynamic';
const AudioPlayer = dynamic(() => import('./audio-player'), { loading: Loading });
const Games = dynamic(() => import('./games'), { loading: Loading });
const QuranHistory = dynamic(() => import('./history'), { loading: Loading });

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
  if (props.segments[0] === 'riwayat') return <QuranHistory />;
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
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [tajwidFilter, setTajwidFilter] = useState<TajwidRule | ''>('');
  const tajwid = useTajwid<TajwidIndex>('index');
  const last = resumeReading(settings);
  const found =
    surahs
      ?.filter(
        (s) =>
          (filter === 'Semua' || s.tempatTurun === filter) &&
          (!tajwidFilter || !!tajwid.data?.surahs[s.nomor]?.[tajwidFilter]) &&
          `${s.nomor} ${s.namaLatin} ${s.nama} ${s.arti}`
            .toLowerCase()
            .replace(/[-’']/g, '')
            .includes(query.toLowerCase().replace(/[-’']/g, '')),
      )
      .sort((a, b) =>
        sort === 'nama' ? a.namaLatin.localeCompare(b.namaLatin) : a.nomor - b.nomor,
      ) ?? [];
  return (
    <div className="quran-catalog">
      <header className="quran-catalog-intro">
        <div>
          <p className="eyebrow">RUANG TILAWAH</p>
          <h1>Al-Qur’an</h1>
        </div>
        <span lang="ar" dir="rtl">
          القرآن الكريم
        </span>
      </header>
      <div className="quran-cover quran-catalog-cover">
        <Photo name="quran" alt="Al-Qur’an pada rehal kayu" eager />
        <div>
          <span className="catalog-cover-label">{last ? 'LANJUTKAN BACAAN' : 'MULAI MEMBACA'}</span>
          <h2>{last?.name ?? 'Surah Al-Fatihah'}</h2>
          <p>{last ? `Lanjutkan · ayat ${last.ayah}` : 'Pembukaan · 7 ayat'}</p>
          <Link
            prefetch={false}
            className="hero-pill"
            href={`/quran/${last?.surah ?? 1}?ayat=${last?.ayah ?? 1}`}
          >
            Buka bacaan <ChevronRight size={18} />
          </Link>
        </div>
      </div>
      <nav className="catalog-shortcuts" aria-label="Fitur Al-Qur’an">
        <Link prefetch={false} href="/quran/riwayat" aria-label="Riwayat bacaan dan hafalan">
          <span className="catalog-shortcut-icon">
            <FeatureIcon name="history" />
          </span>
          <span>Riwayat</span>
        </Link>
        <Link prefetch={false} href="/quran/audio">
          <span className="catalog-shortcut-icon">
            <FeatureIcon name="headphones" />
          </span>
          <span>Murottal</span>
        </Link>
        <Link prefetch={false} href="/game">
          <span className="catalog-shortcut-icon">
            <FeatureIcon name="quiz" />
          </span>
          <span>Kuis</span>
        </Link>
        <Link prefetch={false} href="/asisten">
          <span className="catalog-shortcut-icon">
            <FeatureIcon name="ai-chat" />
          </span>
          <span>Cari makna</span>
        </Link>
      </nav>
      <section className="catalog-library" aria-labelledby="catalog-list-title">
        <label className="search-field catalog-search">
          <Search size={19} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, nomor, atau arti surah"
            aria-label="Cari surah"
          />
        </label>
        <div className="catalog-list-heading">
          <h2 id="catalog-list-title">Daftar surah</h2>
          <p className="catalog-result-count" role="status">
            {surahs ? `${found.length} dari 114 surah` : 'Memuat surah…'}
          </p>
        </div>
        <div className="catalog-toolbar">
          <div className="catalog-regions" role="group" aria-label="Filter tempat turun">
            {['Semua', 'Mekah', 'Madinah'].map((f) => (
              <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {f}
              </button>
            ))}
          </div>
          <button
            className="catalog-filter-toggle"
            aria-expanded={optionsOpen}
            aria-controls="catalog-filter-options"
            onClick={() => setOptionsOpen(!optionsOpen)}
          >
            <SlidersHorizontal size={17} aria-hidden="true" />
            <span>
              Filter<span className="sr-only"> dan urutan</span>
            </span>
            {(tajwidFilter || sort !== 'mushaf') && <i aria-hidden="true" />}
          </button>
        </div>
        <div className="catalog-filter-options" id="catalog-filter-options" hidden={!optionsOpen}>
          <label>
            Urutkan
            <select
              aria-label="Urutkan surah"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="mushaf">Urutan mushaf</option>
              <option value="nama">Nama A–Z</option>
            </select>
          </label>
          <label>
            Filter hukum tajwid
            <select
              aria-label="Filter hukum tajwid"
              value={tajwidFilter}
              disabled={!tajwid.data}
              onChange={(e) => setTajwidFilter(e.target.value as TajwidRule | '')}
            >
              <option value="">Semua hukum</option>
              {Object.entries(tajwidRules).map(([code, rule]) => (
                <option value={code} key={code}>
                  {rule.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {tajwid.error && <ErrorMessage>{tajwid.error}</ErrorMessage>}
        {!surahs && !error && <Loading />}
        {error && (
          <>
            <ErrorMessage>{error}</ErrorMessage>
            <button className="button" onClick={retry}>
              Coba lagi
            </button>
          </>
        )}
        <div className="surah-list-v2">
          {found.map((s) => (
            <Link
              prefetch={false}
              key={s.nomor}
              href={`/quran/${s.nomor}${tajwidFilter ? `?tajwid=${tajwidFilter}` : ''}`}
              className="surah-item"
            >
              <QuranNumber value={s.nomor} className="surah-number" />
              <span className="surah-description">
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
      </section>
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
        Kemenag RI · EQuran.id ·{' '}
        <Link prefetch={false} href="/pengaturan/sumber">
          Sumber bacaan
        </Link>
        .
      </p>
    </div>
  );
}
function Reader({ id }: { id: number }) {
  const { data: settings, setData, toggleBookmark, toast } = useApp();
  const { data: surah, error, retry } = useQuran<SurahDetail>(id);
  const [tafsir, setTafsir] = useState<{ ayat: number; teks: string }[] | null>(null);
  const [tafsirAyah, setTafsirAyah] = useState<number | null>(null);
  const [tafsirError, setTafsirError] = useState('');
  const player = useAudio();
  const [tajwidFilter, setTajwidFilter] = useState<TajwidRule | ''>('');
  const [hafalanFilter, setHafalanFilter] = useState('all');
  const tajwid = useTajwid<TajwidSurah>(id, !!settings.showTajwid || !!tajwidFilter);
  const dialog = useRef<HTMLDialogElement>(null);
  const lastTafsirButton = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!surah) return;
    const search = new URLSearchParams(location.search);
    const query = Number(search.get('ayat') ?? 1);
    const verse = surah.ayat.some((a) => a.nomorAyat === query) ? query : 1;
    const rule = search.get('tajwid');
    if (!rule || !Object.hasOwn(tajwidRules, rule))
      setData((d) => recordReading(d, { surah: id, ayah: verse, name: surah.namaLatin }));
    if (rule && Object.hasOwn(tajwidRules, rule)) {
      setTajwidFilter(rule as TajwidRule);
      setData((d) => ({ ...d, showTajwid: true }));
    }
    if (!search.has('ayat')) return;
    const timer = setTimeout(
      () => document.getElementById(`verse-${verse}`)?.scrollIntoView({ block: 'start' }),
      100,
    );
    return () => clearTimeout(timer);
  }, [id, surah, setData]);
  useEffect(() => {
    if (!surah) return;
    const scroll = document.querySelector('.phone .scroll');
    if (!scroll) return;
    let timer: ReturnType<typeof setTimeout>;
    const remember = () => {
      const top = document.querySelector('.app-header')!.getBoundingClientRect().bottom;
      const bottom = scroll.getBoundingClientRect().bottom - 100;
      const candidates = Array.from(document.querySelectorAll<HTMLElement>('.reader-verse'))
        .map((element) => {
          const box = element.getBoundingClientRect();
          return {
            ayah: Number(element.id.replace('verse-', '')),
            visible: Math.max(0, Math.min(box.bottom, bottom) - Math.max(box.top, top)),
          };
        })
        .sort((a, b) => b.visible - a.visible);
      if (candidates[0]?.visible > 40)
        setData((d) =>
          recordReading(d, { surah: id, ayah: candidates[0].ayah, name: surah.namaLatin }),
        );
    };
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(remember, 1200);
    };
    scroll.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      scroll.removeEventListener('scroll', onScroll);
    };
  }, [id, surah, setData]);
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
    setTajwidFilter('');
    setHafalanFilter('all');
    requestAnimationFrame(() => {
      const verse = document.getElementById(`verse-${n}`);
      if (verse) scrollReaderElement(verse, true);
    });
    if (surah) setData((d) => recordReading(d, { surah: id, ayah: n, name: surah.namaLatin }));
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
  const matching = new Set(
    surah.ayat
      .filter((verse) => {
        const memorized =
          settings.memorized?.some((row) => row.surah === id && row.ayah === verse.nomorAyat) ??
          false;
        return (
          (!tajwidFilter ||
            tajwid.data?.verses[verse.nomorAyat]?.some(
              (segment) => segment.rule === tajwidFilter,
            )) &&
          (hafalanFilter === 'all' || (hafalanFilter === 'memorized' ? memorized : !memorized))
        );
      })
      .map((verse) => verse.nomorAyat),
  );
  return (
    <ReadingSession
      surah={surah}
      blocked={tafsirAyah !== null}
      onAdvance={() => {
        setTajwidFilter('');
        setHafalanFilter('all');
      }}
    >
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
      <ReadingStatus />
      <section className="reader-controls" aria-label="Pengaturan dan filter bacaan">
        <div className="reader-controls-heading">
          <h2>Pengaturan bacaan</h2>
          <Link className="text-link" prefetch={false} href="/quran/riwayat">
            Lihat riwayat
          </Link>
        </div>
        <details className="reader-filter-options">
          <summary>
            <span>Filter dan tampilan</span>
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <div className="reader-filter-fields">
            <label>
              Ke ayat
              <select aria-label="Lompat ke ayat" onChange={(e) => jump(Number(e.target.value))}>
                {surah.ayat.map((v) => (
                  <option key={v.nomorAyat}>{v.nomorAyat}</option>
                ))}
              </select>
            </label>
            <label>
              Hafalan
              <select
                aria-label="Filter hafalan ayat"
                value={hafalanFilter}
                onChange={(e) => setHafalanFilter(e.target.value)}
              >
                <option value="all">Semua ayat</option>
                <option value="memorized">Sudah hafal</option>
                <option value="learning">Belum hafal</option>
              </select>
            </label>
            <label className="reader-tajwid-filter">
              Hukum tajwid
              <select
                aria-label="Hukum tajwid ayat"
                disabled={!tajwid.data || !settings.showTajwid}
                value={tajwidFilter}
                onChange={(e) => setTajwidFilter(e.target.value as TajwidRule | '')}
              >
                <option value="">Semua hukum</option>
                {Object.entries(tajwidRules).map(([code, rule]) => (
                  <option key={code} value={code}>
                    {rule.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="reader-display-options" role="group" aria-label="Tampilan bacaan">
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
            <label>
              <input
                type="checkbox"
                checked={!!settings.showTajwid}
                onChange={(e) => {
                  setData((d) => ({ ...d, showTajwid: e.target.checked }));
                  if (!e.target.checked) setTajwidFilter('');
                }}
              />
              Warna tajwid
            </label>
          </div>
        </details>
        {settings.showTajwid && (
          <details className="tajwid-guide-disclosure">
            <summary>
              <span>Panduan warna tajwid</span>
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <TajwidLegend key={tajwidFilter} rule={tajwidFilter} />
          </details>
        )}
      </section>
      {tajwid.error && settings.showTajwid && (
        <ErrorMessage>{tajwid.error} Teks standar tetap tersedia.</ErrorMessage>
      )}
      {settings.showTajwid &&
        tajwid.data &&
        Object.values(tajwid.data.verses).some((value) => value === null) && (
          <p className="quiet-note">
            Anotasi sumber belum valid untuk sebagian ayat surah ini. Ayat tersebut tetap memakai
            teks standar tanpa warna.
          </p>
        )}
      {(tajwidFilter || hafalanFilter !== 'all') && (
        <p className="quiet-note" role="status">
          {matching.size} dari {surah.jumlahAyat} ayat sesuai filter. Nomor ayat tetap mengikuti
          mushaf.
        </p>
      )}
      {!matching.size && (
        <Empty art="book" title="Belum ada ayat yang sesuai filter.">
          <button
            className="button secondary"
            onClick={() => {
              setTajwidFilter('');
              setHafalanFilter('all');
            }}
          >
            Tampilkan semua ayat
          </button>
        </Empty>
      )}
      <div className="reader-verses">
        <AudioFollow
          surah={id}
          version={`${settings.showTajwid}:${!!tajwid.data}`}
          reveal={() => {
            setTajwidFilter('');
            setHafalanFilter('all');
          }}
        />
        {surah.ayat.map((v) => {
          const saved = settings.bookmarks.some((b) => b.surah === id && b.ayah === v.nomorAyat);
          const memorized =
            settings.memorized?.some((row) => row.surah === id && row.ayah === v.nomorAyat) ??
            false;
          const segments = tajwid.data?.verses[v.nomorAyat];
          const hidden = !matching.has(v.nomorAyat);
          return (
            <article
              className="reader-verse"
              hidden={hidden}
              key={v.nomorAyat}
              id={`verse-${v.nomorAyat}`}
            >
              <div className="reader-verse-head">
                <QuranNumber value={v.nomorAyat} className="verse-index" />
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
                <ArabicText
                  text={v.teksArab}
                  segments={settings.showTajwid ? (segments ?? undefined) : undefined}
                />{' '}
                <span className="verse-end">۝{v.nomorAyat.toLocaleString('ar-EG')}</span>
              </p>
              {settings.showLatin && <p className="verse-latin">{v.teksLatin}</p>}
              <p className="verse-translation">{v.teksIndonesia}</p>
              <div className="verse-tools">
                <button
                  className="text-link"
                  aria-label={`${memorized ? 'Hapus hafalan' : 'Tandai hafal'} ayat ${v.nomorAyat}`}
                  aria-pressed={memorized}
                  onClick={() =>
                    setData((d) =>
                      toggleMemorized(d, { surah: id, ayah: v.nomorAyat, name: surah.namaLatin }),
                    )
                  }
                >
                  <Check size={15} />
                  {memorized ? 'Sudah hafal' : 'Tandai hafal'}
                </button>
                <ReadingCheck surah={id} ayah={v.nomorAyat} />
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
                        followText: true,
                      },
                      readerVerseTracks(surah),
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
        <strong>
          {tajwidFilter || hafalanFilter !== 'all'
            ? 'Akhir hasil filter'
            : `Selesai membaca ${surah.namaLatin}`}
        </strong>
        <span>
          {matching.size} dari {surah.jumlahAyat} ayat ditampilkan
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
      <p className="reader-source">Teks & terjemahan: Kemenag RI melalui EQuran.id.</p>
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
    </ReadingSession>
  );
}
