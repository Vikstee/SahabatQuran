'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, LoaderCircle, Play, RotateCcw } from 'lucide-react';
import type { Study } from './studies';

type Player = { destroy: () => void; playVideo: () => void };
type YouTube = {
  Player: new (
    frame: HTMLIFrameElement,
    options: {
      events: { onReady: (event: { target: Player }) => void; onError: () => void };
    },
  ) => Player;
};
type YouTubeWindow = Window & {
  YT?: YouTube;
  onYouTubeIframeAPIReady?: () => void;
};
let apiPromise: Promise<YouTube> | undefined;

function loadYouTube() {
  const target = window as YouTubeWindow;
  if (target.YT?.Player) return Promise.resolve(target.YT);
  if (!apiPromise)
    apiPromise = new Promise<YouTube>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      const previousReady = target.onYouTubeIframeAPIReady;
      const fail = () => {
        clearTimeout(timer);
        script.remove();
        target.onYouTubeIframeAPIReady = previousReady;
        apiPromise = undefined;
        reject(new Error('YouTube API unavailable'));
      };
      const timer = window.setTimeout(fail, 12000);
      script.onerror = fail;
      target.onYouTubeIframeAPIReady = () => {
        clearTimeout(timer);
        previousReady?.();
        if (target.YT?.Player) resolve(target.YT);
        else fail();
      };
      document.head.append(script);
    });
  return apiPromise;
}

export default function StudyPlayer({ study }: { study: Study }) {
  const mount = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');

  useEffect(() => {
    if (!attempt || !mount.current) return;
    const container = mount.current;
    let disposed = false;
    let player: Player | undefined;
    const fail = () => {
      if (disposed) return;
      disposed = true;
      clearTimeout(timer);
      player?.destroy();
      player = undefined;
      container.replaceChildren();
      setStatus('error');
    };
    const timer = window.setTimeout(fail, 18000);
    const frame = document.createElement('iframe');
    // Retry through YouTube's standard host if the privacy host is unreachable.
    const host = attempt % 2 ? 'https://www.youtube-nocookie.com' : 'https://www.youtube.com';
    const url = new URL(`/embed/${study.videoId}`, host);
    url.search = new URLSearchParams({
      playsinline: '1',
      rel: '0',
      enablejsapi: '1',
      origin: location.origin,
    }).toString();
    frame.src = url.href;
    frame.title = `Pemutar YouTube: ${study.title}`;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; web-share; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.onerror = fail;
    container.replaceChildren(frame);
    void loadYouTube()
      .then((api) => {
        if (disposed) return;
        player = new api.Player(frame, {
          events: {
            onReady: (event) => {
              if (disposed) return;
              clearTimeout(timer);
              setStatus('ready');
              // Playback follows the user's click; native controls remain if autoplay is blocked.
              event.target.playVideo();
              if (document.activeElement === document.body) frame.focus();
            },
            onError: fail,
          },
        });
      })
      .catch(fail);
    return () => {
      disposed = true;
      clearTimeout(timer);
      player?.destroy();
      container.replaceChildren();
    };
  }, [attempt, study.videoId, study.title]);

  function start() {
    setStatus('loading');
    setAttempt((value) => value + 1);
  }

  return (
    <div className="study-player" data-status={status} aria-busy={status === 'loading'}>
      <div className="study-player-frame" ref={mount} aria-hidden={status !== 'ready'} />
      {status !== 'ready' && (
        <div className="study-player-preview">
          <img src={study.poster} width={480} height={360} alt="" fetchPriority="high" />
          {status === 'idle' ? (
            <button
              type="button"
              className="study-player-start"
              onClick={start}
              aria-label={`Putar video: ${study.title}`}
            >
              <span>
                <Play size={28} fill="currentColor" aria-hidden="true" />
              </span>
              Putar video
            </button>
          ) : status === 'loading' ? (
            <p className="study-player-message" role="status">
              <LoaderCircle className="study-player-spinner" size={24} aria-hidden="true" />
              Menyiapkan video…
            </p>
          ) : (
            <div className="study-player-recovery">
              <p role="alert">Video belum dapat dimuat.</p>
              <div>
                <button type="button" onClick={start}>
                  <RotateCcw size={15} aria-hidden="true" /> Coba lagi
                </button>
                <a
                  href={`https://www.youtube.com/watch?v=${study.videoId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Buka di YouTube <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </div>
            </div>
          )}
          <span className="study-player-source" aria-hidden="true">
            YouTube · {study.channel}
          </span>
        </div>
      )}
    </div>
  );
}
