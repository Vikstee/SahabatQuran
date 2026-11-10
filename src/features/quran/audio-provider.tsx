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
export type AudioTrack = {
  id: string;
  surah: number;
  verse?: number;
  name: string;
  arabicName: string;
  meaning: string;
  audio: Record<string, string>;
};
type AudioStore = {
  track: AudioTrack | null;
  queue: AudioTrack[];
  playing: boolean;
  buffering: boolean;
  canNext: boolean;
  duration: number;
  position: number;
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
type AudioControls = Omit<AudioStore, 'duration' | 'position'>;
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
  const audio = useRef<HTMLAudioElement>(null),
    intentPlaying = useRef(false);
  const source = track?.audio[data.qari];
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
        audio.current.currentTime = 0;
        void audio.current.play().catch(() => toast('Ketuk putar untuk memulai audio.'));
      } else setTrack(queue[next]);
    },
    [queue, track, shuffle, repeat, toast],
  );
  const next = useCallback(() => advance(1), [advance]),
    previous = useCallback(() => {
      if ((audio.current?.currentTime ?? 0) > 3) {
        if (audio.current) audio.current.currentTime = 0;
      } else advance(-1);
    }, [advance]);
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
  const seek = useCallback((value: number) => {
    const el = audio.current;
    if (el && Number.isFinite(value) && Number.isFinite(el.duration)) {
      const position = Math.max(0, Math.min(value, el.duration));
      el.currentTime = position;
      setPosition(position);
    }
  }, []);
  const stop = useCallback(() => {
    intentPlaying.current = false;
    audio.current?.pause();
    audio.current?.removeAttribute('src');
    audio.current?.load();
    setTrack(null);
    setQueue([]);
    setPlaying(false);
    setBuffering(false);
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
    setBuffering(false);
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
    <Context.Provider value={{ ...controls, duration, position }}>
      <ControlsContext.Provider value={controls}>{children}</ControlsContext.Provider>
      <audio
        ref={audio}
        src={source}
        preload="metadata"
        onTimeUpdate={() => setPosition(audio.current?.currentTime ?? 0)}
        onDurationChange={() =>
          setDuration(Number.isFinite(audio.current?.duration) ? audio.current!.duration : 0)
        }
        onPlay={() => setPlaying(true)}
        onSeeking={() => setBuffering(true)}
        onSeeked={() => setBuffering(false)}
        onWaiting={() => setBuffering(true)}
        onCanPlay={() => setBuffering(false)}
        onPlaying={() => setBuffering(false)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          if (repeat === 'one') {
            if (audio.current) {
              audio.current.currentTime = 0;
              void audio.current.play();
            }
          } else next();
        }}
        onError={() => {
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
