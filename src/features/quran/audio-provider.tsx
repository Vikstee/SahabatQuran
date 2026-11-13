'use client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useApp } from '@/components/app-provider';
import { audioCursor, timedQaris, type AudioTiming } from './audio-timing';
export type AudioTrack = {
  id: string;
  surah: number;
  verse?: number;
  name: string;
  arabicName: string;
  meaning: string;
  audio: Record<string, string>;
  followText?: boolean;
  verses?: AudioTrack[];
};
type AudioStore = {
  track: AudioTrack | null;
  queue: AudioTrack[];
  playing: boolean;
  buffering: boolean;
  canNext: boolean;
  duration: number;
  position: number;
  cursor: ReturnType<typeof audioCursor>;
  repeat: 'off' | 'all' | 'one';
  shuffle: boolean;
  speed: number;
  play: (track: AudioTrack, queue?: AudioTrack[]) => void;
  toggle: () => void;
  stop: () => void;
  next: () => void;
  previous: () => void;
  seek: (value: number) => void;
  setRepeat: (value: 'off' | 'all' | 'one') => void;
  setShuffle: (value: boolean) => void;
  setSpeed: (value: number) => void;
};
const Context = createContext<AudioStore | null>(null);
type AudioControls = Omit<AudioStore, 'duration' | 'position' | 'cursor'>;
const ControlsContext = createContext<AudioControls | null>(null);
export function AudioProvider({ children }: { children: ReactNode }) {
  const { data, toast } = useApp();
  const [track, setTrack] = useState<AudioTrack | null>(null),
    [queue, setQueue] = useState<AudioTrack[]>([]),
    [playing, setPlaying] = useState(false),
    [buffering, setBuffering] = useState(false),
    [duration, setDuration] = useState(0),
    [position, setPosition] = useState(0),
    [repeat, setRepeat] = useState<'off' | 'all' | 'one'>('off'),
    [shuffle, setShuffle] = useState(false),
    [speed, setSpeed] = useState(1);
  const [timing, setTiming] = useState<{ key: string; data: AudioTiming | null } | null>(null);
  const audio = useRef<HTMLAudioElement>(null),
    intentPlaying = useRef(false);
  const clipFinished = useRef(false);
  const timingKey = `${track?.surah}:${data.qari}`;
  const synced = track?.followText && timing?.key === timingKey ? timing.data : null;
  const waitingForTiming =
    !!track?.followText && !!timedQaris[data.qari] && timing?.key !== timingKey;
  const clip = track?.verse ? synced?.verses.find((verse) => verse.ayah === track.verse) : null;
  const offset = (clip?.from ?? 0) / 1000;
  const source =
    waitingForTiming ||
    (track?.followText &&
      track.verses &&
      (!timedQaris[data.qari] || (timing?.key === timingKey && !timing.data)))
      ? undefined
      : (synced?.url ?? track?.audio[data.qari]);
  const cursor = track?.followText
    ? (audioCursor(synced, position + offset) ??
      (track.verse
        ? { ayah: track.verse, word: null, wordCount: 0, progress: 0, completed: 0 }
        : null))
    : null;
  useEffect(() => {
    if (!track?.followText) return;
    const controller = new AbortController();
    const fallback = () => {
      setTiming({ key: timingKey, data: null });
      if (track.verses?.length) {
        setQueue(track.verses);
        setTrack(track.verses[0]);
      }
    };
    if (!timedQaris[data.qari] || (timing?.key === timingKey && !timing.data)) fallback();
    else if (timing?.key !== timingKey)
      void fetch(`/api/audio/${track.surah}?qari=${data.qari}`, { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) throw new Error('Timing unavailable');
          const value = (await response.json()) as AudioTiming;
          if (!controller.signal.aborted) setTiming({ key: timingKey, data: value });
        })
        .catch(() => {
          if (!controller.signal.aborted) fallback();
        });
    return () => controller.abort();
  }, [track?.id, track?.surah, track?.followText, data.qari]);
  const play = useCallback(
    (next: AudioTrack, list?: AudioTrack[]) => {
      intentPlaying.current = true;
      if (list) setQueue(list);
      else setQueue([next]);
      setTrack(next);
      if (next.id === track?.id)
        void audio.current?.play().catch(() => toast('Ketuk putar untuk memulai audio.'));
    },
    [toast, track?.id],
  );
  const advance = useCallback(
    (direction: number) => {
      if (!queue.length || !track) return;
      const index = queue.findIndex((t) => t.id === track.id);
      let next = index + direction;
      if (shuffle && queue.length > 1) {
        do {
          next = Math.floor(Math.random() * queue.length);
        } while (next === index);
      }
      if (next < 0) next = queue.length - 1;
      if (next >= queue.length) {
        if (repeat === 'all') next = 0;
        else {
          intentPlaying.current = false;
          return;
        }
      }
      intentPlaying.current = true;
      if (queue[next].id === track.id && audio.current) {
        audio.current.currentTime = offset;
        void audio.current.play().catch(() => toast('Ketuk putar untuk memulai audio.'));
      } else setTrack(queue[next]);
    },
    [queue, track, shuffle, repeat, toast, offset],
  );
  const next = useCallback(() => advance(1), [advance]),
    previous = useCallback(() => {
      if ((audio.current?.currentTime ?? 0) - offset > 3) {
        if (audio.current) audio.current.currentTime = offset;
      } else advance(-1);
    }, [advance, offset]);
  const finishTrack = useCallback(() => {
    const el = audio.current;
    if (repeat === 'one' && el) {
      clipFinished.current = false;
      el.currentTime = offset;
      setPosition(0);
      void el.play().catch(() => toast('Ketuk putar untuk memulai audio.'));
    } else {
      el?.pause();
      setPlaying(false);
      next();
    }
  }, [repeat, offset, next, toast]);
  const toggle = useCallback(() => {
    const el = audio.current;
    if (!el || !track) return;
    if (el.paused) {
      intentPlaying.current = true;
      void el.play().catch(() => toast('Audio belum bisa diputar. Periksa koneksi.'));
    } else {
      intentPlaying.current = false;
      el.pause();
    }
  }, [track, toast]);
  const seek = useCallback(
    (value: number) => {
      const el = audio.current;
      if (el && Number.isFinite(value) && Number.isFinite(el.duration)) {
        const position = Math.max(
          0,
          Math.min(value, clip ? (clip.to - clip.from) / 1000 : el.duration),
        );
        clipFinished.current = false;
        el.currentTime = position + offset;
        setPosition(position);
      }
    },
    [offset, clip?.to],
  );
  const stop = useCallback(() => {
    intentPlaying.current = false;
    audio.current?.pause();
    audio.current?.removeAttribute('src');
    audio.current?.load();
    setTrack(null);
    setQueue([]);
    setPlaying(false);
    setBuffering(false);
    clipFinished.current = false;
    setPosition(0);
    setDuration(0);
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = 'none';
    }
  }, []);
  const controls = useMemo(
    () => ({
      track,
      queue,
      playing,
      buffering,
      canNext:
        !!track &&
        ((shuffle && queue.length > 1) ||
          repeat === 'all' ||
          queue.findIndex((t) => t.id === track.id) < queue.length - 1),
      repeat,
      shuffle,
      speed,
      play,
      toggle,
      stop,
      next,
      previous,
      seek,
      setRepeat,
      setShuffle,
      setSpeed,
    }),
    [
      track,
      queue,
      playing,
      buffering,
      repeat,
      shuffle,
      speed,
      play,
      toggle,
      stop,
      next,
      previous,
      seek,
    ],
  );
  useEffect(() => {
    setPosition(0);
    setDuration(0);
    setBuffering(waitingForTiming);
    clipFinished.current = false;
    const el = audio.current;
    if (!el) return;
    el.load();
    el.playbackRate = speed;
    if (intentPlaying.current && source)
      void el.play().catch(() => {
        if (!intentPlaying.current) return;
        setPlaying(false);
        toast('Ketuk tombol putar untuk mulai mendengarkan.');
      });
  }, [source, track?.id, toast]);
  useEffect(() => {
    if (!playing) return;
    let frame = 0,
      last = 0;
    const tick = (time: number) => {
      const el = audio.current;
      if (!el) return;
      if (clip && el.currentTime * 1000 >= clip.to && !clipFinished.current) {
        clipFinished.current = true;
        finishTrack();
      }
      if (time - last >= 60) {
        last = time;
        setPosition(Math.max(0, el.currentTime - offset));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, offset, clip?.to, finishTrack]);
  useEffect(() => {
    if (audio.current) audio.current.playbackRate = speed;
  }, [speed]);
  useEffect(() => {
    if (!('mediaSession' in navigator) || !track) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.name + (track.verse ? ` · ayat ${track.verse}` : ''),
      artist: 'Murottal · Sahabat Qur’an',
      album: 'Al-Qur’an',
      artwork: [{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
    });
    navigator.mediaSession.setActionHandler('play', () => {
      intentPlaying.current = true;
      void audio.current?.play();
    });
    navigator.mediaSession.setActionHandler('pause', () => {
      intentPlaying.current = false;
      audio.current?.pause();
    });
    navigator.mediaSession.setActionHandler('nexttrack', next);
    navigator.mediaSession.setActionHandler('previoustrack', previous);
    return () => {
      for (const action of ['play', 'pause', 'nexttrack', 'previoustrack'] as MediaSessionAction[])
        navigator.mediaSession.setActionHandler(action, null);
    };
  }, [track, next, previous]);
  return (
    <Context.Provider value={{ ...controls, duration, position, cursor }}>
      <ControlsContext.Provider value={controls}>{children}</ControlsContext.Provider>
      <audio
        ref={audio}
        src={source}
        preload="metadata"
        onTimeUpdate={() => setPosition(Math.max(0, (audio.current?.currentTime ?? 0) - offset))}
        onLoadedMetadata={() => {
          if (audio.current && clip) audio.current.currentTime = offset;
        }}
        onDurationChange={() =>
          setDuration(
            clip
              ? (clip.to - clip.from) / 1000
              : Number.isFinite(audio.current?.duration)
                ? audio.current!.duration
                : 0,
          )
        }
        onPlay={() => setPlaying(true)}
        onSeeking={() => setBuffering(true)}
        onSeeked={() => setBuffering(false)}
        onWaiting={() => setBuffering(true)}
        onCanPlay={() => setBuffering(false)}
        onPlaying={() => setBuffering(false)}
        onPause={() => setPlaying(false)}
        onEnded={finishTrack}
        onError={() => {
          if (synced) {
            setTiming({ key: timingKey, data: null });
            if (track?.verses?.length) {
              setQueue(track.verses);
              setTrack(track.verses[0]);
            }
            return;
          }
          intentPlaying.current = false;
          setPlaying(false);
          setBuffering(false);
          if (source) toast('Audio tidak tersedia. Pilih qari lain atau periksa koneksi.');
        }}
      />
    </Context.Provider>
  );
}
export function useAudio() {
  const value = useContext(Context);
  if (!value) throw new Error('AudioProvider required');
  return value;
}
export function useAudioControls() {
  const value = useContext(ControlsContext);
  if (!value) throw new Error('AudioProvider required');
  return value;
}
export function audioTime(seconds: number) {
  const n = Math.max(0, Math.floor(seconds));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}
