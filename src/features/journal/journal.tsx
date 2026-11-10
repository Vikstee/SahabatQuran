'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Download, PencilLine, Search, Share2, Trash2 } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { Art, ButtonLink, Card, Empty, ErrorMessage } from '@/components/ui';
import type { FeatureProps } from '@/components/feature-router';
import type { Entry } from '@/lib/types';
export default function Journal({ segments }: FeatureProps) {
  const { data, setData, toast } = useApp();
  const [query, setQuery] = useState('');
  const router = useRouter();
  if (segments[0] === 'baru') return <Editor />;
  const entry = segments[0] ? data.entries.find((e) => e.id === segments[0]) : null;
  if (segments[0] && !entry)
    return (
      <Empty title="Catatan tidak ditemukan.">
        <ButtonLink href="/jurnal">Kembali ke jurnal</ButtonLink>
      </Empty>
    );
  if (entry && segments[1] === 'edit') return <Editor entry={entry} />;
  if (entry)
    return (
      <>
        <span className="badge">{entry.kind === 'note' ? 'Catatan ayat' : 'Refleksi pribadi'}</span>
        <h1>{entry.title}</h1>
        <p className="small muted">
          {entry.ref} · {new Date(entry.createdAt).toLocaleDateString('id-ID')}
        </p>
        <Card>
          <p className="saved-text">{entry.text}</p>
        </Card>
        {entry.actions.length > 0 && (
          <Card>
            <h2>Aksi kecil saya</h2>
            {entry.actions.map((a) => (
              <p key={a}>✓ {a}</p>
            ))}
          </Card>
        )}
        {entry.surah && (
          <ButtonLink href={`/quran/${entry.surah}?ayat=${entry.ayah ?? 1}`} secondary>
            Buka ayat rujukan
          </ButtonLink>
        )}
        <div className="prayer-actions">
          <ButtonLink href={`/jurnal/${entry.id}/edit`} secondary>
            <PencilLine size={17} />
            Ubah catatan
          </ButtonLink>
          <button
            className="button secondary"
            onClick={async () => {
              try {
                const text = `${entry.title}\n${entry.ref}\n\n${entry.text}\n\nRefleksi pribadi · Sahabat Qur’an`;
                if (navigator.share) await navigator.share({ text });
                else {
                  await navigator.clipboard.writeText(text);
                  toast('Refleksi disalin.');
                }
              } catch {
                toast('Refleksi belum dibagikan.');
              }
            }}
          >
            <Share2 size={17} />
            Bagikan
          </button>
        </div>
        <button
          className="button ghost danger"
          onClick={() => {
            if (
              window.confirm(
                'Hapus catatan ini dari perangkat? Tindakan ini tidak dapat dibatalkan.',
              )
            ) {
              setData((d) => ({ ...d, entries: d.entries.filter((e) => e.id !== entry.id) }));
              router.push('/jurnal');
              toast('Catatan dihapus dari perangkat.');
            }
          }}
        >
          <Trash2 size={16} />
          Hapus catatan
        </button>
        <p className="local-label">Pribadi. Tidak dibagikan ke kelompok secara otomatis.</p>
      </>
    );
  const found = data.entries.filter((e) =>
    `${e.title} ${e.text} ${e.ref}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <p className="eyebrow">RUANG UNTUK MERENUNG</p>
      <section className="journal-overview">
        <Art name="journal" className="overview-object" />
        <h1>
          Jejak kecil,
          <br />
          makna yang tinggal.
        </h1>
        <div className="stats">
          <div className="stat">
            <strong>{data.entries.length}</strong>
            <span>Catatan saya</span>
          </div>
          <div className="stat">
            <strong>{data.completed.filter((x) => !x.endsWith(':quiz')).length}</strong>
            <span>Sesi selesai</span>
          </div>
          <div className="stat">
            <strong>{data.entries.length}</strong>
            <span>Pribadi</span>
          </div>
        </div>
      </section>
      <label className="search-field">
        <Search size={19} />
        <input
          aria-label="Cari catatan"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari kata, ayat, atau judul…"
        />
      </label>
      {!data.entries.length ? (
        <Empty title="Simpan satu hikmah dari harimu.">
          <p>Belum ada catatanmu. Satu kalimat pun berarti.</p>
        </Empty>
      ) : found.length ? (
        found.map((e) => (
          <Card key={e.id} className="web-entry">
            <div className="between">
              <span className="badge">{e.kind === 'note' ? 'Catatan ayat' : 'Refleksi saya'}</span>
              <span className="small muted">
                {new Date(e.createdAt).toLocaleDateString('id-ID')}
              </span>
            </div>
            <h2>{e.title}</h2>
            <p className="small muted">{e.ref}</p>
            <p className="saved-text">
              {e.text.slice(0, 160)}
              {e.text.length > 160 ? '…' : ''}
            </p>
            <ButtonLink href={`/jurnal/${e.id}`} secondary>
              Baca catatan
            </ButtonLink>
          </Card>
        ))
      ) : (
        <Empty title="Belum ada catatan yang cocok.">
          <p>Coba kata lainnya.</p>
        </Empty>
      )}
      <ButtonLink href="/jurnal/baru">
        <PencilLine size={17} />
        Tulis refleksi baru
      </ButtonLink>
      <ButtonLink href="/pengaturan/cadangan" secondary>
        <Download size={17} />
        Cadangkan catatan
      </ButtonLink>
    </>
  );
}
function Editor({ entry }: { entry?: Entry }) {
  const { data, setData, saveEntry } = useApp();
  const router = useRouter();
  const params =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();
  const surah = entry?.surah ?? (Number(params.get('surah')) || undefined);
  const ayah = entry?.ayah ?? (Number(params.get('ayat')) || undefined);
  const name = params.get('nama') ?? '';
  const reference =
    entry?.ref ??
    (surah && ayah && surah >= 1 && surah <= 114 && ayah >= 1 && ayah <= 286
      ? `${name || 'Surah'} (${surah}): ${ayah}`
      : 'Refleksi harian');
  const [title, setTitle] = useState(entry?.title ?? '');
  const [text, setText] = useState(entry?.text ?? data.draft);
  const [error, setError] = useState('');
  return (
    <>
      <span className="badge">{reference}</span>
      <h1>
        Hikmah kecil,
        <br />
        untuk diingat.
      </h1>
      <p className="quiet-note">Refleksi pribadi · bukan kutipan tafsir.</p>
      <form
        className="web-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim() || !text.trim()) {
            setError('Isi judul dan catatanmu terlebih dahulu.');
            return;
          }
          const now = new Date().toISOString(),
            id = entry?.id ?? crypto.randomUUID();
          saveEntry({
            id,
            title: title.trim(),
            text: text.trim(),
            ref: reference,
            createdAt: entry?.createdAt ?? now,
            updatedAt: now,
            kind: entry?.kind ?? (surah ? 'note' : 'reflection'),
            actions: entry?.actions ?? [],
            ...(surah && ayah ? { surah, ayah } : {}),
          });
          router.push(`/jurnal/${id}`);
        }}
      >
        <label className="web-field">
          Judul
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={80}
            required
            placeholder="Misalnya: Belajar bersyukur"
          />
        </label>
        <label className="web-field">
          Catatan pribadi
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (!entry) setData((d) => ({ ...d, draft: e.target.value }));
            }}
            maxLength={2000}
            required
            placeholder="Satu hal yang ingin saya ingat…"
          />
        </label>
        <p className="small muted">{text.length} / 2.000 karakter</p>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <button className="button" type="submit">
          {entry ? 'Simpan perubahan' : 'Simpan catatan pribadi'}
        </button>
      </form>
      <Link prefetch={false} className="button secondary" href="/jurnal">
        <ArrowLeft size={16} />
        Kembali ke jurnal
      </Link>
      <p className="local-label">Draf catatan baru disimpan otomatis di perangkat ini.</p>
    </>
  );
}
