export function arabicWords(text: string) {
  return text
    .normalize('NFKD')
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[ؤئ]/g, 'ء')
    .replace(/[^\u0621-\u063a\u0641-\u064a\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}
function similar(a: string, b: string) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 3) return false;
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
  return 1 - previous[b.length] / Math.max(a.length, b.length) >= 0.5;
}
export function voiceMatches(spoken: string, expected: string) {
  const actual = arabicWords(spoken).slice(-220),
    target = arabicWords(expected);
  if (!target.length || !actual.length) return false;
  if (target.length === 1) return actual.length === 1 && actual[0] === target[0];
  let previous = new Array<number>(actual.length + 1).fill(0);
  for (const word of target) {
    const row = [0];
    for (let j = 1; j <= actual.length; j++)
      row[j] = similar(word, actual[j - 1])
        ? previous[j - 1] + 1
        : Math.max(previous[j], row[j - 1]);
    previous = row;
  }
  const minimum =
    target.length <= 2
      ? target.length
      : target.length === 3
        ? 2
        : Math.max(3, Math.ceil(target.length * 0.55));
  return previous[actual.length] >= minimum;
}
