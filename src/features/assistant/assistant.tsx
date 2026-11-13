'use client';
import { useState } from 'react';
import { Search, Send, Plus, ArrowUpRight } from 'lucide-react';
import { Art, ButtonLink, Card, ErrorMessage, Loading } from '@/components/ui';
type Hit = { surah: number; ayah: number; name: string; arabic: string; translation: string };
type Turn = { question: string; results: Hit[]; mode: string };
export default function Assistant() {
  const [query, setQuery] = useState(''),
    [turns, setTurns] = useState<Turn[]>([]),
    [loading, setLoading] = useState(false),
    [error, setError] = useState('');
  async function search(question: string) {
    if (question.trim().length < 3 || loading) return;
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: question.trim() }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error);
      setTurns((t) => [...t, { question, results: json.results, mode: json.mode }]);
      setQuery('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  return (
    <section
      className={`assistant-chat${turns.length ? ' has-conversation' : ''}`}
      aria-label="Asisten ayat"
    >
      <div className="assistant-toolbar">
        <span>ASISTEN AL-QUR’AN</span>
        {!!turns.length && (
          <button
            className="text-link"
            onClick={() => {
              setTurns([]);
              setError('');
            }}
            disabled={loading}
          >
            <Plus size={16} />
            Percakapan baru
          </button>
        )}
      </div>
      <div className="assistant-intro">
        <Art name="ai-chat" className="assistant-symbol" />
        <h1>Apa yang ingin kamu pelajari?</h1>
        <p>Temukan ayat untuk hal yang sedang kamu pikirkan.</p>
      </div>
      {!turns.length && (
        <div className="assistant-suggestions">
          {[
            'Ayat tentang sabar menghadapi cobaan',
            'Ayat tentang berbakti kepada orang tua',
            'Bersyukur atas nikmat',
            'Menuntut ilmu dengan rendah hati',
          ].map((q) => (
            <button key={q} onClick={() => void search(q)}>
              <Search size={16} />
              <span>{q}</span>
              <ArrowUpRight size={15} />
            </button>
          ))}
        </div>
      )}
      {turns.map((turn, i) => (
        <section className="assistant-turn" key={i}>
          <div className="assistant-question">{turn.question}</div>
          <span className="assistant-result-label">
            {turn.mode === 'semantic' ? 'Rujukan ayat' : 'Hasil kata kunci'}
          </span>
          {turn.results.length ? (
            turn.results.map((hit) => (
              <Card key={`${hit.surah}:${hit.ayah}`}>
                <span className="badge">
                  {hit.name} ({hit.surah}): {hit.ayah}
                </span>
                <p className="arabic" dir="rtl" lang="ar">
                  {hit.arabic}
                </p>
                <p>{hit.translation}</p>
                <ButtonLink href={`/quran/${hit.surah}?ayat=${hit.ayah}`} secondary>
                  Baca ayat & tafsir lengkap
                </ButtonLink>
              </Card>
            ))
          ) : (
            <Card>
              <p>Belum ada ayat yang cocok. Coba tema yang lebih spesifik.</p>
            </Card>
          )}
        </section>
      ))}
      {loading && <Loading />}
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <form
        className="assistant-form"
        onSubmit={(e) => {
          e.preventDefault();
          void search(query);
        }}
      >
        <label htmlFor="assistant-query" className="sr-only">
          Pertanyaan atau tema ayat
        </label>
        <textarea
          id="assistant-query"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          minLength={3}
          maxLength={200}
          required
          placeholder="Tema apa yang ingin kamu pahami?"
          rows={2}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void search(query);
            }
          }}
        />
        <button
          className="button"
          disabled={loading || query.trim().length < 3}
          aria-label="Cari rujukan"
        >
          <Send size={19} />
        </button>
      </form>
      <p className="assistant-source">Pencarian oleh EQuran.id · Baca ayat beserta tafsirnya.</p>
    </section>
  );
}
