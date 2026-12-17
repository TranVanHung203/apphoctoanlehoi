import type { VoiceClip } from '../game/voiceData';

export type SfxType = 'pickup' | 'place' | 'success' | 'tryagain' | 'throw' | 'lid' | 'applause';

export const TTS_API_URL = 'https://tranvanhung203-edge-tts-api.hf.space/tts';

export const TTS_VOICE_CONFIG = {
  provider: 'zerotts',
  voice_id: 'hamy',
  format: 'mp3',
} as const;

export function buildTtsPayload(text: string) {
  return {
    text,
    provider: TTS_VOICE_CONFIG.provider,
    voice_id: TTS_VOICE_CONFIG.voice_id,
    format: TTS_VOICE_CONFIG.format,
  };
}

let audioCtx: AudioContext | null = null;
let globalMuted = false;
let activeAudio: HTMLAudioElement | null = null;
let activePlayingListener: ((playing: boolean) => void) | null = null;
let ambientWanted = true;
let ambientTimer: number | null = null;
let ambientNoteIndex = 0;

const audioUrlCache = new Map<string, string>();
const inFlightFetches = new Map<string, Promise<string | null>>();

// Soft Northwest pentatonic folk motif (D4-E4-G4-A4-B4-D5)
const AMBIENT_NOTES = [293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 493.88, 440.0, 392.0, 329.63, 293.66];

function scheduleNextAmbientNote(): void {
  if (typeof window === 'undefined' || !ambientWanted || globalMuted) return;
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') return;

  const freq = AMBIENT_NOTES[ambientNoteIndex % AMBIENT_NOTES.length];
  ambientNoteIndex += 1;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.014, now + 0.14);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 1.1);
}

export function setAmbientMusicActive(active: boolean): void {
  ambientWanted = active;
  if (typeof window === 'undefined') return;
  if (!active || globalMuted) {
    if (ambientTimer !== null) {
      window.clearInterval(ambientTimer);
      ambientTimer = null;
    }
    return;
  }
  if (ambientTimer === null) {
    scheduleNextAmbientNote();
    ambientTimer = window.setInterval(scheduleNextAmbientNote, 920);
  }
}

export function setVoiceMuted(muted: boolean): void {
  globalMuted = muted;
  if (activeAudio) {
    activeAudio.muted = muted;
  }
  if (muted) {
    activePlayingListener?.(false);
    if (typeof window !== 'undefined' && ambientTimer !== null) {
      window.clearInterval(ambientTimer);
      ambientTimer = null;
    }
  } else {
    if (activeAudio && !activeAudio.paused && !activeAudio.ended) {
      activePlayingListener?.(true);
    }
    if (ambientWanted && typeof window !== 'undefined' && ambientTimer === null) {
      scheduleNextAmbientNote();
      ambientTimer = window.setInterval(scheduleNextAmbientNote, 920);
    }
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSfx(type: SfxType): void {
  if (globalMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  if (type === 'pickup') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.08);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  } else if (type === 'place') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.09);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  } else if (type === 'lid') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.12);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  } else if (type === 'throw') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.22);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  } else if (type === 'tryagain') {
    const notes = [360, 310];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.07, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.13);
    });
  } else if (type === 'success') {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  } else if (type === 'applause') {
    const bufferSize = Math.floor(ctx.sampleRate * 0.055);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }

    const clapTimes = [0, 0.09, 0.17, 0.23, 0.31, 0.39, 0.47, 0.56, 0.65, 0.75, 0.86];
    clapTimes.forEach((offset, idx) => {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100 + (idx % 3) * 280;
      filter.Q.value = 1.2;
      const gain = ctx.createGain();
      const t = now + offset;
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t);
    });
  }
}

async function fetchClipAudioUrl(text: string): Promise<string | null> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return null;

  const cached = audioUrlCache.get(text);
  if (cached) return cached;

  const existing = inFlightFetches.get(text);
  if (existing) return existing;

  const promise = (async () => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 14000);
    try {
      const res = await fetch(TTS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildTtsPayload(text)),
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const blob = await res.blob();
      if (!blob || blob.size === 0) return null;
      const objectUrl = URL.createObjectURL(blob);
      audioUrlCache.set(text, objectUrl);
      return objectUrl;
    } catch {
      return null;
    } finally {
      window.clearTimeout(timeoutId);
      inFlightFetches.delete(text);
    }
  })();

  inFlightFetches.set(text, promise);
  return promise;
}

function pickVietnameseFemaleVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const viVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('vi'));
  if (viVoices.length === 0) return null;

  const preferred = viVoices.find((v) =>
    /google|linh|hoaimy|female|nu|nữ|mai|lan|chi/i.test(v.name),
  );
  return preferred ?? viVoices[0];
}

export interface SpeakSequenceHandle {
  cancel: () => void;
}

export function speakClips(
  clips: VoiceClip[],
  options: {
    muted?: boolean;
    onClipStart?: (clip: VoiceClip, index: number) => void;
    onTimedCueChange?: (cue: VoiceClip['highlightCue'] | null) => void;
    onPlayingChange?: (playing: boolean) => void;
    onComplete?: () => void;
  } = {},
): SpeakSequenceHandle {
  let cancelled = false;
  let fallbackTimer: number | null = null;
  let timedCueTimers: number[] = [];
  let localAudio: HTMLAudioElement | null = null;

  const clearTimedCueTimers = () => {
    timedCueTimers.forEach((id) => window.clearTimeout(id));
    timedCueTimers = [];
    options.onTimedCueChange?.(null);
  };

  const scheduleTimedCue = (clip: VoiceClip, durationMs: number) => {
    timedCueTimers.forEach((id) => window.clearTimeout(id));
    timedCueTimers = [];
    if (cancelled) return;

    const segments = clip.timedCues?.length
      ? clip.timedCues
      : clip.timedCue
        ? [clip.timedCue]
        : [];

    if (segments.length === 0) {
      options.onTimedCueChange?.(null);
      return;
    }

    if (segments[0].startRatio > 0) {
      options.onTimedCueChange?.(null);
    }

    segments.forEach((seg, idx) => {
      const startMs =
        seg.startRatio <= 0 ? 0 : Math.max(40, Math.round(durationMs * seg.startRatio));
      const nextSeg = segments[idx + 1];
      const hasAdjacentNext =
        nextSeg !== undefined && Math.abs(nextSeg.startRatio - seg.endRatio) < 0.005;

      if (startMs === 0) {
        options.onTimedCueChange?.(seg.cue);
      } else {
        const startId = window.setTimeout(() => {
          if (!cancelled) options.onTimedCueChange?.(seg.cue);
        }, startMs);
        timedCueTimers.push(startId);
      }

      if (!hasAdjacentNext) {
        const endMs = Math.max(startMs + 180, Math.round(durationMs * seg.endRatio));
        const endId = window.setTimeout(() => {
          if (!cancelled) options.onTimedCueChange?.(null);
        }, endMs);
        timedCueTimers.push(endId);
      }
    });
  };

  const setPlaying = (playing: boolean) => {
    if (cancelled && playing) return;
    options.onPlayingChange?.(playing && !globalMuted && !options.muted);
  };

  activePlayingListener = (playing) => {
    if (!cancelled) {
      options.onPlayingChange?.(playing);
    }
  };

  const stopLocalAudio = () => {
    setPlaying(false);
    if (localAudio) {
      localAudio.onended = null;
      localAudio.onerror = null;
      localAudio.onloadedmetadata = null;
      try {
        localAudio.pause();
      } catch {
        // ignore pause errors
      }
      if (activeAudio === localAudio) {
        activeAudio = null;
      }
      localAudio = null;
    }
  };

  const cleanup = () => {
    cancelled = true;
    activePlayingListener = null;
    clearTimedCueTimers();
    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    stopLocalAudio();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech cancel error
      }
    }
  };

  if (clips.length === 0) {
    options.onPlayingChange?.(false);
    options.onComplete?.();
    return { cancel: cleanup };
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }

  let index = 0;

  const speakWithBrowserFallback = (
    clip: VoiceClip,
    approxMs: number,
    onDone: () => void,
  ) => {
    if (cancelled) return;
    const canWebSpeech =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined';

    if (!canWebSpeech) {
      setPlaying(false);
      scheduleTimedCue(clip, approxMs);
      fallbackTimer = window.setTimeout(onDone, approxMs);
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(clip.text);
      utterance.lang = 'vi-VN';
      utterance.rate = 0.92;
      utterance.pitch = 1.06;
      const voice = pickVietnameseFemaleVoice();
      if (voice) {
        utterance.voice = voice;
      }

      utterance.onstart = () => {
        if (!cancelled) {
          setPlaying(true);
          scheduleTimedCue(clip, approxMs);
        }
      };
      utterance.onend = () => {
        setPlaying(false);
        onDone();
      };
      utterance.onerror = () => {
        setPlaying(false);
        if (cancelled) return;
        if (fallbackTimer !== null) {
          window.clearTimeout(fallbackTimer);
        }
        scheduleTimedCue(clip, approxMs);
        fallbackTimer = window.setTimeout(onDone, approxMs);
      };

      fallbackTimer = window.setTimeout(() => {
        setPlaying(false);
        onDone();
      }, approxMs + 1600);
      window.speechSynthesis.speak(utterance);
    } catch {
      setPlaying(false);
      scheduleTimedCue(clip, approxMs);
      fallbackTimer = window.setTimeout(onDone, approxMs);
    }
  };

  const runNext = async () => {
    if (cancelled) return;
    if (index >= clips.length) {
      setPlaying(false);
      clearTimedCueTimers();
      activePlayingListener = null;
      options.onComplete?.();
      return;
    }

    const clip = clips[index];
    options.onClipStart?.(clip, index);

    const wordCount = clip.text.split(/\s+/).length;
    const approxMs = Math.max(1600, Math.min(7200, wordCount * 240));

    let finished = false;
    const advance = () => {
      if (finished || cancelled) return;
      finished = true;
      clearTimedCueTimers();
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      stopLocalAudio();
      index += 1;
      if (index < clips.length) {
        fallbackTimer = window.setTimeout(() => {
          void runNext();
        }, 260);
      } else {
        void runNext();
      }
    };

    if (options.muted || globalMuted) {
      setPlaying(false);
      scheduleTimedCue(clip, approxMs);
      fallbackTimer = window.setTimeout(advance, approxMs);
      return;
    }

    if (index + 1 < clips.length) {
      void fetchClipAudioUrl(clips[index + 1].text);
    }

    setPlaying(false);
    const audioUrl = await fetchClipAudioUrl(clip.text);
    if (cancelled || finished) return;

    if (!audioUrl) {
      speakWithBrowserFallback(clip, approxMs, advance);
      return;
    }

    try {
      const audio = new Audio(audioUrl);
      audio.muted = globalMuted || Boolean(options.muted);
      localAudio = audio;
      activeAudio = audio;

      const scheduleSafetyTimer = () => {
        if (finished || cancelled) return;
        if (fallbackTimer !== null) {
          window.clearTimeout(fallbackTimer);
        }
        const durationMs =
          Number.isFinite(audio.duration) && audio.duration > 0
            ? Math.ceil(audio.duration * 1000)
            : approxMs;
        scheduleTimedCue(clip, durationMs);
        fallbackTimer = window.setTimeout(advance, durationMs + 1800);
      };

      audio.onloadedmetadata = scheduleSafetyTimer;
      audio.onended = advance;
      audio.onerror = () => {
        if (finished || cancelled) return;
        stopLocalAudio();
        if (fallbackTimer !== null) {
          window.clearTimeout(fallbackTimer);
        }
        scheduleTimedCue(clip, approxMs);
        fallbackTimer = window.setTimeout(advance, approxMs);
      };

      scheduleSafetyTimer();
      await audio.play();
      if (!cancelled && !finished) {
        setPlaying(true);
      }
    } catch {
      if (finished || cancelled) return;
      stopLocalAudio();
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
      }
      scheduleTimedCue(clip, approxMs);
      fallbackTimer = window.setTimeout(advance, approxMs);
    }
  };

  void runNext();

  return { cancel: cleanup };
}
