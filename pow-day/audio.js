/**
 * Procedural Web Audio synthesizer & 5-Stage Festival Rave Music Engine for Pow Day.
 * Each ski run is a COMPLETELY DIFFERENT song, subgenre, drum groove, bass synth, and vibe:
 *   1. Green        (120 BPM) — "Ibiza Sunset"        : Warm Afro-Deep House (log-drum bass, tribal congas, Rhodes dub)
 *   2. Blue         (126 BPM) — "Mainstage Piano"     : Euphoric French Piano-House (90s house piano riff, disco funk bass)
 *   3. Black        (132 BPM) — "3AM Acid Basement"   : Dark Tech-House / 303 Acid (FM womps, TB-303 squelch, vocal chops)
 *   4. Double Black (146 BPM) — "Laser Warehouse"     : Dark Melodic Techno / Trance (techno kick rumble, soaring supersaw)
 *   5. Triple Black (180 BPM) — "Midnight DnB Rave"   : 180 BPM Warehouse Drum & Bass (two-step breakbeat + huge Reese sub)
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

    // Master festival sound-system buses
    this.lowBus = null;
    this.lowSat = null;
    this.sidechainBus = null;
    this.drumTopBus = null;
    this.hatBus = null;
    this.reverbSend = null;
    this.reverbNode = null;
    this.reverbReturn = null;
    this.dubSend = null;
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
        name: "Ibiza Sunset",
        bpm: 120,
        bassBoost: 6.2,
        reverbWet: 0.4,
        dubWet: 0.34,
        hatGain: 0.72,
        dubMult: 0.75, // dotted-8th sunset dub echo
      },
      blue: {
        id: "blue",
        name: "Mainstage Piano",
        bpm: 126,
        bassBoost: 6.8,
        reverbWet: 0.42,
        dubWet: 0.24,
        hatGain: 0.84,
        dubMult: 0.75,
      },
      black: {
        id: "black",
        name: "3AM Acid Basement",
        bpm: 132,
        bassBoost: 7.8,
        reverbWet: 0.48,
        dubWet: 0.3,
        hatGain: 0.86,
        dubMult: 0.75,
      },
      "double-black": {
        id: "double-black",
        name: "Laser Warehouse",
        bpm: 146,
        bassBoost: 8.2,
        reverbWet: 0.56,
        dubWet: 0.32,
        hatGain: 0.9,
        dubMult: 0.75,
      },
      "triple-black": {
        id: "triple-black",
        name: "Midnight DnB Rave",
        bpm: 180,
        bassBoost: 8.8,
        reverbWet: 0.5,
        dubWet: 0.28,
        hatGain: 0.88,
        dubMult: 1.5, // spacious half-time echo over 180 BPM breakbeat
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
    if (this.bassShelf) this.bassShelf.gain.setTargetAtTime(track.bassBoost, now, 0.08);
    if (this.hatBus) this.hatBus.gain.setTargetAtTime(track.hatGain, now, 0.08);
    if (this.reverbReturn) this.reverbReturn.gain.setTargetAtTime(track.reverbWet, now, 0.08);
    if (this.dubDelay) {
      this.dubDelay.delayTime.setTargetAtTime((60 / track.bpm) * track.dubMult, now, 0.06);
    }
    if (this.dubWet) this.dubWet.gain.setTargetAtTime(track.dubWet, now, 0.08);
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

  _createWarehouseImpulse(seconds = 1.9, decay = 2.5) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const buffer = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = i < rate * 0.015 ? i / (rate * 0.015) : Math.pow(1 - t, decay);
        const white = Math.random() * 2 - 1;
        lp = lp * (0.56 + t * 0.34) + white * (0.44 - t * 0.34);
        data[i] = lp * env;
      }
    }
    return buffer;
  }

  _initMusicNodes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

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

    this.sidechainBus = this.ctx.createGain();
    this.sidechainBus.gain.setValueAtTime(1.0, now);

    this.drumTopBus = this.ctx.createGain();
    this.drumTopBus.gain.setValueAtTime(1.0, now);

    this.hatBus = this.ctx.createGain();
    this.hatBus.gain.setValueAtTime(0.84, now);
    const hatSmooth = this.ctx.createBiquadFilter();
    hatSmooth.type = "lowpass";
    hatSmooth.frequency.setValueAtTime(11600, now);
    this.hatBus.connect(hatSmooth);

    this.bassShelf = this.ctx.createBiquadFilter();
    this.bassShelf.type = "lowshelf";
    this.bassShelf.frequency.setValueAtTime(105, now);
    this.bassShelf.gain.setValueAtTime(7.0, now);

    this.masterFilter = this.ctx.createBiquadFilter();
    this.masterFilter.type = "lowpass";
    this.masterFilter.frequency.setValueAtTime(13000, now);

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

    // Real dark stereo warehouse reverb -> feeds into sidechainBus so the whole room breathes!
    if (typeof this.ctx.createConvolver === "function") {
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.setValueAtTime(1.0, now);

      const revHp = this.ctx.createBiquadFilter();
      revHp.type = "highpass";
      revHp.frequency.setValueAtTime(250, now);

      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this._createWarehouseImpulse(1.9, 2.5);

      const revLp = this.ctx.createBiquadFilter();
      revLp.type = "lowpass";
      revLp.frequency.setValueAtTime(2800, now);

      this.reverbReturn = this.ctx.createGain();
      this.reverbReturn.gain.setValueAtTime(0.45, now);

      this.reverbSend.connect(revHp);
      revHp.connect(this.reverbNode);
      this.reverbNode.connect(revLp);
      revLp.connect(this.reverbReturn);
      this.reverbReturn.connect(this.sidechainBus);
    }

    // BPM-synced dub delay send -> feeds sidechainBus & warehouse reverb
    if (typeof this.ctx.createDelay === "function") {
      this.dubSend = this.ctx.createGain();
      this.dubSend.gain.setValueAtTime(1.0, now);

      this.dubDelay = this.ctx.createDelay(1.6);
      this.dubDelay.delayTime.setValueAtTime((60 / 126) * 0.75, now);

      this.dubFilter = this.ctx.createBiquadFilter();
      this.dubFilter.type = "lowpass";
      this.dubFilter.frequency.setValueAtTime(1550, now);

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
        const toRev = this.ctx.createGain();
        toRev.gain.setValueAtTime(0.32, now);
        this.dubWet.connect(toRev);
        toRev.connect(this.reverbSend);
      }
    }

    // Reusable 1.3s white noise buffer
    const length = Math.floor(this.ctx.sampleRate * 1.3);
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
        this._scheduleStep(track, this.stepIndex, this.nextStepTime, stepDur);
        this.nextStepTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % 128;
      }
    }, 30);
  }

  _triggerSidechain(time, depth, releaseDur) {
    if (!this.sidechainBus) return;
    const g = this.sidechainBus.gain;
    g.setValueAtTime(1.0, time);
    g.linearRampToValueAtTime(depth, time + 0.008);
    g.exponentialRampToValueAtTime(1.0, time + Math.max(0.09, Math.min(0.28, releaseDur)));
  }

  _scheduleStep(track, step, time, stepDur) {
    if (!this.ctx || !this.lowBus) return;
    switch (track.id) {
      case "green":
        this._scheduleGreenIbizaAfro(step, time, stepDur);
        break;
      case "blue":
        this._scheduleBluePianoHouse(step, time, stepDur);
        break;
      case "black":
        this._scheduleBlackAcidTech(step, time, stepDur);
        break;
      case "double-black":
        this._scheduleDoubleBlackTrance(step, time, stepDur);
        break;
      case "triple-black":
        this._scheduleTripleBlackDnB(step, time, stepDur);
        break;
      default:
        this._scheduleBluePianoHouse(step, time, stepDur);
    }
  }

  // =========================================================================
  // SONG 1: GREEN (120 BPM) — "Ibiza Sunset"
  // Warm Afro-Deep / Amapiano-Infused Sunset House (Keinemusik / RUFUS Terrace)
  // =========================================================================
  _scheduleGreenIbizaAfro(step, time, stepDur) {
    const barIn8 = Math.floor(step / 16);
    const bar = barIn8 % 4;
    const bs = step % 16;
    const beatDur = stepDur * 4;
    const swing = bs % 2 === 1 ? stepDur * 0.11 : 0;
    const breath = 0.5 - 0.5 * Math.cos((step / 128) * Math.PI * 2);

    // Warm sunset Db major progression: Dbmaj9 -> Ebm9 -> Fm9 -> Ebm9
    const prog = [
      { sub: 37, log: 49, pad: [49, 53, 56, 60], keys: [53, 56, 60, 63] },
      { sub: 39, log: 51, pad: [51, 54, 58, 61], keys: [54, 58, 61, 65] },
      { sub: 41, log: 41, pad: [53, 56, 60, 63], keys: [56, 60, 63, 67] },
      { sub: 39, log: 51, pad: [51, 54, 58, 61], keys: [54, 58, 61, 65] },
    ];
    const ch = prog[bar];
    const isLogBreak = barIn8 === 4 || barIn8 === 5 || barIn8 === 6;

    // 1. Warm velvety rounded sunset kick
    if (bs % 4 === 0) {
      this._playRaveKick(time, false, 0.92, 0.3, false);
      this._triggerSidechain(time, 0.48, beatDur * 0.65);
    }

    // 2. Organic rolling Afro-House shaker groove (soft brushed air—NO harsh metal)
    const shakerVol = bs % 4 === 2 ? 0.085 : bs % 2 === 1 ? 0.048 : 0.032;
    this._playShaker(time + swing, shakerVol, bs % 4 === 2 ? 0.085 : 0.038);

    // 3. Tribal Afro-House Congas + Warm Wood Rim (signature 3-3-2 groove!)
    if (bs === 4 || bs === 12) this._playSoftRim(time, 0.11);
    if (bs === 0 || bs === 6 || bs === 12) this._playConga(time, 162, 0.115);
    if (bs === 3 || bs === 9 || bs === 14) this._playConga(time + swing, 218, 0.095);
    if (bs === 7 || bs === 15) this._playConga(time + swing, 275, 0.075);

    // 4. Warm Sunset Pad
    if (bs === 0) {
      this._playWarmPad(ch.pad, time, stepDur * 15.8, breath, 580);
    }

    // 5. Signature Amapiano / Afro-Deep Resonant Log-Drum Bass!
    if (isLogBreak) {
      // Bouncy Afro-Amapiano log-drum pocket!
      const logMap = { 0: [0, 1.0], 3: [0, 0.85], 6: [7, 0.96], 10: [5, 0.95], 11: [3, 0.82], 14: [0, 1.0] };
      const lh = logMap[bs];
      if (lh) this._playLogDrumBass(ch.sub, ch.log + lh[0], time + (bs % 2 === 1 ? swing : 0), stepDur * 2.2, lh[1]);
    } else {
      const deepMap = { 0: [0, 0.92], 6: [0, 0.98], 10: [7, 0.9], 14: [5, 0.86] };
      const dh = deepMap[bs];
      if (dh) this._playLogDrumBass(ch.sub, ch.log + dh[0], time, stepDur * 2.5, dh[1]);
    }

    // 6. Lush Warm Rhodes Chords into Dotted-8th Dub Delay!
    if (bs === 0 || bs === 6 || bs === 10) {
      this._playRhodesChord(ch.keys, time, stepDur * 3.4, bs === 0 ? 0.145 : 0.115, 0.55);
    }

    // 7. Gentle Organic Sunset Marimba Accent (sparse, earthy, mid-register)
    const marimbaPhrase = { 2: 63, 14: 60, 22: 65, 38: 67, 46: 63, 58: 61 };
    const mNote = marimbaPhrase[step % 64];
    if (mNote && !isLogBreak) {
      this._playMarimbaNote(mNote, time, 0.085);
    }
  }

  // =========================================================================
  // SONG 2: BLUE (126 BPM) — "Mainstage Piano"
  // Euphoric French / 90s Italian Piano-House Party (Disclosure / Fred again.. / Purple Disco)
  // =========================================================================
  _scheduleBluePianoHouse(step, time, stepDur) {
    const barIn8 = Math.floor(step / 16);
    const bar = barIn8 % 4;
    const bs = step % 16;
    const beatDur = stepDur * 4;
    const swing = bs % 2 === 1 ? stepDur * 0.09 : 0;
    const breath = 0.5 - 0.5 * Math.cos((step / 128) * Math.PI * 2);

    // Classic euphoric funk/piano house progression: Gm9 -> C13 -> Fmaj9 -> D7#9
    const prog = [
      { sub: 31, bass: 43, piano: [55, 58, 62, 65, 69], str: [58, 62, 65] }, // Gm9
      { sub: 36, bass: 36, piano: [52, 55, 58, 62, 69], str: [55, 58, 62] }, // C13
      { sub: 29, bass: 41, piano: [53, 57, 60, 64, 67], str: [57, 60, 64] }, // Fmaj9
      { sub: 38, bass: 38, piano: [54, 57, 60, 65, 69], str: [57, 60, 65] }, // D7#9
    ];
    const ch = prog[bar];
    const isDropBar = step === 0;
    const isBuild = barIn8 === 7;

    if (isDropBar) this._playDropCrash(time, 0.13);
    if (isBuild && bs === 8) this._playRaveRiser(time, beatDur * 2.0, 0.11);

    // 1. Punchy Mainstage Disco-House Kick
    if (bs % 4 === 0) {
      this._playRaveKick(time, false, 1.06, 0.27, true);
      this._triggerSidechain(time, 0.36, beatDur * 0.68);
    } else if (barIn8 >= 4 && bs === 14) {
      this._playRaveKick(time, true, 0.85, 0.18, false);
    }

    // 2. Crisp Disco 909 Open Hat + Shimmering Tambourine Off-Beats!
    if (bs % 4 === 2) {
      this._play909OpenHat(time, 0.155, 0.15);
      this._playTambourine(time, 0.068);
    } else if (bs % 4 === 3) {
      this._play909ClosedHat(time + swing, 0.055, 0.036);
    }

    // 3. Snappy Mainstage House Clap on 2 & 4 + Funky Pickup Clap!
    if (bs === 4 || bs === 12) {
      this._playRaveClap(time, 0.15);
    }
    if (barIn8 % 2 === 1 && bs === 15) {
      this._playRaveClap(time + swing, 0.095);
    }

    // 4. Funky Octave-Slapping Disco-House Bassline!
    const discoBass = {
      0: [0, 1.5, 0.95],
      2: [12, 1.1, 0.88],
      3: [0, 1.2, 0.8],
      6: [10, 1.6, 0.94],
      8: [0, 1.4, 0.86],
      10: [12, 1.5, 0.96],
      13: [7, 1.2, 0.85],
      14: [10, 1.5, 0.92],
    };
    const db = discoBass[bs];
    if (db) {
      const subN = db[0] >= 10 ? ch.sub : ch.sub;
      this._playDiscoFunkBass(subN, ch.bass + db[0], time + (bs % 4 === 0 ? 0.012 : 0), stepDur * db[1], db[2]);
    }

    // 5. SIGNATURE HOOK: Iconic 90s M1 Rave House Piano Chords!!
    // Classic bouncy syncopated house piano anthem rhythm: 0, 3, 6, 10, 12, 14!
    const pianoRhythm = bar % 2 === 0
      ? { 0: 1.0, 3: 0.86, 6: 0.98, 10: 0.94, 14: 0.88 }
      : { 0: 1.0, 3: 0.84, 6: 0.96, 8: 0.82, 11: 0.92, 14: 0.9 };
    const pv = pianoRhythm[bs];
    if (pv) {
      this._playHousePiano(ch.piano, time + (bs % 2 === 1 ? swing : 0), stepDur * 2.1, 0.165 * pv);
    }

    // 6. Lush French-House Filtered Disco Strings Swell (bars 4-7!)
    if (barIn8 >= 4 && bs === 0) {
      this._playDiscoStrings(ch.str, time, stepDur * 15.5, breath);
    }
  }

  // =========================================================================
  // SONG 3: BLACK (132 BPM) — "3AM Acid Basement"
  // Dirty Underground Tech-House & TB-303 Acid Rave (Fisher / Dom Dolla / John Summit)
  // =========================================================================
  _scheduleBlackAcidTech(step, time, stepDur) {
    const barIn8 = Math.floor(step / 16);
    const bar = barIn8 % 4;
    const bs = step % 16;
    const beatDur = stepDur * 4;
    const swing = bs % 2 === 1 ? stepDur * 0.07 : 0;
    const breath = 0.5 - 0.5 * Math.cos((step / 128) * Math.PI * 2);

    // Minimal hypnotic dark F Phrygian basement groove (F -> F -> Gb -> F)
    const rootSub = bar === 2 ? 30 : 29; // F1 (29) / Gb1 (30)
    const rootMid = bar === 2 ? 42 : 41; // F2 (41) / Gb2 (42)
    const isDropBar = step === 0;
    const isPreDropCut = barIn8 === 7 && bs >= 12; // Dramatic 1-beat kick dropout before the drop!

    if (isDropBar) this._playDropCrash(time, 0.16);
    if (barIn8 === 7 && bs === 8) this._playRaveRiser(time, beatDur * 2.0, 0.15);

    // 1. Slamming 3AM Tech-House Kick (drops out right before the bar-1 slam!)
    if (!isPreDropCut && bs % 4 === 0) {
      this._playRaveKick(time, false, 1.2, 0.27, true);
      this._triggerSidechain(time, 0.26, beatDur * 0.72);
    }

    // 2. Tight Rolling 909 Tech-House Hats + Industrial Metallic Clave!
    if (!isPreDropCut) {
      if (bs % 4 === 2) {
        this._play909OpenHat(time, 0.175, 0.14);
      } else if (bs % 4 === 3) {
        this._play909ClosedHat(time + swing, 0.068, 0.032);
      } else if (bs % 4 === 1) {
        this._play909ClosedHat(time + swing, 0.044, 0.028);
      }
    }
    // Tech-house wood/metal percussion syncopation
    if (bs === 4 || bs === 12) this._playRaveClap(time, 0.16);
    if (bs === 6 || bs === 11 || bs === 14) this._playTechClave(time + (bs === 11 ? swing : 0), 0.075);

    // 3. SIGNATURE GROOVE: Dirty FM Tech-House Womp Bass (Fisher / John Summit!)
    if (!isPreDropCut) {
      const techBass = bar % 2 === 0
        ? { 0: [0, 1.9, 0.96], 3: [0, 1.4, 0.86], 6: [1, 1.8, 1.0], 10: [0, 1.7, 0.95], 14: [-2, 1.5, 0.92] }
        : { 0: [0, 1.9, 0.96], 6: [3, 1.7, 1.0], 9: [1, 1.3, 0.88], 10: [0, 1.8, 0.96], 14: [7, 1.4, 0.92] };
      const tb = techBass[bs];
      if (tb) {
        this._playFMTechBass(rootSub, rootMid + tb[0], time + (bs % 4 === 0 ? 0.012 : 0), stepDur * tb[1], tb[2], breath);
      }
    }

    // 4. SIGNATURE HOOK: Squelchy Resonant TB-303 Acid Line (bars 2-3 & 6-7!)
    const acidActive = barIn8 === 2 || barIn8 === 3 || barIn8 === 6 || barIn8 === 7;
    if (acidActive) {
      const acidRiff = {
        0: [0, 1.6, true],
        3: [12, 1.3, false],
        6: [1, 1.5, true],
        10: [3, 1.6, true],
        12: [0, 1.4, false],
        14: [7, 1.5, true],
      };
      const ac = acidRiff[bs];
      if (ac) {
        this._playAcid303(rootMid + ac[0], time, stepDur * ac[1], ac[2], breath);
      }
    }

    // 5. Dark Hypnotic Warehouse Vocal-Chant Formant Chops ("Ooh / Hey" echoing in dark reverb!)
    if (bs === 2 || bs === 10 || (barIn8 === 7 && bs === 14)) {
      const vowel = bs === 10 ? "aah" : "ooh";
      const chordNotes = bar === 2 ? [49, 54, 58] : [48, 53, 56];
      this._playVocalChop(chordNotes, time, stepDur * 2.1, vowel, 0.16);
    }
  }

  // =========================================================================
  // SONG 4: DOUBLE BLACK (146 BPM) — "Laser Warehouse"
  // Epic Dark Melodic Techno & 90s Warehouse Trance (Anyma / Charlotte de Witte)
  // =========================================================================
  _scheduleDoubleBlackTrance(step, time, stepDur) {
    const barIn8 = Math.floor(step / 16);
    const bar = barIn8 % 4;
    const bs = step % 16;
    const beatDur = stepDur * 4;
    const breath = 0.5 - 0.5 * Math.cos((step / 128) * Math.PI * 2);

    // Epic emotional dark warehouse trance progression: Am -> F -> C -> E
    const prog = [
      { sub: 33, bass: 45, pad: [45, 52, 57, 60], anthem: [64, 60] }, // Am
      { sub: 29, bass: 41, pad: [45, 48, 53, 57], anthem: [65, 64] }, // F
      { sub: 36, bass: 36, pad: [48, 52, 55, 60], anthem: [67, 64] }, // C
      { sub: 28, bass: 40, pad: [47, 52, 56, 59], anthem: [64, 62] }, // E
    ];
    const ch = prog[bar];
    const isDropBar = step === 0;
    const isRiser = barIn8 === 7;

    if (isDropBar) this._playDropCrash(time, 0.18);
    if (isRiser && bs === 8) this._playRaveRiser(time, beatDur * 2.0, 0.16);

    // 1. Colossal Berlin Techno Kick + Sub-Rumble Reverb Tail!
    if (bs % 4 === 0) {
      this._playRaveKick(time, false, 1.28, 0.26, true);
      this._playTechnoRumble(time + stepDur * 1.1, beatDur * 0.65, ch.sub);
      this._triggerSidechain(time, 0.2, beatDur * 0.72);
    }

    // 2. Booming 909 Off-Beat Open Hat + Industrial Ride (ZERO 16th-note clutter!)
    if (bs % 4 === 2) {
      this._play909OpenHat(time, 0.185, 0.15);
      this._playRaveRide(time, 0.055, 0.22);
    }

    // 3. Huge Cavernous Warehouse Snare/Clap on 2 & 4 + Trance Build Snare Roll!
    if (bs === 4 || bs === 12) {
      this._playRaveClap(time, 0.165);
    }
    if (isRiser && bs >= 8 && bs % 2 === 0) {
      this._playSnareHit(time, 0.08 + ((bs - 8) / 8) * 0.12);
    }

    // 4. Rolling Trance Off-Beat Bass (classic trance "OOM-buh-buh" pumping drive!)
    if (bs % 4 === 2 || bs % 4 === 3) {
      const isStrong = bs % 4 === 2;
      this._playTranceRollBass(ch.sub, ch.bass, time, stepDur * (isStrong ? 1.15 : 0.9), isStrong ? 1.0 : 0.76, breath);
    }

    // 5. Huge Swelling Dark Warehouse Trance Choir Pad
    if (bs === 0) {
      this._playRavePad(ch.pad, time, stepDur * 15.8, breath, 520);
    }

    // 6. SIGNATURE HOOK: Colossal Soaring Detuned Supersaw Rave Anthem Lead!!
    // Wide, dramatic, emotional half-bar notes echoing through the warehouse—NEVER busy!
    if (bs === 0) {
      this._playSupersawAnthem(ch.anthem[0], ch.pad, time, beatDur * 2.2, 0.155, breath);
    } else if (bs === 10) {
      this._playSupersawAnthem(ch.anthem[1], ch.pad, time, beatDur * 1.45, 0.145, breath);
    }
  }

  // =========================================================================
  // SONG 5: TRIPLE BLACK (180 BPM) — "Midnight DnB Rave"
  // Authentic 180 BPM Warehouse Drum & Bass / Neuro Rave (Pendulum / Sub Focus / Chase & Status)
  // Uses iconic Two-Step Breakbeat (Kick 0 & 10, Snare 4 & 12) + COLOSSAL Sustained Reese Bass!
  // =========================================================================
  _scheduleTripleBlackDnB(step, time, stepDur) {
    const barIn8 = Math.floor(step / 16);
    const bar = barIn8 % 4;
    const bs = step % 16;
    const beatDur = stepDur * 4;
    const breath = 0.5 - 0.5 * Math.cos((step / 128) * Math.PI * 2);

    // Dark epic E-minor DnB progression: Em -> Em(b6) -> C -> B7
    const prog = [
      { sub: 28, reese: 40, pad: [47, 52, 55, 59], stab: [52, 55, 59] }, // Em
      { sub: 28, reese: 40, pad: [48, 52, 55, 59], stab: [52, 55, 60] }, // Em(b6)
      { sub: 36, reese: 36, pad: [48, 52, 55, 59], stab: [48, 52, 55] }, // C
      { sub: 35, reese: 35, pad: [47, 51, 54, 59], stab: [47, 51, 54] }, // B dark
    ];
    const ch = prog[bar];
    const isDropBar = step === 0;
    const isRollBar = barIn8 === 7;

    if (isDropBar) this._playDropCrash(time, 0.19);
    if (isRollBar && bs === 8) this._playRaveRiser(time, beatDur * 2.0, 0.15);

    // 1. ICONIC 180 BPM TWO-STEP DRUM & BASS BREAKBEAT!
    // Kick ONLY on step 0 and step 10 (half the kicks of 4-on-the-floor -> massive half-time groove!)
    if (bs === 0 || bs === 10) {
      this._playDnBKick(time, 1.25);
      this._triggerSidechain(time, 0.34, beatDur * 0.7);
    }

    // Punchy cracking DnB Snare SLAMS on step 4 and step 12!
    if (bs === 4 || bs === 12) {
      this._playDnBSnare(time, 0.22);
    }
    // Classic Amen-break ghost snare shuffles (light, groovy, authentic DnB!)
    if (bs === 7 || bs === 9 || bs === 15) {
      this._playDnBSnare(time, 0.068, true);
    }
    // End-of-8-bar DnB snare fill into the drop
    if (isRollBar && (bs === 13 || bs === 14 || bs === 15)) {
      this._playDnBSnare(time, 0.12 + (bs - 12) * 0.03);
    }

    // 2. Silky Rolling DnB Breakbeat Hi-Hat / Ride Shimmer (quarter & off-beat 8ths—clean, never piercing!)
    if (bs % 4 === 2) {
      this._play909OpenHat(time, 0.12, 0.11);
      this._playRaveRide(time, 0.068, 0.18);
    } else if (bs % 2 === 0) {
      this._play909ClosedHat(time, 0.055, 0.03);
    }

    // 3. SIGNATURE BASS: COLOSSAL Sustained Half-Bar & Full-Bar Neuro Reese Bass!!
    // Plays ONLY 1 or 2 LONG sustained bass notes per bar (0.65s - 1.3s long!) — ZERO rapid notes!
    if (bs === 0) {
      const holdDur = bar === 3 ? beatDur * 2.0 : beatDur * 3.8;
      this._playNeuroReese(ch.sub, ch.reese, time, holdDur, breath);
    } else if (bar === 3 && bs === 8) {
      // Classic dramatic bass step-up right before the drop!
      this._playNeuroReese(ch.sub + 1, ch.reese + 1, time, beatDur * 1.85, breath);
    }

    // 4. Haunting Dark Warehouse Choir Pad floating over the breakbeat
    if (bs === 0) {
      this._playRavePad(ch.pad, time, stepDur * 15.8, breath, 540);
    }

    // 5. Distant Echoing Warehouse Dub Stabs (just once every 2 bars so it stays massive & hypnotic!)
    if (bs === 6 && bar % 2 === 0) {
      this._playDubStab(ch.stab, time, beatDur * 1.1, 0.15, breath);
    }
  }

  // =========================================================================
  // INSTRUMENT SYNTHESIZERS (Festival / Warehouse Sound Design)
  // =========================================================================

  _playRaveKick(time, ghost = false, drive = 1.0, dur = 0.28, withClick = true) {
    const safeDur = Math.max(0.14, dur);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(ghost ? 118 : 154 * Math.min(1.16, drive), time);
    osc.frequency.exponentialRampToValueAtTime(52, time + 0.038);
    osc.frequency.exponentialRampToValueAtTime(36, time + safeDur * 0.88);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime((ghost ? 0.34 : 0.66) * Math.min(1.16, drive), time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.21, time + safeDur * 0.32);
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    osc.connect(g);
    g.connect(this.lowBus);
    osc.start(time);
    osc.stop(time + safeDur + 0.02);

    if (withClick && !ghost) {
      const click = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      click.type = "triangle";
      click.frequency.setValueAtTime(430, time);
      click.frequency.exponentialRampToValueAtTime(92, time + 0.015);
      cg.gain.setValueAtTime(0.23, time);
      cg.gain.exponentialRampToValueAtTime(0.001, time + 0.018);
      click.connect(cg);
      cg.connect(this.lowBus);
      click.start(time);
      click.stop(time + 0.022);
    }
  }

  // Tight, punchy 180 BPM Drum & Bass Kick (shorter decay so the huge Reese bass breathes!)
  _playDnBKick(time, drive = 1.2) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(175, time);
    osc.frequency.exponentialRampToValueAtTime(58, time + 0.032);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.16);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(0.68 * Math.min(1.2, drive), time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

    osc.connect(g);
    g.connect(this.lowBus);
    osc.start(time);
    osc.stop(time + 0.2);

    const click = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    click.type = "triangle";
    click.frequency.setValueAtTime(520, time);
    click.frequency.exponentialRampToValueAtTime(110, time + 0.014);
    cg.gain.setValueAtTime(0.26, time);
    cg.gain.exponentialRampToValueAtTime(0.001, time + 0.016);
    click.connect(cg);
    cg.connect(this.lowBus);
    click.start(time);
    click.stop(time + 0.02);
  }

  // Cracking 200Hz Warehouse Drum & Bass Snare (iconic Pendulum / Sub Focus snap!)
  _playDnBSnare(time, vol = 0.22, ghost = false) {
    // 200Hz punch fundamental
    const body = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    body.type = "triangle";
    body.frequency.setValueAtTime(ghost ? 240 : 225, time);
    body.frequency.exponentialRampToValueAtTime(155, time + (ghost ? 0.03 : 0.065));
    bg.gain.setValueAtTime(0.001, time);
    bg.gain.linearRampToValueAtTime(vol * (ghost ? 0.55 : 0.95), time + 0.002);
    bg.gain.exponentialRampToValueAtTime(0.001, time + (ghost ? 0.045 : 0.12));
    body.connect(bg);
    bg.connect(this.drumTopBus);
    body.start(time);
    body.stop(time + 0.14);

    // Snare wire noise burst
    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(ghost ? 2200 : 1200, time);
      const ng = this.ctx.createGain();
      const tail = ghost ? 0.05 : 0.16;
      ng.gain.setValueAtTime(0.001, time);
      ng.gain.linearRampToValueAtTime(vol * 0.85, time + 0.003);
      ng.gain.exponentialRampToValueAtTime(0.001, time + tail);
      n.connect(hp);
      hp.connect(ng);
      ng.connect(this.drumTopBus);
      if (!ghost && this.reverbSend) {
        const rg = this.ctx.createGain();
        rg.gain.setValueAtTime(0.38, time);
        ng.connect(rg);
        rg.connect(this.reverbSend);
      }
      n.start(time);
      n.stop(time + tail + 0.02);
    }
  }

  _playSnareHit(time, vol = 0.14) {
    this._playDnBSnare(time, vol, false);
  }

  // Berlin Techno Rolling Sub-Rumble between kicks!
  _playTechnoRumble(time, dur, subMidi) {
    const safeDur = Math.max(0.09, dur);
    const osc = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(this._m2f(subMidi), time);
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(145, time);
    flt.Q.setValueAtTime(2.2, time);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(0.24, time + safeDur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    osc.connect(flt);
    flt.connect(g);
    g.connect(this.lowBus);
    osc.start(time);
    osc.stop(time + safeDur + 0.02);
  }

  _play909OpenHat(time, volume = 0.16, dur = 0.15) {
    const safeDur = Math.max(0.06, dur);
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

    const partials = [3120, 4180, 5430, 7120];
    for (let i = 0; i < partials.length; i++) {
      const sq = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      sq.type = "square";
      sq.frequency.setValueAtTime(partials[i], time);
      sg.gain.setValueAtTime(0.085, time);
      sq.connect(sg);
      sg.connect(hp);
      sq.start(time);
      sq.stop(time + safeDur + 0.015);
    }
  }

  _play909ClosedHat(time, volume = 0.055, dur = 0.034) {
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

  _playShaker(time, volume = 0.05, dur = 0.05) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(6400, time);
    bp.Q.setValueAtTime(1.1, time);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(volume, time + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.hatBus);
    src.start(time);
    src.stop(time + dur + 0.015);
  }

  _playTambourine(time, volume = 0.068) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(10200, time);
    bp.Q.setValueAtTime(2.0, time);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(volume, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.hatBus);
    src.start(time);
    src.stop(time + 0.16);
  }

  _playRaveRide(time, volume = 0.06, dur = 0.2) {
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

  _playRaveClap(time, volume = 0.15) {
    if (!this.noiseBuffer) return;
    [0, 0.009, 0.018].forEach((off, idx) => {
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
        const rg = this.ctx.createGain();
        rg.gain.setValueAtTime(0.5, time + off);
        g.connect(rg);
        rg.connect(this.reverbSend);
      }
      src.start(time + off);
      src.stop(time + off + tail + 0.02);
    });
  }

  _playSoftRim(time, volume = 0.11) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(460, time);
    osc.frequency.exponentialRampToValueAtTime(180, time + 0.032);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(volume, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
    osc.connect(g);
    g.connect(this.drumTopBus);
    if (this.reverbSend) {
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.32, time);
      g.connect(rg);
      rg.connect(this.reverbSend);
    }
    osc.start(time);
    osc.stop(time + 0.065);
  }

  _playConga(time, pitchHz, volume = 0.11) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(pitchHz * 1.32, time);
    osc.frequency.exponentialRampToValueAtTime(pitchHz, time + 0.044);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(volume, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.125);
    osc.connect(g);
    g.connect(this.drumTopBus);
    osc.start(time);
    osc.stop(time + 0.14);
  }

  _playTechClave(time, volume = 0.075) {
    const osc = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(840, time);
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1450, time);
    bp.Q.setValueAtTime(5.0, time);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(volume, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    osc.connect(bp);
    bp.connect(g);
    g.connect(this.drumTopBus);
    if (this.reverbSend) {
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.42, time);
      g.connect(rg);
      rg.connect(this.reverbSend);
    }
    osc.start(time);
    osc.stop(time + 0.055);
  }

  _playRaveRiser(time, dur, peak = 0.14) {
    if (!this.noiseBuffer) return;
    const safeDur = Math.max(0.35, Math.min(1.2, dur));
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(300, time);
    bp.frequency.exponentialRampToValueAtTime(4200, time + safeDur);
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

  _playDropCrash(time, peak = 0.16) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(2400, time);
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(8200, time);
    lp.frequency.exponentialRampToValueAtTime(1100, time + 1.1);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, time + 1.15);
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
    src.stop(time + 1.2);
  }

  // --- SONG 1 INSTRUMENTS (Ibiza Sunset Afro-House) ---

  // Signature Amapiano / Afro-House Resonant Woody Log-Drum Bass
  _playLogDrumBass(subMidi, logMidi, time, dur, accent = 1.0) {
    const safeDur = Math.max(0.12, dur);
    // Deep sub sine
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(this._m2f(subMidi), time);
    sg.gain.setValueAtTime(0.001, time);
    sg.gain.linearRampToValueAtTime(0.35 * accent, time + 0.01);
    sg.gain.exponentialRampToValueAtTime(0.001, time + safeDur);
    sub.connect(sg);
    sg.connect(this.lowBus);
    sub.start(time);
    sub.stop(time + safeDur + 0.03);

    // Resonant FM wooden log-drum knock
    const freq = this._m2f(logMidi);
    const car = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modG = this.ctx.createGain();
    const lg = this.ctx.createGain();
    car.type = "sine";
    mod.type = "sine";
    car.frequency.setValueAtTime(freq * 1.18, time);
    car.frequency.exponentialRampToValueAtTime(freq, time + 0.032);
    mod.frequency.setValueAtTime(freq * 1.5, time);
    modG.gain.setValueAtTime(freq * 2.4, time);
    modG.gain.exponentialRampToValueAtTime(1, time + 0.09);

    lg.gain.setValueAtTime(0.001, time);
    lg.gain.linearRampToValueAtTime(0.28 * accent, time + 0.006);
    lg.gain.exponentialRampToValueAtTime(0.001, time + Math.min(0.24, safeDur));
    mod.connect(modG);
    modG.connect(car.frequency);
    car.connect(lg);
    lg.connect(this.lowBus);
    car.start(time);
    mod.start(time);
    car.stop(time + Math.min(0.26, safeDur + 0.02));
    mod.stop(time + Math.min(0.26, safeDur + 0.02));
  }

  _playRhodesChord(notes, time, dur, peak = 0.14, dubAmount = 0.5) {
    const flt = this.ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(1500, time);
    flt.frequency.exponentialRampToValueAtTime(480, time + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0008, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    flt.connect(g);
    g.connect(this.sidechainBus);
    if (this.dubSend && dubAmount > 0) {
      const dg = this.ctx.createGain();
      dg.gain.setValueAtTime(dubAmount, time);
      g.connect(dg);
      dg.connect(this.dubSend);
    }
    if (this.reverbSend) {
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.4, time);
      g.connect(rg);
      rg.connect(this.reverbSend);
    }
    const per = 1 / Math.max(1, notes.length);
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const vg = this.ctx.createGain();
      osc.type = i % 2 === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(this._m2f(notes[i]), time);
      osc.detune.setValueAtTime((i - 1.5) * 4, time);
      vg.gain.setValueAtTime(per, time);
      osc.connect(vg);
      vg.connect(flt);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    }
  }

  _playMarimbaNote(midi, time, peak = 0.085) {
    const freq = this._m2f(midi);
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const hg = this.ctx.createGain();
    const g = this.ctx.createGain();
    osc.type = "sine";
    harm.type = "sine";
    osc.frequency.setValueAtTime(freq, time);
    harm.frequency.setValueAtTime(freq * 4, time);
    hg.gain.setValueAtTime(0.18, time);
    hg.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.34);

    osc.connect(g);
    harm.connect(hg);
    hg.connect(g);
    g.connect(this.sidechainBus);
    if (this.dubSend) {
      const dg = this.ctx.createGain();
      dg.gain.setValueAtTime(0.55, time);
      g.connect(dg);
      dg.connect(this.dubSend);
    }
    osc.start(time);
    harm.start(time);
    osc.stop(time + 0.36);
    harm.stop(time + 0.06);
  }

  _playWarmPad(notes, time, dur, breath, baseCut = 560) {
    const flt = this.ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(baseCut * (0.65 + breath * 0.4), time);
    flt.frequency.linearRampToValueAtTime(baseCut * (1.1 + breath * 0.5), time + dur * 0.55);
    flt.frequency.linearRampToValueAtTime(baseCut * 0.7, time + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0008, time);
    g.gain.linearRampToValueAtTime(0.095, time + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    flt.connect(g);
    g.connect(this.sidechainBus);
    const per = 1 / Math.max(1, notes.length);
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const vg = this.ctx.createGain();
      osc.type = i % 2 === 0 ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(this._m2f(notes[i]), time);
      osc.detune.setValueAtTime((i - 1.5) * 6, time);
      vg.gain.setValueAtTime(per, time);
      osc.connect(vg);
      vg.connect(flt);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    }
  }

  // --- SONG 2 INSTRUMENTS (Mainstage 90s Piano-House) ---

  // Iconic bright percussive Korg M1 / 90s Rave House Piano Chords!
  _playHousePiano(notes, time, dur, peak = 0.16) {
    const safeDur = Math.max(0.12, dur);
    const flt = this.ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(4200, time);
    flt.frequency.exponentialRampToValueAtTime(920, time + safeDur);
    flt.Q.setValueAtTime(0.9, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.005);
    g.gain.exponentialRampToValueAtTime(peak * 0.42, time + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    flt.connect(g);
    g.connect(this.sidechainBus);
    if (this.reverbSend) {
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.48, time);
      g.connect(rg);
      rg.connect(this.reverbSend);
    }

    const per = 1 / Math.max(1, notes.length);
    for (let i = 0; i < notes.length; i++) {
      const freq = this._m2f(notes[i]);
      // Piano hammer attack (bright sawtooth + warm triangle body)
      const o1 = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      const vg = this.ctx.createGain();
      o1.type = "sawtooth";
      o2.type = "triangle";
      o1.frequency.setValueAtTime(freq, time);
      o2.frequency.setValueAtTime(freq * 2, time);
      o1.detune.setValueAtTime((i - 2) * 3.5, time);
      vg.gain.setValueAtTime(per * 0.65, time);

      const o2g = this.ctx.createGain();
      o2g.gain.setValueAtTime(0.32, time);
      o2g.gain.exponentialRampToValueAtTime(0.01, time + 0.07);

      o1.connect(vg);
      o2.connect(o2g);
      o2g.connect(vg);
      vg.connect(flt);
      o1.start(time);
      o2.start(time);
      o1.stop(time + safeDur + 0.03);
      o2.stop(time + 0.09);
    }
  }

  _playDiscoFunkBass(subMidi, midMidi, time, dur, accent = 1.0) {
    const safeDur = Math.max(0.08, dur);
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(this._m2f(subMidi), time);
    sg.gain.setValueAtTime(0.001, time);
    sg.gain.linearRampToValueAtTime(0.33 * accent, time + 0.009);
    sg.gain.exponentialRampToValueAtTime(0.001, time + safeDur);
    sub.connect(sg);
    sg.connect(this.lowBus);
    sub.start(time);
    sub.stop(time + safeDur + 0.02);

    // Snappy slap-funk filtered sawtooth
    const saw = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const mg = this.ctx.createGain();
    saw.type = "sawtooth";
    saw.frequency.setValueAtTime(this._m2f(midMidi), time);
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(980 * accent, time);
    flt.frequency.exponentialRampToValueAtTime(160, time + safeDur);
    flt.Q.setValueAtTime(3.2, time);
    mg.gain.setValueAtTime(0.001, time);
    mg.gain.linearRampToValueAtTime(0.27 * accent, time + 0.006);
    mg.gain.exponentialRampToValueAtTime(0.001, time + safeDur);
    saw.connect(flt);
    flt.connect(mg);
    mg.connect(this.lowBus);
    saw.start(time);
    saw.stop(time + safeDur + 0.02);
  }

  _playDiscoStrings(notes, time, dur, breath) {
    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(420, time);
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1400 + breath * 1400, time);
    lp.frequency.linearRampToValueAtTime(2400 + breath * 1000, time + dur * 0.6);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0008, time);
    g.gain.linearRampToValueAtTime(0.085, time + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    hp.connect(lp);
    lp.connect(g);
    g.connect(this.sidechainBus);
    if (this.reverbSend) {
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.55, time);
      g.connect(rg);
      rg.connect(this.reverbSend);
    }
    const per = 1 / Math.max(1, notes.length);
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const vg = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(this._m2f(notes[i] + 12), time);
      osc.detune.setValueAtTime((i - 1) * 8, time);
      vg.gain.setValueAtTime(per, time);
      osc.connect(vg);
      vg.connect(hp);
      osc.start(time);
      osc.stop(time + dur + 0.04);
    }
  }

  // --- SONG 3 INSTRUMENTS (3AM Acid Basement Tech-House) ---

  // Dirty Fisher / John Summit FM Tech-House Womp Bass!
  _playFMTechBass(subMidi, midMidi, time, dur, accent = 1.0, breath = 0.5) {
    const safeDur = Math.max(0.08, dur);
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(this._m2f(subMidi), time);
    sg.gain.setValueAtTime(0.001, time);
    sg.gain.linearRampToValueAtTime(0.38 * accent, time + 0.008);
    sg.gain.exponentialRampToValueAtTime(0.001, time + safeDur);
    sub.connect(sg);
    sg.connect(this.lowBus);
    sub.start(time);
    sub.stop(time + safeDur + 0.02);

    // Aggressive woody FM womp
    const f = this._m2f(midMidi);
    const car = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modG = this.ctx.createGain();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    car.type = "sawtooth";
    mod.type = "sine";
    car.frequency.setValueAtTime(f, time);
    mod.frequency.setValueAtTime(f * 2.0, time);
    modG.gain.setValueAtTime(f * (3.2 + breath * 1.8), time);
    modG.gain.exponentialRampToValueAtTime(1, time + safeDur * 0.7);

    flt.type = "lowpass";
    flt.frequency.setValueAtTime((620 + breath * 360) * accent, time);
    flt.frequency.exponentialRampToValueAtTime(120, time + safeDur);
    flt.Q.setValueAtTime(3.0, time);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(0.3 * accent, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    mod.connect(modG);
    modG.connect(car.frequency);
    car.connect(flt);
    flt.connect(g);
    g.connect(this.lowBus);

    car.start(time);
    mod.start(time);
    car.stop(time + safeDur + 0.02);
    mod.stop(time + safeDur + 0.02);
  }

  // Squelchy Roland TB-303 Acid Synth Line!
  _playAcid303(midi, time, dur, accented = false, breath = 0.5) {
    const safeDur = Math.max(0.08, dur);
    const osc = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = "sawtooth";
    const freq = this._m2f(midi);
    osc.frequency.setValueAtTime(freq, time);

    flt.type = "lowpass";
    const peakCut = (accented ? 1950 : 950) + breath * 950;
    flt.frequency.setValueAtTime(peakCut, time);
    flt.frequency.exponentialRampToValueAtTime(220, time + safeDur);
    flt.Q.setValueAtTime(accented ? 11.5 : 7.5, time);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(accented ? 0.145 : 0.1, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    osc.connect(flt);
    flt.connect(g);
    g.connect(this.sidechainBus);
    if (this.dubSend) {
      const dg = this.ctx.createGain();
      dg.gain.setValueAtTime(0.32, time);
      g.connect(dg);
      dg.connect(this.dubSend);
    }
    osc.start(time);
    osc.stop(time + safeDur + 0.02);
  }

  // Dark Warehouse Vocal-Chant Formant Chop ("Ooh / Aah" club sample feel!)
  _playVocalChop(notes, time, dur, vowel = "ooh", peak = 0.15) {
    const safeDur = Math.max(0.11, dur);
    // Parallel formant filters simulate human choir/vocal vowels!
    const f1Hz = vowel === "aah" ? 730 : 380;
    const f2Hz = vowel === "aah" ? 1150 : 860;

    const f1 = this.ctx.createBiquadFilter();
    f1.type = "bandpass";
    f1.frequency.setValueAtTime(f1Hz, time);
    f1.Q.setValueAtTime(4.2, time);

    const f2 = this.ctx.createBiquadFilter();
    f2.type = "bandpass";
    f2.frequency.setValueAtTime(f2Hz, time);
    f2.Q.setValueAtTime(4.5, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.018);
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    f1.connect(g);
    f2.connect(g);
    g.connect(this.sidechainBus);
    if (this.reverbSend) {
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.75, time);
      g.connect(rg);
      rg.connect(this.reverbSend);
    }
    if (this.dubSend) {
      const dg = this.ctx.createGain();
      dg.gain.setValueAtTime(0.4, time);
      g.connect(dg);
      dg.connect(this.dubSend);
    }

    const per = 1 / Math.max(1, notes.length);
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const vg = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(this._m2f(notes[i]), time);
      osc.detune.setValueAtTime((i - 1) * 8, time);
      vg.gain.setValueAtTime(per, time);
      osc.connect(vg);
      vg.connect(f1);
      vg.connect(f2);
      osc.start(time);
      osc.stop(time + safeDur + 0.03);
    }
  }

  // --- SONG 4 INSTRUMENTS (Laser Warehouse Melodic Techno / Trance) ---

  _playTranceRollBass(subMidi, midMidi, time, dur, accent = 1.0, breath = 0.5) {
    const safeDur = Math.max(0.065, dur);
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(this._m2f(subMidi), time);
    sg.gain.setValueAtTime(0.001, time);
    sg.gain.linearRampToValueAtTime(0.32 * accent, time + 0.006);
    sg.gain.exponentialRampToValueAtTime(0.001, time + safeDur);
    sub.connect(sg);
    sg.connect(this.lowBus);
    sub.start(time);
    sub.stop(time + safeDur + 0.02);

    const saw = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const mg = this.ctx.createGain();
    saw.type = "sawtooth";
    saw.frequency.setValueAtTime(this._m2f(midMidi), time);
    flt.type = "lowpass";
    flt.frequency.setValueAtTime((520 + breath * 480) * accent, time);
    flt.frequency.exponentialRampToValueAtTime(140, time + safeDur);
    flt.Q.setValueAtTime(2.6, time);
    mg.gain.setValueAtTime(0.001, time);
    mg.gain.linearRampToValueAtTime(0.26 * accent, time + 0.005);
    mg.gain.exponentialRampToValueAtTime(0.001, time + safeDur);
    saw.connect(flt);
    flt.connect(mg);
    mg.connect(this.lowBus);
    saw.start(time);
    saw.stop(time + safeDur + 0.02);
  }

  // Massive Detuned 5-Voice Supersaw Rave Anthem Lead (Lasers through fog!)
  _playSupersawAnthem(leadMidi, padNotes, time, dur, peak = 0.155, breath = 0.5) {
    const safeDur = Math.max(0.2, dur);
    const flt = this.ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(1500 + breath * 1800, time);
    flt.frequency.exponentialRampToValueAtTime(520, time + safeDur);
    flt.Q.setValueAtTime(1.8, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.025);
    g.gain.setValueAtTime(peak * 0.85, time + safeDur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    flt.connect(g);
    g.connect(this.sidechainBus);
    if (this.reverbSend) {
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.8, time);
      g.connect(rg);
      rg.connect(this.reverbSend);
    }
    if (this.dubSend) {
      const dg = this.ctx.createGain();
      dg.gain.setValueAtTime(0.45, time);
      g.connect(dg);
      dg.connect(this.dubSend);
    }

    // 5 wide detuned supersaw voices on the soaring lead + octave below
    const detunes = [-22, -10, 0, 10, 22];
    const leadFreq = this._m2f(leadMidi);
    for (let i = 0; i < detunes.length; i++) {
      const osc = this.ctx.createOscillator();
      const vg = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(i === 2 ? leadFreq * 0.5 : leadFreq, time);
      osc.detune.setValueAtTime(detunes[i], time);
      vg.gain.setValueAtTime(0.2, time);
      osc.connect(vg);
      vg.connect(flt);
      osc.start(time);
      osc.stop(time + safeDur + 0.04);
    }
  }

  // --- SONG 5 INSTRUMENTS (180 BPM Warehouse Drum & Bass) ---

  // COLOSSAL Sustained Moving Neuro/Liquid Reese Bass (the soul of 180 BPM DnB!)
  _playNeuroReese(subMidi, reeseMidi, time, dur, breath = 0.5) {
    const safeDur = Math.max(0.35, dur);

    // Massive pure sustained sub-bass
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(this._m2f(subMidi), time);
    sg.gain.setValueAtTime(0.001, time);
    sg.gain.linearRampToValueAtTime(0.42, time + 0.03);
    sg.gain.setValueAtTime(0.38, time + safeDur * 0.8);
    sg.gain.exponentialRampToValueAtTime(0.001, time + safeDur);
    sub.connect(sg);
    sg.connect(this.lowBus);
    sub.start(time);
    sub.stop(time + safeDur + 0.04);

    // Wide swirling 3-sawtooth Neuro Reese with slow moving filter sweep!
    const flt = this.ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(340 + breath * 220, time);
    flt.frequency.exponentialRampToValueAtTime(860 + breath * 480, time + safeDur * 0.45);
    flt.frequency.exponentialRampToValueAtTime(240, time + safeDur);
    flt.Q.setValueAtTime(3.8, time);

    const rg = this.ctx.createGain();
    rg.gain.setValueAtTime(0.001, time);
    rg.gain.linearRampToValueAtTime(0.32, time + 0.035);
    rg.gain.setValueAtTime(0.28, time + safeDur * 0.78);
    rg.gain.exponentialRampToValueAtTime(0.001, time + safeDur);

    flt.connect(rg);
    rg.connect(this.lowBus);

    const detunes = [-16, 0, 16];
    const freq = this._m2f(reeseMidi);
    for (let i = 0; i < detunes.length; i++) {
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime(detunes[i], time);
      og.gain.setValueAtTime(0.34, time);
      osc.connect(og);
      og.connect(flt);
      osc.start(time);
      osc.stop(time + safeDur + 0.04);
    }
  }

  _playDubStab(notes, time, dur, peak = 0.15, breath = 0.5) {
    const safeDur = Math.max(0.14, dur);
    const flt = this.ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(1100 + breath * 700, time);
    flt.frequency.exponentialRampToValueAtTime(380, time + safeDur);
    flt.Q.setValueAtTime(2.0, time);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);
    flt.connect(g);
    g.connect(this.sidechainBus);
    if (this.dubSend) {
      const dg = this.ctx.createGain();
      dg.gain.setValueAtTime(0.65, time);
      g.connect(dg);
      dg.connect(this.dubSend);
    }
    if (this.reverbSend) {
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.7, time);
      g.connect(rg);
      rg.connect(this.reverbSend);
    }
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

  _playRavePad(notes, time, dur, breath, baseCut = 500) {
    const safeDur = Math.max(0.4, dur);
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(baseCut * (0.65 + breath * 0.45), time);
    lp.frequency.linearRampToValueAtTime(baseCut * (1.25 + breath * 0.7), time + safeDur * 0.55);
    lp.frequency.linearRampToValueAtTime(baseCut * 0.7, time + safeDur);

    const formant = this.ctx.createBiquadFilter();
    formant.type = "peaking";
    formant.frequency.setValueAtTime(560 + breath * 260, time);
    formant.Q.setValueAtTime(2.5, time);
    formant.gain.setValueAtTime(5.5, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0008, time);
    g.gain.linearRampToValueAtTime(0.11, time + safeDur * 0.25);
    g.gain.linearRampToValueAtTime(0.085, time + safeDur * 0.8);
    g.gain.exponentialRampToValueAtTime(0.0008, time + safeDur);

    lp.connect(formant);
    formant.connect(g);
    g.connect(this.sidechainBus);
    if (this.reverbSend) {
      const rg = this.ctx.createGain();
      rg.gain.setValueAtTime(0.58, time);
      g.connect(rg);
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

  // =========================================================================
  // GAME SOUND EFFECTS
  // =========================================================================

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
