'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, Check, CircleCheck, Clock, Leaf, Play } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import {
  ButtonLink,
  Card,
  Empty,
  ErrorMessage,
  Loading,
  Photo,
  SectionHeading,
} from '@/components/ui';
import type { FeatureProps } from '@/components/feature-router';
import type { SurahDetail } from '@/lib/types';
import { useQuran } from '@/features/quran/use-quran';
import { courses } from './courses';
function Steps({ step }: { step: number }) {
  return (
    <div className="study-status">
      <div className="study-step-label">
        <span>LANGKAH KECIL, MAKNA BESAR</span>
        <strong>{step} dari 4</strong>
      </div>
      <ol className="study-path">
        {['Baca', 'Pahami', 'Refleksi', 'Selesai'].map((label, i) => (
          <li
            key={label}
            className={step === i + 1 ? 'current' : step > i + 1 ? 'done' : ''}
            aria-current={step === i + 1 ? 'step' : undefined}
          >
            <span>{step > i + 1 ? <Check size={12} /> : i + 1}</span>
            {label}
          </li>
        ))}
      </ol>
    </div>
  );
}
export default function Journey({ segments }: FeatureProps) {
  const { data } = useApp();
  const [filter, setFilter] = useState('Untukmu');
  if (!segments.length)
    return (
      <>
        <h1>Temukan ritmemu.</h1>
        <Link prefetch={false} className="journey-hero" href="/perjalanan/keteguhan">
          <Photo name="mountains" className="journey-photo" eager />
          <div className="journey-inner">
            <div className="between">
              <span className="badge gold">
                {data.completed.includes('keteguhan') ? 'Sesi selesai' : 'Perjalananmu dimulai'}
              </span>
              <small>Progres</small>
            </div>
            <span className="hero-kicker">SURAH AL-KAHF</span>
            <h2>
              Pondasi
              <br />
              Keteguhan Hati.
            </h2>
            <div className="between">
              <p>
                {data.completed.filter((x) => courses.some((c) => c.id === x)).length} dari{' '}
                {courses.length} sesi selesai
              </p>
              <strong>
                {Math.round(
                  (data.completed.filter((x) => courses.some((c) => c.id === x)).length /
                    courses.length) *
                    100,
                )}
                %
              </strong>
            </div>
            <div className="progress">
              <span
                style={{
                  width: `${(data.completed.filter((x) => courses.some((c) => c.id === x)).length / courses.length) * 100}%`,
                }}
              />
            </div>
            <div className="next-session">
              <Play size={21} />
              <div>
                <small>LANGKAH BERIKUTNYA</small>
                <strong>Kisah dua pemilik kebun</strong>
              </div>
              <ArrowRight size={19} />
            </div>
          </div>
        </Link>
        <SectionHeading title="Temukan perjalanan" />
        <div className="filter-row">
          {['Untukmu', 'Tadabbur', 'Karakter', 'Pemula'].map((f) => (
            <button
              className={`pill ${f === filter ? 'selected' : ''}`}
              key={f}
              onClick={() => setFilter(f)}
              aria-pressed={f === filter}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="module-grid cinema-catalog">
          {courses
            .filter((c) => filter === 'Untukmu' || c.tag === filter)
            .map((c) => (
              <Link
                prefetch={false}
                key={c.id}
                href={`/perjalanan/${c.id}`}
                className="module-link"
              >
                <Photo name={c.image} />
                <span className="badge">{data.completed.includes(c.id) ? 'Selesai' : c.tag}</span>
                <div className="module-copy">
                  <h3>{c.title}</h3>
                  <p>
                    {c.name} · {c.from}–{c.to}
                  </p>
                  <span>
                    Lihat modul <ArrowRight size={16} />
                  </span>
                </div>
              </Link>
            ))}
        </div>
        <p className="quiet-note">
          Setiap sesi menghubungkan bacaan, latihan pemahaman, dan refleksi pribadi. Progres
          bertambah setelah refleksi disimpan.
        </p>
      </>
    );
  const course = courses.find((c) => c.id === segments[0]);
  if (!course)
    return (
      <Empty title="Perjalanan tidak ditemukan.">
        <ButtonLink href="/perjalanan">Lihat perjalanan</ButtonLink>
      </Empty>
    );
  return <Lesson course={course} page={segments[1] ?? 'detail'} />;
}
function Lesson({ course: c, page }: { course: (typeof courses)[number]; page: string }) {
  const { data: state, setData, saveEntry } = useApp();
  const { data: surah, error } = useQuran<SurahDetail>(c.surah);
  const [answer, setAnswer] = useState<number | null>(null),
    [checked, setChecked] = useState(false);
  const [text, setText] = useState(state.draft),
    [actions, setActions] = useState<string[]>([]),
    [formError, setFormError] = useState('');
  const router = useRouter(),
    base = `/perjalanan/${c.id}`;
  const verse = surah?.ayat.find((v) => v.nomorAyat === c.focus);
  const correct = state.completed.includes(`${c.id}:quiz`);
  if (page === 'selesai')
    return (
      <>
        <Steps step={4} />
        {state.completed.includes(c.id) ? (
          <>
            <section className="completion-panel">
              <Photo name="reflection-art" />
              <CircleCheck size={40} />
              <span className="eyebrow">SATU LANGKAH BERMAKNA</span>
              <h1>
                Alhamdulillah.
                <br />
                Hikmahmu tersimpan.
              </h1>
              <p>Teruskan hal kecil yang baik, satu hari demi satu hari.</p>
            </section>
            <ButtonLink href="/jurnal">Buka jurnal pribadi</ButtonLink>
            <ButtonLink href="/perjalanan" secondary>
              Jelajahi perjalanan lain
            </ButtonLink>
            <ButtonLink href="/kelompok" secondary>
              Belajar bersama
            </ButtonLink>
          </>
        ) : (
          <Card>
            <h1>Sesi belum selesai.</h1>
            <p>Selesaikan latihan dan simpan refleksi untuk mencatat progres.</p>
            <ButtonLink href={base + '/baca'}>Mulai sesi</ButtonLink>
          </Card>
        )}
      </>
    );
  if (page === 'refleksi')
    return (
      <>
        <Steps step={3} />
        <h1>
          Hikmah hari ini,
          <br />
          untuk esok nanti.
        </h1>
        <div className="reflection-intro">
          <Leaf size={21} />
          <p>{c.reflection}</p>
        </div>
        {correct ? (
          <form
            className="web-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim()) {
                setFormError('Tulis setidaknya satu kalimat refleksi.');
                return;
              }
              const now = new Date().toISOString();
              saveEntry({
                id: crypto.randomUUID(),
                kind: 'reflection',
                title: c.lesson,
                text: text.trim(),
                ref: `${c.name} (${c.surah}): ${c.from}–${c.to}`,
                surah: c.surah,
                ayah: c.focus,
                createdAt: now,
                updatedAt: now,
                actions,
              });
              setData((d) => ({
                ...d,
                completed: [...new Set([...d.completed, c.id])],
                draft: '',
              }));
              router.push(base + '/selesai');
            }}
          >
            <label className="web-field">
              Catatan hati
              <textarea
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setData((d) => ({ ...d, draft: e.target.value }));
                }}
                maxLength={2000}
                placeholder="Satu hal yang saya pelajari hari ini…"
                required
              />
            </label>
            <p className="small muted">{text.length} / 2.000 karakter · refleksi pribadi</p>
            <h2>Satu aksi nyata</h2>
            {[
              'Mengucap syukur atas satu nikmat hari ini.',
              'Menyisihkan waktu membaca kembali ayat ini.',
            ].map((action) => (
              <label className="web-check" key={action}>
                <input
                  type="checkbox"
                  checked={actions.includes(action)}
                  onChange={(e) =>
                    setActions((a) =>
                      e.target.checked ? [...a, action] : a.filter((x) => x !== action),
                    )
                  }
                />
                <span>{action}</span>
              </label>
            ))}
            {formError && <ErrorMessage>{formError}</ErrorMessage>}
            <button type="submit" className="button">
              Simpan & selesaikan sesi
            </button>
          </form>
        ) : (
          <Card>
            <p>Selesaikan latihan pemahaman sebelum menyimpan refleksi sesi.</p>
            <ButtonLink href={base + '/latihan'}>Buka latihan</ButtonLink>
          </Card>
        )}
        <p className="local-label">
          Pribadi · tersimpan di perangkat ini. Bagikan hanya jika kamu memilih sendiri.
        </p>
      </>
    );
  if (page === 'latihan')
    return (
      <>
        <Steps step={2} />
        <span className="badge">Latihan pemahaman</span>
        <h1>{c.question}</h1>
        <p className="muted">
          Berdasarkan {c.name} ayat {c.from}–{c.to}.
        </p>
        <fieldset className="quiz-options">
          <legend className="sr-only">Pilih jawaban</legend>
          {c.options.map((option, i) => (
            <label key={option} className={`choice ${answer === i ? 'selected' : ''}`}>
              <input
                type="radio"
                name="answer"
                value={i}
                checked={answer === i}
                onChange={() => {
                  setAnswer(i);
                  setChecked(false);
                }}
              />
              <span className="avatar">{'ABCD'[i]}</span>
              <span>{option}</span>
            </label>
          ))}
        </fieldset>
        {checked && answer !== c.correct && (
          <ErrorMessage>
            Belum tepat. Baca kembali ayat {c.focus} dan coba jawaban lain.
          </ErrorMessage>
        )}
        <button
          className="button"
          disabled={answer === null}
          onClick={() => {
            setChecked(true);
            if (answer === c.correct) {
              setData((d) => ({ ...d, completed: [...new Set([...d.completed, `${c.id}:quiz`])] }));
              router.push(base + '/pembahasan');
            }
          }}
        >
          Periksa jawaban
        </button>
        <details className="disclosure">
          <summary>Petunjuk & rujukan</summary>
          <div className="disclosure-body">
            Baca {c.name} ayat {c.focus} dan perhatikan pesan utamanya.
            <ButtonLink href={`/quran/${c.surah}?ayat=${c.focus}`} secondary>
              Buka ayat & tafsir
            </ButtonLink>
          </div>
        </details>
        <ButtonLink href={base + '/baca'} secondary>
          Baca kembali materi
        </ButtonLink>
      </>
    );
  if (page === 'pembahasan')
    return (
      <>
        <Steps step={2} />
        {correct ? (
          <>
            <section className="lesson-success">
              <div className="success-check">
                <Check size={58} />
              </div>
              <h1>Alhamdulillah, tepat!</h1>
              <p>Kamu menemukan pesan dari ayat yang dipelajari.</p>
            </section>
            <Card>
              <span className="badge">Jawaban {'ABCD'[c.correct]}</span>
              <p>{c.options[c.correct]}</p>
              <p>{c.explanation}</p>
            </Card>
            <ButtonLink href={`/quran/${c.surah}?ayat=${c.focus}`} secondary>
              Ulas ayat & tafsir
            </ButtonLink>
            <ButtonLink href={base + '/refleksi'}>
              Lanjut menulis refleksi <ArrowRight size={18} />
            </ButtonLink>
          </>
        ) : (
          <ButtonLink href={base + '/latihan'}>Buka latihan terlebih dahulu</ButtonLink>
        )}
      </>
    );
  if (page === 'baca')
    return (
      <>
        <Steps step={1} />
        <h1>{c.lesson}</h1>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        {!surah && !error && <Loading />}
        {verse && (
          <Card className="scripture-feature">
            <span className="badge">
              {c.name} · ayat {c.focus}
            </span>
            <p className="arabic" lang="ar" dir="rtl">
              {verse.teksArab}
            </p>
            <p>{verse.teksIndonesia}</p>
            <p className="tiny-source">Teks & terjemahan: Kemenag RI melalui EQuran.id</p>
          </Card>
        )}
        <ButtonLink href={`/quran/${c.surah}?ayat=${c.from}`} secondary>
          <Play size={18} />
          Baca & dengar ayat {c.from}–{c.to}
        </ButtonLink>
        <details className="disclosure">
          <summary>Konteks & pertanyaan renungan</summary>
          <div className="disclosure-body">
            <p>{c.description}</p>
            <p>{c.reflection}</p>
            <p>
              Refleksi adalah ruang pribadimu. Buka tafsir pada pembaca ayat untuk penjelasan dari
              sumber.
            </p>
          </div>
        </details>
        <ButtonLink href={base + '/latihan'}>
          Lanjut ke latihan <ArrowRight size={18} />
        </ButtonLink>
      </>
    );
  if (page !== 'detail')
    return (
      <Empty title="Langkah tidak ditemukan.">
        <ButtonLink href={base}>Kembali ke perjalanan</ButtonLink>
      </Empty>
    );
  return (
    <>
      <section className="course-hero">
        <div className="detail-cover">
          <Photo name={c.image} eager />
          <span className="badge">PERJALANAN TEMATIK</span>
        </div>
        <div className="course-hero-copy">
          <div className="page-intro">
            <p className="eyebrow">SURAH {c.name}</p>
            <h1>{c.title}</h1>
            <p className="muted">{c.description}</p>
          </div>
          <div className="course-meta">
            <span>
              <Clock size={17} />
              15 menit
            </span>
            <span>
              <BookOpen size={17} />1 sesi terpandu
            </span>
          </div>
        </div>
      </section>
      <section className="current-session">
        <div className="between">
          <span className="badge gold">
            {state.completed.includes(c.id) ? 'SESI SELESAI' : 'LANGKAH HARI INI'}
          </span>
          <Leaf size={24} />
        </div>
        <h2>{c.lesson}</h2>
        <p>
          {c.name} · ayat {c.from}–{c.to}
        </p>
        <ButtonLink href={base + '/baca'}>
          {state.completed.includes(c.id) ? 'Belajar kembali' : 'Mulai belajar'} <Play size={18} />
        </ButtonLink>
      </section>
      <SectionHeading title="Peta perjalanan" />
      <div className="timeline-list">
        {[
          ['baca', 'Baca ayat dan makna'],
          ['latihan', 'Latihan pemahaman'],
          ['refleksi', 'Tulis satu hikmah'],
          ['selesai', 'Bawa ke keseharian'],
        ].map(([id, title], i) => (
          <Link prefetch={false} className="timeline-row" key={id} href={base + '/' + id}>
            <span className="timeline-number">{i + 1}</span>
            <span>
              <strong>{title}</strong>
              <small>{i === 0 ? `${c.name} · ${c.from}–${c.to}` : 'Satu langkah bermakna'}</small>
            </span>
            <ArrowRight size={17} />
          </Link>
        ))}
      </div>
      <p className="quiet-note">
        Materi pendamping membaca, bukan pengganti tafsir atau bimbingan guru. Rujukan ayat selalu
        tersedia pada setiap sesi.
      </p>
    </>
  );
}
