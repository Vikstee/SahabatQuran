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
function similar(a: string, b: string) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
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
  return previous[b.length] <= 1;
}
export function voiceMatches(spoken: string, expected: string) {
  const actual = arabicWords(spoken).slice(-220),
    target = arabicWords(expected);
  if (!target.length || !actual.length) return false;
  if (target.length === 1) return actual.length === 1 && actual[0] === target[0];
  // Require every word in order; only small ASR spelling errors remain acceptable.
  for (let start = 0; start <= actual.length - target.length; start++) {
    let typos = 0;
    if (
      target.every((word, index) => {
        const heard = actual[start + index];
        if (heard === word) return true;
        return similar(word, heard) && ++typos <= Math.max(1, Math.floor(target.length * 0.2));
      })
    )
      return true;
  }
  return false;
}
