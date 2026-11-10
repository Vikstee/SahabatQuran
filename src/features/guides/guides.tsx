'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, Clock, Search } from 'lucide-react';
import { ButtonLink, Card, Empty, Photo } from '@/components/ui';
import type { FeatureProps } from '@/components/feature-router';
import { articles } from './articles';
export default function Guides({ segments }: FeatureProps) {
  const [query, setQuery] = useState('');
  const article = articles.find((a) => a.id === segments[0]);
  if (segments[0])
    return article ? (
      <>
        <div className="guide-cover">
          <Photo name={article.image} eager />
        </div>
        <span className="eyebrow">
          {article.category} · {article.minutes} MENIT BACA
        </span>
        <h1>{article.title}</h1>
        <p className="muted">{article.summary}</p>
        {article.paragraphs.map((p, i) => (
          <p key={i} className="guide-paragraph">
            {p}
          </p>
        ))}
        <p className="tiny-source">
          Panduan editorial Sahabat Qur’an. Untuk data Al-Qur’an dan perhitungan salat, lihat
          halaman sumber aplikasi.
        </p>
        <ButtonLink href={article.href}>{article.action}</ButtonLink>
        <ButtonLink href="/jurnal/baru" secondary>
          Catat hal yang ingin diingat
        </ButtonLink>
        <ButtonLink href="/panduan" secondary>
          Semua panduan
        </ButtonLink>
      </>
    ) : (
      <Empty title="Panduan tidak ditemukan.">
        <ButtonLink href="/panduan">Daftar panduan</ButtonLink>
      </Empty>
    );
  return (
    <>
      <span className="eyebrow">BLOG & PANDUAN</span>
      <h1>
        Langkah kecil.
        <br />
        Pemahaman yang tumbuh.
      </h1>
      <p className="muted">
        Panduan praktis untuk membaca, memahami, dan mencatat dengan Sahabat Qur’an.
      </p>
      <label className="search-field">
        <Search size={18} />
        <input
          type="search"
          placeholder="Cari panduan…"
          aria-label="Cari panduan"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {articles
        .filter((a) => `${a.title} ${a.category}`.toLowerCase().includes(query.toLowerCase()))
        .map((a) => (
          <Link prefetch={false} key={a.id} href={`/panduan/${a.id}`} className="guide-card">
            <Photo name={a.image} />
            <div>
              <span className="eyebrow">{a.category}</span>
              <h2>{a.title}</h2>
              <p>{a.summary}</p>
              <span className="small muted">
                <Clock size={13} /> {a.minutes} menit baca <ArrowUpRight size={15} />
              </span>
            </div>
          </Link>
        ))}
      <Card>
        <h2>Pustaka dari lembaga resmi</h2>
        <p>Perluas bacaanmu melalui koleksi LPMQ Kemenag RI.</p>
        <a
          href="https://pustakalajnah.kemenag.go.id/"
          className="text-link"
          target="_blank"
          rel="noopener noreferrer"
        >
          Buka Pustaka Lajnah <ArrowUpRight size={16} />
        </a>
      </Card>
    </>
  );
}
