// WebAudio synthesis only: no audio files, nothing fetched. Every sound is a
// few oscillators and a short noise burst, built on the first user gesture
// (browsers block audio before one). Screenshot mode never starts audio.
import { MUSIC_BOX_BEAT, MUSIC_BOX_MELODY, MUSIC_BOX_REST_BEATS } from './melody.js';

let context = null;
let muted = false;
let ambientNodes = null;
// The music box: a timer that plays the tune one note at a time, and
// which note of the tune is playing now.
let musicTimer = null;
let musicIndex = 0;

function audio() {
  if (typeof window === 'undefined') return null;
  if (!context) {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
  }
  if (context.state === 'suspended') context.resume().catch(() => {});
  return context;
}

function tone({ frequency = 440, end = null, type = 'sine', at = 0, dur = 0.15, gain = 0.12 }) {
  const ctx = audio();
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, t0);
  if (end !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ at = 0, dur = 0.2, gain = 0.08, frequency = 1200 }) {
  const ctx = audio();
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + at;
  const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(t0);
}

export function createAudio() {
  return {
    unlock() {
      audio();
    },
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopAmbient();
      return muted;
    },
    click() {
      tone({ frequency: 660, end: 520, type: 'triangle', dur: 0.07, gain: 0.08 });
    },
    hover() {
      tone({ frequency: 880, dur: 0.04, gain: 0.03 });
    },
    pickup() {
      tone({ frequency: 523, dur: 0.12, gain: 0.1 });
      tone({ frequency: 659, at: 0.09, dur: 0.12, gain: 0.1 });
      tone({ frequency: 784, at: 0.18, dur: 0.2, gain: 0.1 });
    },
    locked() {
      tone({ frequency: 160, end: 110, type: 'square', dur: 0.16, gain: 0.06 });
      tone({ frequency: 120, at: 0.1, end: 90, type: 'square', dur: 0.14, gain: 0.05 });
    },
    door() {
      tone({ frequency: 220, end: 90, type: 'sawtooth', dur: 0.35, gain: 0.05 });
      noiseBurst({ dur: 0.25, gain: 0.05, frequency: 500 });
    },
    page() {
      noiseBurst({ dur: 0.18, gain: 0.06, frequency: 2400 });
      tone({ frequency: 392, at: 0.05, dur: 0.1, gain: 0.06 });
    },
    fanfare() {
      [523, 659, 784, 1047].forEach((f, i) => tone({ frequency: f, at: i * 0.13, dur: 0.28, gain: 0.1 }));
      tone({ frequency: 1319, at: 0.55, dur: 0.5, gain: 0.1 });
    },
    bell() {
      // A deep brass toll: a low sine with a bright strike, ringing out
      // long enough for the gulls to hear it too.
      tone({ frequency: 196, end: 185, type: 'sine', dur: 1.4, gain: 0.16 });
      tone({ frequency: 392, end: 370, type: 'triangle', dur: 0.9, gain: 0.07 });
      tone({ frequency: 587, dur: 0.5, gain: 0.04 });
      noiseBurst({ dur: 0.12, gain: 0.03, frequency: 2600 });
    },
    horn() {
      // A low ferry horn across the water: two long calls, the second
      // answering the first, with a warm triangle underneath.
      tone({ frequency: 110, end: 98, type: 'sawtooth', dur: 0.9, gain: 0.09 });
      tone({ frequency: 110, end: 98, type: 'sawtooth', at: 1.0, dur: 0.9, gain: 0.09 });
      tone({ frequency: 165, end: 147, type: 'triangle', at: 0.05, dur: 0.8, gain: 0.05 });
      tone({ frequency: 165, end: 147, type: 'triangle', at: 1.05, dur: 0.8, gain: 0.05 });
    },
    glass() {
      // A clear glass ping for the lens: a high sine with a soft shimmer,
      // ringing out long enough to feel like polished crystal.
      tone({ frequency: 1568, type: 'sine', dur: 0.7, gain: 0.07 });
      tone({ frequency: 2093, at: 0.06, type: 'sine', dur: 0.5, gain: 0.04 });
      tone({ frequency: 1046, at: 0.02, type: 'triangle', dur: 0.4, gain: 0.03 });
    },
    gull() {
      // A startled gull: two short descending cries as the flock scatters
      // off the cliff at the bell's toll.
      tone({ frequency: 1200, end: 800, type: 'sawtooth', dur: 0.12, gain: 0.04 });
      tone({ frequency: 1100, end: 700, type: 'sawtooth', at: 0.14, dur: 0.12, gain: 0.04 });
    },
    meow() {
      // A cat's greeting: up, then down, in one soft breath.
      tone({ frequency: 620, end: 980, type: 'sine', dur: 0.28, gain: 0.07 });
      tone({ frequency: 980, end: 540, type: 'sine', at: 0.26, dur: 0.3, gain: 0.06 });
    },
    purr() {
      // A low trill of short warm pulses, like a kettle on the boil.
      [0, 0.12, 0.24, 0.36, 0.48].forEach((at, i) => {
        tone({ frequency: 92 + (i % 2) * 6, type: 'triangle', at, dur: 0.1, gain: 0.055 });
      });
    },
    splash() {
      // A bucket drawn from a well: a soft splash and a low drop.
      noiseBurst({ dur: 0.4, gain: 0.07, frequency: 700 });
      tone({ frequency: 300, end: 120, type: 'sine', dur: 0.35, gain: 0.06 });
      tone({ frequency: 520, end: 260, type: 'sine', at: 0.08, dur: 0.2, gain: 0.03 });
    },
    startMusicBox() {
      // The music-box lullaby, one note at a time, on a timer: a soft
      // sine for the note, a faint octave above it for the shimmer, and
      // a breath of quiet before the tune plays again. It stops itself
      // when muted, and starts again when the game asks it to.
      if (musicTimer !== null || muted) return;
      musicIndex = 0;
      const playStep = () => {
        if (musicIndex >= MUSIC_BOX_MELODY.length) {
          musicIndex = 0;
          musicTimer = setTimeout(playStep, MUSIC_BOX_BEAT * MUSIC_BOX_REST_BEATS * 1000);
          return;
        }
        const [frequency, beats] = MUSIC_BOX_MELODY[musicIndex];
        musicIndex += 1;
        const dur = beats * MUSIC_BOX_BEAT;
        tone({ frequency, type: 'sine', dur: dur * 0.95, gain: 0.06 });
        tone({ frequency: frequency * 2, type: 'sine', at: 0.01, dur: dur * 0.5, gain: 0.018 });
        tone({ frequency: frequency * 3, type: 'sine', at: 0.02, dur: dur * 0.3, gain: 0.008 });
        musicTimer = setTimeout(playStep, dur * 1000);
      };
      playStep();
    },
    stopMusicBox() {
      if (musicTimer === null) return;
      clearTimeout(musicTimer);
      musicTimer = null;
    },
    startAmbient() {
      const ctx = audio();
      if (!ctx || muted || ambientNodes) return;
      try {
        const length = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let last = 0;
        for (let i = 0; i < length; i += 1) {
          last = (last + (Math.random() * 2 - 1) * 0.02) * 0.98;
          data[i] = last * 0.6;
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 420;
        const amp = ctx.createGain();
        amp.gain.value = 0.05;
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.12;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 0.025;
        lfo.connect(lfoGain).connect(amp.gain);
        source.connect(filter).connect(amp).connect(ctx.destination);
        source.start();
        lfo.start();
        ambientNodes = { source, lfo };
      } catch {
        ambientNodes = null;
      }
    },
    stopAmbient() {
      if (!ambientNodes) return;
      try {
        ambientNodes.source.stop();
        ambientNodes.lfo.stop();
      } catch {
        // Already stopped.
      }
      ambientNodes = null;
    },
  };
}
