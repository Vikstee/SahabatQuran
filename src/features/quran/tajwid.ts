// Identifiers follow Al Quran Cloud's quran-tajweed edition and official parser documentation.
export const tajwidRules = {
  h: { label: 'Hamzah wasal', group: 'silent' },
  s: { label: 'Huruf tidak dibaca', group: 'silent' },
  l: { label: 'Lam syamsiyah', group: 'silent' },
  n: { label: 'Mad 2 harakat', group: 'mad' },
  p: { label: 'Mad 2, 4, atau 6 harakat', group: 'mad' },
  m: { label: 'Mad 6 harakat', group: 'mad' },
  o: { label: 'Mad 4–5 harakat', group: 'mad' },
  q: { label: 'Qalqalah', group: 'qalqalah' },
  c: { label: 'Ikhfa syafawi', group: 'ikhfa' },
  f: { label: 'Ikhfa', group: 'ikhfa' },
  w: { label: 'Idgam mimi', group: 'idgham' },
  i: { label: 'Iqlab', group: 'iqlab' },
  a: { label: 'Idgam dengan gunnah', group: 'idgham' },
  u: { label: 'Idgam tanpa gunnah', group: 'idgham' },
  d: { label: 'Idgam mutajanisain', group: 'idgham' },
  b: { label: 'Idgam mutaqaribain', group: 'idgham' },
  g: { label: 'Gunnah', group: 'ghunnah' },
} as const;
export type TajwidRule = keyof typeof tajwidRules;
export type TajwidSegment = { text: string; rule?: TajwidRule };
export type TajwidSurah = { number: number; verses: Record<string, TajwidSegment[] | null> };
export type TajwidIndex = {
  source: string;
  missing: string[];
  surahs: Record<string, Partial<Record<TajwidRule, number>>>;
};

export function parseTajwid(text: string): TajwidSegment[] {
  const segments: TajwidSegment[] = [];
  const stack: TajwidRule[] = [];
  for (let i = 0; i < text.length;) {
    if (text[i] === '[') {
      const tag = /^\[([a-z])(?::\d+)?\[/.exec(text.slice(i));
      if (!tag || !Object.hasOwn(tajwidRules, tag[1]) || stack.length >= 8)
        throw new Error('Invalid tajwid annotation');
      stack.push(tag[1] as TajwidRule);
      i += tag[0].length;
    } else if (text[i] === ']') {
      if (!stack.length) throw new Error('Unbalanced tajwid annotation');
      stack.pop();
      i++;
    } else {
      const rule = stack.at(-1),
        last = segments.at(-1);
      if (last && last.rule === rule) last.text += text[i];
      else segments.push({ text: text[i], ...(rule ? { rule } : {}) });
      i++;
    }
  }
  if (stack.length) throw new Error('Unclosed tajwid annotation');
  return segments;
}
