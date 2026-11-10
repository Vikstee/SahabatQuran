'use client';
import { useEffect, useState } from 'react';
import type { Surah, SurahDetail } from '@/lib/types';
const cache = new Map<string, unknown>();
export function useQuran<T extends Surah[] | SurahDetail>(id?: number, enabled = true) {
  const key = id ? String(id) : 'list';
  const [data, setData] = useState<T | null>(() => (cache.get(key) as T) ?? null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    if (cache.has(key)) {
      setData(cache.get(key) as T);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    setError('');
    setData((cache.get(key) as T) ?? null);
    async function load() {
      try {
        const response = await fetch(`/api/quran${id ? `/${id}` : ''}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const json = await response.json();
        if (
          !json.data ||
          (id ? json.data.ayat?.length !== json.data.jumlahAyat : json.data.length !== 114)
        )
          throw new Error();
        cache.set(key, json.data);
        if (!controller.signal.aborted) setData(json.data);
      } catch {
        if (cancelled) return;
        // A complete, validated corpus ships locally so provider downtime never removes reading.
        try {
          const response = await fetch(id ? `/data/surah-${id}.json` : '/data/surahs.json', {
            signal: fallback.signal,
          });
          if (!response.ok) throw new Error();
          const value = await response.json();
          if (
            id
              ? value.nomor !== id || value.ayat?.length !== value.jumlahAyat
              : value.length !== 114
          )
            throw new Error();
          cache.set(key, value);
          if (!cancelled) setData(value);
        } catch {
          if (!cancelled) setError('Bacaan belum dapat dimuat. Periksa koneksi dan coba lagi.');
        }
      } finally {
        clearTimeout(timer);
      }
    }
    let cancelled = false;
    const fallback = new AbortController();
    void load();
    return () => {
      cancelled = true;
      controller.abort();
      fallback.abort();
      clearTimeout(timer);
    };
  }, [id, key, attempt, enabled]);
  return { data, error, retry: () => setAttempt((a) => a + 1) };
}
