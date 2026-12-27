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
      this.engineHarm = null;
      this.engineHarmGain = null;
      this.engineHarm2 = null;
      this.engineHarm2Gain = null;
      this.engineGain = null;
      this.engineFilter = null;

      // Turbocharger spool / EV whine node
      this.turboOsc = null;
      this.turboGain = null;
      this.turboBoost = 0;
      this.bovCooldown = 0;
      this.lastF1Gear = 1;
      this.activeModel = 'prius';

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

      // Engine primary + sub + harmonic layers (for V4, V8, Turbo Boxer, and F1 V12)
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.setValueAtTime(65, t);

      this.engineSub = this.ctx.createOscillator();
      this.engineSub.type = 'triangle';
      this.engineSub.frequency.setValueAtTime(32, t);

      this.engineHarm = this.ctx.createOscillator();
      this.engineHarm.type = 'sawtooth';
      this.engineHarm.frequency.setValueAtTime(130, t);

      this.engineHarmGain = this.ctx.createGain();
      this.engineHarmGain.gain.setValueAtTime(0, t);

      this.engineHarm2 = this.ctx.createOscillator();
      this.engineHarm2.type = 'triangle';
      this.engineHarm2.frequency.setValueAtTime(195, t);

      this.engineHarm2Gain = this.ctx.createGain();
      this.engineHarm2Gain.gain.setValueAtTime(0, t);

      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.setValueAtTime(260, t);
      this.engineFilter.Q.setValueAtTime(1.5, t);

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.setValueAtTime(0, t);

      this.engineOsc.connect(this.engineFilter);
      this.engineSub.connect(this.engineFilter);
      this.engineHarm.connect(this.engineHarmGain);
      this.engineHarmGain.connect(this.engineFilter);
      this.engineHarm2.connect(this.engineHarm2Gain);
      this.engineHarm2Gain.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.sfxGain);

      this.engineOsc.start(t);
      this.engineSub.start(t);
      this.engineHarm.start(t);
      this.engineHarm2.start(t);

      // Turbocharger whine / hybrid electric hum oscillator
      this.turboOsc = this.ctx.createOscillator();
      this.turboOsc.type = 'sine';
      this.turboOsc.frequency.setValueAtTime(1600, t);

      this.turboGain = this.ctx.createGain();
      this.turboGain.gain.setValueAtTime(0, t);

      this.turboOsc.connect(this.turboGain);
      this.turboGain.connect(this.sfxGain);
      this.turboOsc.start(t);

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

    // Hard-silence all continuous loop oscillators (engine, harmonics, turbo, siren, tire screech)
    stopContinuousLoops() {
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;
      this.turboBoost = 0;
      [
        this.engineGain,
        this.engineHarmGain,
        this.engineHarm2Gain,
        this.turboGain,
        this.sirenGain,
        this.driftGain,
      ].forEach((g) => {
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

    // Update continuous engine (V4 Prius, V8 Mustang, Turbo WRX, V12 F1) + siren + tire drift screech
    updateChaseLoop(
      dt,
      { active, speedRatio, nitro, policeProximity, idling, driftIntensity = 0, carModel = 'prius', throttle = false }
    ) {
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;
      if (this.bovCooldown > 0) this.bovCooldown -= dt;

      if (!active && !idling) {
        this.engineGain.gain.setTargetAtTime(0, t, 0.03);
        if (this.engineHarmGain) this.engineHarmGain.gain.setTargetAtTime(0, t, 0.03);
        if (this.engineHarm2Gain) this.engineHarm2Gain.gain.setTargetAtTime(0, t, 0.03);
        if (this.turboGain) this.turboGain.gain.setTargetAtTime(0, t, 0.03);
        this.sirenGain.gain.setTargetAtTime(0, t, 0.03);
        if (this.driftGain) this.driftGain.gain.setTargetAtTime(0, t, 0.03);
        return;
      }

      const sr = Math.max(0, Math.min(1.5, speedRatio));
      this.activeModel = carModel;

      if (carModel === 'f1') {
        // ===== FORMULA 1 SCREAMING V12 (18,000 RPM + 6-speed sequential shifts!) =====
        if (idling) {
          const idleF = 165 + Math.sin(t * 28) * 6;
          this.engineOsc.type = 'sawtooth';
          this.engineOsc.frequency.setTargetAtTime(idleF, t, 0.04);
          this.engineSub.frequency.setTargetAtTime(idleF * 0.5, t, 0.04);
          this.engineHarm.frequency.setTargetAtTime(idleF * 2.0, t, 0.04);
          this.engineHarm2.frequency.setTargetAtTime(idleF * 3.0, t, 0.04);
          this.engineHarmGain.gain.setTargetAtTime(0.65, t, 0.04);
          this.engineHarm2Gain.gain.setTargetAtTime(0.42, t, 0.04);
          this.engineFilter.frequency.setTargetAtTime(920, t, 0.05);
          this.engineFilter.Q.setTargetAtTime(2.8, t, 0.05);
          this.engineGain.gain.setTargetAtTime(0.055, t, 0.06);
          this.turboGain.gain.setTargetAtTime(0, t, 0.04);
        } else {
          // 6 virtual sequential gears so the V12 screams up to redline and snaps on upshift!
          const gearCount = 6;
          const gearPos = Math.min(gearCount - 0.001, sr * (gearCount * 0.78));
          const gear = Math.floor(gearPos) + 1;
          const gearFrac = gearPos - Math.floor(gearPos);
          if (gear > this.lastF1Gear && sr > 0.25) {
            this.playF1Shift();
          }
          this.lastF1Gear = gear;

          const rpmNorm = Math.min(1.25, 0.36 + gearFrac * 0.64 + (gear - 1) * 0.055 + (nitro ? 0.16 : 0));
          const f1Base = 210 + rpmNorm * 410; // screaming high-pitched V12 fundamental!
          this.engineOsc.type = 'sawtooth';
          this.engineOsc.frequency.setTargetAtTime(f1Base, t, 0.025);
          this.engineSub.frequency.setTargetAtTime(f1Base * 0.5, t, 0.025);
          this.engineHarm.frequency.setTargetAtTime(f1Base * 2.0, t, 0.025);
          this.engineHarm2.frequency.setTargetAtTime(f1Base * 3.0, t, 0.025);
          this.engineHarmGain.gain.setTargetAtTime(0.75, t, 0.03);
          this.engineHarm2Gain.gain.setTargetAtTime(0.55, t, 0.03);
          this.engineFilter.frequency.setTargetAtTime(1100 + rpmNorm * 2600 + (nitro ? 700 : 0), t, 0.03);
          this.engineFilter.Q.setTargetAtTime(3.2, t, 0.04);
          this.engineGain.gain.setTargetAtTime(0.075 + sr * 0.045 + (nitro ? 0.03 : 0), t, 0.04);
          this.turboGain.gain.setTargetAtTime(0, t, 0.04);
        }
      } else if (carModel === 'mustang') {
        // ===== AMERICAN CROSS-PLANE V8 MUSCLE (Deep Chest Rumble + Lumpy Exhaust Lope) =====
        const lope = Math.sin(t * (idling ? 22 : 34 + sr * 48));
        if (idling) {
          const v8Idle = 42 + lope * 2.2;
          this.engineOsc.type = 'sawtooth';
          this.engineOsc.frequency.setTargetAtTime(v8Idle, t, 0.04);
          this.engineSub.frequency.setTargetAtTime(v8Idle * 0.5, t, 0.04);
          this.engineHarm.frequency.setTargetAtTime(v8Idle * 1.48, t, 0.04); // choppy cross-plane burble!
          this.engineHarmGain.gain.setTargetAtTime(0.62, t, 0.04);
          this.engineHarm2Gain.gain.setTargetAtTime(0, t, 0.04);
          this.engineFilter.frequency.setTargetAtTime(185 + lope * 45, t, 0.04);
          this.engineFilter.Q.setTargetAtTime(2.2, t, 0.05);
          this.engineGain.gain.setTargetAtTime(0.09 + lope * 0.015, t, 0.05);
          this.turboGain.gain.setTargetAtTime(0, t, 0.04);
        } else {
          const v8Base = 48 + sr * 96 + (nitro ? 28 : 0);
          this.engineOsc.type = 'sawtooth';
          this.engineOsc.frequency.setTargetAtTime(v8Base, t, 0.04);
          this.engineSub.frequency.setTargetAtTime(v8Base * 0.5, t, 0.04);
          this.engineHarm.frequency.setTargetAtTime(v8Base * 1.49, t, 0.04);
          this.engineHarmGain.gain.setTargetAtTime(0.7, t, 0.04);
          this.engineHarm2Gain.gain.setTargetAtTime(0.18, t, 0.04);
          this.engineHarm2.frequency.setTargetAtTime(v8Base * 2.01, t, 0.04);
          this.engineFilter.frequency.setTargetAtTime(240 + sr * 640 + lope * 55 + (nitro ? 420 : 0), t, 0.04);
          this.engineFilter.Q.setTargetAtTime(2.4, t, 0.05);
          this.engineGain.gain.setTargetAtTime(0.11 + sr * 0.065 + (nitro ? 0.035 : 0), t, 0.05);
          this.turboGain.gain.setTargetAtTime(0, t, 0.04);
        }
      } else if (carModel === 'rally') {
        // ===== TURBOCHARGED WRX RALLY (Boxer Rumble + Spooling Turbo Whine + BOV Flutter!) =====
        const prevBoost = this.turboBoost;
        const buildingBoost = active && (throttle || nitro) && sr > 0.15;
        if (buildingBoost) {
          this.turboBoost = Math.min(1, this.turboBoost + dt * (nitro ? 2.4 : 1.35));
        } else {
          this.turboBoost = Math.max(0, this.turboBoost - dt * 2.6);
        }

        // Trigger unmistakable "STU-TU-TU / PSHHH!" Blow-Off Valve when lifting off throttle or drifting at high boost!
        if (active && prevBoost > 0.48 && !buildingBoost && this.bovCooldown <= 0) {
          this.playTurboFlutter(prevBoost);
          this.bovCooldown = 0.75;
        }

        if (idling) {
          const idleF = 56 + Math.sin(t * 18) * 2.5;
          this.engineOsc.type = 'sawtooth';
          this.engineOsc.frequency.setTargetAtTime(idleF, t, 0.05);
          this.engineSub.frequency.setTargetAtTime(idleF * 0.5, t, 0.05);
          this.engineHarm.frequency.setTargetAtTime(idleF * 1.33, t, 0.05); // boxer rumble
          this.engineHarmGain.gain.setTargetAtTime(0.55, t, 0.05);
          this.engineHarm2Gain.gain.setTargetAtTime(0, t, 0.04);
          this.engineFilter.frequency.setTargetAtTime(220, t, 0.05);
          this.engineFilter.Q.setTargetAtTime(1.8, t, 0.05);
          this.engineGain.gain.setTargetAtTime(0.07, t, 0.06);
          this.turboGain.gain.setTargetAtTime(0, t, 0.05);
        } else {
          const rallyBase = 64 + sr * 112 + (nitro ? 34 : 0);
          this.engineOsc.type = 'sawtooth';
          this.engineOsc.frequency.setTargetAtTime(rallyBase, t, 0.04);
          this.engineSub.frequency.setTargetAtTime(rallyBase * 0.5, t, 0.04);
          this.engineHarm.frequency.setTargetAtTime(rallyBase * 1.33, t, 0.04);
          this.engineHarmGain.gain.setTargetAtTime(0.6, t, 0.04);
          this.engineHarm2Gain.gain.setTargetAtTime(0.15, t, 0.04);
          this.engineHarm2.frequency.setTargetAtTime(rallyBase * 2.0, t, 0.04);
          this.engineFilter.frequency.setTargetAtTime(300 + sr * 760 + (nitro ? 480 : 0), t, 0.04);
          this.engineFilter.Q.setTargetAtTime(1.9, t, 0.05);
          this.engineGain.gain.setTargetAtTime(0.085 + sr * 0.055 + (nitro ? 0.035 : 0), t, 0.05);

          // High-pitched spooling turbocharger whine!
          const turboFreq = 1450 + this.turboBoost * 2750 + sr * 400 + (nitro ? 500 : 0);
          this.turboOsc.frequency.setTargetAtTime(turboFreq, t, 0.05);
          this.turboGain.gain.setTargetAtTime(this.turboBoost > 0.08 ? 0.012 + this.turboBoost * 0.058 : 0, t, 0.05);
        }
      } else {
        // ===== PRIUS V4 / 4-CYLINDER HYBRID (Smooth Compact 4-Cylinder + Subtle Hybrid Hum) =====
        if (idling) {
          const v4Idle = 68 + Math.sin(t * 12) * 1.5;
          this.engineOsc.type = 'triangle';
          this.engineOsc.frequency.setTargetAtTime(v4Idle, t, 0.05);
          this.engineSub.frequency.setTargetAtTime(v4Idle * 0.5, t, 0.05);
          this.engineHarm.frequency.setTargetAtTime(v4Idle * 2.0, t, 0.05);
          this.engineHarmGain.gain.setTargetAtTime(0.28, t, 0.05);
          this.engineHarm2Gain.gain.setTargetAtTime(0, t, 0.05);
          this.engineFilter.frequency.setTargetAtTime(240, t, 0.06);
          this.engineFilter.Q.setTargetAtTime(1.0, t, 0.05);
          this.engineGain.gain.setTargetAtTime(0.048, t, 0.08);
          this.turboGain.gain.setTargetAtTime(0.008, t, 0.08);
          this.turboOsc.frequency.setTargetAtTime(420, t, 0.06); // quiet hybrid inverter hum
        } else {
          const v4Base = 74 + sr * 130 + (nitro ? 42 : 0);
          this.engineOsc.type = 'triangle';
          this.engineOsc.frequency.setTargetAtTime(v4Base, t, 0.04);
          this.engineSub.frequency.setTargetAtTime(v4Base * 0.5, t, 0.04);
          this.engineHarm.frequency.setTargetAtTime(v4Base * 2.0, t, 0.04); // clean 4-cyl 2nd harmonic buzz
          this.engineHarmGain.gain.setTargetAtTime(0.45, t, 0.04);
          this.engineHarm2Gain.gain.setTargetAtTime(0, t, 0.04);
          this.engineFilter.frequency.setTargetAtTime(300 + sr * 560 + (nitro ? 460 : 0), t, 0.05);
          this.engineFilter.Q.setTargetAtTime(1.2, t, 0.05);
          this.engineGain.gain.setTargetAtTime(0.072 + sr * 0.052 + (nitro ? 0.035 : 0), t, 0.05);
          // Subtle EV electric motor whine on light acceleration
          this.turboOsc.frequency.setTargetAtTime(460 + sr * 620, t, 0.06);
          this.turboGain.gain.setTargetAtTime(0.006 + Math.max(0, 0.45 - sr) * 0.014, t, 0.06);
        }
      }

      // Siren wail scales with proximity (0 = far, 1 = right on bumper)
      const prox = Math.max(0, Math.min(1, policeProximity));
      const wailSpeed = prox > 0.65 ? 9.5 : 4.2;
      this.sirenPhase += dt * wailSpeed;
      const sirenFreq = 640 + Math.sin(this.sirenPhase) * (prox > 0.65 ? 250 : 210);
      this.sirenOsc.frequency.setTargetAtTime(sirenFreq, t, 0.03);
      const targetSirenVol = active ? (0.015 + prox * 0.11) : (idling && prox > 0.05 ? prox * 0.07 : 0);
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

    // Turbo Blow-Off Valve flutter ("STU-TU-TU / PSHHH!") for the WRX Rally Turbo!
    playTurboFlutter(intensity = 0.8) {
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;
      const pulses = 3;
      for (let p = 0; p < pulses; p++) {
        const start = t + p * 0.068;
        const dur = 0.058;
        const bufSize = Math.floor(this.ctx.sampleRate * dur);
        const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;

        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2900 - p * 380, start);
        bp.Q.value = 3.2;

        const g = this.ctx.createGain();
        const amp = (0.16 * intensity) * (1 - p * 0.24);
        g.gain.setValueAtTime(amp, start);
        g.gain.exponentialRampToValueAtTime(0.001, start + dur);

        src.connect(bp);
        bp.connect(g);
        g.connect(this.sfxGain);
        src.start(start);
      }
    }

    // Crisp sequential gearbox shift bark for the F1 V12!
    playF1Shift() {
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.055);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.065);
    }

    // Audition rev burst when equipping/buying a car in the Garage!
    playEngineRev(carModel = 'prius') {
      this.init();
      if (!this.initialized || !this.ctx) return;
      const t = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const harm = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();

      if (carModel === 'f1') {
        osc.type = 'sawtooth';
        harm.type = 'triangle';
        osc.frequency.setValueAtTime(220, t);
        osc.frequency.exponentialRampToValueAtTime(640, t + 0.24);
        osc.frequency.exponentialRampToValueAtTime(290, t + 0.55);
        harm.frequency.setValueAtTime(660, t);
        harm.frequency.exponentialRampToValueAtTime(1920, t + 0.24);
        harm.frequency.exponentialRampToValueAtTime(870, t + 0.55);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2900, t);
        filter.Q.value = 3.0;
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.56);
      } else if (carModel === 'mustang') {
        osc.type = 'sawtooth';
        harm.type = 'sawtooth';
        osc.frequency.setValueAtTime(46, t);
        osc.frequency.exponentialRampToValueAtTime(132, t + 0.22);
        osc.frequency.exponentialRampToValueAtTime(52, t + 0.58);
        harm.frequency.setValueAtTime(68, t);
        harm.frequency.exponentialRampToValueAtTime(196, t + 0.22);
        harm.frequency.exponentialRampToValueAtTime(78, t + 0.58);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(620, t);
        filter.Q.value = 2.4;
        g.gain.setValueAtTime(0.24, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      } else if (carModel === 'rally') {
        osc.type = 'sawtooth';
        harm.type = 'sine'; // turbo whistle!
        osc.frequency.setValueAtTime(65, t);
        osc.frequency.exponentialRampToValueAtTime(175, t + 0.26);
        osc.frequency.exponentialRampToValueAtTime(75, t + 0.48);
        harm.frequency.setValueAtTime(1500, t);
        harm.frequency.exponentialRampToValueAtTime(3800, t + 0.26);
        harm.frequency.exponentialRampToValueAtTime(1800, t + 0.48);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(3600, t);
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        setTimeout(() => this.playTurboFlutter(0.9), 260);
      } else {
        osc.type = 'triangle';
        harm.type = 'sine';
        osc.frequency.setValueAtTime(75, t);
        osc.frequency.exponentialRampToValueAtTime(195, t + 0.22);
        osc.frequency.exponentialRampToValueAtTime(85, t + 0.45);
        harm.frequency.setValueAtTime(150, t);
        harm.frequency.exponentialRampToValueAtTime(390, t + 0.22);
        harm.frequency.exponentialRampToValueAtTime(170, t + 0.45);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(680, t);
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.47);
      }

      osc.connect(filter);
      harm.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      harm.start(t);
      osc.stop(t + 0.62);
      harm.stop(t + 0.62);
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
