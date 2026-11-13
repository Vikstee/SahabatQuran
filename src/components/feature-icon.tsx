import { Art } from './ui';
import { useId } from 'react';

export function AllFeaturesIcon() {
  const id = useId().replaceAll(':', '');
  return (
    <svg className="feature-icon all-features-icon" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-green`} cx=".3" cy=".25" r=".8">
          <stop stopColor="#6bc9a6" />
          <stop offset=".6" stopColor="#258e73" />
          <stop offset="1" stopColor="#146c56" />
        </radialGradient>
        <radialGradient id={`${id}-gold`} cx=".3" cy=".25" r=".8">
          <stop stopColor="#f8db8b" />
          <stop offset=".6" stopColor="#d2a245" />
          <stop offset="1" stopColor="#b88525" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="10" fill={`url(#${id}-green)`} />
      <circle cx="44" cy="20" r="10" fill={`url(#${id}-gold)`} />
      <circle cx="20" cy="44" r="10" fill={`url(#${id}-gold)`} />
      <circle cx="44" cy="44" r="10" fill={`url(#${id}-green)`} />
    </svg>
  );
}
export function FeatureIcon({ name }: { name: string }) {
  return <Art name={name} className="feature-icon" />;
}
