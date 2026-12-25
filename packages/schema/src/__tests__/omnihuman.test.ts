// Copyright 2026 Vantly UGC contributors. Apache-2.0 license.

/**
 * omnihuman-1.5 on the loose generate_video surface: one photo + one voice
 * track, the clip as long as the audio, billed on the MEASURED audio length,
 * never an automatic pick.
 */

import { describe, it, expect } from 'vitest';
import { GenerateVideoSchema, pickAuto, quoteAny } from '../v2/generate.js';
import { V2_MODELS } from '../v2/models.js';

const PHOTO = 'https://cdn.example.com/presenter.png';
const VOICE = 'https://cdn.example.com/line.mp3';
const base = { model: 'omnihuman-1.5', prompt: 'He speaks warmly to the camera.', refs: [PHOTO], audio_refs: [VOICE], seconds: 6 };

describe('omnihuman-1.5', () => {
  it('is live and standard tier (not a Pro Plus perk)', () => {
    expect(V2_MODELS['omnihuman-1.5'].status).toBe('live');
    expect(V2_MODELS['omnihuman-1.5'].tier).toBe('standard');
  });

  it('accepts a photo and a voice track, aspect left out', () => {
    expect(GenerateVideoSchema.safeParse(base).success).toBe(true);
  });

  it('refuses a fixed aspect, a second photo, audio alone and anything over 35 s', () => {
    expect(GenerateVideoSchema.safeParse({ ...base, aspect: '16:9' }).success).toBe(false);
    expect(GenerateVideoSchema.safeParse({ ...base, refs: [PHOTO, PHOTO] }).success).toBe(false);
    expect(GenerateVideoSchema.safeParse({ ...base, refs: [] }).success).toBe(false);
    expect(GenerateVideoSchema.safeParse({ ...base, seconds: 36 }).success).toBe(false);
  });

  it('bills the measured audio, never less than asked', () => {
    const asked = quoteAny('video', { ...base, seconds: 4 }, {}, { inputAudioSeconds: 12.2 });
    expect(asked.ok && asked.quote.credits).toBe(13 * 60);
    const longer = quoteAny('video', { ...base, seconds: 20 }, {}, { inputAudioSeconds: 5 });
    expect(longer.ok && longer.quote.credits).toBe(20 * 60);
  });

  it('is never picked by auto, even with the best scores', () => {
    const stats = { 'omnihuman-1.5': { runs: 50, failed: 0, scored: 50, avg_auto_score: 0.99 } } as never;
    expect(pickAuto('video', stats, 'reference').model).not.toBe('omnihuman-1.5');
  });
});
