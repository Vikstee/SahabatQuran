'use client';
import { useEffect, useState } from 'react';

export function useTajwid<T>(file: number | 'index', enabled = true) {
  const [data, setData] = useState<T | null>(null),
    [error, setError] = useState('');
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setData(null);
    setError('');
    fetch(`/data/tajwid/${file}.json`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Tajwid belum tersedia. Coba kembali saat terhubung.');
        return response.json();
      })
      .then(setData)
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      });
    return () => controller.abort();
  }, [file, enabled]);
  return { data, error };
}
