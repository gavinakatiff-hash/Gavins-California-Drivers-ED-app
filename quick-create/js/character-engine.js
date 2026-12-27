(function (global) {
  'use strict';

  const QuickCreate = (global.QuickCreate = global.QuickCreate || {});

  const RATIO_CONFIG = {
    '9:16': { previewW: 540, previewH: 960, exportW: 720, exportH: 1280, cssClass: 'ratio-9-16' },
    '1:1': { previewW: 720, previewH: 720, exportW: 900, exportH: 900, cssClass: 'ratio-1-1' },
    '16:9': { previewW: 960, previewH: 540, exportW: 1280, exportH: 720, cssClass: 'ratio-16-9' }
  };

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function easeOutCubic(t) { const x = clamp01(t); return 1 - Math.pow(1 - x, 3); }
  function easeOutBack(t) { const x = clamp01(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }

  function hexToRgb(hex) {
    const clean = (hex || '#6366f1').replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
    const n = parseInt(full, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgba(hex, a) { const { r, g, b } = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  // Precompute 30fps amplitude envelope from real AudioBuffer so mouth lip-sync matches EVERY syllable!
  function buildLipSyncEnvelope(audioBuffer) {
    if (!audioBuffer) return null;
    const fps = 30;
    const data = audioBuffer.getChannelData(0);
    const sr = audioBuffer.sampleRate;
    const samplesPerFrame = Math.max(1, Math.floor(sr / fps));
    const frameCount = Math.ceil(data.length / samplesPerFrame);
    const env = new Float32Array(frameCount);

    for (let f = 0; f < frameCount; f++) {
      let sum = 0;
      const start = f * samplesPerFrame;
      const end = Math.min(data.length, start + samplesPerFrame);
      for (let i = start; i < end; i++) sum += Math.abs(data[i]);
      const avg = sum / Math.max(1, end - start);
      env[f] = Math.min(1, avg * 6.5);
    }
    return env;
  }

  function sampleMouthOpen(scene, localTime) {
    const voiceLocal = localTime - 0.14;
    if (voiceLocal < 0) return 0;
    if (scene.lipEnvelope && scene.lipEnvelope.length) {
      const idx = Math.floor(voiceLocal * 30);
      if (idx >= 0 && idx < scene.lipEnvelope.length) {
        return scene.lipEnvelope[idx];
      }
      return 0;
    }
    // Never silently flap the mouth when no audio buffer is playing
    return 0;
  }

  // ---- 6 Rich Custom Illustrated Environments ----
  function drawEnvironment(ctx, w, h, setting, accent, elapsed, scale) {
    ctx.save();
    if (setting === 'cafe') {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#271a14');
      bg.addColorStop(0.55, '#3b251a');
      bg.addColorStop(1, '#1a110d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Sunlit cafe window
      const winW = w * 0.56, winH = h * 0.34, wx = w * 0.22, wy = h * 0.11;
      const sky = ctx.createLinearGradient(wx, wy, wx, wy + winH);
      sky.addColorStop(0, '#fed7aa');
      sky.addColorStop(1, '#fb923c');
      roundRect(ctx, wx, wy, winW, winH, 16 * scale);
      ctx.fillStyle = sky;
      ctx.fill();
      ctx.strokeStyle = '#4a3022';
      ctx.lineWidth = 6 * scale;
      ctx.stroke();
      // Window mullions
      ctx.beginPath();
      ctx.moveTo(wx + winW / 2, wy); ctx.lineTo(wx + winW / 2, wy + winH);
      ctx.moveTo(wx, wy + winH * 0.55); ctx.lineTo(wx + winW, wy + winH * 0.55);
      ctx.stroke();

      // Warm glowing pendant lamps
      [0.24, 0.76].forEach((rx, idx) => {
        const lx = w * rx;
        const swing = Math.sin(elapsed * 1.1 + idx) * 3 * scale;
        ctx.strokeStyle = '#18100c';
        ctx.lineWidth = 2.5 * scale;
        ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx + swing, h * 0.14); ctx.stroke();
        const glow = ctx.createRadialGradient(lx + swing, h * 0.16, 4, lx + swing, h * 0.16, 95 * scale);
        glow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
        glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(lx - 100 * scale, 0, 200 * scale, h * 0.35);
        ctx.fillStyle = '#451a03';
        ctx.beginPath(); ctx.arc(lx + swing, h * 0.14, 18 * scale, Math.PI, 0); ctx.fill();
      });

      // Wooden cafe table foreground surface
      ctx.fillStyle = '#5c3a24';
      ctx.fillRect(0, h * 0.72, w, h * 0.28);
      ctx.fillStyle = '#784c30';
      ctx.fillRect(0, h * 0.72, w, 10 * scale);
    } else if (setting === 'gym') {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(0.65, '#1e293b');
      bg.addColorStop(1, '#090d16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Sleek studio LED light bars
      ctx.fillStyle = rgba(accent, 0.25);
      for (let i = 0; i < 4; i++) {
        const y = h * (0.14 + i * 0.13);
        ctx.fillRect(w * 0.08, y, w * 0.84, 3 * scale);
      }
      // Subtle studio mirror frame
      roundRect(ctx, w * 0.1, h * 0.12, w * 0.8, h * 0.44, 14 * scale);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 2 * scale;
      ctx.stroke();

      // Rubber gym floor
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, h * 0.73, w, h * 0.27);
      ctx.fillStyle = accent;
      ctx.fillRect(0, h * 0.73, w, 4 * scale);
    } else if (setting === 'office') {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#131b2e');
      bg.addColorStop(0.6, '#1e293b');
      bg.addColorStop(1, '#0f172a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Large loft window with soft twilight/morning skyline
      const wx = w * 0.1, wy = h * 0.1, ww = w * 0.8, wh = h * 0.42;
      const sky = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(1, '#818cf8');
      roundRect(ctx, wx, wy, ww, wh, 14 * scale);
      ctx.fillStyle = sky;
      ctx.fill();
      // City silhouette inside window
      ctx.save();
      roundRect(ctx, wx, wy, ww, wh, 14 * scale);
      ctx.clip();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      [0.05, 0.18, 0.34, 0.52, 0.68, 0.82].forEach((bx, i) => {
        const bh = wh * (0.28 + ((i * 19) % 30) / 100);
        ctx.fillRect(wx + ww * bx, wy + wh - bh, ww * 0.12, bh);
      });
      ctx.restore();

      // Clean modern desk surface
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, h * 0.73, w, h * 0.27);
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, h * 0.73, w, 8 * scale);
    } else if (setting === 'bakery') {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#331d12');
      bg.addColorStop(0.6, '#4a2a19');
      bg.addColorStop(1, '#1f120b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Warm bakery shelf & glow
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.35, 20, w * 0.5, h * 0.35, w * 0.65);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Countertop
      ctx.fillStyle = '#7c4a2d';
      ctx.fillRect(0, h * 0.73, w, h * 0.27);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(0, h * 0.73, w, 10 * scale);
    } else if (setting === 'outdoor') {
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(0.65, '#38bdf8');
      sky.addColorStop(1, '#fde68a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Drifting clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      [0.15, 0.65].forEach((cx, i) => {
        const px = ((w * cx + elapsed * (8 + i * 5)) % (w + 160 * scale)) - 80 * scale;
        const py = h * (0.14 + i * 0.08);
        ctx.beginPath();
        ctx.arc(px, py, 24 * scale, 0, Math.PI * 2);
        ctx.arc(px + 22 * scale, py - 8 * scale, 28 * scale, 0, Math.PI * 2);
        ctx.arc(px + 46 * scale, py, 22 * scale, 0, Math.PI * 2);
        ctx.fill();
      });

      // Soft sunlit park hills
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.ellipse(w * 0.25, h * 0.74, w * 0.55, h * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#166534';
      ctx.beginPath();
      ctx.ellipse(w * 0.78, h * 0.76, w * 0.55, h * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#14532d';
      ctx.fillRect(0, h * 0.75, w, h * 0.25);
    } else {
      // Modern Animated Brand Studio Backdrop
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const ox = w * (0.5 + 0.22 * Math.sin(elapsed * 0.5));
      const oy = h * 0.34;
      const g = ctx.createRadialGradient(ox, oy, 10, ox, oy, Math.max(w, h) * 0.62);
      g.addColorStop(0, rgba(accent, 0.36));
      g.addColorStop(1, rgba(accent, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#0b1020';
      ctx.fillRect(0, h * 0.74, w, h * 0.26);
      ctx.fillStyle = rgba(accent, 0.5);
      ctx.fillRect(0, h * 0.74, w, 3 * scale);
    }

    // Floating soft bokeh ambient lights across all settings
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 173 + elapsed * (9 + i * 2)) % (w + 40)) - 20;
      const by = h * (0.15 + ((i * 31) % 45) / 100) + Math.sin(elapsed + i) * 8 * scale;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.arc(bx, by, (6 + (i % 3) * 4) * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- Expressive Modern Vector Character with Real-Time Lip-Sync ----
  function drawCharacter(ctx, opts) {
    const {
      x, y, scale, facing, character, isSpeaking, mouthOpen, emotion, elapsed, charSeed
    } = opts;

    const bob = Math.sin(elapsed * (isSpeaking ? 5.2 : 2.2) + charSeed) * (isSpeaking ? 3.5 : 1.8) * scale;
    const headTilt = isSpeaking ? Math.sin(elapsed * 4.5 + charSeed) * 0.045 : Math.sin(elapsed * 1.4 + charSeed) * 0.02;
    const blinkCycle = (elapsed + charSeed * 1.7) % 3.8;
    const isBlinking = blinkCycle > 3.66;

    ctx.save();
    ctx.translate(x, y + bob);
    if (facing < 0) ctx.scale(-1, 1);

    // Subtle speaker spotlight halo behind active speaker
    if (isSpeaking) {
      const halo = ctx.createRadialGradient(0, -60 * scale, 10, 0, -60 * scale, 130 * scale);
      halo.addColorStop(0, rgba(character.shirt, 0.28));
      halo.addColorStop(1, rgba(character.shirt, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -60 * scale, 130 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Torso / Shoulders (modern flat-shaded editorial vector)
    ctx.fillStyle = character.shirt;
    roundRect(ctx, -68 * scale, 12 * scale, 136 * scale, 145 * scale, 48 * scale);
    ctx.fill();

    // Subtle collar / accent stripe
    ctx.fillStyle = rgba('#ffffff', 0.18);
    ctx.beginPath();
    ctx.arc(0, 18 * scale, 24 * scale, 0, Math.PI);
    ctx.fill();

    // Resting back arm + expressive gesturing front arm when speaking
    ctx.strokeStyle = character.shirt;
    ctx.lineWidth = 22 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-46 * scale, 56 * scale);
    ctx.quadraticCurveTo(-60 * scale, 96 * scale, -52 * scale, 134 * scale);
    ctx.stroke();

    if (isSpeaking) {
      const gestY = 56 * scale + Math.sin(elapsed * 8.2 + charSeed) * 13 * scale;
      const gestX = 56 * scale + Math.cos(elapsed * 6.2) * 5 * scale;
      ctx.beginPath();
      ctx.moveTo(42 * scale, 58 * scale);
      ctx.quadraticCurveTo(64 * scale, 74 * scale, gestX, gestY);
      ctx.stroke();

      ctx.fillStyle = character.skin;
      ctx.beginPath();
      ctx.arc(gestX, gestY - 4 * scale, 13 * scale, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(46 * scale, 56 * scale);
      ctx.quadraticCurveTo(58 * scale, 96 * scale, 50 * scale, 134 * scale);
      ctx.stroke();
    }

    // Neck
    ctx.fillStyle = character.skin;
    roundRect(ctx, -16 * scale, -18 * scale, 32 * scale, 42 * scale, 12 * scale);
    ctx.fill();
    // Neck shadow
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(-16 * scale, -4 * scale, 32 * scale, 10 * scale);

    // Head Group (rotates slightly with speech)
    ctx.save();
    ctx.translate(0, -62 * scale);
    ctx.rotate(headTilt);

    // Back hair layer (for long / bob styles)
    ctx.fillStyle = character.hair;
    if (character.hairStyle === 'long') {
      roundRect(ctx, -56 * scale, -42 * scale, 112 * scale, 118 * scale, 42 * scale);
      ctx.fill();
    } else if (character.hairStyle === 'bob') {
      roundRect(ctx, -54 * scale, -42 * scale, 108 * scale, 92 * scale, 40 * scale);
      ctx.fill();
    }

    // Ears
    ctx.fillStyle = character.skin;
    ctx.beginPath();
    ctx.arc(-44 * scale, 6 * scale, 11 * scale, 0, Math.PI * 2);
    ctx.arc(44 * scale, 6 * scale, 11 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Head shape
    ctx.fillStyle = character.skin;
    roundRect(ctx, -44 * scale, -48 * scale, 88 * scale, 98 * scale, 42 * scale);
    ctx.fill();

    // Soft blush cheeks
    ctx.fillStyle = 'rgba(244, 114, 182, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-22 * scale, 16 * scale, 10 * scale, 6 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(26 * scale, 16 * scale, 10 * scale, 6 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Top hair styling
    ctx.fillStyle = character.hair;
    ctx.beginPath();
    ctx.ellipse(0, -34 * scale, 47 * scale, 25 * scale, -0.06, Math.PI, Math.PI * 2);
    ctx.fill();
    if (character.hairStyle === 'short' || character.hairStyle === 'fade') {
      roundRect(ctx, -44 * scale, -54 * scale, 88 * scale, 26 * scale, 16 * scale);
      ctx.fill();
    } else {
      // Swept side bangs
      ctx.beginPath();
      ctx.moveTo(-45 * scale, -32 * scale);
      ctx.quadraticCurveTo(-5 * scale, -14 * scale, 44 * scale, -32 * scale);
      ctx.lineTo(44 * scale, -52 * scale);
      ctx.lineTo(-45 * scale, -52 * scale);
      ctx.closePath();
      ctx.fill();
    }

    // Expressive Eyebrows
    const browRaise = emotion === 'surprised' || emotion === 'curious' ? -5 * scale : emotion === 'excited' ? -3 * scale : 0;
    ctx.strokeStyle = character.hair;
    ctx.lineWidth = 3.5 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-24 * scale, -15 * scale + browRaise);
    ctx.quadraticCurveTo(-15 * scale, -19 * scale + browRaise, -6 * scale, -15 * scale + browRaise);
    ctx.moveTo(10 * scale, -15 * scale + browRaise);
    ctx.quadraticCurveTo(19 * scale, -19 * scale + browRaise, 28 * scale, -15 * scale + browRaise);
    ctx.stroke();

    // Eyes (with natural blink & slight gaze forward)
    if (isBlinking) {
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.moveTo(-22 * scale, -2 * scale); ctx.lineTo(-10 * scale, -2 * scale);
      ctx.moveTo(12 * scale, -2 * scale); ctx.lineTo(24 * scale, -2 * scale);
      ctx.stroke();
    } else {
      [-15, 19].forEach((ex) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex * scale, -2 * scale, 7.5 * scale, 8.5 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc((ex + 1.5) * scale, -2 * scale, 4.4 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc((ex + 3) * scale, -4.5 * scale, 1.8 * scale, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Subtle nose
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 2.4 * scale;
    ctx.beginPath();
    ctx.moveTo(3 * scale, 2 * scale);
    ctx.quadraticCurveTo(7 * scale, 10 * scale, 2 * scale, 12 * scale);
    ctx.stroke();

    // Real-Time Audio-Driven Lip-Sync Mouth!
    const mouthY = 26 * scale;
    const open = isSpeaking ? clamp01(mouthOpen) : 0;
    if (open > 0.08) {
      const mw = (11 + open * 8) * scale;
      const mh = (4 + open * 13) * scale;
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.ellipse(3 * scale, mouthY, mw, mh, 0, 0, Math.PI * 2);
      ctx.fill();
      // Upper teeth gleam
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, 3 * scale - mw * 0.65, mouthY - mh * 0.72, mw * 1.3, Math.min(5 * scale, mh * 0.55), 3 * scale);
      ctx.fill();
    } else {
      // Friendly listening smile
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 3.2 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (emotion === 'curious' || emotion === 'thinking') {
        ctx.moveTo(-7 * scale, mouthY);
        ctx.quadraticCurveTo(3 * scale, mouthY + 3 * scale, 12 * scale, mouthY - 2 * scale);
      } else {
        ctx.moveTo(-10 * scale, mouthY - 1 * scale);
        ctx.quadraticCurveTo(3 * scale, mouthY + 10 * scale, 15 * scale, mouthY - 1 * scale);
      }
      ctx.stroke();
    }

    ctx.restore(); // end head
    ctx.restore();
  }

  // ---- Sleek Animated Live Smartphone Product / App Mockup ----
  function drawLiveProductMockup(ctx, cx, cy, scale, plan, activeStepIdx, localTime) {
    const pop = easeOutBack(localTime / 0.45);
    const pw = 215 * scale;
    const ph = 370 * scale;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pop, pop);

    // Phone drop shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 32 * scale;
    ctx.shadowOffsetY = 14 * scale;

    // Phone outer chassis
    roundRect(ctx, -pw / 2, -ph / 2, pw, ph, 28 * scale);
    ctx.fillStyle = '#0b0d12';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2.5 * scale;
    ctx.stroke();

    // Inner screen
    const pad = 9 * scale;
    const sw = pw - pad * 2;
    const sh = ph - pad * 2;
    roundRect(ctx, -sw / 2, -sh / 2, sw, sh, 20 * scale);
    ctx.fillStyle = '#131722';
    ctx.fill();

    // Notch pill
    roundRect(ctx, -28 * scale, -sh / 2 + 8 * scale, 56 * scale, 10 * scale, 5 * scale);
    ctx.fillStyle = '#050608';
    ctx.fill();

    // Brand Header inside App Screen
    const topY = -sh / 2 + 34 * scale;
    ctx.fillStyle = plan.accent;
    roundRect(ctx, -sw / 2 + 14 * scale, topY, 26 * scale, 26 * scale, 7 * scale);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(14 * scale)}px "Space Grotesk", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((plan.brand || 'A').charAt(0).toUpperCase(), -sw / 2 + 27 * scale, topY + 13 * scale);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(14 * scale)}px "Space Grotesk", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText((plan.brand || 'App').slice(0, 16), -sw / 2 + 48 * scale, topY + 13 * scale);

    // Demo Title Banner
    const bannerY = topY + 38 * scale;
    roundRect(ctx, -sw / 2 + 14 * scale, bannerY, sw - 28 * scale, 48 * scale, 10 * scale);
    ctx.fillStyle = rgba(plan.accent, 0.2);
    ctx.fill();
    ctx.strokeStyle = rgba(plan.accent, 0.55);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(13 * scale)}px "Inter", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText((plan.appDemo && plan.appDemo.demoTitle) || plan.brand, 0, bannerY + 24 * scale);

    // 3 Concrete Animated Feature / Step Cards!
    const steps = (plan.appDemo && plan.appDemo.steps) || ['Fast setup', 'Smart workflow', 'Instant results'];
    steps.slice(0, 3).forEach((stepText, idx) => {
      const sy = bannerY + 62 * scale + idx * 54 * scale;
      const isHighlighted = idx <= activeStepIdx;
      const cardPop = easeOutCubic((localTime - idx * 0.18) / 0.35);

      ctx.save();
      ctx.globalAlpha = 0.35 + 0.65 * cardPop;
      roundRect(ctx, -sw / 2 + 14 * scale, sy, sw - 28 * scale, 44 * scale, 10 * scale);
      ctx.fillStyle = isHighlighted ? rgba(plan.accent, 0.24) : '#1b2030';
      ctx.fill();
      ctx.strokeStyle = isHighlighted ? plan.accent : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = isHighlighted ? 1.8 : 1;
      ctx.stroke();

      // Check badge
      ctx.fillStyle = isHighlighted ? '#22c55e' : '#334155';
      ctx.beginPath();
      ctx.arc(-sw / 2 + 32 * scale, sy + 22 * scale, 9 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(11 * scale)}px "Inter", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(isHighlighted ? '✓' : String(idx + 1), -sw / 2 + 32 * scale, sy + 22.5 * scale);

      // Step text cleanly wrapped up to 2 lines (never awkwardly truncated at 20 chars!)
      ctx.fillStyle = '#f8fafc';
      ctx.font = `600 ${Math.round(10.8 * scale)}px "Inter", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const maxTextW = sw - 74 * scale;
      const words = String(stepText || '').split(/\s+/).filter(Boolean);
      const stepLines = [];
      let lineBuf = '';
      for (const word of words) {
        const test = lineBuf ? `${lineBuf} ${word}` : word;
        if (ctx.measureText(test).width <= maxTextW) {
          lineBuf = test;
        } else {
          if (lineBuf) stepLines.push(lineBuf);
          lineBuf = word;
          if (stepLines.length === 1) break;
        }
      }
      if (lineBuf && stepLines.length < 2) {
        let finalL = lineBuf;
        while (finalL.length > 3 && ctx.measureText(finalL).width > maxTextW) finalL = finalL.slice(0, -1);
        stepLines.push(finalL);
      }
      if (stepLines.length === 1) {
        ctx.fillText(stepLines[0], -sw / 2 + 48 * scale, sy + 22 * scale);
      } else {
        ctx.fillText(stepLines[0] || '', -sw / 2 + 48 * scale, sy + 15.5 * scale);
        ctx.fillText(stepLines[1] || '', -sw / 2 + 48 * scale, sy + 29.5 * scale);
      }
      ctx.restore();
    });

    // Bottom CTA pill inside phone
    const pCtaY = sh / 2 - 44 * scale;
    roundRect(ctx, -sw / 2 + 18 * scale, pCtaY, sw - 36 * scale, 32 * scale, 16 * scale);
    ctx.fillStyle = plan.accent;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(12 * scale)}px "Space Grotesk", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(plan.cta || 'Get Started', 0, pCtaY + 16.5 * scale);

    ctx.restore();
  }

  // ---- Speaker-Tagged Word-Highlighted Captions ----
  function drawCaptions(ctx, w, h, scene, sceneProgress, plan, scale) {
    const words = String(scene.narration || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;

    const voiceColors = { ava: '#f472b6', emma: '#c084fc', andrew: '#38bdf8', brian: '#fbbf24' };
    const highlightColor = plan.isDialogue ? (voiceColors[scene.voice] || plan.accent) : plan.accent;

    const chunkSize = 6;
    const totalChunks = Math.ceil(words.length / chunkSize);
    const activeWordIdx = Math.min(words.length - 1, Math.floor(clamp01(sceneProgress) * words.length));
    const chunkIdx = Math.min(totalChunks - 1, Math.floor(activeWordIdx / chunkSize));
    const chunkWords = words.slice(chunkIdx * chunkSize, (chunkIdx + 1) * chunkSize);
    const localHighlight = activeWordIdx - chunkIdx * chunkSize;

    const fontSize = Math.round(23 * scale);
    ctx.save();
    ctx.font = `800 ${fontSize}px "Inter", sans-serif`;

    const maxLineW = w * 0.84;
    const spaceW = ctx.measureText(' ').width;
    const lines = [];
    let cur = [], curW = 0;

    chunkWords.forEach((word, idx) => {
      const ww = ctx.measureText(word).width;
      if (cur.length && curW + spaceW + ww > maxLineW) {
        lines.push(cur);
        cur = [{ word, idx, w: ww }];
        curW = ww;
      } else {
        cur.push({ word, idx, w: ww });
        curW += (cur.length > 1 ? spaceW : 0) + ww;
      }
    });
    if (cur.length) lines.push(cur);

    const lineH = Math.round(fontSize * 1.36);
    const padY = Math.round(13 * scale);
    const padX = Math.round(18 * scale);
    const boxH = lines.length * lineH + padY * 2;
    const widest = lines.reduce((m, ln) => Math.max(m, ln.reduce((s, x) => s + x.w, 0) + spaceW * (ln.length - 1)), 0);
    const boxW = Math.min(w * 0.9, widest + padX * 2);
    const bx = (w - boxW) / 2;
    const by = h - Math.round((h > w ? 112 : 54) * scale) - boxH;

    // Speaker Name Pill
    if (plan.isDialogue && scene.speaker) {
      ctx.save();
      const sLabel = scene.speaker.toUpperCase();
      ctx.font = `800 ${Math.round(13 * scale)}px "Space Grotesk", sans-serif`;
      const sw = ctx.measureText(sLabel).width + 24 * scale;
      const sh = Math.round(25 * scale);
      roundRect(ctx, w / 2 - sw / 2, by - sh - 7 * scale, sw, sh, sh / 2);
      ctx.fillStyle = highlightColor;
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sLabel, w / 2, by - sh / 2 - 6.5 * scale);
      ctx.restore();
    }

    roundRect(ctx, bx, by, boxW, boxH, 14 * scale);
    ctx.fillStyle = 'rgba(8, 10, 15, 0.86)';
    ctx.fill();
    ctx.strokeStyle = rgba(highlightColor, 0.5);
    ctx.lineWidth = Math.max(1.2, 1.4 * scale);
    ctx.stroke();

    ctx.font = `800 ${fontSize}px "Inter", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    lines.forEach((ln, lIdx) => {
      const lw = ln.reduce((s, x) => s + x.w, 0) + spaceW * (ln.length - 1);
      let cx = w / 2 - lw / 2;
      const cy = by + padY + lIdx * lineH + lineH / 2;
      ln.forEach((item) => {
        ctx.fillStyle = item.idx === localHighlight ? highlightColor : '#ffffff';
        ctx.fillText(item.word, cx, cy);
        cx += item.w + spaceW;
      });
    });

    ctx.restore();
  }

  // ---- Master Animated Frame Renderer ----
  function renderFrame(canvas, plan, elapsedSec) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const scale = Math.min(w, h) / 540;
    const isVert = h > w * 1.15;
    const scenes = plan.scenes || [];

    let acc = 0, activeIdx = 0, localTime = 0;
    for (let i = 0; i < scenes.length; i++) {
      const dur = scenes[i].actualDuration || scenes[i].duration || 4;
      if (elapsedSec < acc + dur || i === scenes.length - 1) {
        activeIdx = i;
        localTime = Math.max(0, elapsedSec - acc);
        break;
      }
      acc += dur;
    }

    const scene = scenes[activeIdx];
    const sceneDur = scene.actualDuration || scene.duration || 4;
    const sceneProgress = clamp01(localTime / Math.max(0.4, sceneDur));
    // Lock caption word highlight to actual spoken audio length (not trailing silence!)
    const voiceDur = scene.audioBuffer && scene.audioBuffer.duration > 0.3
      ? scene.audioBuffer.duration
      : Math.max(0.4, sceneDur - 0.35);
    const speechProgress = clamp01((localTime - 0.14) / voiceDur);
    const mouthOpen = sampleMouthOpen(scene, localTime);

    // 1. Custom Illustrated Environment
    drawEnvironment(ctx, w, h, plan.setting, plan.accent, elapsedSec, scale);

    // 2. Dynamic Camera Staging per Shot Type
    const cast = plan.cast || [];
    const activeChar = cast[scene.speakerIdx] || cast[0];
    const shot = scene.shot || 'two-shot';
    const charBaseY = h * (isVert ? 0.62 : 0.64);

    if (shot === 'phone-demo') {
      // Character on left/bottom + Live Animated App/Product Mockup prominently displayed!
      if (isVert) {
        drawLiveProductMockup(ctx, w * 0.5, h * 0.34, scale * 0.94, plan, scene.demoStepIdx, localTime);
        drawCharacter(ctx, {
          x: w * 0.24, y: h * 0.72, scale: scale * 0.85, facing: 1,
          character: activeChar, isSpeaking: true, mouthOpen, emotion: scene.emotion, elapsed: elapsedSec, charSeed: scene.speakerIdx + 1
        });
        if (plan.isDialogue && cast[1]) {
          const otherIdx = scene.speakerIdx === 0 ? 1 : 0;
          drawCharacter(ctx, {
            x: w * 0.76, y: h * 0.72, scale: scale * 0.82, facing: -1,
            character: cast[otherIdx], isSpeaking: false, mouthOpen: 0, emotion: 'curious', elapsed: elapsedSec, charSeed: otherIdx + 1
          });
        }
      } else {
        drawCharacter(ctx, {
          x: w * 0.28, y: charBaseY, scale: scale * 1.02, facing: 1,
          character: activeChar, isSpeaking: true, mouthOpen, emotion: scene.emotion, elapsed: elapsedSec, charSeed: scene.speakerIdx + 1
        });
        drawLiveProductMockup(ctx, w * 0.68, h * 0.40, scale * 0.78, plan, scene.demoStepIdx, localTime);
      }
    } else if (shot === 'speaker-closeup') {
      // Intimate medium close-up of the active speaker talking directly!
      drawCharacter(ctx, {
        x: w * 0.5, y: h * (isVert ? 0.54 : 0.58), scale: scale * (isVert ? 1.48 : 1.3),
        facing: scene.speakerIdx === 1 ? -1 : 1,
        character: activeChar, isSpeaking: true, mouthOpen, emotion: scene.emotion, elapsed: elapsedSec, charSeed: scene.speakerIdx + 1
      });
    } else if (shot === 'cta-finale') {
      // Closing Finale: Characters smiling + Brand CTA Card!
      if (plan.isDialogue && cast.length >= 2) {
        drawCharacter(ctx, {
          x: w * 0.27, y: h * (isVert ? 0.66 : 0.68), scale: scale * 0.95, facing: 1,
          character: cast[0], isSpeaking: scene.speakerIdx === 0, mouthOpen: scene.speakerIdx === 0 ? mouthOpen : 0, emotion: 'excited', elapsed: elapsedSec, charSeed: 1
        });
        drawCharacter(ctx, {
          x: w * 0.73, y: h * (isVert ? 0.66 : 0.68), scale: scale * 0.95, facing: -1,
          character: cast[1], isSpeaking: scene.speakerIdx === 1, mouthOpen: scene.speakerIdx === 1 ? mouthOpen : 0, emotion: 'excited', elapsed: elapsedSec, charSeed: 2
        });
      } else {
        drawCharacter(ctx, {
          x: w * 0.5, y: h * (isVert ? 0.66 : 0.68), scale: scale * 1.05, facing: 1,
          character: cast[0], isSpeaking: true, mouthOpen, emotion: 'excited', elapsed: elapsedSec, charSeed: 1
        });
      }

      // Floating Brand + Pulsing CTA Card at upper-center
      const enter = easeOutBack(localTime / 0.48);
      const cardY = h * (isVert ? 0.24 : 0.26);
      ctx.save();
      ctx.translate(w / 2, cardY);
      ctx.scale(enter, enter);

      const cardW = Math.min(w * 0.84, 420 * scale);
      const hasBadge = Boolean(plan.offerBadge && plan.offerBadge.trim());
      const cardH = Math.round((hasBadge ? 174 : 150) * scale);
      roundRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 20 * scale);
      ctx.fillStyle = 'rgba(11, 14, 22, 0.9)';
      ctx.fill();
      ctx.strokeStyle = plan.accent;
      ctx.lineWidth = 2.2 * scale;
      ctx.stroke();

      if (hasBadge) {
        const badgeText = plan.offerBadge.toUpperCase();
        ctx.font = `800 ${Math.round(12 * scale)}px "Inter", sans-serif`;
        const bdw = Math.min(cardW - 36 * scale, ctx.measureText(badgeText).width + 24 * scale);
        roundRect(ctx, -bdw / 2, -cardH / 2 + 16 * scale, bdw, 24 * scale, 12 * scale);
        ctx.fillStyle = rgba(plan.accent, 0.25);
        ctx.fill();
        ctx.fillStyle = '#e0e7ff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, 0, -cardH / 2 + 28 * scale);
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(28 * scale)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(plan.brand, 0, (hasBadge ? -12 : -24) * scale);

      const pulse = 1 + 0.035 * Math.sin(elapsedSec * 8);
      ctx.save();
      ctx.translate(0, (hasBadge ? 42 : 30) * scale);
      ctx.scale(pulse, pulse);
      const ctaText = (plan.cta || 'Try It Now') + '  →';
      ctx.font = `800 ${Math.round(19 * scale)}px "Space Grotesk", sans-serif`;
      const bw = Math.max(185 * scale, ctx.measureText(ctaText).width + 44 * scale);
      const bh = Math.round(46 * scale);
      roundRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
      ctx.fillStyle = plan.accent;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(ctaText, 0, 1);
      ctx.restore();

      ctx.restore();
    } else {
      // Classic 2-Person Conversation Two-Shot!
      if (plan.isDialogue && cast.length >= 2) {
        drawCharacter(ctx, {
          x: w * 0.28, y: charBaseY, scale: scale * (isVert ? 1.08 : 1.15), facing: 1,
          character: cast[0], isSpeaking: scene.speakerIdx === 0, mouthOpen: scene.speakerIdx === 0 ? mouthOpen : 0,
          emotion: scene.speakerIdx === 0 ? scene.emotion : 'curious', elapsed: elapsedSec, charSeed: 1
        });
        drawCharacter(ctx, {
          x: w * 0.72, y: charBaseY, scale: scale * (isVert ? 1.08 : 1.15), facing: -1,
          character: cast[1], isSpeaking: scene.speakerIdx === 1, mouthOpen: scene.speakerIdx === 1 ? mouthOpen : 0,
          emotion: scene.speakerIdx === 1 ? scene.emotion : 'curious', elapsed: elapsedSec, charSeed: 2
        });
      } else {
        drawCharacter(ctx, {
          x: w * 0.5, y: charBaseY, scale: scale * 1.2, facing: 1,
          character: cast[0], isSpeaking: true, mouthOpen, emotion: scene.emotion, elapsed: elapsedSec, charSeed: 1
        });
      }
    }

    // 3. Top Progress Segments + Brand Pill
    const pad = Math.round(18 * scale);
    const gap = Math.round(5 * scale);
    const segW = (w - pad * 2 - gap * (scenes.length - 1)) / scenes.length;
    const barH = Math.max(3, Math.round(3.5 * scale));
    scenes.forEach((_, idx) => {
      const sx = pad + idx * (segW + gap);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      roundRect(ctx, sx, Math.round(14 * scale), segW, barH, barH / 2);
      ctx.fill();
      const fill = idx < activeIdx ? 1 : idx === activeIdx ? sceneProgress : 0;
      if (fill > 0) {
        ctx.fillStyle = idx === activeIdx ? plan.accent : '#ffffff';
        roundRect(ctx, sx, Math.round(14 * scale), segW * fill, barH, barH / 2);
        ctx.fill();
      }
    });

    // Top-left Brand Pill
    ctx.save();
    const bLabel = (plan.brand || 'QUICK CREATE').toUpperCase();
    ctx.font = `700 ${Math.round(14 * scale)}px "Space Grotesk", sans-serif`;
    const bw = ctx.measureText(bLabel).width + 24 * scale;
    const bh = Math.round(30 * scale);
    roundRect(ctx, pad, Math.round(28 * scale), bw, bh, bh / 2);
    ctx.fillStyle = 'rgba(9, 10, 15, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bLabel, pad + bw / 2, Math.round(28 * scale) + bh / 2 + 0.5);
    ctx.restore();

    // 4. Word-Highlighted Captions with Speaker Badge (synced to actual audio duration!)
    drawCaptions(ctx, w, h, scene, speechProgress, plan, scale);

    // Subtle cut flash on scene change
    if (activeIdx > 0 && localTime < 0.16) {
      ctx.fillStyle = rgba(plan.accent, (1 - localTime / 0.16) * 0.18);
      ctx.fillRect(0, 0, w, h);
    }

    return activeIdx;
  }

  // ---- Audio Mixer (Neural US English Voices + Subtle Warm Commercial Music) ----
  class CommercialAudioMixer {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.mediaDest = null;
      this.activeNodes = [];
      this.musicTimer = null;
    }

    ensureContext() {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) {
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.94;
        this.masterGain.connect(this.ctx.destination);
        if (typeof this.ctx.createMediaStreamDestination === 'function') {
          this.mediaDest = this.ctx.createMediaStreamDestination();
          this.masterGain.connect(this.mediaDest);
        }
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    async decodeMp3Blob(blob) {
      const ctx = this.ensureContext();
      if (!ctx) return null;
      const arr = await blob.arrayBuffer();
      return await ctx.decodeAudioData(arr.slice(0));
    }

    getStream() {
      this.ensureContext();
      return this.mediaDest ? this.mediaDest.stream : null;
    }

    stop() {
      this.activeNodes.forEach((n) => {
        try { n.stop(); } catch {}
        try { n.disconnect(); } catch {}
      });
      this.activeNodes = [];
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    async startPlayback(scenes, startOffsetSec, muteSpeakers) {
      this.stop();
      const ctx = this.ensureContext();
      if (!ctx) return;

      // Always await resume() so Safari/Chrome never drop the opening voice lines!
      if (ctx.state === 'suspended') {
        try { await ctx.resume(); } catch {}
      }

      try {
        this.masterGain.disconnect();
        if (!muteSpeakers) this.masterGain.connect(ctx.destination);
        if (this.mediaDest) this.masterGain.connect(this.mediaDest);
      } catch {}

      const now = ctx.currentTime + 0.05;
      let acc = 0;

      scenes.forEach((scene) => {
        const dur = scene.actualDuration || scene.duration || 4;
        const start = acc;
        acc += dur;
        if (!scene.audioBuffer) return;

        const vStart = start + 0.14;
        if (vStart + scene.audioBuffer.duration <= startOffsetSec) return;

        const src = ctx.createBufferSource();
        src.buffer = scene.audioBuffer;
        src.connect(this.masterGain);
        src.onended = () => {
          this.activeNodes = this.activeNodes.filter((n) => n !== src);
        };

        if (vStart >= startOffsetSec) {
          src.start(now + (vStart - startOffsetSec), 0);
        } else {
          const skip = startOffsetSec - vStart;
          if (skip < scene.audioBuffer.duration - 0.05) src.start(now, skip);
        }
        this.activeNodes.push(src);
      });

      // Soft warm commercial music bed ducked gently under dialogue
      const chords = [
        [261.63, 329.63, 392.0],
        [196.0, 246.94, 293.66],
        [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63]
      ];
      let step = 0;
      const playBar = () => {
        if (!this.ctx) return;
        const t = this.ctx.currentTime + 0.03;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1150;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.045, t + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.95);

        filter.connect(gain);
        gain.connect(this.masterGain);

        chords[step % chords.length].forEach((f) => {
          const osc = this.ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, t);
          osc.connect(filter);
          osc.onended = () => {
            this.activeNodes = this.activeNodes.filter((n) => n !== osc);
          };
          osc.start(t);
          osc.stop(t + 2.0);
          this.activeNodes.push(osc);
        });
        step++;
      };
      playBar();
      this.musicTimer = setInterval(playBar, 2000);
    }
  }

  function pickBestVideoMime() {
    if (typeof MediaRecorder === 'undefined') return null;
    const list = [
      { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4', label: 'MP4' },
      { mime: 'video/mp4', ext: 'mp4', label: 'MP4' },
      { mime: 'video/webm;codecs=vp9,opus', ext: 'webm', label: 'WebM' },
      { mime: 'video/webm;codecs=vp8,opus', ext: 'webm', label: 'WebM' },
      { mime: 'video/webm', ext: 'webm', label: 'WebM' }
    ];
    for (const c of list) {
      if (MediaRecorder.isTypeSupported(c.mime)) return c;
    }
    return { mime: '', ext: 'webm', label: 'Video' };
  }

  QuickCreate.RATIO_CONFIG = RATIO_CONFIG;
  QuickCreate.AudioMixer = new CommercialAudioMixer();
  QuickCreate.CharacterEngine = {
    buildLipSyncEnvelope,
    renderFrame,
    pickBestVideoMime
  };
})(window);
