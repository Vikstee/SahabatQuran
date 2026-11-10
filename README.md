# Sahabat Qur’an

Aplikasi Next.js / TypeScript untuk membaca Al-Qur’an, mendengarkan murottal, menjaga waktu salat, belajar, dan mencatat refleksi. Desain mengikuti aset Sahabat-Quran yang disediakan, dengan pembaruan panel audio serta tata letak responsif.

## Menjalankan lokal

Gunakan Node.js 22 atau lebih baru. Pengembangan dan build diperiksa dengan Node 24.

```sh
npm ci
# Windows PowerShell:
Copy-Item .env.example .env.local
# Isi dua variabel NEXT_PUBLIC_SUPABASE_* di .env.local.
npm run dev
```

Buka **http://127.0.0.1:3000**. `.env.local` yang sudah tersedia pada workspace pengembangan berisi konfigurasi pengguna; jangan menimpanya jika sudah dikonfigurasi.

```sh
npm run typecheck
npm test
npm run build
npm start
```

## Fitur dan alur

- **Al-Qur’an:** 114 surah / 6.236 ayat, Arab, latin, terjemahan, tafsir sumber, pencarian surah, lompat ayat, penanda, catatan ayat, dan berbagi.
- **Satu pemutar murottal:** enam qari, surah penuh atau per ayat, antrean, ulang, acak, kecepatan, progres, dan pemutar kecil yang bertahan saat berpindah halaman. Pembaca dan halaman audio menggunakan satu elemen audio.
- **Salat:** tanggal dan lokasi dinamis, hitung mundur, widget gelap, pemilihan kota/GPS, kalender `.ics`, tabel bulanan, dan ekspor CSV.
- **Jadwal wilayah:** pilihan provinsi/kabupaten dari EQuran.id yang mencantumkan Bimas Islam Kemenag RI sebagai sumber. Tahun/bulan diminta sesuai pilihan, tanpa tabel tahun tetap. Perhitungan astronomis lokal tersedia terpisah, dengan label sumber yang jelas.
- **Kiblat:** arah geografis dan jarak ke Ka’bah. Orientasi utara tetap; tidak menggunakan sensor kompas atau kamera AR.
- **Belajar:** empat perjalanan dengan bacaan, latihan, koreksi jawaban, refleksi, dan progres yang dicatat setelah menyimpan refleksi.
- **Game:** sambung ayat dan tebak ayat melalui murottal; soal dan kunci dibentuk dari urutan ayat sumber.
- **Asisten Al-Qur’an:** pencarian semantik AI EQuran.id, lalu verifikasi setiap teks hasil terhadap korpus. Jika layanan tidak tersedia, beralih ke pencarian kata kunci yang ditandai. Tidak membuat fatwa atau jawaban agama generatif.
- **Doa & dzikir:** 227 bacaan pada snapshot saat ini, dengan latin, arti, kategori, dan keterangan sumber. Jumlah/ID mengikuti penyedia.
- **Kajian, blog & panduan:** tautan LPMQ/Pustaka Lajnah serta panduan penggunaan asli Sahabat Qur’an. Materi editorial dibedakan dari tafsir.
- **Jurnal & akun:** CRUD catatan, draf, pencarian, berbagi, cadangan JSON, pemulihan, akun Supabase, dan simpan/muat cloud secara eksplisit.
- **Kelompok:** mode perangkat serta mode daring Supabase; buat, gabung lewat kode, daftar anggota, dan diskusi. Pesan cloud diperbarui setiap delapan detik.
- **PWA:** manifest, ikon, service worker pada build produksi, dan cache halaman/bacaan publik yang pernah dimuat. Pengingat saat aplikasi ditutup disediakan melalui impor kalender, bukan push notification.

## Struktur

```text
src/app/                  Next.js routes, API, metadata, dan CSS dasar
src/components/           shell, state pribadi, UI bersama, pemilihan modul dinamis
src/features/quran/       pembaca, pemutar tunggal, game, layanan data
src/features/prayer/      salat, kurva waktu, jadwal bulanan
src/features/journey/     materi dan alur belajar
src/features/journal/     catatan dan refleksi
src/features/groups/      kelompok perangkat dan Supabase
src/features/assistant/   pencarian semantik dengan rujukan terverifikasi
src/features/guides/      panduan editorial
src/features/             beranda, onboarding, akun, kajian/doa, pengaturan
src/lib/                  tipe, validasi cadangan, perhitungan, klien Supabase
supabase/migrations/      skema, grant, RLS, dan RPC kelompok
public/data/              korpus lengkap dan snapshot sumber untuk cadangan lokal
public/assets/            gambar/font asli yang diekstrak dari desain
scripts/                  impor, audit, dan penyiapan aset
tests/                    uji logika dan alur browser
artifacts/                bukti audit dan pratinjau lokal
Sahabat-Quran/            referensi desain asli, dipertahankan tanpa perubahan
```

`reference.css` mempertahankan gaya sumber. `globals.css` menyesuaikan aplikasi web, grid desktop, dan layar kecil. `features/quran/quran.css` berisi pembaruan desain pembaca/pemutar. Kode fitur dimuat dengan `next/dynamic`; player provider tetap hidup pada layout sehingga audio tidak terputus saat navigasi.

## Supabase

Korpus telah diimpor ke proyek yang diberikan: **114 surah, 6.236 ayat, 0 surah tidak lengkap**. Lihat [laporan impor](supabase/quran-import-report.json) dan [audit database](supabase/database-audit.json).

Pada proyek Supabase baru:

1. Jalankan `supabase/migrations/001_quran.sql`, lalu `002_app.sql`. Migrasi aplikasi dijalankan satu kali.
2. Untuk impor otomatis, isi variabel database lokal di `.env.local` serta unduh CA proyek sesuai [petunjuk sertifikat](supabase/certs/README.md).
3. Jalankan `npm run db:seed`. Untuk jaringan IPv6: `npm run db:seed -- --ipv6`.
4. Aktifkan Email Auth dan tambahkan URL localhost serta domain Vercel pada **Auth → URL Configuration → Redirect URLs** untuk konfirmasi/pemulihan akun.

Runtime web hanya memerlukan URL dan publishable key. Password database dan sertifikat hanya digunakan skrip lokal. Tidak ada service-role key pada aplikasi. Data Al-Qur’an memiliki hak baca publik; klien tidak dapat menulisnya. Data pribadi dibatasi pemilik; kelompok dan pesan dibatasi keanggotaan.

```sh
npm run data:quran                # unduh/validasi seluruh korpus dengan checkpoint
npm run db:audit -- --ipv6        # hitung kelengkapan dan cek grant/RLS
node scripts/audit-cloud.mjs --ipv6 # uji dua identitas dalam transaksi rollback
```

## Sumber dan perhitungan jangka panjang

- [SDK resmi EQuran.id](https://github.com/equran/equran), [API Al-Qur’an](https://equran.id/apidev/v2), [doa](https://equran.id/apidev/doa), [jadwal](https://equran.id/apidev/shalat), [pencarian semantik](https://equran.id/apidev/vector).
- [Adhan](https://github.com/batoulapps/adhan-js): algoritma astronomi Jean Meeus. Parameter lokal: Subuh 20°, Isya 18°, Asar Syafi’i, tambahan dua menit pada waktu salat. Ini bukan pengesahan jadwal resmi Kemenag.
- Jadwal lokal dihitung untuk setiap tanggal dari koordinat dan zona waktu IANA. Tidak bergantung pada berkas jadwal 2026 atau subscription API berbayar. Pengujian mencakup pergantian tanggal/zona dan tahun hingga 2099; layanan resmi tetap bergantung pada ketersediaan periode dari penyedia.
- Kalender Hijriah mengikuti perhitungan browser, dapat berbeda dari penetapan resmi. Imsak lokal adalah estimasi 10 menit sebelum Subuh. Dhuha hanya ditampilkan bila tersedia dari jadwal wilayah.
- Aset/foto/font dan lisensinya mengikuti referensi pengguna; daftar pada `Sahabat-Quran/SUMBER-VISUAL.txt` dan `public/licenses/`.

## Audit dan pengujian

```sh
npx playwright install webkit firefox
npm run test:e2e                  # Edge, WebKit, Firefox
npm run audit:services           # server lokal harus berjalan
npm run format:check
```

Lihat [catatan audit dan batas verifikasi](docs/AUDIT.md). Pengujian mesin WebKit bukan sertifikasi Safari/iPhone fisik. Email konfirmasi, sensor, pemasangan perangkat, dan deployment Vercel tetap memerlukan pemeriksaan pada lingkungan tujuan.

## Deploy sendiri ke Vercel

1. Import repository GitHub ini. Pilih preset **Next.js** dan root repository.
2. Set `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` pada Environment Variables Vercel. **Jangan unggah `.env.local` atau password database.**
3. Build command: `npm run build`. Install command: `npm ci`.
4. Deploy, lalu daftarkan domain HTTPS hasilnya pada pengaturan redirect Supabase Auth.
5. Periksa login/konfirmasi/pemulihan, audio, GPS, zona waktu, dan pemasangan PWA pada perangkat sasaran.

Tidak ada deployment Vercel otomatis dari workspace ini.
