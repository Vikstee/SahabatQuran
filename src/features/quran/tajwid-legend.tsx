'use client';
import { useState } from 'react';
import { tajwidGroups, tajwidRules, type TajwidGroup, type TajwidRule } from './tajwid';

export default function TajwidLegend({ rule }: { rule: TajwidRule | '' }) {
  const [group, setGroup] = useState<TajwidGroup>(rule ? tajwidRules[rule].group : 'mad');
  return (
    <section className="tajwid-legend" aria-label="Panduan warna tajwid">
      <p>Pilih warna untuk mempelajari hukumnya. Satu warna dapat mewakili beberapa hukum.</p>
      <div className="tajwid-color-key" role="group" aria-label="Arti warna tajwid">
        {Object.entries(tajwidGroups).map(([key, item]) => (
          <button
            type="button"
            key={key}
            className={`tajwid-${key}`}
            aria-pressed={group === key}
            aria-controls="tajwid-rule-guide"
            onClick={() => setGroup(key as TajwidGroup)}
          >
            <i aria-hidden="true" />
            <span>
              {item.label}
              <small>{item.color}</small>
            </span>
          </button>
        ))}
      </div>
      <dl id="tajwid-rule-guide" className="tajwid-rule-guide" aria-live="polite">
        {Object.entries(tajwidRules)
          .filter(([, item]) => item.group === group)
          .map(([key, item]) => (
            <div key={key}>
              <dt className={`tajwid-${group}`}>{item.label}</dt>
              <dd>{item.description}</dd>
            </div>
          ))}
      </dl>
      <a href="https://alquran.cloud/tajweed-guide" target="_blank" rel="noreferrer">
        Panduan sumber: Al Quran Cloud
      </a>
    </section>
  );
}
