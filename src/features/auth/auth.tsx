'use client';
import { useEffect, useState } from 'react';
import { LogOut, Mail } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { ButtonLink, Card, ErrorMessage } from '@/components/ui';
import { supabase } from '@/lib/supabase';
export default function Auth() {
  const { user, toast, passwordRecovery, setPasswordRecovery } = useApp();
  const [mode, setMode] = useState(passwordRecovery ? 'password' : 'masuk'),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [name, setName] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (passwordRecovery) setMode('password');
  }, [passwordRecovery]);
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setMode('password');
    });
    if (location.hash.includes('type=recovery')) setMode('password');
    return () => data.subscription.unsubscribe();
  }, []);
  if (user && mode !== 'password')
    return (
      <>
        <span className="eyebrow">AKUN SAHABAT QUR’AN</span>
        <h1>
          Selamat datang
          <br />
          kembali.
        </h1>
        <Card>
          <Mail size={25} />
          <strong>{user.email}</strong>
          <p>
            Akun ini terhubung ke Supabase. Cadangan cloud dikelola dari pengaturan; profil tamu
            tetap terpisah di perangkat.
          </p>
          <ButtonLink href="/pengaturan/cadangan">Cadangan & sinkronisasi</ButtonLink>
          <ButtonLink href="/kelompok" secondary>
            Kelompok daring
          </ButtonLink>
        </Card>
        <button
          className="button secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const result = await supabase?.auth.signOut();
            setBusy(false);
            if (result?.error) setError('Belum berhasil keluar. Periksa koneksi dan coba lagi.');
            else toast('Kamu sudah keluar. Data akun tetap terpisah dari profil tamu.');
          }}
        >
          <LogOut size={17} />
          Keluar akun
        </button>
        {error && <ErrorMessage>{error}</ErrorMessage>}
      </>
    );
  return (
    <>
      <span className="eyebrow">SATU AKUN, HIKMAH YANG TERSAMBUNG</span>
      <h1>
        {mode === 'daftar'
          ? 'Mulai perjalananmu.'
          : mode === 'lupa'
            ? 'Kembali ke akunmu.'
            : mode === 'password'
              ? 'Buat kata sandi baru.'
              : 'Senang bertemu lagi.'}
      </h1>
      <p className="muted">
        {mode === 'lupa'
          ? 'Kami akan mengirim tautan pemulihan melalui Supabase.'
          : 'Catatan pribadi, cadangan cloud, dan kelompok belajar dalam satu ruang.'}
      </p>
      {!supabase && (
        <ErrorMessage>
          Konfigurasi Supabase belum tersedia. Mode lokal tetap bisa digunakan.
        </ErrorMessage>
      )}
      <form
        className="web-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!supabase) return;
          setError('');
          setBusy(true);
          try {
            if (mode === 'lupa') {
              const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: `${location.origin}/akun`,
              });
              if (error) throw error;
              toast('Jika email terdaftar, tautan pemulihan akan dikirim.');
            } else if (mode === 'password') {
              const { error } = await supabase.auth.updateUser({ password });
              if (error) throw error;
              toast('Kata sandi berhasil diperbarui.');
              setPasswordRecovery(false);
              setMode('masuk');
            } else if (mode === 'daftar') {
              const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                  data: { name: name.trim() },
                  emailRedirectTo: `${location.origin}/akun`,
                },
              });
              if (error) throw error;
              toast(
                data.session
                  ? 'Akun dibuat. Selamat datang!'
                  : 'Periksa email untuk konfirmasi pendaftaran.',
              );
            } else {
              const { error } = await supabase.auth.signInWithPassword({ email, password });
              if (error) throw error;
              toast('Berhasil masuk. Ruang pribadi akunmu sudah siap.');
            }
          } catch (e) {
            const message = (e as Error).message;
            setError(
              message.includes('Invalid login')
                ? 'Email atau kata sandi belum sesuai.'
                : message.includes('Email not confirmed')
                  ? 'Konfirmasikan email sebelum masuk.'
                  : message.includes('rate limit')
                    ? 'Terlalu banyak percobaan. Tunggu sebentar sebelum mencoba lagi.'
                    : `Akun belum dapat diproses. ${message}`,
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {mode === 'daftar' && (
          <label className="web-field">
            Nama panggilan
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              required
              autoComplete="nickname"
            />
          </label>
        )}
        {mode !== 'password' && (
          <label className="web-field">
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </label>
        )}
        {mode !== 'lupa' && (
          <label className="web-field">
            Kata sandi
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete={mode === 'masuk' ? 'current-password' : 'new-password'}
            />
            <small>Minimal 8 karakter.</small>
          </label>
        )}
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <button className="button" type="submit" disabled={busy || !supabase}>
          {busy
            ? 'Memproses…'
            : mode === 'daftar'
              ? 'Buat akun'
              : mode === 'lupa'
                ? 'Kirim tautan pemulihan'
                : mode === 'password'
                  ? 'Simpan kata sandi'
                  : 'Masuk ke akun'}
        </button>
      </form>
      {mode !== 'password' && (
        <div className="auth-options">
          <button
            className="text-link"
            onClick={() => {
              setError('');
              setMode(mode === 'daftar' ? 'masuk' : 'daftar');
            }}
          >
            {mode === 'daftar' ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}
          </button>
          <button
            className="text-link"
            onClick={() => {
              setError('');
              setMode(mode === 'lupa' ? 'masuk' : 'lupa');
            }}
          >
            {mode === 'lupa' ? 'Kembali masuk' : 'Lupa kata sandi?'}
          </button>
        </div>
      )}
      <ButtonLink href="/" secondary>
        Lanjut menjelajah
      </ButtonLink>
      <p className="local-label">
        Data tamu tetap di profil perangkat. Pendaftaran tidak otomatis mengunggah catatan tamu.
      </p>
    </>
  );
}
