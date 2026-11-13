import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appFeatures, defaultHomeFeatures, validHomeFeatures } from '../src/lib/features';
import { freshData, validData } from '../src/lib/data';

test('the feature catalog has distinct icons and optional home shortcuts remain safe in backups', () => {
  assert.equal(new Set(appFeatures.map((feature) => feature.id)).size, appFeatures.length);
  assert.equal(new Set(appFeatures.map((feature) => feature.art)).size, appFeatures.length);
  assert.ok(validHomeFeatures(defaultHomeFeatures));
  assert.ok(validData(freshData()));
  assert.ok(validData({ ...freshData(), homeFeatures: ['doa', 'asisten', 'game'] }));
  for (const homeFeatures of [
    ['quran'],
    ['quran', 'quran', 'salat'],
    ['quran', 'salat', 'unknown'],
    null,
    'quran',
  ])
    assert.equal(validData({ ...freshData(), homeFeatures }), false);
});
