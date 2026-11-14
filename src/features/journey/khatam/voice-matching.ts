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
const latinWords = (text: string) =>
  text
    .replace(/<[^>]*>/g, ' ')
    .replace(/\([^)]*\)/g, '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
const letterNames: Record<string, { latin: string[]; spoken: string }> = {
  ا: { latin: ['alif'], spoken: 'الف' },
  ل: { latin: ['lam'], spoken: 'لام' },
  م: { latin: ['mim'], spoken: 'ميم' },
  ص: { latin: ['sad'], spoken: 'صاد' },
  ر: { latin: ['ra'], spoken: 'را' },
  ك: { latin: ['kaf'], spoken: 'كاف' },
  ه: { latin: ['ha'], spoken: 'ها' },
  ي: { latin: ['ya'], spoken: 'يا' },
  ع: { latin: ['ain', 'ayin'], spoken: 'عين' },
  ط: { latin: ['ta'], spoken: 'طا' },
  س: { latin: ['sin', 'sim'], spoken: 'سين' },
  ح: { latin: ['ha'], spoken: 'حا' },
  ق: { latin: ['qaf'], spoken: 'قاف' },
  ن: { latin: ['nun'], spoken: 'نون' },
};
export function matchVoiceReading(
  spoken: string,
  expected: string,
  latin = '',
  interim = false,
): string | null {
  const latinSpeech = /[a-z]/i.test(spoken) && !/[\u0621-\u064a]/u.test(spoken);
  let actual = (latinSpeech ? latinWords(spoken) : arabicWords(spoken)).slice(0, 1000),
    target = latinSpeech && latin ? latinWords(latin) : arabicWords(expected);
  if (!latinSpeech && latin) {
    const opening = arabicWords(expected.replace(/\u0670/g, ''))[0] ?? '';
    const names = [...opening].map((letter) => letterNames[letter]);
    const reference = latinWords(latin).flatMap((word) =>
      word === 'taha' ? ['ta', 'ha'] : [word],
    );
    if (
      opening &&
      names.every((name, index) => name?.latin.includes(reference[index])) &&
      (names.length === 1 || names.length <= reference.length)
    ) {
      const pronunciation = names.map((name) => name.spoken);
      target = [...pronunciation, ...target.slice(1)];
      actual = actual.flatMap((word) =>
        word === opening
          ? pronunciation
          : [word.replace(/^(راء|هاء|ياء|طاء|حاء)$/u, (name) => name.slice(0, -1))],
      );
    }
  }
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
  if (target.length === 1) {
    for (let start = 0; start < actual.length; start++) {
      let candidate = '';
      for (let end = start; end < actual.length && candidate.length < text.length; end++) {
        candidate += actual[end];
        if (candidate === text) return actual.slice(end + 1).join(' ');
      }
    }
    return null;
  }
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
      if (!(candidate.endsWith(last) || (!interim && sameBoundary(actual[end], last)))) continue;
      if (distance(candidate, text) <= allowance) return actual.slice(end + 1).join(' ');
    }
  }
  return null;
}
export function voiceMatches(spoken: string, expected: string, latin = '') {
  return matchVoiceReading(spoken, expected, latin) !== null;
}
