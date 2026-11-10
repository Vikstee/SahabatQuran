# Audit lokal Sahabat Qur’an

Tanggal: 10 November 2026 (Asia/Jakarta).

## Data dan layanan

- Korpus sumber: 114 surah, 6.236 ayat. Urutan surah/ayat, jumlah per surah, teks Arab/terjemahan, dan URL audio diperiksa sebelum impor.
- Supabase: transaksi impor telah committed; pemeriksaan ulang menemukan 114 surah, 6.236 ayat, dan 0 surah tidak lengkap. Bukti: `supabase/quran-import-report.json` dan `supabase/database-audit.json`.
- Hak baca publik hanya untuk korpus. Anonim tidak memiliki hak INSERT. Klien terautentikasi juga tidak dapat menulis tabel Al-Qur’an.
- Endpoint pribadi dan kelompok menolak akses anonim. Uji SQL memakai dua identitas sintetis memeriksa isolasi data, penolakan perubahan data pengguna lain, undangan, pembacaan anggota, dan pengiriman pesan. Seluruh data uji dibatalkan dalam transaksi; tidak ada email dikirim.
- Layanan langsung telah diperiksa: bacaan An-Nas dari Supabase, 30 hari jadwal November 2026 melalui EQuran.id, pencarian semantik dengan lima rujukan yang diverifikasi, dan URL murottal dengan respons HTTP 206 / audio MPEG.
- Bukti tersimpan pada `artifacts/services-audit.json` dan `artifacts/cloud-isolation-audit.json`.

## Pemeriksaan implementasi

- Next.js App Router, TypeScript strict, pemisahan modul dengan `next/dynamic`.
- Satu provider/elemen audio untuk pembaca dan pemutar lengkap. Navigasi tidak membuat pemutar kedua.
- Simpan catatan, koreksi latihan, hasil progres, penanda, draf, kode kelompok, dan pesan menggunakan state yang sama.
- Data akun dan tamu menggunakan kunci penyimpanan terpisah. Tidak ada unggahan catatan otomatis pada saat daftar/masuk.
- Muat cloud meminta konfirmasi, memvalidasi data, dan menyimpan salinan pemulihan terlebih dahulu. JSON yang rusak juga dicadangkan sebelum penggantian.
- Input pengguna dirender melalui React; tidak ada HTML pengguna yang dieksekusi. API memvalidasi parameter dan hanya menghubungi endpoint penyedia yang ditetapkan.
- Password database tidak dipakai pada runtime web. Sertifikat TLS dan hostname database tetap diverifikasi pada skrip lokal.
- TypeScript, delapan pengujian logika, dan build produksi telah lulus.
- Pemeriksaan production service worker lulus: Al-Fatihah dan waktu salat tetap tampil setelah jaringan dimatikan; endpoint akun/Auth tidak masuk cache. Bukti: `artifacts/pwa-audit.json`.

## Cakupan pengujian browser

**Hasil akhir: 21 dari 21 pengujian lulus pada build produksi** (7 Edge, 7 WebKit, 7 Firefox), tanpa pengujian yang dilewati. Ringkasan: `artifacts/browser-audit.json`.

Tujuh skenario dijalankan pada Edge/Chromium, WebKit, dan Firefox:

1. Daftar 114 surah → baca → penanda → catatan ayat → jurnal → reload.
2. Perjalanan → jawaban salah → koreksi → refleksi → selesai → jurnal.
3. Kelompok perangkat → kode → diskusi → reload → anggota → gabung.
4. Kota/zona waktu → jalur izin GPS ditolak → ekspor kalender → jadwal bulanan → Februari kabisat.
5. Satu audio → navigasi → pemutar kecil → pemutaran per ayat.
6. Doa → detail/rujukan, panduan → artikel, game → pemeriksaan jawaban.
7. Lebar 320, 430, 1280 piksel pada 12 halaman; audit otomatis WCAG A/AA pada halaman utama.

Audit otomatis kontras/semantik pada delapan halaman juga tersimpan dalam `artifacts/accessibility-audit.json`. Hasil otomatis tidak menggantikan uji pembaca layar manual.

## Batas yang masih perlu diperiksa

- Perangkat fisik Android/iPhone/iPad/macOS, pemasangan layar utama, dan izin GPS nyata belum diuji. WebKit di Windows menguji mesin browser, bukan Safari pada perangkat Apple.
- Audio diuji integrasi/URL dan kelangsungan elemen saat navigasi; tidak ada penilaian kualitas rekaman semua qari atau pengujian seluruh durasi 114 surah.
- Akun menggunakan API Supabase nyata, tetapi alur pengiriman email konfirmasi/pemulihan dan login oleh pengguna nyata belum diuji. RLS diuji melalui simulasi dua identitas di database.
- Jadwal astronomis diuji urutan, tanggal, zona, pergantian hari, dan tahun hingga 2099. Ini tidak mengesahkan kecocokan menit dengan seluruh masjid atau penetapan Hijriah.
- Sumber jadwal wilayah, tafsir, semantik, dan audio tetap bergantung pada layanan pihak ketiga. Kesalahan ditampilkan dan korpus lokal/perhitungan lokal tersedia sesuai jenis fitur.
- Asisten menyediakan penelusuran semantik dan rujukan kanonis, bukan percakapan generatif atau fatwa.
- Pemeriksaan Graphify membantu menelusuri hubungan kode, tetapi melaporkan dua edge tidak terselesaikan dan penggabungan edge relasi pada proyeksi undirected. Grafik bukan bukti kelulusan; TypeScript, pengujian alur, serta audit database dipakai sebagai pemeriksaan utama.
- Vercel belum dideploy. URL redirect Auth, domain HTTPS, serta pemasangan PWA perlu dicek setelah pengguna melakukan deployment.

## Catatan perbaikan selama audit

Label formulir, kontras teks kecil, semantik indikator, dan area klik radio di Firefox diperbaiki. Pemeriksaan loading disesuaikan agar dialog tafsir yang masih tertutup tidak dianggap sebagai halaman yang belum selesai dimuat. Prefetch rute dinonaktifkan untuk menghindari permintaan yang tidak digunakan dan galat pembatalan navigasi WebKit. Cache menyertakan berkas inti dari HTML produksi. Pembaruan tampilan pemutar menggunakan grid eksplisit, panel gelap, dan bayangan yang lebih tipis mengikuti revisi desain pengguna.
