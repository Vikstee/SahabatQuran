import { tajwidRules, type TajwidSegment } from './tajwid';

export default function ArabicText({
  text,
  segments,
}: {
  text: string;
  segments?: TajwidSegment[];
}) {
  const tokens: { space?: string; parts: TajwidSegment[] }[] = [];
  for (const segment of segments ?? [{ text }]) {
    for (const chunk of segment.text.split(/(\s+)/u).filter(Boolean)) {
      if (/^\s+$/u.test(chunk)) tokens.push({ space: chunk, parts: [] });
      else {
        let token = tokens.at(-1);
        if (!token || token.space) {
          token = { parts: [] };
          tokens.push(token);
        }
        token.parts.push({ text: chunk, rule: segment.rule });
      }
    }
  }
  let word = 0;
  return tokens.map((token, index) => {
    if (token.space) return token.space;
    const content = token.parts.map((part, partIndex) =>
      part.rule ? (
        <span
          key={partIndex}
          className={`tajwid-${tajwidRules[part.rule].group}`}
          data-tajwid={part.rule}
          title={`${tajwidRules[part.rule].label}: ${tajwidRules[part.rule].description}`}
        >
          {part.text}
        </span>
      ) : (
        part.text
      ),
    );
    return /[\u0621-\u064a\u0671]/u.test(token.parts.map((part) => part.text).join('')) ? (
      <span className="recitation-word" data-word={++word} key={index}>
        {content}
      </span>
    ) : (
      <span key={index}>{content}</span>
    );
  });
}
