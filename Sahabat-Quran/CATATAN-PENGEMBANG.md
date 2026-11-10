# Sahabat Qur’an — catatan pengembang

Revisi ini memperbarui tampilan dan bahasa dari proyek HTML yang diberikan. Seluruh 25 layar utama dan cabang navigasinya dipertahankan. Aset dan lisensi bawaan tetap disertakan.

## Arah kiblat

Arah awal dihitung dari koordinat Jakarta Pusat (-6.1754, 106.8272) menuju Ka’bah (21.422487, 39.826206), dengan rumus bearing lingkaran besar. Jarak dihitung menggunakan haversine. Nilai awal sekitar 295,1° dan 7.917 km.

Tombol “Gunakan lokasi saya” meminta izin Geolocation API. Jalankan pada HTTPS atau localhost agar izin lokasi didukung dengan baik. Orientasi peta tetap utara di atas; tampilan tidak membaca sensor putaran perangkat. Kegagalan izin lokasi menampilkan pesan, tanpa mengubah koordinat sebelumnya.

## Status integrasi

Akun, sinkronisasi antarperangkat, pesan kelompok daring, waktu salat berdasarkan lokasi, pengingat otomatis, kamera AR, serta rekaman murottal belum terintegrasi. Perubahan bahasa dan tampilan tidak membuat integrasi tersebut aktif. Opsi berbagi refleksi dinonaktifkan dan diberi status “Segera tersedia”.

Jadwal salat serta sebagian profil, progres, dan isi kelompok masih merupakan isi awal proyek. Jangan memperlakukan jadwal statis sebagai jadwal salat aktual. Bacaan tersedia tetap mengikuti paket awal: Al-Fatihah, Al-Kahf 1–10, Al-Baqarah 153, dan kutipan Az-Zumar 10.

## Pemeriksaan

- 25 layar utama diperiksa pada lebar 320, 430, dan 1280 piksel.
- 196 rute/status diperiksa; tidak ditemukan galat JavaScript, teks yang diminta untuk dihapus, atau luapan horizontal.
- Tombol Tadabbur tetap pada posisinya ketika bacaan digulir; buka/tutup dan Escape berfungsi.
- Penanda ayat bertahan setelah muat ulang; refleksi tersimpan dan muncul di jurnal.
- Jalur keberhasilan GPS diperiksa dengan koordinat yang diinjeksi dalam pengujian, bukan sensor perangkat fisik.
- Gambar empat bagian revisi diperiksa secara visual.
