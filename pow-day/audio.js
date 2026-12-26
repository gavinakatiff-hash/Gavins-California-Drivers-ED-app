/**
 * Procedural Web Audio synthesizer & deep bassy alpine house music engine for Pow Day.
 * Generates both arcade sound effects and a lush, warm deep-house groove with zero external assets.
 */
class SkiAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicEnabled = this._loadMusicPref();
    this.musicVolume = this._loadMusicVolume();
    this.musicDucked = false;
    this.coinStreak = 0;
    this.lastCoinTime = 0;

    // Background deep house scheduler state
    this.musicBus = null;
    this.bassShelf = null;
    this.musicGain = null;
    this.noiseBuffer = null;
    this.musicTimer = null;
    this.nextStepTime = 0;
    this.stepIndex = 0;
    this.bpm = 118;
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

  _loadMusicVolume() {
    try {
      const saved = Number(localStorage.getItem("pow_day_music_vol_v1"));
      if (Number.isFinite(saved) && saved >= 0 && saved <= 1) return saved;
    } catch {
      // Ignore storage errors
    }
    return 0.78;
  }

  _saveMusicVolume() {
    try {
      localStorage.setItem("pow_day_music_vol_v1", this.musicVolume.toFixed(2));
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

    // Warm master music chain: musicBus -> lowshelf bass boost -> subtle warmth LP -> musicGain -> destination
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.setValueAtTime(1.0, this.ctx.currentTime);

    this.bassShelf = this.ctx.createBiquadFilter();
    this.bassShelf.type = "lowshelf";
    this.bassShelf.frequency.setValueAtTime(130, this.ctx.currentTime);
    this.bassShelf.gain.setValueAtTime(5.0, this.ctx.currentTime);

    const masterWarmth = this.ctx.createBiquadFilter();
    masterWarmth.type = "lowpass";
    masterWarmth.frequency.setValueAtTime(9500, this.ctx.currentTime);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

    this.musicBus.connect(this.bassShelf);
    this.bassShelf.connect(masterWarmth);
    masterWarmth.connect(this.musicGain);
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
    if (this.muted || !this.musicEnabled || this.musicVolume <= 0.001) return 0.0001;
    const base = this.musicDucked ? 0.24 : 0.44;
    return Math.max(0.0001, base * this.musicVolume);
  }

  setMusicVolume(vol01) {
    const v = Math.max(0, Math.min(1, Number(vol01) || 0));
    this.musicVolume = v;
    if (v > 0.001 && !this.musicEnabled) {
      this.musicEnabled = true;
      this._saveMusicPref();
    }
    this._saveMusicVolume();
    if (this.musicEnabled && !this.muted && v > 0.001) {
      this.unlock();
      this.startMusic();
    }
    this._syncMusicGain();
    return this.musicVolume;
  }

  _syncMusicGain() {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const target = this._targetMusicVolume();
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(target, now, 0.09);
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
    if (this.musicEnabled && this.musicVolume <= 0.01) {
      this.musicVolume = 0.6;
      this._saveMusicVolume();
    }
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
        this.nextStepTime = Math.max(this.nextStepTime, this.ctx.currentTime + 0.05);
        return;
      }

      const stepDur = 60 / this.bpm / 4; // 16th-note duration
      const lookahead = 0.16;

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
    if (!this.ctx || !this.musicBus) return;

    const bar = Math.floor(step / 16); // 0..3
    const beatStep = step % 16; // 0..15

    // Lush sunset deep-house progression: Fmaj9 -> G6/9 -> Em9 -> Am9
    const chords = [
      { sub: 58.27 * 0.75, bass: 87.31, mid: 130.81, notes: [174.61, 220.0, 261.63, 329.63, 392.0] },  // Fmaj9 (F1/F2)
      { sub: 49.0, bass: 98.0, mid: 146.83, notes: [196.0, 246.94, 293.66, 329.63, 440.0] },           // G6/9 (G1/G2)
      { sub: 41.2, bass: 82.41, mid: 123.47, notes: [164.81, 196.0, 246.94, 293.66, 392.0] },          // Em7 (E1/E2)
      { sub: 55.0, bass: 110.0, mid: 164.81, notes: [220.0, 261.63, 329.63, 392.0, 493.88] },          // Am9 (A1/A2)
    ];
    const chord = chords[bar];

    // 1. Deep, round four-on-the-floor house kick
    if (beatStep % 4 === 0) {
      this._playHouseKick(time);
    }

    // 2. Silky off-beat hats + swung shaker ghosts
    if (beatStep % 4 === 2) {
      this._playHouseHat(time, 0.08, 0.09);
    } else if (beatStep === 3 || beatStep === 7 || beatStep === 11 || beatStep === 15) {
      this._playHouseHat(time + stepDur * 0.1, 0.032, 0.042);
    }

    // 3. Soft filtered rim/clap on beats 2 & 4 with subtle vibey ghost echo
    if (beatStep === 4 || beatStep === 12) {
      this._playSoftClap(time, 0.068);
      this._playSoftClap(time + stepDur * 3, 0.02);
    }

    // 4. Slow-breathing lush atmospheric pad swelling across each full bar
    if (beatStep === 0) {
      this._playVibePad(chord.notes.slice(0, 4), time, stepDur * 15.6);
    }

    // 5. Warm Rhodes / deep-house chord stabs with dreamy dotted-8th echo repeats
    if (beatStep === 0) {
      this._playHouseChord(chord.notes, time, stepDur * 4.8, 0.125);
      this._playHouseChord(chord.notes, time + stepDur * 3, stepDur * 3.4, 0.055);
    } else if (beatStep === 6) {
      this._playHouseChord(chord.notes, time, stepDur * 3.2, 0.095);
    } else if (beatStep === 10) {
      this._playHouseChord(chord.notes, time, stepDur * 4.4, 0.11);
      this._playHouseChord(chord.notes, time + stepDur * 3, stepDur * 2.8, 0.048);
    }

    // 6. Deep rolling dual-layer house bassline (sub sine + warm analog pluck)
    // Syncopated deep-house bounce that breathes around every kick!
    const bassPattern = {
      0: { mult: 1.0, dur: 2.8, accent: 0.92, delay: 0.02 },
      3: { mult: 1.0, dur: 1.6, accent: 0.72, delay: 0.0 },
      6: { mult: 1.0, dur: 2.2, accent: 1.0, delay: 0.0 },
      8: { mult: 1.0, dur: 2.0, accent: 0.8, delay: 0.02 },
      10: { mult: 1.5, dur: 2.2, accent: 0.9, delay: 0.0 },
      14: { mult: 1.122, dur: 1.8, accent: 0.85, delay: 0.0 },
    };
    const bHit = bassPattern[beatStep];
    if (bHit) {
      this._playDeepHouseBass(
        chord.sub * (bHit.mult === 1.5 ? 1.0 : bHit.mult),
        chord.bass * bHit.mult,
        time + bHit.delay,
        stepDur * bHit.dur,
        bHit.accent
      );
    }

    // 7. Dreamy echoing alpine synth plucks drifting gently on top
    const melodyMap = {
      2: 523.25,  // C5
      10: 659.25, // E5
      18: 587.33, // D5
      26: 783.99, // G5
      34: 659.25, // E5
      42: 587.33, // D5
      50: 523.25, // C5
      56: 659.25, // E5
      62: 783.99, // G5
    };
    if (melodyMap[step]) {
      this._playAlpinePluck(melodyMap[step], time, 0.052);
      // Dreamy dotted-8th delay echo
      this._playAlpinePluck(melodyMap[step], time + stepDur * 3, 0.022);
    }
  }

  _playHouseKick(time) {
    // Deep, punchy, velvety sub-kick
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(128, time);
    osc.frequency.exponentialRampToValueAtTime(52, time + 0.055);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.24);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.46, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.16, time + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.32);
  }

  _playHouseHat(time, volume, dur) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(7200, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicBus);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  _playSoftClap(time, volume = 0.068) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1350, time);
    bp.Q.setValueAtTime(1.5, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.musicBus);
    src.start(time);
    src.stop(time + 0.14);
  }

  _playVibePad(notes, time, dur) {
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(340, time);
    filter.frequency.linearRampToValueAtTime(860, time + dur * 0.55);
    filter.frequency.linearRampToValueAtTime(420, time + dur);
    filter.Q.setValueAtTime(1.1, time);

    const padGain = this.ctx.createGain();
    padGain.gain.setValueAtTime(0.0008, time);
    padGain.gain.linearRampToValueAtTime(0.085, time + dur * 0.28);
    padGain.gain.linearRampToValueAtTime(0.065, time + dur * 0.8);
    padGain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    filter.connect(padGain);
    padGain.connect(this.musicBus);

    const perVoice = 1 / Math.max(notes.length, 1);
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const vGain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(notes[i], time);
      osc.detune.setValueAtTime((i - 1.5) * 6.5, time);
      vGain.gain.setValueAtTime(perVoice, time);
      osc.connect(vGain);
      vGain.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    }
  }

  _playHouseChord(notes, time, dur, peakGain) {
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1550, time);
    filter.frequency.exponentialRampToValueAtTime(520, time + dur);
    filter.Q.setValueAtTime(1.0, time);

    const chordGain = this.ctx.createGain();
    chordGain.gain.setValueAtTime(0.0008, time);
    chordGain.gain.linearRampToValueAtTime(peakGain, time + 0.025);
    chordGain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    filter.connect(chordGain);
    chordGain.connect(this.musicBus);

    const perVoice = 1 / Math.max(notes.length, 1);
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const vGain = this.ctx.createGain();
      osc.type = i % 2 === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(notes[i], time);
      osc.detune.setValueAtTime((i - 2) * 4.5, time);
      vGain.gain.setValueAtTime(perVoice, time);
      osc.connect(vGain);
      vGain.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    }
  }

  _playDeepHouseBass(subFreq, midFreq, time, dur, accent = 1.0) {
    // Layer 1: Deep pure sine sub-bass (feel it in headphones & speakers)
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(subFreq, time);

    subGain.gain.setValueAtTime(0.001, time);
    subGain.gain.linearRampToValueAtTime(0.28 * accent, time + 0.028);
    subGain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    subOsc.connect(subGain);
    subGain.connect(this.musicBus);
    subOsc.start(time);
    subOsc.stop(time + dur + 0.03);

    // Layer 2: Warm low-pass filtered analog sawtooth bass pluck (gives deep-house body & warmth)
    const midOsc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const midGain = this.ctx.createGain();

    midOsc.type = "sawtooth";
    midOsc.frequency.setValueAtTime(midFreq, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520 * accent, time);
    filter.frequency.exponentialRampToValueAtTime(165, time + dur);
    filter.Q.setValueAtTime(2.2, time);

    midGain.gain.setValueAtTime(0.001, time);
    midGain.gain.linearRampToValueAtTime(0.21 * accent, time + 0.022);
    midGain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    midOsc.connect(filter);
    filter.connect(midGain);
    midGain.connect(this.musicBus);
    midOsc.start(time);
    midOsc.stop(time + dur + 0.03);
  }

  _playAlpinePluck(freq, time, peak = 0.052) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2200, time);
    filter.frequency.exponentialRampToValueAtTime(700, time + 0.42);

    gain.gain.setValueAtTime(0.0008, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.46);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.48);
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
      spin360: [400, 720, "triangle"],
      japan: [480, 680, "sine"],
      cork7: [340, 880, "sawtooth"],
      cork9: [380, 1080, "sawtooth"],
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

  playTrickComplete(comboCount = 1, isFusion = false) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const root = 523.25 * Math.pow(1.06, Math.min(comboCount - 1, 8));
    const notes = isFusion
      ? [root, root * 1.25, root * 1.5, root * 2.0]
      : [root, root * 1.25, root * 1.5];

    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.042;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(isFusion ? 0.14 : 0.12, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (isFusion ? 0.24 : 0.18));

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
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
