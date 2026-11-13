export function arabicWords(text: string) {
  return text
    .normalize('NFKD')
    .replace(/\u0670/g, 'ا')
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[ؤئ]/g, 'ء')
    .replace(/للاه/g, 'لله')
    .replace(/[^\u0621-\u063a\u0641-\u064a\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}
function distance(a: string, b: string) {
  if (a === b) return 0;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++)
      row[j] = Math.min(
        row[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + Number(a[i - 1] !== b[j - 1]),
      );
    previous = row;
  }
  return previous[b.length];
}
const sameBoundary = (heard: string, expected: string) =>
  heard === expected ||
  (expected.length >= 4 &&
    Math.abs(heard.length - expected.length) <= 1 &&
    distance(heard, expected) <= 1);
export function matchVoiceReading(spoken: string, expected: string): string | null {
  const actual = arabicWords(spoken).slice(0, 1000),
    target = arabicWords(expected);
  if (!target.length || !actual.length) return null;
  const text = target.join('');
  const rest = (end: number) => {
    let offset = 0;
    return actual
      .map((word) => {
        const from = offset;
        offset += word.length;
        return offset <= end ? '' : word.slice(Math.max(0, end - from));
      })
      .filter(Boolean)
      .join(' ');
  };
  if (target.length === 1) return actual.join('') === text ? '' : null;
  const exact = actual.join('').indexOf(text);
  if (exact >= 0) return rest(exact + text.length);
  const allowance = Math.min(6, Math.floor(text.length * 0.12));
  // ASR may merge/split fast Arabic words. Require both boundaries and near-complete text.
  for (let start = 0; start < actual.length; start++) {
    let candidate = '';
    for (let end = start; end < actual.length; end++) {
      candidate += actual[end];
      if (candidate.length > text.length + allowance) break;
      if (candidate.length < text.length - allowance) continue;
      if (!(candidate.startsWith(target[0]) || sameBoundary(actual[start], target[0]))) continue;
      const last = target.at(-1)!;
      if (!(candidate.endsWith(last) || sameBoundary(actual[end], last))) continue;
      if (distance(candidate, text) <= allowance) return actual.slice(end + 1).join(' ');
    }
  }
  return null;
}
export function voiceMatches(spoken: string, expected: string) {
  return matchVoiceReading(spoken, expected) !== null;
}
