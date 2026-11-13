import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { filterStudies, studies } from '../src/features/discover/studies';

test('kajian videos have unique YouTube IDs, official attribution and matching thumbnails', () => {
  assert.ok(studies.length > 0);
  assert.equal(new Set(studies.map((video) => video.id)).size, studies.length);
  assert.equal(new Set(studies.map((video) => video.videoId)).size, studies.length);
  for (const video of studies) {
    assert.match(video.videoId, /^[\w-]{11}$/);
    assert.equal(video.channelUrl, 'https://www.youtube.com/@LajnahKemenag');
    assert.equal(new URL(video.thumbnail).hostname, 'i.ytimg.com');
    assert.ok(new URL(video.thumbnail).pathname.includes(video.videoId));
    assert.ok(video.title && video.category && video.channel);
    assert.ok(statSync(`public${video.poster}`).size > 1000);
  }
});
test('kajian search combines the selected theme and normalized query without unrelated matches', () => {
  assert.equal(filterStudies('  AR-RAHMAN  ')[0].id, 'ar-rahman');
  assert.equal(filterStudies('air', 'Semesta')[0].id, 'air');
  assert.equal(filterStudies('air', 'Tafsir surah').length, 0);
  assert.equal(filterStudies('tidak-ada-video-ini').length, 0);
  assert.equal(filterStudies('').length, studies.length);
});
