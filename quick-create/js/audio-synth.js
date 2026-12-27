(function (global) {
  'use strict';

  const AdForge = (global.AdForge = global.AdForge || {});

  const TRACKS = {
    upbeat: {
      id: 'upbeat',
      label: 'Upbeat Pop',
      bpm: 120,
      chords: [
        [261.63, 329.63, 392.0],   // C
        [196.0, 246.94, 293.66],   // G
        [220.0, 261.63, 329.63],   // Am
        [174.61, 220.0, 261.63]    // F
      ],
      bass: [130.81, 98.0, 110.0, 87.31],
      synthType: 'triangle',
      energy: 0.9
    },
    lofi: {
      id: 'lofi',
      label: 'Chill Luxury',
      bpm: 92,
      chords: [
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [196.0, 246.94, 293.66, 392.0]   // G6
      ],
      bass: [110.0, 87.31, 130.81, 98.0],
      synthType: 'sine',
      energy: 0.55
    },
    tech: {
      id: 'tech',
      label: 'Tech Pulse',
      bpm: 124,
      chords: [
        [220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66],
        [174.61, 220.0, 261.63],
        [164.81, 246.94, 329.63]
      ],
      bass: [110.0, 98.0, 87.31, 82.41],
      synthType: 'sawtooth',
      energy: 0.85
    },
    warm: {
      id: 'warm',
      label: 'Warm Indie',
      bpm: 108,
      chords: [
        [293.66, 369.99, 440.0], // D
        [220.0, 277.18, 329.63], // A
        [246.94, 293.66, 369.99], // Bm
        [196.0, 246.94, 293.66]  // G
      ],
      bass: [146.83, 110.0, 123.47, 98.0],
      synthType: 'triangle',
      energy: 0.7
    },
    mute: {
      id: 'mute',
      label: 'No Music (Silent)',
      bpm: 112,
      chords: [],
      bass: [],
      synthType: 'sine',
      energy: 0
    }
  };

  class SoundtrackEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.mediaDest = null;
      this.timer = null;
      this.running = false;
      this.step = 0;
      this.track = TRACKS.upbeat;
    }

    ensureContext() {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.28;
        this.masterGain.connect(this.ctx.destination);
        if (typeof this.ctx.createMediaStreamDestination === 'function') {
          this.mediaDest = this.ctx.createMediaStreamDestination();
          this.masterGain.connect(this.mediaDest);
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    getAudioStream() {
      this.ensureContext();
      return this.mediaDest ? this.mediaDest.stream : null;
    }

    getTrack(vibeId) {
      return TRACKS[vibeId] || TRACKS.upbeat;
    }

    playKick(time, strength) {
      if (!this.ctx || strength <= 0) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.13);
      gain.gain.setValueAtTime(0.65 * strength, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + 0.17);
    }

    playHat(time, accent) {
      if (!this.ctx) return;
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.045);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6800;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(accent ? 0.16 : 0.08, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

      noise.connect(hp);
      hp.connect(gain);
      gain.connect(this.masterGain);
      noise.start(time);
    }

    playSnare(time, strength) {
      if (!this.ctx) return;
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.12);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.24 * strength, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterGain);
      src.start(time);
    }

    playChord(time, freqs, dur, type, volume) {
      if (!this.ctx || !freqs || !freqs.length) return;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = type === 'sawtooth' ? 1400 : 2400;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(volume, time + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      filter.connect(gain);
      gain.connect(this.masterGain);

      freqs.forEach((f) => {
        const osc = this.ctx.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(f, time);
        osc.connect(filter);
        osc.start(time);
        osc.stop(time + dur + 0.02);
      });
    }

    playBass(time, freq, dur, volume) {
      if (!this.ctx || !freq) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(volume, time + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    playSwoosh() {
      if (!this.ctx || this.track.id === 'mute') return;
      const now = this.ctx.currentTime;
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.16);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const env = Math.sin((i / bufferSize) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(2200, now + 0.15);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
    }

    start(vibeId, muteSpeakers) {
      this.stop();
      this.track = this.getTrack(vibeId);
      if (this.track.id === 'mute') return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      // Connect/disconnect speakers if recording silently or playing audibly
      try {
        this.masterGain.disconnect();
        if (!muteSpeakers) this.masterGain.connect(this.ctx.destination);
        if (this.mediaDest) this.masterGain.connect(this.mediaDest);
      } catch {
        // ignore disconnect errors
      }

      this.running = true;
      this.step = 0;
      const stepSec = 60 / this.track.bpm / 2; // eighth-note steps

      const triggerStep = () => {
        if (!this.running || !this.ctx) return;
        const t = this.ctx.currentTime + 0.02;
        const s = this.step;
        const barIdx = Math.floor(s / 8) % this.track.chords.length;
        const inBar = s % 8;
        const e = this.track.energy;

        // Kick on 1 & 5 (and syncopated on upbeat/tech)
        if (inBar === 0 || inBar === 4 || (this.track.id === 'upbeat' && inBar === 6)) {
          this.playKick(t, e);
        }
        // Snare / clap on 2 & 6
        if (inBar === 2 || inBar === 6) {
          this.playSnare(t, e * 0.75);
        }
        // Hi-hats
        if (this.track.id !== 'lofi' || inBar % 2 === 1) {
          this.playHat(t, inBar % 2 === 0);
        }
        // Chord pad on downbeat (and offbeat pluck for tech/warm)
        const chord = this.track.chords[barIdx];
        if (inBar === 0) {
          this.playChord(t, chord, stepSec * 7.5, this.track.synthType, this.track.id === 'tech' ? 0.1 : 0.14);
        } else if (this.track.id === 'tech' && (inBar === 3 || inBar === 6)) {
          const note = chord[inBar % chord.length] * 2;
          this.playChord(t, [note], stepSec * 1.4, 'triangle', 0.1);
        } else if (this.track.id === 'warm' && (inBar === 2 || inBar === 5)) {
          const note = chord[inBar % chord.length];
          this.playChord(t, [note * 2], stepSec * 1.6, 'triangle', 0.09);
        }
        // Bassline
        if (inBar === 0 || inBar === 3 || inBar === 4) {
          this.playBass(t, this.track.bass[barIdx], stepSec * 2.2, 0.28 * e);
        }

        this.step += 1;
      };

      triggerStep();
      this.timer = setInterval(triggerStep, stepSec * 1000);
    }

    stop() {
      this.running = false;
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    }
  }

  AdForge.TRACKS = TRACKS;
  AdForge.Audio = new SoundtrackEngine();
})(window);
