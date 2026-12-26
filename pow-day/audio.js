/**
 * Procedural Web Audio synthesizer & 5-track Warehouse Rave / Tech-House music engine for Pow Day.
 * Engineered with real club production techniques:
 * - Analog soft-clip saturation on the kick & sub-bass bus (WaveShaperNode)
 * - Real procedural dark stereo Warehouse Reverb (ConvolverNode)
 * - Heavy sidechain pumping on pads, chords, and reverb tails
 * - Authentic TR-909 metallic hi-hats, warehouse claps, FM/Reese club bass, & dark vocal-formant pads
 * - 8-bar rave noise risers + drop crashes, escalating from 120 BPM (Green) to 180 BPM (Triple Black)
 *   with zero frantic 16th-note video-game arps.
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

    // Warehouse rave master buses
    this.lowBus = null;         // Kick + saturated sub/Reese bass
    this.lowSat = null;         // Warm analog WaveShaper overdrive
    this.sidechainBus = null;   // Chords, vocal pads, reverb & dub returns (pumps hard with kick!)
    this.drumTopBus = null;     // Claps, percussion, risers
    this.hatBus = null;         // Metallic 909 hats
    this.reverbSend = null;     // Stereo dark warehouse reverb send
    this.reverbNode = null;
    this.reverbReturn = null;
    this.dubSend = null;        // BPM-synced dub delay send
    this.dubDelay = null;
    this.dubFilter = null;
    this.dubFeedback = null;
    this.dubWet = null;
    this.bassShelf = null;
    this.masterFilter = null;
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
        name: "Sunset Rave Warmup",
        bpm: 120,
        bassBoost: 6.5,
        reverbWet: 0.42,
        dubWet: 0.28,
        hatGain: 0.78,
        sidechainDepth: 0.38,
        kickDrive: 1.0,
        hatMode: "club909",
        bassMode: "techBounce",
        stabMode: "deepHouse",
        padCut: 520,
        // Deep Ibiza sunset house: Fm9 -> Abmaj7 -> Ebmaj7 -> Cm7
        chords: [
          { sub: 29, bass: 41, pad: [48, 53, 56, 60], stab: [48, 53, 56, 60] },
          { sub: 32, bass: 44, pad: [51, 56, 60, 63], stab: [51, 56, 60, 63] },
          { sub: 27, bass: 39, pad: [51, 55, 58, 62], stab: [51, 55, 58, 62] },
          { sub: 36, bass: 36, pad: [48, 51, 55, 58], stab: [48, 51, 55, 58] },
        ],
      },
      blue: {
        id: "blue",
        name: "Bluebird Club",
        bpm: 126,
        bassBoost: 7.2,
        reverbWet: 0.44,
        dubWet: 0.26,
        hatGain: 0.84,
        sidechainDepth: 0.34,
        kickDrive: 1.08,
        hatMode: "techGroove",
        bassMode: "fmTechHouse",
        stabMode: "m1Organ",
        padCut: 540,
        // Peak tech-house club vibe: Em7 -> Cmaj7 -> Am7 -> Bm7
        chords: [
          { sub: 28, bass: 40, pad: [47, 52, 55, 59], stab: [47, 52, 55, 59] },
          { sub: 36, bass: 36, pad: [48, 52, 55, 59], stab: [48, 52, 55, 59] },
          { sub: 33, bass: 45, pad: [48, 52, 55, 57], stab: [48, 52, 55, 57] },
          { sub: 35, bass: 35, pad: [47, 50, 54, 57], stab: [47, 50, 54, 57] },
        ],
      },
      black: {
        id: "black",
        name: "Take My Pulse",
        bpm: 134,
        bassBoost: 7.8,
        reverbWet: 0.5,
        dubWet: 0.3,
        hatGain: 0.88,
        sidechainDepth: 0.28,
        kickDrive: 1.16,
        hatMode: "warehouse909",
        bassMode: "darkReese",
        stabMode: "raveDark",
        padCut: 480,
        // Dark underground warehouse house: Fm9 -> Fm6 -> Dbmaj7 -> Cm7
        chords: [
          { sub: 29, bass: 41, pad: [48, 53, 56, 60], stab: [48, 53, 56, 60] },
          { sub: 29, bass: 41, pad: [48, 53, 56, 59], stab: [48, 53, 56, 59] },
          { sub: 37, bass: 37, pad: [49, 53, 56, 60], stab: [49, 53, 56, 60] },
          { sub: 36, bass: 36, pad: [48, 51, 55, 58], stab: [48, 51, 55, 58] },
        ],
      },
      "double-black": {
        id: "double-black",
        name: "Warehouse Afterhours",
        bpm: 150,
        bassBoost: 8.4,
        reverbWet: 0.52,
        dubWet: 0.26,
        hatGain: 0.92,
        sidechainDepth: 0.24,
        kickDrive: 1.24,
        hatMode: "offbeatSlam",
        bassMode: "raveOffbeat",
        stabMode: "raveDark",
        padCut: 460,
        // Hard peak-time warehouse house: Cm9 -> Cm6 -> Abmaj7 -> Gm7
        chords: [
          { sub: 36, bass: 36, pad: [48, 51, 55, 58], stab: [48, 51, 55, 58] },
          { sub: 36, bass: 36, pad: [48, 51, 54, 58], stab: [48, 51, 54, 58] },
          { sub: 32, bass: 44, pad: [48, 51, 56, 60], stab: [48, 51, 56, 60] },
          { sub: 31, bass: 43, pad: [46, 50, 55, 58], stab: [46, 50, 55, 58] },
        ],
      },
      "triple-black": {
        id: "triple-black",
        name: "Midnight Rave Overdrive",
        bpm: 180,
        bassBoost: 8.8,
        reverbWet: 0.54,
        dubWet: 0.24,
        hatGain: 0.94,
        sidechainDepth: 0.22,
        kickDrive: 1.3,
        hatMode: "offbeatSlam",
        bassMode: "raveAnthem180",
        stabMode: "raveAnthem",
        padCut: 500,
        // Massive 180 BPM dark warehouse rave anthem (spacious quarter/off-beat phrasing—ZERO 16th-note chatter!)
        chords: [
          { sub: 28, bass: 40, pad: [47, 52, 55, 59], stab: [47, 52, 55, 59] },
          { sub: 28, bass: 40, pad: [47, 52, 55, 58], stab: [47, 52, 55, 58] },
          { sub: 36, bass: 36, pad: [48, 52, 55, 59], stab: [48, 52, 55, 59] },
          { sub: 35, bass: 35, pad: [47, 50, 54, 59], stab: [47, 50, 54, 59] },
        ],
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
    if (this.hatBus) {
      this.hatBus.gain.setTargetAtTime(track.hatGain, now, 0.08);
    }
    if (this.reverbReturn) {
      this.reverbReturn.gain.setTargetAtTime(track.reverbWet, now, 0.08);
    }
    if (this.dubDelay) {
      // Dotted-8th dub echo (half-note echo on 180 BPM so echoes stay spacious & cavernous)
      const mult = track.bpm >= 165 ? 1.5 : 0.75;
      this.dubDelay.delayTime.setTargetAtTime((60 / track.bpm) * mult, now, 0.06);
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

  _makeSaturationCurve(amount = 1.9) {
    const samples = 1024;
    const curve = new Float32Array(samples);
    const norm = Math.tanh(amount);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * amount) / norm;
    }
    return curve;
  }

  _createWarehouseImpulse(seconds = 1.85, decay = 2.6) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const buffer = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        // Dark concrete warehouse tail with subtle pre-delay and progressive high-frequency damping
        const env = i < rate * 0.015 ? i / (rate * 0.015) : Math.pow(1 - t, decay);
        const white = Math.random() * 2 - 1;
        lp = lp * (0.58 + t * 0.34) + white * (0.42 - t * 0.34);
        data[i] = lp * env;
      }
    }
    return buffer;
  }

  _initMusicNodes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. Low-end Club Bus (Kick + Sub/Reese Bass -> Warm Analog Saturation)
    this.lowBus = this.ctx.createGain();
    this.lowBus.gain.setValueAtTime(1.0, now);

    let lowOut = this.lowBus;
    if (typeof this.ctx.createWaveShaper === "function") {
      this.lowSat = this.ctx.createWaveShaper();
      this.lowSat.curve = this._makeSaturationCurve(1.85);
      this.lowSat.oversample = "2x";
      this.lowBus.connect(this.lowSat);
      lowOut = this.lowSat;
    }

    // 2. Heavy Sidechained Rave Bus (Stabs, Vocal Pads, Warehouse Reverb, Dub Delay)
    this.sidechainBus = this.ctx.createGain();
    this.sidechainBus.gain.setValueAtTime(1.0, now);

    // 3. Top Drum Bus (909 Claps, Risers, Crashes)
    this.drumTopBus = this.ctx.createGain();
    this.drumTopBus.gain.setValueAtTime(1.0, now);

    // 4. Metallic 909 Hi-Hat Bus (crisp & club-tuned, smoothed above 11.5kHz)
    this.hatBus = this.ctx.createGain();
    this.hatBus.gain.setValueAtTime(0.84, now);
    const hatSmooth = this.ctx.createBiquadFilter();
    hatSmooth.type = "lowpass";
    hatSmooth.frequency.setValueAtTime(11400, now);
    hatSmooth.Q.setValueAtTime(0.5, now);
    this.hatBus.connect(hatSmooth);

    // 5. Master Club EQ + Glue Compressor + Output Gain
    this.bassShelf = this.ctx.createBiquadFilter();
    this.bassShelf.type = "lowshelf";
    this.bassShelf.frequency.setValueAtTime(105, now);
    this.bassShelf.gain.setValueAtTime(7.2, now);

    this.masterFilter = this.ctx.createBiquadFilter();
    this.masterFilter.type = "lowpass";
    this.masterFilter.frequency.setValueAtTime(12500, now);
    this.masterFilter.Q.setValueAtTime(0.5, now);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(0.0001, now);

    let masterIn = this.musicGain;
    if (typeof this.ctx.createDynamicsCompressor === "function") {
      this.busComp = this.ctx.createDynamicsCompressor();
      this.busComp.threshold.setValueAtTime(-16, now);
      this.busComp.knee.setValueAtTime(12, now);
      this.busComp.ratio.setValueAtTime(4.0, now);
      this.busComp.attack.setValueAtTime(0.005, now);
      this.busComp.release.setValueAtTime(0.14, now);
      this.busComp.connect(this.musicGain);
      masterIn = this.busComp;
    }

    lowOut.connect(this.bassShelf);
    this.sidechainBus.connect(this.bassShelf);
    this.drumTopBus.connect(this.masterFilter);
    hatSmooth.connect(masterIn);

    this.bassShelf.connect(this.masterFilter);
    this.masterFilter.connect(masterIn);
    this.musicGain.connect(this.ctx.destination);

    // 6. Real Dark Stereo Warehouse Reverb (feeds into sidechainBus so the whole room pumps!)
    if (typeof this.ctx.createConvolver === "function") {
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.setValueAtTime(1.0, now);

      const revHp = this.ctx.createBiquadFilter();
      revHp.type = "highpass";
      revHp.frequency.setValueAtTime(260, now);

      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this._createWarehouseImpulse(1.85, 2.6);

      const revLp = this.ctx.createBiquadFilter();
      revLp.type = "lowpass";
      revLp.frequency.setValueAtTime(2600, now);

      this.reverbReturn = this.ctx.createGain();
      this.reverbReturn.gain.setValueAtTime(0.46, now);

      this.reverbSend.connect(revHp);
      revHp.connect(this.reverbNode);
      this.reverbNode.connect(revLp);
      revLp.connect(this.reverbReturn);
      this.reverbReturn.connect(this.sidechainBus);
    }

    // 7. Dark Dub Delay Send (feeds both sidechainBus & Warehouse Reverb!)
    if (typeof this.ctx.createDelay === "function") {
      this.dubSend = this.ctx.createGain();
      this.dubSend.gain.setValueAtTime(1.0, now);

      this.dubDelay = this.ctx.createDelay(1.5);
      this.dubDelay.delayTime.setValueAtTime((60 / 126) * 0.75, now);

      this.dubFilter = this.ctx.createBiquadFilter();
      this.dubFilter.type = "lowpass";
      this.dubFilter.frequency.setValueAtTime(1450, now);
      this.dubFilter.Q.setValueAtTime(0.7, now);

      this.dubFeedback = this.ctx.createGain();
      this.dubFeedback.gain.setValueAtTime(0.38, now);

      this.dubWet = this.ctx.createGain();
      this.dubWet.gain.setValueAtTime(0.28, now);

      this.dubSend.connect(this.dubDelay);
      this.dubDelay.connect(this.dubFilter);
      this.dubFilter.connect(this.dubFeedback);
      this.dubFeedback.connect(this.dubDelay);
      this.dubFilter.connect(this.dubWet);
      this.dubWet.connect(this.sidechainBus);
      if (this.reverbSend) {
        const dubToRev = this.ctx.createGain();
        dubToRev.gain.setValueAtTime(0.35, now);
        this.dubWet.connect(dubToRev);
        dubToRev.connect(this.reverbSend);
      }
    }

    // 8. Reusable 1.2s white noise buffer (for claps, hats, rave risers, & warehouse crashes)
    const length = Math.floor(this.ctx.sampleRate * 1.2);
    this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  _targetMusicVolume() {
    if (this.muted || !this.musicEnabled || this.musicVolume <= 0.001) return 0.0001;
    const base = this.musicDucked ? 0.25 : 0.48;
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
        this._scheduleRaveStep(track, this.stepIndex, this.nextStepTime, stepDur);
        this.nextStepTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % 128;
      }
    }, 30);
  }

  _triggerSidechain(time, depth, beatDur) {
    if (!this.sidechainBus) return;
    const g = this.sidechainBus.gain;
    g.setValueAtTime(1.0, time);
    g.linearRampToValueAtTime(depth, time + 0.008);
    g.exponentialRampToValueAtTime(1.0, time + Math.min(0.26, beatDur * 0.72));
  }

  _scheduleRaveStep(track, step, time, stepDur) {
    if (!this.ctx || !this.lowBus) return;

    const barIn8 = Math.floor(step / 16); // 0..7
    const bar = barIn8 % 4;
    const bs = step % 16;
    const chord = track.chords[bar];
    const beatDur = stepDur * 4;
    const breath = 0.5 - 0.5 * Math.cos((step / 128) * Math.PI * 2);

    // Bars 4-5 bring in the funky club middle groove; bar 7 builds the rave riser into the drop!
    const isFunkLift = barIn8 === 4 || barIn8 === 5;
    const isRiserBar = barIn8 === 7;
    const isDropHit = step === 0;
    const swing = bs % 2 === 1 ? stepDur * 0.08 : 0;

    // 1. Huge Drop Crash on Bar 1 + Warehouse Riser Sweep on Bar 8!
    if (isDropHit) {
      this._playDropCrash(time, 0.14);
    }
    if (isRiserBar && bs === 8) {
      this._playRaveRiser(time, beatDur * 2.0, 0.13);
    }

    // 2. Massive Saturated 4-on-the-floor Rave/Club Kick + Hard Sidechain Pump
    // On the last beat of bar 7 (step 124), pull the kick for a split second? Keep it slamming on 120-150,
    // and add a dramatic 1-beat rave snare/clap pickup at step 126!
    if (bs % 4 === 0) {
      this._playRaveKick(time, false, track.kickDrive, Math.min(0.32, beatDur * 0.74));
      this._triggerSidechain(time, track.sidechainDepth, beatDur);
    } else if (isFunkLift && track.bpm < 145 && bs === 14) {
      this._playRaveKick(time, true, track.kickDrive * 0.85, Math.min(0.2, beatDur * 0.45));
    }

    // 3. Authentic TR-909 Metallic Hi-Hats (spacious & slamming—ZERO frantic 16th chatter on fast runs!)
    const openDur = Math.min(0.18, beatDur * 0.36);
    if (track.hatMode === "club909") {
      if (bs % 4 === 2) {
        this._play909OpenHat(time, 0.15, openDur);
      } else if (bs === 3 || bs === 11 || bs === 15) {
        this._play909ClosedHat(time + swing, isFunkLift ? 0.068 : 0.052, 0.042);
      }
    } else if (track.hatMode === "techGroove") {
      if (bs % 4 === 2) {
        this._play909OpenHat(time, isFunkLift ? 0.175 : 0.155, openDur);
      } else if (bs % 4 === 3) {
        this._play909ClosedHat(time + swing, 0.065, 0.038);
      } else if (bs % 4 === 1 && isFunkLift) {
        this._play909ClosedHat(time + swing, 0.045, 0.032);
      }
    } else if (track.hatMode === "warehouse909") {
      if (bs % 4 === 2) {
        this._play909OpenHat(time, 0.175, openDur);
      } else if (bs % 4 === 3) {
        this._play909ClosedHat(time + swing, 0.068, 0.036);
      } else if (bs % 4 === 0) {
        this._play909ClosedHat(time, 0.04, 0.03);
      }
    } else {
      // offbeatSlam (Double Black 150 BPM & Triple Black 180 BPM):
      // Pure booming 909 open hat STRICTLY on the off-beats (2, 6, 10, 14) + subtle club ride on Triple Black!
      // ZERO 16th-note clutter so 150 & 180 BPM hit like a colossal European rave!
      if (bs % 4 === 2) {
        this._play909OpenHat(time, 0.185, openDur);
        if (track.bpm >= 170) {
          this._playRaveRide(time, 0.062, Math.min(0.24, beatDur * 0.65));
        }
      }
    }

    // 4. Huge Warehouse 909 Clap on Beats 2 & 4 (+ hype pickup at end of bar 7)
    if (bs === 4 || bs === 12) {
      this._playRaveClap(time, track.bpm >= 145 ? 0.165 : 0.145);
    }
    if (isRiserBar && bs === 14 && track.bpm < 165) {
      this._playRaveClap(time, 0.11);
    }
    if (isFunkLift && track.bpm < 145 && (bs === 7 || bs === 15)) {
      this._playClubRim(time + swing, 0.085);
    }

    // 5. Goosebumps Dark Warehouse Vocal-Formant Rave Pad (pumps hard on every kick!)
    if (bs === 0) {
      this._playRavePad(chord.pad, time, stepDur * 15.8, breath, track.padCut);
    }

    // 6. Fat Saturated Club / Rave Bassline (ZERO rapid 16th notes!)
    if (track.bassMode === "techBounce") {
      // Green (120 BPM): Deep rolling sunset club house bass
      const map = isFunkLift
        ? { 0: [0, 1.9, 0.92, false], 6: [12, 1.5, 0.92, true], 10: [7, 1.8, 0.94, false], 14: [5, 1.7, 0.9, true] }
        : { 0: [0, 2.5, 0.94, false], 6: [0, 2.2, 0.98, true], 10: [7, 2.0, 0.92, false], 14: [3, 1.7, 0.88, false] };
      const h = map[bs];
      if (h) {
        this._playRaveBass(chord.sub, chord.bass + h[0], time + (bs % 4 === 0 ? 0.016 : 0), stepDur * h[1], h[2], breath, {
          fmKnock: h[3],
        });
      }
    } else if (track.bassMode === "fmTechHouse") {
      // Blue (126 BPM): John Summit / Dom Dolla / Fisher FM tech-house groove
      const map = isFunkLift
        ? { 0: [0, 1.8, 0.92, true], 3: [0, 1.5, 0.82, false], 6: [12, 1.5, 0.95, true], 10: [7, 1.8, 0.95, true], 14: [5, 1.7, 0.92, false] }
        : { 0: [0, 2.0, 0.92, true], 3: [0, 1.6, 0.84, false], 6: [0, 2.1, 1.0, true], 10: [7, 1.9, 0.94, true], 14: [5, 1.7, 0.9, false] };
      const h = map[bs];
      if (h) {
        this._playRaveBass(chord.sub, chord.bass + h[0], time + (bs % 4 === 0 ? 0.015 : 0), stepDur * h[1], h[2], breath, {
          fmKnock: h[3],
        });
      }
    } else if (track.bassMode === "darkReese") {
      // Black (134 BPM): Dark hypnotic warehouse Reese / club sub
      const map = isFunkLift
        ? { 2: [0, 1.8, 0.98, false], 6: [12, 1.6, 0.94, true], 10: [3, 1.9, 0.98, false], 14: [7, 1.7, 0.94, true] }
        : { 0: [0, 2.1, 0.9, false], 6: [0, 2.1, 1.0, false], 10: [3, 2.0, 0.96, false], 14: [-2, 1.7, 0.92, false] };
      const h = map[bs];
      if (h) {
        this._playRaveBass(chord.sub, chord.bass + h[0], time + (bs % 4 === 0 ? 0.016 : 0), stepDur * h[1], h[2], breath, {
          reese: true,
          fmKnock: h[3],
        });
      }
    } else if (track.bassMode === "raveOffbeat") {
      // Double Black (150 BPM): Slamming European hard-house off-beat pump ("OOM-BWAH-OOM-BWAH!")
      if (bs === 2 || bs === 6 || bs === 10 || bs === 14) {
        const shift = isFunkLift && bs === 10 ? 7 : bs === 14 ? 3 : 0;
        this._playRaveBass(chord.sub, chord.bass + shift, time, beatDur * 0.56, 1.04, breath, {
          reese: true,
          fmKnock: isFunkLift,
        });
      }
    } else {
      // raveAnthem180 (Triple Black — 180 BPM):
      // Spacious, colossal quarter/off-beat warehouse Reese bass!
      // Plays strictly ONCE per beat on the off-beat (2, 6, 10, 14) — ZERO 8th/16th-note speedcore!
      if (bs === 2 || bs === 6 || bs === 10 || bs === 14) {
        const shift = bs === 14 ? 3 : isFunkLift && bs === 10 ? 7 : 0;
        this._playRaveBass(chord.sub, chord.bass + shift, time, beatDur * 0.62, 1.08, breath, {
          reese: true,
        });
      }
    }

    // 7. Deep Dark Warehouse Chord Stabs / M1 Club Organ (echoes through Reverb + Dub Delay!)
    if (track.stabMode === "deepHouse") {
      if (isFunkLift) {
        if (bs === 0 || bs === 6 || bs === 11 || bs === 14) {
          this._playRaveStab(chord.stab, time + (bs === 11 ? swing : 0), stepDur * 2.2, 0.135, "organ", breath);
        }
      } else if (bs === 0 || bs === 6 || bs === 10) {
        this._playRaveStab(chord.stab, time, stepDur * 2.6, 0.13, "houseStab", breath);
      }
    } else if (track.stabMode === "m1Organ") {
      if (isFunkLift) {
        if (bs === 0 || bs === 3 || bs === 6 || bs === 11 || bs === 14) {
          this._playRaveStab(chord.stab, time + (bs % 2 === 1 ? swing : 0), stepDur * 1.9, 0.145, "organ", breath);
        }
      } else if (bs === 0 || bs === 6 || bs === 10) {
        this._playRaveStab(chord.stab, time, stepDur * 2.2, 0.14, "organ", breath);
      }
    } else if (track.stabMode === "raveDark") {
      if (bs === 0 || bs === 10 || (isFunkLift && bs === 6)) {
        this._playRaveStab(chord.stab, time, beatDur * 0.72, 0.155, "warehouseStab", breath);
      }
    } else {
      // raveAnthem (Triple Black 180 BPM): Huge booming warehouse rave chords — strictly spacious!
      // Only hits on beat 1 (step 0) and once on step 10 every other bar, letting the cavernous reverb roar!
      if (bs === 0) {
        this._playRaveStab(chord.stab, time, beatDur * 1.15, 0.17, "warehouseStab", breath);
      } else if ((bar % 2 === 1 || isFunkLift) && bs === 10) {
        this._playRaveStab(chord.stab, time, beatDur * 0.85, 0.15, "warehouseStab", breath);
      }
    }
  }

  // Massive club/rave kick (saturated sub sweep + punchy beater click)
  _playRaveKick(time, ghost = false, drive = 1.0, dur = 0.28) {
    const safeDur = Math.max(0.14, dur);

    // Sub punch body
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(ghost ? 120 : 158 * Math.min(1.15, drive), time);
    osc.frequency.exponentialRampToValueAtTime(54, time + 0.038);
    osc.frequency.exponentialRampToValueAtTime(36, time + safeDur * 0.88);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime((ghost ? 0.34 : 0.68) * Math.min(1.15, drive), time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.22, time + safeDur * 0.32);
    gain.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    osc.connect(gain);
    gain.connect(this.lowBus);
    osc.start(time);
    osc.stop(time + safeDur + 0.02);

    // Crisp club kick transient click (cuts through laptop speakers & club subwoofers)
    if (!ghost) {
      const clickOsc = this.ctx.createOscillator();
      const clickG = this.ctx.createGain();
      clickOsc.type = "triangle";
      clickOsc.frequency.setValueAtTime(420, time);
      clickOsc.frequency.exponentialRampToValueAtTime(95, time + 0.016);
      clickG.gain.setValueAtTime(0.24, time);
      clickG.gain.exponentialRampToValueAtTime(0.001, time + 0.018);
      clickOsc.connect(clickG);
      clickG.connect(this.lowBus);
      clickOsc.start(time);
      clickOsc.stop(time + 0.024);
    }
  }

  // Authentic Roland TR-909 metallic open hi-hat (inharmonic square cluster + crisp air noise)
  _play909OpenHat(time, volume = 0.16, dur = 0.16) {
    const safeDur = Math.max(0.07, dur);

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(7200, time);

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(9600, time);
    bp.Q.setValueAtTime(0.75, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(volume, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    hp.connect(bp);
    bp.connect(g);
    g.connect(this.hatBus);

    // Crisp filtered noise shimmer
    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.72, time);
      n.connect(ng);
      ng.connect(hp);
      n.start(time);
      n.stop(time + safeDur + 0.02);
    }

    // TR-909 metallic inharmonic square-wave partial cluster!
    const partials = [3120, 4180, 5430, 7120];
    for (let i = 0; i < partials.length; i++) {
      const sq = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      sq.type = "square";
      sq.frequency.setValueAtTime(partials[i], time);
      sg.gain.setValueAtTime(0.09, time);
      sq.connect(sg);
      sg.connect(hp);
      sq.start(time);
      sq.stop(time + safeDur + 0.015);
    }
  }

  _play909ClosedHat(time, volume = 0.06, dur = 0.036) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(8200, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(volume, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.hatBus);
    src.start(time);
    src.stop(time + dur + 0.015);
  }

  _playRaveRide(time, volume = 0.06, dur = 0.22) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(9200, time);
    bp.Q.setValueAtTime(1.6, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(volume, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.hatBus);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  // Huge TR-909 Warehouse Clap (3 micro-bursts + snare punch body + generous warehouse reverb!)
  _playRaveClap(time, volume = 0.15) {
    if (!this.noiseBuffer) return;
    const offsets = [0, 0.009, 0.018];
    offsets.forEach((off, idx) => {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(idx === 2 ? 1280 : 1680, time + off);
      bp.Q.setValueAtTime(1.05, time + off);

      const g = this.ctx.createGain();
      const tail = idx === 2 ? 0.16 : 0.032;
      g.gain.setValueAtTime(0.001, time + off);
      g.gain.linearRampToValueAtTime(idx === 2 ? volume : volume * 0.72, time + off + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, time + off + tail);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.drumTopBus);

      if (idx === 2 && this.reverbSend) {
        const revG = this.ctx.createGain();
        revG.gain.setValueAtTime(0.52, time + off);
        g.connect(revG);
        revG.connect(this.reverbSend);
      }

      src.start(time + off);
      src.stop(time + off + tail + 0.02);
    });

    // Subtle 195Hz club snare punch underneath the clap
    const body = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    body.type = "triangle";
    body.frequency.setValueAtTime(220, time);
    body.frequency.exponentialRampToValueAtTime(135, time + 0.055);
    bg.gain.setValueAtTime(volume * 0.45, time);
    bg.gain.exponentialRampToValueAtTime(0.001, time + 0.065);
    body.connect(bg);
    bg.connect(this.drumTopBus);
    body.start(time);
    body.stop(time + 0.075);
  }

  _playClubRim(time, volume = 0.085) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(480, time);
    osc.frequency.exponentialRampToValueAtTime(190, time + 0.032);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(volume, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
    osc.connect(g);
    g.connect(this.drumTopBus);
    if (this.reverbSend) {
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.35, time);
      g.connect(rg);
      rg.connect(this.reverbSend);
    }
    osc.start(time);
    osc.stop(time + 0.06);
  }

  // Rave White-Noise Riser Sweep leading into the 8-bar drop!
  _playRaveRiser(time, dur, peak = 0.13) {
    if (!this.noiseBuffer) return;
    const safeDur = Math.max(0.35, Math.min(1.15, dur));
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(320, time);
    bp.frequency.exponentialRampToValueAtTime(3800, time + safeDur);
    bp.Q.setValueAtTime(2.4, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.exponentialRampToValueAtTime(peak, time + safeDur * 0.94);
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.sidechainBus);
    if (this.reverbSend) {
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.55, time);
      g.connect(rg);
      rg.connect(this.reverbSend);
    }
    src.start(time);
    src.stop(time + safeDur + 0.02);
  }

  // Huge Dark Warehouse Drop Crash / Downlifter on bar 1!
  _playDropCrash(time, peak = 0.14) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(2400, time);

    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(7800, time);
    lp.frequency.exponentialRampToValueAtTime(1100, time + 1.05);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, time + 1.1);

    src.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(this.sidechainBus);
    if (this.reverbSend) {
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.65, time);
      g.connect(rg);
      rg.connect(this.reverbSend);
    }
    src.start(time);
    src.stop(time + 1.15);
  }

  // Fat Saturated Tech-House / Warehouse Reese Bass (hits in the chest!)
  _playRaveBass(subMidi, midMidi, time, dur, accent = 1.0, breath = 0.5, options = {}) {
    const { reese = false, fmKnock = false } = options;
    const safeDur = Math.max(0.09, dur);

    // Layer 1: Massive pure sub-sine
    const subOsc = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(this._m2f(subMidi), time);
    subG.gain.setValueAtTime(0.001, time);
    subG.gain.linearRampToValueAtTime(0.38 * accent, time + 0.01);
    subG.gain.exponentialRampToValueAtTime(0.001, time + safeDur);
    subOsc.connect(subG);
    subG.connect(this.lowBus);
    subOsc.start(time);
    subOsc.stop(time + safeDur + 0.03);

    // Layer 2: Detuned dual-saw Reese / Moog club growl through resonant filter -> analog saturation
    const flt = this.ctx.createBiquadFilter();
    flt.type = "lowpass";
    const startCut = (reese ? 560 + breath * 360 : 480 + breath * 260) * accent;
    flt.frequency.setValueAtTime(startCut, time);
    flt.frequency.exponentialRampToValueAtTime(115, time + safeDur);
    flt.Q.setValueAtTime(reese ? 3.2 : 2.4, time);

    const midG = this.ctx.createGain();
    midG.gain.setValueAtTime(0.001, time);
    midG.gain.linearRampToValueAtTime((reese ? 0.3 : 0.26) * accent, time + 0.008);
    midG.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    flt.connect(midG);
    midG.connect(this.lowBus);

    const detunes = reese ? [-9, 9] : [-4, 4];
    for (let i = 0; i < detunes.length; i++) {
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = i === 0 ? "sawtooth" : reese ? "sawtooth" : "square";
      osc.frequency.setValueAtTime(this._m2f(midMidi), time);
      osc.detune.setValueAtTime(detunes[i], time);
      og.gain.setValueAtTime(0.5, time);
      osc.connect(og);
      og.connect(flt);
      osc.start(time);
      osc.stop(time + safeDur + 0.03);
    }

    // Layer 3: Woody FM Tech-House Donk transient (Fisher / John Summit club knock!)
    if (fmKnock) {
      const baseF = this._m2f(midMidi);
      const car = this.ctx.createOscillator();
      const mod = this.ctx.createOscillator();
      const modG = this.ctx.createGain();
      const fmG = this.ctx.createGain();

      car.type = "sine";
      mod.type = "sine";
      car.frequency.setValueAtTime(baseF, time);
      mod.frequency.setValueAtTime(baseF * 2.0, time);

      modG.gain.setValueAtTime(baseF * 3.2, time);
      modG.gain.exponentialRampToValueAtTime(1, time + Math.min(0.11, safeDur * 0.7));

      fmG.gain.setValueAtTime(0.001, time);
      fmG.gain.linearRampToValueAtTime(0.24 * accent, time + 0.005);
      fmG.gain.exponentialRampToValueAtTime(0.001, time + Math.min(0.16, safeDur));

      mod.connect(modG);
      modG.connect(car.frequency);
      car.connect(fmG);
      fmG.connect(this.lowBus);

      car.start(time);
      mod.start(time);
      car.stop(time + Math.min(0.18, safeDur + 0.02));
      mod.stop(time + Math.min(0.18, safeDur + 0.02));
    }
  }

  // Deep Dark Warehouse House Chord Stabs & M1 Club Organ (reverberates across the room!)
  _playRaveStab(notes, time, dur, peak = 0.145, style = "houseStab", breath = 0.5) {
    const safeDur = Math.max(0.11, dur);

    const flt = this.ctx.createBiquadFilter();
    flt.type = "lowpass";
    const isOrgan = style === "organ";
    const isWarehouse = style === "warehouseStab";
    const openHz = isOrgan
      ? 2100 + breath * 500
      : isWarehouse
        ? 1650 + breath * 850
        : 1350 + breath * 550;
    const closeHz = isOrgan ? 420 : 280;

    flt.frequency.setValueAtTime(openHz, time);
    flt.frequency.exponentialRampToValueAtTime(closeHz, time + safeDur);
    flt.Q.setValueAtTime(isWarehouse ? 2.4 : 1.5, time);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0008, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.009);
    env.gain.exponentialRampToValueAtTime(0.0008, time + safeDur);

    flt.connect(env);
    env.connect(this.sidechainBus);

    // Send generously into Warehouse Reverb & Dub Delay for massive club space!
    if (this.reverbSend) {
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(isWarehouse ? 0.68 : 0.48, time);
      env.connect(rg);
      rg.connect(this.reverbSend);
    }
    if (this.dubSend) {
      const dg = this.ctx.createGain();
      dg.gain.setValueAtTime(isWarehouse ? 0.42 : 0.34, time);
      env.connect(dg);
      dg.connect(this.dubSend);
    }

    const per = 1 / Math.max(1, notes.length);
    for (let i = 0; i < notes.length; i++) {
      const freq = this._m2f(notes[i]);
      // Thick detuned supersaw / M1 club organ voicing
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      const vg = this.ctx.createGain();

      oscA.type = "sawtooth";
      oscB.type = isOrgan ? "triangle" : "sawtooth";
      oscA.frequency.setValueAtTime(freq, time);
      oscB.frequency.setValueAtTime(isOrgan ? freq * 2 : freq, time);
      oscA.detune.setValueAtTime(-7 + i * 2, time);
      oscB.detune.setValueAtTime(7 - i * 2, time);

      vg.gain.setValueAtTime(per * 0.55, time);
      oscA.connect(vg);
      oscB.connect(vg);
      vg.connect(flt);

      oscA.start(time);
      oscB.start(time);
      oscA.stop(time + safeDur + 0.03);
      oscB.stop(time + safeDur + 0.03);
    }
  }

  // Goosebumps Dark Warehouse Vocal-Formant Rave Pad (pumps hard with the kick!)
  _playRavePad(notes, time, dur, breath, baseCut = 480) {
    const safeDur = Math.max(0.4, dur);

    // Warm low-pass bed
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    const c1 = baseCut * (0.65 + breath * 0.45);
    const c2 = baseCut * (1.25 + breath * 0.75);
    lp.frequency.setValueAtTime(c1, time);
    lp.frequency.linearRampToValueAtTime(c2, time + safeDur * 0.55);
    lp.frequency.linearRampToValueAtTime(c1, time + safeDur);
    lp.Q.setValueAtTime(1.1, time);

    // Subtle vocal-choir formant resonance ("Ooh / Aah" warehouse atmosphere!)
    const formant = this.ctx.createBiquadFilter();
    formant.type = "peaking";
    formant.frequency.setValueAtTime(580 + breath * 260, time);
    formant.Q.setValueAtTime(2.6, time);
    formant.gain.setValueAtTime(6.0, time);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0008, time);
    env.gain.linearRampToValueAtTime(0.115, time + safeDur * 0.25);
    env.gain.linearRampToValueAtTime(0.09, time + safeDur * 0.8);
    env.gain.exponentialRampToValueAtTime(0.0008, time + safeDur);

    lp.connect(formant);
    formant.connect(env);
    env.connect(this.sidechainBus);

    if (this.reverbSend) {
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.6, time);
      env.connect(rg);
      rg.connect(this.reverbSend);
    }

    const per = 1 / Math.max(1, notes.length);
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const vg = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(this._m2f(notes[i]), time);
      osc.detune.setValueAtTime((i - 1.5) * 9.5, time);
      vg.gain.setValueAtTime(per, time);
      osc.connect(vg);
      vg.connect(lp);
      osc.start(time);
      osc.stop(time + safeDur + 0.06);
    }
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
