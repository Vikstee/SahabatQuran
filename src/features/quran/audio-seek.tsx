'use client';
import { useRef, useState } from 'react';
import { audioTime } from './audio-provider';

export function AudioSeek({
  id,
  position,
  duration,
  disabled,
  className,
  onSeek,
}: {
  id: string;
  position: number;
  duration: number;
  disabled?: boolean;
  className?: string;
  onSeek: (position: number) => void;
}) {
  const [preview, setPreview] = useState<number | null>(null);
  const interacting = useRef(false);
  function commit(input: HTMLInputElement) {
    if (!interacting.current) return;
    interacting.current = false;
    onSeek(Number(input.value));
    setPreview(null);
  }
  return (
    <input
      id={id}
      className={className}
      type="range"
      min={0}
      max={duration || 1}
      step={1}
      value={Math.min(preview ?? position, duration || 0)}
      disabled={disabled || !duration}
      aria-valuetext={audioTime(preview ?? position)}
      onPointerDown={() => {
        interacting.current = true;
      }}
      onPointerUp={(e) => commit(e.currentTarget)}
      onPointerCancel={() => {
        interacting.current = false;
        setPreview(null);
      }}
      onKeyDown={(e) => {
        if (
          [
            'ArrowLeft',
            'ArrowRight',
            'ArrowUp',
            'ArrowDown',
            'Home',
            'End',
            'PageUp',
            'PageDown',
          ].includes(e.key)
        )
          interacting.current = true;
      }}
      onKeyUp={(e) => commit(e.currentTarget)}
      onBlur={(e) => commit(e.currentTarget)}
      onChange={(e) => {
        const value = Number(e.target.value);
        if (interacting.current) setPreview(value);
        else onSeek(value);
      }}
    />
  );
}
