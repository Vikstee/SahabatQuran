// Identifiers follow Al Quran Cloud's quran-tajweed edition and official parser documentation.
export const tajwidRules = {
  h: {
    label: 'Hamzah wasal',
    group: 'silent',
    description: 'Tidak dibunyikan saat bacaan disambung; dibaca saat memulai.',
  },
  s: {
    label: 'Huruf tidak dibaca',
    group: 'silent',
    description: 'Huruf yang ditandai dilewati dalam bacaan.',
  },
  l: {
    label: 'Lam syamsiyah',
    group: 'silent',
    description: 'Bunyi lam dilebur ke huruf sesudahnya.',
  },
  n: { label: 'Mad 2 harakat', group: 'mad', description: 'Panjangkan bunyi selama 2 harakat.' },
  p: {
    label: 'Mad 2, 4, atau 6 harakat',
    group: 'mad',
    description: 'Panjang bacaan boleh 2, 4, atau 6 harakat sesuai kaidahnya.',
  },
  m: { label: 'Mad 6 harakat', group: 'mad', description: 'Panjangkan bunyi selama 6 harakat.' },
  o: {
    label: 'Mad 4–5 harakat',
    group: 'mad',
    description: 'Panjangkan bunyi selama 4–5 harakat.',
  },
  q: {
    label: 'Qalqalah',
    group: 'qalqalah',
    description: 'Pantulkan bunyi huruf qalqalah ketika sukun.',
  },
  c: {
    label: 'Ikhfa syafawi',
    group: 'ikhfa',
    description: 'Samarkan mim sukun ketika bertemu ba, disertai dengung.',
  },
  f: {
    label: 'Ikhfa',
    group: 'ikhfa',
    description: 'Samarkan nun sukun atau tanwin ketika bertemu huruf ikhfa, disertai dengung.',
  },
  w: {
    label: 'Idgam mimi',
    group: 'idgham',
    description: 'Leburkan mim sukun ke mim berikutnya, disertai dengung.',
  },
  i: {
    label: 'Iqlab',
    group: 'iqlab',
    description:
      'Ubah bunyi nun sukun atau tanwin menjadi mim ketika bertemu ba, disertai dengung.',
  },
  a: {
    label: 'Idgam dengan gunnah',
    group: 'idgham',
    description: 'Leburkan bunyi nun sukun atau tanwin ke huruf berikutnya dengan dengung.',
  },
  u: {
    label: 'Idgam tanpa gunnah',
    group: 'idgham',
    description: 'Leburkan bunyi nun sukun atau tanwin ke lam atau ra tanpa dengung.',
  },
  d: {
    label: 'Idgam mutajanisain',
    group: 'idgham',
    description: 'Leburkan huruf yang makhrajnya sama, tetapi sifatnya berbeda.',
  },
  b: {
    label: 'Idgam mutaqaribain',
    group: 'idgham',
    description: 'Leburkan huruf yang makhrajnya berdekatan.',
  },
  g: { label: 'Gunnah', group: 'ghunnah', description: 'Tahan bunyi dengung selama 2 harakat.' },
} as const;
export const tajwidGroups = {
  mad: { label: 'Mad', color: 'Biru' },
  qalqalah: { label: 'Qalqalah', color: 'Merah' },
  ikhfa: { label: 'Ikhfa', color: 'Ungu' },
  idgham: { label: 'Idgam', color: 'Hijau' },
  iqlab: { label: 'Iqlab', color: 'Toska' },
  ghunnah: { label: 'Gunnah', color: 'Jingga' },
  silent: { label: 'Huruf dilewati', color: 'Abu-abu' },
} as const;
export type TajwidGroup = keyof typeof tajwidGroups;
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
