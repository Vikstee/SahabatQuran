'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  ArrowRight,
  BookOpen,
  Check,
  CircleCheck,
  Clock,
  Leaf,
  LockKeyhole,
  Play,
} from 'lucide-react';
import { useApp } from '@/components/app-provider';
import {
  Art,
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
import { coursePages, courseStep } from './progress';
const KhatamJourney = dynamic(() => import('./khatam/journey'), { loading: Loading });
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
  if (segments[0] === 'khatam') return <KhatamJourney />;
  const upcoming = courses.find((c) => !data.completed.includes(c.id)) ?? courses[0];
  const finished = data.completed.filter((id) => courses.some((c) => c.id === id)).length;
  if (!segments.length)
    return (
      <>
        <h1>Temukan ritmemu.</h1>
        <Link prefetch={false} href="/perjalanan/khatam" className="khatam-entry">
          <span className="khatam-entry-icon">
            <Art name="treasure-map" />
          </span>
          <span>
            <strong>Jejak Khatam</strong>
            <small>Perjalanan khatammu</small>
          </span>
          <ArrowRight size={20} aria-hidden="true" />
        </Link>
        <Link prefetch={false} className="journey-hero" href={`/perjalanan/${upcoming.id}`}>
          <Photo name={upcoming.image} className="journey-photo" eager />
          <div className="journey-inner">
            <div className="between">
              <span className="badge gold">
                {finished === courses.length ? 'Semua sesi selesai' : 'Lanjutkan perjalananmu'}
              </span>
              <small>Progres</small>
            </div>
            <span className="hero-kicker">SURAH {upcoming.name.toUpperCase()}</span>
            <h2>{upcoming.title}</h2>
            <div className="between">
              <p>
                {finished} dari {courses.length} sesi selesai
              </p>
              <strong>{Math.round((finished / courses.length) * 100)}%</strong>
            </div>
            <div className="progress">
              <span
                style={{
                  width: `${(finished / courses.length) * 100}%`,
                }}
              />
            </div>
            <div className="next-session">
              <Play size={21} />
              <div>
                <small>{finished === courses.length ? 'ULANGI SESI' : 'LANGKAH BERIKUTNYA'}</small>
                <strong>{upcoming.lesson}</strong>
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
        <div className="journey-catalog">
          {courses
            .filter((c) => filter === 'Untukmu' || c.tag === filter)
            .map((c) => (
              <Link
                prefetch={false}
                key={c.id}
                href={`/perjalanan/${c.id}`}
                className="journey-card"
              >
                <Photo name={c.image} className="journey-card-photo" />
                <span className="badge journey-card-tag">
                  {data.completed.includes(c.id) ? 'Selesai' : c.tag}
                </span>
                <div className="journey-card-copy">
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
  return (
    <Lesson
      key={`${course.id}:${segments[1] ?? 'detail'}`}
      course={course}
      page={segments[1] ?? 'detail'}
    />
  );
}
function Lesson({ course: c, page }: { course: (typeof courses)[number]; page: string }) {
  const { data: state, setData, saveEntry } = useApp();
  const { data: surah, error } = useQuran<SurahDetail>(c.surah, page === 'baca');
  const [answer, setAnswer] = useState<number | null>(null),
    [checked, setChecked] = useState(false);
  const [text, setText] = useState(state.draft),
    [actions, setActions] = useState<string[]>([]),
    [formError, setFormError] = useState('');
  const router = useRouter(),
    base = `/perjalanan/${c.id}`;
  const verse = surah?.ayat.find((v) => v.nomorAyat === c.focus);
  const correct = state.completed.includes(`${c.id}:quiz`);
  const step = courseStep(c.id, state.completed);
  if (page === 'latihan' && step < 2)
    return (
      <>
        <Steps step={1} />
        <Card>
          <h1>Baca materi terlebih dahulu.</h1>
          <p>Kenali ayat dan maknanya sebelum menjawab latihan.</p>
          <ButtonLink href={base + '/baca'}>Buka bacaan</ButtonLink>
        </Card>
      </>
    );
  if (page === 'selesai')
    return (
      <>
        <Steps step={step} />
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
        <Steps step={correct ? 3 : step} />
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
        <Link
          prefetch={false}
          className="button"
          href={base + '/latihan'}
          onClick={() =>
            setData((d) => ({ ...d, completed: [...new Set([...d.completed, `${c.id}:read`])] }))
          }
        >
          Lanjut ke latihan <ArrowRight size={18} />
        </Link>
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
      <article className="course-detail">
        <section className="course-hero">
          <div className="detail-cover">
            <Photo name={c.image} eager />
          </div>
          <div className="course-hero-copy">
            <p className="course-category">
              {c.tag} <span>Perjalanan tematik</span>
            </p>
            <h1>{c.title.replace(/\.$/, '')}</h1>
            <div className="course-meta">
              <span>
                {c.name} · {c.from}–{c.to}
              </span>
              <span>
                <Clock size={13} aria-hidden="true" /> ±15 menit
              </span>
              <span>4 langkah</span>
            </div>
            <p className="course-lesson">{c.lesson}</p>
            <div className="course-actions">
              <ButtonLink
                className="course-start"
                href={base + '/' + (step === 4 ? 'baca' : coursePages[step - 1])}
              >
                <Play size={18} fill="currentColor" aria-hidden="true" />
                {step === 4
                  ? 'Belajar kembali'
                  : step === 1
                    ? 'Mulai belajar'
                    : 'Lanjutkan belajar'}
              </ButtonLink>
              <ButtonLink
                className="course-source"
                href={`/quran/${c.surah}?ayat=${c.from}`}
                secondary
              >
                <BookOpen size={17} aria-hidden="true" /> Buka ayat
              </ButtonLink>
            </div>
          </div>
        </section>
        <section className="course-episodes" aria-labelledby="course-steps-heading">
          <div className="course-episodes-heading">
            <h2 id="course-steps-heading">Langkah belajar</h2>
            <span>{step === 4 ? '4' : step - 1} / 4 selesai</span>
          </div>
          <div
            className="course-completion"
            role="progressbar"
            aria-label="Progres sesi"
            aria-valuemin={0}
            aria-valuemax={4}
            aria-valuenow={step === 4 ? 4 : step - 1}
          >
            <span style={{ width: `${(step === 4 ? 4 : step - 1) * 25}%` }} />
          </div>
          <div className="timeline-list">
            {[
              ['baca', 'Baca ayat dan makna'],
              ['latihan', 'Latihan pemahaman'],
              ['refleksi', 'Tulis satu hikmah'],
              ['selesai', 'Bawa ke keseharian'],
            ].map(([id, title], i) => {
              const done = step === 4 || i + 1 < step;
              const locked = i + 1 > step;
              const content = (
                <>
                  <span className="timeline-number">{done ? <Check size={15} /> : i + 1}</span>
                  <span className="course-step-image">
                    <Photo name={[c.image, 'quran', 'editorial-book', 'reflection-art'][i]} />
                  </span>
                  <span className="course-step-copy">
                    <strong>{title}</strong>
                    <small>
                      {done
                        ? 'Sudah selesai'
                        : locked
                          ? ['Bacaan pilihan', '1 pertanyaan', 'Catatan pribadi', 'Ringkasan sesi'][
                              i
                            ]
                          : 'Lanjutkan di sini'}
                    </small>
                  </span>
                  {locked ? <LockKeyhole size={15} /> : <ArrowRight size={17} />}
                </>
              );
              return locked ? (
                <div className="timeline-row is-locked" key={id} aria-disabled="true">
                  {content}
                </div>
              ) : (
                <Link
                  prefetch={false}
                  className={`timeline-row ${done ? 'is-done' : 'is-current'}`}
                  aria-current={!done ? 'step' : undefined}
                  key={id}
                  href={base + '/' + id}
                >
                  {content}
                </Link>
              );
            })}
          </div>
        </section>
      </article>
    </>
  );
}
