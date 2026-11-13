'use client';
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import { createPortal } from 'react-dom';

export type MapFrameHandle = { enter: () => void };
export default function MapFrame({
  children,
  ref,
}: {
  children: (controls: { fullscreen: boolean; enter: () => void; exit: () => void }) => ReactNode;
  ref?: Ref<MapFrameHandle>;
}) {
  const slot = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const active = useRef(false),
    native = useRef(false);
  const saved = useRef<{ focus: HTMLElement | null; scroll: number; inert: boolean }>({
    focus: null,
    scroll: 0,
    inert: false,
  });
  useEffect(() => {
    const node = document.createElement('div');
    node.className = 'khatam-map-mount';
    slot.current?.appendChild(node);
    setHost(node);
    return () => {
      if (active.current) {
        const app = document.querySelector<HTMLElement>('.app-layout');
        if (app) app.inert = saved.current.inert;
      }
      if (document.fullscreenElement === node) void document.exitFullscreen().catch(() => {});
      node.remove();
    };
  }, []);
  const exit = useCallback(() => {
    if (!host || !active.current) return;
    active.current = native.current = false;
    if (document.fullscreenElement === host) void document.exitFullscreen().catch(() => {});
    host.classList.remove('is-fullscreen');
    host.removeAttribute('role');
    host.removeAttribute('aria-modal');
    host.removeAttribute('aria-label');
    slot.current?.appendChild(host);
    const app = document.querySelector<HTMLElement>('.app-layout');
    if (app) app.inert = saved.current.inert;
    setFullscreen(false);
    requestAnimationFrame(() => {
      const scroller = document.querySelector('.phone .scroll');
      if (scroller) scroller.scrollTop = saved.current.scroll;
      saved.current.focus?.focus({ preventScroll: true });
    });
  }, [host]);
  const enter = useCallback(() => {
    if (!host || active.current) return;
    const app = document.querySelector<HTMLElement>('.app-layout');
    saved.current = {
      focus: document.activeElement instanceof HTMLElement ? document.activeElement : null,
      scroll: document.querySelector('.phone .scroll')?.scrollTop ?? 0,
      inert: app?.inert ?? false,
    };
    // The portal host moves, so the WebGL canvas and character never remount.
    document.body.appendChild(host);
    host.classList.add('is-fullscreen');
    host.setAttribute('role', 'dialog');
    host.setAttribute('aria-modal', 'true');
    host.setAttribute('aria-label', 'Jelajah khatam layar penuh');
    if (app) app.inert = true;
    active.current = true;
    setFullscreen(true);
    // Native fullscreen is optional; the viewport layout remains usable if denied.
    if (host.requestFullscreen)
      void host.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    requestAnimationFrame(() =>
      host
        .querySelector<HTMLButtonElement>('[data-exit-fullscreen]')
        ?.focus({ preventScroll: true }),
    );
  }, [host]);
  useImperativeHandle(ref, () => ({ enter }), [enter]);
  useEffect(() => {
    const change = () => {
      if (host && document.fullscreenElement === host) native.current = true;
      else if (native.current) exit();
    };
    const key = (event: KeyboardEvent) => {
      if (active.current && event.key === 'Escape' && !host?.querySelector('dialog[open]')) {
        event.preventDefault();
        exit();
      }
    };
    document.addEventListener('fullscreenchange', change);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('fullscreenchange', change);
      document.removeEventListener('keydown', key);
    };
  }, [host, exit]);
  return (
    <>
      <div ref={slot} className="khatam-map-anchor" />
      {host && createPortal(children({ fullscreen, enter, exit }), host)}
    </>
  );
}
