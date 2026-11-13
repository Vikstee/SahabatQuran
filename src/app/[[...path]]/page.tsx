import { notFound } from 'next/navigation';
import { FeatureRouter } from '@/components/feature-router';
export default async function Page({ params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  const [feature = 'home', ...segments] = path;
  if (
    ![
      'home',
      'fitur',
      'quran',
      'tersimpan',
      'salat',
      'kiblat',
      'perjalanan',
      'jurnal',
      'kelompok',
      'kajian',
      'doa',
      'pengaturan',
      'mulai',
      'akun',
      'game',
      'asisten',
      'panduan',
    ].includes(feature)
  )
    notFound();
  if (path.length === 0) return <FeatureRouter feature="home" segments={[]} />;
  return <FeatureRouter feature={feature} segments={segments} />;
}
