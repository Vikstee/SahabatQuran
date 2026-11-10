import type { Metadata, Viewport } from 'next';
import { AppProvider } from '@/components/app-provider';
import { AppShell } from '@/components/app-shell';
import { AudioProvider } from '@/features/quran/audio-provider';
import './reference.css';
import './globals.css';
import '@/features/quran/quran.css';
import '@/features/journey/journey.css';
import '@/features/prayer/prayer.css';
import '@/features/prayer/prayer-atmosphere.css';
import '@/features/prayer/prayer-experience.css';
import '@/features/prayer/qibla.css';
export const metadata: Metadata = {
  title: 'Sahabat Qur’an',
  description: 'Baca Al-Qur’an, pahami maknanya, catat hikmah, dan jaga ritme ibadahmu.',
  applicationName: 'Sahabat Qur’an',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Sahabat Qur’an' },
  icons: { icon: '/icon.svg', apple: '/apple-touch-icon.png' },
  manifest: '/manifest.webmanifest',
};
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#08796b',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>
        <AppProvider>
          <AudioProvider>
            <AppShell>{children}</AppShell>
          </AudioProvider>
        </AppProvider>
      </body>
    </html>
  );
}
