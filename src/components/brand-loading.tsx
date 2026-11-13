'use client';
import { useId } from 'react';

export function BrandLoading() {
  const mask = useId().replaceAll(':', '');
  return (
    <svg className="brand-loading-mark" viewBox="80 180 1140 870" aria-hidden="true">
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="1302" height="1202">
          <g fill="none" stroke="#fff" strokeLinecap="round">
            <path
              className="brand-draw-page-left"
              pathLength="1"
              strokeWidth="350"
              d="M170 490 Q360 340 590 570"
            />
            <path
              className="brand-draw-page-right"
              pathLength="1"
              strokeWidth="360"
              d="M690 570 Q920 360 1120 320"
            />
            <path
              className="brand-draw-gold"
              pathLength="1"
              strokeWidth="170"
              d="M170 650 L1020 940"
            />
            <path
              className="brand-draw-base"
              pathLength="1"
              strokeWidth="170"
              d="M270 940 L1120 610"
            />
          </g>
          <rect className="brand-draw-finish" width="1302" height="1202" fill="#fff" />
        </mask>
      </defs>
      <image href="/assets/brand-motion.png" width="1302" height="1202" mask={`url(#${mask})`} />
    </svg>
  );
}
