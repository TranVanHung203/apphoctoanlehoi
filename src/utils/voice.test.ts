import test from 'node:test';
import assert from 'node:assert/strict';
import { TTS_API_URL, TTS_VOICE_CONFIG, buildTtsPayload } from './voice';

test('TTS configuration targets tranvanhung203 edge-tts-api with ZeroTTS hamy mp3', () => {
  assert.equal(TTS_API_URL, 'https://tranvanhung203-edge-tts-api.hf.space/tts');
  assert.deepEqual(TTS_VOICE_CONFIG, {
    provider: 'zerotts',
    voice_id: 'hamy',
    format: 'mp3',
  });

  const payload = buildTtsPayload('Xin chào các bạn, mình là Cơ!');
  assert.deepEqual(payload, {
    text: 'Xin chào các bạn, mình là Cơ!',
    provider: 'zerotts',
    voice_id: 'hamy',
    format: 'mp3',
  });
});
