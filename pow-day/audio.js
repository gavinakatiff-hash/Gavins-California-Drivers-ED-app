/**
 * Procedural Web Audio synthesizer & calm alpine house music engine for Pow Day.
 * Generates both arcade sound effects and a chill deep-house groove with zero external assets.
 */
class SkiAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicEnabled = this._loadMusicPref();
    this.musicDucked = false;
    this.coinStreak = 0;
    this.lastCoinTime = 0;

    // Background chill house scheduler state
    this.musicGain = null;
    this.noiseBuffer = null;
    this.musicTimer = null;
    this.nextStepTime = 0;
    this.stepIndex = 0;
    this.bpm = 116;
  }

  _loadMusicPref() {
    try {
      const saved = localStorage.getItem("pow_day_music_v1");
      return saved === null ? true : saved === "1";
    } catch {
      return true;
    }
  }

  _saveMusicPref() {
    try {
      localStorage.setItem("pow_day_music_v1", this.musicEnabled ? "1" : "0");
    } catch {
      // Ignore storage errors
    }
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this._initMusicNodes();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    this._syncMusicGain();
    if (this.ctx && this.musicEnabled && !this.muted) {
      this.startMusic();
    }
  }

  _initMusicNodes() {
    if (!this.ctx) return;

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    this.musicGain.connect(this.ctx.destination);

    // Pre-generate a reusable 0.35s white noise buffer for hats/shakers/claps
    const length = Math.floor(this.ctx.sampleRate * 0.35);
    this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  _targetMusicVolume() {
    if (this.muted || !this.musicEnabled) return 0.0001;
    return this.musicDucked ? 0.16 : 0.27;
  }

  _syncMusicGain() {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const target = this._targetMusicVolume();
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(target, now, 0.08);
  }

  setMusicDucked(ducked) {
    this.musicDucked = Boolean(ducked);
    this._syncMusicGain();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._syncMusicGain();
    if (!this.muted && this.musicEnabled && this.ctx) {
      this.startMusic();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    this._syncMusicGain();
    if (!this.muted && this.musicEnabled) {
      this.unlock();
      this.startMusic();
    }
    return this.muted;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    this._saveMusicPref();
    if (this.musicEnabled && !this.muted) {
      this.unlock();
      this.startMusic();
    }
    this._syncMusicGain();
    return this.musicEnabled;
  }

  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    this.nextStepTime = this.ctx.currentTime + 0.08;
    this.stepIndex = 0;
    this._syncMusicGain();

    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== "running") return;
      if (this.muted || !this.musicEnabled) {
        // Keep clock caught up quietly so unmuting resumes smoothly on the beat
        this.nextStepTime = Math.max(this.nextStepTime, this.ctx.currentTime + 0.05);
        return;
      }

      const stepDur = 60 / this.bpm / 4; // 16th-note duration
      const lookahead = 0.16;

      // Guard against tab-backgrounding time jumps
      if (this.nextStepTime < this.ctx.currentTime - 0.5) {
        this.nextStepTime = this.ctx.currentTime + 0.05;
      }

      while (this.nextStepTime < this.ctx.currentTime + lookahead) {
        this._scheduleHouseStep(this.stepIndex, this.nextStepTime, stepDur);
        this.nextStepTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % 64;
      }
    }, 40);
  }

  _scheduleHouseStep(step, time, stepDur) {
    if (!this.ctx || !this.musicGain) return;

    const bar = Math.floor(step / 16); // 0..3
    const beatStep = step % 16; // 0..15

    // Lush alpine chill-house progression: Fmaj9 -> G6/9 -> Em7(11) -> Am9
    const chords = [
      { bass: 87.31, notes: [174.61, 220.0, 261.63, 329.63, 392.0] },  // Fmaj9
      { bass: 98.0, notes: [196.0, 246.94, 293.66, 329.63, 440.0] },   // G6/9
      { bass: 82.41, notes: [164.81, 196.0, 246.94, 293.66, 440.0] },  // Em7(11)
      { bass: 110.0, notes: [220.0, 261.63, 329.63, 392.0, 493.88] },  // Am9
    ];
    const chord = chords[bar];

    // 1. Soft four-on-the-floor deep house kick
    if (beatStep % 4 === 0) {
      this._playHouseKick(time);
    }

    // 2. Crisp quiet off-beat open hat + gentle swing shaker
    if (beatStep % 4 === 2) {
      this._playHouseHat(time, 0.085, 0.075);
    } else if (beatStep === 3 || beatStep === 11 || beatStep === 15) {
      this._playHouseHat(time + stepDur * 0.08, 0.032, 0.038);
    }

    // 3. Soft filtered clap on beats 2 & 4
    if (beatStep === 4 || beatStep === 12) {
      this._playSoftClap(time);
    }

    // 4. Warm Rhodes / filtered pad chords in classic deep-house syncopation
    if (beatStep === 0) {
      this._playHouseChord(chord.notes, time, stepDur * 5.6, 0.14);
    } else if (beatStep === 6) {
      this._playHouseChord(chord.notes, time, stepDur * 3.4, 0.09);
    } else if (beatStep === 10) {
      this._playHouseChord(chord.notes, time, stepDur * 5.2, 0.11);
    }

    // 5. Warm round sub-bass groove
    if (beatStep === 0 || beatStep === 6 || beatStep === 10) {
      const dur = beatStep === 6 ? stepDur * 2.5 : stepDur * 3.2;
      this._playHouseBass(chord.bass, time, dur);
    } else if (beatStep === 14) {
      this._playHouseBass(chord.bass * 1.122, time, stepDur * 1.6);
    }

    // 6. Airy alpine bell plucks floating gently on top
    const melodyMap = {
      2: 523.25,  // C5
      12: 659.25, // E5
      18: 587.33, // D5
      26: 783.99, // G5
      34: 659.25, // E5
      44: 587.33, // D5
      50: 523.25, // C5
      58: 659.25, // E5
      62: 783.99, // G5
    };
    if (melodyMap[step]) {
      this._playAlpinePluck(melodyMap[step], time);
    }
  }

  _playHouseKick(time) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(112, time);
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.09);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.32, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  _playHouseHat(time, volume, dur) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(6800, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  _playSoftClap(time) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1450, time);
    bp.Q.setValueAtTime(1.4, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.065, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.13);
  }

  _playHouseChord(notes, time, dur, peakGain) {
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1450, time);
    filter.frequency.exponentialRampToValueAtTime(620, time + dur);
    filter.Q.setValueAtTime(0.8, time);

    const chordGain = this.ctx.createGain();
    chordGain.gain.setValueAtTime(0.0008, time);
    chordGain.gain.linearRampToValueAtTime(peakGain, time + 0.035);
    chordGain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    filter.connect(chordGain);
    chordGain.connect(this.musicGain);

    const perVoice = 1 / Math.max(notes.length, 1);
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const vGain = this.ctx.createGain();
      osc.type = i % 2 === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(notes[i], time);
      osc.detune.setValueAtTime((i - 2) * 3.5, time);
      vGain.gain.setValueAtTime(perVoice, time);
      osc.connect(vGain);
      vGain.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    }
  }

  _playHouseBass(freq, time, dur) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(280, time);

    // Slight attack swell gives a smooth deep-house groove without clashing with kick
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.22, time + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  _playAlpinePluck(freq, time) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.0008, time);
    gain.gain.linearRampToValueAtTime(0.055, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.42);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.45);
  }

  _ready() {
    if (this.muted) return false;
    this.unlock();
    return Boolean(this.ctx);
  }

  playJump(isRamp = false) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = isRamp ? "triangle" : "sine";
    osc.frequency.setValueAtTime(isRamp ? 220 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(isRamp ? 620 : 420, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isRamp ? 0.16 : 0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  playCoin(isBig = false) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    if (now - this.lastCoinTime < 0.7) {
      this.coinStreak = Math.min(this.coinStreak + 1, 10);
    } else {
      this.coinStreak = 0;
    }
    this.lastCoinTime = now;

    // Pentatonic pitch lift for satisfying coin ribbons
    const semitones = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const baseFreq = (isBig ? 660 : 587.33) * Math.pow(2, semitones[this.coinStreak] / 12);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.setValueAtTime(baseFreq * 1.5, now + 0.055);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isBig ? 0.16 : 0.11, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isBig ? 0.24 : 0.17));

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (isBig ? 0.25 : 0.18));
  }

  playTrickStart(trickId) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    const startMap = {
      backflip: [320, 640, "triangle"],
      grab: [440, 580, "sine"],
      eagle: [360, 520, "sine"],
      frontflip: [380, 740, "triangle"],
    };
    const [f1, f2, type] = startMap[trickId] || [350, 550, "triangle"];

    osc.type = type;
    osc.frequency.setValueAtTime(f1, now);
    osc.frequency.exponentialRampToValueAtTime(f2, now + 0.13);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playTrickComplete(comboCount = 1) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const root = 523.25 * Math.pow(1.06, Math.min(comboCount - 1, 8));
    const notes = [root, root * 1.25, root * 1.5];

    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.045;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  playLand(hadCombo = false) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;

    const bufferSize = Math.floor(this.ctx.sampleRate * 0.12);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(650, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);

    if (hadCombo) {
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const t = now + i * 0.035;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.09, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.27);
      });
    }
  }

  playCrash() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.3);
    oscGain.gain.setValueAtTime(0.18, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);

    const bufferSize = Math.floor(this.ctx.sampleRate * 0.25);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(400, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  playPurchase() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.055;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  playEquip() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }
}

window.SkiAudio = SkiAudio;
