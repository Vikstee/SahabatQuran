import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Sahabat Qur’an',
    short_name: 'SahabatQuran',
    description: 'Dekat dengan ayat. Dekat dengan hati.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#f4f7f6',
    theme_color: '#08796b',
    lang: 'id',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Baca Al-Qur’an', url: '/quran' },
      { name: 'Waktu salat', url: '/salat' },
      { name: 'Jurnal pribadi', url: '/jurnal' },
    ],
  };
}
