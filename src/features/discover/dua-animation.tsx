'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import type { DuaTheme } from './dua-themes';

export default function DuaAnimation({ theme, title }: { theme: DuaTheme; title: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const [reduced, setReduced] = useState(false),
    [failed, setFailed] = useState(false),
    [visible, setVisible] = useState(false),
    [pageVisible, setPageVisible] = useState(true);
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(preference.matches);
    const visibility = () => setPageVisible(!document.hidden);
    update();
    visibility();
    preference.addEventListener('change', update);
    document.addEventListener('visibilitychange', visibility);
    const node = container.current;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting && entry.intersectionRatio >= 0.15),
      { rootMargin: '-80px 0px -90px 0px', threshold: [0, 0.15] },
    );
    if (node) observer.observe(node);
    return () => {
      preference.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', visibility);
      observer.disconnect();
    };
  }, []);
  useEffect(() => {
    const node = video.current;
    if (!node || failed) return;
    if (reduced || !visible || !pageVisible) node.pause();
    else {
      node.muted = true;
      void node.play().catch(() => {
        /* Poster remains visible if the browser declines autoplay. */
      });
    }
    return () => node.pause();
  }, [reduced, visible, pageVisible, failed]);
  return (
    <div className="dua-media" ref={container}>
      <figure className="dua-scene">
        {failed ? (
          <Image
            src={`/assets/dua-clips-action/${theme}.png`}
            alt={`Ilustrasi ${title}`}
            width={1280}
            height={880}
            sizes="(max-width: 600px) 100vw, 560px"
            className="dua-clip"
          />
        ) : (
          <video
            ref={video}
            className="dua-clip"
            src={`/assets/dua-clips-action/${theme}.mp4`}
            poster={`/assets/dua-clips-action/${theme}.png`}
            autoPlay={visible && pageVisible && !reduced}
            muted
            loop
            playsInline
            preload="metadata"
            aria-label={`Animasi ${title}`}
            onError={() => {
              setFailed(true);
            }}
          />
        )}
      </figure>
    </div>
  );
}
