'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, BadgeCheck, BookOpen, ChevronDown, Search, Share2, X } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { ButtonLink, Empty } from '@/components/ui';
import { filterStudies, studies } from './studies';
import StudyComments from './study-comments';
import StudyPlayer from './study-player';
import VideoCard, { ChannelAvatar } from './study-video-card';
export default function Studies({ id }: { id?: string }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Semua');
  const { toast } = useApp();
  const study = studies.find((item) => item.id === id);
  if (id && !study)
    return (
      <Empty title="Kajian tidak ditemukan.">
        <ButtonLink href="/kajian">Daftar kajian</ButtonLink>
      </Empty>
    );
  async function share() {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title: study!.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast('Tautan kajian disalin.');
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        toast('Tautan belum dapat dibagikan.');
    }
  }
  if (study)
    return (
      <article className="study-watch">
        <div className="study-watch-main">
          <StudyPlayer key={study.videoId} study={study} />
          <div className="study-watch-copy">
            <span className="study-watch-category">{study.category}</span>
            <h1>{study.title}</h1>
            <div className="study-publisher">
              <ChannelAvatar />
              <div>
                <a href={study.channelUrl} target="_blank" rel="noopener noreferrer">
                  {study.channel}
                  <BadgeCheck size={15} aria-label="Kanal resmi" />
                </a>
                <small>Lajnah Pentashihan Mushaf Al-Qur’an</small>
              </div>
            </div>
            <div className="study-watch-actions">
              <button type="button" onClick={() => void share()}>
                <Share2 size={16} aria-hidden="true" />
                Bagikan
              </button>
              <Link prefetch={false} href="/jurnal/baru">
                <BookOpen size={16} aria-hidden="true" />
                Tulis hikmah
              </Link>
              <a
                href={`https://www.youtube.com/watch?v=${study.videoId}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                YouTube <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>
            <details className="study-description">
              <summary>
                Tentang video <ChevronDown size={16} aria-hidden="true" />
              </summary>
              <p>
                {study.title}. Dipublikasikan oleh {study.channel}, Kementerian Agama RI.
              </p>
              <a
                href={`https://www.youtube.com/watch?v=${study.videoId}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Lihat video asli <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </details>
            <StudyComments key={study.videoId} videoId={study.videoId} />
          </div>
        </div>
        <aside className="study-related" aria-labelledby="study-related-heading">
          <h2 id="study-related-heading">Tonton berikutnya</h2>
          {studies
            .filter((item) => item.id !== study.id)
            .map((item) => (
              <VideoCard study={item} compact key={item.id} />
            ))}
        </aside>
      </article>
    );
  const results = filterStudies(query, category);
  return (
    <section className="study-browse" aria-labelledby="study-browse-heading">
      <div className="study-browse-heading">
        <div>
          <span className="study-kicker">RUANG ILMU</span>
          <h1 id="study-browse-heading">Kajian pilihan</h1>
        </div>
        <a
          href="https://www.youtube.com/@LajnahKemenag"
          target="_blank"
          rel="noopener noreferrer"
          className="study-source-link"
        >
          <BadgeCheck size={15} />
          LPMQ
        </a>
      </div>
      <div className="study-search">
        <Search size={18} aria-hidden="true" />
        <label className="sr-only" htmlFor="study-search">
          Cari video kajian
        </label>
        <input
          type="search"
          id="study-search"
          placeholder="Cari kajian, surah, atau tema"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {query && (
          <button type="button" aria-label="Hapus pencarian kajian" onClick={() => setQuery('')}>
            <X size={16} />
          </button>
        )}
      </div>
      <div className="study-filters" aria-label="Tema kajian">
        {['Semua', 'Tafsir surah', 'Semesta', 'Kehidupan'].map((item) => (
          <button
            type="button"
            key={item}
            aria-pressed={category === item}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>
      {!results.length ? (
        <Empty title="Belum ada video yang cocok.">
          <button
            type="button"
            className="text-link"
            onClick={() => {
              setQuery('');
              setCategory('Semua');
            }}
          >
            Lihat semua kajian
          </button>
        </Empty>
      ) : (
        <div className="study-video-grid">
          {results.map((item) => (
            <VideoCard key={item.id} study={item} />
          ))}
        </div>
      )}
    </section>
  );
}
