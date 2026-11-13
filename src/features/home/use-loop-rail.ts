'use client';
import { useEffect, useRef } from 'react';

export function useLoopRail(autoplay = false) {
  const rail = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const dragged = useRef(false);
  useEffect(() => {
    const el = rail.current!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0,
      position = 0,
      applied = 0,
      frame = 0,
      previous = 0,
      resumeAt = 0;
    let visible = false,
      hovering = false,
      touching = false,
      focused = false;
    let drag: { id: number; x: number; position: number } | null = null;
    const wrap = (x: number) => width + ((((x - width) % width) + width) % width);
    const write = (x: number) => {
      position = wrap(x);
      el.scrollLeft = position;
      applied = el.scrollLeft;
    };
    const measure = () => {
      const cycles = el.querySelectorAll<HTMLElement>('.loop-cycle');
      const nextWidth =
        cycles[1].getBoundingClientRect().left - cycles[0].getBoundingClientRect().left;
      const progress = width ? (position - width) / width : 0;
      width = nextWidth;
      if (width) write(width + progress * width);
    };
    const tick = (time: number) => {
      const elapsed = Math.min(time - previous, 64);
      previous = time;
      if (width && !paused.current && !hovering && !touching && !focused && time >= resumeAt)
        write(position + elapsed * 0.018);
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (autoplay && visible && !document.hidden && !motion.matches) {
        previous = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    const scroll = () => {
      if (el.scrollLeft === applied || !width) return;
      const current = el.scrollLeft,
        normalized = wrap(current);
      if (Math.abs(normalized - current) > 1) write(normalized);
      else {
        position = current;
        applied = current;
      }
      resumeAt = performance.now() + 1800;
    };
    const enter = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') hovering = true;
    };
    const leave = () => {
      hovering = false;
    };
    const down = (event: PointerEvent) => {
      touching = true;
      dragged.current = false;
      if (event.pointerType === 'mouse' && event.button === 0)
        drag = { id: event.pointerId, x: event.clientX, position };
    };
    const move = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id || !width) return;
      const delta = event.clientX - drag.x;
      if (!dragged.current && Math.abs(delta) < 6) return;
      dragged.current = true;
      el.setPointerCapture(event.pointerId);
      event.preventDefault();
      const next = drag.position - delta;
      const normalized = wrap(next);
      drag.position += normalized - next;
      write(normalized);
    };
    const up = () => {
      touching = false;
      drag = null;
      resumeAt = performance.now() + 1800;
    };
    const focus = () => {
      focused = el.matches(':focus-visible') || !!el.querySelector(':focus-visible');
    };
    const blur = (event: FocusEvent) => {
      focused = el.contains(event.relatedTarget as Node | null);
      resumeAt = performance.now() + 1800;
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.15;
        sync();
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    el.addEventListener('scroll', scroll, { passive: true });
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointercancel', up);
    window.addEventListener('pointerup', up);
    el.addEventListener('focusin', focus);
    el.addEventListener('focusout', blur);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      el.removeEventListener('scroll', scroll);
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointercancel', up);
      window.removeEventListener('pointerup', up);
      el.removeEventListener('focusin', focus);
      el.removeEventListener('focusout', blur);
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
    };
  }, [autoplay]);

  return { rail, paused, dragged };
}
