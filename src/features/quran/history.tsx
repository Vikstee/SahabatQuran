'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BookOpen, Check, ChevronRight } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { ButtonLink, Card, Empty } from '@/components/ui';
import { toggleMemorized } from './progress';

export default function QuranHistory() {
  const { data, setData } = useApp();
  const [tab, setTab] = useState('bacaan');
  useEffect(() => {
    if (new URLSearchParams(location.search).get('tab') === 'hafalan') setTab('hafalan');
  }, []);
  const date = (value: string) =>
    new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: data.location.timezone,
    }).format(new Date(value));
  return (
    <>
      <div className="page-intro">
        <span className="eyebrow">PERJALANAN TILAWAHMU</span>
        <h1>Riwayat bacaan & hafalan</h1>
        <p className="muted">Lanjutkan bacaan, ulangi hafalan, dan lihat hasil latihanmu.</p>
      </div>
      <div className="filter-row" aria-label="Jenis riwayat">
        {['bacaan', 'hafalan'].map((value) => (
          <button
            key={value}
            className={`pill ${tab === value ? 'selected' : ''}`}
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
          >
            {value === 'bacaan' ? 'Bacaan' : 'Hafalan'}
          </button>
        ))}
      </div>
      {tab === 'bacaan' ? (
        <>
          {(data.readingHistory ?? []).length ? (
            data.readingHistory!.map((row) => (
              <Link
                key={row.surah}
                className="history-link"
                href={`/quran/${row.surah}?ayat=${row.ayah}`}
                prefetch={false}
              >
                <BookOpen size={21} />
                <span>
                  <strong>
                    {row.name} · ayat {row.ayah}
                  </strong>
                  <small>
                    {row.ayahs.length} ayat dibuka · {date(row.updatedAt)}
                  </small>
                </span>
                <ChevronRight size={19} />
              </Link>
            ))
          ) : (
            <Empty art="book" title="Mulai dari satu ayat.">
              <p>Riwayat akan tersimpan saat kamu membuka atau melanjutkan bacaan.</p>
            </Empty>
          )}
        </>
      ) : (
        <>
          <div className="section-heading">
            <h2>Ayat yang ditandai hafal</h2>
            <span className="badge">{data.memorized?.length ?? 0} ayat</span>
          </div>
          <p className="quiet-note">
            Penanda hafalan adalah catatan penilaianmu sendiri. Hasil latihan dicatat terpisah di
            bawah.
          </p>
          {(data.memorized ?? []).length ? (
            data.memorized!.map((row) => (
              <div className="history-link" key={`${row.surah}:${row.ayah}`}>
                <Check size={20} />
                <Link href={`/quran/${row.surah}?ayat=${row.ayah}`} prefetch={false}>
                  <strong>
                    {row.name} · ayat {row.ayah}
                  </strong>
                  <small>{date(row.updatedAt)}</small>
                </Link>
                <button
                  className="text-link"
                  aria-label={`Hapus hafalan ${row.name} ayat ${row.ayah}`}
                  onClick={() => setData((current) => toggleMemorized(current, row))}
                >
                  Hapus
                </button>
              </div>
            ))
          ) : (
            <Empty art="book" title="Hafalan tumbuh perlahan.">
              <p>Gunakan tombol “Sudah hafal” pada ayat untuk mencatat hafalanmu.</p>
            </Empty>
          )}
          <h2>Riwayat latihan</h2>
          {(data.practiceHistory ?? []).length ? (
            data.practiceHistory!.map((row) => (
              <Card key={row.id} className="practice-record">
                <div className="between">
                  <strong>{row.name}</strong>
                  <span className="badge">
                    {row.score}/{row.total} tepat
                  </span>
                </div>
                <p>
                  {row.mode === 'sambung' ? 'Sambung ayat' : 'Tebak ayat'} · {date(row.completedAt)}
                </p>
                <ButtonLink href={`/quran/${row.surah}`} secondary>
                  Ulangi bacaan
                </ButtonLink>
              </Card>
            ))
          ) : (
            <p className="quiet-note">
              Belum ada sesi latihan selesai. Hingga 100 sesi terakhir akan disimpan.
            </p>
          )}
          <ButtonLink href="/game" secondary>
            Mulai latihan hafalan
          </ButtonLink>
        </>
      )}
      <ButtonLink href="/quran" secondary>
        Kembali ke daftar surah
      </ButtonLink>
    </>
  );
}
