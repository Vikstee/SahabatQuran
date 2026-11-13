'use client';
import { useEffect, useState } from 'react';
import { LogOut, Mail, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { BrandLogo } from '@/components/brand';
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
    [busy, setBusy] = useState(false),
    [showPassword, setShowPassword] = useState(false);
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
    <section className="auth-layout">
      <aside className="auth-visual" aria-hidden="true">
        <div className="auth-arch">
          <BrandLogo />
          <span className="auth-basmala" lang="ar" dir="rtl">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </span>
          <p>
            Dekat dengan ayat.
            <br />
            Dekat dengan hati.
          </p>
        </div>
      </aside>
      <div className="auth-panel">
        <BrandLogo wordmark />
        <div className="auth-heading">
          <span className="eyebrow">RUANG SAHABAT</span>
          <h1>
            {mode === 'daftar'
              ? 'Mulai perjalananmu.'
              : mode === 'lupa'
                ? 'Kembali ke akunmu.'
                : mode === 'password'
                  ? 'Buat kata sandi baru.'
                  : 'Selamat datang kembali.'}
          </h1>
          <p className="muted">
            {mode === 'lupa'
              ? 'Tautan pemulihan akan dikirim ke emailmu.'
              : mode === 'daftar'
                ? 'Awali kebiasaan baik, satu ayat setiap hari.'
                : 'Lanjutkan perjalanan baikmu hari ini.'}
          </p>
        </div>
        {(mode === 'masuk' || mode === 'daftar') && (
          <div className="auth-tabs" aria-label="Pilihan akun">
            <button
              aria-pressed={mode === 'masuk'}
              onClick={() => {
                setMode('masuk');
                setError('');
              }}
            >
              Masuk
            </button>
            <button
              aria-pressed={mode === 'daftar'}
              onClick={() => {
                setMode('daftar');
                setError('');
              }}
            >
              Daftar
            </button>
          </div>
        )}
        {!supabase && (
          <ErrorMessage>
            Layanan akun belum tersedia. Kamu tetap bisa menggunakan profil tamu.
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
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete={mode === 'masuk' ? 'current-password' : 'new-password'}
              />
              <button
                type="button"
                className="auth-password-toggle"
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
              {mode !== 'masuk' && <small>Minimal 8 karakter.</small>}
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
            <ArrowRight size={17} />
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
        <p className="local-label">Catatan tamu tetap tersimpan di perangkat.</p>
      </div>
    </section>
  );
}
