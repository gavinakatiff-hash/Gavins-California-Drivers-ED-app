// Procedural Web Audio API Engine for "Gotta Go Faster"
(function () {
  class HeistAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.musicGain = null;

      this.muted = false;
      this.musicMuted = false;
      this.initialized = false;

      // Continuous chase nodes
      this.engineOsc = null;
      this.engineSub = null;
      this.engineGain = null;
      this.engineFilter = null;

      this.sirenOsc = null;
      this.sirenGain = null;
      this.sirenPhase = 0;

      // Continuous tire drift screech
      this.driftOsc = null;
      this.driftOsc2 = null;
      this.driftFilter = null;
      this.driftGain = null;

      // Procedural chase beat timer
      this.beatTimer = null;
      this.beatStep = 0;
      this.chaseActive = false;
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.72;
        this.masterGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.85;
        this.sfxGain.connect(this.masterGain);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicMuted ? 0 : 0.28;
        this.musicGain.connect(this.masterGain);

        this._setupContinuousNodes();
        this.initialized = true;
      } catch (e) {
        // Ignore if audio context cannot initialize
      }
    }

    _setupContinuousNodes() {
      const t = this.ctx.currentTime;

      // Engine rumble
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.setValueAtTime(55, t);

      this.engineSub = this.ctx.createOscillator();
      this.engineSub.type = 'triangle';
      this.engineSub.frequency.setValueAtTime(28, t);

      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.setValueAtTime(220, t);

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.setValueAtTime(0, t);

      this.engineOsc.connect(this.engineFilter);
      this.engineSub.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.sfxGain);

      this.engineOsc.start(t);
      this.engineSub.start(t);

      // Police siren
      this.sirenOsc = this.ctx.createOscillator();
      this.sirenOsc.type = 'triangle';
      this.sirenOsc.frequency.setValueAtTime(680, t);

      this.sirenGain = this.ctx.createGain();
      this.sirenGain.gain.setValueAtTime(0, t);

      this.sirenOsc.connect(this.sirenGain);
      this.sirenGain.connect(this.sfxGain);
      this.sirenOsc.start(t);

      // Tire drift screech (dual detuned bandpass sawtooth)
      this.driftOsc = this.ctx.createOscillator();
      this.driftOsc.type = 'sawtooth';
      this.driftOsc.frequency.setValueAtTime(920, t);

      this.driftOsc2 = this.ctx.createOscillator();
      this.driftOsc2.type = 'triangle';
      this.driftOsc2.frequency.setValueAtTime(1180, t);

      this.driftFilter = this.ctx.createBiquadFilter();
      this.driftFilter.type = 'bandpass';
      this.driftFilter.frequency.setValueAtTime(1350, t);
      this.driftFilter.Q.setValueAtTime(4.5, t);

      this.driftGain = this.ctx.createGain();
      this.driftGain.gain.setValueAtTime(0, t);

      this.driftOsc.connect(this.driftFilter);
      this.driftOsc2.connect(this.driftFilter);
      this.driftFilter.connect(this.driftGain);
      this.driftGain.connect(this.sfxGain);

      this.driftOsc.start(t);
      this.driftOsc2.start(t);
    }

    setMuted(muted) {
      this.muted = muted;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
      }
    }

    toggleMute() {
      this.init();
      this.setMuted(!this.muted);
      return this.muted;
    }

    toggleMusic() {
      this.init();
      this.musicMuted = !this.musicMuted;
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(this.musicMuted ? 0 : 0.28, this.ctx.currentTime, 0.05);
      }
      return this.musicMuted;
    }

    // Hard-silence all continuous loop oscillators (engine, siren, tire screech)
    stopContinuousLoops() {
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;
      [this.engineGain, this.sirenGain, this.driftGain].forEach((g) => {
        if (!g) return;
        try {
          g.gain.cancelScheduledValues(t);
          g.gain.setValueAtTime(g.gain.value, t);
          g.gain.linearRampToValueAtTime(0, t + 0.04);
        } catch {
          g.gain.setTargetAtTime(0, t, 0.02);
        }
      });
    }

    // Update continuous engine + siren + tire drift screech every frame
    updateChaseLoop(dt, { active, speedRatio, nitro, policeProximity, idling, driftIntensity = 0 }) {
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;

      if (!active && !idling) {
        this.engineGain.gain.setTargetAtTime(0, t, 0.03);
        this.sirenGain.gain.setTargetAtTime(0, t, 0.03);
        if (this.driftGain) this.driftGain.gain.setTargetAtTime(0, t, 0.03);
        return;
      }

      if (idling) {
        this.engineOsc.frequency.setTargetAtTime(52 + Math.sin(t * 14) * 2.5, t, 0.05);
        this.engineSub.frequency.setTargetAtTime(26, t, 0.05);
        this.engineFilter.frequency.setTargetAtTime(160, t, 0.06);
        this.engineGain.gain.setTargetAtTime(0.06, t, 0.08);
        this.sirenGain.gain.setTargetAtTime(policeProximity > 0.05 ? policeProximity * 0.08 : 0.0001, t, 0.1);
      } else {
        const sr = Math.max(0, Math.min(1.5, speedRatio));
        const baseFreq = 62 + sr * 115 + (nitro ? 38 : 0);
        this.engineOsc.frequency.setTargetAtTime(baseFreq, t, 0.05);
        this.engineSub.frequency.setTargetAtTime(baseFreq * 0.5, t, 0.05);
        this.engineFilter.frequency.setTargetAtTime(260 + sr * 650 + (nitro ? 550 : 0), t, 0.05);
        this.engineGain.gain.setTargetAtTime(0.08 + sr * 0.06 + (nitro ? 0.04 : 0), t, 0.06);
      }

      // Siren wail scales with proximity (0 = far, 1 = right on bumper)
      const prox = Math.max(0, Math.min(1, policeProximity));
      const wailSpeed = prox > 0.65 ? 9.5 : 4.2; // fast yelp when dangerously close!
      this.sirenPhase += dt * wailSpeed;
      const sirenFreq = 640 + Math.sin(this.sirenPhase) * (prox > 0.65 ? 250 : 210);
      this.sirenOsc.frequency.setTargetAtTime(sirenFreq, t, 0.03);
      const targetSirenVol = active ? (0.015 + prox * 0.11) : (idling && prox > 0.05 ? prox * 0.07 : 0.0001);
      this.sirenGain.gain.setTargetAtTime(targetSirenVol, t, 0.06);

      // Continuous tire drift squeal
      if (this.driftGain) {
        const di = active ? Math.max(0, Math.min(1, driftIntensity)) : 0;
        const driftVol = di > 0.08 ? 0.015 + di * 0.085 : 0;
        this.driftGain.gain.setTargetAtTime(driftVol, t, 0.04);
        this.driftOsc.frequency.setTargetAtTime(840 + di * 290 + Math.sin(t * 26) * 35, t, 0.04);
        this.driftOsc2.frequency.setTargetAtTime(1120 + di * 340, t, 0.04);
        this.driftFilter.frequency.setTargetAtTime(1250 + di * 550, t, 0.04);
      }
    }

    startChaseMusic() {
      this.init();
      if (this.chaseActive) return;
      this.chaseActive = true;
      this.beatStep = 0;

      // 144 BPM eighth notes (~208ms)
      const bassNotes = [55, 55, 65.41, 55, 73.42, 65.41, 61.74, 49];
      const leadNotes = [220, 0, 261.63, 293.66, 329.63, 0, 293.66, 261.63, 220, 0, 196, 220, 261.63, 246.94, 196, 0];

      this.beatTimer = setInterval(() => {
        if (!this.chaseActive || !this.ctx || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime;
        const step = this.beatStep++;

        // Kick on 0, 4, 8, 12
        if (step % 4 === 0) {
          this._playKick(t);
        }
        // Snare on 2, 6, 10, 14
        if (step % 4 === 2) {
          this._playSnare(t);
        }
        // Hi-hat on odd steps
        if (step % 2 === 1) {
          this._playHihat(t);
        }
        // Driving synth bass
        const bFreq = bassNotes[step % bassNotes.length];
        this._playSynthNote(t, bFreq, 0.16, 'sawtooth', 0.34, 420);

        // Tension arp lead
        const lFreq = leadNotes[step % leadNotes.length];
        if (lFreq > 0) {
          this._playSynthNote(t, lFreq, 0.13, 'square', 0.12, 1200);
        }
      }, 190);
    }

    stopChaseMusic() {
      this.chaseActive = false;
      if (this.beatTimer) {
        clearInterval(this.beatTimer);
        this.beatTimer = null;
      }
    }

    _playKick(t) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.11);
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 0.14);
    }

    _playSnare(t) {
      const bufferSize = this.ctx.sampleRate * 0.08;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1100;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

      noise.connect(filter);
      filter.connect(g);
      g.connect(this.musicGain);
      noise.start(t);
    }

    _playHihat(t) {
      const bufferSize = this.ctx.sampleRate * 0.03;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 6000;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);

      noise.connect(filter);
      filter.connect(g);
      g.connect(this.musicGain);
      noise.start(t);
    }

    _playSynthNote(t, freq, dur, type, vol, cutoff) {
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);

      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(cutoff, t);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(f);
      f.connect(g);
      g.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    }

    playAlarmBeep() {
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.setValueAtTime(660, t + 0.12);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.25);
    }

    playDoorSlam(crewIdx = 0) {
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;
      // Heavy metallic thump
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165 + crewIdx * 18, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(0.38, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.16);

      // Quick upbeat confirm chirp
      const chirp = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      chirp.type = 'sine';
      chirp.frequency.setValueAtTime(440 + crewIdx * 110, t + 0.04);
      chirp.frequency.exponentialRampToValueAtTime(580 + crewIdx * 130, t + 0.12);
      cg.gain.setValueAtTime(0.14, t + 0.04);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      chirp.connect(cg);
      cg.connect(this.sfxGain);
      chirp.start(t + 0.04);
      chirp.stop(t + 0.15);
    }

    playTireScreech() {
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1150, t);
      osc.frequency.exponentialRampToValueAtTime(760, t + 0.35);

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400;
      bp.Q.value = 5;

      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.37);
    }

    playCoin() {
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;
      const notes = [987.77, 1318.51];
      notes.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t + i * 0.055);
        g.gain.setValueAtTime(0.18, t + i * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.16);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t + i * 0.055);
        osc.stop(t + i * 0.055 + 0.17);
      });
    }

    playNitro() {
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;
      const bufferSize = this.ctx.sampleRate * 0.28;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420, t);
      filter.frequency.exponentialRampToValueAtTime(1600, t + 0.25);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      src.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain);
      src.start(t);
    }

    playBoostPad() {
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.exponentialRampToValueAtTime(1020, t + 0.22);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.25);
    }

    playHit() {
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(36, t + 0.22);
      g.gain.setValueAtTime(0.4, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.25);
    }

    playBusted() {
      if (!this.initialized || !this.ctx) return;
      this.stopChaseMusic();
      this.stopContinuousLoops();
      const t = this.ctx.currentTime;
      // Heavy impact + descending busted tones
      const notes = [392, 349.23, 293.66, 196];
      notes.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, t + i * 0.14);
        g.gain.setValueAtTime(0.22, t + i * 0.14);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.14 + 0.26);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t + i * 0.14);
        osc.stop(t + i * 0.14 + 0.28);
      });
    }

    playWin() {
      if (!this.initialized || !this.ctx) return;
      this.stopChaseMusic();
      this.stopContinuousLoops();
      const t = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        const start = t + i * 0.09;
        osc.frequency.setValueAtTime(f, start);
        g.gain.setValueAtTime(0.25, start);
        g.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + 0.38);
      });
    }

    playBuy() {
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;
      [587.33, 880, 1174.66].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t + i * 0.06);
        g.gain.setValueAtTime(0.18, t + i * 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.18);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t + i * 0.06);
        osc.stop(t + i * 0.06 + 0.2);
      });
    }
  }

  window.HeistAudio = new HeistAudio();
})();
