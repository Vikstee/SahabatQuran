# Audit lokal Sahabat Qur’an

Tanggal: 11 November 2026 (Asia/Jakarta).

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
- TypeScript, 30 pengujian logika/validasi backend, dan build produksi telah lulus pada revisi ini.
- Pemeriksaan production service worker lulus: Al-Fatihah, tajwid dan riwayat hafalan yang telah dibuka, serta waktu salat tetap tampil setelah jaringan dimatikan; endpoint akun/Auth tidak masuk cache. Bukti: `artifacts/pwa-audit.json`.

## Cakupan pengujian browser

**78 dari 78 pengujian lulus pada build produksi** (26 Edge, 26 WebKit, 26 Firefox), tanpa pengujian yang dilewati atau retry pada pemeriksaan akhir. Ringkasan dan ID build: `artifacts/browser-audit.json`.

Dua puluh enam skenario dijalankan pada Edge/Chromium, WebKit, dan Firefox:

1. Daftar 114 surah → baca → penanda → catatan ayat → jurnal → reload.
2. Perjalanan → jawaban salah → koreksi → refleksi → selesai → jurnal.
3. Kelompok perangkat → kode → diskusi → reload → anggota → gabung.
4. Kota/zona waktu → jalur izin GPS ditolak → ekspor kalender → jadwal bulanan → Februari kabisat.
5. Satu audio → navigasi → pemutar kecil → pemutaran per ayat.
6. Doa → detail/rujukan, panduan → artikel, game → pemeriksaan jawaban.
7. Lebar 320, 430, 1280 piksel pada 14 halaman; audit otomatis WCAG A/AA pada halaman utama.
8. Latar masjid, tarik/tombol/keyboard panel, gerakan satu arah tanpa loncatan, sudut panel tetap membulat, lokasi tidak terpotong, dan satu kartu/jadwal.
9. Fase bulan dan label/tanggal Hijriah untuk sabit muda serta purnama.
10. Animasi setelah Isya, melewati tengah malam, kembali siang, dan berganti senja.
11. Kiblat 3D/manual, izin sensor absolut, penolakan izin, serta tidak menggunakan kamera.
12. Preferensi pembaca, kartu Arab/foto per surah, serta panel kontrol satu baris.
13. Seek hanya sekali setelah drag dilepas dan satu latar pemutar penuh.
14. Kota/zona, batas waktu salat, tanggal pilihan, dan kesejajaran baris yang disorot.
15. Sumber bulanan dan hari ini sesuai zona provinsi, terpisah dari kota perangkat.
16. Pilihan satu/semua waktu, penyimpanan pengaturan, satu ekspor kalender, izin dan pengiriman notifikasi simulasi, retry serta deduplikasi.
17. Kartu salat beranda membuka modul salat; pergantian tema mempertahankan dimensi, profil/menu menjadi satu avatar, header gelembung semi transparan, serta bingkai kartu dihapus.
18. Tutup pemutar melalui geser kiri/kanan, pembatalan geser pendek, dan keyboard; sumber audio dikosongkan dan navigasi tidak terpicu saat menggeser.
19. Nada/durasi per waktu tersimpan, contoh berhenti otomatis/manual, pilihan tanpa suara, serta suara pengingat aplikasi dan tombol penghentian.
20. Layout 320×640, 360×720, 393×851, 412×915, 430×932, dan lanskap 800×360: posisi header/kartu/judul, kesejajaran jam/tombol, baris terakhir dapat dijangkau di atas navigasi, serta perubahan tinggi viewport.
21. Imsak pada tanggal pilihan tetap disorot sebelum waktunya, berpindah ke Subuh tepat pada batas waktu, dan semua waktu menjadi lewat setelah Isya.
22. Jendela desktop 1024×768, 1280×800, 1440×900, 1536×729, dan 1920×1080: header tidak menimpa kartu/sapaan, kartu maksimal 660 px, area utama memenuhi ruang, jadwal berdampingan dengan pemandangan, dan kembali ke layout ponsel saat dipersempit.
23. Posisi bacaan dan tanda hafalan tersimpan setelah reload, filter hafalan mempertahankan nomor ayat, serta riwayat membuka ayat yang dicatat.
24. Filter tajwid pada katalog/ayat, teks berwarna, hasil kosong, dan ayat 32:3 tetap memakai teks standar tanpa menebak anotasi.
25. Hasil game hafalan masuk ke riwayat latihan setelah sesi selesai; hasil game tidak otomatis menandai ayat sebagai hafal.
26. Rekaman MP3 azan umum/Subuh didekode dan diputar di Edge/Firefox; contoh berhenti sesuai durasi, pengingat awal memakai nada pendek, azan dipicu pada waktu salat, dan pengiriman ulang tidak menggandakan suara. WebKit Windows memeriksa jalur tanpa AudioContext.

Audit otomatis kontras/semantik pada 19 halaman, termasuk riwayat serta legenda/teks tajwid, tersimpan dalam `artifacts/accessibility-audit.json`; panel ringkas dan dialog suara juga diperiksa dalam `artifacts/prayer-raised-accessibility.json` serta `artifacts/prayer-sound-accessibility.json`, semuanya tanpa pelanggaran otomatis. Hasil otomatis tidak menggantikan uji pembaca layar manual. Gestur panel memakai Pointer Events, tombol, dan keyboard; input roda pada WebKit mobile disimulasikan karena driver tidak mendukung roda mouse.

## Batas yang masih perlu diperiksa

- Perangkat fisik Android/iPhone/iPad/macOS, pemasangan layar utama, dan izin GPS nyata belum diuji. WebKit di Windows menguji mesin browser, bukan Safari pada perangkat Apple.
- Audio diuji integrasi/URL dan kelangsungan elemen saat navigasi; tidak ada penilaian kualitas rekaman semua qari atau pengujian seluruh durasi 114 surah.
- Nada dan rekaman azan Web Audio diuji langsung pada Edge/Firefox, termasuk decode MP3 serta pemicu pada batas waktu. WebKit headless Windows yang digunakan tidak menyediakan AudioContext; skenario itu memeriksa pesan kegagalan, penyimpanan pengaturan, dan jalur ketika audio/izin tidak tersedia. Ini tidak membuktikan pemutaran pada Safari/macOS/iPhone fisik, aplikasi yang ditutup, atau alarm OS latar belakang.
- Akun menggunakan API Supabase nyata, tetapi alur pengiriman email konfirmasi/pemulihan dan login oleh pengguna nyata belum diuji. RLS diuji melalui simulasi dua identitas di database.
- Jadwal astronomis diuji urutan, tanggal, zona, pergantian hari, dan tahun hingga 2099. Ini tidak mengesahkan kecocokan menit dengan seluruh masjid atau penetapan Hijriah.
- Sumber jadwal wilayah, tafsir, semantik, dan audio tetap bergantung pada layanan pihak ketiga. Kesalahan ditampilkan dan korpus lokal/perhitungan lokal tersedia sesuai jenis fitur.
- Asisten menyediakan penelusuran semantik dan rujukan kanonis, bukan percakapan generatif atau fatwa.
- Pemeriksaan Graphify membantu menelusuri hubungan kode, tetapi melaporkan dua edge tidak terselesaikan dan penggabungan edge relasi pada proyeksi undirected. Grafik bukan bukti kelulusan; TypeScript, pengujian alur, serta audit database dipakai sebagai pemeriksaan utama.
- Deployment Vercel produksi sudah Ready di `https://sahabatquran-phi.vercel.app`, proyek `sahabatquran`, Node.js 24. Pemeriksaan publik lulus untuk beranda/header, panel salat, batas Imsak, layar 360 px, bacaan, tajwid, riwayat bacaan/hafalan, kedua file MP3 azan, layout desktop, kiblat, formulir akun dan manifest; tanpa galat runtime browser. Bukti terikat deployment/commit: `artifacts/deployment-audit.json`. Pemutaran rekaman dan pemicu waktu diuji di browser produksi lokal; domain publik memeriksa ketersediaan kedua aset audio. API serverless diperiksa dalam `artifacts/services-audit.json`. Pengiriman email, whitelist redirect Supabase Auth, Safari/macOS fisik, serta pemasangan PWA pada perangkat fisik belum diverifikasi.

## Catatan perbaikan selama audit

Label formulir, kontras teks kecil, semantik indikator, dan area klik radio di Firefox diperbaiki. Pemeriksaan loading disesuaikan agar dialog tafsir yang masih tertutup tidak dianggap sebagai halaman yang belum selesai dimuat. Prefetch rute dinonaktifkan untuk menghindari permintaan yang tidak digunakan dan galat pembatalan navigasi WebKit. Cache menyertakan berkas inti dari HTML produksi. Pembaruan tampilan pemutar menggunakan grid eksplisit, panel gelap, dan bayangan yang lebih tipis mengikuti revisi desain pengguna.

## Revisi UI dan perilaku

- Beranda desktop membatasi lebar kartu 660 px dan menata sapaan/kartu dalam dua kolom. Konten utama memenuhi ruang di samping sidebar; menu sidebar tetap dapat digulir di jendela pendek. Pada lebar minimal 1.200 px dan tinggi di atas 600 px, halaman salat menempatkan pemandangan di kiri dan daftar di kanan; mode tersebut tidak menjalankan animasi panel ponsel.
- Riwayat bacaan menyimpan posisi terakhir dan himpunan ayat yang dibuka per surah. Penanda hafalan per ayat bersifat penilaian pengguna; game selesai dicatat dalam riwayat latihan terpisah. Semua field bersifat opsional agar cadangan lama tetap valid; riwayat, waktu, skor, nada dan durasi baru turut divalidasi saat impor/cloud.
- Warna/filter tajwid memakai salinan edisi Al Quran Cloud dengan parser tag bertingkat yang hanya menghasilkan teks/span React. Seluruh teks dari 6.235 anotasi valid diverifikasi tetap sama setelah tag dihapus. Anotasi 32:3 yang rusak tidak ditafsirkan; ayat memakai teks EQuran.id tanpa warna. Bukti: `artifacts/tajwid-audit.json`. Filter katalog memilih surah, filter pembaca memilih ayat tanpa mengubah penomoran. Warna memakai palet tersendiri dengan kontras yang diperiksa.
- Azan memakai dua MP3 lokal berlisensi terbuka (umum dan Subuh), dengan atribusi di dialog serta `public/licenses/azan-audio.txt`. Default salat wajib adalah azan lengkap, Imsak/Syuruq tetap nada pendek. Pilihan nada lama tetap berlaku. Jika ada lead time, nada singkat diputar sebelumnya dan azan memiliki pemicu/deduplikasi sendiri saat masuk waktu. File didekode melalui AudioContext yang diaktifkan pengguna; pembatalan mencegah hasil pemuatan terlambat berbunyi. Bukti: `artifacts/adhan-audit.json`.

- Kontrol pembaca menjadi satu baris dalam panel; overflow dibatasi pada panel di layar sempit. Checkbox benar-benar mengubah terjemahan, latin, dan ukuran ayat, lalu bertahan setelah reload.
- Pemutar memakai satu foto latar gelap dari enam tema lokal. Nama Arab kanonis menggantikan visual gelombang dan sampul kedua; ukuran menyesuaikan ruang serta font yang sudah dimuat. Keterangan panjang pada pemutar lengkap dihapus.
- Seek menampilkan posisi sementara saat drag dan mengubah waktu audio sekali saat dilepas. Perubahan posisi hanya memperbarui timeline, sehingga daftar 114 surah tidak dirender ulang setiap tick. Keadaan buffering dan batas antrean mengikuti elemen audio.
- Kartu katalog perjalanan memiliki grid/foto tersendiri. Sorotan tetap pada langkah kedua dari referensi CSS diganti dengan status baca, latihan, dan sesi tersimpan; langkah terkunci tidak menjadi tautan aktif.
- Penanda daftar membandingkan timestamp lengkap dan memilih waktu terdekat yang belum lewat, termasuk Imsak/Syuruq. Daftar hari ini tidak menyorot Subuh besok. Hitung mundur kartu tetap menuju salat wajib berikutnya. Label waktu, countdown, dan kurva mengikuti zona wilayah. Tanggal yang dipilih tetap menjadi tanggal tersebut saat melewati tengah malam.
- Jadwal wilayah memvalidasi provinsi, kabupaten, bulan, tahun, tanggal, dan format waktu. Sorotan hari ini memakai zona provinsi sumber, termasuk saat tanggal di WIB dan WITA berbeda. Perhitungan bulanan menggunakan tanggal kalender secara langsung.
- Ikon suara tiap waktu mengubah pilihan yang tersimpan. Daftar berisi Imsak, Subuh, Syuruq, Zuhur, Asar, Magrib, dan Isya; Imsak/Syuruq opsional dan tidak menjadi salat wajib berikutnya. Pengingat mendukung pilihan semua dan jeda 0/5/10/15 menit. Pemicu memakai jadwal wilayah/koordinat lokal, jendela satu menit, serta deduplikasi.
- Notifikasi diuji dengan API izin/pengiriman yang disimulasikan; bukan bukti pemberitahuan OS pada perangkat fisik. Penjadwal browser memerlukan aplikasi aktif. Kalender 30 hari memberi alarm untuk salat terpilih melalui aplikasi kalender; server push/cron belum dibuat.
- Permintaan bacaan hanya dibuat pada langkah yang memerlukannya; halaman detail perjalanan tidak memuat korpus ayat. Cache sesi digunakan kembali. Pembatalan saat unmount tidak memulai fallback baru dan fallback yang berlangsung juga dibatalkan. Perbaikan ini menangani galat navigasi pada audit WebKit.
- Statistik sesi jurnal menghitung sesi selesai, tidak menghitung penanda baca atau latihan sebagai penyelesaian sesi.
- Navbar memakai latar hampir solid agar label/ikon tetap jelas di atas kartu foto.
- Fase widget berubah menurut Subuh/terbit/Zuhur/Asar/Magrib/Isya wilayah. Animasi bulan meneruskan interval malam melewati Isya dan tengah malam. Ilustrasi sabit/perbani/purnama dan label bulan mengikuti tanggal Hijriah sipil (`islamic-civil`), berganti setelah Magrib. Metode sipil dipilih agar Edge/WebKit/Firefox konsisten; bukan pengamatan hilal atau posisi astronomis Bulan.
- Informasi kartu dan masjid berada pada satu foto/gradasi latar. Panel mendukung tarik, tombol, dan keyboard. Satu nilai progres requestAnimationFrame menggerakkan transform panel, masjid, awan dan pemudaran kartu; tinggi adegan tetap. Panel memiliki sudut membulat dan daftar menggulir di dalamnya, sehingga judul, jam, masjid dan pegangan tetap terlihat. Header berupa gelembung semi transparan di atas latar. Layar pendek otomatis memakai mode ringkas; lanskap ponsel mempertahankan navigasi bawah. Ukuran kartu lengkap tidak diubah, bingkai dan bayangannya dihapus.
- Pilihan per waktu hanya pada ikon suara daftar; ikon pagi/siang keemasan, Asar jingga, dan Imsak/Magrib/Isya ungu. Ikon durasi membuka pilihan azan/nada lembut/lonceng/dentang/tanpa suara serta dering 5/10/15/20/30/60 detik; azan juga dapat diputar sampai selesai. Web Audio dibuka lewat gestur pengguna, contoh berhenti otomatis atau manual, dan pengingat menjeda murottal. Suara OS/kalender tetap mengikuti perangkat. Pengaturan lama tetap valid; peta suara pada cadangan divalidasi ketat. Ekspor satu hari/30 hari memakai satu pemilih periode dan satu tombol di panel pengingat. Satu pemilih lokasi disimpan dalam panel yang dapat dibuka.
- Pemutar kecil dapat digeser kiri/kanan untuk menghentikan audio, mengosongkan sumber/antrean, dan menyembunyikan popup. Geser pendek mengembalikan posisi; klik kontrol tetap bekerja. Tombol tutup mendukung keyboard.
- Beranda menggunakan komponen kartu salat yang sama dan seluruh kartu menaut ke modul salat. Latar sapaan/header mengikuti enam fase waktu tanpa perubahan dimensi/lengkungan. Avatar tunggal di kanan header menggabungkan profil dan menu fitur; garis pemisah header dihapus.
- Shell navigasi mempertahankan fokus pada tautan, tombol, summary, formulir, dan konten editable, sehingga efek perpindahan halaman tidak mengambil fokus saat pengguna membuka menu atau mengisi catatan.
- Aset masjid transparan dibuat melalui built-in imagegen dan dioptimasi Next/Image. Prompt dan asal tercatat pada `public/licenses/generated-assets.md`. Aset optimasi yang di-cache dibatasi ke path masjid publik yang diizinkan; pengujian offline memeriksa gambar benar-benar dapat dimuat ulang.
- Pelataran kiblat memakai marmer, kolom, lengkung dua tingkat, kubah dan menara dari geometri lokal; bentuk arsitektur merupakan interpretasi ilustratif. Material/geometry berulang menggunakan instancing dan bayangan dibatasi resolusinya. Ruang melebar ke tepi konten, tanpa bingkai/shadow kartu, dan melebur lewat gradasi atas/bawah.
- Ruang kiblat Three.js dimuat khusus pada halaman kiblat. Model Ka’bah dibuat dari geometri lokal, dengan kontrol geser, tombol dan keyboard, serta kompas absolut setelah izin. Arah relatif tanpa acuan utara ditolak; sensor yang tidak memberi data kembali ke manual. Tampilan sejajar manual dibedakan dari perkiraan sensor. WebGL tidak tersedia memakai peta.
- Uji sensor memakai event sintetis/izin simulasi; belum menjadi validasi magnetometer ponsel fisik atau kompensasi deklinasi magnetik. Kamera tidak diminta dan diblokir oleh Permissions-Policy.

Referensi notifikasi: [Notifications API](https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API/Using_the_Notifications_API) dan [WebKit: Web Push pada iOS/iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/). Sumber setiap foto tersedia di `public/licenses/photo-credits.txt`.

Referensi suara aplikasi: [Web Audio best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices) dan [autoplay untuk media/Web Audio](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay). Nada khusus memerlukan aktivasi audio oleh pengguna pada sesi browser tersebut; tidak menjadi alarm latar belakang setelah aplikasi ditutup.

Referensi kiblat 3D: [Three.js](https://threejs.org/docs/) dan [W3C Device Orientation, termasuk proyeksi kompas A.1](https://www.w3.org/TR/orientation-event/). Renderer dibatasi resolusinya, menghormati preferensi gerakan berkurang, berhenti menggambar saat dokumen tersembunyi, dan membuang resource GPU saat modul ditutup.

Referensi suasana pelataran: [arsitektur Masjidil Haram](https://alharamain.gov.sa/public/?page=haram-architecture-en&site=tr) dan [SPA: arsitektur masjid](https://spa.gov.sa/en/N2531355). Referensi dipakai untuk ciri marmer, lengkung dan kolom; tidak ada foto sumber yang disalin ke model.
