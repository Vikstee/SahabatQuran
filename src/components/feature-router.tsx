'use client';
import dynamic from 'next/dynamic';
import { Loading } from './ui';
export type FeatureProps = { segments: string[]; feature: string };
const Home = dynamic(() => import('@/features/home/home'), { loading: Loading });
const FeatureLibrary = dynamic(() => import('@/features/home/feature-library'), {
  loading: Loading,
});
const Quran = dynamic(() => import('@/features/quran/quran'), { loading: Loading });
const Prayer = dynamic(() => import('@/features/prayer/prayer'), { loading: Loading });
const Journey = dynamic(() => import('@/features/journey/journey'), { loading: Loading });
const Journal = dynamic(() => import('@/features/journal/journal'), { loading: Loading });
const Groups = dynamic(() => import('@/features/groups/groups'), { loading: Loading });
const Discover = dynamic(() => import('@/features/discover/discover'), { loading: Loading });
const Settings = dynamic(() => import('@/features/settings/settings'), { loading: Loading });
const Onboarding = dynamic(() => import('@/features/onboarding/onboarding'), { loading: Loading });
const Auth = dynamic(() => import('@/features/auth/auth'), { loading: Loading });
const Games = dynamic(() => import('@/features/quran/games'), { loading: Loading });
const Assistant = dynamic(() => import('@/features/assistant/assistant'), { loading: Loading });
const Guides = dynamic(() => import('@/features/guides/guides'), { loading: Loading });
export function FeatureRouter(props: FeatureProps) {
  const Component = (
    {
      home: Home,
      fitur: FeatureLibrary,
      quran: Quran,
      tersimpan: Quran,
      salat: Prayer,
      kiblat: Prayer,
      perjalanan: Journey,
      jurnal: Journal,
      kelompok: Groups,
      kajian: Discover,
      doa: Discover,
      pengaturan: Settings,
      mulai: Onboarding,
      akun: Auth,
      game: Games,
      asisten: Assistant,
      panduan: Guides,
    } as Record<string, React.ComponentType<FeatureProps>>
  )[props.feature];
  return <Component key={`${props.feature}/${props.segments.join('/')}`} {...props} />;
}
