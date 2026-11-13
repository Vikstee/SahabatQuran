'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronRight,
  Compass,
  Flag,
  LockKeyhole,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Route,
  X,
} from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { Loading } from '@/components/ui';
import {
  activeCycle,
  beginCycle,
  coverage,
  idsInRange,
  juzRanges,
  partCount,
  progress,
  rangeLabel,
  ranges,
  removeSession,
  saveSession,
  verseRef,
  verseId,
} from './progress';
import { resumeReading } from './reading-checks';
import { ReadingRangeForm } from './range-form';
import { stops } from './locations';
import { cityAccess } from './exploration';
import LocationMedia from './location-media';
import MapFrame, { type MapFrameHandle } from './map-frame';

const World = dynamic(() => import('./world'), {
  ssr: false,
  loading: () => (
    <div className="khatam-world-loading" role="status">
      <Loading />
    </div>
  ),
});
export default function KhatamJourney() {
  const { data, setData, toast } = useApp();
  const cycle = activeCycle(data);
  const stats = useMemo(() => progress(cycle), [cycle]);
  const [selected, setSelected] = useState(1);
  const [unavailable, setUnavailable] = useState(false);
  const onUnavailable = useCallback(() => setUnavailable(true), []);
  const onSelect = useCallback((n: number) => setSelected(n), []);
  const [explore, setExplore] = useState(false);
  const mapFrame = useRef<MapFrameHandle>(null);
  const [zoom, setZoom] = useState(1),
    [reset, setReset] = useState(0);
  const [target, setTarget] = useState(''),
    [error, setError] = useState('');
  const [manual, setManual] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const access = useMemo(() => cityAccess(stats.read), [stats.read]);
  const openCities = access.filter((area) => area.open).length;
  const stop = stops[selected - 1];
  const reached = !!cycle && access[selected - 1].open;
  const [travel, setTravel] = useState({ number: 1, serial: 0 });
  const onVisit = useCallback(
    (number: number) => {
      setData((current) => {
        const active = activeCycle(current);
        if (
          !active ||
          active.visited.includes(number) ||
          !cityAccess(coverage(active))[number - 1]?.open
        )
          return current;
        return {
          ...current,
          khatam: {
            ...current.khatam!,
            cycles: current.khatam!.cycles.map((item) =>
              item.id === active.id ? { ...item, visited: [...item.visited, number] } : item,
            ),
          },
        };
      });
    },
    [setData],
  );
  const draft = data.khatam?.draft;
  const last = resumeReading(data);
  const resume = last
    ? { verse: verseId(last.surah, last.ayah), part: 0 }
    : cycle?.cursor && !cycle.completedAt && !stats.read.has(cycle.cursor.verse)
      ? cycle.cursor
      : { verse: stats.next || 1, part: 0 };
  const next = verseRef(stats.next || 1),
    anchor = verseRef(resume.verse);
  const resumeHref = `/quran/${anchor.surah}?ayat=${anchor.ayah}&bagian=${resume.part}&khatam=1`;
  const percent = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(
    stats.fraction * 100,
  );
  const juz = juzRanges.map(({ from, to }) => ({
    from,
    to,
    read: idsInRange(from, to).filter((id) => stats.read.has(id)).length,
  }));
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: data.location.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const date = (at: string) =>
    new Intl.DateTimeFormat('id-ID', {
      timeZone: data.location.timezone,
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(at));
  return (
    <div className="khatam-page">
      <header className="khatam-page-heading">
        <div>
          <span className="eyebrow">SATU BACAAN, SATU LANGKAH</span>
          <h1>Jejak Khatam</h1>
        </div>
        <Link prefetch={false} className="text-link" href="/perjalanan">
          Sesi tadabbur <ChevronRight size={16} />
        </Link>
      </header>
      <div className="khatam-overview">
        <MapFrame ref={mapFrame}>
          {({ fullscreen, enter, exit }) => (
            <section className="khatam-map-shell" aria-label="Peta perjalanan khatam">
              <div className="khatam-map-heading">
                {fullscreen && (
                  <button
                    type="button"
                    className="khatam-fullscreen-back"
                    data-exit-fullscreen
                    aria-label="Kembali dari layar penuh"
                    onClick={() => {
                      setExplore(false);
                      exit();
                    }}
                  >
                    <ArrowLeft size={19} /> Kembali
                  </button>
                )}
                <span>
                  <MapPin size={15} /> {stop.name}
                </span>
                <span>{openCities} / 30 wilayah terbuka</span>
              </div>
              <div className={`khatam-world ${explore && fullscreen ? 'is-exploring' : ''}`}>
                {unavailable ? (
                  <div
                    className="khatam-map-fallback"
                    role="img"
                    aria-label="Peta 30 wilayah bertema juz"
                  >
                    <svg viewBox="0 0 600 280" aria-hidden="true">
                      <path
                        d="M45 205 C100 30 200 245 285 120 S445 30 555 75"
                        fill="none"
                        stroke="#ac9e80"
                        strokeWidth="8"
                        strokeLinecap="round"
                      />
                      {stops.map((item, i) => (
                        <circle
                          key={i}
                          cx={45 + i * 17.5}
                          cy={170 - Math.sin(i / 5) * 45 - i * 2}
                          r={item.number === selected ? 9 : 4}
                          fill={access[i].open ? '#1f6653' : '#b4a789'}
                        />
                      ))}
                      <circle
                        cx="45"
                        cy="205"
                        r="9"
                        fill="#245e49"
                        stroke="#fffdf5"
                        strokeWidth="3"
                      />
                      <text x="12" y="245">
                        Lokasi awal · Juz 1
                      </text>
                      <g transform="translate(536 55)">
                        <path d="M0 8 18 0 36 8 18 16Z" fill="#40403a" />
                        <path d="M0 8 18 16 18 42 0 34Z" fill="#252a25" />
                        <path d="M18 16 36 8 36 34 18 42Z" fill="#161e1b" />
                        <path d="M0 14 18 22 36 14" fill="none" stroke="#c5a45a" strokeWidth="3" />
                        <path d="M26 25 31 23 31 34 26 36Z" fill="#c5a45a" />
                      </g>
                      <text x="375" y="40">
                        Ka’bah · tujuan akhir
                      </text>
                    </svg>
                    <p>
                      Perangkat ini belum dapat menampilkan game 3D. Bacaan dan penguncian wilayah
                      tetap tersedia di bawah.
                    </p>
                  </div>
                ) : (
                  <World
                    key={cycle?.id ?? 'preview'}
                    journeyId={cycle?.id ?? 'preview'}
                    openCities={openCities}
                    selected={selected}
                    explore={explore && fullscreen}
                    zoom={zoom}
                    reset={reset}
                    travel={travel}
                    onSelect={onSelect}
                    onVisit={onVisit}
                    onUnavailable={onUnavailable}
                  />
                )}
                <div className="khatam-map-caption">
                  <span className="khatam-location-dot" />{' '}
                  {explore && fullscreen
                    ? 'Jelajah bebas di wilayah terbuka'
                    : 'Pilih wilayah untuk melihat syarat dan rujukannya'}
                </div>
              </div>
              <div className="khatam-map-toolbar">
                <button
                  className={`text-link ${explore && fullscreen ? 'selected' : ''}`}
                  aria-pressed={explore && fullscreen}
                  disabled={unavailable}
                  onClick={() => {
                    if (!fullscreen) {
                      setExplore(true);
                      enter();
                    } else setExplore(!explore);
                  }}
                >
                  <Compass size={16} />{' '}
                  {explore && fullscreen ? 'Lihat seluruh peta' : 'Mainkan karakter'}
                </button>
                <div>
                  <button
                    className="icon-button"
                    aria-label="Perkecil peta"
                    disabled={unavailable || zoom <= 0.7}
                    onClick={() => setZoom((z) => Math.max(0.7, z - 0.2))}
                  >
                    <Minus size={17} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label="Perbesar peta"
                    disabled={unavailable || zoom >= 2.4}
                    onClick={() => setZoom((z) => Math.min(2.4, z + 0.2))}
                  >
                    <Plus size={17} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label="Atur ulang peta"
                    disabled={unavailable}
                    onClick={() => {
                      setZoom(1);
                      setReset((r) => r + 1);
                    }}
                  >
                    <RotateCcw size={16} />
                  </button>
                </div>
              </div>
              {fullscreen && explore && !unavailable && (
                <details className="khatam-explore-hint">
                  <summary>Kontrol permainan</summary>
                  <p>Tombol arah / W A S D untuk berjalan. Geser untuk memutar kamera.</p>
                </details>
              )}
            </section>
          )}
        </MapFrame>
        <aside className="khatam-progress-card" aria-label="Progres khatam">
          <span className="eyebrow">{cycle ? 'PERJALANAN TILAWAHMU' : 'MULAI DARI SATU AYAT'}</span>
          {cycle ? (
            <>
              <div className="khatam-progress-number">
                <strong>
                  {percent}
                  <small>%</small>
                </strong>
                <Flag size={22} />
              </div>
              <progress max="1" value={stats.fraction} aria-label="Cakupan bacaan khatam" />
              <p>
                <strong>{stats.read.size.toLocaleString('id-ID')}</strong> dari 6.236 ayat selesai
              </p>
              <div className="khatam-progress-facts">
                <span>
                  <strong>{juz.filter((row) => row.read === row.to - row.from + 1).length}</strong>{' '}
                  / 30 juz lengkap
                </span>
                <span>
                  <strong>{cycle.sessions.length}</strong> sesi tersimpan
                </span>
              </div>
              {cycle.targetDate && (
                <p className="quiet-note">
                  Target:{' '}
                  {new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(
                    new Date(`${cycle.targetDate}T12:00:00`),
                  )}
                </p>
              )}
              {cycle.completedAt ? (
                <div className="khatam-complete">
                  <Check size={21} />
                  <h2>Alhamdulillah, khatam.</h2>
                  <p>6.236 ayat selesai dibaca.</p>
                </div>
              ) : (
                <>
                  <Link prefetch={false} className="button" href={resumeHref}>
                    <BookOpen size={17} /> {draft ? 'Lanjutkan sesi baca' : 'Lanjutkan membaca'}{' '}
                    <ArrowRight size={17} />
                  </Link>
                  <p className="khatam-resume-label">
                    {rangeLabel(resume.verse)}
                    {resume.part > 0
                      ? ` · bagian ${resume.part + 1}/${partCount(resume.verse)}`
                      : ''}
                  </p>
                  {stats.next && stats.next !== resume.verse && (
                    <Link
                      prefetch={false}
                      className="text-link"
                      href={`/quran/${next.surah}?ayat=${next.ayah}&khatam=1`}
                    >
                      Bagian belum selesai: {next.name} {next.ayah}
                    </Link>
                  )}
                  {draft && (
                    <p className="khatam-draft-note">
                      Metode {draft.method === 'voice' ? 'voice tracker' : 'manual check'} ·{' '}
                      {draft.paused ? 'Dijeda' : 'Aktif'}
                    </p>
                  )}
                </>
              )}
            </>
          ) : (
            <>
              <h2>
                Bekal kecil.
                <br />
                Perjalanan berarti.
              </h2>
            </>
          )}
          {(!cycle || cycle.completedAt) && (
            <form
              className="khatam-start-form"
              onSubmit={(event) => {
                event.preventDefault();
                try {
                  const result = beginCycle(data, target || null, crypto.randomUUID());
                  setData((current) => ({ ...current, khatam: result.khatam }));
                  setError('');
                  toast('Perjalanan khatam dimulai.');
                } catch (cause) {
                  setError(
                    cause instanceof Error ? cause.message : 'Perjalanan belum dapat dimulai.',
                  );
                }
              }}
            >
              <label>
                Target khatam <span>(opsional)</span>
                <input
                  type="date"
                  min={today}
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                />
              </label>
              {error && <p role="alert">{error}</p>}
              <button className="button" type="submit">
                <Route size={17} />
                {cycle ? 'Mulai khatam berikutnya' : 'Mulai perjalanan'}
              </button>
            </form>
          )}
        </aside>
      </div>
      <section className="khatam-stop-section" aria-label="Wilayah perjalanan">
        <div className="section-heading">
          <h2>Wilayah perjalanan</h2>
          <span className="badge">{selected} / 30</span>
        </div>
        <div className="khatam-stop-list" role="group" aria-label="Pilih persinggahan">
          {stops.map((item) => (
            <button
              key={item.number}
              aria-label={`Persinggahan ${item.number}: ${item.name}${access[item.number - 1].open ? ', terbuka' : ', terkunci'}`}
              aria-pressed={selected === item.number}
              className={`${selected === item.number ? 'selected' : ''} ${access[item.number - 1].open ? 'reached' : 'locked'}`}
              onClick={() => setSelected(item.number)}
            >
              {item.number}
              {!access[item.number - 1].open && <LockKeyhole size={10} aria-hidden="true" />}
            </button>
          ))}
        </div>
        <article className="khatam-sirah-card">
          <div className="khatam-sirah-symbol" aria-hidden="true">
            <MapPin size={27} />
            <span>{String(selected).padStart(2, '0')}</span>
          </div>
          <div>
            <span className="eyebrow">
              JUZ {selected} · {access[selected - 1].open ? 'Wilayah terbuka' : 'Wilayah terkunci'}
            </span>
            <h2>{stop.name}</h2>
            {access[selected - 1].open ? (
              <>
                <p>{stop.story}</p>
                <ul className="khatam-scene-elements">
                  {stop.elements.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <LocationMedia number={selected} />
                <Link
                  prefetch={false}
                  className="text-link"
                  href={`/quran/${stop.surah}?ayat=${stop.ayah}&khatam=1`}
                >
                  Baca rujukan · Surah {stop.surah}:{stop.ayah}
                  {stop.through !== stop.ayah ? `–${stop.through}` : ''} <ArrowRight size={14} />
                </Link>
                <div className="khatam-region-actions">
                  <button
                    className="button"
                    disabled={unavailable}
                    onClick={() => {
                      setTravel({ number: selected, serial: travel.serial + 1 });
                      setExplore(true);
                      mapFrame.current?.enter();
                      requestAnimationFrame(() => {
                        const scroller = document.querySelector('.phone .scroll'),
                          map = document.querySelector('.khatam-map-shell');
                        if (scroller && map)
                          scroller.scrollTo({
                            top:
                              scroller.scrollTop +
                              map.getBoundingClientRect().top -
                              scroller.getBoundingClientRect().top -
                              12,
                            behavior: 'instant',
                          });
                      });
                    }}
                  >
                    <Compass size={16} /> Masuki wilayah
                  </button>
                  {reached && cycle?.visited.includes(selected) && (
                    <span className="quiet-note">
                      <Check size={14} /> Lokasi sudah dikenali
                    </span>
                  )}
                </div>
              </>
            ) : (
              <div className="khatam-locked-note">
                <LockKeyhole size={18} />
                <p>Selesaikan Juz 1–{selected - 1} untuk membuka wilayah ini.</p>
                <Link prefetch={false} className="text-link" href={resumeHref}>
                  Lanjutkan bacaan yang belum selesai <ArrowRight size={15} />
                </Link>
              </div>
            )}
          </div>
        </article>
      </section>
      {cycle && (
        <>
          <section className="khatam-juz-section">
            <div className="section-heading">
              <h2>Cakupan 30 juz</h2>
              <span className="badge">Progres bacaan</span>
            </div>
            <div className="khatam-juz-grid">
              {juz.map((row, i) => {
                const remaining =
                  idsInRange(row.from, row.to).find((id) => !stats.read.has(id)) ?? row.from;
                const reference = verseRef(remaining),
                  complete = row.read === row.to - row.from + 1;
                return (
                  <Link
                    key={i}
                    prefetch={false}
                    href={`/quran/${reference.surah}?ayat=${reference.ayah}&khatam=1`}
                    className={complete ? 'is-complete' : ''}
                    aria-label={`Juz ${i + 1}, ${row.read} dari ${row.to - row.from + 1} ayat`}
                  >
                    <span>
                      Juz {i + 1}
                      {complete && <Check size={14} />}
                    </span>
                    <progress
                      max={row.to - row.from + 1}
                      value={row.read}
                      aria-label={`Progres Juz ${i + 1}`}
                    />
                    <small>
                      {row.read} / {row.to - row.from + 1} ayat
                    </small>
                  </Link>
                );
              })}
            </div>
          </section>
          {!cycle.completedAt && (
            <section className="khatam-manual">
              <button
                className="text-link"
                aria-expanded={manual}
                onClick={() => setManual(!manual)}
              >
                <Plus size={16} /> Catat bacaan dari mushaf atau sesi sebelumnya
              </button>
              {manual && (
                <>
                  <p>
                    Masukkan rentang yang sudah kamu baca. Membaca ulang tetap tercatat sebagai
                    sesi, tanpa menggandakan cakupan khatam.
                  </p>
                  <ReadingRangeForm
                    label="Simpan rentang bacaan"
                    onAdd={(verses) => {
                      try {
                        const result = saveSession(data, {
                          id: crypto.randomUUID(),
                          at: new Date().toISOString(),
                          source: 'manual',
                          verses,
                          activeSeconds: 0,
                        });
                        setData((current) => ({ ...current, khatam: result.khatam }));
                        toast('Rentang bacaan disimpan.');
                        setError('');
                      } catch (cause) {
                        setError(
                          cause instanceof Error ? cause.message : 'Rentang belum tersimpan.',
                        );
                      }
                    }}
                  />
                  {error && <p role="alert">{error}</p>}
                </>
              )}
            </section>
          )}
          <section className="khatam-session-history">
            <div className="section-heading">
              <h2>Catatan perjalanan</h2>
              <span>{cycle.sessions.length} sesi</span>
            </div>
            {!cycle.sessions.length && (
              <p className="quiet-note">
                Bacaan yang kamu simpan akan muncul di sini. Kamu bisa melanjutkan membaca atau
                mencatat rentang secara manual.
              </p>
            )}
            {cycle.sessions.slice(0, 20).map((session) => (
              <article key={session.id} className="khatam-history-row">
                <BookOpen size={18} aria-hidden="true" />
                <div>
                  <strong>
                    {session.verses.length} ayat ·{' '}
                    {session.source === 'manual' ? 'Catatan manual' : 'Sesi baca'}
                  </strong>
                  <p>
                    {ranges(session.verses)
                      .map((row) => rangeLabel(row.from, row.to))
                      .join('; ')}
                  </p>
                  <small>{date(session.at)}</small>
                  {pendingDelete === session.id ? (
                    <div className="khatam-delete-confirm">
                      <p>Hapus sesi ini dan hitung ulang progres?</p>
                      <button
                        className="text-link"
                        onClick={() => {
                          setData((current) => removeSession(current, session.id));
                          setPendingDelete(null);
                        }}
                      >
                        Ya, hapus sesi
                      </button>
                      <button className="text-link" onClick={() => setPendingDelete(null)}>
                        Batal
                      </button>
                    </div>
                  ) : null}
                </div>
                <button
                  className="icon-button"
                  aria-label={`Hapus sesi ${rangeLabel(session.verses[0])}`}
                  onClick={() => setPendingDelete(session.id)}
                >
                  <X size={16} />
                </button>
              </article>
            ))}
            {cycle.sessions.length > 20 && (
              <details>
                <summary>Lihat {cycle.sessions.length - 20} sesi sebelumnya</summary>
                {cycle.sessions.slice(20).map((session) => (
                  <div className="khatam-history-row" key={session.id}>
                    <div>
                      <strong>
                        {session.verses.length} ayat · {date(session.at)}
                      </strong>
                      <p>
                        {ranges(session.verses)
                          .map((row) => rangeLabel(row.from, row.to))
                          .join('; ')}
                      </p>
                    </div>
                  </div>
                ))}
              </details>
            )}
          </section>
        </>
      )}
      {(data.khatam?.cycles.length ?? 0) > 1 && (
        <details className="khatam-past-cycles">
          <summary>Perjalanan khatam sebelumnya</summary>
          {data.khatam?.cycles
            .filter((item) => item.id !== cycle?.id)
            .map((item) => (
              <p key={item.id}>
                {date(item.startedAt)} · {coverage(item).size} ayat ·{' '}
                {item.completedAt ? 'Khatam selesai' : 'Tersimpan'}
              </p>
            ))}
        </details>
      )}
    </div>
  );
}
