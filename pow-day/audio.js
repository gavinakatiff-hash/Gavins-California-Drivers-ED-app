/**
 * Procedural Web Audio synthesizer & 5-track trail-matched Brass/E-House music engine for Pow Day.
 * Progresses from a chill 100 BPM sunlit sax & tuba groove on Green all the way up to
 * a blistering 225 BPM dark acid & brass party overdrive on Triple Black!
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
        bpm: 100,
        bassBoost: 6.5,
        warmthCut: 4800,
        hatGain: 0.82,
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
        useTuba: true,
        useSax: true,
        useBrassStab: false,
        // Warm, chill tenor sax riff in A minor / C major
        saxRiff: { 0: [64, 3.4], 6: [67, 2.4], 10: [69, 3.6], 18: [67, 2.8], 24: [64, 3.2], 32: [60, 3.2], 38: [64, 2.4], 42: [67, 3.8], 50: [64, 2.6], 56: [62, 3.4] },
        hook: [60, 64, 67, 64, 62, 60, 57, 60],
        hookPattern: "upbeatStab",
        cutoffBase: 620,
      },
      blue: {
        id: "blue",
        name: "Bluebird Funk",
        bpm: 124,
        bassBoost: 7.2,
        warmthCut: 4600,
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
        useTuba: true,
        useSax: true,
        useBrassStab: true,
        // Catchy groovy funk-house sax melody!
        saxRiff: { 2: [64, 2.6], 6: [67, 2.4], 10: [71, 3.4], 18: [67, 2.4], 22: [64, 3.0], 34: [69, 2.6], 38: [67, 2.2], 42: [64, 3.2], 50: [62, 2.4], 54: [66, 3.2], 60: [67, 2.8] },
        hook: [59, 62, 64, 62, 59, 55, 57, 59],
        hookPattern: "upbeatStab",
        cutoffBase: 580,
      },
      black: {
        id: "black",
        name: "Take My Pulse",
        bpm: 152,
        bassBoost: 7.6,
        warmthCut: 4200,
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
        useTuba: true,
        useSax: true,
        useBrassStab: true,
        // Moody, dark F-minor club saxophone licks!
        saxRiff: { 0: [60, 3.2], 6: [63, 2.6], 10: [65, 3.4], 20: [63, 2.8], 26: [60, 3.4], 32: [61, 3.0], 38: [60, 2.6], 44: [56, 3.4], 50: [58, 2.8], 56: [60, 3.6] },
        hook: [53, 56, 53, 60, 56, 53, 51, 53],
        hookPattern: "clubStab",
        cutoffBase: 500,
      },
      "double-black": {
        id: "double-black",
        name: "Afterhours Knees",
        bpm: 186,
        bassBoost: 8.2,
        warmthCut: 4100,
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
        useTuba: true,
        useSax: true,
        useBrassStab: true,
        // Punchy dark C-minor brass-house sax hook!
        saxRiff: { 0: [60, 3.0], 8: [63, 2.6], 12: [62, 2.8], 18: [60, 3.2], 26: [58, 3.0], 32: [56, 3.2], 40: [60, 2.8], 48: [58, 3.0], 56: [55, 3.6] },
        hook: [48, 51, 55, 51, 48, 46, 48, 51],
        hookPattern: "darkArp",
        cutoffBase: 470,
      },
      "triple-black": {
        id: "triple-black",
        name: "Black Diamond Overdrive",
        bpm: 225,
        bassBoost: 8.8,
        warmthCut: 4400,
        hatGain: 1.04,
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
        useTuba: true,
        useSax: true,
        useBrassStab: true,
        // Fiery 225 BPM adrenaline horn/sax lead blasts!
        saxRiff: { 0: [64, 3.2], 6: [67, 2.4], 12: [64, 2.8], 16: [63, 3.0], 24: [64, 3.2], 32: [67, 3.2], 40: [64, 2.8], 48: [62, 3.0], 54: [63, 2.6], 60: [64, 3.4] },
        hook: [52, 55, 59, 55, 52, 50, 52, 55],
        hookPattern: "darkArp",
        cutoffBase: 550,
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

    // Dedicated crisp hi-hat bus so hats sizzle cleanly without making synths/horns harsh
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
    }, 30);
  }

  _scheduleTrackStep(track, step, time, stepDur) {
    if (!this.ctx || !this.musicBus) return;

    const barIn8 = Math.floor(step / 16); // 0..7
    const bar = barIn8 % 4;
    const bs = step % 16;
    const chord = track.chords[bar];
    const breath = 0.5 - 0.5 * Math.cos((step / 128) * Math.PI * 2);

    // Bars 2-3 & 6-7 unlock the funky syncopated middle pocket (plus Sax & Tuba showcase!)
    const isFunkPocket = barIn8 === 2 || barIn8 === 3 || barIn8 === 6 || barIn8 === 7;
    const isExtreme = track.id === "double-black" || track.id === "triple-black";
    const beatDur = stepDur * 4;

    // 1. Kick drum (4-on-the-floor + funky syncopated ghost kick in the middle)
    if (bs % 4 === 0) {
      this._playClubKick(time, false, isExtreme, Math.min(0.3, beatDur * 0.62));
    } else if (isFunkPocket && (bs === 10 || bs === 14)) {
      this._playClubKick(time, true, isExtreme, Math.min(0.2, beatDur * 0.45));
    }

    // 2. Crisp Driving Club Hi-Hats (scales cleanly from 100 BPM breezy to 225 BPM overdrive!)
    const swing = bs % 2 === 1 ? stepDur * 0.08 : 0;
    const openDur = Math.min(0.16, stepDur * 1.45);
    const closedDur = Math.min(0.044, stepDur * 0.55);

    if (track.hatStyle === "breezyClub") {
      if (bs % 4 === 2) this._playOpenHat(time, isFunkPocket ? 0.125 : 0.11, openDur);
      else if (bs % 4 === 3) this._playClosedHat(time + swing, isFunkPocket ? 0.068 : 0.052, closedDur);
      else if (bs % 4 === 1 && isFunkPocket) this._playClosedHat(time + swing, 0.045, closedDur);
    } else if (track.hatStyle === "clubDrive") {
      if (bs % 4 === 2) this._playOpenHat(time, isFunkPocket ? 0.155 : 0.135, openDur);
      else if (bs % 4 === 3) this._playClosedHat(time + swing, isFunkPocket ? 0.085 : 0.068, closedDur);
      else if (bs % 4 === 1) this._playClosedHat(time + swing, isFunkPocket ? 0.062 : 0.042, closedDur);
      else this._playClosedHat(time, 0.038, closedDur);
    } else if (track.hatStyle === "sizzle16") {
      if (bs % 4 === 2) this._playOpenHat(time, isFunkPocket ? 0.165 : 0.145, openDur);
      else this._playClosedHat(time + swing, bs % 2 === 1 ? (isFunkPocket ? 0.085 : 0.072) : 0.045, closedDur);
    } else if (track.hatStyle === "rideParty") {
      if (bs % 4 === 2) {
        this._playOpenHat(time, 0.16, openDur);
        this._playRide(time, isFunkPocket ? 0.068 : 0.052, Math.min(0.22, stepDur * 2.1));
      } else {
        this._playClosedHat(time + swing, bs % 4 === 3 ? 0.085 : 0.048, closedDur);
      }
    }

    // 3. Punchy house club clap on 2 & 4 + funky rimshots + Afro congas
    if (bs === 4 || bs === 12) {
      this._playClubClap(time, isExtreme ? 0.13 : 0.11, Math.min(0.14, stepDur * 1.4));
    }
    if (isFunkPocket) {
      if (bs === 7 || bs === 15) this._playFunkRim(time + swing, 0.105);
      if (bs === 10) this._playConga(time, 250, 0.1);
    }
    if (track.afroPerc) {
      if (bs === 3 || bs === 11) this._playConga(time, 180, 0.105);
      if (bs === 6 || bs === 14) this._playConga(time, 230, 0.088);
    }

    // 4. Warm breathing pad across each bar
    if (bs === 0) {
      this._playDarkPad(chord.pad, time, stepDur * 15.6, breath, track.cutoffBase);
    }

    // 5. Fat Funky Tuba Bass Accents + Rolling Club Bass!
    if (track.useTuba) {
      if (isFunkPocket) {
        // Bouncy brass-house tuba walking hits in the funky middle pocket!
        const tubaWalk = {
          0: [0, 1.9, 1.0],
          6: [3, 1.8, 0.92],
          10: [7, 1.9, 0.96],
          14: [5, 1.6, 0.9],
        };
        const th = tubaWalk[bs];
        if (th) {
          this._playTuba(chord.sub + th[0], time, stepDur * th[1], th[2]);
        }
      } else if (bs === 0 || bs === 10 || (isExtreme && bs === 6)) {
        // Deep brassy tuba punches anchoring the downbeat & syncopation
        const shift = bs === 10 ? 7 : bs === 6 ? 3 : 0;
        this._playTuba(chord.sub + shift, time, stepDur * 2.3, bs === 0 ? 0.95 : 0.8);
      }
    }

    // Synth sub/analog bass layer (locks tightly with the tuba!)
    if (isFunkPocket) {
      const funkBass = {
        0: [0, 1.4, 0.9, false],
        2: [12, 1.1, 0.86, true],
        3: [0, 1.2, 0.82, false],
        6: [3, 1.6, 0.95, true],
        7: [5, 1.1, 0.82, true],
        10: [12, 1.4, 0.92, true],
        13: [10, 1.2, 0.85, true],
        14: [7, 1.6, 0.94, true],
      };
      const fh = funkBass[bs];
      if (fh) {
        const subM = fh[0] >= 12 ? chord.sub : chord.sub + (fh[0] <= 5 ? fh[0] : 0);
        this._playClubBass(subM, chord.bass + fh[0], time + (bs % 4 === 0 ? 0.012 : 0), stepDur * fh[1], fh[2], breath, {
          funkySlap: fh[3],
          acid: track.bassMode === "acidRoll",
        });
      }
    } else {
      if (track.bassMode === "upbeatBounce") {
        const map = { 0: [0, 2.5, 0.88], 6: [0, 2.2, 0.9], 10: [7, 2.1, 0.85], 14: [5, 1.6, 0.82] };
        const h = map[bs];
        if (h) this._playClubBass(chord.sub, chord.bass + h[0], time + (bs % 4 === 0 ? 0.014 : 0), stepDur * h[1], h[2], breath);
      } else if (track.bassMode === "discoRoll") {
        const map = { 0: [0, 1.6, 0.9], 2: [12, 1.2, 0.8], 6: [0, 2.0, 0.95], 10: [7, 1.8, 0.88], 14: [5, 1.6, 0.88] };
        const h = map[bs];
        if (h) this._playClubBass(chord.sub, chord.bass + h[0], time + (bs % 4 === 0 ? 0.012 : 0), stepDur * h[1], h[2], breath, { funkySlap: h[0] === 12 });
      } else if (track.bassMode === "eHouseRoll") {
        const map = { 0: [0, 2.1, 0.92], 3: [0, 1.6, 0.82], 6: [0, 2.0, 0.96], 8: [0, 1.8, 0.8], 10: [3, 1.9, 0.92], 14: [-2, 1.6, 0.88] };
        const h = map[bs];
        if (h) this._playClubBass(chord.sub, chord.bass + h[0], time + (bs % 4 === 0 ? 0.014 : 0), stepDur * h[1], h[2], breath);
      } else if (track.bassMode === "electroPump") {
        const map = { 2: [0, 1.8, 0.96], 6: [0, 1.8, 0.96], 10: [0, 1.8, 0.96], 14: [3, 1.6, 0.92], 15: [0, 0.9, 0.7] };
        const h = map[bs];
        if (h) this._playClubBass(chord.sub, chord.bass + h[0], time, stepDur * h[1], h[2], breath);
      } else {
        // acidRoll (Triple Black 225 BPM extreme!)
        if (bs % 2 === 0) {
          const acc = bs % 4 === 0 ? 0.78 : 1.04;
          const shift = bs === 14 ? 7 : bs === 6 ? 12 : 0;
          this._playClubBass(chord.sub, chord.bass + shift, time + (bs % 4 === 0 ? 0.01 : 0), stepDur * 1.6, acc, breath, { acid: true });
        }
      }
    }

    // 6. Soulful Warm Saxophone Riff + Punchy Horn Section Brass Stabs!
    const phraseStep = step % 64;
    if (track.useSax && track.saxRiff) {
      // Play the sax lead generously during bars 0-1 & 4-5, and soulful call-and-response in funk bars!
      const saxHit = track.saxRiff[phraseStep];
      if (saxHit && (!isFunkPocket || barIn8 === 3 || barIn8 === 7)) {
        const [midi, durSteps] = saxHit;
        this._playSaxophone(midi, time, stepDur * durSteps, isFunkPocket ? 0.165 : 0.145);
      }
    }
    if (track.useBrassStab) {
      if (isFunkPocket && (bs === 0 || bs === 14)) {
        this._playBrassStab(chord.stab, time, stepDur * 1.8, isExtreme ? 0.16 : 0.125);
      } else if (isExtreme && bs === 0 && (bar === 0 || bar === 2)) {
        this._playBrassStab(chord.stab, time, stepDur * 2.4, 0.15);
      }
    }

    // 7. Funky middle Wah-Clav / Rhodes Chop + Main Track Synth Stabs/Arps
    if (isFunkPocket) {
      if (track.funkStyle === "wahClav") {
        if (bs === 3 || bs === 6 || bs === 11 || bs === 14) {
          this._playFunkWahClav(chord.stab, time + swing, stepDur * 1.6, 0.15, bs === 6 || bs === 14 ? 1.1 : 0.86);
        }
      } else if (track.funkStyle === "rhodesChop") {
        if (bs === 0 || bs === 3 || bs === 6 || bs === 9 || bs === 14) {
          this._playFunkWahClav(chord.pad, time + swing, stepDur * 1.45, 0.13, bs === 3 || bs === 9 ? 1.05 : 0.82);
        }
      } else {
        if (bs === 2 || bs === 6 || bs === 11 || bs === 15) {
          this._playFunkWahClav(chord.stab, time + swing, stepDur * 1.35, 0.15, 1.02);
        }
      }
    } else {
      const hNote = track.hook[Math.floor(bs / 2) % track.hook.length];
      if (track.hookPattern === "upbeatStab") {
        if (bs === 0 || bs === 6 || bs === 10) {
          this._playClubSynth(chord.stab, time, stepDur * 2.4, 0.085 + breath * 0.03, breath, track.cutoffBase, true);
        }
      } else if (track.hookPattern === "clubStab") {
        if (bs === 0 || bs === 6 || bs === 10) {
          this._playClubSynth(chord.stab, time, stepDur * 2.1, 0.092 + breath * 0.035, breath, track.cutoffBase, false);
        }
        if (bs === 3 || bs === 14) {
          this._playClubSynth(hNote, time, stepDur * 1.9, 0.075, breath, track.cutoffBase, false);
        }
      } else {
        if (bs % 2 === 0) {
          this._playClubSynth(hNote, time, stepDur * 1.75, 0.07 + breath * 0.04, breath, track.cutoffBase, false);
        }
      }
    }
  }

  // Expressive warm Tenor/Alto Saxophone (reed saw + breath air + pitch scoop + vibrato LFO!)
  _playSaxophone(midi, time, dur, peak = 0.15) {
    const freq = this._m2f(midi);
    const safeDur = Math.max(0.11, dur);

    // Reed oscillator with warm pitch scoop into the note
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq * 0.972, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + Math.min(0.055, safeDur * 0.22));

    // Gentle vibrato LFO (5.4 Hz)
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(5.4, time);
    lfoGain.gain.setValueAtTime(0.001, time);
    lfoGain.gain.linearRampToValueAtTime(freq * 0.011, time + Math.min(0.14, safeDur * 0.45));
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    // Warm sax formant shaping: resonant body bandpass + smooth low-pass
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(520, time);
    lp.frequency.exponentialRampToValueAtTime(1650, time + Math.min(0.07, safeDur * 0.25));
    lp.frequency.exponentialRampToValueAtTime(760, time + safeDur);
    lp.Q.setValueAtTime(2.4, time);

    const body = this.ctx.createBiquadFilter();
    body.type = "peaking";
    body.frequency.setValueAtTime(840, time);
    body.Q.setValueAtTime(1.6, time);
    body.gain.setValueAtTime(5.5, time);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0008, time);
    env.gain.linearRampToValueAtTime(peak, time + Math.min(0.045, safeDur * 0.2));
    env.gain.setValueAtTime(peak * 0.88, time + safeDur * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0008, time + safeDur);

    osc.connect(lp);
    lp.connect(body);
    body.connect(env);
    env.connect(this.musicBus);

    // Subtle breathy reed air layer
    if (this.noiseBuffer) {
      const air = this.ctx.createBufferSource();
      air.buffer = this.noiseBuffer;
      const airFlt = this.ctx.createBiquadFilter();
      airFlt.type = "bandpass";
      airFlt.frequency.setValueAtTime(1850, time);
      airFlt.Q.setValueAtTime(2.0, time);
      const airG = this.ctx.createGain();
      airG.gain.setValueAtTime(0.0005, time);
      airG.gain.linearRampToValueAtTime(peak * 0.14, time + 0.03);
      airG.gain.exponentialRampToValueAtTime(0.0005, time + Math.min(0.18, safeDur));
      air.connect(airFlt);
      airFlt.connect(airG);
      airG.connect(this.musicBus);
      air.start(time);
      air.stop(time + Math.min(0.2, safeDur + 0.02));
    }

    osc.start(time);
    lfo.start(time);
    osc.stop(time + safeDur + 0.04);
    lfo.stop(time + safeDur + 0.04);
  }

  // Deep Fat Brass Tuba / Sousaphone ("bwaaahp!" horn bloom!)
  _playTuba(midi, time, dur, accent = 1.0) {
    const freq = this._m2f(midi);
    const safeDur = Math.max(0.1, dur);

    // Brass horn body (sawtooth) + fundamental warmth (triangle)
    const saw = this.ctx.createOscillator();
    const tri = this.ctx.createOscillator();
    saw.type = "sawtooth";
    tri.type = "triangle";

    // Subtle lip-buzz pitch settle on attack
    saw.frequency.setValueAtTime(freq * 1.018, time);
    saw.frequency.exponentialRampToValueAtTime(freq, time + 0.028);
    tri.frequency.setValueAtTime(freq * 1.018, time);
    tri.frequency.exponentialRampToValueAtTime(freq, time + 0.028);

    const triG = this.ctx.createGain();
    triG.gain.setValueAtTime(0.55, time);

    // Signature brass horn flare filter!
    const flt = this.ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(135, time);
    flt.frequency.exponentialRampToValueAtTime(560 * accent, time + Math.min(0.05, safeDur * 0.25));
    flt.frequency.exponentialRampToValueAtTime(210, time + safeDur);
    flt.Q.setValueAtTime(1.9, time);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.001, time);
    env.gain.linearRampToValueAtTime(0.32 * accent, time + Math.min(0.032, safeDur * 0.2));
    env.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    saw.connect(flt);
    tri.connect(triG);
    triG.connect(flt);
    flt.connect(env);
    env.connect(this.musicBus);

    saw.start(time);
    tri.start(time);
    saw.stop(time + safeDur + 0.04);
    tri.stop(time + safeDur + 0.04);
  }

  // Punchy Funk/Club Horn Section Brass Stab
  _playBrassStab(notes, time, dur, peak = 0.14) {
    const safeDur = Math.max(0.09, dur);
    const flt = this.ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(300, time);
    flt.frequency.exponentialRampToValueAtTime(1650, time + Math.min(0.045, safeDur * 0.28));
    flt.frequency.exponentialRampToValueAtTime(520, time + safeDur);
    flt.Q.setValueAtTime(1.7, time);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.018);
    env.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    flt.connect(env);
    env.connect(this.musicBus);

    const per = 1 / Math.max(1, notes.length);
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const vg = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(this._m2f(notes[i]), time);
      osc.detune.setValueAtTime((i - 1) * 7, time);
      vg.gain.setValueAtTime(per, time);
      osc.connect(vg);
      vg.connect(flt);
      osc.start(time);
      osc.stop(time + safeDur + 0.03);
    }
  }

  _playClubKick(time, ghost = false, heavy = false, dur = 0.28) {
    const safeDur = Math.max(0.12, dur);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(ghost ? 116 : heavy ? 144 : 128, time);
    osc.frequency.exponentialRampToValueAtTime(50, time + Math.min(0.045, safeDur * 0.25));
    osc.frequency.exponentialRampToValueAtTime(37, time + safeDur * 0.85);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(ghost ? 0.34 : heavy ? 0.6 : 0.52, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.13, time + safeDur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + safeDur + 0.02);
  }

  _playOpenHat(time, vol = 0.145, dur = 0.15) {
    if (!this.noiseBuffer) return;
    const safeDur = Math.max(0.05, dur);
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
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    src.connect(hp);
    hp.connect(bp);
    bp.connect(g);
    g.connect(this.hatBus);
    src.start(time);
    src.stop(time + safeDur + 0.02);
  }

  _playClosedHat(time, vol = 0.075, dur = 0.04) {
    if (!this.noiseBuffer) return;
    const safeDur = Math.max(0.022, dur);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(7600, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.hatBus);
    src.start(time);
    src.stop(time + safeDur + 0.015);
  }

  _playRide(time, vol = 0.055, dur = 0.2) {
    if (!this.noiseBuffer) return;
    const safeDur = Math.max(0.08, dur);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(9800, time);
    bp.Q.setValueAtTime(1.8, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.hatBus);
    src.start(time);
    src.stop(time + safeDur + 0.02);
  }

  _playClubClap(time, vol = 0.12, dur = 0.13) {
    if (!this.noiseBuffer) return;
    const safeDur = Math.max(0.06, dur);
    [0, 0.011].forEach((offset, idx) => {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(idx === 0 ? 1550 : 1280, time + offset);
      bp.Q.setValueAtTime(1.2, time + offset);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, time + offset);
      g.gain.linearRampToValueAtTime(idx === 0 ? vol * 0.75 : vol, time + offset + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, time + offset + (idx === 0 ? 0.036 : safeDur));
      src.connect(bp);
      bp.connect(g);
      g.connect(this.musicBus);
      src.start(time + offset);
      src.stop(time + offset + safeDur + 0.02);
    });
  }

  _playFunkRim(time, vol = 0.11) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(420, time);
    osc.frequency.exponentialRampToValueAtTime(160, time + 0.042);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.062);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.075);
  }

  _playConga(time, pitchHz, vol = 0.11) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(pitchHz * 1.28, time);
    osc.frequency.exponentialRampToValueAtTime(pitchHz, time + 0.042);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.13);
  }

  _playFunkWahClav(notes, time, dur, peak = 0.15, accent = 1.0) {
    const safeDur = Math.max(0.08, dur);
    const flt = this.ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(340, time);
    flt.frequency.exponentialRampToValueAtTime(1320 * accent, time + safeDur * 0.35);
    flt.frequency.exponentialRampToValueAtTime(420, time + safeDur);
    flt.Q.setValueAtTime(2.7, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(peak * accent, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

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
      osc.stop(time + safeDur + 0.03);
    }
  }

  _playClubBass(subMidi, midMidi, time, dur, accent, breath, options = {}) {
    const { acid = false, funkySlap = false } = options;
    const safeDur = Math.max(0.075, dur);

    const subOsc = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(this._m2f(subMidi), time);
    subG.gain.setValueAtTime(0.001, time);
    subG.gain.linearRampToValueAtTime((funkySlap ? 0.31 : 0.34) * accent, time + 0.012);
    subG.gain.exponentialRampToValueAtTime(0.001, time + safeDur);
    subOsc.connect(subG);
    subG.connect(this.musicBus);
    subOsc.start(time);
    subOsc.stop(time + safeDur + 0.03);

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
    flt.frequency.exponentialRampToValueAtTime(125, time + safeDur);
    flt.Q.setValueAtTime(funkySlap ? 3.8 : acid ? 5.2 : 2.3, time);

    midG.gain.setValueAtTime(0.001, time);
    midG.gain.linearRampToValueAtTime((funkySlap ? 0.27 : 0.23) * accent, time + 0.008);
    midG.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    saw.connect(flt);
    flt.connect(midG);
    midG.connect(this.musicBus);
    saw.start(time);
    saw.stop(time + safeDur + 0.03);
  }

  _playDarkPad(notes, time, dur, breath, baseCut) {
    const safeDur = Math.max(0.3, dur);
    const flt = this.ctx.createBiquadFilter();
    flt.type = "lowpass";
    const c1 = baseCut * (0.6 + breath * 0.55);
    const c2 = baseCut * (0.95 + breath * 0.75);
    flt.frequency.setValueAtTime(c1, time);
    flt.frequency.linearRampToValueAtTime(c2, time + safeDur * 0.55);
    flt.frequency.linearRampToValueAtTime(c1, time + safeDur);

    const pg = this.ctx.createGain();
    pg.gain.setValueAtTime(0.0008, time);
    pg.gain.linearRampToValueAtTime(0.105, time + safeDur * 0.28);
    pg.gain.linearRampToValueAtTime(0.075, time + safeDur * 0.8);
    pg.gain.exponentialRampToValueAtTime(0.0008, time + safeDur);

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
      osc.stop(time + safeDur + 0.05);
    }
  }

  _playClubSynth(notesOrMidi, time, dur, peak, breath, baseCut, warmTri = false) {
    const safeDur = Math.max(0.075, dur);
    const arr = Array.isArray(notesOrMidi) ? notesOrMidi : [notesOrMidi];
    const flt = this.ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(baseCut * (1.05 + breath * 1.4), time);
    flt.frequency.exponentialRampToValueAtTime(220, time + safeDur);
    flt.Q.setValueAtTime(warmTri ? 1.2 : 2.0, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0008, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, time + safeDur);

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
      osc.stop(time + safeDur + 0.03);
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
