'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { supabase } from '@/lib/supabase';

type Comment = {
  id: string;
  video_id: string;
  user_id: string;
  display_name: string;
  body: string;
  created_at: string;
};
export default function StudyComments({ videoId }: { videoId: string }) {
  const { user, data } = useApp();
  const [comments, setComments] = useState<Comment[]>([]);
  const [count, setCount] = useState(0);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(
    async (offset = 0) => {
      if (!supabase) {
        setError('Diskusi belum tersedia.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      const result = await supabase
        .from('kajian_comments')
        .select('id,video_id,user_id,display_name,body,created_at', { count: 'exact' })
        .eq('video_id', videoId)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(offset, offset + 19);
      if (result.error) setError('Komentar belum dapat dimuat. Coba lagi.');
      else {
        setComments((old) => (offset ? [...old, ...result.data] : result.data));
        setCount(result.count ?? 0);
      }
      setLoading(false);
    },
    [videoId],
  );
  useEffect(() => {
    void load();
  }, [load]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !user || !text.trim() || busy) return;
    setBusy(true);
    setError('');
    const result = await supabase
      .from('kajian_comments')
      .insert({
        video_id: videoId,
        user_id: user.id,
        display_name: data.name.trim().slice(0, 60) || 'Sahabat',
        body: text.trim(),
      })
      .select('id,video_id,user_id,display_name,body,created_at')
      .single();
    if (result.error) setError('Komentar belum terkirim. Coba lagi.');
    else {
      setComments((old) => [result.data, ...old]);
      setCount((old) => old + 1);
      setText('');
    }
    setBusy(false);
  }
  async function remove(id: string) {
    if (!supabase || !user || busy) return;
    setBusy(true);
    setError('');
    const result = await supabase
      .from('kajian_comments')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)
      .select('id');
    if (result.error || !result.data?.length) setError('Komentar belum dapat dihapus. Coba lagi.');
    else {
      setComments((old) => old.filter((comment) => comment.id !== id));
      setCount((old) => old - 1);
    }
    setBusy(false);
  }
  return (
    <section className="study-comments" aria-labelledby="study-comments-heading">
      <div className="study-comments-heading">
        <h2 id="study-comments-heading">
          Komentar <span>{count}</span>
        </h2>
        <small>Sahabat Qur’an</small>
      </div>
      <form className="study-comment-form" onSubmit={submit}>
        <span className="study-avatar" aria-hidden="true">
          {data.name.slice(0, 2).toUpperCase()}
        </span>
        <div>
          <label className="sr-only" htmlFor="study-comment">
            Tambahkan komentar
          </label>
          <textarea
            id="study-comment"
            placeholder="Bagikan hal yang kamu pelajari…"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={2000}
            rows={2}
            disabled={!user || busy}
            required
          />
          {user ? (
            <button className="study-comment-send" disabled={busy || !text.trim()}>
              <Send size={15} aria-hidden="true" />
              {busy ? 'Mengirim…' : 'Kirim komentar'}
            </button>
          ) : (
            <Link prefetch={false} href="/akun" className="study-comment-signin">
              Masuk untuk berkomentar
            </Link>
          )}
        </div>
      </form>
      {error && (
        <div className="study-comment-error" role="alert">
          {error}
          <button type="button" onClick={() => void load()}>
            Coba lagi
          </button>
        </div>
      )}
      {loading && (
        <p className="study-comment-empty" role="status">
          Memuat komentar…
        </p>
      )}
      {!loading && !error && !comments.length && (
        <p className="study-comment-empty">Jadilah yang pertama berbagi hikmah.</p>
      )}
      <div className="study-comment-list">
        {comments.map((comment) => (
          <article className="study-comment" key={comment.id}>
            <span className="study-avatar" aria-hidden="true">
              {comment.display_name.slice(0, 2).toUpperCase()}
            </span>
            <div>
              <div className="study-comment-meta">
                <strong>{comment.display_name}</strong>
                <time dateTime={comment.created_at}>
                  {new Intl.DateTimeFormat('id-ID', {
                    timeZone: data.location.timezone,
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  }).format(new Date(comment.created_at))}
                </time>
              </div>
              <p>{comment.body}</p>
            </div>
            {comment.user_id === user?.id && (
              <button
                type="button"
                className="study-comment-delete"
                aria-label="Hapus komentar saya"
                onClick={() => void remove(comment.id)}
                disabled={busy}
              >
                <Trash2 size={16} />
              </button>
            )}
          </article>
        ))}
      </div>
      {comments.length < count && (
        <button
          type="button"
          className="study-load-comments"
          onClick={() => void load(comments.length)}
          disabled={loading}
        >
          Muat komentar lainnya
        </button>
      )}
    </section>
  );
}
