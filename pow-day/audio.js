/**
 * Procedural Web Audio synthesizer & 5-track Deep/Club House music engine for Pow Day.
 * Built for effortless, hypnotic, endless listening—rooted in the original lush deep-house
 * sound (velvety 4-on-the-floor kick, warm Rhodes chords with dotted-8th dub echoes, deep
 * sidechained bass, silky club hi-hats, and a smooth funky groove section) scaling naturally
 * across authentic house tempos from 114 BPM (Green) to 128 BPM (Triple Black).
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

    // Studio house bus nodes
    this.musicBus = null;
    this.sidechainBus = null;
    this.hatBus = null;
    this.dubSend = null;
    this.dubDelay = null;
    this.dubFilter = null;
    this.dubFeedback = null;
    this.dubWet = null;
    this.bassShelf = null;
    this.masterWarmth = null;
    this.busComp = null;
    this.musicGain = null;
    this.noiseBuffer = null;

    // Sequencer state (8-bar loop = 128 16th-note steps)
    this.musicTimer = null;
    this.nextStepTime = 0;
    this.stepIndex = 0;
    this.currentTrailId = "blue";

    this.tracks = {
      green: {
        id: "green",
        name: "Alpine Sunrise",
        bpm: 114,
        bassBoost: 5.5,
        warmthCut: 6000,
        hatGain: 0.72,
        dubWet: 0.34,
        kickHeavy: false,
        hatStyle: "silkyDeep",
        afroPerc: false,
        bassMode: "originalDeep",
        chordStyle: "warmRhodes",
        padCut: 520,
        // Original beloved sunset deep-house progression: Fmaj9 -> G6/9 -> Em9 -> Am9
        chords: [
          { sub: 29, bass: 41, pad: [53, 57, 60, 64], keys: [53, 57, 60, 64, 67] },
          { sub: 31, bass: 43, pad: [55, 59, 62, 64], keys: [55, 59, 62, 64, 69] },
          { sub: 28, bass: 40, pad: [52, 55, 59, 62], keys: [52, 55, 59, 62, 67] },
          { sub: 33, bass: 45, pad: [57, 60, 64, 67], keys: [57, 60, 64, 67, 71] },
        ],
        // Sparse dreamy drifting Rhodes accents (never busy or high-pitched)
        driftNotes: { 2: 67, 26: 69, 42: 64, 58: 67 },
      },
      blue: {
        id: "blue",
        name: "Bluebird Deep",
        bpm: 118,
        bassBoost: 6.2,
        warmthCut: 5800,
        hatGain: 0.8,
        dubWet: 0.3,
        kickHeavy: false,
        hatStyle: "classicHouse",
        afroPerc: true,
        bassMode: "groovyHouse",
        chordStyle: "warmRhodes",
        padCut: 500,
        // Warm uplifting poolside deep house: Em9 -> Cmaj9 -> Am9 -> D6/9
        chords: [
          { sub: 28, bass: 40, pad: [52, 55, 59, 62], keys: [52, 55, 59, 62, 66] },
          { sub: 36, bass: 48, pad: [48, 52, 55, 59], keys: [48, 52, 55, 59, 62] },
          { sub: 33, bass: 45, pad: [57, 60, 64, 67], keys: [57, 60, 64, 67, 71] },
          { sub: 38, bass: 38, pad: [50, 54, 57, 62], keys: [50, 54, 57, 62, 64] },
        ],
        driftNotes: { 6: 64, 22: 67, 38: 64, 54: 62 },
      },
      black: {
        id: "black",
        name: "Take My Pulse",
        bpm: 121,
        bassBoost: 6.8,
        warmthCut: 5200,
        hatGain: 0.84,
        dubWet: 0.34,
        kickHeavy: false,
        hatStyle: "classicHouse",
        afroPerc: true,
        bassMode: "afroDeep",
        chordStyle: "darkDub",
        padCut: 440,
        // Moody Nick Morgan / RUFUS DU SOL late-night club progression: Fm9 -> Fm6 -> Dbmaj7 -> Cm7
        chords: [
          { sub: 29, bass: 41, pad: [53, 56, 60, 63], keys: [53, 56, 60, 63, 67] },
          { sub: 29, bass: 41, pad: [53, 56, 60, 62], keys: [53, 56, 60, 62, 65] },
          { sub: 37, bass: 37, pad: [49, 53, 56, 60], keys: [49, 53, 56, 60, 63] },
          { sub: 36, bass: 36, pad: [48, 51, 55, 58], keys: [48, 51, 55, 58, 62] },
        ],
        driftNotes: { 10: 63, 26: 60, 42: 61, 58: 58 },
      },
      "double-black": {
        id: "double-black",
        name: "Afterhours Deep",
        bpm: 125,
        bassBoost: 7.4,
        warmthCut: 4900,
        hatGain: 0.88,
        dubWet: 0.32,
        kickHeavy: true,
        hatStyle: "drivingClub",
        afroPerc: false,
        bassMode: "offbeatClub",
        chordStyle: "darkDub",
        padCut: 410,
        // Sleek dark Berlin afterhours house: Cm9 -> Cm6 -> Abmaj7 -> Gm7
        chords: [
          { sub: 36, bass: 36, pad: [48, 51, 55, 58], keys: [48, 51, 55, 58, 62] },
          { sub: 36, bass: 36, pad: [48, 51, 55, 57], keys: [48, 51, 55, 57, 60] },
          { sub: 32, bass: 44, pad: [44, 48, 51, 55], keys: [48, 51, 55, 58, 63] },
          { sub: 31, bass: 43, pad: [43, 46, 50, 53], keys: [46, 50, 53, 55, 62] },
        ],
        driftNotes: { 6: 62, 30: 58, 46: 60, 62: 55 },
      },
      "triple-black": {
        id: "triple-black",
        name: "Midnight Peak",
        bpm: 128,
        bassBoost: 7.8,
        warmthCut: 5100,
        hatGain: 0.92,
        dubWet: 0.3,
        kickHeavy: true,
        hatStyle: "peakRide",
        afroPerc: false,
        bassMode: "hypnoticRoll",
        chordStyle: "peakStab",
        padCut: 430,
        // Dark, intense peak-time melodic house / techno: Em9 -> Em6 -> Cmaj7 -> Bm7
        chords: [
          { sub: 28, bass: 40, pad: [52, 55, 59, 62], keys: [52, 55, 59, 62, 66] },
          { sub: 28, bass: 40, pad: [52, 55, 59, 61], keys: [52, 55, 59, 61, 64] },
          { sub: 36, bass: 36, pad: [48, 52, 55, 59], keys: [48, 52, 55, 59, 64] },
          { sub: 35, bass: 35, pad: [47, 50, 54, 57], keys: [47, 50, 54, 57, 62] },
        ],
        driftNotes: { 10: 64, 26: 62, 42: 60, 58: 59 },
      },
    };
  }

  _m2f(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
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
      const raw = localStorage.getItem("pow_day_music_vol_v1");
      if (raw === null || raw === "") return 0.78;
      const saved = Number(raw);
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

  getCurrentTrack() {
    return this.tracks[this.currentTrailId] || this.tracks.blue;
  }

  setTrackForTrail(trailId) {
    const nextId = this.tracks[trailId] ? trailId : "blue";
    const changed = nextId !== this.currentTrailId;
    this.currentTrailId = nextId;
    this._applyTrackTone();
    if (changed) {
      this.stepIndex = 0;
      if (this.ctx) {
        this.nextStepTime = this.ctx.currentTime + 0.06;
      }
    }
    return this.getCurrentTrack();
  }

  _applyTrackTone() {
    if (!this.ctx) return;
    const track = this.getCurrentTrack();
    const now = this.ctx.currentTime;
    if (this.bassShelf) {
      this.bassShelf.gain.setTargetAtTime(track.bassBoost, now, 0.08);
    }
    if (this.masterWarmth) {
      this.masterWarmth.frequency.setTargetAtTime(track.warmthCut, now, 0.08);
    }
    if (this.hatBus) {
      this.hatBus.gain.setTargetAtTime(track.hatGain, now, 0.08);
    }
    if (this.dubDelay) {
      // Sync tape/dub echo cleanly to dotted-8th note of current house BPM
      const dotted8th = (60 / track.bpm) * 0.75;
      this.dubDelay.delayTime.setTargetAtTime(dotted8th, now, 0.06);
    }
    if (this.dubWet) {
      this.dubWet.gain.setTargetAtTime(track.dubWet, now, 0.08);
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
    this._applyTrackTone();
    this._syncMusicGain();
    if (this.ctx && this.musicEnabled && !this.muted) {
      this.startMusic();
    }
  }

  _initMusicNodes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Dry drum & bass bus
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.setValueAtTime(1.0, now);

    // Sidechained melodic bus (chords, pads, dub echoes gently breathe with every kick)
    this.sidechainBus = this.ctx.createGain();
    this.sidechainBus.gain.setValueAtTime(1.0, now);

    // Warm analog-style mastering chain
    this.bassShelf = this.ctx.createBiquadFilter();
    this.bassShelf.type = "lowshelf";
    this.bassShelf.frequency.setValueAtTime(115, now);
    this.bassShelf.gain.setValueAtTime(6.2, now);

    this.masterWarmth = this.ctx.createBiquadFilter();
    this.masterWarmth.type = "lowpass";
    this.masterWarmth.frequency.setValueAtTime(5600, now);
    this.masterWarmth.Q.setValueAtTime(0.5, now);

    // Dedicated silky hi-hat bus (smoothed above 10.5kHz so hats stay effortless & never piercing)
    this.hatBus = this.ctx.createGain();
    this.hatBus.gain.setValueAtTime(0.8, now);
    const hatSmooth = this.ctx.createBiquadFilter();
    hatSmooth.type = "lowpass";
    hatSmooth.frequency.setValueAtTime(10600, now);
    hatSmooth.Q.setValueAtTime(0.5, now);

    // Gentle club bus compressor for studio glue (optional fallback if unsupported)
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(0.0001, now);

    let preOut = this.musicGain;
    if (typeof this.ctx.createDynamicsCompressor === "function") {
      this.busComp = this.ctx.createDynamicsCompressor();
      this.busComp.threshold.setValueAtTime(-14, now);
      this.busComp.knee.setValueAtTime(18, now);
      this.busComp.ratio.setValueAtTime(3.0, now);
      this.busComp.attack.setValueAtTime(0.008, now);
      this.busComp.release.setValueAtTime(0.16, now);
      this.busComp.connect(this.musicGain);
      preOut = this.busComp;
    }

    this.sidechainBus.connect(this.musicBus);
    this.musicBus.connect(this.bassShelf);
    this.bassShelf.connect(this.masterWarmth);
    this.masterWarmth.connect(preOut);

    this.hatBus.connect(hatSmooth);
    hatSmooth.connect(preOut);
    this.musicGain.connect(this.ctx.destination);

    // Warm BPM-synced dotted-8th dub delay bus for Rhodes chords & atmospheric plucks
    if (typeof this.ctx.createDelay === "function") {
      this.dubSend = this.ctx.createGain();
      this.dubSend.gain.setValueAtTime(1.0, now);

      this.dubDelay = this.ctx.createDelay(1.2);
      this.dubDelay.delayTime.setValueAtTime((60 / 118) * 0.75, now);

      this.dubFilter = this.ctx.createBiquadFilter();
      this.dubFilter.type = "lowpass";
      this.dubFilter.frequency.setValueAtTime(1350, now);
      this.dubFilter.Q.setValueAtTime(0.6, now);

      this.dubFeedback = this.ctx.createGain();
      this.dubFeedback.gain.setValueAtTime(0.36, now);

      this.dubWet = this.ctx.createGain();
      this.dubWet.gain.setValueAtTime(0.32, now);

      this.dubSend.connect(this.dubDelay);
      this.dubDelay.connect(this.dubFilter);
      this.dubFilter.connect(this.dubFeedback);
      this.dubFeedback.connect(this.dubDelay);
      this.dubFilter.connect(this.dubWet);
      this.dubWet.connect(this.sidechainBus);
    }

    // Reusable noise buffer for silky hats, shakers, and soft claps
    const length = Math.floor(this.ctx.sampleRate * 0.45);
    this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  _targetMusicVolume() {
    if (this.muted || !this.musicEnabled || this.musicVolume <= 0.001) return 0.0001;
    const base = this.musicDucked ? 0.25 : 0.46;
    return Math.max(0.0001, base * this.musicVolume);
  }

  _syncMusicGain() {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const target = this._targetMusicVolume();
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(target, now, 0.08);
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
    this._applyTrackTone();
    this._syncMusicGain();

    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== "running") return;
      if (this.muted || !this.musicEnabled || this.musicVolume <= 0.001) {
        this.nextStepTime = Math.max(this.nextStepTime, this.ctx.currentTime + 0.05);
        return;
      }

      const track = this.getCurrentTrack();
      const stepDur = 60 / track.bpm / 4;
      const lookahead = 0.16;

      if (this.nextStepTime < this.ctx.currentTime - 0.5) {
        this.nextStepTime = this.ctx.currentTime + 0.05;
      }

      while (this.nextStepTime < this.ctx.currentTime + lookahead) {
        this._scheduleHouseStep(track, this.stepIndex, this.nextStepTime, stepDur);
        this.nextStepTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % 128;
      }
    }, 30);
  }

  _triggerSidechain(time, depth, beatDur) {
    if (!this.sidechainBus) return;
    const g = this.sidechainBus.gain;
    g.setValueAtTime(1.0, time);
    g.linearRampToValueAtTime(depth, time + 0.012);
    g.exponentialRampToValueAtTime(1.0, time + Math.min(0.28, beatDur * 0.68));
  }

  _scheduleHouseStep(track, step, time, stepDur) {
    if (!this.ctx || !this.musicBus) return;

    const barIn8 = Math.floor(step / 16); // 0..7
    const bar = barIn8 % 4;
    const bs = step % 16;
    const chord = track.chords[bar];
    const beatDur = stepDur * 4;
    // Slow hypnotic 8-bar filter breath (0 -> 1 -> 0)
    const breath = 0.5 - 0.5 * Math.cos((step / 128) * Math.PI * 2);

    // Bars 4-5 of every 8-bar phrase introduce a classy funky deep-house pocket
    const isFunkGroove = barIn8 === 4 || barIn8 === 5;
    const swing = bs % 2 === 1 ? stepDur * 0.09 : 0;

    // 1. Velvety 4-on-the-floor House Kick + gentle sidechain pump
    if (bs % 4 === 0) {
      this._playHouseKick(time, false, track.kickHeavy);
      this._triggerSidechain(time, track.kickHeavy ? 0.54 : 0.66, beatDur);
    } else if (isFunkGroove && bs === 14) {
      this._playHouseKick(time, true, track.kickHeavy);
    }

    // 2. Silky Club Hi-Hats & Shakers (never frantic or harsh)
    if (track.hatStyle === "silkyDeep") {
      if (bs % 4 === 2) {
        this._playOpenHat(time, 0.095, 0.125);
      } else if (bs === 3 || bs === 7 || bs === 11 || bs === 15) {
        this._playClosedHat(time + swing, isFunkGroove ? 0.048 : 0.036, 0.04);
      } else if (isFunkGroove && bs % 4 === 1) {
        this._playClosedHat(time + swing, 0.028, 0.032);
      }
    } else if (track.hatStyle === "classicHouse") {
      if (bs % 4 === 2) {
        this._playOpenHat(time, isFunkGroove ? 0.125 : 0.11, 0.135);
      } else if (bs % 4 === 3) {
        this._playClosedHat(time + swing, isFunkGroove ? 0.058 : 0.046, 0.04);
      } else if (bs % 4 === 1) {
        this._playClosedHat(time + swing, isFunkGroove ? 0.042 : 0.028, 0.032);
      }
    } else if (track.hatStyle === "drivingClub") {
      if (bs % 4 === 2) {
        this._playOpenHat(time, isFunkGroove ? 0.135 : 0.12, 0.14);
      } else if (bs % 4 === 3) {
        this._playClosedHat(time + swing, 0.062, 0.038);
      } else if (bs % 4 === 1) {
        this._playClosedHat(time + swing, 0.044, 0.034);
      } else {
        this._playClosedHat(time, 0.028, 0.028);
      }
    } else if (track.hatStyle === "peakRide") {
      // Smooth peak-time house off-beat hat + silky club ride shimmer (128 BPM)
      if (bs % 4 === 2) {
        this._playOpenHat(time, 0.13, 0.14);
        this._playSmoothRide(time, isFunkGroove ? 0.052 : 0.04, 0.22);
      } else if (bs % 4 === 3) {
        this._playClosedHat(time + swing, 0.064, 0.036);
      } else if (bs % 4 === 1) {
        this._playClosedHat(time + swing, 0.042, 0.032);
      }
    }

    // 3. Soft Layered House Clap on 2 & 4 + Warm Subtle Percussion
    if (bs === 4 || bs === 12) {
      this._playHouseClap(time, track.kickHeavy ? 0.095 : 0.082);
    }
    if (isFunkGroove) {
      if (bs === 7 || bs === 15) this._playSoftRim(time + swing, 0.068);
      if (bs === 10) this._playWarmConga(time, 225, 0.072);
    }
    if (track.afroPerc) {
      if (bs === 3 || bs === 11) this._playWarmConga(time, 175, 0.075);
      if (bs === 6 || bs === 14) this._playWarmConga(time, 220, 0.062);
    }

    // 4. Slow-Breathing Lush Atmospheric Pad (fills the room warmly)
    if (bs === 0) {
      this._playVibePad(chord.pad, time, stepDur * 15.8, breath, track.padCut);
    }

    // 5. Warm Rhodes / Deep-House Chord Stabs (with dreamy dotted-8th dub delay!)
    if (isFunkGroove) {
      // Classy syncopated funky electric-piano house comping (smooth, never harsh)
      if (bs === 0) {
        this._playHouseChord(chord.keys, time, stepDur * 2.4, 0.105, track.chordStyle, breath, 0.35);
      } else if (bs === 3 || bs === 6 || bs === 11 || bs === 14) {
        const accent = bs === 6 || bs === 14 ? 0.115 : 0.082;
        this._playHouseChord(chord.keys.slice(0, 4), time + swing, stepDur * 1.9, accent, "funkRhodes", breath, 0.25);
      }
    } else {
      // Classic hypnotic deep-house chord rhythm (echoes naturally via dubSend!)
      if (bs === 0) {
        this._playHouseChord(chord.keys, time, stepDur * 4.4, 0.12, track.chordStyle, breath, 0.45);
      } else if (bs === 6) {
        this._playHouseChord(chord.keys, time, stepDur * 3.0, 0.092, track.chordStyle, breath, 0.38);
      } else if (bs === 10) {
        this._playHouseChord(chord.keys, time, stepDur * 3.8, 0.105, track.chordStyle, breath, 0.42);
      }
    }

    // 6. Deep Velvety House Bassline (pure sine sub + warm filtered analog Moog body)
    if (isFunkGroove) {
      // Smooth octave-bouncing French/deep-house funky bassline
      const funkMap = {
        0: [0, 2.0, 0.9, false],
        3: [0, 1.5, 0.78, false],
        6: [12, 1.4, 0.86, true],
        8: [0, 1.8, 0.82, false],
        10: [7, 1.8, 0.9, true],
        14: [5, 1.7, 0.88, false],
      };
      const fh = funkMap[bs];
      if (fh) {
        const subM = fh[0] >= 12 ? chord.sub : chord.sub + (fh[0] > 0 && chord.sub < 34 ? fh[0] : 0);
        this._playDeepHouseBass(
          subM,
          chord.bass + fh[0],
          time + (bs % 4 === 0 ? 0.018 : 0),
          stepDur * fh[1],
          fh[2],
          breath,
          { bouncy: fh[3] }
        );
      }
    } else if (track.bassMode === "originalDeep") {
      // The original beloved lush rolling deep-house bass pocket
      const map = {
        0: [0, 2.8, 0.92],
        3: [0, 1.6, 0.74],
        6: [0, 2.3, 1.0],
        8: [0, 2.0, 0.8],
        10: [7, 2.2, 0.9],
        14: [2, 1.8, 0.84],
      };
      const h = map[bs];
      if (h) {
        this._playDeepHouseBass(chord.sub, chord.bass + h[0], time + (bs % 4 === 0 ? 0.02 : 0), stepDur * h[1], h[2], breath);
      }
    } else if (track.bassMode === "groovyHouse") {
      const map = {
        0: [0, 2.3, 0.92],
        6: [0, 2.2, 0.96],
        10: [7, 2.0, 0.9],
        12: [0, 1.6, 0.78],
        14: [5, 1.7, 0.88],
      };
      const h = map[bs];
      if (h) {
        this._playDeepHouseBass(chord.sub, chord.bass + h[0], time + (bs % 4 === 0 ? 0.018 : 0), stepDur * h[1], h[2], breath);
      }
    } else if (track.bassMode === "afroDeep") {
      // Hypnotic Nick Morgan / RUFUS rolling bassline
      const map = {
        0: [0, 2.2, 0.92],
        3: [0, 1.7, 0.82],
        6: [0, 2.1, 0.96],
        10: [3, 2.0, 0.92],
        14: [-2, 1.7, 0.86],
      };
      const h = map[bs];
      if (h) {
        this._playDeepHouseBass(chord.sub, chord.bass + h[0], time + (bs % 4 === 0 ? 0.018 : 0), stepDur * h[1], h[2], breath);
      }
    } else if (track.bassMode === "offbeatClub") {
      // Driving off-beat club house pumping bass (classic Berlin / afterhours feel)
      const map = {
        2: [0, 1.9, 0.98],
        6: [0, 1.9, 0.98],
        10: [0, 1.9, 0.98],
        14: [3, 1.8, 0.94],
      };
      const h = map[bs];
      if (h) {
        this._playDeepHouseBass(chord.sub, chord.bass + h[0], time, stepDur * h[1], h[2], breath, { clubPunch: true });
      }
    } else {
      // hypnoticRoll (Triple Black 128 BPM): deep, sleek, steady rolling 8th-note Moog house bass!
      // Emphasizes off-beats cleanly around the kick—hypnotic peak-time club energy, NEVER fast or busy.
      if (bs % 2 === 0) {
        const isOnKick = bs % 4 === 0;
        const acc = isOnKick ? 0.68 : 1.0;
        const shift = bs === 14 ? 3 : bs === 10 ? 7 : 0;
        this._playDeepHouseBass(
          chord.sub,
          chord.bass + shift,
          time + (isOnKick ? 0.022 : 0),
          stepDur * 1.85,
          acc,
          breath,
          { clubPunch: true }
        );
      }
    }

    // 7. Ultra-sparse, dreamy atmospheric pluck drifting over the dub delay (4 notes per 4 bars)
    const phraseStep = step % 64;
    if (!isFunkGroove && track.driftNotes && track.driftNotes[phraseStep]) {
      this._playWarmPluck(track.driftNotes[phraseStep], time, 0.048, breath);
    }
  }

  _playHouseKick(time, ghost = false, heavy = false) {
    // Deep, round, velvety club four-on-the-floor kick
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";

    osc.frequency.setValueAtTime(ghost ? 112 : heavy ? 138 : 126, time);
    osc.frequency.exponentialRampToValueAtTime(50, time + 0.052);
    osc.frequency.exponentialRampToValueAtTime(37, time + 0.25);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(ghost ? 0.28 : heavy ? 0.56 : 0.48, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.15, time + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.32);
  }

  _playOpenHat(time, volume = 0.11, dur = 0.13) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(6600, time);

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(8400, time);
    bp.Q.setValueAtTime(0.85, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(hp);
    hp.connect(bp);
    bp.connect(gain);
    gain.connect(this.hatBus);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  _playClosedHat(time, volume = 0.045, dur = 0.038) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(7400, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.hatBus);
    src.start(time);
    src.stop(time + dur + 0.015);
  }

  _playSmoothRide(time, volume = 0.045, dur = 0.22) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(9000, time);
    bp.Q.setValueAtTime(1.5, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.hatBus);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  _playHouseClap(time, volume = 0.085) {
    if (!this.noiseBuffer) return;
    [0, 0.01].forEach((offset, idx) => {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(idx === 0 ? 1450 : 1220, time + offset);
      bp.Q.setValueAtTime(1.3, time + offset);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, time + offset);
      gain.gain.linearRampToValueAtTime(idx === 0 ? volume * 0.7 : volume, time + offset + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, time + offset + (idx === 0 ? 0.035 : 0.135));

      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.musicBus);
      if (idx === 1 && this.dubSend) {
        const sendG = this.ctx.createGain();
        sendG.gain.setValueAtTime(0.16, time + offset);
        gain.connect(sendG);
        sendG.connect(this.dubSend);
      }
      src.start(time + offset);
      src.stop(time + offset + 0.16);
    });
  }

  _playSoftRim(time, volume = 0.068) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(390, time);
    osc.frequency.exponentialRampToValueAtTime(165, time + 0.038);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(volume, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.065);
  }

  _playWarmConga(time, pitchHz, volume = 0.072) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(pitchHz * 1.24, time);
    osc.frequency.exponentialRampToValueAtTime(pitchHz, time + 0.042);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(volume, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.13);
  }

  _playVibePad(notes, time, dur, breath, baseCut = 480) {
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    const c1 = baseCut * (0.65 + breath * 0.45);
    const c2 = baseCut * (1.15 + breath * 0.65);
    filter.frequency.setValueAtTime(c1, time);
    filter.frequency.linearRampToValueAtTime(c2, time + dur * 0.55);
    filter.frequency.linearRampToValueAtTime(c1, time + dur);
    filter.Q.setValueAtTime(0.9, time);

    const padGain = this.ctx.createGain();
    padGain.gain.setValueAtTime(0.0008, time);
    padGain.gain.linearRampToValueAtTime(0.09, time + dur * 0.28);
    padGain.gain.linearRampToValueAtTime(0.068, time + dur * 0.8);
    padGain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    filter.connect(padGain);
    padGain.connect(this.sidechainBus);

    const perVoice = 1 / Math.max(notes.length, 1);
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const vGain = this.ctx.createGain();
      osc.type = i % 2 === 0 ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(this._m2f(notes[i]), time);
      osc.detune.setValueAtTime((i - 1.5) * 6.0, time);
      vGain.gain.setValueAtTime(perVoice, time);
      osc.connect(vGain);
      vGain.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    }
  }

  _playHouseChord(notes, time, dur, peakGain, style = "warmRhodes", breath = 0.5, dubAmount = 0.35) {
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";

    const isDark = style === "darkDub" || style === "peakStab";
    const isFunk = style === "funkRhodes";
    const openFreq = isFunk
      ? 1650
      : isDark
        ? 980 + breath * 540
        : 1350 + breath * 420;
    const closeFreq = isDark ? 340 : 480;

    filter.frequency.setValueAtTime(openFreq, time);
    filter.frequency.exponentialRampToValueAtTime(closeFreq, time + dur);
    filter.Q.setValueAtTime(isDark ? 1.5 : 0.9, time);

    const chordGain = this.ctx.createGain();
    chordGain.gain.setValueAtTime(0.0008, time);
    chordGain.gain.linearRampToValueAtTime(peakGain, time + (isFunk ? 0.014 : 0.022));
    chordGain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    filter.connect(chordGain);
    chordGain.connect(this.sidechainBus);

    if (this.dubSend && dubAmount > 0) {
      const sendG = this.ctx.createGain();
      sendG.gain.setValueAtTime(dubAmount, time);
      chordGain.connect(sendG);
      sendG.connect(this.dubSend);
    }

    const perVoice = 1 / Math.max(notes.length, 1);
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const vGain = this.ctx.createGain();
      // Silky electric-piano / Juno house tone (triangle + sine, soft saw on dark peak chords)
      if (style === "peakStab") {
        osc.type = i % 2 === 0 ? "sawtooth" : "triangle";
      } else {
        osc.type = i % 2 === 0 ? "triangle" : "sine";
      }
      osc.frequency.setValueAtTime(this._m2f(notes[i]), time);
      osc.detune.setValueAtTime((i - 2) * 4.2, time);
      vGain.gain.setValueAtTime(perVoice, time);
      osc.connect(vGain);
      vGain.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    }
  }

  _playDeepHouseBass(subMidi, midMidi, time, dur, accent = 1.0, breath = 0.5, options = {}) {
    const { bouncy = false, clubPunch = false } = options;

    // Layer 1: Pure velvety sine sub-bass
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(this._m2f(subMidi), time);

    subGain.gain.setValueAtTime(0.001, time);
    subGain.gain.linearRampToValueAtTime(0.31 * accent, time + 0.02);
    subGain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    subOsc.connect(subGain);
    subGain.connect(this.musicBus);
    subOsc.start(time);
    subOsc.stop(time + dur + 0.03);

    // Layer 2: Warm low-pass filtered analog Moog sawtooth body (smooth, never harsh/buzzy)
    const midOsc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const midGain = this.ctx.createGain();

    midOsc.type = "sawtooth";
    midOsc.frequency.setValueAtTime(this._m2f(midMidi), time);

    filter.type = "lowpass";
    const startCut = bouncy
      ? 620 * accent
      : (clubPunch ? 380 + breath * 260 : 340 + breath * 210) * accent;
    filter.frequency.setValueAtTime(startCut, time);
    filter.frequency.exponentialRampToValueAtTime(140, time + dur);
    filter.Q.setValueAtTime(bouncy ? 2.4 : clubPunch ? 2.6 : 1.8, time);

    midGain.gain.setValueAtTime(0.001, time);
    midGain.gain.linearRampToValueAtTime((clubPunch ? 0.23 : 0.21) * accent, time + 0.016);
    midGain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    midOsc.connect(filter);
    filter.connect(midGain);
    midGain.connect(this.musicBus);
    midOsc.start(time);
    midOsc.stop(time + dur + 0.03);
  }

  _playWarmPluck(midi, time, peak = 0.048, breath = 0.5) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(this._m2f(midi), time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1400 + breath * 500, time);
    filter.frequency.exponentialRampToValueAtTime(480, time + 0.42);

    gain.gain.setValueAtTime(0.0008, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.46);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sidechainBus);
    if (this.dubSend) {
      const sendG = this.ctx.createGain();
      sendG.gain.setValueAtTime(0.65, time);
      gain.connect(sendG);
      sendG.connect(this.dubSend);
    }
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
