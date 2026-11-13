import { test } from 'node:test';
import assert from 'node:assert/strict';
import { audioCursor, parseAudioTiming } from '../src/features/quran/audio-timing';

const response = () => ({
  audio_file: {
    chapter_id: 1,
    audio_url: 'https://download.quranicaudio.com/test.mp3',
    timestamps: [
      {
        verse_key: '1:1',
        timestamp_from: 0,
        timestamp_to: 5000,
        segments: [[1, 0, 800], [2, 900, 1900], [1], [3, 2000, 4000], [0, 0, 100]],
      },
      {
        verse_key: '1:2',
        timestamp_from: 5000,
        timestamp_to: 10000,
        segments: [
          [1, 5000, 6000],
          [2, 6100, 9000],
        ],
      },
    ],
  },
});
test('recitation timings use exact verse and word intervals, including seeking and pauses', () => {
  const timing = parseAudioTiming(response(), 1, 2);
  assert.equal(timing.verses[0].words.length, 3);
  assert.deepEqual(audioCursor(timing, 0.5), {
    ayah: 1,
    word: 1,
    wordCount: 3,
    progress: 0.625,
    completed: 0,
  });
  assert.deepEqual(audioCursor(timing, 0.85), {
    ayah: 1,
    word: null,
    wordCount: 3,
    progress: 0,
    completed: 1,
  });
  assert.deepEqual(audioCursor(timing, 6.5), {
    ayah: 2,
    word: 2,
    wordCount: 2,
    progress: 400 / 2900,
    completed: 1,
  });
  assert.equal(audioCursor(timing, 10), null);
  assert.equal(audioCursor(timing, -1), null);
});
test('mismatched, incomplete or unsafe recitation metadata is refused', () => {
  assert.throws(() => parseAudioTiming(response(), 2, 2));
  assert.throws(() => parseAudioTiming(response(), 1, 3));
  const unsafe = response();
  unsafe.audio_file.audio_url = 'https://example.com/audio.mp3';
  assert.throws(() => parseAudioTiming(unsafe, 1, 2));
  const invalid = response();
  invalid.audio_file.timestamps[0].timestamp_to = -1;
  assert.throws(() => parseAudioTiming(invalid, 1, 2));
});
