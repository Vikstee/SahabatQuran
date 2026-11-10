# Sahabat Qur’an

Aplikasi Next.js / TypeScript untuk membaca Al-Qur’an, mendengarkan murottal, menjaga waktu salat, belajar, dan mencatat refleksi. Desain mengikuti aset Sahabat-Quran yang disediakan, dengan pembaruan panel audio serta tata letak responsif.

## Menjalankan lokal

Gunakan Node.js 24. Runtime dipatok ke `24.x` agar lingkungan lokal dan Vercel konsisten.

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
- **Satu pemutar murottal:** enam qari, surah penuh atau per ayat, antrean, ulang, acak, kecepatan, progres, dan pemutar kecil yang bertahan saat berpindah halaman. Geser pemutar kecil ke kiri/kanan atau tekan tutup untuk menghentikan audio dan menyembunyikannya. Pembaca dan halaman audio menggunakan satu elemen audio.
- **Salat:** tanggal dan zona wilayah dinamis, hitung mundur/kurva langsung, fase bulan dan tanggal Hijriah, latar ilustrasi masjid yang menyatu lewat gradasi, daftar vertikal dengan status waktu, kota/GPS, kalender `.ics`, tabel bulanan, dan ekspor CSV. Informasi waktu tetap pada satu kartu.
- **Pengingat:** tujuh waktu termasuk Imsak dan Syuruq, pilihan per waktu/semua, jeda 0/5/10/15 menit, serta nada lembut, lonceng, dentang, atau tanpa suara. Lama dering 5/10/15/20/30/60 detik berlaku pada suara aplikasi aktif. Notifikasi browser dan kalender 30 hari mengikuti dukungan perangkat. Pilihan tersimpan di profil perangkat dan ikut cadangan cloud yang dipilih pengguna.
- **Jadwal wilayah:** pilihan provinsi/kabupaten dari EQuran.id yang mencantumkan Bimas Islam Kemenag RI sebagai sumber. Tahun/bulan diminta sesuai pilihan, tanpa tabel tahun tetap. Perhitungan astronomis lokal tersedia terpisah, dengan label sumber yang jelas.
- **Kiblat 3D:** ruang Three.js dengan model Ka’bah dan interpretasi pelataran Masjidil Haram: marmer, lengkung bertingkat, kubah, dan menara. Gradasi menyatu dengan halaman. Arah geografis, kompas absolut setelah izin, serta kontrol geser/tombol/keyboard memakai satu modul. Mode manual diberi label simulasi; WebGL tidak tersedia memakai peta. Tidak menggunakan kamera.
- **Belajar:** empat perjalanan dengan bacaan, latihan, koreksi jawaban, refleksi, dan peta progres. Langkah aktif mengikuti penanda baca/latihan yang tersimpan; penyelesaian sesi dicatat setelah refleksi disimpan. Langkah yang belum tersedia ditandai terkunci.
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

`reference.css` mempertahankan gaya sumber. `globals.css` menyesuaikan aplikasi web, grid desktop, dan layar kecil. CSS pembaca/pemutar, salat, dan perjalanan disimpan pada folder fitur masing-masing. Kode fitur dimuat dengan `next/dynamic`; player provider tetap hidup pada layout sehingga audio tidak terputus saat navigasi. Nama Arab memakai teks kanonis dan menyesuaikan ruang setelah font/ukuran panel berubah. Foto surah memakai enam tema ilustratif lokal. Slider menampilkan pratinjau saat digeser, lalu melakukan seek ketika dilepas.

## Mengatur pengingat

1. Pada halaman salat, tekan ikon suara untuk memilih waktu, atau buka **Pengingat & kalender → Pilih semua waktu**. Imsak (estimasi 10 menit sebelum Subuh) dan Syuruq opsional; keduanya tidak mengubah salat wajib berikutnya.
2. Tekan ikon durasi untuk memilih nada dan lama dering tiap waktu; tombol contoh dapat dihentikan dan berhenti otomatis sesuai durasi. Pilih jeda 0, 5, 10, atau 15 menit. **Aktifkan pengingat** meminta izin notifikasi dan mengaktifkan audio setelah ditekan. Setelah reload, gunakan **Aktifkan suara sesi ini** bila browser menangguhkan audio. Jika izin notifikasi ditolak, suara di aplikasi yang aktif masih dapat digunakan.
3. Notifikasi lokal memakai jadwal astronomis wilayah pilihan, pemeriksaan setiap 15 detik, jendela pemicu satu menit, dan kunci pengiriman per waktu/wilayah. Notifikasi yang terlambat karena aplikasi tidak aktif tidak dikirim ulang sebagai pengingat lama.
4. Gunakan satu tombol **Simpan ke kalender**, dengan pilihan **Tanggal terpilih · semua salat** atau **30 hari dari tanggal terpilih · salat pilihan**. Impor berkas dan izinkan alarm di kalender untuk pengingat saat aplikasi ditutup. Unduh ulang setelah mengganti wilayah/pilihan. Tidak ada server push atau cron latar belakang pada versi lokal ini.
5. Suara pengingat memakai Web Audio dan menjeda murottal yang sedang diputar. Nada/durasi khusus hanya berlaku di aplikasi aktif; suara notifikasi OS dan kalender mengikuti perangkat. Izin sistem/perangkat dapat menunda atau memblokir pemberitahuan. Pada iPhone/iPad gunakan web app di layar utama bila izin browser tidak tersedia. GPS memberikan koordinat; zona waktu bisa diperiksa dan dipilih terpisah.

## Ruang kiblat dan ritme hari

Beranda memakai kartu waktu salat yang sama dengan modul salat; seluruh kartu membuka `/salat`. Gradasi area sapaan/header mengikuti waktu wilayah dengan warna tenang tanpa mengubah bentuk panel. Avatar tunggal di kanan header membuka profil, akun, dan fitur tambahan.

Kiblat menggunakan Three.js hanya pada halaman kiblat. Aktifkan sensor dari tombol untuk meminta izin gerakan/kompas; arah relatif tanpa acuan utara tidak dipakai sebagai kompas. Pegang ponsel tegak dan putar perlahan. Mode manual bisa digeser dan memakai tombol kiri/kanan atau keyboard. Indikator sejajar memiliki toleransi ±5°; dalam mode manual indikator hanya menyatakan tampilan sejajar. Sensor vendor dapat memakai utara magnetik; kalibrasi dan pemeriksaan perangkat fisik tetap diperlukan.

Widget dan latar masjid berubah menjadi fajar, pagi, siang, sore, senja, dan malam menurut jadwal wilayah. Kartu dan masjid berbagi satu foto/gradasi latar. Tarik pegangan ke atas (atau tekan/Enter) untuk menggeser kartu keluar dan menampilkan judul ringkas, jam salat, sisa waktu, serta masjid kecil. Bagian ringkas dan pegangan tetap terlihat saat menggulir daftar; tarik kembali ke bawah untuk membuka kartu. Tata letak kartu lengkap dipertahankan. Notasi waktu tidak ditampilkan ganda pada dua keadaan tersebut.

Matahari mengikuti interval terbit–Magrib; bulan ilustratif mengikuti interval Magrib–terbit berikutnya, termasuk setelah Isya dan melintasi tengah malam. Fase sabit/perbani/purnama mengikuti tanggal kalender Hijriah sipil (`islamic-civil`) yang sama antarbrowser, dengan pergantian hari setelah Magrib. Fase ini ilustrasi kalender, bukan pengamatan hilal atau ephemeris Bulan. Masjid menggunakan [aset asli yang dibuat melalui imagegen beserta prompt](public/licenses/generated-assets.md); bukan foto masjid nyata. Langit/awan, warna waktu, animasi, dan informasi dirender terpisah.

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
- Kalender Hijriah memakai `Intl` dengan metode sipil `islamic-civil`, dapat berbeda dari penetapan resmi. Imsak lokal adalah estimasi 10 menit sebelum Subuh. Dhuha hanya ditampilkan bila tersedia dari jadwal wilayah.
- Aset/foto/font dan lisensinya mengikuti referensi pengguna; daftar pada `Sahabat-Quran/SUMBER-VISUAL.txt` dan `public/licenses/`.

## Audit dan pengujian

Fitur bacaan terbaru:

- **Riwayat bacaan & hafalan** tersedia dari daftar surah. Posisi bacaan dan ayat yang dibuka tersimpan per surah; tombol **Tandai hafal** mencatat penilaian hafalan sendiri. Sesi game yang diselesaikan masuk ke riwayat latihan, terpisah dari penanda hafal.
- **Warna tajwid** tersedia di pembaca. Filter hukum pada katalog memilih surah, sedangkan filter di pembaca memilih ayat. Anotasi edisi `quran-tajweed` mengikuti [panduan Al Quran Cloud](https://alquran.cloud/tajweed-guide). Dari 6.236 ayat, 6.235 memiliki anotasi valid; 32:3 memakai teks standar karena anotasi sumber rusak. Sumber dan ketentuan ada di `public/licenses/tajwid-source.txt`.
- Pada **Jadwal salat → ikon durasi → Nada pengingat**, pilih **Azan** dan lama dering, termasuk **Sampai azan selesai**. Tersedia rekaman standar dan Subuh. Aktifkan pengingat pada waktu yang dipilih; jika ada pengingat awal, azan tetap mendapat pemicu tersendiri saat masuk waktu salat. Suara memerlukan aktivasi audio dan aplikasi tetap terbuka. Atribusi rekaman: `public/licenses/azan-audio.txt`.
- Layout desktop memakai kartu dengan lebar terbatas dan jadwal berdampingan dengan pemandangan mulai 1.200 px pada jendela yang cukup tinggi. Pada jendela kecil, tampilan beralih ke panel yang dapat diperluas.

Riwayat mengikuti penyimpanan akun/tamu yang sudah ada dan ikut cadangan/sinkronisasi saat dipilih pengguna. Filter tajwid menggunakan salinan publik lokal; memperbaruinya dapat dilakukan dengan `node scripts/cache-tajwid.mjs`.

Pengaturan pembaca berada dalam satu panel: lompat ayat, filter hafalan/hukum tajwid, dan opsi tampilan. Saat warna tajwid aktif, tujuh kelompok warna tampil dengan nama. Tekan warna untuk melihat nama hukum dan cara membacanya; pilihan panduan tidak mengubah filter ayat. Beberapa hukum berbagi warna, misalnya panjang mad dan jenis idgam. Keterangan mengikuti panduan sumber yang ditautkan di panel.

Bagian **Filter dan tampilan** serta **Panduan warna tajwid** dapat dibuka-tutup secara terpisah dan awalnya diringkas. Menutup bagian ini tidak menghapus pilihan filter, hafalan, atau preferensi tampilan.

Pemutar di pembaca dan halaman audio memakai library 20 foto lokal untuk seluruh 114 surah. Tema khusus mencakup gua (Al-Kahf), lebah (An-Nahl), jaring (Al-‘Ankabut), lentera (An-Nur), bulan (Al-Qamar), besi (Al-Hadid), matahari (Asy-Syams), dan zaitun (At-Tin). Pilihan visual merupakan ilustrasi suasana/tema, bukan penggambaran kisah atau tafsir. Tiga belas foto tambahan berukuran 1200 × 720 WebP, total sekitar 1,93 MB; hanya latar surah yang sedang dibuka yang dimuat. Kredit dan lisensi foto ada di `public/licenses/photo-credits.txt`.

Validasi panel dan library: build, typecheck, format, 30 unit test, serta 9 pengujian terarah pada Edge/WebKit/Firefox lulus. Panel diperiksa pada lebar 320–1.440 px; audit aksesibilitas kondisi ringkas/terbuka pada 320, 430, dan 1.440 px tidak menemukan pelanggaran. Preferensi tajwid dan riwayat hafalan tetap bekerja saat offline. Bukti: `artifacts/reader-ui-audit.json`, `artifacts/pwa-audit.json`, dan pratinjau pada `artifacts/preview/reader-settings-*.png` serta `artifacts/preview/surah-card-gallery.jpg`. Android fisik dan Safari asli di macOS belum diperiksa.

```sh
npx playwright install webkit firefox
npm run test:e2e                  # Edge, WebKit, Firefox
npm run audit:services           # server lokal harus berjalan
npm run format:check
```

Lihat [catatan audit dan batas verifikasi](docs/AUDIT.md). Pengujian mesin WebKit bukan sertifikasi Safari/iPhone fisik. Email konfirmasi, sensor, dan pemasangan perangkat tetap memerlukan pemeriksaan pada lingkungan tujuan.

## Deployment Vercel

Produksi: **[SahabatQuran](https://sahabatquran-phi.vercel.app)**. Proyek `sahabatquran` memakai Next.js, Node.js `24.x`, `npm ci`, dan `npm run build`. Repository GitHub sudah terhubung. Bukti pemeriksaan publik ada pada `artifacts/deployment-audit.json` dan `artifacts/services-audit.json`.

Environment Production dan Preview memuat `NEXT_PUBLIC_SUPABASE_URL` serta `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. `.vercelignore` membatasi unggahan CLI ke `src/`, `public/`, dan konfigurasi build. `.env.local`, password database, sertifikat, dan laporan lokal tidak diunggah.

Untuk tautan email akun, pastikan Supabase Auth mengizinkan Site URL `https://sahabatquran-phi.vercel.app` dan Redirect URL `https://sahabatquran-phi.vercel.app/akun`. Pengiriman email konfirmasi/pemulihan pada domain produksi belum diuji.

Pembaruan melalui CLI:

```sh
vercel link --project sahabatquran
vercel deploy --prod
```

Untuk membuat proyek Vercel lain:

1. Import repository GitHub ini. Pilih preset **Next.js** dan root repository.
2. Set `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` pada Environment Variables Vercel. **Jangan unggah `.env.local` atau password database.**
3. Build command: `npm run build`. Install command: `npm ci`.
4. Deploy, lalu daftarkan domain HTTPS hasilnya pada pengaturan redirect Supabase Auth.
5. Periksa login/konfirmasi/pemulihan, audio, GPS, zona waktu, dan pemasangan PWA pada perangkat sasaran.

Pemeriksaan produksi dapat diulang dengan `APP_BASE_URL` mengarah ke URL tujuan, lalu jalankan `node scripts/audit-deployment.mjs` dan `node scripts/audit-services.mjs`.
