// omnihuman-1.5 on generate_video: EvoLink's spec is {image_urls[1], audio_url, prompt?, seed?}
// — no duration, aspect, quality or generate_audio (the clip is as long as the audio).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildVideoBody, resolveVideoModel } from '../src/v2/generate-pipeline.js';

const p = { model: 'omnihuman-1.5', prompt: ' He speaks to the camera. ', refs: ['https://x/p.png'], audio_refs: ['https://x/a.mp3'], seconds: 6, aspect: 'adaptive', quality: '720p' };

test('omnihuman resolves to its one provider cell', () => {
  assert.equal(resolveVideoModel('omnihuman-1.5', 'reference'), 'omnihuman-1.5');
  assert.throws(() => resolveVideoModel('omnihuman-1.5', 'text'));
});

test('omnihuman body is photo + audio_url + prompt only', () => {
  assert.deepEqual(buildVideoBody(p), { image_urls: ['https://x/p.png'], audio_url: 'https://x/a.mp3', prompt: 'He speaks to the camera.' });
  assert.deepEqual(buildVideoBody({ ...p, prompt: '', seed: 7 }), { image_urls: ['https://x/p.png'], audio_url: 'https://x/a.mp3', seed: 7 });
});

test('omnihuman without a photo or a voice track is refused before EvoLink', () => {
  assert.throws(() => buildVideoBody({ ...p, audio_refs: [] }), /one photo in refs and one audio file/);
  assert.throws(() => buildVideoBody({ ...p, refs: [] }), /one photo in refs and one audio file/);
});

test('seedance bodies are unchanged', () => {
  const b = buildVideoBody({ model: 'seedance-2.0', prompt: 'x', refs: ['https://x/p.png'], audio_refs: ['https://x/a.mp3'], seconds: 5 });
  assert.equal(b.duration, 5);
  assert.deepEqual(b.audio_urls, ['https://x/a.mp3']);
  assert.equal(b.audio_url, undefined);
});
