import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { duaTheme, type Dua } from '../src/features/discover/dua-themes';

test('every prayer has a relevant, locally available 2.5D clip and HD poster', () => {
  const doas: Dua[] = JSON.parse(readFileSync('public/data/doas.json', 'utf8'));
  assert.equal(doas.length, 227);
  for (const doa of doas) {
    const theme = duaTheme(doa);
    assert.ok(existsSync(`public/assets/dua-clips-action/${theme}.mp4`), `${doa.id}: ${theme}`);
    const poster = readFileSync(`public/assets/dua-clips-action/${theme}.png`);
    assert.equal(poster.readUInt32BE(16), 1280);
    assert.equal(poster.readUInt32BE(20), 880);
  }
  for (const [id, theme] of [
    [1, 'sleep'],
    [6, 'wake'],
    [8, 'bathroom'],
    [14, 'undress'],
    [10, 'wash'],
    [20, 'rain'],
    [29, 'farewell'],
    [31, 'condolence'],
    [32, 'burial'],
    [34, 'memorial'],
    [48, 'travel'],
    [95, 'learning'],
    [128, 'home'],
    [135, 'food'],
    [138, 'milk'],
    [141, 'fasting'],
    [146, 'livestock'],
    [189, 'sneeze'],
    [204, 'dhikr'],
    [222, 'prostration'],
    [223, 'prayer'],
  ] as const)
    assert.equal(duaTheme(doas.find((doa) => doa.id === id)!), theme);
  const manifest = JSON.parse(readFileSync('public/assets/dua-clips-action/manifest.json', 'utf8'));
  assert.equal(manifest.style, '2.5d');
  assert.equal(manifest.themes.length, 37);
  assert.equal(manifest.width, 1280);
  assert.equal(manifest.height, 880);
  assert.equal(manifest.duration, 8);
  assert.equal(manifest.fps, 24);
});
