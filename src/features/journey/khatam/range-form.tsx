'use client';
import { useState } from 'react';
import { idsInRange, quranSurahs, verseId } from './progress';

export function ReadingRangeForm({
  onAdd,
  initialSurah = 1,
  label = 'Tambahkan rentang',
}: {
  onAdd: (ids: number[]) => void;
  initialSurah?: number;
  label?: string;
}) {
  const [surah, setSurah] = useState(initialSurah);
  const [from, setFrom] = useState('1'),
    [to, setTo] = useState('1');
  const [error, setError] = useState('');
  return (
    <form
      className="khatam-range-form"
      onSubmit={(event) => {
        event.preventDefault();
        try {
          onAdd(idsInRange(verseId(surah, Number(from)), verseId(surah, Number(to))));
          setError('');
        } catch {
          setError(
            'Periksa nomor ayat awal dan akhir. Ayat akhir harus setelah atau sama dengan ayat awal.',
          );
        }
      }}
    >
      <label>
        Surah bacaan
        <select
          aria-label="Surah bacaan"
          value={surah}
          onChange={(e) => {
            setSurah(Number(e.target.value));
            setFrom('1');
            setTo('1');
          }}
        >
          {quranSurahs.map((row, i) => (
            <option key={i + 1} value={i + 1}>
              {i + 1}. {row.name}
            </option>
          ))}
        </select>
      </label>
      <div className="khatam-range-inputs">
        <label>
          Ayat awal
          <input
            type="number"
            min="1"
            max={quranSurahs[surah - 1].words.length}
            required
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          Ayat akhir
          <input
            type="number"
            min="1"
            max={quranSurahs[surah - 1].words.length}
            required
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="button secondary" type="submit">
        {label}
      </button>
    </form>
  );
}
