// Ranges preserve the existing Arabic/tajwid DOM and its joined glyphs.
export function textParts(element: Element, count: number) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes: { node: Text; start: number; end: number }[] = [];
  let text = '',
    node: Node | null;
  while ((node = walker.nextNode())) {
    if (node.parentElement?.closest('.verse-end')) continue;
    const start = text.length;
    text += node.textContent ?? '';
    nodes.push({ node: node as Text, start, end: text.length });
  }
  const words = [...text.matchAll(/\S+/gu)];
  if (!words.length || !nodes.length) return [];
  return Array.from({ length: count }, (_, part) => {
    const start = words[Math.floor((part * words.length) / count)].index!;
    const endWord = words[Math.max(0, Math.ceil(((part + 1) * words.length) / count) - 1)];
    const end = endWord.index! + endWord[0].length;
    const a = nodes.find((item) => item.end > start)!;
    const b = nodes.find((item) => item.end >= end)!;
    const range = document.createRange();
    range.setStart(a.node, start - a.start);
    range.setEnd(b.node, end - b.start);
    return range;
  });
}
export function visibleFraction(
  rects: DOMRect[],
  bounds: { top: number; bottom: number; left: number; right: number },
) {
  let total = 0,
    visible = 0;
  for (const rect of rects) {
    total += rect.width * rect.height;
    visible +=
      Math.max(0, Math.min(rect.right, bounds.right) - Math.max(rect.left, bounds.left)) *
      Math.max(0, Math.min(rect.bottom, bounds.bottom) - Math.max(rect.top, bounds.top));
  }
  return total > 0 ? visible / total : 0;
}
