'use client';
import type { FeatureProps } from '@/components/feature-router';
import Doas from './doas';
import Studies from './studies-view';
export default function Discover({ feature, segments }: FeatureProps) {
  if (feature === 'doa') return <Doas id={segments[0]} />;
  return <Studies id={segments[0]} />;
}
