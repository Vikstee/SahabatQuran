'use client';
import { useEffect, useRef } from 'react';
import { useAudio } from './audio-provider';
import { scrollReaderElement } from './scroll-reader';

export default function AudioFollow({
  surah,
  version,
  reveal,
}: {
  surah: number;
  version: string;
  reveal: () => void;
}) {
  const audio = useAudio();
  const cursor = audio.track?.surah === surah ? audio.cursor : null;
  const previousAyah = useRef<number | null>(null);
  const words = useRef<HTMLElement[]>([]);
  const latestReveal = useRef(reveal);
  latestReveal.current = reveal;
  useEffect(() => {
    if (!cursor) {
      previousAyah.current = null;
      return;
    }
    const verse = document.getElementById(`verse-${cursor.ayah}`);
    if (!verse) return;
    latestReveal.current();
    verse.dataset.audioActive = 'true';
    verse.setAttribute('aria-current', 'true');
    const frame =
      audio.playing && previousAyah.current !== cursor.ayah
        ? requestAnimationFrame(() => scrollReaderElement(verse, true))
        : 0;
    previousAyah.current = cursor.ayah;
    return () => {
      cancelAnimationFrame(frame);
      delete verse.dataset.audioActive;
      verse.removeAttribute('aria-current');
    };
  }, [cursor?.ayah, audio.playing]);
  useEffect(() => {
    const elements = cursor
      ? [...document.querySelectorAll<HTMLElement>(`#verse-${cursor.ayah} .recitation-word`)]
      : [];
    words.current = elements;
    return () => {
      for (const word of elements) {
        delete word.dataset.recited;
        delete word.dataset.reciting;
        word.style.removeProperty('--recitation-progress');
      }
      words.current = [];
    };
  }, [cursor?.ayah, version]);
  useEffect(() => {
    // A word-count mismatch cannot safely be aligned to this text edition.
    if (!cursor || words.current.length !== cursor.wordCount) return;
    for (const [index, word] of words.current.entries()) {
      word.toggleAttribute('data-recited', index < cursor.completed);
      word.toggleAttribute('data-reciting', index + 1 === cursor.word);
      if (index + 1 !== cursor.word) word.style.removeProperty('--recitation-progress');
    }
    const word = cursor.word ? words.current[cursor.word - 1] : null;
    if (word && audio.playing) scrollReaderElement(word);
  }, [cursor?.ayah, cursor?.word, cursor?.wordCount, cursor?.completed, version, audio.playing]);
  useEffect(() => {
    if (!cursor?.word || words.current.length !== cursor.wordCount) return;
    words.current[cursor.word - 1]?.style.setProperty(
      '--recitation-progress',
      `${cursor.progress * 100}%`,
    );
  }, [cursor?.ayah, cursor?.word, cursor?.wordCount, cursor?.progress, version]);
  return null;
}
