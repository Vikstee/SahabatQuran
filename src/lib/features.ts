export const appFeatures = [
  { id: 'quran', label: 'Al-Qur’an', href: '/quran', art: 'book', group: 'Ibadah & bacaan' },
  { id: 'salat', label: 'Salat', href: '/salat', art: 'clock', group: 'Ibadah & bacaan' },
  { id: 'kiblat', label: 'Kiblat', href: '/kiblat', art: 'compass', group: 'Ibadah & bacaan' },
  { id: 'doa', label: 'Doa & dzikir', href: '/doa', art: 'dua', group: 'Ibadah & bacaan' },
  {
    id: 'khatam',
    label: 'Jejak Khatam',
    href: '/perjalanan/khatam',
    art: 'treasure-map',
    group: 'Ibadah & bacaan',
  },
  {
    id: 'audio',
    label: 'Murottal',
    href: '/quran/audio',
    art: 'headphones',
    group: 'Ibadah & bacaan',
  },
  {
    id: 'tersimpan',
    label: 'Tersimpan',
    href: '/tersimpan',
    art: 'bookmark',
    group: 'Ibadah & bacaan',
  },
  {
    id: 'riwayat',
    label: 'Riwayat bacaan',
    href: '/quran/riwayat',
    art: 'history',
    group: 'Ibadah & bacaan',
  },
  {
    id: 'bulanan',
    label: 'Jadwal bulanan',
    href: '/salat/bulanan',
    art: 'calendar',
    group: 'Ibadah & bacaan',
  },
  {
    id: 'perjalanan',
    label: 'Tadabbur',
    href: '/perjalanan',
    art: 'route',
    group: 'Belajar & bersama',
  },
  { id: 'asisten', label: 'AI chat', href: '/asisten', art: 'ai-chat', group: 'Belajar & bersama' },
  { id: 'game', label: 'Kuis', href: '/game', art: 'quiz', group: 'Belajar & bersama' },
  {
    id: 'kajian',
    label: 'Kajian',
    href: '/kajian',
    art: 'learning-video',
    group: 'Belajar & bersama',
  },
  {
    id: 'panduan',
    label: 'Panduan',
    href: '/panduan',
    art: 'lightbulb',
    group: 'Belajar & bersama',
  },
  {
    id: 'kelompok',
    label: 'Kelompok',
    href: '/kelompok',
    art: 'community',
    group: 'Belajar & bersama',
  },
  { id: 'jurnal', label: 'Jurnal', href: '/jurnal', art: 'journal', group: 'Ruang pribadi' },
  { id: 'ritme', label: 'Ritme belajar', href: '/mulai', art: 'target', group: 'Ruang pribadi' },
  {
    id: 'pengaturan',
    label: 'Pengaturan',
    href: '/pengaturan',
    art: 'settings',
    group: 'Ruang pribadi',
  },
  { id: 'akun', label: 'Akun', href: '/akun', art: 'account', group: 'Ruang pribadi' },
] as const;
export const defaultHomeFeatures = ['quran', 'salat', 'kiblat'];
export function validHomeFeatures(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    new Set(value).size === 3 &&
    value.every((id) => appFeatures.some((feature) => feature.id === id))
  );
}
