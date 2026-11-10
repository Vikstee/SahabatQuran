'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Copy, Plus, Send, Users } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { Art, ButtonLink, Card, Empty, ErrorMessage, Photo, SectionHeading } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import type { Group, Message } from '@/lib/types';
import type { FeatureProps } from '@/components/feature-router';
export default function Groups({ segments }: FeatureProps) {
  const { data, setData, user, toast } = useApp();
  const [cloud, setCloud] = useState(!!user),
    [groups, setGroups] = useState<Group[]>([]),
    [messages, setMessages] = useState<Message[]>([]),
    [members, setMembers] = useState<{ user_id: string; display_name: string }[]>([]);
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [name, setName] = useState(''),
    [code, setCode] = useState(''),
    [text, setText] = useState('');
  const router = useRouter();
  const groupId = segments[0] && !['gabung', 'buat'].includes(segments[0]) ? segments[0] : null;
  const currentGroups = cloud ? groups : data.groups;
  const group = currentGroups.find((g) => g.id === groupId);
  const load = useCallback(async () => {
    if (!cloud || !supabase || !user) return;
    const { data: rows, error } = await supabase
      .from('study_groups')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      setError(
        'Kelompok daring belum dapat dimuat. Periksa koneksi dan migrasi Supabase. Kelompok perangkat tetap dapat digunakan.',
      );
      return;
    }
    setGroups(
      (rows ?? []).map((g) => ({
        id: g.id,
        name: g.name,
        code: g.invite_code,
        createdAt: g.created_at,
        memberName: data.name,
      })),
    );
    if (groupId) {
      const [chat, people] = await Promise.all([
        supabase
          .from('group_messages')
          .select('*')
          .eq('group_id', groupId)
          .order('created_at', { ascending: false })
          .limit(100),
        supabase.from('group_members').select('user_id,display_name').eq('group_id', groupId),
      ]);
      if (chat.error || people.error) {
        setError('Diskusi belum dapat dimuat. Coba lagi.');
        return;
      }
      const names = new Map(people.data?.map((m) => [m.user_id, m.display_name]));
      setMessages(
        (chat.data ?? []).reverse().map((m) => ({
          id: m.id,
          groupId: m.group_id,
          name: names.get(m.sender_id) ?? 'Sahabat',
          text: m.text,
          createdAt: m.created_at,
        })),
      );
      setMembers(people.data ?? []);
    }
    setError('');
  }, [cloud, user, groupId, data.name]);
  useEffect(() => {
    void load();
    if (!cloud || !groupId) return;
    const interval = setInterval(() => {
      void load();
    }, 8000);
    return () => clearInterval(interval);
  }, [load, cloud, groupId]);
  async function create() {
    if (name.trim().length < 3) {
      setError('Nama kelompok minimal 3 karakter.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      let id: string;
      if (cloud) {
        if (!supabase || !user) throw new Error('Masuk ke akun terlebih dahulu.');
        const result = await supabase.rpc('create_study_group', { p_name: name.trim() });
        if (result.error)
          throw new Error('Kelompok belum berhasil dibuat. Periksa koneksi dan migrasi Supabase.');
        id = result.data;
        await load();
      } else {
        id = crypto.randomUUID();
        setData((d) => ({
          ...d,
          groups: [
            {
              id,
              name: name.trim(),
              code: crypto.randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase(),
              createdAt: new Date().toISOString(),
              memberName: d.name,
            },
            ...d.groups,
          ],
        }));
      }
      toast('Kelompok dibuat.');
      router.push(`/kelompok/${id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function join() {
    setBusy(true);
    setError('');
    try {
      let id: string;
      if (cloud) {
        if (!supabase || !user) throw new Error('Masuk ke akun terlebih dahulu.');
        const result = await supabase.rpc('join_study_group', {
          p_code: code.trim().toUpperCase(),
        });
        if (result.error)
          throw new Error(
            'Kode tidak ditemukan atau layanan tidak tersedia. Periksa kode dan coba lagi.',
          );
        id = result.data;
        await load();
      } else {
        const local = data.groups.find((g) => g.code === code.trim().toUpperCase());
        if (!local)
          throw new Error(
            'Kode kelompok perangkat tidak ditemukan. Kode ini hanya berlaku di perangkat yang sama.',
          );
        id = local.id;
      }
      router.push(`/kelompok/${id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function send() {
    if (!groupId || !text.trim()) return;
    setBusy(true);
    setError('');
    try {
      if (cloud) {
        if (!supabase || !user) throw new Error('Masuk untuk mengirim pesan.');
        const { error } = await supabase
          .from('group_messages')
          .insert({ group_id: groupId, sender_id: user.id, text: text.trim() });
        if (error) throw new Error('Pesan belum terkirim. Teks tetap disimpan di kolom pesan.');
        await load();
      } else {
        setData((d) => ({
          ...d,
          messages: [
            ...d.messages,
            {
              id: crypto.randomUUID(),
              groupId,
              name: d.name,
              text: text.trim(),
              createdAt: new Date().toISOString(),
            },
          ],
        }));
      }
      setText('');
      toast(cloud ? 'Pesan terkirim.' : 'Pesan disimpan di perangkat ini.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const mode = (
    <div className="group-mode">
      <span className="badge">{cloud ? 'Kelompok daring' : 'Kelompok perangkat'}</span>
      {user && (
        <label className="small">
          <input
            type="checkbox"
            checked={cloud}
            onChange={(e) => {
              setCloud(e.target.checked);
              setError('');
            }}
          />{' '}
          Gunakan cloud
        </label>
      )}
      <p className="quiet-note">
        {cloud
          ? 'Hanya anggota kelompok dapat membaca diskusi. Diperbarui setiap 8 detik.'
          : 'Mode lokal: kode dan pesan hanya tersedia di browser ini. Masuk untuk menghubungkan anggota di perangkat lain.'}
      </p>
    </div>
  );
  if (segments[0] === 'buat' || segments[0] === 'gabung') {
    const isCreate = segments[0] === 'buat';
    return (
      <>
        <p className="eyebrow">HALAQAH & SAHABAT</p>
        <h1>
          {isCreate ? (
            <>
              Satu niat.
              <br />
              Lingkaran baru.
            </>
          ) : (
            <>
              Satu kode.
              <br />
              Teman bertumbuh.
            </>
          )}
        </h1>
        {mode}
        <form
          className="web-form"
          onSubmit={(e) => {
            e.preventDefault();
            void (isCreate ? create() : join());
          }}
        >
          <label className="web-field">
            {isCreate ? 'Nama kelompok' : 'Kode undangan'}
            <input
              value={isCreate ? name : code}
              onChange={(e) => (isCreate ? setName(e.target.value) : setCode(e.target.value))}
              required
              maxLength={isCreate ? 80 : 12}
              minLength={isCreate ? 3 : 12}
              placeholder={isCreate ? 'Misalnya: Lingkaran Subuh' : '12 karakter kode undangan'}
            />
          </label>
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <button className="button" disabled={busy}>
            {busy ? 'Memproses…' : isCreate ? 'Buat kelompok' : 'Gabung kelompok'}
          </button>
        </form>
        <ButtonLink href="/kelompok" secondary>
          Kembali ke kelompok
        </ButtonLink>
      </>
    );
  }
  if (groupId) {
    if (!group)
      return (
        <>
          {mode}
          {error ? (
            <ErrorMessage>{error}</ErrorMessage>
          ) : (
            <Empty art="community" title="Kelompok belum ditemukan.">
              <p>Pastikan mode kelompok yang dipilih sesuai, lalu buka dari daftar kelompokmu.</p>
            </Empty>
          )}
          <ButtonLink href="/kelompok">Daftar kelompok</ButtonLink>
        </>
      );
    const groupMessages = cloud ? messages : data.messages.filter((m) => m.groupId === groupId);
    return (
      <>
        <span className="eyebrow">RUANG BERBAGI & BERTUMBUH</span>
        <h1>{group.name}</h1>
        {mode}
        {segments[1] === 'anggota' ? (
          <>
            <SectionHeading title="Anggota kelompok" />
            {(cloud ? members : [{ user_id: 'local', display_name: data.name }]).map((m) => (
              <Card key={m.user_id}>
                <div className="between">
                  <span className="avatar">{m.display_name.slice(0, 2).toUpperCase()}</span>
                  <strong>{m.display_name}</strong>
                  <Users size={18} />
                </div>
              </Card>
            ))}
            <ButtonLink href={`/kelompok/${groupId}`} secondary>
              Kembali ke diskusi
            </ButtonLink>
          </>
        ) : (
          <>
            <div className="between">
              <Link prefetch={false} className="text-link" href={`/kelompok/${groupId}/anggota`}>
                <Users size={17} />
                Lihat anggota
              </Link>
              <button
                className="text-link"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(group.code);
                    toast('Kode undangan disalin.');
                  } catch {
                    toast(`Kode undangan: ${group.code}`);
                  }
                }}
              >
                <Copy size={16} />
                Salin kode
              </button>
            </div>
            <p className="invite-code">{group.code}</p>
            <div className="chat-messages" aria-live="polite">
              {groupMessages.length ? (
                groupMessages.map((m) => (
                  <Card key={m.id} className="message mine">
                    <span className="badge">{m.name}</span>
                    <p className="saved-text">{m.text}</p>
                    <time className="small muted">
                      {new Date(m.createdAt).toLocaleString('id-ID', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </time>
                  </Card>
                ))
              ) : (
                <Empty art="community" title="Mulai dengan satu salam.">
                  <p>Bagikan satu hikmah atau pertanyaan untuk didiskusikan.</p>
                </Empty>
              )}
            </div>
            <form
              className="chat-form"
              onSubmit={(e) => {
                e.preventDefault();
                void send();
              }}
            >
              <label className="sr-only" htmlFor="chat-text">
                Pesan diskusi
              </label>
              <textarea
                id="chat-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={1000}
                required
                placeholder="Bagikan satu hikmah…"
              />
              <button className="button" disabled={busy || !text.trim()} aria-label="Kirim pesan">
                <Send size={19} />
              </button>
            </form>
          </>
        )}
        {error && <ErrorMessage>{error}</ErrorMessage>}
      </>
    );
  }
  return (
    <>
      <section className="community-hero">
        <div className="community-banner">
          <Photo name="arches" className="community-photo" eager />
        </div>
        <div className="page-intro">
          <p className="eyebrow">LINGKARAN BELAJAR</p>
          <h1>
            Sendiri memulai.
            <br />
            Bersama bertumbuh.
          </h1>
        </div>
        <Art name="community" className="community-object" />
      </section>
      {mode}
      <SectionHeading title="Halaqah saya" href="/kelompok/gabung" label="Gabung" />
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {currentGroups.length ? (
        currentGroups.map((g) => (
          <section key={g.id} className="group-feature">
            <div className="between">
              <span className="badge">KELOMPOK BELAJAR</span>
              <Users size={19} />
            </div>
            <h2>{g.name}</h2>
            <p>Belajar dan saling menjaga ritme.</p>
            <ButtonLink href={`/kelompok/${g.id}`}>
              Masuk ruang diskusi <ArrowRight size={18} />
            </ButtonLink>
          </section>
        ))
      ) : (
        <Empty art="community" title="Bangun lingkaran belajarmu.">
          <p>Buat kelompok pertama atau bergabung menggunakan kode undangan.</p>
        </Empty>
      )}
      <div className="prayer-actions">
        <ButtonLink href="/kelompok/buat">
          <Plus size={18} />
          Buat kelompok
        </ButtonLink>
        <ButtonLink href="/kelompok/gabung" secondary>
          Gabung dengan kode
        </ButtonLink>
      </div>
      {!user && (
        <ButtonLink href="/akun" secondary>
          Masuk untuk belajar lintas perangkat
        </ButtonLink>
      )}
      <ButtonLink href="/kajian" secondary>
        Temukan kajian resmi
      </ButtonLink>
    </>
  );
}
