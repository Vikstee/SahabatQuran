'use client';
import Image from 'next/image';
import type { Place } from '@/lib/types';
import { dayCycle } from './day-cycle';
import { hijriDate, MoonShape } from './lunar';

export function PrayerAtmosphere({ place, now }: { place: Place; now: Date }) {
  const sky = dayCycle(place, now);
  const hijri = hijriDate(place, now);
  return (
    <div className="prayer-atmosphere" data-sky={sky.phase} data-body={sky.body} aria-hidden="true">
      <svg
        className="atmosphere-landscape"
        viewBox="0 0 800 900"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        {sky.body === 'moon' &&
          Array.from({ length: 35 }, (_, i) => (
            <circle
              key={i}
              className="sky-star"
              cx={30 + ((i * 173) % 750)}
              cy={40 + ((i * 89) % 650)}
              r={i % 3 === 0 ? 1.7 : 1}
              fill="#d9eaff"
              style={{ animationDelay: `${i % 5}s` }}
            />
          ))}
        <g
          className="atmosphere-orb"
          transform={`translate(${510 + sky.progress * 100} ${480 - Math.sin(sky.progress * Math.PI) * 60})`}
        >
          {sky.body === 'moon' ? (
            <MoonShape day={hijri.day} radius={34} />
          ) : (
            <circle r="34" fill="#ffdf83" />
          )}
        </g>
        <g className="atmosphere-cloud-parallax">
          <g transform="translate(0 80) scale(1 1.5)">
            <g className="atmosphere-clouds" fill="currentColor">
              <path
                opacity=".25"
                d="M0 285Q35 245 75 265Q110 205 165 246Q220 232 245 280Q300 246 330 280Q370 208 430 244Q475 175 525 245Q575 230 600 270Q650 205 710 256Q755 220 800 246V650H0Z"
              />
              <path
                opacity=".55"
                d="M0 335Q45 290 95 325Q120 270 180 304Q230 260 275 315Q315 289 355 325Q390 290 415 323Q455 249 510 295Q570 265 600 315Q650 280 685 320Q745 275 800 314V650H0Z"
              />
            </g>
          </g>
        </g>
      </svg>
      <Image
        className="atmosphere-mosque-raster"
        src="/assets/prayer-mosque.png"
        alt=""
        width={1672}
        height={941}
        sizes="(max-width: 760px) 100vw, 1000px"
        loading="eager"
      />
    </div>
  );
}
