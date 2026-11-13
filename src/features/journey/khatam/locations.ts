export type Landscape = 'garden' | 'town' | 'mountain' | 'water' | 'night';
export const sceneIds = [
  'adam',
  'qibla',
  'maryam',
  'uhud',
  'justice',
  'gates',
  'table',
  'market',
  'palace',
  'hijrah',
  'harbor',
  'ark',
  'granary',
  'bees',
  'cave',
  'tuwa',
  'forge',
  'niche',
  'ants',
  'well',
  'advice',
  'saba',
  'whale',
  'rain',
  'sea',
  'pledge',
  'pearls',
  'ansar',
  'stars',
  'ababil',
] as const;
export type SceneId = (typeof sceneIds)[number];
type Location = {
  name: string;
  theme: Landscape;
  surah: number;
  ayah: number;
  through: number;
  scene: SceneId;
  story: string;
  elements: string[];
};
// Each scene accompanies a passage INSIDE its juz. It is an educational illustration,
// not a historical reconstruction or a summary of the entire juz. No prophets are modeled.
export const locations: Location[] = [
  {
    name: 'Taman Kisah Nabi Adam',
    theme: 'garden',
    surah: 2,
    ayah: 35,
    through: 37,
    scene: 'adam',
    story:
      'Al-Baqarah mengisahkan Nabi Adam dan pasangannya di taman, larangan mendekati sebuah pohon, lalu penerimaan tobat. Jelajahi taman rindang dengan aliran air dan gerbang keluar. Jenis pohon serta bentuk taman merupakan pilihan ilustrator; sosok Nabi Adam dan pasangannya tidak ditampilkan.',
    elements: [
      'Taman bertingkat dan aliran air',
      'Pepohonan berbuah',
      'Jalan menuju gerbang keluar',
    ],
  },
  {
    name: 'Peralihan Kiblat',
    theme: 'town',
    surah: 2,
    ayah: 144,
    through: 145,
    scene: 'qibla',
    story:
      'Al-Baqarah menyebut perintah menghadap Masjidilharam. Ilustrasi Ka’bah dengan kain penutup, pintu, dan halaman mengajak mengenali arah kiblat. Bentuk bangunan mengambil ciri yang mudah dikenali masa kini, bukan rekonstruksi keadaan saat turunnya ayat.',
    elements: [
      'Ka’bah dengan kain dan sabuk keemasan',
      'Pintu serta dasar batu',
      'Pelataran dan penunjuk arah kiblat',
    ],
  },
  {
    name: 'Ruang Ibadah Maryam',
    theme: 'town',
    surah: 3,
    ayah: 37,
    through: 38,
    scene: 'maryam',
    story:
      'Ali Imran menceritakan pemeliharaan Maryam dan rezeki yang didapati Nabi Zakariya di ruang ibadahnya. Bangunan berundak, ceruk terbuka, dan wadah buah menjadi pengantar kisah. Bentuk ruang serta jenis buah merupakan ilustrasi; tokoh tidak ditampilkan.',
    elements: [
      'Ruang berundak dengan ceruk terbuka',
      'Keranjang buah dan wadah rezeki',
      'Halaman dengan pilar batu',
    ],
  },
  {
    name: 'Lereng Uhud',
    theme: 'mountain',
    surah: 3,
    ayah: 121,
    through: 122,
    scene: 'uhud',
    story:
      'Ali Imran mengingatkan persiapan Rasulullah menempatkan kaum beriman dalam pertempuran, yang dijelaskan dalam tafsir sebagai konteks Uhud. Rangkaian batu kemerahan, bukit pemanah, busur, dan tenda menjadi penanda cerita. Posisi dan jumlah perlengkapan bersifat ilustratif, bukan peta taktis pertempuran.',
    elements: [
      'Rangkaian pegunungan merah',
      'Bukit pemanah dengan busur dan anak panah',
      'Tenda dan jalan lembah',
    ],
  },
  {
    name: 'Pelataran Amanah',
    theme: 'town',
    surah: 4,
    ayah: 58,
    through: 58,
    scene: 'justice',
    story:
      'An-Nisa mengajarkan penyampaian amanah dan keputusan yang adil. Pelataran dengan timbangan, peti titipan, dan tempat duduk menjadi ilustrasi nilai tersebut. Wilayah ini bertema ajaran ayat, bukan peristiwa sejarah tertentu.',
    elements: ['Timbangan dua sisi', 'Peti titipan dan balai terbuka', 'Pelataran batu melingkar'],
  },
  {
    name: 'Gerbang Bani Israil',
    theme: 'mountain',
    surah: 5,
    ayah: 20,
    through: 26,
    scene: 'gates',
    story:
      'Al-Maidah menceritakan Nabi Musa mengingatkan Bani Israil tentang nikmat Allah dan menyeru mereka memasuki tanah suci. Jalan lembah menuju gerbang kota menjadi pengantar kisah. Gerbang dan kota tidak diklaim mewakili lokasi atau arsitektur yang sebenarnya.',
    elements: [
      'Gerbang batu dengan dua menara',
      'Jalan lembah berliku',
      'Dinding kota dan perbekalan',
    ],
  },
  {
    name: 'Hidangan Nabi Isa',
    theme: 'garden',
    surah: 5,
    ayah: 112,
    through: 115,
    scene: 'table',
    story:
      'Para pengikut Nabi Isa memohon hidangan dari langit. Nabi Isa berdoa agar hidangan itu menjadi hari raya dan tanda kekuasaan Allah. Meja perjamuan, wadah makanan, dan tempat berteduh menjadi ilustrasi pendamping; rupa serta jenis hidangan tidak ditetapkan oleh ilustrasi ini.',
    elements: [
      'Meja perjamuan panjang',
      'Roti, buah, dan wadah hidangan',
      'Pergola dan kebun zaitun ilustratif',
    ],
  },
  {
    name: 'Pasar Madyan',
    theme: 'town',
    surah: 7,
    ayah: 85,
    through: 87,
    scene: 'market',
    story:
      'Nabi Syuaib menyeru penduduk Madyan agar menyembah Allah serta menyempurnakan takaran dan timbangan. Jelajahi pasar dengan kios, karung dagangan, dan timbangan. Susunan pasar merupakan ilustrasi untuk memahami kejujuran dalam bermuamalah.',
    elements: [
      'Kios dengan kanopi kain',
      'Timbangan dan bejana takaran',
      'Karung gandum dan keranjang buah',
    ],
  },
  {
    name: 'Gerbang Negeri Firaun',
    theme: 'town',
    surah: 7,
    ayah: 103,
    through: 108,
    scene: 'palace',
    story:
      'Al-Araf mengisahkan Nabi Musa datang membawa tanda-tanda kepada Firaun dan para pembesarnya. Pelataran bertiang, gerbang besar, dan tepian sungai membantu mengenali suasana cerita. Gaya bangunan bersifat ilustratif dan tidak menentukan istana Firaun tertentu.',
    elements: [
      'Gerbang monumental dan pilar batu',
      'Halaman dengan kolam memanjang',
      'Pohon kurma dan bejana tanah liat',
    ],
  },
  {
    name: 'Jejak Hijrah',
    theme: 'mountain',
    surah: 9,
    ayah: 40,
    through: 40,
    scene: 'hijrah',
    story:
      'At-Taubah menyebut dua orang di dalam gua dan penghiburan bahwa Allah bersama mereka. Gua berbatu dan jalan pendakian mengantar kisah Hijrah Rasulullah dan Abu Bakar. Keduanya tidak divisualisasikan; ilustrasi juga tidak menambahkan sarang laba-laba atau burung sebagai fakta ayat.',
    elements: [
      'Gua batu dengan ruang masuk',
      'Jalur pendakian berundak',
      'Perbekalan di kaki lereng',
    ],
  },
  {
    name: 'Kota Kaum Nabi Yunus',
    theme: 'water',
    surah: 10,
    ayah: 98,
    through: 98,
    scene: 'harbor',
    story:
      'Yunus menyebut kaum Nabi Yunus yang beriman sehingga memperoleh manfaat dari keimanannya. Kawasan permukiman dan tepian air menjadi latar ilustratif untuk merenungkan kisah itu. Ayat ini tidak menetapkan bentuk kota atau dermaga; kisah ikan muncul pada wilayah Juz 23.',
    elements: [
      'Kota pesisir dan gerbang kecil',
      'Dermaga dengan perahu tambat',
      'Jalan rumah dan keranjang dagangan',
    ],
  },
  {
    name: 'Bahtera Nabi Nuh',
    theme: 'water',
    surah: 11,
    ayah: 40,
    through: 44,
    scene: 'ark',
    story:
      'Hud menceritakan bahtera Nabi Nuh, banjir, dan surutnya air. Amati lambung berlapis papan, geladak berpagar, rumah geladak, dan jembatan naik di tepi air. Bentuk, ukuran, dan rincian kapal adalah ilustrasi; tidak diklaim sebagai bentuk bahtera yang sebenarnya.',
    elements: [
      'Lambung kapal melengkung dan papan kayu',
      'Geladak, pagar, jendela, dan tangga naik',
      'Air, perbukitan, dan peti perbekalan',
    ],
  },
  {
    name: 'Lumbung Nabi Yusuf',
    theme: 'town',
    surah: 12,
    ayah: 55,
    through: 57,
    scene: 'granary',
    story:
      'Nabi Yusuf meminta amanah menjaga perbendaharaan negeri dan diberi kedudukan oleh Allah. Lumbung, karung biji-bijian, dan tempat pencatatan menjadi pengantar kisah tentang kecakapan serta tanggung jawab. Wujud bangunannya merupakan ilustrasi.',
    elements: [
      'Lumbung bundar berjajar',
      'Karung biji-bijian dan gerobak',
      'Meja pencatatan perbekalan',
    ],
  },
  {
    name: 'Kebun Lebah',
    theme: 'garden',
    surah: 16,
    ayah: 68,
    through: 69,
    scene: 'bees',
    story:
      'An-Nahl menyebut lebah, tempat tinggalnya, dan madu yang beragam warnanya. Dekati kebun bunga, sarang, dan lebah yang bergerak di sekitar tanaman. Ini ilustrasi tanda alam yang disebut dalam ayat, bukan peristiwa sejarah tertentu.',
    elements: [
      'Sarang lebah dengan pintu masuk',
      'Petak bunga berwarna lembut',
      'Lebah bersayap di sekitar kebun',
    ],
  },
  {
    name: 'Gua Ashabul Kahfi',
    theme: 'mountain',
    surah: 18,
    ayah: 9,
    through: 16,
    scene: 'cave',
    story:
      'Para pemuda Ashabul Kahfi berlindung di gua serta memohon rahmat dan petunjuk Allah. Telusuri jalur berbatu menuju mulut gua dan ruang teduh di dalamnya. Lokasi, bentuk gua, dan perbekalan adalah ilustrasi; jumlah atau rupa para pemuda tidak divisualisasikan.',
    elements: [
      'Mulut gua lebar dengan rongga gelap',
      'Dinding batu berlapis',
      'Jalan masuk dan perbekalan sederhana',
    ],
  },
  {
    name: 'Lembah Tuwa',
    theme: 'mountain',
    surah: 20,
    ayah: 9,
    through: 14,
    scene: 'tuwa',
    story:
      'Taha menceritakan Nabi Musa melihat api lalu dipanggil di lembah suci Tuwa. Lembah berliku dan jalan pendakian menjadi pengantar membaca ayat. Tidak ada penggambaran Allah, sosok nabi, atau bentuk wahyu.',
    elements: [
      'Lembah di antara tebing tinggi',
      'Jalan batu dan tangga lereng',
      'Tempat singgah di kaki bukit',
    ],
  },
  {
    name: 'Bengkel Zirah Nabi Dawud',
    theme: 'town',
    surah: 21,
    ayah: 80,
    through: 80,
    scene: 'forge',
    story:
      'Al-Anbiya menyebut pengajaran pembuatan baju besi kepada Nabi Dawud untuk melindungi manusia. Bengkel dengan landasan tempa, perkakas, dan zirah pada penyangga membantu mengenali konteksnya. Tidak menampilkan Nabi Dawud atau adegan pertempuran.',
    elements: [
      'Zirah pada penyangga kayu',
      'Landasan tempa dan palu',
      'Tungku batu dan meja perkakas',
    ],
  },
  {
    name: 'Pelataran Lentera',
    theme: 'night',
    surah: 24,
    ayah: 35,
    through: 35,
    scene: 'niche',
    story:
      'An-Nur memuat perumpamaan cahaya. Pelataran dengan ceruk, lampu, dan jalan lentera menemani pembacaan ayat. Lampu hanya unsur suasana belajar, bukan penggambaran Allah atau penetapan bentuk perumpamaan tersebut.',
    elements: [
      'Ceruk batu dan lentera kaca',
      'Jalan dengan lampu gantung',
      'Halaman teduh berpilar',
    ],
  },
  {
    name: 'Lembah Semut Nabi Sulaiman',
    theme: 'garden',
    surah: 27,
    ayah: 18,
    through: 19,
    scene: 'ants',
    story:
      'An-Naml mengisahkan seekor semut memperingatkan kelompoknya dalam perjalanan Nabi Sulaiman. Perhatikan koloni, jalan kecil, dan semut yang bergerak menuju sarang. Ukuran semut diperbesar agar mudah dipelajari dan bukan skala sebenarnya.',
    elements: [
      'Sarang semut dengan beberapa lubang',
      'Semut berkaki enam',
      'Jalur koloni di antara tanaman',
    ],
  },
  {
    name: 'Sumur Madyan',
    theme: 'water',
    surah: 28,
    ayah: 22,
    through: 28,
    scene: 'well',
    story:
      'Al-Qasas mengisahkan Nabi Musa tiba di sumber air Madyan, menolong dua perempuan memberi minum ternak, lalu menerima undangan. Sumur, timba, palung air, dan domba menjadi penanda lingkungan cerita. Tokoh kisah tidak ditampilkan.',
    elements: [
      'Sumur batu dengan kerekan dan timba',
      'Palung air dan domba',
      'Tempat berteduh di tepi padang',
    ],
  },
  {
    name: 'Taman Nasihat Luqman',
    theme: 'garden',
    surah: 31,
    ayah: 12,
    through: 19,
    scene: 'advice',
    story:
      'Luqman memuat nasihat tentang syukur, tauhid, orang tua, salat, dan kerendahan hati. Taman dengan pohon teduh serta tempat duduk berhadapan menjadi ruang untuk membaca nasihat itu. Susunannya merupakan ilustrasi nilai ayat, bukan tempat historis tertentu.',
    elements: [
      'Pohon teduh besar dan bangku melingkar',
      'Jalan taman dengan batu pijakan',
      'Rak gulungan dan tempat belajar',
    ],
  },
  {
    name: 'Dua Kebun Negeri Saba',
    theme: 'garden',
    surah: 34,
    ayah: 15,
    through: 17,
    scene: 'saba',
    story:
      'Saba menyebut dua kebun di kanan dan kiri, serta perubahan yang terjadi setelah penduduk berpaling. Dua sisi kebun dan bendungan ilustratif mengantar pembacaan kisah tentang syukur. Bentuk bangunan tidak diklaim sebagai rekonstruksi bendungan Maarib.',
    elements: [
      'Dua kebun dengan saluran irigasi',
      'Bendungan batu dan pintu air',
      'Teras pohon berbuah',
    ],
  },
  {
    name: 'Pesisir Nabi Yunus',
    theme: 'water',
    surah: 37,
    ayah: 139,
    through: 146,
    scene: 'whale',
    story:
      'As-Saffat mengisahkan Nabi Yunus, kapal yang penuh muatan, ikan besar, dan tumbuhan di daratan. Ikan besar di dekat perahu serta tumbuhan berdaun lebar menjadi pengantar kisah. Jenis ikan dan bentuk tumbuhan merupakan ilustrasi, bukan identifikasi ilmiah dari ayat.',
    elements: [
      'Ikan besar dengan sirip dan ekor',
      'Perahu di pesisir',
      'Tumbuhan berdaun lebar dan pantai',
    ],
  },
  {
    name: 'Tanah yang Kembali Hidup',
    theme: 'garden',
    surah: 41,
    ayah: 39,
    through: 39,
    scene: 'rain',
    story:
      'Fussilat mengajak memperhatikan bumi yang kering lalu bergerak dan subur setelah diturunkan air. Kebun yang beralih dari tanah kering menuju tanaman hijau menjadi ilustrasi tanda kekuasaan Allah. Wilayah ini mengikuti tema ayat, bukan peristiwa sejarah tertentu.',
    elements: [
      'Tanah kering dan kebun hijau berdampingan',
      'Aliran air menuju ladang',
      'Awan dan tanaman bertunas',
    ],
  },
  {
    name: 'Kapal di Lautan',
    theme: 'water',
    surah: 42,
    ayah: 32,
    through: 35,
    scene: 'sea',
    story:
      'Asy-Syura menyebut kapal-kapal di laut dan angin sebagai tanda kekuasaan Allah. Kapal layar, dermaga, dan ombak mengantar renungan tentang ketergantungan manusia kepada-Nya. Kapal merupakan ilustrasi umum, bukan kapal nabi tertentu.',
    elements: [
      'Kapal layar dengan tali dan tiang',
      'Dermaga serta tambatan',
      'Ombak dan teluk berbatu',
    ],
  },
  {
    name: 'Naungan Hudaibiyah',
    theme: 'garden',
    surah: 48,
    ayah: 18,
    through: 19,
    scene: 'pledge',
    story:
      'Al-Fath menyebut orang-orang beriman yang berbaiat di bawah pohon. Pohon rindang, perkemahan, serta jalur kafilah menjadi pengantar konteks Baiat Ridwan di Hudaibiyah. Pohon, tata letak, dan perlengkapan di sini bukan klaim bentuk atau lokasi aslinya.',
    elements: [
      'Pohon besar di tengah tempat berkumpul',
      'Tenda dan perbekalan kafilah',
      'Jalur gurun dengan batu penanda',
    ],
  },
  {
    name: 'Pertemuan Dua Laut',
    theme: 'water',
    surah: 55,
    ayah: 19,
    through: 22,
    scene: 'pearls',
    story:
      'Ar-Rahman menyebut dua laut, batas di antara keduanya, mutiara, dan marjan. Dua warna air serta cangkang terbuka menjadi alat bantu ilustrasi saat membaca ayat. Warna dan batas air tidak dimaksudkan sebagai penjelasan ilmiah proses laut.',
    elements: [
      'Dua teluk dengan warna air berbeda',
      'Cangkang dan mutiara di pesisir',
      'Batuan karang dan jembatan pandang',
    ],
  },
  {
    name: 'Rumah Kaum Ansar',
    theme: 'town',
    surah: 59,
    ayah: 9,
    through: 9,
    scene: 'ansar',
    story:
      'Al-Hasyr memuji orang-orang yang menerima kaum berhijrah dan mengutamakan mereka meskipun memiliki kebutuhan sendiri. Rumah dengan pintu terbuka, hidangan, dan perbekalan bersama menjadi ilustrasi keramahan kaum Ansar. Bukan rekonstruksi rumah sahabat tertentu.',
    elements: [
      'Rumah dengan pintu dan halaman terbuka',
      'Hidangan serta keranjang perbekalan',
      'Kebun kurma di antara rumah',
    ],
  },
  {
    name: 'Langit Tanda Kebesaran',
    theme: 'night',
    surah: 67,
    ayah: 3,
    through: 5,
    scene: 'stars',
    story:
      'Al-Mulk mengajak berulang kali memperhatikan langit dan keteraturan ciptaan Allah. Teras pandang, lanskap pegunungan, dan bintang menjadi tempat merenung. Bangunan pengamatan hanyalah fasilitas ilustratif, bukan objek atau teknologi yang disebut dalam ayat.',
    elements: [
      'Teras pandang bertingkat',
      'Alat pengamatan ilustratif',
      'Langit bintang dan siluet pegunungan',
    ],
  },
  {
    name: 'Burung Ababil dan Pasukan Gajah',
    theme: 'mountain',
    surah: 105,
    ayah: 1,
    through: 5,
    scene: 'ababil',
    story:
      'Al-Fil menceritakan digagalkannya rencana pasukan bergajah dan dikirimkannya burung berbondong-bondong yang melempari mereka dengan batu dari tanah yang terbakar. Kawanan burung, gajah, dan jalur pasukan menjadi ilustrasi cerita. Tidak ada adegan luka; jenis burung, warna, dan susunan pasukan tidak ditetapkan oleh model ini.',
    elements: [
      'Kawanan burung dengan sayap bergerak',
      'Gajah dengan belalai, telinga, dan gading',
      'Batu kecil dan jalur pasukan di lembah',
    ],
  },
];
type Media = { title: string; url: string; publisher: string; kind: 'article' | 'video' | 'photo' };
const extraMedia: Record<number, Media[]> = {
  4: [
    {
      title: 'Mount Uhud: bentang pegunungan dan konteks sejarah',
      url: 'https://saudipedia.com/en/mount-uhud',
      publisher: 'Saudipedia',
      kind: 'article',
    },
  ],
  10: [
    {
      title: 'Peristiwa di Balik Hijrah Rasulullah',
      url: 'https://islam.nu.or.id/sirah-nabawiyah/peristiwa-di-balik-hijrah-rasulullah-WesiO',
      publisher: 'NU Online',
      kind: 'article',
    },
  ],
  12: [
    {
      title: 'Kisah Para Nabi/Rasul Pra-Ibrahim',
      url: 'https://pustakalajnah.kemenag.go.id/uploads/Kisah_Nabi_Pra-Ibrahim.pdf',
      publisher: 'Lajnah Kemenag',
      kind: 'article',
    },
  ],
  14: [
    {
      title: 'Lebah, Perspektif Al-Quran dan Sains',
      url: 'https://www.youtube.com/watch?v=ttURDInGVzQ',
      publisher: 'Lajnah Kemenag',
      kind: 'video',
    },
  ],
  15: [
    {
      title: 'Kisah Ashabul Kahfi | The Journey',
      url: 'https://www.youtube.com/watch?v=wF2x18eZVfk',
      publisher: 'Lajnah Kemenag',
      kind: 'video',
    },
  ],
  30: [
    {
      title: 'Al-Fil: teks dan terjemahan',
      url: 'https://bimasislam.kemenag.go.id/al-quran/al-fil',
      publisher: 'Bimas Islam Kemenag',
      kind: 'article',
    },
  ],
};
export const locationMedia: Record<number, Media[]> = Object.fromEntries(
  locations.map((place, i) => [
    i + 1,
    [
      {
        title: `Baca ayat dan tafsir ${place.surah}:${place.ayah}–${place.through}`,
        url: `https://quran.com/${place.surah}/${place.ayah}`,
        publisher: 'Quran.com',
        kind: 'article',
      },
      ...(extraMedia[i + 1] ?? []),
    ],
  ]),
);
export const stops = locations.map((location, i) => ({ ...location, number: i + 1 }));
