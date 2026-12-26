/**
 * Procedural Web Audio synthesizer & 5-track trail-matched E-House music engine for Pow Day.
 * Each ski run (Green -> Blue -> Black -> Double Black -> Triple Black) has its own custom beat
 * progressing from upbeat funky deep house to extreme dark party / acid e-house, complete with
 * crisp club hi-hats and a funky syncopated middle groove.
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

    // Audio buses
    this.musicBus = null;
    this.hatBus = null;
    this.bassShelf = null;
    this.darkWarmth = null;
    this.musicGain = null;
    this.noiseBuffer = null;

    // Sequencer state
    this.musicTimer = null;
    this.nextStepTime = 0;
    this.stepIndex = 0; // 0..127 (8 bars; bars 2-3 & 6-7 are the funky middle groove)
    this.currentTrailId = "blue";

    this.tracks = {
      green: {
        id: "green",
        name: "Sunlit Groove",
        bpm: 118,
        bassBoost: 6.5,
        warmthCut: 4800,
        hatGain: 0.84,
        chords: [
          { sub: 41, bass: 53, pad: [53, 57, 60, 64], stab: [53, 57, 60] }, // Fmaj7
          { sub: 43, bass: 55, pad: [55, 59, 62, 64], stab: [55, 59, 62] }, // G6
          { sub: 45, bass: 57, pad: [57, 60, 64, 67], stab: [57, 60, 64] }, // Am7
          { sub: 36, bass: 48, pad: [48, 52, 55, 62], stab: [52, 55, 62] }, // Cadd9
        ],
        hatStyle: "breezyClub",
        afroPerc: true,
        bassMode: "upbeatBounce",
        funkStyle: "rhodesChop",
        hook: [60, 64, 67, 64, 62, 60, 57, 60],
        hookPattern: "upbeatStab",
        cutoffBase: 620,
      },
      blue: {
        id: "blue",
        name: "Bluebird Funk",
        bpm: 121,
        bassBoost: 7.0,
        warmthCut: 4500,
        hatGain: 0.9,
        chords: [
          { sub: 40, bass: 52, pad: [52, 55, 59, 62], stab: [52, 55, 59] }, // Em7
          { sub: 36, bass: 48, pad: [48, 52, 55, 59], stab: [48, 52, 55] }, // Cmaj7
          { sub: 45, bass: 45, pad: [52, 55, 57, 60], stab: [52, 57, 60] }, // Am7
          { sub: 38, bass: 50, pad: [50, 54, 57, 62], stab: [50, 54, 57] }, // D
        ],
        hatStyle: "clubDrive",
        afroPerc: true,
        bassMode: "discoRoll",
        funkStyle: "wahClav",
        hook: [59, 62, 64, 62, 59, 55, 57, 59],
        hookPattern: "upbeatStab",
        cutoffBase: 580,
      },
      black: {
        id: "black",
        name: "Take My Pulse",
        bpm: 123,
        bassBoost: 7.5,
        warmthCut: 4100,
        hatGain: 0.94,
        chords: [
          { sub: 41, bass: 53, pad: [53, 56, 60, 63], stab: [53, 56, 60] }, // Fm7
          { sub: 41, bass: 53, pad: [53, 56, 60, 62], stab: [53, 56, 62] }, // Fm6 dark
          { sub: 37, bass: 49, pad: [49, 53, 56, 60], stab: [49, 53, 56] }, // DbMaj7
          { sub: 36, bass: 48, pad: [48, 51, 55, 58], stab: [48, 51, 55] }, // Cm7
        ],
        hatStyle: "clubDrive",
        afroPerc: true,
        bassMode: "eHouseRoll",
        funkStyle: "wahClav",
        hook: [53, 56, 53, 60, 56, 53, 51, 53],
        hookPattern: "clubStab",
        cutoffBase: 500,
      },
      "double-black": {
        id: "double-black",
        name: "Afterhours Knees",
        bpm: 126,
        bassBoost: 8.2,
        warmthCut: 4000,
        hatGain: 0.98,
        chords: [
          { sub: 36, bass: 48, pad: [48, 51, 55, 58], stab: [48, 51, 55] }, // Cm7
          { sub: 36, bass: 48, pad: [48, 51, 54, 58], stab: [48, 51, 54] }, // Cdim tension
          { sub: 44, bass: 44, pad: [44, 48, 51, 55], stab: [44, 48, 51] }, // Ab
          { sub: 43, bass: 43, pad: [43, 46, 50, 55], stab: [43, 46, 50] }, // Gm
        ],
        hatStyle: "sizzle16",
        afroPerc: false,
        bassMode: "electroPump",
        funkStyle: "slapBreak",
        hook: [48, 51, 55, 51, 48, 46, 48, 51],
        hookPattern: "darkArp",
        cutoffBase: 470,
      },
      "triple-black": {
        id: "triple-black",
        name: "Black Diamond Overdrive",
        bpm: 130,
        bassBoost: 8.8,
        warmthCut: 4300,
        hatGain: 1.05,
        chords: [
          { sub: 40, bass: 52, pad: [52, 55, 59, 62], stab: [52, 55, 59] }, // Em7
          { sub: 40, bass: 52, pad: [52, 55, 58, 62], stab: [52, 55, 58] }, // dark tension
          { sub: 36, bass: 48, pad: [48, 52, 55, 59], stab: [48, 52, 55] }, // Cmaj7
          { sub: 35, bass: 47, pad: [47, 51, 54, 59], stab: [47, 51, 54] }, // B dark
        ],
        hatStyle: "rideParty",
        afroPerc: false,
        bassMode: "acidRoll",
        funkStyle: "slapBreak",
        hook: [52, 55, 59, 55, 52, 50, 52, 55],
        hookPattern: "darkArp",
        cutoffBase: 540,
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
    if (this.darkWarmth) {
      this.darkWarmth.frequency.setTargetAtTime(track.warmthCut, now, 0.08);
    }
    if (this.hatBus) {
      this.hatBus.gain.setTargetAtTime(track.hatGain, now, 0.08);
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

    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.setValueAtTime(1.0, this.ctx.currentTime);

    this.bassShelf = this.ctx.createBiquadFilter();
    this.bassShelf.type = "lowshelf";
    this.bassShelf.frequency.setValueAtTime(120, this.ctx.currentTime);
    this.bassShelf.gain.setValueAtTime(7.2, this.ctx.currentTime);

    this.darkWarmth = this.ctx.createBiquadFilter();
    this.darkWarmth.type = "lowpass";
    this.darkWarmth.frequency.setValueAtTime(4200, this.ctx.currentTime);
    this.darkWarmth.Q.setValueAtTime(0.55, this.ctx.currentTime);

    // Dedicated crisp hi-hat bus so hats sizzle cleanly without making synths harsh
    this.hatBus = this.ctx.createGain();
    this.hatBus.gain.setValueAtTime(0.92, this.ctx.currentTime);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

    this.musicBus.connect(this.bassShelf);
    this.bassShelf.connect(this.darkWarmth);
    this.darkWarmth.connect(this.musicGain);
    this.hatBus.connect(this.musicGain);
    this.musicGain.connect(this.ctx.destination);

    const length = Math.floor(this.ctx.sampleRate * 0.45);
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
        this._scheduleTrackStep(track, this.stepIndex, this.nextStepTime, stepDur);
        this.nextStepTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % 128;
      }
    }, 35);
  }

  _scheduleTrackStep(track, step, time, stepDur) {
    if (!this.ctx || !this.musicBus) return;

    const barIn8 = Math.floor(step / 16); // 0..7
    const bar = barIn8 % 4;
    const bs = step % 16;
    const chord = track.chords[bar];
    const breath = 0.5 - 0.5 * Math.cos((step / 128) * Math.PI * 2);

    // Bars 2-3 & 6-7 unlock the funky syncopated middle pocket!
    const isFunkPocket = barIn8 === 2 || barIn8 === 3 || barIn8 === 6 || barIn8 === 7;
    const isExtreme = track.id === "double-black" || track.id === "triple-black";

    // 1. Kick drum (4-on-the-floor + funky syncopated ghost kick in the middle)
    if (bs % 4 === 0) {
      this._playClubKick(time, false, isExtreme);
    } else if (isFunkPocket && (bs === 10 || bs === 14)) {
      this._playClubKick(time, true, isExtreme);
    }

    // 2. Crisp Driving Club Hi-Hats (progresses from breezy Green to blazing Triple Black rides!)
    const swing = bs % 2 === 1 ? stepDur * 0.085 : 0;
    if (track.hatStyle === "breezyClub") {
      if (bs % 4 === 2) this._playOpenHat(time, isFunkPocket ? 0.125 : 0.11, 0.135);
      else if (bs % 4 === 3) this._playClosedHat(time + swing, isFunkPocket ? 0.068 : 0.052, 0.04);
      else if (bs % 4 === 1 && isFunkPocket) this._playClosedHat(time + swing, 0.045, 0.032);
    } else if (track.hatStyle === "clubDrive") {
      if (bs % 4 === 2) this._playOpenHat(time, isFunkPocket ? 0.155 : 0.135, 0.15);
      else if (bs % 4 === 3) this._playClosedHat(time + swing, isFunkPocket ? 0.085 : 0.068, 0.044);
      else if (bs % 4 === 1) this._playClosedHat(time + swing, isFunkPocket ? 0.062 : 0.042, 0.035);
      else this._playClosedHat(time, 0.038, 0.03);
    } else if (track.hatStyle === "sizzle16") {
      if (bs % 4 === 2) this._playOpenHat(time, isFunkPocket ? 0.17 : 0.15, 0.165);
      else this._playClosedHat(time + swing, bs % 2 === 1 ? (isFunkPocket ? 0.092 : 0.078) : 0.048, 0.042);
    } else if (track.hatStyle === "rideParty") {
      if (bs % 4 === 2) {
        this._playOpenHat(time, 0.165, 0.165);
        this._playRide(time, isFunkPocket ? 0.072 : 0.056);
      } else {
        this._playClosedHat(time + swing, bs % 4 === 3 ? 0.09 : 0.052, 0.04);
      }
    }

    // 3. Punchy house club clap on 2 & 4 + funky rimshots + optional Afro congas
    if (bs === 4 || bs === 12) {
      this._playClubClap(time, isExtreme ? 0.135 : 0.11);
    }
    if (isFunkPocket) {
      if (bs === 7 || bs === 15) this._playFunkRim(time + swing, 0.11);
      if (bs === 10) this._playConga(time, 250, 0.105);
    }
    if (track.afroPerc) {
      if (bs === 3 || bs === 11) this._playConga(time, 180, 0.105);
      if (bs === 6 || bs === 14) this._playConga(time, 230, 0.088);
    }

    // 4. Warm breathing pad across each bar
    if (bs === 0) {
      this._playDarkPad(chord.pad, time, stepDur * 15.8, breath, track.cutoffBase);
    }

    // 5. Bassline: trail-matched groove -> slappy octave funk bass in the middle!
    if (isFunkPocket) {
      const funkBass = {
        0: [0, 1.4, 1.0, false],
        2: [12, 1.1, 0.88, true],
        3: [0, 1.2, 0.85, false],
        6: [3, 1.6, 1.0, true],
        7: [5, 1.1, 0.85, true],
        9: [0, 1.2, 0.82, false],
        10: [12, 1.4, 0.96, true],
        13: [10, 1.2, 0.88, true],
        14: [7, 1.6, 0.98, true],
      };
      const fh = funkBass[bs];
      if (fh) {
        const subM = fh[0] >= 12 ? chord.sub : chord.sub + (fh[0] <= 5 ? fh[0] : 0);
        this._playClubBass(subM, chord.bass + fh[0], time + (bs % 4 === 0 ? 0.015 : 0), stepDur * fh[1], fh[2], breath, {
          funkySlap: fh[3],
          acid: track.bassMode === "acidRoll",
        });
      }
    } else {
      const acid = track.bassMode === "acidRoll";
      if (track.bassMode === "upbeatBounce") {
        const map = { 0: [0, 2.6, 0.95], 6: [0, 2.2, 0.95], 10: [7, 2.2, 0.9], 14: [5, 1.6, 0.85] };
        const h = map[bs];
        if (h) this._playClubBass(chord.sub, chord.bass + h[0], time + (bs % 4 === 0 ? 0.018 : 0), stepDur * h[1], h[2], breath);
      } else if (track.bassMode === "discoRoll") {
        const map = { 0: [0, 1.6, 0.95], 2: [12, 1.2, 0.8], 6: [0, 2.0, 1], 10: [7, 1.8, 0.92], 14: [5, 1.6, 0.9] };
        const h = map[bs];
        if (h) this._playClubBass(chord.sub, chord.bass + h[0], time + (bs % 4 === 0 ? 0.016 : 0), stepDur * h[1], h[2], breath, { funkySlap: h[0] === 12 });
      } else if (track.bassMode === "eHouseRoll") {
        const map = { 0: [0, 2.2, 0.95], 3: [0, 1.6, 0.85], 6: [0, 2.1, 1], 8: [0, 1.8, 0.82], 10: [3, 2.0, 0.95], 14: [-2, 1.7, 0.9] };
        const h = map[bs];
        if (h) this._playClubBass(chord.sub, chord.bass + h[0], time + (bs % 4 === 0 ? 0.018 : 0), stepDur * h[1], h[2], breath);
      } else if (track.bassMode === "electroPump") {
        const map = { 2: [0, 1.9, 1], 6: [0, 1.9, 1], 10: [0, 1.9, 1], 14: [3, 1.7, 0.95], 15: [0, 0.9, 0.7] };
        const h = map[bs];
        if (h) this._playClubBass(chord.sub, chord.bass + h[0], time, stepDur * h[1], h[2], breath);
      } else {
        // acidRoll (Triple Black extreme drive!)
        if (bs % 2 === 0) {
          const acc = bs % 4 === 0 ? 0.78 : 1.05;
          const shift = bs === 14 ? 7 : bs === 6 ? 12 : 0;
          this._playClubBass(chord.sub, chord.bass + shift, time + (bs % 4 === 0 ? 0.016 : 0), stepDur * 1.68, acc, breath, { acid: true });
        }
      }
    }

    // 6. Funky middle Wah-Clav / Rhodes Chop + Main Track Synth Stabs/Arps
    if (isFunkPocket) {
      if (track.funkStyle === "wahClav") {
        if (bs === 3 || bs === 6 || bs === 11 || bs === 14) {
          this._playFunkWahClav(chord.stab, time + swing, stepDur * 1.65, 0.165, bs === 6 || bs === 14 ? 1.12 : 0.88);
        }
      } else if (track.funkStyle === "rhodesChop") {
        if (bs === 0 || bs === 3 || bs === 6 || bs === 9 || bs === 14) {
          this._playFunkWahClav(chord.pad, time + swing, stepDur * 1.5, 0.14, bs === 3 || bs === 9 ? 1.05 : 0.82);
        }
      } else {
        // slapBreak
        if (bs === 2 || bs === 6 || bs === 11 || bs === 15) {
          this._playFunkWahClav(chord.stab, time + swing, stepDur * 1.4, 0.16, 1.05);
        }
      }
    } else {
      const hNote = track.hook[Math.floor(bs / 2) % track.hook.length];
      if (track.hookPattern === "upbeatStab") {
        if (bs === 0 || bs === 6 || bs === 10) {
          this._playClubSynth(chord.stab, time, stepDur * 2.6, 0.095 + breath * 0.035, breath, track.cutoffBase, true);
        }
        if (bs === 2 || bs === 10 || bs === 14) {
          this._playClubSynth(hNote, time, stepDur * 2.2, 0.085, breath, track.cutoffBase, true);
        }
      } else if (track.hookPattern === "clubStab") {
        if (bs === 0 || bs === 6 || bs === 10) {
          this._playClubSynth(chord.stab, time, stepDur * 2.2, 0.1 + breath * 0.04, breath, track.cutoffBase, false);
        }
        if (bs === 3 || bs === 14) {
          this._playClubSynth(hNote, time, stepDur * 2.0, 0.085, breath, track.cutoffBase, false);
        }
      } else {
        // darkArp (Double Black & Triple Black)
        if (bs % 2 === 0) {
          this._playClubSynth(hNote, time, stepDur * 1.85, 0.075 + breath * 0.045, breath, track.cutoffBase, false);
        }
      }
    }
  }

  _playClubKick(time, ghost = false, heavy = false) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(ghost ? 116 : heavy ? 142 : 128, time);
    osc.frequency.exponentialRampToValueAtTime(50, time + 0.045);
    osc.frequency.exponentialRampToValueAtTime(37, time + 0.24);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(ghost ? 0.35 : heavy ? 0.62 : 0.54, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.14, time + 0.085);
    g.gain.exponentialRampToValueAtTime(0.001, time + (ghost ? 0.2 : 0.3));

    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.32);
  }

  _playOpenHat(time, vol = 0.145, dur = 0.16) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(6400, time);

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(8600, time);
    bp.Q.setValueAtTime(0.9, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(hp);
    hp.connect(bp);
    bp.connect(g);
    g.connect(this.hatBus);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  _playClosedHat(time, vol = 0.075, dur = 0.042) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(7600, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.hatBus);
    src.start(time);
    src.stop(time + dur + 0.015);
  }

  _playRide(time, vol = 0.055) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(9800, time);
    bp.Q.setValueAtTime(1.8, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.hatBus);
    src.start(time);
    src.stop(time + 0.26);
  }

  _playClubClap(time, vol = 0.12) {
    if (!this.noiseBuffer) return;
    [0, 0.012].forEach((offset, idx) => {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(idx === 0 ? 1550 : 1280, time + offset);
      bp.Q.setValueAtTime(1.2, time + offset);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, time + offset);
      g.gain.linearRampToValueAtTime(idx === 0 ? vol * 0.75 : vol, time + offset + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, time + offset + (idx === 0 ? 0.04 : 0.14));
      src.connect(bp);
      bp.connect(g);
      g.connect(this.musicBus);
      src.start(time + offset);
      src.stop(time + offset + 0.16);
    });
  }

  _playFunkRim(time, vol = 0.11) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(420, time);
    osc.frequency.exponentialRampToValueAtTime(160, time + 0.045);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.065);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.08);
  }

  _playConga(time, pitchHz, vol = 0.11) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(pitchHz * 1.28, time);
    osc.frequency.exponentialRampToValueAtTime(pitchHz, time + 0.045);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.14);
  }

  _playFunkWahClav(notes, time, dur, peak = 0.16, accent = 1.0) {
    const flt = this.ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(340, time);
    flt.frequency.exponentialRampToValueAtTime(1320 * accent, time + dur * 0.35);
    flt.frequency.exponentialRampToValueAtTime(420, time + dur);
    flt.Q.setValueAtTime(2.7, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(peak * accent, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);

    flt.connect(g);
    g.connect(this.musicBus);

    const per = 1 / Math.max(1, notes.length);
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const vg = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(this._m2f(notes[i]), time);
      osc.detune.setValueAtTime((i - 1) * 4, time);
      vg.gain.setValueAtTime(per, time);
      osc.connect(vg);
      vg.connect(flt);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    }
  }

  _playClubBass(subMidi, midMidi, time, dur, accent, breath, options = {}) {
    const { acid = false, funkySlap = false } = options;

    const subOsc = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(this._m2f(subMidi), time);
    subG.gain.setValueAtTime(0.001, time);
    subG.gain.linearRampToValueAtTime((funkySlap ? 0.35 : 0.38) * accent, time + 0.014);
    subG.gain.exponentialRampToValueAtTime(0.001, time + dur);
    subOsc.connect(subG);
    subG.connect(this.musicBus);
    subOsc.start(time);
    subOsc.stop(time + dur + 0.03);

    const saw = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const midG = this.ctx.createGain();
    saw.type = "sawtooth";
    saw.frequency.setValueAtTime(this._m2f(midMidi), time);

    flt.type = "lowpass";
    const cut = funkySlap
      ? 960 * accent
      : (acid ? 480 + breath * 540 : 320 + breath * 300) * accent;
    flt.frequency.setValueAtTime(cut, time);
    flt.frequency.exponentialRampToValueAtTime(125, time + dur);
    flt.Q.setValueAtTime(funkySlap ? 3.8 : acid ? 5.2 : 2.3, time);

    midG.gain.setValueAtTime(0.001, time);
    midG.gain.linearRampToValueAtTime((funkySlap ? 0.29 : 0.25) * accent, time + 0.008);
    midG.gain.exponentialRampToValueAtTime(0.001, time + dur);

    saw.connect(flt);
    flt.connect(midG);
    midG.connect(this.musicBus);
    saw.start(time);
    saw.stop(time + dur + 0.03);
  }

  _playDarkPad(notes, time, dur, breath, baseCut) {
    const flt = this.ctx.createBiquadFilter();
    flt.type = "lowpass";
    const c1 = baseCut * (0.6 + breath * 0.55);
    const c2 = baseCut * (0.95 + breath * 0.75);
    flt.frequency.setValueAtTime(c1, time);
    flt.frequency.linearRampToValueAtTime(c2, time + dur * 0.55);
    flt.frequency.linearRampToValueAtTime(c1, time + dur);

    const pg = this.ctx.createGain();
    pg.gain.setValueAtTime(0.0008, time);
    pg.gain.linearRampToValueAtTime(0.11, time + dur * 0.28);
    pg.gain.linearRampToValueAtTime(0.08, time + dur * 0.8);
    pg.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    flt.connect(pg);
    pg.connect(this.musicBus);

    const per = 1 / Math.max(1, notes.length);
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const vg = this.ctx.createGain();
      osc.type = i % 2 === 0 ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(this._m2f(notes[i]), time);
      osc.detune.setValueAtTime((i - 1.5) * 6.5, time);
      vg.gain.setValueAtTime(per, time);
      osc.connect(vg);
      vg.connect(flt);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    }
  }

  _playClubSynth(notesOrMidi, time, dur, peak, breath, baseCut, warmTri = false) {
    const arr = Array.isArray(notesOrMidi) ? notesOrMidi : [notesOrMidi];
    const flt = this.ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(baseCut * (1.05 + breath * 1.4), time);
    flt.frequency.exponentialRampToValueAtTime(220, time + dur);
    flt.Q.setValueAtTime(warmTri ? 1.2 : 2.0, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0008, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    flt.connect(g);
    g.connect(this.musicBus);

    const per = 1 / arr.length;
    for (let i = 0; i < arr.length; i++) {
      const osc = this.ctx.createOscillator();
      const vg = this.ctx.createGain();
      osc.type = warmTri ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(this._m2f(arr[i]), time);
      osc.detune.setValueAtTime((i - 1) * 5.5, time);
      vg.gain.setValueAtTime(per, time);
      osc.connect(vg);
      vg.connect(flt);
      osc.start(time);
      osc.stop(time + dur + 0.03);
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
