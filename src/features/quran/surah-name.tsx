'use client';
import { useEffect, useRef } from 'react';

export function SurahName({ name, className }: { name: string; className: string }) {
  const box = useRef<HTMLDivElement>(null),
    text = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let disposed = false;
    function fit() {
      if (disposed || !box.current || !text.current) return;
      const maximum = Number(getComputedStyle(box.current).getPropertyValue('--name-max')) || 64;
      text.current.style.fontSize = `${maximum}px`;
      const bounds = text.current.getBoundingClientRect();
      const scale = Math.min(
        1,
        (box.current.clientWidth - 8) / bounds.width,
        (box.current.clientHeight - 8) / bounds.height,
      );
      text.current.style.fontSize = `${Math.max(12, Math.floor(maximum * scale))}px`;
    }
    const observer = new ResizeObserver(fit);
    if (box.current) observer.observe(box.current);
    void document.fonts.ready.then(fit);
    return () => {
      disposed = true;
      observer.disconnect();
    };
  }, [name]);
  return (
    <div ref={box} className={`surah-name-fit ${className}`} lang="ar" dir="rtl">
      <span ref={text}>{name}</span>
    </div>
  );
}
