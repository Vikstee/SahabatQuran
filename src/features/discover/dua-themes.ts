export type DuaTheme =
  | 'sleep'
  | 'wake'
  | 'wash'
  | 'clothes'
  | 'rain'
  | 'wind'
  | 'travel'
  | 'home'
  | 'market'
  | 'food'
  | 'milk'
  | 'fasting'
  | 'mosque'
  | 'night'
  | 'heart'
  | 'family'
  | 'baby'
  | 'healing'
  | 'dhikr'
  | 'learning'
  | 'garden'
  | 'justice'
  | 'forgiveness'
  | 'moon'
  | 'memorial'
  | 'wealth'
  | 'protection'
  | 'gathering'
  | 'bathroom'
  | 'undress'
  | 'farewell'
  | 'condolence'
  | 'burial'
  | 'sneeze'
  | 'prayer'
  | 'prostration'
  | 'livestock';
export type Dua = {
  id: number;
  nama: string;
  ar: string;
  tr: string;
  idn: string;
  grup: string;
  tag: string[];
  tentang: string;
};

export function duaTheme(dua: Pick<Dua, 'nama' | 'grup'>): DuaTheme {
  const name = dua.nama.toLowerCase(),
    group = dua.grup.toLowerCase();
  if (/kamar mandi/.test(group)) return 'bathroom';
  if (/melepas|meletekkan/.test(name)) return 'undress';
  if (/menjelang wafat/.test(group) || /talqin|memejamkan/.test(name)) return 'farewell';
  if (/belasungkawa/.test(name)) return 'condolence';
  if (/memasukkan jenazah/.test(name)) return 'burial';
  if (/bersin/.test(name)) return 'sneeze';
  if (/sujud tilawah/.test(name)) return 'prostration';
  if (/terkait shalat/.test(group)) return 'prayer';
  if (/kurban/.test(name)) return 'livestock';
  if (/bangun tidur/.test(name)) return 'wake';
  if (/tidur|terjaga/.test(group + name)) return 'sleep';
  if (/mandi|wudhu/.test(group)) return 'wash';
  if (/pakaian/.test(group)) return 'clothes';
  if (/fenomena alam/.test(group)) return /angin|halilintar/.test(name) ? 'wind' : 'rain';
  if (/pernikahan/.test(group)) return 'family';
  if (/menjelang wafat|jenazah/.test(group)) return 'memorial';
  if (/saat sakit|orang sakit/.test(group)) return 'healing';
  if (/hutang|harta/.test(group)) return 'wealth';
  if (/perjalanan/.test(group)) return /pasar|mall|keramaian/.test(name) ? 'market' : 'travel';
  if (/baru lahir/.test(group)) return 'baby';
  if (/orang tua|istri dan anak/.test(group)) return 'family';
  if (/ilmu/.test(group)) return 'learning';
  if (/masuk rumah|keluar dan masuk rumah/.test(group)) return 'home';
  if (/adzan|shalat/.test(group)) return 'mosque';
  if (/terkait makan/.test(group)) return /susu/.test(name) ? 'milk' : 'food';
  if (/puasa/.test(group)) return 'fasting';
  if (/ramadhan/.test(group)) return 'night';
  if (/hari raya/.test(group)) return 'mosque';
  if (/dzikir/.test(group)) return 'dhikr';
  if (/majelis/.test(group)) return 'gathering';
  if (/musuh|penguasa|zalim/.test(group)) return 'justice';
  if (/hilal/.test(name)) return 'moon';
  if (/buah/.test(name)) return 'garden';
  if (/istighfar|ampun|taubat/.test(group)) return 'forgiveness';
  if (/berlindung|perlindungan/.test(group)) return 'protection';
  if (/sedih|sulit|keteguhan|akhlak/.test(group)) return 'heart';
  if (/menyenangkan|menggembirakan|kagum|takjub/.test(name)) return 'garden';
  if (/sakit|bersin/.test(name)) return 'healing';
  if (/marah|takut|musibah|menyusahkan/.test(name)) return 'heart';
  if (/shalat|ibadah/.test(name)) return 'mosque';
  if (/ampun|taubat|maaf/.test(name)) return 'forgiveness';
  if (/hati|iman|keyakinan|cinta/.test(name)) return 'heart';
  if (/petunjuk|jalan/.test(name)) return 'travel';
  return 'garden';
}
