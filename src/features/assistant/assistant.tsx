'use client';
import { useState } from 'react';
import { Bot, Search, Send } from 'lucide-react';
import { ButtonLink, Card, ErrorMessage, Loading } from '@/components/ui';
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
    <>
      <div className="assistant-intro">
        <span className="assistant-symbol">
          <Bot size={30} />
        </span>
        <span className="eyebrow">ASISTEN AL-QUR’AN</span>
        <h1>
          Mulai dari
          <br />
          rasa ingin tahu.
        </h1>
        <p>
          Temukan rujukan ayat melalui pencarian makna dengan bantuan AI EQuran.id. Teks hasil
          selalu diambil dari korpus Al-Qur’an yang terverifikasi.
        </p>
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
              <Search size={17} />
              {q}
            </button>
          ))}
        </div>
      )}
      {turns.map((turn, i) => (
        <section className="assistant-turn" key={i}>
          <div className="assistant-question">{turn.question}</div>
          <p className="quiet-note">
            {turn.mode === 'semantic'
              ? 'Rujukan melalui pencarian semantik EQuran.id.'
              : 'Pencarian kata kunci · layanan semantik belum memberikan hasil yang dapat diverifikasi.'}
          </p>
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
              <p>
                Belum ada rujukan yang cocok. Coba tema atau kata yang lebih spesifik, misalnya
                “sabar” atau “orang tua”.
              </p>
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
        />
        <button
          className="button"
          disabled={loading || query.trim().length < 3}
          aria-label="Cari rujukan"
        >
          <Send size={19} />
        </button>
      </form>
      <p className="tiny-source">
        Pertanyaan dikirim ke EQuran.id untuk pencarian makna. Asisten menampilkan rujukan dan tidak
        menghasilkan fatwa atau jawaban agama baru. Baca konteks serta tafsir dan diskusikan
        pertanyaan hukum dengan guru yang kompeten.
      </p>
    </>
  );
}
