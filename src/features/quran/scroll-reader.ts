export function scrollReaderElement(element: HTMLElement, align = false) {
  const scroller = element.closest<HTMLElement>('.phone .scroll');
  if (!scroller || element.hidden) return;
  const root = scroller.getBoundingClientRect();
  const top =
    Math.max(
      root.top,
      document.querySelector('.app-header')?.getBoundingClientRect().bottom ?? root.top,
    ) + 18;
  let bottom = root.bottom - 18;
  for (const selector of ['.bottom-nav', '.global-player', '.reading-voice-panel']) {
    const overlay = document.querySelector(selector)?.getBoundingClientRect();
    if (overlay && overlay.top > top) bottom = Math.min(bottom, overlay.top - 16);
  }
  const rect = element.getBoundingClientRect();
  if (!align && rect.top >= top && rect.bottom <= bottom) return;
  scroller.scrollTo({
    top: scroller.scrollTop + rect.top - top,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
}
