'use client';
import { useState } from 'react';
import { Check, Headphones, Play, Trophy } from 'lucide-react';
import { Art, ButtonLink, Card, ErrorMessage, Loading } from '@/components/ui';
import type { SurahDetail } from '@/lib/types';
import { useQuran } from './use-quran';
import { useAudioControls as useAudio } from './audio-provider';
import { makeRounds } from './game-logic';
import { useApp } from '@/components/app-provider';
export default function Games() {
  const [surah, setSurah] = useState(1),
    [mode, setMode] = useState<'sambung' | 'tebak'>('sambung'),
    [started, setStarted] = useState(false);
  return (
    <>
      <span className="eyebrow">GAME EDUKATIF · MURAJAAH</span>
      <h1>
        Ingat ayatnya.
        <br />
        Temukan maknanya.
      </h1>
      {!started ? (
        <>
          <div className="game-mode-grid">
            <button
              className={`game-mode ${mode === 'sambung' ? 'selected' : ''}`}
              onClick={() => setMode('sambung')}
              aria-pressed={mode === 'sambung'}
            >
              <Art name="book" />
              <h2>Sambung ayat</h2>
              <p>Pilih kelanjutan ayat yang tepat.</p>
            </button>
            <button
              className={`game-mode ${mode === 'tebak' ? 'selected' : ''}`}
              onClick={() => setMode('tebak')}
              aria-pressed={mode === 'tebak'}
            >
              <Headphones size={45} />
              <h2>Tebak ayat</h2>
              <p>Dengarkan murottal, kenali nomor ayatnya.</p>
            </button>
          </div>
          <label className="web-field">
            Bacaan latihan
            <select value={surah} onChange={(e) => setSurah(Number(e.target.value))}>
              <option value={1}>Al-Fatihah</option>
              <option value={112}>Al-Ikhlas</option>
              <option value={113}>Al-Falaq</option>
              <option value={114}>An-Nas</option>
              <option value={18}>Al-Kahf</option>
            </select>
          </label>
          <button className="button" onClick={() => setStarted(true)}>
            <Play size={18} />
            Mulai latihan
          </button>
          <p className="quiet-note">
            Maksimal 10 soal berbeda per sesi, menyesuaikan jumlah ayat. Jawaban diperiksa terhadap
            urutan ayat dari sumber Al-Qur’an.
          </p>
        </>
      ) : (
        <GameSession
          key={`${surah}:${mode}`}
          surahId={surah}
          mode={mode}
          reset={() => setStarted(false)}
        />
      )}
      <ButtonLink href="/quran" secondary>
        Kembali membaca
      </ButtonLink>
    </>
  );
}
function GameSession({
  surahId,
  mode,
  reset,
}: {
  surahId: number;
  mode: 'sambung' | 'tebak';
  reset: () => void;
}) {
  const { data: surah, error } = useQuran<SurahDetail>(surahId);
  if (!surah) return error ? <ErrorMessage>{error}</ErrorMessage> : <Loading />;
  return <Rounds key={surahId} surah={surah} mode={mode} reset={reset} />;
}
function Rounds({
  surah,
  mode,
  reset,
}: {
  surah: SurahDetail;
  mode: 'sambung' | 'tebak';
  reset: () => void;
}) {
  const [rounds] = useState(() => makeRounds(surah, mode)),
    [index, setIndex] = useState(0),
    [answer, setAnswer] = useState<number | null>(null),
    [checked, setChecked] = useState(false),
    [score, setScore] = useState(0);
  const player = useAudio();
  const { setData } = useApp();
  if (index >= rounds.length)
    return (
      <>
        <section className="game-results">
          <Trophy size={60} />
          <span className="eyebrow">SESI LATIHAN SELESAI</span>
          <h2>
            Setiap pengulangan,
            <br />
            satu langkah lebih dekat.
          </h2>
          <strong>
            {score} / {rounds.length}
          </strong>
          <p>Jawaban tepat · {surah.namaLatin}</p>
        </section>
        <button className="button" onClick={reset}>
          Pilih latihan lagi
        </button>
        <ButtonLink href={`/quran/${surah.nomor}`} secondary>
          Baca & pelajari kembali surah
        </ButtonLink>
      </>
    );
  const round = rounds[index],
    verse = surah.ayat[round.prompt - 1];
  return (
    <>
      <div className="between">
        <span className="badge">{surah.namaLatin}</span>
        <span className="small muted">
          Soal {index + 1} dari {rounds.length}
        </span>
      </div>
      <div className="progress">
        <span style={{ width: `${(index / rounds.length) * 100}%` }} />
      </div>
      <Card>
        {mode === 'sambung' ? (
          <>
            <h2>Ayat mana yang berikutnya?</h2>
            <p className="arabic" lang="ar" dir="rtl">
              {verse.teksArab}
            </p>
          </>
        ) : (
          <>
            <h2>Dengarkan, lalu kenali ayatnya.</h2>
            <button
              className="button secondary"
              onClick={() =>
                player.play({
                  id: `game-${surah.nomor}-${verse.nomorAyat}`,
                  surah: surah.nomor,
                  name: 'Latihan hafalan',
                  arabicName: surah.nama,
                  meaning: 'Dengarkan dengan tenang',
                  audio: verse.audio,
                })
              }
            >
              <Headphones size={21} />
              Dengarkan soal
            </button>
          </>
        )}
      </Card>
      <fieldset className="quiz-options">
        <legend className="sr-only">Pilihan jawaban</legend>
        {round.options.map((number, i) => (
          <label
            key={number}
            className={`choice ${answer === number ? 'selected' : ''} ${checked && number === round.answer ? 'answer-correct' : ''}`}
          >
            <input
              type="radio"
              name="game-answer"
              checked={answer === number}
              disabled={checked}
              onChange={() => setAnswer(number)}
            />
            <span className="avatar">{'ABCD'[i]}</span>
            <span
              className={mode === 'sambung' ? 'arabic game-option' : ''}
              lang={mode === 'sambung' ? 'ar' : undefined}
              dir={mode === 'sambung' ? 'rtl' : undefined}
            >
              {mode === 'sambung'
                ? surah.ayat[number - 1].teksArab
                : `${surah.namaLatin} · ayat ${number}`}
            </span>
          </label>
        ))}
      </fieldset>
      {checked ? (
        <>
          <Card>
            <span className="badge">
              {answer === round.answer ? 'Alhamdulillah, tepat!' : 'Mari ulangi perlahan.'}
            </span>
            <p>
              Jawaban: {surah.namaLatin} ayat {round.answer}.
            </p>
            <p>{surah.ayat[round.answer - 1].teksIndonesia}</p>
            <ButtonLink href={`/quran/${surah.nomor}?ayat=${round.answer}`} secondary>
              Lihat ayat & tafsir
            </ButtonLink>
          </Card>
          <button
            className="button"
            onClick={() => {
              if (index === rounds.length - 1)
                setData((data) => ({
                  ...data,
                  practiceHistory: [
                    {
                      id: crypto.randomUUID(),
                      surah: surah.nomor,
                      name: surah.namaLatin,
                      mode,
                      score,
                      total: rounds.length,
                      completedAt: new Date().toISOString(),
                    },
                    ...(data.practiceHistory ?? []),
                  ].slice(0, 100),
                }));
              setIndex((i) => i + 1);
              setAnswer(null);
              setChecked(false);
            }}
          >
            {index === rounds.length - 1 ? 'Lihat hasil' : 'Soal berikutnya'} <Check size={17} />
          </button>
        </>
      ) : (
        <button
          className="button"
          disabled={answer === null}
          onClick={() => {
            setChecked(true);
            if (answer === round.answer) setScore((s) => s + 1);
          }}
        >
          Periksa jawaban
        </button>
      )}
      <button className="text-link" onClick={reset}>
        Akhiri latihan
      </button>
    </>
  );
}
