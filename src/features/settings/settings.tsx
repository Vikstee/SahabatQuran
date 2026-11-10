'use client';
import { useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Clock,
  Cloud,
  Download,
  Info,
  LockKeyhole,
  LogIn,
  NotebookPen,
  Upload,
} from 'lucide-react';
import { useApp } from '@/components/app-provider';
import {
  ButtonLink,
  Card,
  ErrorMessage,
  Photo,
  SectionHeading,
  SettingsLink,
} from '@/components/ui';
import { validData, freshData } from '@/lib/data';
import type { FeatureProps } from '@/components/feature-router';
export default function Settings({ segments }: FeatureProps) {
  const { data, setData, user, toast, sync, storageAvailable } = useApp();
  const [name, setName] = useState(data.name),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  function exportData() {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            { schema: 1, app: 'Sahabat Qur’an', exportedAt: new Date().toISOString(), data },
            null,
            2,
          ),
        ],
        { type: 'application/json' },
      ),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `sahabat-quran-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Cadangan diunduh. Simpan berkas di tempat pribadi.');
  }
  const page = segments[0];
  if (page === 'sumber')
    return (
      <>
        <p className="eyebrow">JELAS SUMBERNYA</p>
        <h1>
          Belajar dengan
          <br />
          rujukan yang terbuka.
        </h1>
        <Card>
          <h2>Al-Qur’an & tafsir</h2>
          <p>
            Teks Arab, latin, terjemahan Indonesia, tafsir, dan tautan murottal dari EQuran.id
            melalui SDK resminya. Penyedia mencantumkan Kemenag RI sebagai sumber data Al-Qur’an.
          </p>
          <p>
            Seluruh 114 surah dan 6.236 ayat disertakan sebagai cadangan lokal yang telah diperiksa
            jumlah serta urutannya. Catatan dan penjelasan latihan di aplikasi adalah materi
            pendamping, bukan teks tafsir.
          </p>
          <a
            className="text-link"
            href="https://equran.id/apidev/v2"
            target="_blank"
            rel="noopener noreferrer"
          >
            Dokumentasi sumber Al-Qur’an
          </a>
        </Card>
        <Card>
          <h2>Waktu salat & kiblat</h2>
          <p>
            Jadwal wilayah bulanan diambil dari EQuran.id, yang mencantumkan Bimas Islam Kemenag RI
            sebagai sumbernya. Perhitungan lokal memakai Adhan dan rumus astronomi Jean Meeus.
          </p>
          <p>
            Parameter lokal: Subuh −20°, Isya −18°, Asar Syafi’i, tambahan 2 menit untuk waktu
            salat. Perhitungan ini bukan pengesahan jadwal resmi. Cocokkan dengan masjid setempat.
            Arah kiblat dihitung terhadap koordinat Ka’bah. Ruang Three.js dapat mengikuti kompas
            absolut setelah izin sensor diberikan, dengan mode manual bila sensor tidak tersedia.
            Tidak memakai kamera.
          </p>
          <a
            className="text-link"
            href="https://github.com/batoulapps/adhan-js"
            target="_blank"
            rel="noopener noreferrer"
          >
            Dasar perhitungan Adhan
          </a>
          <a
            className="text-link"
            href="https://equran.id/apidev/shalat"
            target="_blank"
            rel="noopener noreferrer"
          >
            Sumber jadwal wilayah
          </a>
        </Card>
        <Card>
          <h2>Doa, kajian, dan visual</h2>
          <p>
            Doa dan dzikir dari EQuran.id; rincian rujukan mengikuti keterangan tiap bacaan. Kajian
            menghubungkan ke LPMQ dan Pustaka Lajnah Kemenag RI.
          </p>
          <p>
            Desain dan ilustrasi mengikuti berkas Sahabat-Quran yang diberikan. Foto ilustratif:
            Ahmet Yüksek, Zoshua Colah, Defrino Maasy, Kristjan Kotar, Chengbo Zheng, Ahmed Farook,
            dan Oshadha Viduranga melalui Unsplash. Font Plus Jakarta Sans dan Amiri Quran memakai
            lisensi OFL; ikon Lucide memakai lisensi ISC dan Three.js memakai lisensi MIT.
          </p>
          <a className="text-link" href="/licenses/photo-credits.txt">
            Sumber foto & lisensi
          </a>
          <a className="text-link" href="/licenses/Plus-Jakarta-Sans-OFL.txt">
            Lisensi font Jakarta
          </a>
          <a className="text-link" href="/licenses/Amiri-Quran-OFL.txt">
            Lisensi font Amiri
          </a>
          <a className="text-link" href="/licenses/Lucide-ISC.txt">
            Lisensi ikon
          </a>
          <a className="text-link" href="/licenses/Three-MIT.txt">
            Lisensi Three.js
          </a>
        </Card>
        <ButtonLink href="/pengaturan" secondary>
          Kembali ke pengaturan
        </ButtonLink>
      </>
    );
  if (page === 'privasi')
    return (
      <>
        <h1>
          Ruang pribadi,
          <br />
          tetap dalam kendalimu.
        </h1>
        <Card>
          <LockKeyhole size={27} />
          <h2>Catatanmu bersifat pribadi.</h2>
          <p>
            Catatan disimpan di browser ini. Ketika masuk, data tiap akun menggunakan ruang
            penyimpanan terpisah. Tamu dan akun tidak digabung otomatis.
          </p>
          <p>
            Sinkronisasi cloud hanya dilakukan saat kamu menekan tombol simpan atau muat cloud.
            Catatan pribadi tidak ikut dikirim ke diskusi kelompok. Bagikan hanya melalui tombol
            berbagi yang kamu pilih.
          </p>
          <p>
            Pesan kelompok daring dapat dibaca oleh anggota kelompok. Mode kelompok perangkat hanya
            menyimpan pesan di browser ini.
          </p>
          <p>
            Lokasi diminta setelah kamu menekan tombol lokasi. Kamu dapat memilih kota tanpa
            memberikan lokasi perangkat.
          </p>
        </Card>
        <ButtonLink href="/pengaturan/cadangan">Kelola cadangan & cloud</ButtonLink>
      </>
    );
  if (page === 'cadangan')
    return (
      <>
        <p className="eyebrow">JAGA HIKMAHMU</p>
        <h1>
          Cadangan kecil.
          <br />
          Tenang di kemudian hari.
        </h1>
        <Card>
          <h2>Cadangan perangkat</h2>
          <p>
            {data.entries.length} catatan · {data.bookmarks.length} penanda ayat. Berkas cadangan
            berisi data pribadi. Simpan di tempat yang aman.
          </p>
          <button className="button" onClick={exportData}>
            <Download size={17} />
            Unduh cadangan saya
          </button>
          <button className="button secondary" onClick={() => file.current?.click()}>
            <Upload size={17} />
            Pulihkan dari berkas
          </button>
          <input
            className="sr-only"
            ref={file}
            type="file"
            accept=".json,application/json"
            aria-label="Pilih berkas cadangan"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                if (f.size > 10000000) throw new Error('Berkas terlalu besar. Maksimum 10 MB.');
                const parsed = JSON.parse(await f.text());
                if (parsed.schema !== 1 || !validData(parsed.data))
                  throw new Error('Berkas cadangan tidak valid atau versinya tidak didukung.');
                if (
                  window.confirm(
                    `Pulihkan ${parsed.data.entries.length} catatan? Data saat ini akan diganti. Unduh cadangan sebelum melanjutkan.`,
                  )
                ) {
                  setData(parsed.data);
                  toast('Cadangan berhasil dipulihkan.');
                }
              } catch (error) {
                setError((error as Error).message);
              } finally {
                e.target.value = '';
              }
            }}
          />
        </Card>
        <Card>
          <Cloud size={25} />
          <h2>Cadangan Supabase</h2>
          {user ? (
            <>
              <p>{user.email}</p>
              <p>
                Simpan mengunggah data perangkat ke akun ini. Muat mengganti data perangkat dengan
                cadangan cloud; salinan pemulihan perangkat dibuat terlebih dahulu.
              </p>
              {(['upload', 'download'] as const).map((direction) => (
                <button
                  key={direction}
                  className={`button ${direction === 'download' ? 'secondary' : ''}`}
                  disabled={busy}
                  onClick={async () => {
                    if (
                      !window.confirm(
                        direction === 'upload'
                          ? 'Simpan data perangkat ke cloud? Cadangan cloud akun ini akan diganti.'
                          : 'Muat cadangan cloud dan ganti data di perangkat ini?',
                      )
                    )
                      return;
                    setError('');
                    setBusy(true);
                    try {
                      await sync(direction);
                    } catch (e) {
                      setError((e as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {busy
                    ? 'Memproses…'
                    : direction === 'upload'
                      ? 'Simpan ke cloud'
                      : 'Muat dari cloud'}
                </button>
              ))}
            </>
          ) : (
            <>
              <p>
                Masuk ke akun untuk mencadangkan catatan di cloud. Data tamu tidak disalin ke akun
                secara otomatis.
              </p>
              <ButtonLink href="/akun" secondary>
                Masuk ke akun
              </ButtonLink>
            </>
          )}
        </Card>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <p className="quiet-note">
          {storageAvailable
            ? 'Data tersimpan di browser ini. Menghapus data browser juga menghapus catatan lokal.'
            : 'Penyimpanan browser tidak tersedia; unduh cadangan sebelum menutup aplikasi.'}
        </p>
        <button
          className="button ghost danger"
          onClick={() => {
            if (
              window.confirm(
                'Hapus seluruh catatan, penanda, dan progres dari perangkat untuk profil ini? Data cloud tidak akan dihapus.',
              )
            ) {
              setData(freshData());
              toast('Data profil pada perangkat ini dihapus.');
            }
          }}
        >
          Hapus data profil pada perangkat
        </button>
      </>
    );
  return (
    <>
      <section className="profile-feature">
        <Photo name="arches" className="profile-backdrop" />
        <div className="profile-top">
          <span className="avatar large">{data.name.slice(0, 2).toUpperCase()}</span>
          <div>
            <h1>{data.name}</h1>
            <p>Penuntut ilmu</p>
          </div>
        </div>
        <div className="profile-tags">
          <span>Belajar {data.minutes} menit</span>
          <span>{user ? 'Akun terhubung' : 'Ruang pribadi'}</span>
        </div>
      </section>
      <Card>
        <h2>Nyaman untukmu</h2>
        <form
          className="web-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) {
              setData((d) => ({ ...d, name: name.trim() }));
              toast('Nama panggilan diperbarui.');
            }
          }}
        >
          <label className="web-field">
            Nama panggilan
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
          </label>
          <button className="button secondary">Simpan nama</button>
        </form>
        <label className="web-check">
          <input
            type="checkbox"
            checked={data.largeArabic}
            onChange={(e) => setData((d) => ({ ...d, largeArabic: e.target.checked }))}
          />
          <span>Perbesar tulisan Arab</span>
        </label>
        <label className="web-check">
          <input
            type="checkbox"
            checked={data.showLatin}
            onChange={(e) => setData((d) => ({ ...d, showLatin: e.target.checked }))}
          />
          <span>Tampilkan latin saat membaca</span>
        </label>
      </Card>
      <SectionHeading title="Ruang pribadimu" />
      <Card className="settings-group">
        <SettingsLink href="/mulai/rutinitas" icon={Clock}>
          Rutinitas belajar
        </SettingsLink>
        <SettingsLink href="/jurnal" icon={NotebookPen}>
          Jurnal pribadi
        </SettingsLink>
        <SettingsLink href="/pengaturan/privasi" icon={LockKeyhole}>
          Privasi jurnal
        </SettingsLink>
        <SettingsLink href="/pengaturan/cadangan" icon={Cloud}>
          Cadangan & sinkronisasi
        </SettingsLink>
        <SettingsLink href="/akun" icon={LogIn}>
          {user ? 'Kelola akun' : 'Masuk / daftar akun'}
        </SettingsLink>
      </Card>
      <SectionHeading title="Pendamping ibadah" />
      <Card className="settings-group">
        <SettingsLink href="/salat" icon={Bell}>
          Salat & pengingat
        </SettingsLink>
        <SettingsLink href="/quran" icon={BookOpen}>
          Bacaan & murottal
        </SettingsLink>
        <SettingsLink href="/pengaturan/sumber" icon={Info}>
          Sumber ayat & aplikasi
        </SettingsLink>
      </Card>
      <details className="disclosure">
        <summary>Pasang Sahabat Qur’an</summary>
        <div className="disclosure-body">
          iPhone/iPad: buka di Safari, pilih Bagikan → Tambah ke Layar Utama. Android: buka menu
          browser → Instal aplikasi. Windows/macOS: gunakan ikon instal pada browser yang mendukung.
          Fitur pemasangan bergantung dukungan browser.
        </div>
      </details>
    </>
  );
}
