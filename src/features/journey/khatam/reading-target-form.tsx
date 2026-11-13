'use client';
import { useEffect, useRef } from 'react';
import { quranSurahs } from './progress';
import type { TargetChoice } from './reading-target';

export default function ReadingTargetForm({
  value,
  onChange,
  error,
}: {
  value: TargetChoice;
  onChange: (choice: TargetChoice) => void;
  error: string;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (error && details.current) details.current.open = true;
  }, [error]);
  const change = (update: Partial<TargetChoice>) => onChange({ ...value, ...update });
  const surahs = quranSurahs.map((surah, i) => (
    <option key={i} value={i + 1}>
      {i + 1}. {surah.name}
    </option>
  ));
  return (
    <details ref={details} className="reading-target-options">
      <summary>
        Target bacaan <span>{value.kind === 'none' ? 'Opsional' : 'Diatur'}</span>
      </summary>
      <div className="reading-target-fields">
        <label>
          Jenis target
          <select
            value={value.kind}
            onChange={(event) =>
              change({ kind: event.target.value as TargetChoice['kind'], count: 1 })
            }
          >
            <option value="none">Tanpa target</option>
            <option value="surahs">Jumlah surah</option>
            <option value="juz">Jumlah juz</option>
            <option value="verses">Rentang ayat</option>
          </select>
        </label>
        {value.kind === 'surahs' && (
          <>
            <label>
              Mulai dari surah
              <select
                value={value.fromSurah}
                onChange={(event) => change({ fromSurah: Number(event.target.value), count: 1 })}
              >
                {surahs}
              </select>
            </label>
            <label>
              Jumlah surah
              <input
                type="number"
                min="1"
                max={115 - value.fromSurah}
                value={value.count || ''}
                onChange={(event) => change({ count: Number(event.target.value) })}
              />
            </label>
          </>
        )}
        {value.kind === 'juz' && (
          <>
            <label>
              Mulai dari juz
              <select
                value={value.fromJuz}
                onChange={(event) => change({ fromJuz: Number(event.target.value), count: 1 })}
              >
                {Array.from({ length: 30 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    Juz {i + 1}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Jumlah juz
              <input
                type="number"
                min="1"
                max={31 - value.fromJuz}
                value={value.count || ''}
                onChange={(event) => change({ count: Number(event.target.value) })}
              />
            </label>
          </>
        )}
        {value.kind === 'verses' && (
          <>
            <div className="reading-target-row">
              <label>
                Surah awal
                <select
                  value={value.fromSurah}
                  onChange={(event) =>
                    change({ fromSurah: Number(event.target.value), fromAyah: 1 })
                  }
                >
                  {surahs}
                </select>
              </label>
              <label>
                Ayat awal
                <input
                  type="number"
                  min="1"
                  max={quranSurahs[value.fromSurah - 1].words.length}
                  value={value.fromAyah || ''}
                  onChange={(event) => change({ fromAyah: Number(event.target.value) })}
                />
              </label>
            </div>
            <div className="reading-target-row">
              <label>
                Surah akhir
                <select
                  value={value.toSurah}
                  onChange={(event) => change({ toSurah: Number(event.target.value), toAyah: 1 })}
                >
                  {surahs}
                </select>
              </label>
              <label>
                Ayat akhir
                <input
                  type="number"
                  min="1"
                  max={quranSurahs[value.toSurah - 1].words.length}
                  value={value.toAyah || ''}
                  onChange={(event) => change({ toAyah: Number(event.target.value) })}
                />
              </label>
            </div>
          </>
        )}
        {value.kind !== 'none' && <small>Centang bacaan yang tersimpan ikut dihitung.</small>}
        {error && <p role="alert">{error}</p>}
      </div>
    </details>
  );
}
