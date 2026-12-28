(function (global) {
  'use strict';

  const QuickCreate = (global.QuickCreate = global.QuickCreate || {});

  const RATIO_CONFIG = {
    '9:16': { previewW: 540, previewH: 960, exportW: 1080, exportH: 1920, cssClass: 'ratio-9-16' },
    '4:5':  { previewW: 540, previewH: 675, exportW: 1080, exportH: 1350, cssClass: 'ratio-4-5' },
    '1:1':  { previewW: 640, previewH: 640, exportW: 1080, exportH: 1080, cssClass: 'ratio-1-1' },
    '16:9': { previewW: 960, previewH: 540, exportW: 1280, exportH: 720,  cssClass: 'ratio-16-9' }
  };

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function easeOutCubic(t) { const x = clamp01(t); return 1 - Math.pow(1 - x, 3); }
  function easeInOutCubic(t) { const x = clamp01(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function easeOutBack(t) { const x = clamp01(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }

  function hexToRgb(hex) {
    const clean = (hex || '#6366f1').replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
    const n = parseInt(full, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgba(hex, a) { const { r, g, b } = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }

  function shadeHex(hex, amount) {
    const { r, g, b } = hexToRgb(hex);
    const adj = (v) => Math.max(0, Math.min(255, Math.round(v + amount)));
    return `rgb(${adj(r)},${adj(g)},${adj(b)})`;
  }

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

  // Smooth 30fps temporal low-pass lip-sync envelope (eliminates jittery flickering!)
  function buildLipSyncEnvelope(audioBuffer) {
    if (!audioBuffer) return null;
    const fps = 30;
    const data = audioBuffer.getChannelData(0);
    const sr = audioBuffer.sampleRate;
    const samplesPerFrame = Math.max(1, Math.floor(sr / fps));
    const frameCount = Math.ceil(data.length / samplesPerFrame);
    const raw = new Float32Array(frameCount);

    for (let f = 0; f < frameCount; f++) {
      let sum = 0;
      const start = f * samplesPerFrame;
      const end = Math.min(data.length, start + samplesPerFrame);
      for (let i = start; i < end; i++) sum += Math.abs(data[i]);
      const avg = sum / Math.max(1, end - start);
      raw[f] = Math.min(1, Math.pow(avg * 7.2, 0.85));
    }

    // 5-frame Gaussian-weighted smoothing + gentle attack/release envelope
    const smooth = new Float32Array(frameCount);
    let prev = 0;
    for (let f = 0; f < frameCount; f++) {
      const a = raw[Math.max(0, f - 2)] * 0.1 +
        raw[Math.max(0, f - 1)] * 0.22 +
        raw[f] * 0.36 +
        raw[Math.min(frameCount - 1, f + 1)] * 0.22 +
        raw[Math.min(frameCount - 1, f + 2)] * 0.1;
      // Smooth attack (0.55) and softer release (0.35) like a real human jaw
      const val = a > prev ? prev + (a - prev) * 0.55 : prev + (a - prev) * 0.35;
      smooth[f] = val < 0.04 ? 0 : val;
      prev = smooth[f];
    }
    return smooth;
  }

  const VOICE_LEAD_IN = 0.02; // Instant 20ms pickup for seamless conversational flow
  const VOICE_PITCH_RATE = 1.0; // Pure 1.0x native playback — zero resampling blur or robotic artifacts!
  const FEMALE_VOICES = new Set(['ava', 'emma', 'jenny', 'aria', 'michelle']);

  function sampleVoiceEnergy(scene, localTime) {
    const voiceLocal = localTime - VOICE_LEAD_IN;
    if (voiceLocal < 0 || !scene.lipEnvelope || !scene.lipEnvelope.length) return 0;
    const exactFrame = voiceLocal * VOICE_PITCH_RATE * 30;
    const idx = Math.floor(exactFrame);
    const frac = exactFrame - idx;
    if (idx < 0 || idx >= scene.lipEnvelope.length) return 0;
    const v0 = scene.lipEnvelope[idx];
    const v1 = scene.lipEnvelope[Math.min(scene.lipEnvelope.length - 1, idx + 1)];
    return v0 + (v1 - v0) * frac;
  }

  // ---- 8 Richly Detailed, Lived-In Illustrated Environments ----
  function drawPottedPlant(ctx, x, y, s, potColor) {
    ctx.save();
    ctx.translate(x, y);
    // Leaves
    ctx.fillStyle = '#15803d';
    [[-14, -22, -0.55], [0, -28, 0], [14, -22, 0.55], [-8, -14, -0.9], [9, -14, 0.9]].forEach(([lx, ly, rot]) => {
      ctx.save();
      ctx.translate(lx * s, ly * s);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5 * s, 14 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.fillStyle = '#22c55e';
    [[-6, -20, -0.3], [7, -19, 0.3]].forEach(([lx, ly, rot]) => {
      ctx.save();
      ctx.translate(lx * s, ly * s);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 4 * s, 10 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    // Ceramic pot
    ctx.fillStyle = potColor || '#d6d3d1';
    ctx.beginPath();
    ctx.moveTo(-12 * s, -4 * s);
    ctx.lineTo(12 * s, -4 * s);
    ctx.lineTo(9 * s, 14 * s);
    ctx.lineTo(-9 * s, 14 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shadeHex(potColor || '#d6d3d1', -20);
    roundRect(ctx, -13.5 * s, -7 * s, 27 * s, 5 * s, 2 * s);
    ctx.fill();
    ctx.restore();
  }

  // Map any custom background phrase (e.g. "ski gondola", "in a car", "airplane", "space station")
  // into our cohesive 2D illustrated vector scene engine (never clashes with a pasted stock photo!)
  function resolveIllustratedSetting(setting, customBg) {
    if (setting && setting !== 'custom') return setting;
    const q = String(customBg || '').toLowerCase();
    if (/\b(ski|gondola|chairlift|ski\s*lift|snowboard|alps|snow|mountain|lodge)\b/.test(q)) return 'gondola';
    if (/\b(park\s*bench|on\s+(?:a|the)\s+bench|bench)\b/.test(q)) return 'park-bench';
    if (/\b(car|driving|road\s*trip|suv|truck|vehicle|sedan|tesla|uber|commute|dashboard|minivan|jeep)\b/.test(q)) return 'car';
    if (/\b(beach|ocean|sea|surf|island|tropical|yacht|boat|sunset|coast|pool|boardwalk)\b/.test(q)) return 'beach';
    if (/\b(plane|airplane|flight|jet|airport|train|subway|bus|cabin)\b/.test(q)) return 'airplane';
    if (/\b(restaurant|diner|bar|pub|sushi|pizza|taco|bistro|rooftop|lounge|steakhouse|cafe\s*patio)\b/.test(q)) return 'restaurant';
    if (/\b(barber|barbershop|salon|haircut|boutique|store|shop|mall|clinic|dentist|spa|retail)\b/.test(q)) return 'salon';
    if (/\b(garage|mechanic|workshop|repair|tools|warehouse|woodshop)\b/.test(q)) return 'garage';
    if (/\b(space|spaceship|rocket|astronaut|mars|moon|galaxy|planet|sci-?fi|futuristic)\b/.test(q)) return 'space';
    if (/\b(library|book|bookstore|classroom|school|university|college|study|dorm)\b/.test(q)) return 'library';
    if (/\b(coffee|cafe|latte|espresso|matcha)\b/.test(q)) return 'cafe';
    if (/\b(gym|workout|fitness|weights)\b/.test(q)) return 'gym';
    if (/\b(bakery|croissant|pastry|kitchen)\b/.test(q)) return 'bakery';
    if (/\b(office|desk|cowork|meeting|boardroom)\b/.test(q)) return 'office';
    if (/\b(living\s*room|couch|sofa|home|apartment)\b/.test(q)) return 'home';
    if (/\b(driveway|yard|lawn|porch|neighborhood|street)\b/.test(q)) return 'street';
    if (/\b(park|forest|woods|trail|hike|nature|outside|outdoor)\b/.test(q)) return 'outdoor';
    return 'custom';
  }

  function getSeatedBenchType(resolved, plan) {
    if (resolved === 'gondola') return 'gondola';
    if (resolved === 'home') return 'home';
    if (resolved === 'park-bench') return 'park-bench';
    if (resolved === 'outdoor') {
      const p = String((plan && plan.prompt) || '') + ' ' + String((plan && plan.customBackground) || '');
      if (/\b(bench|sit|sitting|seated)\b/i.test(p)) return 'park-bench';
    }
    return '';
  }

  function isOpenFloorSetting(resolved) {
    return resolved === 'outdoor' || resolved === 'street' || resolved === 'beach' || resolved === 'park-bench';
  }

  function drawEnvironment(ctx, w, h, setting, accent, elapsed, scale, plan) {
    ctx.save();
    const resolved = resolveIllustratedSetting(setting, plan && plan.customBackground);

    if (resolved === 'gondola') {
      // ---- 2D ILLUSTRATED SKI GONDOLA INTERIOR (riding up snowy alpine peaks!) ----
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
      sky.addColorStop(0, '#0369a1');
      sky.addColorStop(0.52, '#38bdf8');
      sky.addColorStop(0.9, '#bae6fd');
      sky.addColorStop(1, '#f0f9ff');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Gentle drifting alpine clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      [0.2, 0.72].forEach((cx, i) => {
        const px = ((w * cx + elapsed * (4 + i * 2)) % (w + 140 * scale)) - 70 * scale;
        const py = h * (0.19 + i * 0.06);
        ctx.beginPath();
        ctx.arc(px, py, 16 * scale, 0, Math.PI * 2);
        ctx.arc(px + 18 * scale, py - 6 * scale, 21 * scale, 0, Math.PI * 2);
        ctx.arc(px + 38 * scale, py, 15 * scale, 0, Math.PI * 2);
        ctx.fill();
      });

      // Distant jagged snow-capped alpine peaks (with subtle parallax drift as gondola rises!)
      const drift = Math.sin(elapsed * 0.25) * 8 * scale;
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(-20, h * 0.66);
      ctx.lineTo(w * 0.14 + drift, h * 0.31);
      ctx.lineTo(w * 0.34 + drift, h * 0.5);
      ctx.lineTo(w * 0.56 + drift, h * 0.24);
      ctx.lineTo(w * 0.78 + drift, h * 0.46);
      ctx.lineTo(w * 0.94 + drift, h * 0.3);
      ctx.lineTo(w + 20, h * 0.58);
      ctx.lineTo(w + 20, h); ctx.lineTo(-20, h); ctx.closePath();
      ctx.fill();

      // Sunlit bright white snow caps & shadow ridges
      ctx.fillStyle = '#f8fafc';
      [[0.14, 0.31, 0.09], [0.56, 0.24, 0.12], [0.94, 0.3, 0.08]].forEach(([px, py, sp]) => {
        const mx = w * px + drift;
        ctx.beginPath();
        ctx.moveTo(mx, h * py);
        ctx.lineTo(mx - w * sp, h * (py + 0.14));
        ctx.lineTo(mx - w * sp * 0.35, h * (py + 0.11));
        ctx.lineTo(mx + w * sp * 0.1, h * (py + 0.15));
        ctx.lineTo(mx + w * sp, h * (py + 0.12));
        ctx.closePath();
        ctx.fill();
      });

      // Distant overhead gondola steel cable & passing red gondola cabin!
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.27);
      ctx.lineTo(w, h * 0.17);
      ctx.stroke();

      const otherX = ((w * 0.85 - elapsed * 14 * scale) % (w + 90 * scale) + (w + 90 * scale)) % (w + 90 * scale) - 45 * scale;
      const otherY = h * 0.27 - (otherX / w) * (h * 0.1);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2 * scale;
      ctx.beginPath(); ctx.moveTo(otherX, otherY); ctx.lineTo(otherX, otherY + 18 * scale); ctx.stroke();
      ctx.fillStyle = '#dc2626';
      roundRect(ctx, otherX - 15 * scale, otherY + 16 * scale, 30 * scale, 24 * scale, 6 * scale);
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      roundRect(ctx, otherX - 11 * scale, otherY + 20 * scale, 22 * scale, 10 * scale, 2 * scale);
      ctx.fill();

      // Snowy lower ski slope & evergreen pine trees below
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.56);
      ctx.quadraticCurveTo(w * 0.5, h * 0.51, w, h * 0.58);
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
      ctx.fill();

      [0.12, 0.24, 0.42, 0.74, 0.88].forEach((tx, idx) => {
        const ty = h * (0.57 + (idx % 2) * 0.03);
        const ts = (0.75 + (idx % 3) * 0.18) * scale;
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.moveTo(w * tx, ty - 38 * ts);
        ctx.lineTo(w * tx - 16 * ts, ty + 10 * ts);
        ctx.lineTo(w * tx + 16 * ts, ty + 10 * ts);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(w * tx, ty - 38 * ts);
        ctx.lineTo(w * tx - 7 * ts, ty - 18 * ts);
        ctx.lineTo(w * tx + 7 * ts, ty - 18 * ts);
        ctx.closePath();
        ctx.fill();
      });

      // Gondola panoramic glass glare stripes
      ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
      [0.18, 0.62].forEach((gx) => {
        ctx.beginPath();
        ctx.moveTo(w * gx, 0); ctx.lineTo(w * (gx + 0.08), 0);
        ctx.lineTo(w * (gx - 0.1), h * 0.72); ctx.lineTo(w * (gx - 0.18), h * 0.72);
        ctx.closePath(); ctx.fill();
      });

      // Gondola cabin interior roof, rounded corner pillars & dark window rubber gaskets!
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, w, h * 0.11);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, h * 0.095, w, h * 0.02);
      // Overhead cabin dome light
      ctx.fillStyle = '#fef3c7';
      roundRect(ctx, w * 0.42, h * 0.085, w * 0.16, 8 * scale, 4 * scale);
      ctx.fill();
      // Left & right structural gondola corner pillars
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, w * 0.065, h);
      ctx.fillRect(w * 0.935, 0, w * 0.065, h);
      // Center rear window mullion + lower gondola interior back wall (actual bench is drawn right under seated characters!)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fillRect(w * 0.495, h * 0.11, w * 0.012, h * 0.55);
      ctx.fillStyle = '#273449';
      ctx.fillRect(0, h * 0.62, w, h * 0.38);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, h * 0.62, w, 6 * scale);
    } else if (resolved === 'car') {
      // ---- 2D ILLUSTRATED INSIDE A MOVING CAR (passing scenery, headrests, dashboard & steering wheel!) ----
      // Bright daytime sky seen through car windows
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.56);
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(0.6, '#38bdf8');
      sky.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Gently scrolling roadside hills & trees outside the moving car windows!
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(0, h * 0.44, w, h * 0.25);
      const scroll = (elapsed * 42 * scale) % (w + 180 * scale);
      for (let i = 0; i < 6; i++) {
        const tx = ((i * 155 * scale - scroll) % (w + 180 * scale) + (w + 180 * scale)) % (w + 180 * scale) - 90 * scale;
        const ty = h * 0.44;
        ctx.fillStyle = '#713f12';
        ctx.fillRect(tx - 5 * scale, ty - 10 * scale, 10 * scale, 34 * scale);
        ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#166534';
        ctx.beginPath();
        ctx.arc(tx, ty - 22 * scale, 26 * scale, 0, Math.PI * 2);
        ctx.arc(tx - 16 * scale, ty - 10 * scale, 19 * scale, 0, Math.PI * 2);
        ctx.arc(tx + 16 * scale, ty - 10 * scale, 19 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      // Passing telephone pole / street lamp silhouette for lively road-trip feel
      const poleX = ((w * 0.7 - elapsed * 75 * scale) % (w + 220 * scale) + (w + 220 * scale)) % (w + 220 * scale) - 110 * scale;
      ctx.fillStyle = 'rgba(30, 41, 59, 0.45)';
      ctx.fillRect(poleX, h * 0.14, 5 * scale, h * 0.42);

      // Subtle glass tint & diagonal reflection across rear/side windows
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.fillRect(0, 0, w, h * 0.65);

      // Car interior headliner roof, visors, rearview mirror & A/B pillars
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, w, h * 0.12);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.12);
      ctx.quadraticCurveTo(w * 0.5, h * 0.16, w, h * 0.12);
      ctx.lineTo(w, 0); ctx.lineTo(0, 0); ctx.closePath();
      ctx.fill();
      // Left & right sloped car pillars
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(w * 0.1, 0); ctx.lineTo(w * 0.055, h * 0.65); ctx.lineTo(0, h * 0.65); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w, 0); ctx.lineTo(w * 0.9, 0); ctx.lineTo(w * 0.945, h * 0.65); ctx.lineTo(w, h * 0.65); ctx.closePath(); ctx.fill();
      // Rearview mirror hanging from top center
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(w * 0.494, h * 0.1, w * 0.012, h * 0.045);
      roundRect(ctx, w * 0.41, h * 0.138, w * 0.18, 22 * scale, 6 * scale);
      ctx.fill();
      ctx.fillStyle = '#334155';
      roundRect(ctx, w * 0.422, h * 0.143, w * 0.156, 14 * scale, 4 * scale);
      ctx.fill();

      // Car interior cabin lower door panels + cushioned leather seats & headrests behind the characters!
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, h * 0.54, w, h * 0.46);
      const seatXs = (plan && plan.isDialogue) ? [w * 0.28, w * 0.72] : [w * 0.5];
      seatXs.forEach((sx) => {
        // Headrest
        ctx.fillStyle = '#1f2937';
        roundRect(ctx, sx - 36 * scale, h * 0.43, 72 * scale, 52 * scale, 16 * scale);
        ctx.fill();
        ctx.strokeStyle = '#374151';
        ctx.lineWidth = 2 * scale;
        ctx.stroke();
        // Seat posts
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(sx - 16 * scale, h * 0.43 + 50 * scale, 4 * scale, 16 * scale);
        ctx.fillRect(sx + 12 * scale, h * 0.43 + 50 * scale, 4 * scale, 16 * scale);
        // Leather seat backrest with bolster stitching
        ctx.fillStyle = '#1f2937';
        roundRect(ctx, sx - 64 * scale, h * 0.52, 128 * scale, h * 0.26, 22 * scale);
        ctx.fill();
        ctx.strokeStyle = '#374151';
        ctx.stroke();
      });
    } else if (resolved === 'beach') {
      // ---- 2D ILLUSTRATED TROPICAL SUNSET BEACH ----
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.58);
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(0.5, '#fb923c');
      sky.addColorStop(0.88, '#fde047');
      sky.addColorStop(1, '#fef9c3');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Glowing setting sun over the ocean
      const sunX = w * 0.5, sunY = h * 0.46;
      const sg = ctx.createRadialGradient(sunX, sunY, 10 * scale, sunX, sunY, 120 * scale);
      sg.addColorStop(0, 'rgba(254, 249, 195, 0.98)');
      sg.addColorStop(0.4, 'rgba(251, 146, 60, 0.45)');
      sg.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(sunX - 130 * scale, sunY - 130 * scale, 260 * scale, 260 * scale);
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath(); ctx.arc(sunX, sunY, 34 * scale, 0, Math.PI * 2); ctx.fill();

      // Shimmering turquoise ocean with gentle animated wave sparkles
      const sea = ctx.createLinearGradient(0, h * 0.49, 0, h * 0.72);
      sea.addColorStop(0, '#0284c7');
      sea.addColorStop(1, '#14b8a6');
      ctx.fillStyle = sea;
      ctx.fillRect(0, h * 0.49, w, h * 0.25);

      ctx.strokeStyle = 'rgba(254, 249, 195, 0.55)';
      ctx.lineWidth = 2.5 * scale;
      for (let i = 0; i < 5; i++) {
        const wy = h * (0.52 + i * 0.036);
        const ww = (80 - i * 10) * scale;
        const shift = Math.sin(elapsed * 2 + i) * 8 * scale;
        ctx.beginPath(); ctx.moveTo(w * 0.5 - ww + shift, wy); ctx.lineTo(w * 0.5 + ww + shift, wy); ctx.stroke();
      }

      // Warm golden beach sand + gentle foam shoreline
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.67);
      ctx.quadraticCurveTo(w * 0.5, h * 0.63 + Math.sin(elapsed * 1.4) * 4 * scale, w, h * 0.68);
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e7c288';
      ctx.fillRect(0, h * 0.7, w, h * 0.3);

      // Framing swaying palm trees on left & right
      [[w * 0.04, 1], [w * 0.96, -1]].forEach(([px, dir], idx) => {
        const sway = Math.sin(elapsed * 1.1 + idx) * 4 * scale;
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 14 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, h * 0.78);
        ctx.quadraticCurveTo(px + dir * 26 * scale, h * 0.48, px + dir * 48 * scale + sway, h * 0.24);
        ctx.stroke();
        const topX = px + dir * 48 * scale + sway, topY = h * 0.24;
        ctx.fillStyle = '#15803d';
        [-1.1, -0.5, 0.1, 0.7, 1.3].forEach((ang) => {
          ctx.save();
          ctx.translate(topX, topY);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.ellipse(26 * scale * dir, 0, 32 * scale, 9 * scale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      });
    } else if (resolved === 'airplane') {
      // ---- 2D ILLUSTRATED AIRPLANE CABIN ----
      const wall = ctx.createLinearGradient(0, 0, 0, h);
      wall.addColorStop(0, '#cbd5e1');
      wall.addColorStop(0.55, '#e2e8f0');
      wall.addColorStop(1, '#94a3b8');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);

      // Overhead luggage bins + blue cabin mood strip
      ctx.fillStyle = '#f8fafc';
      roundRect(ctx, -10, 0, w + 20, h * 0.18, 22 * scale);
      ctx.fill();
      ctx.fillStyle = rgba(accent, 0.45);
      ctx.fillRect(0, h * 0.17, w, 4 * scale);

      // Oval airplane windows with bright sky & drifting clouds outside
      [0.2, 0.5, 0.8].forEach((rx, i) => {
        const wx = w * rx, wy = h * 0.34;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(wx, wy, 36 * scale, 52 * scale, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
        ctx.clip();
        ctx.fillStyle = '#f8fafc';
        const cx = wx - 25 * scale + ((elapsed * 12 + i * 30) % (80 * scale));
        ctx.beginPath();
        ctx.arc(cx, wy + 18 * scale, 18 * scale, 0, Math.PI * 2);
        ctx.arc(cx + 18 * scale, wy + 14 * scale, 22 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 6 * scale;
        ctx.beginPath();
        ctx.ellipse(wx, wy, 36 * scale, 52 * scale, 0, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Plush navy airline seats behind characters
      ctx.fillStyle = '#1e3a8a';
      roundRect(ctx, w * 0.08, h * 0.48, w * 0.38, h * 0.32, 18 * scale); ctx.fill();
      roundRect(ctx, w * 0.54, h * 0.48, w * 0.38, h * 0.32, 18 * scale); ctx.fill();
      ctx.fillStyle = '#f8fafc';
      roundRect(ctx, w * 0.14, h * 0.5, w * 0.26, 22 * scale, 6 * scale); ctx.fill();
      roundRect(ctx, w * 0.6, h * 0.5, w * 0.26, 22 * scale, 6 * scale); ctx.fill();
    } else if (resolved === 'restaurant') {
      // ---- 2D ILLUSTRATED COZY RESTAURANT / BISTRO / ROOFTOP BAR ----
      const wall = ctx.createLinearGradient(0, 0, 0, h);
      wall.addColorStop(0, '#1c1210');
      wall.addColorStop(0.6, '#2d1c17');
      wall.addColorStop(1, '#120b09');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);

      // Warm festoon string lights draped across top
      ctx.strokeStyle = '#0f0a08';
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.13);
      ctx.quadraticCurveTo(w * 0.5, h * 0.22, w, h * 0.13);
      ctx.stroke();
      for (let i = 1; i <= 7; i++) {
        const t = i / 8;
        const lx = w * t;
        const ly = h * (0.13 + 0.09 * (1 - Math.pow(2 * t - 1, 2)));
        const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 34 * scale);
        g.addColorStop(0, 'rgba(253, 224, 71, 0.7)');
        g.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(lx - 36 * scale, ly - 36 * scale, 72 * scale, 72 * scale);
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath(); ctx.arc(lx, ly, 4.5 * scale, 0, Math.PI * 2); ctx.fill();
      }

      // Backlit bistro shelves with warm bottles & glassware
      [0.32, 0.45].forEach((ry) => {
        ctx.fillStyle = '#4a2c1d';
        ctx.fillRect(w * 0.12, h * ry, w * 0.76, 6 * scale);
        for (let b = 0; b < 9; b++) {
          const bx = w * (0.16 + b * 0.082);
          ctx.fillStyle = b % 3 === 0 ? '#15803d' : b % 3 === 1 ? '#b45309' : '#9f1239';
          roundRect(ctx, bx, h * ry - 26 * scale, 10 * scale, 26 * scale, 3 * scale);
          ctx.fill();
        }
      });

      // Leather restaurant booth backrest behind characters
      ctx.fillStyle = '#7f1d1d';
      roundRect(ctx, w * 0.05, h * 0.56, w * 0.9, h * 0.24, 16 * scale);
      ctx.fill();
    } else if (resolved === 'salon') {
      // ---- 2D ILLUSTRATED BARBERSHOP / SALON / BOUTIQUE SHOP ----
      const wall = ctx.createLinearGradient(0, 0, 0, h);
      wall.addColorStop(0, '#1e293b');
      wall.addColorStop(0.6, '#334155');
      wall.addColorStop(1, '#0f172a');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);

      // Arched illuminated salon / barbershop mirrors
      [0.24, 0.76].forEach((rx) => {
        const mx = w * rx, my = h * 0.36;
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(mx, my - 46 * scale, 48 * scale, Math.PI, 0);
        ctx.lineTo(mx + 48 * scale, my + 56 * scale);
        ctx.lineTo(mx - 48 * scale, my + 56 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 4 * scale;
        ctx.stroke();
      });

      // Center display shelf with tidy products & potted plant
      ctx.fillStyle = '#78350f';
      roundRect(ctx, w * 0.4, h * 0.35, w * 0.2, 6 * scale, 2 * scale); ctx.fill();
      roundRect(ctx, w * 0.4, h * 0.48, w * 0.2, 6 * scale, 2 * scale); ctx.fill();
      drawPottedPlant(ctx, w * 0.5, h * 0.32, scale * 0.72, '#f8fafc');
    } else if (resolved === 'garage') {
      // ---- 2D ILLUSTRATED AUTO GARAGE / WORKSHOP ----
      const wall = ctx.createLinearGradient(0, 0, 0, h);
      wall.addColorStop(0, '#1e293b');
      wall.addColorStop(1, '#0f172a');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);

      // Open sunlit roll-up garage bay door (left)
      const bx = w * 0.08, by = h * 0.14, bw = w * 0.42, bh = h * 0.48;
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(bx, by, bw, bh * 0.24);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4 * scale;
      ctx.strokeRect(bx, by, bw, bh);

      // Pegboard tool wall (right)
      const px = w * 0.56, py = h * 0.18, pw = w * 0.36, ph = h * 0.38;
      ctx.fillStyle = '#78350f';
      roundRect(ctx, px, py, pw, ph, 6 * scale);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3 * scale;
      for (let t = 0; t < 5; t++) {
        const tx = px + pw * (0.14 + t * 0.18);
        ctx.beginPath(); ctx.moveTo(tx, py + 24 * scale); ctx.lineTo(tx, py + (68 + (t % 2) * 20) * scale); ctx.stroke();
      }
    } else if (resolved === 'space') {
      // ---- 2D ILLUSTRATED SPACE STATION VIEWPORT ----
      ctx.fillStyle = '#040711';
      ctx.fillRect(0, 0, w, h);
      // Twinkling stars
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 97) % 100) / 100 * w;
        const sy = ((i * 53) % 66) / 100 * h;
        const tw = 0.4 + 0.6 * Math.sin(elapsed * 2.5 + i);
        ctx.fillStyle = `rgba(255, 255, 255, ${tw})`;
        ctx.beginPath(); ctx.arc(sx, sy, (1.2 + (i % 3) * 0.6) * scale, 0, Math.PI * 2); ctx.fill();
      }
      // Glowing ringed planet outside viewport
      const px = w * 0.68, py = h * 0.3;
      const pg = ctx.createRadialGradient(px - 10 * scale, py - 10 * scale, 6, px, py, 52 * scale);
      pg.addColorStop(0, '#60a5fa');
      pg.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(px, py, 44 * scale, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(191, 219, 254, 0.65)';
      ctx.lineWidth = 5 * scale;
      ctx.beginPath(); ctx.ellipse(px, py, 74 * scale, 16 * scale, -0.25, 0, Math.PI * 2); ctx.stroke();
      // Metallic spaceship hull frame
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 14 * scale;
      ctx.strokeRect(4 * scale, 4 * scale, w - 8 * scale, h * 0.72);
    } else if (resolved === 'library') {
      // ---- 2D ILLUSTRATED COZY LIBRARY / STUDY ----
      ctx.fillStyle = '#2b1b12';
      ctx.fillRect(0, 0, w, h);
      // Floor-to-ceiling wooden bookshelves packed with colorful books
      const bookCols = ['#dc2626', '#2563eb', '#15803d', '#d97706', '#7c3aed', '#0f766e', '#e2e8f0'];
      for (let row = 0; row < 4; row++) {
        const sy = h * (0.14 + row * 0.13);
        ctx.fillStyle = '#5c3822';
        ctx.fillRect(w * 0.06, sy + 36 * scale, w * 0.88, 7 * scale);
        for (let b = 0; b < 18; b++) {
          const bx = w * 0.08 + b * ((w * 0.84) / 18);
          const bh = (24 + ((row * 7 + b * 11) % 13)) * scale;
          ctx.fillStyle = bookCols[(row * 5 + b) % bookCols.length];
          ctx.fillRect(bx, sy + 36 * scale - bh, ((w * 0.84) / 18) - 2 * scale, bh);
        }
      }
      const warm = ctx.createRadialGradient(w * 0.5, h * 0.35, 10, w * 0.5, h * 0.35, w * 0.65);
      warm.addColorStop(0, 'rgba(254, 240, 138, 0.18)');
      warm.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = warm;
      ctx.fillRect(0, 0, w, h);
    } else if (resolved === 'custom') {
      // ---- 2D ILLUSTRATED ADAPTIVE CUSTOM VENUE (same art style as all built-ins!) ----
      const q = String((plan && plan.customBackground) || '').trim();
      const wall = ctx.createLinearGradient(0, 0, 0, h);
      wall.addColorStop(0, '#161f33');
      wall.addColorStop(0.6, '#24314a');
      wall.addColorStop(1, '#0e1422');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);

      // Architectural panoramic window with sunlit horizon + warm interior lighting + shelves
      const wx = w * 0.1, wy = h * 0.12, ww = w * 0.8, wh = h * 0.42;
      const sky = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(0.65, '#fde68a');
      sky.addColorStop(1, '#fb923c');
      roundRect(ctx, wx, wy, ww, wh, 10 * scale);
      ctx.fillStyle = sky;
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5 * scale;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.stroke();
      drawPottedPlant(ctx, w * 0.14, h * 0.54, scale * 0.9, '#e2e8f0');
      drawPottedPlant(ctx, w * 0.86, h * 0.54, scale * 0.9, '#e2e8f0');
      if (q) {
        // Tasteful small illustrated venue wall plaque
        ctx.save();
        ctx.font = `700 ${Math.round(11 * scale)}px "Space Grotesk", sans-serif`;
        const tag = q.toUpperCase().slice(0, 22);
        const tw = ctx.measureText(tag).width + 22 * scale;
        roundRect(ctx, w / 2 - tw / 2, h * 0.56, tw, 24 * scale, 6 * scale);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fill();
        ctx.strokeStyle = rgba(accent, 0.6);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, w / 2, h * 0.56 + 12 * scale);
        ctx.restore();
      }
    } else if (resolved === 'cafe') {
      // Warm artisanal coffee shop interior (brick wall + wainscoting + sunlit window + menu board + shelves)
      const wall = ctx.createLinearGradient(0, 0, 0, h);
      wall.addColorStop(0, '#3a2318');
      wall.addColorStop(0.55, '#4b2e20');
      wall.addColorStop(1, '#23150e');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);

      // Subtle exposed brick courses on upper wall
      const brickH = Math.max(12, Math.round(16 * scale));
      const brickW = Math.max(28, Math.round(38 * scale));
      ctx.fillStyle = 'rgba(255, 210, 175, 0.045)';
      ctx.strokeStyle = 'rgba(20, 10, 5, 0.28)';
      ctx.lineWidth = Math.max(1, 1.2 * scale);
      for (let row = 0; row * brickH < h * 0.62; row++) {
        const y0 = row * brickH;
        const off = (row % 2) * (brickW * 0.5);
        for (let x0 = -off; x0 < w; x0 += brickW) {
          if ((row * 7 + Math.floor(x0 / brickW) * 13) % 5 === 0) {
            ctx.fillRect(x0 + 1, y0 + 1, brickW - 2, brickH - 2);
          }
          ctx.strokeRect(x0, y0, brickW, brickH);
        }
      }

      // Lower wood wainscoting paneling + chair rail
      const railY = h * 0.56;
      ctx.fillStyle = '#2d1a11';
      ctx.fillRect(0, railY, w, h - railY);
      ctx.fillStyle = '#5c3824';
      ctx.fillRect(0, railY - 4 * scale, w, 8 * scale);
      ctx.strokeStyle = 'rgba(255, 220, 185, 0.07)';
      ctx.lineWidth = 1.5 * scale;
      const panelW = 54 * scale;
      for (let px = 12 * scale; px < w; px += panelW) {
        roundRect(ctx, px, railY + 12 * scale, panelW - 14 * scale, h * 0.16, 4 * scale);
        ctx.stroke();
      }

      // Sunlit storefront window (left/center) with street trees & golden sunbeams
      const wx = w * 0.07, wy = h * 0.09, winW = w * 0.48, winH = h * 0.42;
      const sky = ctx.createLinearGradient(wx, wy, wx, wy + winH);
      sky.addColorStop(0, '#fef3c7');
      sky.addColorStop(0.55, '#fdba74');
      sky.addColorStop(1, '#fb923c');
      ctx.save();
      roundRect(ctx, wx, wy, winW, winH, 10 * scale);
      ctx.fillStyle = sky;
      ctx.fill();
      ctx.clip();
      // Distant sunlit buildings & leafy street tree outside window
      ctx.fillStyle = 'rgba(124, 45, 18, 0.25)';
      ctx.fillRect(wx + winW * 0.04, wy + winH * 0.48, winW * 0.24, winH * 0.55);
      ctx.fillRect(wx + winW * 0.32, wy + winH * 0.36, winW * 0.26, winH * 0.66);
      ctx.fillRect(wx + winW * 0.64, wy + winH * 0.52, winW * 0.32, winH * 0.5);
      ctx.fillStyle = 'rgba(22, 101, 52, 0.45)';
      ctx.beginPath();
      ctx.arc(wx + winW * 0.82, wy + winH * 0.72, 34 * scale, 0, Math.PI * 2);
      ctx.arc(wx + winW * 0.68, wy + winH * 0.8, 26 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Window mullions & sill
      ctx.strokeStyle = '#29170f';
      ctx.lineWidth = 6 * scale;
      roundRect(ctx, wx, wy, winW, winH, 10 * scale);
      ctx.stroke();
      ctx.lineWidth = 3.5 * scale;
      ctx.beginPath();
      ctx.moveTo(wx + winW * 0.5, wy); ctx.lineTo(wx + winW * 0.5, wy + winH);
      ctx.moveTo(wx, wy + winH * 0.52); ctx.lineTo(wx + winW, wy + winH * 0.52);
      ctx.stroke();
      ctx.fillStyle = '#5c3824';
      roundRect(ctx, wx - 8 * scale, wy + winH - 2 * scale, winW + 16 * scale, 10 * scale, 4 * scale);
      ctx.fill();

      // Warm sunlit diagonal sunbeam streaming across cafe
      ctx.save();
      const beam = ctx.createLinearGradient(wx, wy, wx + winW * 1.15, wy + winH * 1.4);
      beam.addColorStop(0, 'rgba(254, 243, 199, 0.14)');
      beam.addColorStop(1, 'rgba(254, 243, 199, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(wx + winW * 0.1, wy + winH * 0.1);
      ctx.lineTo(wx + winW, wy + winH * 0.1);
      ctx.lineTo(w * 0.85, h * 0.78);
      ctx.lineTo(wx + winW * 0.25, h * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Right-side Cafe Menu Chalkboard + Floating Shelves
      const bx = w * 0.61, by = h * 0.11, bw = w * 0.32, bh = h * 0.24;
      roundRect(ctx, bx, by, bw, bh, 6 * scale);
      ctx.fillStyle = '#18181b';
      ctx.fill();
      ctx.strokeStyle = '#784421';
      ctx.lineWidth = 4 * scale;
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.font = `700 ${Math.round(10 * scale)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('COFFEE BAR', bx + bw / 2, by + 18 * scale);
      ctx.fillStyle = 'rgba(254, 243, 199, 0.45)';
      [0.34, 0.5, 0.66, 0.82].forEach((ry, i) => {
        ctx.fillRect(bx + 12 * scale, by + bh * ry, bw * (0.45 + (i % 2) * 0.15), 2.5 * scale);
        ctx.fillRect(bx + bw - 26 * scale, by + bh * ry, 14 * scale, 2.5 * scale);
      });

      // Floating wood shelf with coffee jars & trailing plant
      const shY = h * 0.43;
      ctx.fillStyle = '#6c4228';
      roundRect(ctx, bx - 4 * scale, shY, bw + 8 * scale, 7 * scale, 3 * scale);
      ctx.fill();
      // Coffee canisters on shelf
      [0.14, 0.34, 0.54].forEach((rx, i) => {
        ctx.fillStyle = i === 1 ? '#d97706' : '#e7e5e4';
        roundRect(ctx, bx + bw * rx, shY - 22 * scale, 15 * scale, 22 * scale, 3 * scale);
        ctx.fill();
        ctx.fillStyle = '#451a03';
        ctx.fillRect(bx + bw * rx - 1 * scale, shY - 25 * scale, 17 * scale, 4 * scale);
      });
      drawPottedPlant(ctx, bx + bw * 0.84, shY - 11 * scale, scale * 0.72, '#b45309');

      // Warm hanging industrial pendant lamps with gentle sway & pools of light
      [0.24, 0.76].forEach((rx, idx) => {
        const lx = w * rx;
        const sway = Math.sin(elapsed * 0.55 + idx) * 1.4 * scale;
        ctx.strokeStyle = '#18100c';
        ctx.lineWidth = 2 * scale;
        ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx + sway, h * 0.11); ctx.stroke();
        const glow = ctx.createRadialGradient(lx + sway, h * 0.14, 4, lx + sway, h * 0.15, 105 * scale);
        glow.addColorStop(0, 'rgba(253, 224, 71, 0.38)');
        glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(lx - 110 * scale, 0, 220 * scale, h * 0.34);
        ctx.fillStyle = '#29170f';
        ctx.beginPath(); ctx.arc(lx + sway, h * 0.115, 18 * scale, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(lx + sway, h * 0.118, 5 * scale, 0, Math.PI); ctx.fill();
      });
    } else if (resolved === 'gym') {
      // Real modern fitness gym: industrial concrete wall, high clerestory windows, full mirror, dumbbell rack & power cage
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#111827');
      bg.addColorStop(0.6, '#1f2937');
      bg.addColorStop(1, '#090d16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Industrial ceiling beam + LED linear lights
      ctx.fillStyle = '#0b101b';
      ctx.fillRect(0, 0, w, h * 0.08);
      [0.22, 0.5, 0.78].forEach((rx) => {
        const lx = w * rx;
        ctx.fillStyle = '#e0f2fe';
        roundRect(ctx, lx - 36 * scale, h * 0.07, 72 * scale, 4 * scale, 2 * scale);
        ctx.fill();
        const lg = ctx.createRadialGradient(lx, h * 0.09, 5, lx, h * 0.14, 95 * scale);
        lg.addColorStop(0, 'rgba(186, 230, 253, 0.22)');
        lg.addColorStop(1, 'rgba(186, 230, 253, 0)');
        ctx.fillStyle = lg;
        ctx.fillRect(lx - 100 * scale, h * 0.07, 200 * scale, h * 0.24);
      });

      // High clerestory daylight windows across top wall
      const cwY = h * 0.11, cwH = h * 0.11;
      for (let i = 0; i < 3; i++) {
        const cwX = w * (0.06 + i * 0.31);
        const cwW = w * 0.26;
        const sky = ctx.createLinearGradient(cwX, cwY, cwX, cwY + cwH);
        sky.addColorStop(0, '#bae6fd');
        sky.addColorStop(1, '#e0f2fe');
        ctx.fillStyle = sky;
        roundRect(ctx, cwX, cwY, cwW, cwH, 4 * scale);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3 * scale;
        ctx.stroke();
      }

      // Full-width studio wall mirror with diagonal glass reflections
      const mx = w * 0.06, my = h * 0.26, mw = w * 0.88, mh = h * 0.38;
      ctx.save();
      roundRect(ctx, mx, my, mw, mh, 6 * scale);
      ctx.fillStyle = '#162032';
      ctx.fill();
      ctx.clip();
      // Mirror reflection glare bands
      ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
      [0.12, 0.48, 0.78].forEach((gx) => {
        ctx.beginPath();
        ctx.moveTo(mx + mw * gx, my);
        ctx.lineTo(mx + mw * (gx + 0.09), my);
        ctx.lineTo(mx + mw * (gx - 0.06), my + mh);
        ctx.lineTo(mx + mw * (gx - 0.15), my + mh);
        ctx.closePath();
        ctx.fill();
      });
      // Mirror panel seams
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.lineWidth = 1.5 * scale;
      [0.33, 0.66].forEach((sx) => {
        ctx.beginPath(); ctx.moveTo(mx + mw * sx, my); ctx.lineTo(mx + mw * sx, my + mh); ctx.stroke();
      });
      ctx.restore();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3 * scale;
      roundRect(ctx, mx, my, mw, mh, 6 * scale);
      ctx.stroke();

      // Accent LED neon stripe above mirror
      ctx.fillStyle = rgba(accent, 0.65);
      ctx.fillRect(mx, my - 4 * scale, mw, 3 * scale);

      // Power rack / barbell silhouette (left)
      const rx = w * 0.12, ry = h * 0.28;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5 * scale;
      ctx.beginPath();
      ctx.moveTo(rx, ry); ctx.lineTo(rx, h * 0.74);
      ctx.moveTo(rx + 66 * scale, ry); ctx.lineTo(rx + 66 * scale, h * 0.74);
      ctx.moveTo(rx - 4 * scale, ry + 6 * scale); ctx.lineTo(rx + 70 * scale, ry + 6 * scale);
      ctx.stroke();
      // Loaded barbell resting on rack
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3.5 * scale;
      ctx.beginPath();
      ctx.moveTo(rx - 22 * scale, ry + 86 * scale);
      ctx.lineTo(rx + 88 * scale, ry + 86 * scale);
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      [-16, -10, 76, 82].forEach((ox) => {
        roundRect(ctx, rx + ox * scale, ry + 66 * scale, 5 * scale, 40 * scale, 2 * scale);
        ctx.fill();
      });

      // Dumbbell rack across right back wall
      const drX = w * 0.56, drY = h * 0.55, drW = w * 0.36;
      ctx.fillStyle = '#334155';
      ctx.fillRect(drX, drY, drW, 5 * scale);
      ctx.fillRect(drX, drY + 26 * scale, drW, 5 * scale);
      ctx.fillRect(drX + 8 * scale, drY, 6 * scale, 55 * scale);
      ctx.fillRect(drX + drW - 14 * scale, drY, 6 * scale, 55 * scale);
      for (let i = 0; i < 5; i++) {
        const dx = drX + (14 + i * 26) * scale;
        if (dx > drX + drW - 18 * scale) break;
        [drY - 9 * scale, drY + 17 * scale].forEach((dy) => {
          ctx.fillStyle = '#090d16';
          roundRect(ctx, dx, dy, 16 * scale, 10 * scale, 2.5 * scale);
          ctx.fill();
          ctx.fillStyle = '#64748b';
          ctx.fillRect(dx + 5 * scale, dy + 3.5 * scale, 6 * scale, 3 * scale);
        });
      }

      // Rubber gym floor base
      ctx.fillStyle = '#0c1018';
      ctx.fillRect(0, h * 0.66, w, h * 0.34);
    } else if (resolved === 'office') {
      // Bright modern coworking / startup office: architectural walls, panoramic city windows, whiteboard & plants
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#1e293b');
      bg.addColorStop(0.62, '#273449');
      bg.addColorStop(1, '#0f172a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Panoramic glass office window with bright daylight sky & detailed city skyline
      const wx = w * 0.06, wy = h * 0.08, ww = w * 0.58, wh = h * 0.46;
      const sky = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(0.65, '#bae6fd');
      sky.addColorStop(1, '#e0e7ff');
      ctx.save();
      roundRect(ctx, wx, wy, ww, wh, 8 * scale);
      ctx.fillStyle = sky;
      ctx.fill();
      ctx.clip();

      // Soft drifting clouds outside office
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      const cOff = (elapsed * 3.5) % (ww + 90 * scale);
      ctx.beginPath();
      ctx.arc(wx + cOff - 30 * scale, wy + wh * 0.22, 16 * scale, 0, Math.PI * 2);
      ctx.arc(wx + cOff - 14 * scale, wy + wh * 0.19, 20 * scale, 0, Math.PI * 2);
      ctx.arc(wx + cOff + 4 * scale, wy + wh * 0.23, 14 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Multi-depth city skyline buildings with lit window grids
      const bldgs = [
        [0.02, 0.16, 0.52, '#64748b'], [0.16, 0.18, 0.68, '#475569'],
        [0.32, 0.15, 0.46, '#64748b'], [0.45, 0.2, 0.74, '#334155'],
        [0.64, 0.17, 0.56, '#475569'], [0.8, 0.19, 0.62, '#334155']
      ];
      bldgs.forEach(([bx, bwR, bhR, col]) => {
        const bxP = wx + ww * bx, bwP = ww * bwR, bhP = wh * bhR, byP = wy + wh - bhP;
        ctx.fillStyle = col;
        ctx.fillRect(bxP, byP, bwP, bhP);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
        for (let wyi = byP + 8 * scale; wyi < wy + wh - 6 * scale; wyi += 11 * scale) {
          for (let wxi = bxP + 5 * scale; wxi < bxP + bwP - 7 * scale; wxi += 8 * scale) {
            ctx.fillRect(wxi, wyi, 4 * scale, 5.5 * scale);
          }
        }
      });
      ctx.restore();

      // Architectural window frame & glass mullions
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4.5 * scale;
      roundRect(ctx, wx, wy, ww, wh, 8 * scale);
      ctx.stroke();
      ctx.lineWidth = 2.5 * scale;
      [0.33, 0.66].forEach((m) => {
        ctx.beginPath(); ctx.moveTo(wx + ww * m, wy); ctx.lineTo(wx + ww * m, wy + wh); ctx.stroke();
      });

      // Right-side Glass Whiteboard with sticky notes & upward growth chart
      const wbX = w * 0.68, wbY = h * 0.11, wbW = w * 0.26, wbH = h * 0.27;
      roundRect(ctx, wbX, wbY, wbW, wbH, 6 * scale);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3 * scale;
      ctx.stroke();
      // Sticky notes
      [['#fde047', 0.1, 0.14], ['#f9a8d4', 0.34, 0.14], ['#93c5fd', 0.58, 0.14]].forEach(([c, rx, ry]) => {
        ctx.fillStyle = c;
        ctx.fillRect(wbX + wbW * rx, wbY + wbH * ry, wbW * 0.18, wbW * 0.16);
      });
      // Upward chart line
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.moveTo(wbX + wbW * 0.12, wbY + wbH * 0.8);
      ctx.lineTo(wbX + wbW * 0.36, wbY + wbH * 0.68);
      ctx.lineTo(wbX + wbW * 0.6, wbY + wbH * 0.62);
      ctx.lineTo(wbX + wbW * 0.86, wbY + wbH * 0.42);
      ctx.stroke();

      // Office credenza + potted office plant on right
      ctx.fillStyle = '#3b2c22';
      roundRect(ctx, wbX - 6 * scale, h * 0.55, wbW + 12 * scale, h * 0.18, 4 * scale);
      ctx.fill();
      drawPottedPlant(ctx, wbX + wbW * 0.78, h * 0.52, scale * 1.05, '#e2e8f0');
      // Stack of books on credenza
      ctx.fillStyle = accent;
      ctx.fillRect(wbX + 6 * scale, h * 0.525, 32 * scale, 7 * scale);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(wbX + 9 * scale, h * 0.518, 26 * scale, 7 * scale);
    } else if (resolved === 'bakery') {
      // Cozy artisan bakery: cream subway tile backsplash, striped interior awning, brick oven glow & bread shelves
      const wall = ctx.createLinearGradient(0, 0, 0, h);
      wall.addColorStop(0, '#4a2b1a');
      wall.addColorStop(0.58, '#5c3722');
      wall.addColorStop(1, '#26150c');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);

      // Cream subway tile backsplash across middle wall
      const tileTop = h * 0.2, tileBot = h * 0.66;
      ctx.fillStyle = '#f5ebe0';
      ctx.fillRect(0, tileTop, w, tileBot - tileTop);
      ctx.strokeStyle = 'rgba(120, 80, 55, 0.22)';
      ctx.lineWidth = 1.2 * scale;
      const th = Math.max(11, Math.round(14 * scale)), tw = Math.max(24, Math.round(32 * scale));
      for (let r = 0; tileTop + r * th < tileBot; r++) {
        const y0 = tileTop + r * th;
        const off = (r % 2) * (tw * 0.5);
        for (let x0 = -off; x0 < w; x0 += tw) {
          ctx.strokeRect(x0, y0, tw, th);
        }
      }

      // Striped bakery awning valence across top
      const awH = h * 0.11;
      const stripeW = Math.max(24, Math.round(32 * scale));
      for (let i = 0; i * stripeW < w + stripeW; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#9f1239' : '#fef3c7';
        ctx.fillRect(i * stripeW, 0, stripeW, awH);
        ctx.beginPath();
        ctx.arc(i * stripeW + stripeW / 2, awH, stripeW / 2, 0, Math.PI);
        ctx.fill();
      }

      // Warm wooden bread display shelves (left) with golden sourdough loaves & baguettes
      const shX = w * 0.06, shW = w * 0.38;
      [0.32, 0.48].forEach((ry) => {
        const sy = h * ry;
        ctx.fillStyle = '#6c3f23';
        roundRect(ctx, shX, sy, shW, 8 * scale, 3 * scale);
        ctx.fill();
        // Golden artisan loaves
        [0.16, 0.48, 0.8].forEach((lx) => {
          const cx = shX + shW * lx;
          ctx.fillStyle = '#d97706';
          ctx.beginPath();
          ctx.ellipse(cx, sy - 6 * scale, 22 * scale, 13 * scale, 0, Math.PI, 0);
          ctx.fill();
          // Scoring slashes on sourdough
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 1.8 * scale;
          ctx.beginPath();
          ctx.moveTo(cx - 8 * scale, sy - 14 * scale); ctx.lineTo(cx - 3 * scale, sy - 8 * scale);
          ctx.moveTo(cx + 2 * scale, sy - 15 * scale); ctx.lineTo(cx + 7 * scale, sy - 8 * scale);
          ctx.stroke();
        });
      });

      // Glowing brick bakery oven arch (right)
      const ovX = w * 0.58, ovY = h * 0.25, ovW = w * 0.34, ovH = h * 0.38;
      ctx.fillStyle = '#7c2d12';
      roundRect(ctx, ovX, ovY, ovW, ovH, 16 * scale);
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 4 * scale;
      ctx.stroke();
      // Arch hearth opening with warm flickering amber fire glow
      const flicker = 0.88 + Math.sin(elapsed * 5.2) * 0.12;
      const og = ctx.createRadialGradient(ovX + ovW / 2, ovY + ovH * 0.65, 6, ovX + ovW / 2, ovY + ovH * 0.65, ovW * 0.45);
      og.addColorStop(0, `rgba(254, 240, 138, ${0.95 * flicker})`);
      og.addColorStop(0.55, `rgba(249, 115, 22, ${0.75 * flicker})`);
      og.addColorStop(1, '#451a03');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(ovX + ovW / 2, ovY + ovH * 0.62, ovW * 0.3, Math.PI, 0);
      ctx.lineTo(ovX + ovW * 0.8, ovY + ovH * 0.78);
      ctx.lineTo(ovX + ovW * 0.2, ovY + ovH * 0.78);
      ctx.closePath();
      ctx.fill();

      // Warm ambient bakery light glow
      const warmGlow = ctx.createRadialGradient(w * 0.5, h * 0.35, 20, w * 0.5, h * 0.35, w * 0.7);
      warmGlow.addColorStop(0, 'rgba(253, 224, 71, 0.15)');
      warmGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = warmGlow;
      ctx.fillRect(0, 0, w, h);
    } else if (resolved === 'outdoor' || resolved === 'park-bench') {
      // Sunlit city park: golden afternoon sky, sun halo, drifting clouds, distant skyline, leafy trees, winding path & park bench
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(0.55, '#38bdf8');
      sky.addColorStop(0.92, '#bae6fd');
      sky.addColorStop(1, '#fef9c3');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Warm glowing sun
      const sunX = w * 0.8, sunY = h * 0.14;
      const sunG = ctx.createRadialGradient(sunX, sunY, 8 * scale, sunX, sunY, 95 * scale);
      sunG.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
      sunG.addColorStop(0.35, 'rgba(253, 224, 71, 0.38)');
      sunG.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = sunG;
      ctx.fillRect(sunX - 100 * scale, sunY - 100 * scale, 200 * scale, 200 * scale);

      // Soft drifting fluffy clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      [0.16, 0.58].forEach((cx, i) => {
        const px = ((w * cx + elapsed * (4 + i * 2.5)) % (w + 170 * scale)) - 85 * scale;
        const py = h * (0.14 + i * 0.09);
        ctx.beginPath();
        ctx.arc(px, py, 20 * scale, 0, Math.PI * 2);
        ctx.arc(px + 20 * scale, py - 8 * scale, 25 * scale, 0, Math.PI * 2);
        ctx.arc(px + 44 * scale, py, 19 * scale, 0, Math.PI * 2);
        ctx.fill();
      });

      // Distant soft city skyline on horizon
      ctx.fillStyle = 'rgba(56, 108, 155, 0.25)';
      [0.14, 0.24, 0.35, 0.47, 0.59, 0.7].forEach((bx, i) => {
        const bh = h * (0.09 + ((i * 17) % 10) * 0.01);
        ctx.fillRect(w * bx, h * 0.56 - bh, w * 0.08, bh);
      });

      // Layered sunlit green park hills
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.ellipse(w * 0.28, h * 0.66, w * 0.65, h * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#16a34a';
      ctx.beginPath(); ctx.ellipse(w * 0.75, h * 0.7, w * 0.68, h * 0.17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, h * 0.68, w, h * 0.32);

      // Curved sunlit park walking path receding to horizon
      ctx.fillStyle = '#d6d3d1';
      ctx.beginPath();
      ctx.moveTo(w * 0.45, h * 0.56);
      ctx.quadraticCurveTo(w * 0.52, h * 0.68, w * 0.28, h);
      ctx.lineTo(w * 0.76, h);
      ctx.quadraticCurveTo(w * 0.58, h * 0.68, w * 0.51, h * 0.56);
      ctx.closePath();
      ctx.fill();

      // Classic wooden park bench in mid-ground ONLY when characters are standing (when seated, full foreground bench is drawn under them!)
      if (!getSeatedBenchType(resolved, plan)) {
        const bnX = w * 0.36, bnY = h * 0.59;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(bnX + 8 * scale, bnY, 4 * scale, 26 * scale);
        ctx.fillRect(bnX + 76 * scale, bnY, 4 * scale, 26 * scale);
        ctx.fillStyle = '#92400e';
        roundRect(ctx, bnX, bnY, 88 * scale, 7 * scale, 2 * scale); ctx.fill();
        roundRect(ctx, bnX, bnY + 9 * scale, 88 * scale, 7 * scale, 2 * scale); ctx.fill();
        roundRect(ctx, bnX - 3 * scale, bnY + 18 * scale, 94 * scale, 6 * scale, 2 * scale); ctx.fill();
      }

      // Wrought-iron park lamppost
      const lpX = w * 0.64;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 4 * scale;
      ctx.beginPath(); ctx.moveTo(lpX, h * 0.33); ctx.lineTo(lpX, h * 0.63); ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      roundRect(ctx, lpX - 7 * scale, h * 0.3, 14 * scale, 16 * scale, 4 * scale);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2 * scale;
      ctx.stroke();

      // Framing leafy park trees on left and right edges
      [[w * 0.05, h * 0.44, 1.15], [w * 0.94, h * 0.46, 1.05]].forEach(([tx, ty, ts]) => {
        ctx.fillStyle = '#713f12';
        ctx.fillRect(tx - 10 * scale * ts, ty, 20 * scale * ts, h * 0.28);
        ctx.fillStyle = '#166534';
        ctx.beginPath();
        ctx.arc(tx, ty - 14 * scale * ts, 46 * scale * ts, 0, Math.PI * 2);
        ctx.arc(tx - 32 * scale * ts, ty + 6 * scale * ts, 34 * scale * ts, 0, Math.PI * 2);
        ctx.arc(tx + 32 * scale * ts, ty + 8 * scale * ts, 34 * scale * ts, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(tx + 8 * scale * ts, ty - 24 * scale * ts, 28 * scale * ts, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (resolved === 'home') {
      // Cozy modern living room: sage/warm cream walls, sunlit curtained window, framed art, sofa & floor lamp
      const wall = ctx.createLinearGradient(0, 0, 0, h);
      wall.addColorStop(0, '#2a332d');
      wall.addColorStop(0.65, '#36413a');
      wall.addColorStop(1, '#1c221e');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);

      // Sunlit window with soft cream curtains (left)
      const wx = w * 0.07, wy = h * 0.1, ww = w * 0.34, wh = h * 0.38;
      const sky = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      sky.addColorStop(0, '#bae6fd');
      sky.addColorStop(1, '#fef3c7');
      ctx.fillStyle = sky;
      roundRect(ctx, wx, wy, ww, wh, 4 * scale);
      ctx.fill();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 4 * scale;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2);
      ctx.stroke();
      // Linen curtains framing window
      ctx.fillStyle = '#e7e5e4';
      roundRect(ctx, wx - 12 * scale, wy - 6 * scale, 22 * scale, wh + 32 * scale, 5 * scale); ctx.fill();
      roundRect(ctx, wx + ww - 10 * scale, wy - 6 * scale, 22 * scale, wh + 32 * scale, 5 * scale); ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3.5 * scale;
      ctx.beginPath(); ctx.moveTo(wx - 18 * scale, wy - 7 * scale); ctx.lineTo(wx + ww + 18 * scale, wy - 7 * scale); ctx.stroke();

      // Framed botanical art prints (center-right)
      [0.48, 0.66].forEach((rx, idx) => {
        const fx = w * rx, fy = h * 0.14, fw = w * 0.14, fh = h * 0.19;
        ctx.fillStyle = '#fefce8';
        ctx.fillRect(fx, fy, fw, fh);
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 4 * scale;
        ctx.strokeRect(fx, fy, fw, fh);
        ctx.fillStyle = idx === 0 ? '#15803d' : accent;
        ctx.beginPath();
        ctx.arc(fx + fw / 2, fy + fh * 0.48, fw * 0.26, 0, Math.PI * 2);
        ctx.fill();
      });

      // Warm standing floor lamp (far right)
      const lx = w * 0.89;
      ctx.strokeStyle = '#d4a373';
      ctx.lineWidth = 4 * scale;
      ctx.beginPath(); ctx.moveTo(lx, h * 0.22); ctx.lineTo(lx, h * 0.68); ctx.stroke();
      const lg = ctx.createRadialGradient(lx, h * 0.24, 5, lx, h * 0.26, 105 * scale);
      lg.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
      lg.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(lx - 110 * scale, h * 0.08, 220 * scale, h * 0.34);
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(lx - 14 * scale, h * 0.16); ctx.lineTo(lx + 14 * scale, h * 0.16);
      ctx.lineTo(lx + 22 * scale, h * 0.25); ctx.lineTo(lx - 22 * scale, h * 0.25);
      ctx.closePath(); ctx.fill();

      // Warm hardwood floor + baseboard (actual plush sofa is drawn cleanly aligned under the seated characters!)
      ctx.fillStyle = '#4a3525';
      ctx.fillRect(0, h * 0.66, w, h * 0.34);
      ctx.fillStyle = '#e7e5e4';
      ctx.fillRect(0, h * 0.65, w, 7 * scale);
    } else if (resolved === 'street') {
      // Sunny neighborhood driveway & suburban home (great for auto detailing, lawn, home & local services!)
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.56);
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(0.6, '#38bdf8');
      sky.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Soft drifting clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      [0.2, 0.72].forEach((cx, i) => {
        const px = ((w * cx + elapsed * (3.5 + i * 2)) % (w + 150 * scale)) - 75 * scale;
        const py = h * (0.12 + i * 0.07);
        ctx.beginPath();
        ctx.arc(px, py, 18 * scale, 0, Math.PI * 2);
        ctx.arc(px + 18 * scale, py - 7 * scale, 22 * scale, 0, Math.PI * 2);
        ctx.arc(px + 38 * scale, py, 16 * scale, 0, Math.PI * 2);
        ctx.fill();
      });

      // Modern suburban house facade behind characters
      const hx = w * 0.12, hy = h * 0.28, hw = w * 0.76, hh = h * 0.33;
      // Pitched roof
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(hx - 18 * scale, hy + 8 * scale);
      ctx.lineTo(w * 0.5, hy - h * 0.13);
      ctx.lineTo(hx + hw + 18 * scale, hy + 8 * scale);
      ctx.closePath();
      ctx.fill();
      // House siding
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(hx, hy, hw, hh);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.2 * scale;
      for (let sy = hy + 12 * scale; sy < hy + hh; sy += 12 * scale) {
        ctx.beginPath(); ctx.moveTo(hx, sy); ctx.lineTo(hx + hw, sy); ctx.stroke();
      }
      // Garage door (left half)
      const gx = hx + hw * 0.06, gy = hy + hh * 0.34, gw = hw * 0.44, gh = hh * 0.66;
      ctx.fillStyle = '#cbd5e1';
      roundRect(ctx, gx, gy, gw, gh, 4 * scale);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5 * scale;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(gx, gy + gh * (i / 4)); ctx.lineTo(gx + gw, gy + gh * (i / 4)); ctx.stroke();
      }
      // Front door + warm sunlit windows (right half)
      ctx.fillStyle = '#1e3a8a';
      roundRect(ctx, hx + hw * 0.6, hy + hh * 0.38, hw * 0.14, hh * 0.62, 3 * scale);
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      roundRect(ctx, hx + hw * 0.79, hy + hh * 0.34, hw * 0.14, hh * 0.34, 3 * scale);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.5 * scale;
      ctx.stroke();

      // Manicured green front lawn + trimmed bushes
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(0, h * 0.6, w, h * 0.4);
      ctx.fillStyle = '#15803d';
      [0.08, 0.56, 0.88].forEach((bx) => {
        ctx.beginPath();
        ctx.arc(w * bx, h * 0.6, 26 * scale, Math.PI, 0);
        ctx.fill();
      });

      // Concrete driveway receding toward garage
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(gx, h * 0.6);
      ctx.lineTo(gx + gw, h * 0.6);
      ctx.lineTo(w * 0.85, h);
      ctx.lineTo(w * 0.02, h);
      ctx.closePath();
      ctx.fill();

      // Gleaming parked car silhouette on driveway with subtle sunlight glint!
      const cx = w * 0.33, cy = h * 0.63;
      ctx.fillStyle = accent;
      roundRect(ctx, cx - 56 * scale, cy - 16 * scale, 112 * scale, 28 * scale, 9 * scale);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 34 * scale, cy - 15 * scale);
      ctx.lineTo(cx - 20 * scale, cy - 34 * scale);
      ctx.lineTo(cx + 22 * scale, cy - 34 * scale);
      ctx.lineTo(cx + 38 * scale, cy - 15 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(cx - 28 * scale, cy - 16 * scale);
      ctx.lineTo(cx - 17 * scale, cy - 30 * scale);
      ctx.lineTo(cx + 18 * scale, cy - 30 * scale);
      ctx.lineTo(cx + 30 * scale, cy - 16 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx - 34 * scale, cy + 12 * scale, 12 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 34 * scale, cy + 12 * scale, 12 * scale, 0, Math.PI * 2);
      ctx.fill();
      // Subtle gleam sparkle on hood
      const glint = 0.5 + 0.5 * Math.sin(elapsed * 3.2);
      ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + 0.55 * glint})`;
      ctx.beginPath();
      ctx.arc(cx + 34 * scale, cy - 8 * scale, (3 + 2 * glint) * scale, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Real Modern Podcast & Creator Studio (walnut wood-slat acoustic wall, dark acoustic panels, warm LEDs & studio shelf!)
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#131620');
      bg.addColorStop(0.65, '#1b1f2e');
      bg.addColorStop(1, '#0b0d14');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Left & right vertical warm walnut acoustic wood-slat panels
      const slatW = Math.max(7, Math.round(9 * scale));
      const slatGap = Math.max(5, Math.round(6 * scale));
      [[0, w * 0.24], [w * 0.76, w]].forEach(([xStart, xEnd]) => {
        ctx.fillStyle = '#0d0f17';
        ctx.fillRect(xStart, 0, xEnd - xStart, h * 0.78);
        ctx.fillStyle = '#5c3a21';
        for (let sx = xStart + 4 * scale; sx < xEnd - 2 * scale; sx += slatW + slatGap) {
          ctx.fillRect(sx, 0, slatW, h * 0.78);
          ctx.fillStyle = '#7c4e2d';
          ctx.fillRect(sx, 0, 2 * scale, h * 0.78);
          ctx.fillStyle = '#5c3a21';
        }
      });

      // Center dark studio wall with subtle ribbed acoustic foam squares
      const cx0 = w * 0.26, cw = w * 0.48;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1.2 * scale;
      const tile = 32 * scale;
      for (let ty = h * 0.14; ty < h * 0.56; ty += tile + 8 * scale) {
        for (let tx = cx0 + 12 * scale; tx < cx0 + cw - tile; tx += tile + 8 * scale) {
          roundRect(ctx, tx, ty, tile, tile, 5 * scale);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Soft colored LED accent light bar along top & side wood edges
      ctx.fillStyle = rgba(accent, 0.75);
      ctx.fillRect(w * 0.24, 0, 3 * scale, h * 0.76);
      ctx.fillRect(w * 0.76 - 3 * scale, 0, 3 * scale, h * 0.76);
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.3, 10, w * 0.5, h * 0.32, w * 0.52);
      glow.addColorStop(0, rgba(accent, 0.24));
      glow.addColorStop(1, rgba(accent, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h * 0.75);

      // Floating studio shelf with potted plant + glowing "ON AIR" sign
      const shY = h * 0.25;
      ctx.fillStyle = '#3f2818';
      roundRect(ctx, w * 0.34, shY, w * 0.32, 7 * scale, 3 * scale);
      ctx.fill();
      drawPottedPlant(ctx, w * 0.4, shY - 12 * scale, scale * 0.75, '#f5f5f4');

      // Warm glowing "STUDIO" / "ON AIR" neon badge on shelf
      const signX = w * 0.55, signY = shY - 22 * scale, signW = 54 * scale, signH = 18 * scale;
      roundRect(ctx, signX - signW / 2, signY, signW, signH, 5 * scale);
      ctx.fillStyle = '#18181b';
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.6 * scale;
      ctx.stroke();
      ctx.fillStyle = '#fca5a5';
      ctx.font = `800 ${Math.round(8.5 * scale)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ON AIR', signX, signY + signH / 2 + 0.5);

      // Subtle warm tungsten bokeh accents in corners
      [0.12, 0.88].forEach((rx) => {
        const bg2 = ctx.createRadialGradient(w * rx, h * 0.2, 2, w * rx, h * 0.2, 65 * scale);
        bg2.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
        bg2.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = bg2;
        ctx.fillRect(w * rx - 70 * scale, h * 0.05, 140 * scale, h * 0.3);
      });
    }
    ctx.restore();
  }

  // ---- Full-Scale Bench / Sofa Aligned Directly Under Seated Characters' Hips & Feet ----
  // Drawn BEHIND the seated characters so their hips rest on the seat, their knees bend naturally
  // over the front edge, and their feet plant on the floor — ZERO wall blocking them!
  function drawSeatedBench(ctx, w, h, benchType, charY, charScale, accent) {
    if (!benchType) return;
    ctx.save();
    const s = charScale;
    const seatY = charY + 162 * s;
    const floorY = charY + 308 * s;
    const legH = Math.max(24 * s, floorY - (seatY + 26 * s));

    if (benchType === 'gondola') {
      // Ribbed dark metal ski gondola cabin floor under the bench & boots
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(w * 0.065, seatY + 22 * s, w * 0.87, h - (seatY + 22 * s));
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 2 * s;
      for (let fy = seatY + 46 * s; fy < h; fy += 18 * s) {
        ctx.beginPath(); ctx.moveTo(w * 0.07, fy); ctx.lineTo(w * 0.93, fy); ctx.stroke();
      }

      const bx = w * 0.09, bw = w * 0.82;
      // Brushed-steel gondola bench support legs down to cabin floor
      ctx.fillStyle = '#475569';
      [bx + 26 * s, bx + bw - 38 * s].forEach((lx) => {
        roundRect(ctx, lx, seatY + 20 * s, 12 * s, legH + 6 * s, 3 * s);
        ctx.fill();
      });
      // Horizontal steel under-frame bar
      ctx.fillStyle = '#334155';
      ctx.fillRect(bx + 18 * s, seatY + 24 * s, bw - 36 * s, 10 * s);

      // Padded alpine red backrest cushion behind seated characters' backs
      const backH = 112 * s;
      ctx.fillStyle = '#991b1b';
      roundRect(ctx, bx, seatY - backH, bw, backH + 4 * s, 12 * s);
      ctx.fill();
      ctx.fillStyle = '#b91c1c';
      roundRect(ctx, bx + 6 * s, seatY - backH + 6 * s, bw - 12 * s, backH - 12 * s, 9 * s);
      ctx.fill();
      // Subtle quilted stitch lines on backrest
      ctx.strokeStyle = 'rgba(127, 29, 29, 0.55)';
      ctx.lineWidth = 2 * s;
      [0.25, 0.5, 0.75].forEach((rx) => {
        ctx.beginPath();
        ctx.moveTo(bx + bw * rx, seatY - backH + 10 * s);
        ctx.lineTo(bx + bw * rx, seatY - 6 * s);
        ctx.stroke();
      });

      // Projecting 3D cushioned bench seat surface right under their hips!
      ctx.fillStyle = '#dc2626';
      roundRect(ctx, bx - 6 * s, seatY - 6 * s, bw + 12 * s, 26 * s, 9 * s);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      roundRect(ctx, bx - 2 * s, seatY - 6 * s, bw + 4 * s, 9 * s, 5 * s);
      ctx.fill();
      // Front edge bevel shadow
      ctx.fillStyle = '#7f1d1d';
      roundRect(ctx, bx - 6 * s, seatY + 14 * s, bw + 12 * s, 10 * s, 4 * s);
      ctx.fill();
    } else if (benchType === 'park-bench') {
      const bx = w * 0.08, bw = w * 0.84;
      // Soft ground shadow under park bench
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, floorY + 2 * s, bw * 0.5, 13 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wrought-iron bench legs & backrest stanchions down to park path
      ctx.fillStyle = '#1e293b';
      [bx + 24 * s, bx + bw - 36 * s].forEach((lx) => {
        roundRect(ctx, lx, seatY - 110 * s, 12 * s, 118 * s + legH, 4 * s);
        ctx.fill();
      });
      // Center support strut
      ctx.fillRect(w * 0.5 - 5 * s, seatY - 104 * s, 10 * s, 114 * s);

      // 3 warm cedar wooden backrest slats
      [0, 1, 2].forEach((i) => {
        const sy = seatY - 106 * s + i * 33 * s;
        ctx.fillStyle = i % 2 === 0 ? '#92400e' : '#78350f';
        roundRect(ctx, bx, sy, bw, 25 * s, 5 * s);
        ctx.fill();
        ctx.fillStyle = 'rgba(254, 243, 199, 0.12)';
        ctx.fillRect(bx + 6 * s, sy + 2 * s, bw - 12 * s, 4 * s);
      });

      // Contoured wooden seat bench slats right under their hips!
      ctx.fillStyle = '#b45309';
      roundRect(ctx, bx - 8 * s, seatY - 6 * s, bw + 16 * s, 26 * s, 7 * s);
      ctx.fill();
      ctx.fillStyle = '#d97706';
      roundRect(ctx, bx - 6 * s, seatY - 6 * s, bw + 12 * s, 9 * s, 4 * s);
      ctx.fill();
      ctx.fillStyle = '#78350f';
      roundRect(ctx, bx - 8 * s, seatY + 14 * s, bw + 16 * s, 10 * s, 4 * s);
      ctx.fill();

      // Wrought-iron curved side armrests
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 7 * s;
      ctx.lineCap = 'round';
      [bx + 6 * s, bx + bw - 6 * s].forEach((ax) => {
        ctx.beginPath();
        ctx.moveTo(ax, seatY - 54 * s);
        ctx.lineTo(ax, seatY + 12 * s);
        ctx.stroke();
      });
    } else if (benchType === 'home') {
      // Cozy woven living room area rug under their shoes
      ctx.fillStyle = '#e7e5e4';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, floorY + 2 * s, w * 0.44, 26 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(accent, 0.35);
      ctx.lineWidth = 3 * s;
      ctx.stroke();

      const bx = w * 0.06, bw = w * 0.88;
      // Tapered walnut sofa legs down to floor
      ctx.fillStyle = '#3f2818';
      [bx + 26 * s, bx + bw - 38 * s].forEach((lx) => {
        roundRect(ctx, lx, seatY + 46 * s, 12 * s, Math.max(18 * s, floorY - (seatY + 42 * s)), 3 * s);
        ctx.fill();
      });

      // Tall plush living room sofa backrest
      ctx.fillStyle = '#64748b';
      roundRect(ctx, bx + 14 * s, seatY - 126 * s, bw - 28 * s, 134 * s, 18 * s);
      ctx.fill();
      // Two plump back cushions
      ctx.fillStyle = '#94a3b8';
      roundRect(ctx, bx + 24 * s, seatY - 114 * s, (bw - 56 * s) * 0.49, 114 * s, 14 * s); ctx.fill();
      roundRect(ctx, bx + 28 * s + (bw - 56 * s) * 0.51, seatY - 114 * s, (bw - 56 * s) * 0.49, 114 * s, 14 * s); ctx.fill();

      // Accent throw pillow tucked on far left corner
      ctx.save();
      ctx.translate(bx + 54 * s, seatY - 34 * s);
      ctx.rotate(-0.18);
      ctx.fillStyle = accent;
      roundRect(ctx, -22 * s, -22 * s, 44 * s, 44 * s, 10 * s);
      ctx.fill();
      ctx.restore();

      // Plush sofa seat cushions right under hips + lower upholstered base
      ctx.fillStyle = '#cbd5e1';
      roundRect(ctx, bx + 18 * s, seatY - 8 * s, bw - 36 * s, 32 * s, 10 * s);
      ctx.fill();
      ctx.fillStyle = '#475569';
      roundRect(ctx, bx + 12 * s, seatY + 18 * s, bw - 24 * s, 34 * s, 8 * s);
      ctx.fill();

      // Rounded sofa armrests on far left & right
      ctx.fillStyle = '#64748b';
      roundRect(ctx, bx, seatY - 56 * s, 32 * s, 106 * s, 14 * s); ctx.fill();
      roundRect(ctx, bx + bw - 32 * s, seatY - 56 * s, 32 * s, 106 * s, 14 * s); ctx.fill();
    }
    ctx.restore();
  }

  // Foreground table / car dashboard / props drawn IN FRONT OF lower waist ONLY for counter/desk/car scenes!
  // Open floor scenes (outdoor, street, beach) AND open seated bench scenes (gondola, park-bench, home sofa)
  // have NO solid wall blocking characters so you clearly see them sitting or standing naturally!
  function drawForegroundTable(ctx, w, h, setting, accent, elapsed, scale, plan) {
    const resolved = resolveIllustratedSetting(setting, plan && plan.customBackground);
    if (isOpenFloorSetting(resolved) || getSeatedBenchType(resolved, plan)) {
      // For ski gondola, add ONLY light side-corner framing & tucked ski poles on the far edge (zero wall!)
      if (resolved === 'gondola') {
        ctx.save();
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, w * 0.055, h);
        ctx.fillRect(w * 0.945, 0, w * 0.055, h);
        // Subtle red alpine stripe on gondola cabin corner frame
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(w * 0.055, 0, 3 * scale, h);
        ctx.fillRect(w * 0.945 - 3 * scale, 0, 3 * scale, h);
        ctx.restore();
      }
      return;
    }
    ctx.save();
    const isTallReels = h > w * 1.45;
    const isPortraitPost = !isTallReels && h > w * 1.15;
    const tableY = isTallReels ? h * 0.70 : isPortraitPost ? h * 0.76 : h * 0.75;

    if (resolved === 'car') {
      // Foreground car dashboard, steering wheel, glowing infotainment touchscreen & AC vents!
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(0, tableY + 8 * scale);
      ctx.quadraticCurveTo(w * 0.5, tableY - 10 * scale, w, tableY + 8 * scale);
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.moveTo(0, tableY + 8 * scale);
      ctx.quadraticCurveTo(w * 0.5, tableY - 10 * scale, w, tableY + 8 * scale);
      ctx.stroke();

      // Center touchscreen infotainment display
      const scrX = w * 0.5, scrY = tableY - 18 * scale;
      roundRect(ctx, scrX - 38 * scale, scrY, 76 * scale, 34 * scale, 6 * scale);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2 * scale;
      ctx.stroke();
      ctx.fillStyle = rgba(accent, 0.55);
      roundRect(ctx, scrX - 32 * scale, scrY + 6 * scale, 40 * scale, 22 * scale, 3 * scale);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(scrX + 12 * scale, scrY + 8 * scale, 20 * scale, 5 * scale);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(scrX + 12 * scale, scrY + 17 * scale, 16 * scale, 4 * scale);

      // Steering wheel right in front of the driver (left character or solo center!)
      const swX = (plan && plan.isDialogue) ? w * 0.27 : w * 0.36;
      const swY = tableY + 12 * scale;
      const swR = 46 * scale;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 10 * scale;
      ctx.beginPath(); ctx.arc(swX, swY, swR, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2 * scale;
      ctx.beginPath(); ctx.arc(swX, swY, swR, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      // Wheel center hub + spokes
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.arc(swX, swY + 4 * scale, 16 * scale, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 6 * scale;
      ctx.beginPath();
      ctx.moveTo(swX - swR + 6 * scale, swY + 2 * scale); ctx.lineTo(swX + swR - 6 * scale, swY + 2 * scale);
      ctx.stroke();
    } else if (resolved === 'airplane') {
      // Airplane tray table + armrest console
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, tableY + 4 * scale, w, h - tableY);
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, tableY + 4 * scale, w, 9 * scale);
      // Small cup on tray
      ctx.fillStyle = '#e0f2fe';
      roundRect(ctx, w * 0.5 - 10 * scale, tableY - 16 * scale, 20 * scale, 22 * scale, 3 * scale);
      ctx.fill();
    } else if (resolved === 'restaurant') {
      // Dark walnut bistro table with glowing candle & glasses
      ctx.fillStyle = '#3b2116';
      ctx.fillRect(0, tableY, w, h - tableY);
      ctx.fillStyle = '#5c3424';
      ctx.fillRect(0, tableY, w, 10 * scale);
      // Warm candle glow in center
      const cg = ctx.createRadialGradient(w * 0.5, tableY - 18 * scale, 2, w * 0.5, tableY - 18 * scale, 38 * scale);
      cg.addColorStop(0, 'rgba(253, 224, 71, 0.75)');
      cg.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = cg;
      ctx.fillRect(w * 0.5 - 40 * scale, tableY - 58 * scale, 80 * scale, 60 * scale);
      ctx.fillStyle = '#fef3c7';
      roundRect(ctx, w * 0.5 - 7 * scale, tableY - 16 * scale, 14 * scale, 17 * scale, 3 * scale);
      ctx.fill();
    } else if (resolved === 'salon') {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, tableY, w, h - tableY);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, tableY, w, 10 * scale);
    } else if (resolved === 'garage') {
      // Wooden garage workbench + red steel toolbox
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(0, tableY, w, h - tableY);
      ctx.fillStyle = '#85583a';
      ctx.fillRect(0, tableY, w, 10 * scale);
      ctx.fillStyle = '#dc2626';
      roundRect(ctx, w * 0.42, tableY - 22 * scale, 68 * scale, 24 * scale, 4 * scale);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(w * 0.46, tableY - 12 * scale, 18 * scale, 4 * scale);
    } else if (resolved === 'space') {
      // Illuminated spaceship bridge control console
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, tableY, w, h - tableY);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, tableY, w, 9 * scale);
      ctx.fillStyle = rgba(accent, 0.75);
      ctx.fillRect(0, tableY, w, 2.5 * scale);
      [0.25, 0.5, 0.75].forEach((rx, i) => {
        ctx.fillStyle = i === 1 ? '#38bdf8' : accent;
        roundRect(ctx, w * rx - 22 * scale, tableY + 14 * scale, 44 * scale, 8 * scale, 3 * scale);
        ctx.fill();
      });
    } else if (resolved === 'library') {
      ctx.fillStyle = '#4a2c18';
      ctx.fillRect(0, tableY, w, h - tableY);
      ctx.fillStyle = '#734628';
      ctx.fillRect(0, tableY, w, 10 * scale);
      ctx.fillStyle = '#dc2626';
      roundRect(ctx, w * 0.44, tableY - 8 * scale, 48 * scale, 9 * scale, 2 * scale); ctx.fill();
      ctx.fillStyle = '#fef3c7';
      roundRect(ctx, w * 0.46, tableY - 15 * scale, 42 * scale, 7 * scale, 2 * scale); ctx.fill();
    } else if (resolved === 'cafe') {
      // Rich wood-grain cafe table
      ctx.fillStyle = '#4e3120';
      ctx.fillRect(0, tableY, w, h - tableY);
      ctx.fillStyle = '#734a31';
      ctx.fillRect(0, tableY, w, 11 * scale);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(0, tableY + 11 * scale, w, 4 * scale);

      // Ceramic coffee mugs with saucers & gentle drifting steam
      [w * 0.33, w * 0.67].forEach((mx, i) => {
        const my = tableY - 22 * scale;
        ctx.strokeStyle = 'rgba(255,255,255,0.24)';
        ctx.lineWidth = 2 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const drift = Math.sin(elapsed * 1.6 + i * 2) * 3 * scale;
        ctx.moveTo(mx, my - 4 * scale);
        ctx.quadraticCurveTo(mx + drift, my - 16 * scale, mx - drift * 0.5, my - 26 * scale);
        ctx.stroke();

        // Saucer
        ctx.fillStyle = '#d6d3d1';
        ctx.beginPath();
        ctx.ellipse(mx, tableY + 1 * scale, 18 * scale, 4 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Mug handle & body
        ctx.strokeStyle = '#e7e5e4';
        ctx.lineWidth = 3.5 * scale;
        ctx.beginPath();
        ctx.arc(mx + (i === 0 ? -13 : 13) * scale, my + 12 * scale, 7 * scale, 0, Math.PI * 2);
        ctx.stroke();
        roundRect(ctx, mx - 12 * scale, my, 24 * scale, 24 * scale, 5 * scale);
        ctx.fillStyle = i === 0 ? '#f5f5f4' : '#fde68a';
        ctx.fill();
      });

      // Flaky golden croissant on small ceramic plate in center
      ctx.fillStyle = '#f5f5f4';
      ctx.beginPath(); ctx.ellipse(w * 0.5, tableY + 2 * scale, 22 * scale, 5 * scale, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.ellipse(w * 0.5, tableY - 4 * scale, 15 * scale, 7 * scale, -0.08, 0, Math.PI * 2); ctx.fill();
    } else if (resolved === 'office') {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, tableY, w, h - tableY);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, tableY, w, 10 * scale);

      // Sleek aluminum laptop on center desk
      const lx = w * 0.5;
      roundRect(ctx, lx - 44 * scale, tableY - 26 * scale, 88 * scale, 24 * scale, 5 * scale);
      ctx.fillStyle = '#94a3b8';
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.arc(lx, tableY - 14 * scale, 4 * scale, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(lx - 52 * scale, tableY - 3 * scale, 104 * scale, 5 * scale);

      // Notebook + coffee tumbler
      ctx.fillStyle = '#f8fafc';
      roundRect(ctx, w * 0.16, tableY - 5 * scale, 36 * scale, 7 * scale, 2 * scale);
      ctx.fill();
      ctx.fillStyle = accent;
      roundRect(ctx, w * 0.8, tableY - 26 * scale, 18 * scale, 27 * scale, 4 * scale);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(w * 0.795, tableY - 29 * scale, 20 * scale, 4 * scale);
    } else if (resolved === 'bakery') {
      // Polished marble bakery counter + glass pastry cloche
      ctx.fillStyle = '#5c3823';
      ctx.fillRect(0, tableY, w, h - tableY);
      ctx.fillStyle = '#f5ebe0';
      ctx.fillRect(0, tableY, w, 12 * scale);

      // Glass pastry dome with golden pastries inside
      const px = w * 0.5;
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.ellipse(px - 10 * scale, tableY - 5 * scale, 11 * scale, 6 * scale, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(px + 10 * scale, tableY - 5 * scale, 11 * scale, 6 * scale, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 2 * scale;
      ctx.beginPath(); ctx.arc(px, tableY, 34 * scale, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(px, tableY - 36 * scale, 4 * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (resolved === 'home') {
      // Warm oak living room coffee table with mug & hardcover book
      ctx.fillStyle = '#5c3d28';
      ctx.fillRect(0, tableY + 4 * scale, w, h - tableY);
      ctx.fillStyle = '#85583a';
      ctx.fillRect(0, tableY + 4 * scale, w, 9 * scale);
      ctx.fillStyle = '#e7e5e4';
      roundRect(ctx, w * 0.44, tableY - 2 * scale, 48 * scale, 8 * scale, 2 * scale); ctx.fill();
      ctx.fillStyle = accent;
      roundRect(ctx, w * 0.46, tableY - 8 * scale, 40 * scale, 6 * scale, 2 * scale); ctx.fill();
    } else if (resolved === 'gym') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, tableY + 12 * scale, w, h - tableY);
      ctx.fillStyle = rgba(accent, 0.5);
      ctx.fillRect(0, tableY + 12 * scale, w, 3 * scale);
      // Gym shaker bottle
      ctx.fillStyle = '#38bdf8';
      roundRect(ctx, w * 0.5 - 10 * scale, tableY - 18 * scale, 20 * scale, 30 * scale, 4 * scale);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      roundRect(ctx, w * 0.5 - 11 * scale, tableY - 24 * scale, 22 * scale, 8 * scale, 3 * scale);
      ctx.fill();
    } else {
      // Podcast / Creator Studio desk + two broadcast podcast microphones!
      ctx.fillStyle = '#12151f';
      ctx.fillRect(0, tableY + 6 * scale, w, h - tableY);
      ctx.fillStyle = '#252a3d';
      ctx.fillRect(0, tableY + 6 * scale, w, 8 * scale);
      ctx.fillStyle = rgba(accent, 0.5);
      ctx.fillRect(0, tableY + 6 * scale, w, 2 * scale);

      // Broadcast studio microphones angled toward speakers
      [[w * 0.37, 1], [w * 0.63, -1]].forEach(([mx, dir]) => {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 4 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx + dir * 24 * scale, tableY + 10 * scale);
        ctx.lineTo(mx + dir * 10 * scale, tableY - 16 * scale);
        ctx.lineTo(mx, tableY - 22 * scale);
        ctx.stroke();
        // Mic capsule
        ctx.save();
        ctx.translate(mx, tableY - 24 * scale);
        ctx.rotate(dir * -0.45);
        ctx.fillStyle = '#0f172a';
        roundRect(ctx, -11 * scale, -6 * scale, 22 * scale, 12 * scale, 5 * scale);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.4 * scale;
        ctx.stroke();
        ctx.restore();
      });
    }
    ctx.restore();
  }

  // ---- Custom Prompt-Driven Character Look Parser (Hair, Headwear, Outfits, Facewear & Colors!) ----
  const NAMED_COLORS = {
    crimson: '#b91c1c', maroon: '#7f1d1d', burgundy: '#881337', red: '#dc2626',
    magenta: '#db2777', 'hot pink': '#ec4899', pink: '#f472b6', rose: '#fb7185',
    coral: '#fb7185', orange: '#ea580c', peach: '#fdba74', rust: '#c2410c',
    gold: '#eab308', yellow: '#facc15', blonde: '#d4a359', blond: '#d4a359', platinum: '#e2e8f0',
    lime: '#84cc16', mint: '#6ee7b7', emerald: '#10b981', forest: '#166534', olive: '#4d7c0f', green: '#16a34a',
    teal: '#0d9488', turquoise: '#14b8a6', cyan: '#06b6d4', aqua: '#22d3ee',
    sky: '#38bdf8', 'light blue': '#60a5fa', royal: '#2563eb', navy: '#1e3a8a', blue: '#2563eb',
    indigo: '#4f46e5', purple: '#7c3aed', violet: '#8b5cf6', lavender: '#c084fc', lilac: '#d8b4fe',
    auburn: '#9a3412', ginger: '#c2410c', chestnut: '#6f3e21', brown: '#5c3a21', chocolate: '#451a03',
    tan: '#d2b48c', beige: '#d6c7a9', khaki: '#a89878', cream: '#fef3c7', ivory: '#fafaf9',
    white: '#f8fafc', silver: '#cbd5e1', gray: '#64748b', grey: '#64748b', charcoal: '#334155', black: '#18181b'
  };

  function parseNamedColors(text) {
    const raw = String(text || '').trim();
    if (!raw) return [];
    const found = [];
    const hexes = raw.match(/#[0-9a-fA-F]{6}\b/g);
    if (hexes) hexes.forEach((h) => found.push(h));
    const l = raw.toLowerCase();
    // Sort keys longest-first so "light blue" / "hot pink" match before "blue" / "pink"
    const keys = Object.keys(NAMED_COLORS).sort((a, b) => b.length - a.length);
    const hits = [];
    for (const key of keys) {
      const m = l.match(new RegExp('\\b' + key.replace(/\s+/g, '\\s+') + '\\b', 'i'));
      if (m) hits.push({ idx: m.index, hex: NAMED_COLORS[key] });
    }
    hits.sort((a, b) => a.idx - b.idx);
    hits.forEach((h) => { if (!found.includes(h.hex)) found.push(h.hex); });
    return found;
  }

  function parseNamedColor(text) {
    return parseNamedColors(text)[0] || '';
  }

  function resolveCustomHair(character, isFemale) {
    const baseStyle = character.hairStyle || (isFemale ? 'long' : 'short');
    const q = String(character.customHair || '').trim().toLowerCase();
    if (!q) return { hairStyle: baseStyle, headwear: '', headwearColor: '', hairColorOverride: '' };

    let headwear = '';
    if (/\b(beanie|knit\s*hat|toque|ski\s*hat|winter\s*hat)\b/.test(q)) headwear = 'beanie';
    else if (/\b(ski\s*helmet|bike\s*helmet|helmet)\b/.test(q)) headwear = 'helmet';
    else if (/\b(cowboy|fedora|sun\s*hat|bucket\s*hat|straw\s*hat)\b/.test(q)) headwear = 'cowboy';
    else if (/\b(baseball\s*cap|trucker\s*hat|snapback|cap|hat)\b/.test(q)) headwear = 'cap';
    else if (/\b(headband|sweatband|bandana)\b/.test(q)) headwear = 'headband';
    else if (/\b(crown|tiara)\b/.test(q)) headwear = 'crown';

    let hairStyle = baseStyle;
    if (/\b(bald|shaved\s*head|no\s*hair)\b/.test(q)) hairStyle = 'bald';
    else if (/\b(mohawk|faux\s*hawk|spik(?:y|es))\b/.test(q)) hairStyle = 'mohawk';
    else if (/\b(mullet|wolf\s*cut)\b/.test(q)) hairStyle = 'mullet';
    else if (/\b(braids?|dreads?|dreadlocks?|locs?|cornrows?|twists?)\b/.test(q)) hairStyle = 'braids';
    else if (/\b(space\s*buns?|double\s*buns?|twin\s*buns?)\b/.test(q)) hairStyle = 'spacebuns';
    else if (/\b(pigtails?|twin\s*tails?)\b/.test(q)) hairStyle = 'pigtails';
    else if (/\b(man\s*bun|top\s*knot)\b/.test(q)) hairStyle = 'manbun';
    else if (/\b(middle\s*part|center\s*part|curtains?|surfer)\b/.test(q)) hairStyle = 'curtains';
    else if (/\b(ponytail|pony\s*tail)\b/.test(q)) hairStyle = 'ponytail';
    else if (/\b(bun)\b/.test(q)) hairStyle = 'bun';
    else if (/\b(bob)\b/.test(q)) hairStyle = 'bob';
    else if (/\b(afro|curly|curls)\b/.test(q)) hairStyle = 'curly';
    else if (/\b(wavy|waves)\b/.test(q)) hairStyle = 'wavy';
    else if (/\b(long)\b/.test(q)) hairStyle = 'long';
    else if (/\b(fade|taper)\b/.test(q)) hairStyle = 'fade';
    else if (/\b(quiff|pompadour)\b/.test(q)) hairStyle = 'quiff';
    else if (/\b(side\s*part|comb\s*over)\b/.test(q)) hairStyle = 'sidepart';
    else if (/\b(messy|fringe|fluffy)\b/.test(q)) hairStyle = 'messy';
    else if (/\b(slick\s*back|slicked)\b/.test(q)) hairStyle = 'slickback';
    else if (/\b(buzz|crew\s*cut)\b/.test(q)) hairStyle = 'buzz';
    else if (/\b(short)\b/.test(q)) hairStyle = 'short';

    const col = parseNamedColor(q);
    return {
      hairStyle,
      headwear,
      headwearColor: headwear ? col : '',
      hairColorOverride: !headwear ? col : ''
    };
  }

  function resolveCustomOutfit(character) {
    const base = character.outfit || 'jacket';
    const q = String(character.customOutfit || '').trim().toLowerCase();
    if (!q) {
      return {
        outfit: base,
        outfitColorOverride: '',
        secondaryColor: '',
        jerseyNum: '07',
        isSleeveless: false,
        isShortSleeve: base === 'tshirt' || base === 'polo',
        hasZip: false,
        hasStripes: false,
        hasHood: false
      };
    }

    let outfit = '';
    if (/\b(wind\s*breaker|windbreaker|anorak|rain\s*coat|raincoat|rain\s*jacket|shell|softshell|track\s*jacket|quarter\s*zip|half\s*zip|zip\s*up|fleece|pullover|ski\s*(?:windbreaker|shell|pullover|top|coat|gear|wear)|snowboard\s*(?:jacket|coat|gear))\b/.test(q)) outfit = 'windbreaker';
    else if (/\b(puffer|puff\s*jacket|ski\s*jacket|snow\s*jacket|parka|winter\s*coat|down\s*jacket|ski\s*suit|snow\s*suit|winter\s*jacket|ski)\b/.test(q)) outfit = 'puffer';
    else if (/\b(vest|gilet)\b/.test(q)) outfit = 'vest';
    else if (/\b(tuxedo|tux|suit|tie|bowtie|formal)\b/.test(q)) outfit = 'suit';
    else if (/\b(flannel|plaid|checkered|lumberjack)\b/.test(q)) outfit = 'flannel';
    else if (/\b(leather|moto|biker|denim\s*jacket|jean\s*jacket|racing\s*jacket)\b/.test(q)) outfit = 'leather';
    else if (/\b(jersey|basketball|football|soccer|baseball\s*shirt)\b/.test(q)) outfit = 'jersey';
    else if (/\b(varsity|letterman|bomber)\b/.test(q)) outfit = 'varsity';
    else if (/\b(turtleneck|turtle\s*neck|mock\s*neck|roll\s*neck)\b/.test(q)) outfit = 'turtleneck';
    else if (/\b(tank\s*top|tank|sleeveless|singlet|crop\s*top|cami)\b/.test(q)) outfit = 'tank';
    else if (/\b(chef|apron|barista|baker)\b/.test(q)) outfit = 'chef';
    else if (/\b(lab\s*coat|doctor|scientist|stethoscope)\b/.test(q)) outfit = 'labcoat';
    else if (/\b(scrubs|nurse|medical)\b/.test(q)) outfit = 'scrubs';
    else if (/\b(overalls|dungarees)\b/.test(q)) outfit = 'overalls';
    else if (/\b(dress|sundress|gown)\b/.test(q)) outfit = 'dress';
    else if (/\b(wetsuit|rash\s*guard|surf\s*shirt|swim\s*shirt)\b/.test(q)) outfit = 'wetsuit';
    else if (/\b(camo|camouflage|tactical|military|army)\b/.test(q)) outfit = 'camo';
    else if (/\b(tie[- ]?dye|psychedelic|rainbow)\b/.test(q)) outfit = 'tiedye';
    else if (/\b(space\s*suit|astronaut|armor|superhero)\b/.test(q)) outfit = 'spacesuit';
    else if (/\b(cardigan|trench|overcoat|pea\s*coat|duster|robe)\b/.test(q)) outfit = 'cardigan';
    else if (/\b(button[- ]?up|button[- ]?down|dress\s*shirt|oxford|henley|work\s*shirt)\b/.test(q)) outfit = 'buttonup';
    else if (/\b(hawaiian|floral|tropical\s*shirt|aloha)\b/.test(q)) outfit = 'hawaiian';
    else if (/\b(striped|stripes)\b/.test(q)) outfit = 'striped';
    else if (/\b(hoodie|sweatshirt)\b/.test(q)) outfit = 'hoodie';
    else if (/\b(blazer|sport\s*coat)\b/.test(q)) outfit = 'blazer';
    else if (/\b(sweater|crewneck|knit|jumper)\b/.test(q)) outfit = 'sweater';
    else if (/\b(polo|collared)\b/.test(q)) outfit = 'polo';
    else if (/\b(t-?shirt|tee)\b/.test(q)) outfit = 'tshirt';
    else if (/\b(jacket|coat|top|long\s*sleeve)\b/.test(q)) outfit = 'windbreaker';
    else {
      // Any other unrecognized custom outfit description still transforms into a distinct styled windbreaker/layered top (never silently stuck on T-shirt!)
      outfit = base === 'tshirt' ? 'windbreaker' : base;
    }

    const numM = q.match(/\b(\d{1,2})\b/);
    const colors = parseNamedColors(q);
    const outfitColorOverride = colors[0] || '';
    const secondaryColor = colors[1] || '';
    const wantsLongSleeve = /\b(long\s*sleeve|jacket|coat|windbreaker|anorak|pullover|fleece|hoodie|sweater|cardigan|puffer|wetsuit|flannel)\b/.test(q);
    const isSleeveless = !wantsLongSleeve && (outfit === 'tank' || outfit === 'jersey' || outfit === 'dress');
    const isShortSleeve = !wantsLongSleeve && (outfit === 'tshirt' || outfit === 'polo' || outfit === 'scrubs' || outfit === 'hawaiian');
    return {
      outfit,
      outfitColorOverride,
      secondaryColor,
      jerseyNum: numM ? numM[1] : '23',
      isSleeveless,
      isShortSleeve,
      hasZip: /\b(zip|zipper|zip-?up|quarter\s*zip|half\s*zip)\b/.test(q),
      hasStripes: /\b(stripe|striped|stripes|chevron|retro|color[- ]?block)\b/.test(q),
      hasHood: /\b(hood|hooded)\b/.test(q)
    };
  }

  function resolveCustomFacewear(character) {
    const baseAcc = character.accessory || 'none';
    const q = String(character.customFacewear || '').trim().toLowerCase();
    const res = {
      glasses: baseAcc !== 'none' ? baseAcc : '',
      glassesColor: '',
      facialHair: '',
      headphones: false,
      earbuds: false,
      mask: false,
      maskColor: '',
      freckles: false,
      earrings: false,
      noseRing: false
    };
    if (!q) return res;

    const col = parseNamedColor(q);
    if (/\b(no\s*glasses|none|clear\s*face)\b/.test(q)) res.glasses = '';
    if (/\b(ski\s*goggles|snow\s*goggles|goggles)\b/.test(q)) { res.glasses = 'goggles'; res.glassesColor = col; }
    else if (/\b(aviators?|pilot)\b/.test(q)) { res.glasses = 'aviator'; res.glassesColor = col; }
    else if (/\b(visor|cyber|futuristic|vr)\b/.test(q)) { res.glasses = 'visor'; res.glassesColor = col; }
    else if (/\b(cat[- ]?eye)\b/.test(q)) { res.glasses = 'cateye'; res.glassesColor = col; }
    else if (/\b(monocle)\b/.test(q)) { res.glasses = 'monocle'; }
    else if (/\b(sunglasses|shades)\b/.test(q)) { res.glasses = 'sunglasses'; res.glassesColor = col; }
    else if (/\b(round\s*glasses|harry\s*potter)\b/.test(q)) { res.glasses = 'round'; res.glassesColor = col; }
    else if (/\b(glasses|specs|frames)\b/.test(q)) { res.glasses = 'glasses'; res.glassesColor = col; }

    if (/\b(full\s*beard|beard|lumberjack)\b/.test(q)) res.facialHair = 'beard';
    else if (/\b(goatee)\b/.test(q)) res.facialHair = 'goatee';
    else if (/\b(mustache|moustache|stache)\b/.test(q)) res.facialHair = 'mustache';
    else if (/\b(stubble|5\s*o'?clock)\b/.test(q)) res.facialHair = 'stubble';

    if (/\b(headphones?|headset|over[- ]?ear)\b/.test(q)) res.headphones = true;
    if (/\b(airpods?|earbuds?|earphones?)\b/.test(q)) res.earbuds = true;
    if (/\b(face\s*mask|ski\s*mask|gaiter|bandana\s*mask|mask)\b/.test(q)) { res.mask = true; res.maskColor = col; }
    if (/\b(freckles?)\b/.test(q)) res.freckles = true;
    if (/\b(earrings?|hoops?|studs?)\b/.test(q)) res.earrings = true;
    if (/\b(nose\s*ring|septum)\b/.test(q)) res.noseRing = true;
    return res;
  }

  function resolveCustomBottoms(character, outfit, shirt) {
    const base = character.bottoms || '';
    const q = (String(character.customBottoms || '') + ' ' + String(character.customOutfit || '')).trim().toLowerCase();
    const darkTop = String(shirt || '').toLowerCase() === '#334155' || String(shirt || '').toLowerCase() === '#1e293b';

    let bottomType = base || (outfit === 'polo' ? 'chinos' : outfit === 'blazer' || outfit === 'suit' ? 'slacks' : 'jeans');
    if (q) {
      if (/\b(ski\s*pants?|snow\s*pants?|snowboard\s*pants?|ski\s*bib)\b/.test(q)) bottomType = 'ski-pants';
      else if (/\b(swim\s*trunks?|board\s*shorts?|swim\s*shorts?|beach\s*shorts?)\b/.test(q)) bottomType = 'swim-trunks';
      else if (/\b(cargo\s*shorts?)\b/.test(q)) bottomType = 'cargo-shorts';
      else if (/\b(athletic\s*shorts?|gym\s*shorts?|basketball\s*shorts?|running\s*shorts?|workout\s*shorts?|mesh\s*shorts?|sport\s*shorts?)\b/.test(q)) bottomType = 'athletic-shorts';
      else if (/\b(jean\s*shorts?|denim\s*shorts?|jorts|khaki\s*shorts?|chino\s*shorts?|shorts?)\b/.test(q)) bottomType = 'shorts';
      else if (/\b(mini\s*skirt|tennis\s*skirt|pleated\s*skirt|skirt)\b/.test(q)) bottomType = 'skirt';
      else if (/\b(joggers?|sweat\s*pants?|track\s*pants?|pajama\s*pants?)\b/.test(q)) bottomType = 'joggers';
      else if (/\b(chinos?|khakis?)\b/.test(q)) bottomType = 'chinos';
      else if (/\b(dress\s*pants?|slacks?|trousers?)\b/.test(q)) bottomType = 'slacks';
      else if (/\b(jeans?|denim)\b/.test(q)) bottomType = 'jeans';
    }

    const customCol = parseNamedColor(character.customBottoms || '');
    const defaultCol =
      bottomType === 'ski-pants' ? '#1e293b' :
      bottomType === 'chinos' || bottomType === 'cargo-shorts' ? '#a89070' :
      bottomType === 'slacks' ? (darkTop ? '#475569' : '#1e293b') :
      bottomType === 'swim-trunks' ? '#0ea5e9' :
      bottomType === 'athletic-shorts' ? '#1e293b' :
      bottomType === 'joggers' ? '#475569' :
      bottomType === 'shorts' ? '#78716c' :
      bottomType === 'skirt' ? '#334155' :
      '#284266';

    const bottomColor = customCol || character.bottomColor || defaultCol;
    const isShort = bottomType === 'shorts' || bottomType === 'athletic-shorts' || bottomType === 'swim-trunks' || bottomType === 'cargo-shorts';
    const isSkirt = bottomType === 'skirt';
    return {
      bottomType,
      bottomColor,
      isShort,
      isSkirt,
      isSkiPants: bottomType === 'ski-pants',
      isAthletic: bottomType === 'athletic-shorts',
      isSwim: bottomType === 'swim-trunks',
      isCargo: bottomType === 'cargo-shorts',
      isJoggers: bottomType === 'joggers'
    };
  }

  // ---- Anatomically Natural, Stylish Modern Human Character (Standing OR Seated!) ----
  function drawCharacter(ctx, opts) {
    const {
      x, y, scale, facing, character, isSpeaking, voiceEnergy, emotion, elapsed, localTime, charSeed, lookAtCamera, showGroundShadow, pose
    } = opts;
    const isSeated = pose === 'seated';

    const isFemale = character.gender ? character.gender === 'female' : FEMALE_VOICES.has(character.voice);
    const outfitSpec = resolveCustomOutfit(character);
    const outfit = outfitSpec.outfit;
    const isSleeveless = outfitSpec.isSleeveless;
    const isShortSleeve = outfitSpec.isShortSleeve;
    const hairSpec = resolveCustomHair(character, isFemale);
    const hairStyle = hairSpec.hairStyle;
    const facewear = resolveCustomFacewear(character);

    // Calm, natural human breathing (slow 0.28Hz subtle chest lift — ZERO robotic spring bouncing!)
    const breath = Math.sin(elapsed * 1.7 + charSeed * 2.1) * 1.3 * scale;

    // Smooth conversational gesture transition (eases in/out naturally over 0.45s instead of waving!)
    const speakBlend = isSpeaking ? easeInOutCubic(Math.min(1, localTime / 0.45)) : 0;
    const microShift = Math.sin(elapsed * 1.15 + charSeed) * 2.2 * scale;

    // Gentle speech-energy-driven head emphasis nod (natural & subtle, NOT metronomic rocking!)
    const nod = isSpeaking
      ? (voiceEnergy * 0.045 + Math.sin(elapsed * 1.5 + charSeed) * 0.015)
      : Math.sin(elapsed * 0.85 + charSeed) * 0.014;

    // Natural eye blink every ~4.2 seconds (quick 120ms close)
    const blinkCycle = (elapsed + charSeed * 2.3) % 4.4;
    const isBlinking = blinkCycle > 4.28;

    const skin = character.skin || '#eac09d';
    const skinShadow = shadeHex(skin, -22);
    const shirt = outfitSpec.outfitColorOverride || character.shirt || '#6366f1';
    const shirtDark = shadeHex(shirt, -26);
    const shirtLight = shadeHex(shirt, 28);
    const innerTee = '#f8fafc';
    const hair = hairSpec.hairColorOverride || character.hair || '#261c17';
    const hairHighlight = shadeHex(hair, 28);

    // Real human proportions (broad realistic shoulders, tapered waist, proportional head)
    const shoulderW = (isFemale ? 72 : 84) * scale;
    const waistW = (isFemale ? 50 : 62) * scale;
    const armWidth = (isFemale ? 22 : 26) * scale;

    ctx.save();
    ctx.translate(x, y);
    if (facing < 0) ctx.scale(-1, 1);

    // Subtle soft aura behind active speaker
    if (isSpeaking) {
      const halo = ctx.createRadialGradient(0, -72 * scale, 12, 0, -72 * scale, 135 * scale);
      halo.addColorStop(0, rgba(shirt, 0.22));
      halo.addColorStop(1, rgba(shirt, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -72 * scale, 135 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- 1. BACK ARM (Articulated Shoulder -> Elbow -> Forearm) ----
    ctx.save();
    ctx.translate(0, breath * 0.6);
    const backShX = -shoulderW + 8 * scale;
    const backShY = 20 * scale;
    const backElbX = backShX - 14 * scale;
    const backElbY = 86 * scale;
    const backHandX = backElbX + 10 * scale;
    const backHandY = 142 * scale;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (isSleeveless) {
      ctx.strokeStyle = skinShadow;
      ctx.lineWidth = armWidth * 0.88;
      ctx.beginPath();
      ctx.moveTo(backShX, backShY);
      ctx.lineTo(backElbX, backElbY);
      ctx.lineTo(backHandX, backHandY);
      ctx.stroke();
    } else if (isShortSleeve) {
      // Bare skin lower arm + short sleeve cap
      ctx.strokeStyle = skinShadow;
      ctx.lineWidth = armWidth * 0.88;
      ctx.beginPath();
      ctx.moveTo(backShX, backShY);
      ctx.lineTo(backElbX, backElbY);
      ctx.lineTo(backHandX, backHandY);
      ctx.stroke();

      const slX = backShX + (backElbX - backShX) * 0.56;
      const slY = backShY + (backElbY - backShY) * 0.56;
      ctx.strokeStyle = outfit === 'labcoat' || outfit === 'chef' ? '#e2e8f0' : shirtDark;
      ctx.lineWidth = armWidth * 1.06;
      ctx.beginPath();
      ctx.moveTo(backShX, backShY);
      ctx.lineTo(slX, slY);
      ctx.stroke();
    } else {
      ctx.strokeStyle = outfit === 'varsity' || outfit === 'vest' ? '#e2e8f0' : outfit === 'labcoat' || outfit === 'chef' || outfit === 'spacesuit' ? '#e2e8f0' : outfit === 'wetsuit' ? (outfitSpec.secondaryColor || shirtDark) : shirtDark;
      ctx.lineWidth = armWidth * (outfit === 'puffer' || outfit === 'windbreaker' ? 1.14 : 1);
      ctx.beginPath();
      ctx.moveTo(backShX, backShY);
      ctx.lineTo(backElbX, backElbY);
      ctx.lineTo(backHandX, backHandY);
      ctx.stroke();
    }
    ctx.restore();

    // ---- 1b. NATURAL STANDING OR SEATED LEGS, CUSTOM BOTTOMS (SHORTS, TRUNKS, JEANS, JOGGERS, SKIRT) & SHOES ----
    {
      const bottomSpec = resolveCustomBottoms(character, outfit, shirt);
      const pantsColor = bottomSpec.bottomColor;
      const pantsBack = shadeHex(pantsColor, -22);
      const pantsKnee = shadeHex(pantsColor, 16);
      const shoeColor = bottomSpec.isSkiPants ? '#0f172a' : bottomSpec.isSwim ? '#334155' : (outfit === 'blazer' || outfit === 'suit' || bottomSpec.bottomType === 'slacks' ? '#1c1917' : '#f8fafc');
      const shoeTrim = bottomSpec.isSkiPants ? '#38bdf8' : bottomSpec.isSwim ? '#0ea5e9' : (outfit === 'blazer' || outfit === 'suit' || bottomSpec.bottomType === 'slacks' ? '#44403c' : '#cbd5e1');

      const hipY = 158 * scale;
      const hipHalf = waistW * 1.04;

      if (isSeated) {
        // ---- SEATED POSE: Hips resting on bench/sofa, bent knees extending forward, calves & shoes planted on floor! ----
        const seatLineY = 166 * scale;
        const footY = 308 * scale;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        ctx.beginPath();
        ctx.ellipse(2 * scale, seatLineY + 6 * scale, hipHalf * 1.18, 9 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        const kneeY = 194 * scale;
        const lKneeX = lookAtCamera ? -30 * scale : -16 * scale;
        const rKneeX = lookAtCamera ? 30 * scale : 38 * scale;
        const lAnkleX = lookAtCamera ? -28 * scale : -10 * scale;
        const rAnkleX = lookAtCamera ? 28 * scale : 34 * scale;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.beginPath();
        ctx.ellipse(lAnkleX + 4 * scale, footY + 2 * scale, 24 * scale, 6.5 * scale, 0, 0, Math.PI * 2);
        ctx.ellipse(rAnkleX + 6 * scale, footY + 2 * scale, 24 * scale, 6.5 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        const showBareShins = bottomSpec.isShort || bottomSpec.isSkirt;
        const thighW = (isFemale ? 27 : 31) * scale;
        const shinW = (isFemale ? 21 : 24) * scale;

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Seated back/left leg
        if (showBareShins) {
          ctx.strokeStyle = skinShadow;
          ctx.lineWidth = shinW;
          ctx.beginPath();
          ctx.moveTo(lKneeX, kneeY - 2 * scale);
          ctx.lineTo(lAnkleX, footY - 12 * scale);
          ctx.stroke();

          if (!bottomSpec.isSkirt) {
            ctx.strokeStyle = pantsBack;
            ctx.lineWidth = thighW * 1.06;
            ctx.beginPath();
            ctx.moveTo(-hipHalf * 0.52, hipY + 8 * scale);
            ctx.quadraticCurveTo(lKneeX * 0.8, hipY + 14 * scale, lKneeX * 0.88, kneeY - 4 * scale);
            ctx.stroke();
          }
        } else {
          ctx.strokeStyle = pantsBack;
          ctx.lineWidth = thighW;
          ctx.beginPath();
          ctx.moveTo(-hipHalf * 0.52, hipY + 8 * scale);
          ctx.quadraticCurveTo(lKneeX * 0.8, hipY + 14 * scale, lKneeX, kneeY);
          ctx.lineTo(lAnkleX, footY - 12 * scale);
          ctx.stroke();
        }

        // Left/back shoe
        ctx.fillStyle = shadeHex(shoeColor, -12);
        roundRect(ctx, lAnkleX - 18 * scale, footY - 15 * scale, 42 * scale, 16 * scale, 7 * scale);
        ctx.fill();
        ctx.fillStyle = shoeTrim;
        roundRect(ctx, lAnkleX - 18 * scale, footY - 3 * scale, 42 * scale, 4.5 * scale, 2 * scale);
        ctx.fill();

        // Seated front/right leg
        if (showBareShins) {
          ctx.strokeStyle = skin;
          ctx.lineWidth = shinW;
          ctx.beginPath();
          ctx.moveTo(rKneeX, kneeY - 2 * scale);
          ctx.lineTo(rAnkleX, footY - 11 * scale);
          ctx.stroke();

          if (!bottomSpec.isSkirt) {
            ctx.strokeStyle = pantsColor;
            ctx.lineWidth = thighW * 1.08;
            ctx.beginPath();
            ctx.moveTo(hipHalf * 0.45, hipY + 8 * scale);
            ctx.quadraticCurveTo(rKneeX * 0.78, hipY + 14 * scale, rKneeX * 0.86, kneeY - 4 * scale);
            ctx.stroke();
          }
        } else {
          ctx.strokeStyle = pantsColor;
          ctx.lineWidth = thighW + 1 * scale;
          ctx.beginPath();
          ctx.moveTo(hipHalf * 0.45, hipY + 8 * scale);
          ctx.quadraticCurveTo(rKneeX * 0.78, hipY + 14 * scale, rKneeX, kneeY);
          ctx.lineTo(rAnkleX, footY - 11 * scale);
          ctx.stroke();
        }

        // Pelvis / lap union (or draped seated skirt!)
        if (bottomSpec.isSkirt) {
          ctx.fillStyle = pantsColor;
          ctx.beginPath();
          ctx.moveTo(-hipHalf, hipY);
          ctx.lineTo(hipHalf, hipY);
          ctx.lineTo(rKneeX + 12 * scale, kneeY + 8 * scale);
          ctx.quadraticCurveTo(0, kneeY + 16 * scale, lKneeX - 12 * scale, kneeY + 8 * scale);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = pantsColor;
          roundRect(ctx, -hipHalf, hipY - 2 * scale, hipHalf * 2, 30 * scale, 12 * scale);
          ctx.fill();
        }

        // Shorts details (athletic side stripe, swim-trunk contrast trim, cargo pocket)
        if (bottomSpec.isAthletic) {
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 3 * scale;
          ctx.beginPath();
          ctx.moveTo(hipHalf * 0.7, hipY + 12 * scale);
          ctx.lineTo(rKneeX * 0.82, kneeY - 12 * scale);
          ctx.stroke();
        } else if (bottomSpec.isSwim) {
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 3.5 * scale;
          ctx.beginPath();
          ctx.moveTo(rKneeX * 0.72, kneeY - 14 * scale);
          ctx.lineTo(rKneeX * 0.94, kneeY + 3 * scale);
          ctx.stroke();
        } else if (bottomSpec.isCargo) {
          ctx.fillStyle = pantsBack;
          roundRect(ctx, rKneeX * 0.42, hipY + 12 * scale, 14 * scale, 13 * scale, 2.5 * scale);
          ctx.fill();
        } else if (bottomSpec.isSkiPants) {
          // Insulated winter ski-pant snow gaiter cuffs + buckle straps over ski boots!
          ctx.fillStyle = pantsBack;
          roundRect(ctx, lAnkleX - 15 * scale, footY - 26 * scale, 30 * scale, 14 * scale, 4 * scale); ctx.fill();
          roundRect(ctx, rAnkleX - 15 * scale, footY - 25 * scale, 30 * scale, 14 * scale, 4 * scale); ctx.fill();
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(lAnkleX - 10 * scale, footY - 12 * scale, 22 * scale, 3 * scale);
          ctx.fillRect(rAnkleX - 8 * scale, footY - 11 * scale, 24 * scale, 3 * scale);
        } else if (bottomSpec.isJoggers) {
          ctx.fillStyle = pantsBack;
          roundRect(ctx, lAnkleX - 11 * scale, footY - 22 * scale, 22 * scale, 9 * scale, 3 * scale); ctx.fill();
          roundRect(ctx, rAnkleX - 11 * scale, footY - 21 * scale, 22 * scale, 9 * scale, 3 * scale); ctx.fill();
        }

        // Foreshortened knee highlights & crease shadows (bare skin knees on shorts/skirt, fabric on pants!)
        [lKneeX, rKneeX].forEach((kx, idx) => {
          ctx.fillStyle = showBareShins
            ? (idx === 0 ? skinShadow : skin)
            : (idx === 0 ? shadeHex(pantsBack, 16) : pantsKnee);
          ctx.beginPath();
          ctx.ellipse(kx, kneeY - 2 * scale, (showBareShins ? 11 : 13) * scale, (showBareShins ? 9 : 10) * scale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
          ctx.lineWidth = 2 * scale;
          ctx.beginPath();
          ctx.arc(kx, kneeY + 4 * scale, 10.5 * scale, Math.PI * 0.15, Math.PI * 0.85);
          ctx.stroke();
        });

        // Right/front shoe
        ctx.fillStyle = shoeColor;
        roundRect(ctx, rAnkleX - 16 * scale, footY - 14 * scale, 45 * scale, 17 * scale, 7.5 * scale);
        ctx.fill();
        ctx.fillStyle = shoeTrim;
        roundRect(ctx, rAnkleX - 16 * scale, footY - 3 * scale, 45 * scale, 5 * scale, 2 * scale);
        ctx.fill();

        // Waistband / belt / drawstring right at shirt hem
        if (bottomSpec.isAthletic || bottomSpec.isSwim || bottomSpec.isJoggers) {
          ctx.fillStyle = pantsBack;
          ctx.fillRect(-waistW, 160 * scale, waistW * 2, 7 * scale);
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 2 * scale;
          ctx.beginPath(); ctx.moveTo(-4 * scale, 165 * scale); ctx.lineTo(-7 * scale, 180 * scale); ctx.moveTo(4 * scale, 165 * scale); ctx.lineTo(7 * scale, 180 * scale); ctx.stroke();
        } else {
          ctx.fillStyle = '#1e1b18';
          ctx.fillRect(-waistW, 160 * scale, waistW * 2, 7 * scale);
          ctx.fillStyle = '#cbd5e1';
          roundRect(ctx, -6 * scale, 161 * scale, 12 * scale, 5 * scale, 1.5 * scale);
          ctx.fill();
        }
      } else {
        // ---- STANDING POSE: Full anatomical standing legs, custom shorts/pants/skirt, belt & shoes ----
        const footY = 336 * scale;
        const showBareLegs = bottomSpec.isShort || bottomSpec.isSkirt;
        const hemY = 236 * scale;

        if (showGroundShadow) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
          ctx.beginPath();
          ctx.ellipse(2 * scale, footY + 3 * scale, hipHalf * 1.08, 11 * scale, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        if (showBareLegs) {
          // Bare lower back leg (calf & knee)
          ctx.fillStyle = skinShadow;
          ctx.beginPath();
          ctx.moveTo(-hipHalf * 0.82, hemY - 12 * scale);
          ctx.lineTo(-10 * scale, hemY - 12 * scale);
          ctx.bezierCurveTo(-12 * scale, 272 * scale, -14 * scale, 300 * scale, -16 * scale, footY - 12 * scale);
          ctx.lineTo(-38 * scale, footY - 12 * scale);
          ctx.bezierCurveTo(-41 * scale, 296 * scale, -hipHalf * 0.86, 266 * scale, -hipHalf * 0.82, hemY - 12 * scale);
          ctx.closePath();
          ctx.fill();
        } else {
          // Full back pant leg
          ctx.fillStyle = pantsBack;
          ctx.beginPath();
          ctx.moveTo(-hipHalf + 2 * scale, hipY);
          ctx.lineTo(-4 * scale, hipY);
          ctx.bezierCurveTo(-6 * scale, 224 * scale, -12 * scale, 276 * scale, -14 * scale, footY - 12 * scale);
          ctx.lineTo(-42 * scale, footY - 12 * scale);
          ctx.bezierCurveTo(-46 * scale, 276 * scale, -hipHalf - 2 * scale, 224 * scale, -hipHalf + 2 * scale, hipY);
          ctx.closePath();
          ctx.fill();
        }

        // Back shoe
        ctx.fillStyle = shadeHex(shoeColor, -14);
        roundRect(ctx, -45 * scale, footY - 16 * scale, 44 * scale, 16 * scale, 7 * scale);
        ctx.fill();
        ctx.fillStyle = shoeTrim;
        ctx.fillRect(-45 * scale, footY - 4 * scale, 44 * scale, 4 * scale);

        if (showBareLegs) {
          // Bare lower front leg (calf & knee)
          ctx.fillStyle = skin;
          ctx.beginPath();
          ctx.moveTo(8 * scale, hemY - 12 * scale);
          ctx.lineTo(hipHalf * 0.88, hemY - 12 * scale);
          ctx.bezierCurveTo(hipHalf * 0.9, 268 * scale, 44 * scale, 298 * scale, 40 * scale, footY - 10 * scale);
          ctx.lineTo(18 * scale, footY - 10 * scale);
          ctx.bezierCurveTo(15 * scale, 296 * scale, 10 * scale, 268 * scale, 8 * scale, hemY - 12 * scale);
          ctx.closePath();
          ctx.fill();

          // Subtle knee contour lines
          ctx.strokeStyle = rgba(skinShadow, 0.45);
          ctx.lineWidth = 1.8 * scale;
          ctx.beginPath();
          ctx.arc(-25 * scale, 250 * scale, 6 * scale, 0.2, Math.PI - 0.2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(28 * scale, 250 * scale, 6.5 * scale, 0.2, Math.PI - 0.2);
          ctx.stroke();

          if (bottomSpec.isSkirt) {
            // Flared A-line / pleated skirt
            ctx.fillStyle = pantsColor;
            ctx.beginPath();
            ctx.moveTo(-hipHalf, hipY);
            ctx.lineTo(hipHalf, hipY);
            ctx.lineTo(hipHalf + 18 * scale, hemY + 2 * scale);
            ctx.quadraticCurveTo(0, hemY + 12 * scale, -hipHalf - 18 * scale, hemY + 2 * scale);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = pantsBack;
            ctx.lineWidth = 2 * scale;
            [-24, 0, 24].forEach((px) => {
              ctx.beginPath(); ctx.moveTo(px * 0.6 * scale, hipY + 14 * scale); ctx.lineTo(px * scale, hemY + 4 * scale); ctx.stroke();
            });
          } else {
            // Back shorts leg
            ctx.fillStyle = pantsBack;
            ctx.beginPath();
            ctx.moveTo(-hipHalf + 1 * scale, hipY);
            ctx.lineTo(-2 * scale, hipY);
            ctx.lineTo(-6 * scale, hemY);
            ctx.lineTo(-hipHalf - 4 * scale, hemY);
            ctx.closePath();
            ctx.fill();
            // Front shorts leg
            ctx.fillStyle = pantsColor;
            ctx.beginPath();
            ctx.moveTo(-6 * scale, hipY);
            ctx.lineTo(hipHalf - 1 * scale, hipY);
            ctx.lineTo(hipHalf + 6 * scale, hemY + 2 * scale);
            ctx.lineTo(3 * scale, hemY + 2 * scale);
            ctx.closePath();
            ctx.fill();
            // Hip / pelvis union
            ctx.fillRect(-hipHalf + 1 * scale, hipY, hipHalf * 2 - 2 * scale, 34 * scale);
            // Shorts cuff hem stitch lines
            ctx.strokeStyle = pantsBack;
            ctx.lineWidth = 2 * scale;
            ctx.beginPath();
            ctx.moveTo(4 * scale, hemY - 3 * scale); ctx.lineTo(hipHalf + 5 * scale, hemY - 3 * scale);
            ctx.stroke();

            if (bottomSpec.isAthletic) {
              ctx.fillStyle = '#f8fafc';
              ctx.fillRect(hipHalf - 5 * scale, hipY + 10 * scale, 6 * scale, hemY - hipY - 12 * scale);
            } else if (bottomSpec.isSwim) {
              ctx.fillStyle = '#fef08a';
              ctx.fillRect(4 * scale, hemY - 10 * scale, hipHalf + 1 * scale, 7 * scale);
            } else if (bottomSpec.isCargo) {
              ctx.fillStyle = pantsBack;
              roundRect(ctx, hipHalf * 0.42, hipY + 34 * scale, 18 * scale, 22 * scale, 3 * scale);
              ctx.fill();
            }
          }
        } else {
          // Front pant leg
          ctx.fillStyle = pantsColor;
          ctx.beginPath();
          ctx.moveTo(-6 * scale, hipY);
          ctx.lineTo(hipHalf - 2 * scale, hipY);
          ctx.bezierCurveTo(hipHalf + 3 * scale, 226 * scale, 48 * scale, 278 * scale, 44 * scale, footY - 10 * scale);
          ctx.lineTo(14 * scale, footY - 10 * scale);
          ctx.bezierCurveTo(10 * scale, 278 * scale, 2 * scale, 226 * scale, -6 * scale, hipY);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = pantsColor;
          ctx.fillRect(-hipHalf + 2 * scale, hipY, hipHalf * 2 - 4 * scale, 32 * scale);
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
          ctx.lineWidth = 2 * scale;
          ctx.beginPath();
          ctx.moveTo(2 * scale, hipY + 26 * scale);
          ctx.quadraticCurveTo(4 * scale, hipY + 56 * scale, 10 * scale, hipY + 84 * scale);
          ctx.stroke();

          if (bottomSpec.isSkiPants) {
            // Insulated snow-pant knee seams & wide boot gaiters
            ctx.strokeStyle = pantsBack; ctx.lineWidth = 2.5 * scale;
            ctx.beginPath(); ctx.moveTo(-42 * scale, 246 * scale); ctx.lineTo(-10 * scale, 246 * scale); ctx.moveTo(10 * scale, 246 * scale); ctx.lineTo(44 * scale, 246 * scale); ctx.stroke();
            ctx.fillStyle = pantsBack;
            roundRect(ctx, -45 * scale, footY - 24 * scale, 34 * scale, 12 * scale, 3 * scale); ctx.fill();
            roundRect(ctx, 11 * scale, footY - 22 * scale, 36 * scale, 12 * scale, 3 * scale); ctx.fill();
          } else if (bottomSpec.isJoggers) {
            ctx.fillStyle = pantsBack;
            roundRect(ctx, -43 * scale, footY - 22 * scale, 30 * scale, 10 * scale, 3 * scale); ctx.fill();
            roundRect(ctx, 13 * scale, footY - 20 * scale, 32 * scale, 10 * scale, 3 * scale); ctx.fill();
          }
        }

        // Front shoe with crisp midsole
        ctx.fillStyle = shoeColor;
        roundRect(ctx, 11 * scale, footY - 14 * scale, 48 * scale, 17 * scale, 7.5 * scale);
        ctx.fill();
        ctx.fillStyle = shoeTrim;
        roundRect(ctx, 11 * scale, footY - 3 * scale, 48 * scale, 5 * scale, 2 * scale);
        ctx.fill();

        // Waist belt or athletic drawstring right at shirt hem
        if (bottomSpec.isAthletic || bottomSpec.isSwim || bottomSpec.isJoggers) {
          ctx.fillStyle = pantsBack;
          ctx.fillRect(-waistW, 162 * scale, waistW * 2, 7 * scale);
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 2 * scale;
          ctx.beginPath(); ctx.moveTo(-4 * scale, 167 * scale); ctx.lineTo(-7 * scale, 184 * scale); ctx.moveTo(4 * scale, 167 * scale); ctx.lineTo(7 * scale, 184 * scale); ctx.stroke();
        } else {
          ctx.fillStyle = '#1e1b18';
          ctx.fillRect(-waistW, 162 * scale, waistW * 2, 7 * scale);
          ctx.fillStyle = '#cbd5e1';
          roundRect(ctx, -6 * scale, 163 * scale, 12 * scale, 5 * scale, 1.5 * scale);
          ctx.fill();
        }
      }
    }

    // ---- 2. NATURAL ANATOMICAL TORSO + CUSTOM OUTFIT ----
    ctx.save();
    ctx.translate(0, breath);

    // Outer torso silhouette (curved shoulders & natural waist taper)
    ctx.beginPath();
    ctx.moveTo(-22 * scale, 2 * scale);
    ctx.bezierCurveTo(-50 * scale, 6 * scale, -shoulderW, 14 * scale, -shoulderW, 38 * scale);
    ctx.bezierCurveTo(-shoulderW, 82 * scale, -waistW - 4 * scale, 120 * scale, -waistW, 168 * scale);
    ctx.lineTo(waistW, 168 * scale);
    ctx.bezierCurveTo(waistW + 4 * scale, 120 * scale, shoulderW, 82 * scale, shoulderW, 38 * scale);
    ctx.bezierCurveTo(shoulderW, 14 * scale, 50 * scale, 6 * scale, 22 * scale, 2 * scale);
    ctx.closePath();
    ctx.fillStyle = shirt;
    ctx.fill();

    // Outfit-specific tailoring & details clipped cleanly to torso
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.13)';
    ctx.fillRect(-shoulderW, 0, shoulderW * 0.42, 175 * scale);

    if (outfit === 'hoodie') {
      // Cozy hoodie hood rim + drawstrings + kangaroo pocket seam
      ctx.fillStyle = shirtDark;
      ctx.beginPath();
      ctx.ellipse(0, 12 * scale, 34 * scale, 18 * scale, 0, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 2.6 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10 * scale, 20 * scale);
      ctx.quadraticCurveTo(-12 * scale, 48 * scale, -9 * scale, 72 * scale);
      ctx.moveTo(10 * scale, 20 * scale);
      ctx.quadraticCurveTo(12 * scale, 48 * scale, 9 * scale, 72 * scale);
      ctx.stroke();
      // Subtle front kangaroo pocket arch
      ctx.strokeStyle = rgba(shirtDark, 0.7);
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(-36 * scale, 134 * scale);
      ctx.quadraticCurveTo(0, 122 * scale, 36 * scale, 134 * scale);
      ctx.stroke();
    } else if (outfit === 'blazer') {
      // Crisp white inner dress shirt V-opening
      ctx.beginPath();
      ctx.moveTo(-24 * scale, 0);
      ctx.lineTo(24 * scale, 0);
      ctx.lineTo(0, 92 * scale);
      ctx.closePath();
      ctx.fillStyle = innerTee;
      ctx.fill();
      // Tailored blazer lapels
      ctx.fillStyle = shirtDark;
      ctx.beginPath();
      ctx.moveTo(-24 * scale, 2 * scale);
      ctx.lineTo(-34 * scale, 42 * scale);
      ctx.lineTo(-22 * scale, 52 * scale);
      ctx.lineTo(-28 * scale, 58 * scale);
      ctx.lineTo(0, 96 * scale);
      ctx.lineTo(-16 * scale, 28 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(24 * scale, 2 * scale);
      ctx.lineTo(34 * scale, 42 * scale);
      ctx.lineTo(22 * scale, 52 * scale);
      ctx.lineTo(28 * scale, 58 * scale);
      ctx.lineTo(0, 96 * scale);
      ctx.lineTo(16 * scale, 28 * scale);
      ctx.closePath();
      ctx.fill();
      // Subtle lapel button + chest pocket square
      ctx.fillStyle = shirtDark;
      ctx.beginPath();
      ctx.arc(0, 114 * scale, 4 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(24 * scale, 52 * scale, 17 * scale, 4.5 * scale);
    } else if (outfit === 'sweater') {
      // Cozy crewneck sweater with ribbed collar & tasteful horizontal chest stripe
      ctx.fillStyle = rgba(shirtLight, 0.34);
      ctx.fillRect(-shoulderW, 44 * scale, shoulderW * 2, 16 * scale);
      ctx.fillStyle = rgba(shirtDark, 0.25);
      ctx.fillRect(-shoulderW, 64 * scale, shoulderW * 2, 7 * scale);
      ctx.strokeStyle = shirtDark;
      ctx.lineWidth = 6 * scale;
      ctx.beginPath();
      ctx.ellipse(0, 4 * scale, 23 * scale, 15 * scale, 0, 0.1, Math.PI - 0.1);
      ctx.stroke();
    } else if (outfit === 'polo') {
      // Collared polo with 2-button placket
      ctx.fillStyle = shirtDark;
      ctx.fillRect(-5 * scale, 16 * scale, 10 * scale, 38 * scale);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 28 * scale, 2.3 * scale, 0, Math.PI * 2);
      ctx.arc(0, 43 * scale, 2.3 * scale, 0, Math.PI * 2);
      ctx.fill();
      // Folded polo collar wings
      ctx.fillStyle = shirtLight;
      ctx.beginPath();
      ctx.moveTo(-22 * scale, 3 * scale);
      ctx.lineTo(-4 * scale, 24 * scale);
      ctx.lineTo(-28 * scale, 22 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(22 * scale, 3 * scale);
      ctx.lineTo(4 * scale, 24 * scale);
      ctx.lineTo(28 * scale, 22 * scale);
      ctx.closePath();
      ctx.fill();
    } else if (outfit === 'windbreaker') {
      // Ski Windbreaker / Anorak / Technical Shell: bold retro color-block chevron + standing zip collar + chest zip pocket!
      const secCol = outfitSpec.secondaryColor || shadeHex(shirt, 44);
      const triCol = '#f8fafc';
      // Upper shoulder color-block yoke
      ctx.fillStyle = shirtDark;
      ctx.fillRect(-shoulderW, 0, shoulderW * 2, 46 * scale);
      // Bold athletic V-chevron panel across chest
      ctx.fillStyle = secCol;
      ctx.beginPath();
      ctx.moveTo(-shoulderW, 38 * scale);
      ctx.lineTo(0, 78 * scale);
      ctx.lineTo(shoulderW, 38 * scale);
      ctx.lineTo(shoulderW, 64 * scale);
      ctx.lineTo(0, 104 * scale);
      ctx.lineTo(-shoulderW, 64 * scale);
      ctx.closePath();
      ctx.fill();
      // Crisp white reflective ski piping stripe along chevron edge
      ctx.strokeStyle = triCol;
      ctx.lineWidth = 4 * scale;
      ctx.beginPath();
      ctx.moveTo(-shoulderW, 64 * scale);
      ctx.lineTo(0, 104 * scale);
      ctx.lineTo(shoulderW, 64 * scale);
      ctx.stroke();
      // Center waterproof zipper + pull tab
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath(); ctx.moveTo(0, 2 * scale); ctx.lineTo(0, 168 * scale); ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      roundRect(ctx, -3.5 * scale, 16 * scale, 7 * scale, 11 * scale, 2 * scale); ctx.fill();
      // Subtle angled side handwarmer zip pockets
      ctx.strokeStyle = rgba('#0f172a', 0.45);
      ctx.lineWidth = 2.4 * scale;
      ctx.beginPath();
      ctx.moveTo(-42 * scale, 126 * scale); ctx.lineTo(-22 * scale, 146 * scale);
      ctx.moveTo(42 * scale, 126 * scale); ctx.lineTo(22 * scale, 146 * scale);
      ctx.stroke();
    } else if (outfit === 'vest') {
      // Quilted Puffer / Utility Vest layered over crisp long-sleeve shirt
      ctx.strokeStyle = shirtDark;
      ctx.lineWidth = 2.6 * scale;
      for (let vy = 32 * scale; vy < 160 * scale; vy += 28 * scale) {
        ctx.beginPath(); ctx.moveTo(-shoulderW, vy); ctx.lineTo(shoulderW, vy); ctx.stroke();
      }
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath(); ctx.moveTo(0, 6 * scale); ctx.lineTo(0, 168 * scale); ctx.stroke();
    } else if (outfit === 'buttonup') {
      // Crisp Button-Up Dress Shirt / Oxford
      ctx.fillStyle = shirtDark;
      ctx.fillRect(-3.5 * scale, 16 * scale, 7 * scale, 154 * scale);
      ctx.fillStyle = '#f8fafc';
      [34, 60, 86, 112, 138].forEach((by) => { ctx.beginPath(); ctx.arc(0, by * scale, 2.3 * scale, 0, Math.PI * 2); ctx.fill(); });
      ctx.fillStyle = shirtLight;
      ctx.beginPath(); ctx.moveTo(-22 * scale, 2 * scale); ctx.lineTo(-4 * scale, 26 * scale); ctx.lineTo(-28 * scale, 20 * scale); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(22 * scale, 2 * scale); ctx.lineTo(4 * scale, 26 * scale); ctx.lineTo(28 * scale, 20 * scale); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = shirtDark; ctx.lineWidth = 1.8 * scale;
      roundRect(ctx, 20 * scale, 48 * scale, 18 * scale, 20 * scale, 3 * scale); ctx.stroke();
    } else if (outfit === 'cardigan') {
      // Open Knit Cardigan / Overcoat over crisp tee
      ctx.fillStyle = innerTee;
      ctx.beginPath(); ctx.moveTo(-22 * scale, 0); ctx.lineTo(22 * scale, 0); ctx.lineTo(14 * scale, 168 * scale); ctx.lineTo(-14 * scale, 168 * scale); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = shirtDark; ctx.lineWidth = 5 * scale;
      ctx.beginPath(); ctx.moveTo(-21 * scale, 2 * scale); ctx.lineTo(-14 * scale, 168 * scale); ctx.moveTo(21 * scale, 2 * scale); ctx.lineTo(14 * scale, 168 * scale); ctx.stroke();
      ctx.fillStyle = '#78350f';
      [54, 86, 118].forEach((by) => { ctx.beginPath(); ctx.arc(20 * scale, by * scale, 3.2 * scale, 0, Math.PI * 2); ctx.fill(); });
    } else if (outfit === 'camo') {
      // Layered Organic Camo Pattern + Utility Chest Pockets
      const camoCols = ['#3f6212', '#14532d', '#713f12', '#a89070'];
      [[-36, 28, 28, 16], [18, 42, 32, 18], [-18, 86, 36, 20], [26, 118, 30, 18], [-32, 140, 28, 16], [4, 22, 24, 14]].forEach(([cx, cy, rx, ry], i) => {
        ctx.fillStyle = camoCols[i % camoCols.length];
        ctx.beginPath(); ctx.ellipse(cx * scale, cy * scale, rx * scale, ry * scale, 0.3 * i, 0, Math.PI * 2); ctx.fill();
      });
    } else if (outfit === 'tiedye') {
      // Vibrant Radial Tie-Dye Swirls
      [[-24, 52, '#ec4899'], [26, 72, '#38bdf8'], [-8, 122, '#facc15'], [20, 140, '#a855f7']].forEach(([tx, ty, tc]) => {
        const tg = ctx.createRadialGradient(tx * scale, ty * scale, 2, tx * scale, ty * scale, 44 * scale);
        tg.addColorStop(0, tc); tg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = tg;
        ctx.fillRect(-shoulderW, 0, shoulderW * 2, 172 * scale);
      });
    } else if (outfit === 'wetsuit') {
      // Fitted Surf Rash Guard / Wetsuit with contrasting raglan stripe
      ctx.fillStyle = outfitSpec.secondaryColor || '#38bdf8';
      ctx.fillRect(-shoulderW, 56 * scale, shoulderW * 2, 14 * scale);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-shoulderW, 72 * scale, shoulderW * 2, 5 * scale);
    } else if (outfit === 'spacesuit') {
      // Astronaut Spacesuit with harness straps & mission chest console
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(-shoulderW, 0, shoulderW * 2, 172 * scale);
      ctx.fillStyle = '#334155';
      ctx.fillRect(-34 * scale, 0, 11 * scale, 172 * scale);
      ctx.fillRect(23 * scale, 0, 11 * scale, 172 * scale);
      roundRect(ctx, -22 * scale, 52 * scale, 44 * scale, 34 * scale, 5 * scale);
      ctx.fillStyle = '#1e293b'; ctx.fill();
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(-14 * scale, 60 * scale, 14 * scale, 7 * scale);
      ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(10 * scale, 64 * scale, 4 * scale, 0, Math.PI * 2); ctx.fill();
    } else if (outfit === 'puffer') {
      // Ski / Puffer Jacket: quilted horizontal baffles + center zip + high zip collar!
      ctx.strokeStyle = shirtDark;
      ctx.lineWidth = 3 * scale;
      for (let py = 30 * scale; py < 164 * scale; py += 26 * scale) {
        ctx.beginPath();
        ctx.moveTo(-shoulderW, py);
        ctx.quadraticCurveTo(0, py + 4 * scale, shoulderW, py);
        ctx.stroke();
      }
      ctx.fillStyle = rgba('#ffffff', 0.14);
      for (let py = 20 * scale; py < 154 * scale; py += 26 * scale) {
        ctx.fillRect(-shoulderW, py, shoulderW * 2, 5 * scale);
      }
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath(); ctx.moveTo(0, 6 * scale); ctx.lineTo(0, 168 * scale); ctx.stroke();
      ctx.fillStyle = shirtDark;
      roundRect(ctx, -26 * scale, -4 * scale, 52 * scale, 22 * scale, 8 * scale);
      ctx.fill();
    } else if (outfit === 'suit') {
      // Formal Suit & Tie (crisp white shirt, sharp dark lapels, silk necktie!)
      ctx.beginPath();
      ctx.moveTo(-25 * scale, 0); ctx.lineTo(25 * scale, 0); ctx.lineTo(0, 96 * scale); ctx.closePath();
      ctx.fillStyle = innerTee;
      ctx.fill();
      // Silk necktie
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-5 * scale, 10 * scale); ctx.lineTo(5 * scale, 10 * scale);
      ctx.lineTo(8 * scale, 78 * scale); ctx.lineTo(0, 94 * scale); ctx.lineTo(-8 * scale, 78 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#991b1b';
      roundRect(ctx, -6 * scale, 6 * scale, 12 * scale, 10 * scale, 3 * scale); ctx.fill();
      // Tailored suit lapels
      ctx.fillStyle = shirtDark;
      ctx.beginPath();
      ctx.moveTo(-25 * scale, 2 * scale); ctx.lineTo(-35 * scale, 46 * scale); ctx.lineTo(0, 98 * scale); ctx.lineTo(-15 * scale, 28 * scale); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(25 * scale, 2 * scale); ctx.lineTo(35 * scale, 46 * scale); ctx.lineTo(0, 98 * scale); ctx.lineTo(15 * scale, 28 * scale); ctx.closePath(); ctx.fill();
    } else if (outfit === 'flannel') {
      // Cozy Plaid / Flannel Shirt
      ctx.fillStyle = rgba(shirtDark, 0.55);
      for (let fx = -shoulderW; fx < shoulderW; fx += 24 * scale) ctx.fillRect(fx, 0, 10 * scale, 172 * scale);
      for (let fy = 12 * scale; fy < 172 * scale; fy += 24 * scale) ctx.fillRect(-shoulderW, fy, shoulderW * 2, 10 * scale);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.6 * scale;
      for (let fx = -shoulderW + 5 * scale; fx < shoulderW; fx += 24 * scale) {
        ctx.beginPath(); ctx.moveTo(fx, 0); ctx.lineTo(fx, 172 * scale); ctx.stroke();
      }
      // Button placket + collar
      ctx.fillStyle = shirtDark;
      ctx.fillRect(-4 * scale, 14 * scale, 8 * scale, 156 * scale);
      ctx.fillStyle = '#f8fafc';
      [34, 62, 90, 118].forEach((by) => { ctx.beginPath(); ctx.arc(0, by * scale, 2.2 * scale, 0, Math.PI * 2); ctx.fill(); });
    } else if (outfit === 'leather') {
      // Asymmetric Moto / Leather Jacket with silver zip & wide lapels
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.moveTo(-18 * scale, 0); ctx.lineTo(18 * scale, 0); ctx.lineTo(8 * scale, 64 * scale); ctx.lineTo(-10 * scale, 64 * scale); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shirtDark;
      ctx.beginPath(); ctx.moveTo(-20 * scale, 4 * scale); ctx.lineTo(-42 * scale, 42 * scale); ctx.lineTo(-12 * scale, 68 * scale); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(20 * scale, 4 * scale); ctx.lineTo(42 * scale, 42 * scale); ctx.lineTo(10 * scale, 68 * scale); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath(); ctx.moveTo(12 * scale, 62 * scale); ctx.lineTo(-8 * scale, 168 * scale); ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.arc(-34 * scale, 38 * scale, 3 * scale, 0, Math.PI * 2); ctx.arc(34 * scale, 38 * scale, 3 * scale, 0, Math.PI * 2); ctx.fill();
    } else if (outfit === 'jersey') {
      // Athletic Sports Jersey with contrast V-neck & bold chest number!
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 5 * scale;
      ctx.beginPath(); ctx.moveTo(-26 * scale, 4 * scale); ctx.lineTo(0, 34 * scale); ctx.lineTo(26 * scale, 4 * scale); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(-shoulderW, 8 * scale, 12 * scale, 160 * scale);
      ctx.fillRect(shoulderW - 12 * scale, 8 * scale, 12 * scale, 160 * scale);
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(38 * scale)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(outfitSpec.jerseyNum || '23', 0, 88 * scale);
    } else if (outfit === 'varsity') {
      // Varsity Letterman Jacket with center snap buttons & striped trim + chest patch
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-3.5 * scale, 18 * scale, 7 * scale, 150 * scale);
      ctx.fillStyle = shirtDark;
      [36, 62, 88, 114, 140].forEach((by) => { ctx.beginPath(); ctx.arc(0, by * scale, 2.8 * scale, 0, Math.PI * 2); ctx.fill(); });
      ctx.fillStyle = '#fef3c7';
      roundRect(ctx, 18 * scale, 44 * scale, 22 * scale, 24 * scale, 5 * scale); ctx.fill();
      ctx.fillStyle = shirtDark;
      ctx.font = `800 ${Math.round(15 * scale)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('A', 29 * scale, 57 * scale);
    } else if (outfit === 'turtleneck') {
      // Cozy ribbed turtleneck covering neck base
      ctx.fillStyle = shirtDark;
      roundRect(ctx, -20 * scale, -14 * scale, 40 * scale, 28 * scale, 6 * scale); ctx.fill();
      ctx.strokeStyle = rgba(shirtLight, 0.35);
      ctx.lineWidth = 2 * scale;
      for (let rx = -14 * scale; rx <= 14 * scale; rx += 7 * scale) {
        ctx.beginPath(); ctx.moveTo(rx, -10 * scale); ctx.lineTo(rx, 12 * scale); ctx.stroke();
      }
    } else if (outfit === 'tank' || outfit === 'dress') {
      // Scoop-neck sleeveless tank top / dress with bare shoulders
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.ellipse(0, 12 * scale, 26 * scale, 22 * scale, 0, 0, Math.PI); ctx.fill();
      ctx.fillRect(-shoulderW, 0, 20 * scale, 30 * scale);
      ctx.fillRect(shoulderW - 20 * scale, 0, 20 * scale, 30 * scale);
    } else if (outfit === 'chef') {
      // Crisp white double-breasted chef coat + apron straps
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-shoulderW, 0, shoulderW * 2, 172 * scale);
      ctx.fillStyle = '#1e293b';
      [-14, 14].forEach((bx) => {
        [44, 72, 100, 128].forEach((by) => { ctx.beginPath(); ctx.arc(bx * scale, by * scale, 3 * scale, 0, Math.PI * 2); ctx.fill(); });
      });
    } else if (outfit === 'labcoat') {
      // Crisp white doctor / lab coat over colored shirt + stethoscope!
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-shoulderW, 0, shoulderW * 2, 172 * scale);
      ctx.fillStyle = shirt;
      ctx.beginPath(); ctx.moveTo(-20 * scale, 0); ctx.lineTo(20 * scale, 0); ctx.lineTo(12 * scale, 168 * scale); ctx.lineTo(-12 * scale, 168 * scale); ctx.closePath(); ctx.fill();
      // Stethoscope tubing around neck
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 4 * scale;
      ctx.beginPath(); ctx.arc(0, 18 * scale, 28 * scale, 0.1, Math.PI - 0.1); ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath(); ctx.arc(24 * scale, 54 * scale, 7 * scale, 0, Math.PI * 2); ctx.fill();
    } else if (outfit === 'scrubs') {
      // Medical V-neck scrubs + chest pocket
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.moveTo(-20 * scale, 0); ctx.lineTo(20 * scale, 0); ctx.lineTo(0, 30 * scale); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = shirtDark;
      ctx.lineWidth = 4 * scale;
      ctx.beginPath(); ctx.moveTo(-20 * scale, 0); ctx.lineTo(0, 30 * scale); ctx.lineTo(20 * scale, 0); ctx.stroke();
      ctx.fillStyle = shirtDark;
      roundRect(ctx, 20 * scale, 50 * scale, 20 * scale, 22 * scale, 3 * scale); ctx.fill();
    } else if (outfit === 'overalls') {
      // Denim overalls over crisp white tee
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-shoulderW, 0, shoulderW * 2, 172 * scale);
      ctx.fillStyle = shirt;
      ctx.fillRect(-34 * scale, 10 * scale, 14 * scale, 56 * scale);
      ctx.fillRect(20 * scale, 10 * scale, 14 * scale, 56 * scale);
      roundRect(ctx, -40 * scale, 54 * scale, 80 * scale, 118 * scale, 6 * scale); ctx.fill();
      ctx.fillStyle = '#eab308';
      ctx.beginPath(); ctx.arc(-27 * scale, 62 * scale, 3.5 * scale, 0, Math.PI * 2); ctx.arc(27 * scale, 62 * scale, 3.5 * scale, 0, Math.PI * 2); ctx.fill();
    } else if (outfit === 'striped' || outfit === 'hawaiian') {
      if (outfit === 'striped') {
        ctx.fillStyle = '#f8fafc';
        for (let sy = 22 * scale; sy < 168 * scale; sy += 24 * scale) ctx.fillRect(-shoulderW, sy, shoulderW * 2, 10 * scale);
      } else {
        // Festive tropical Hawaiian shirt blossoms
        [[-28, 42], [24, 52], [-10, 96], [32, 118], [-34, 134]].forEach(([fx, fy]) => {
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.arc(fx * scale, fy * scale, 9 * scale, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fb7185';
          ctx.beginPath(); ctx.arc(fx * scale, fy * scale, 4 * scale, 0, Math.PI * 2); ctx.fill();
        });
      }
    } else if (outfit === 'tshirt') {
      // Clean casual t-shirt with stitched crew collar + subtle chest emblem
      ctx.strokeStyle = shirtDark;
      ctx.lineWidth = 4 * scale;
      ctx.beginPath();
      ctx.ellipse(0, 5 * scale, 21 * scale, 14 * scale, 0, 0.12, Math.PI - 0.12);
      ctx.stroke();
      ctx.fillStyle = rgba('#ffffff', 0.22);
      roundRect(ctx, 20 * scale, 48 * scale, 18 * scale, 18 * scale, 4 * scale);
      ctx.fill();
    } else {
      // Default: Layered Jacket & Inner Tee
      ctx.beginPath();
      ctx.moveTo(-19 * scale, 0);
      ctx.lineTo(19 * scale, 0);
      ctx.lineTo(14 * scale, 168 * scale);
      ctx.lineTo(-14 * scale, 168 * scale);
      ctx.closePath();
      ctx.fillStyle = isFemale ? innerTee : shirtLight;
      ctx.fill();

      ctx.strokeStyle = shirtDark;
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.moveTo(-20 * scale, 4 * scale);
      ctx.lineTo(-14 * scale, 168 * scale);
      ctx.moveTo(20 * scale, 4 * scale);
      ctx.lineTo(14 * scale, 168 * scale);
      ctx.stroke();
    }

    // Optional extra custom modifiers (stripes / zipper) when combined in custom outfit text
    if (outfitSpec.hasStripes && outfit !== 'striped' && outfit !== 'windbreaker' && outfit !== 'wetsuit') {
      ctx.fillStyle = rgba(outfitSpec.secondaryColor || '#ffffff', 0.35);
      for (let sy = 44 * scale; sy < 148 * scale; sy += 26 * scale) ctx.fillRect(-shoulderW, sy, shoulderW * 2, 8 * scale);
    }
    if (outfitSpec.hasZip && outfit !== 'windbreaker' && outfit !== 'puffer' && outfit !== 'vest' && outfit !== 'leather') {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.6 * scale;
      ctx.beginPath(); ctx.moveTo(0, 8 * scale); ctx.lineTo(0, 168 * scale); ctx.stroke();
    }

    // Collarbone / neckline skin reveal
    if (outfit !== 'blazer' && outfit !== 'suit' && outfit !== 'turtleneck' && outfit !== 'puffer' && outfit !== 'windbreaker' && outfit !== 'tank' && outfit !== 'dress' && outfit !== 'scrubs' && outfit !== 'wetsuit' && outfit !== 'spacesuit') {
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(0, 4 * scale, 18 * scale, 13 * scale, 0, 0, Math.PI);
      ctx.fill();
    }
    ctx.restore();

    // Extra collar wrap around neck (hoodie / windbreaker standing collar / turtleneck / puffer) drawn outside torso clip
    if (outfit === 'hoodie' || outfitSpec.hasHood) {
      ctx.strokeStyle = shirtDark;
      ctx.lineWidth = 6 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 2 * scale, 24 * scale, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
    } else if (outfit === 'turtleneck' || outfit === 'windbreaker' || outfit === 'puffer' || outfit === 'wetsuit') {
      ctx.fillStyle = outfit === 'windbreaker' || outfit === 'puffer' ? shirtDark : shirt;
      roundRect(ctx, -20 * scale, -14 * scale, 40 * scale, 22 * scale, 6 * scale);
      ctx.fill();
      if (outfit === 'windbreaker' || outfit === 'puffer') {
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.6 * scale;
        ctx.beginPath(); ctx.moveTo(0, -11 * scale); ctx.lineTo(0, 8 * scale); ctx.stroke();
      }
    }

    // ---- 3. ANATOMICAL NECK WITH JAW SHADOW ----
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(-14 * scale, -26 * scale);
    ctx.lineTo(14 * scale, -26 * scale);
    ctx.lineTo(17 * scale, 8 * scale);
    ctx.quadraticCurveTo(0, 16 * scale, -17 * scale, 8 * scale);
    ctx.closePath();
    ctx.fill();

    // Soft cast shadow under chin
    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.ellipse(0, -14 * scale, 14 * scale, 7 * scale, 0, 0, Math.PI);
    ctx.fill();

    // ---- 4. SCULPTED HUMAN HEAD (Natural Jawline, 13 Realistic Hairstyles, Glasses & Lip-Sync) ----
    ctx.save();
    ctx.translate(0, -64 * scale);
    ctx.rotate(nod);
    const hairDark = shadeHex(hair, -20);

    // Back hair volume (layered organic waves — zero boxy straight lines!)
    ctx.fillStyle = hairDark;
    if (hairStyle === 'long') {
      // Deep shadow under-layer with natural wavy layered tips draping over shoulders
      ctx.beginPath();
      ctx.moveTo(-42 * scale, -26 * scale);
      ctx.bezierCurveTo(-55 * scale, 10 * scale, -47 * scale, 42 * scale, -54 * scale, 72 * scale);
      ctx.quadraticCurveTo(-44 * scale, 84 * scale, -32 * scale, 74 * scale);
      ctx.quadraticCurveTo(-22 * scale, 88 * scale, -8 * scale, 77 * scale);
      ctx.quadraticCurveTo(6 * scale, 90 * scale, 20 * scale, 76 * scale);
      ctx.quadraticCurveTo(34 * scale, 85 * scale, 46 * scale, 70 * scale);
      ctx.bezierCurveTo(42 * scale, 42 * scale, 51 * scale, 12 * scale, 39 * scale, -26 * scale);
      ctx.closePath();
      ctx.fill();

      // Main mid-tone flowing wave layer
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.moveTo(-40 * scale, -28 * scale);
      ctx.bezierCurveTo(-50 * scale, 6 * scale, -44 * scale, 36 * scale, -49 * scale, 64 * scale);
      ctx.quadraticCurveTo(-39 * scale, 74 * scale, -28 * scale, 66 * scale);
      ctx.quadraticCurveTo(-14 * scale, 78 * scale, 0, 68 * scale);
      ctx.quadraticCurveTo(16 * scale, 78 * scale, 28 * scale, 66 * scale);
      ctx.quadraticCurveTo(40 * scale, 72 * scale, 43 * scale, 58 * scale);
      ctx.bezierCurveTo(40 * scale, 34 * scale, 47 * scale, 8 * scale, 37 * scale, -28 * scale);
      ctx.closePath();
      ctx.fill();

      // Soft organic S-wave strand texture lines
      ctx.strokeStyle = hairHighlight;
      ctx.lineWidth = 2 * scale;
      ctx.lineCap = 'round';
      [[-42, -4, -46, 26, -38, 56], [39, -2, 43, 24, 34, 52]].forEach(([x0, y0, x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x0 * scale, y0 * scale);
        ctx.quadraticCurveTo(x1 * scale, y1 * scale, x2 * scale, y2 * scale);
        ctx.stroke();
      });
    } else if (hairStyle === 'bob') {
      // Feathered layered bob curving naturally inward at the jaw/neck
      ctx.fillStyle = hairDark;
      ctx.beginPath();
      ctx.moveTo(-42 * scale, -28 * scale);
      ctx.bezierCurveTo(-52 * scale, 6 * scale, -49 * scale, 36 * scale, -33 * scale, 49 * scale);
      ctx.quadraticCurveTo(-18 * scale, 54 * scale, -4 * scale, 46 * scale);
      ctx.quadraticCurveTo(12 * scale, 55 * scale, 28 * scale, 48 * scale);
      ctx.bezierCurveTo(45 * scale, 36 * scale, 47 * scale, 6 * scale, 39 * scale, -28 * scale);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.moveTo(-40 * scale, -28 * scale);
      ctx.bezierCurveTo(-48 * scale, 4 * scale, -44 * scale, 32 * scale, -30 * scale, 44 * scale);
      ctx.quadraticCurveTo(-14 * scale, 48 * scale, 0, 42 * scale);
      ctx.quadraticCurveTo(16 * scale, 48 * scale, 27 * scale, 42 * scale);
      ctx.bezierCurveTo(41 * scale, 32 * scale, 43 * scale, 4 * scale, 37 * scale, -28 * scale);
      ctx.closePath();
      ctx.fill();
    } else if (hairStyle === 'ponytail') {
      // Flowing wavy ponytail with tapered layered tail + hair tie
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.moveTo(-34 * scale, -24 * scale);
      ctx.bezierCurveTo(-66 * scale, -28 * scale, -75 * scale, 12 * scale, -62 * scale, 52 * scale);
      ctx.quadraticCurveTo(-55 * scale, 68 * scale, -46 * scale, 62 * scale);
      ctx.quadraticCurveTo(-50 * scale, 46 * scale, -42 * scale, 36 * scale);
      ctx.bezierCurveTo(-48 * scale, 16 * scale, -44 * scale, -4 * scale, -30 * scale, -10 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = hairHighlight;
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(-46 * scale, -14 * scale);
      ctx.quadraticCurveTo(-60 * scale, 14 * scale, -52 * scale, 46 * scale);
      ctx.stroke();
      ctx.fillStyle = shirt;
      ctx.beginPath();
      ctx.ellipse(-34 * scale, -18 * scale, 5 * scale, 8 * scale, -0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (hairStyle === 'bun') {
      // Textured high top bun with subtle wrapped strand + scrunchie
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(-8 * scale, -57 * scale, 18 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hairHighlight;
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.arc(-8 * scale, -57 * scale, 12 * scale, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.strokeStyle = shirt;
      ctx.lineWidth = 4 * scale;
      ctx.beginPath();
      ctx.arc(-8 * scale, -45 * scale, 14 * scale, Math.PI * 0.9, Math.PI * 2.1);
      ctx.stroke();
    } else if (hairStyle === 'curly') {
      // Full natural curly / afro crown
      ctx.fillStyle = hair;
      const puffs = [
        [-36, -14, 18], [-38, -32, 18], [-24, -46, 19], [0, -52, 20],
        [24, -46, 19], [37, -30, 17], [36, -12, 16], [-34, 8, 15], [33, 6, 14]
      ];
      puffs.forEach(([px, py, pr]) => {
        ctx.beginPath();
        ctx.arc(px * scale, py * scale, pr * scale, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (hairStyle === 'wavy') {
      // Layered organic mid-length waves curving around ears & neck
      ctx.fillStyle = hairDark;
      ctx.beginPath();
      ctx.moveTo(-42 * scale, -24 * scale);
      ctx.bezierCurveTo(-51 * scale, 0, -47 * scale, 22 * scale, -37 * scale, 35 * scale);
      ctx.quadraticCurveTo(-24 * scale, 41 * scale, -12 * scale, 34 * scale);
      ctx.quadraticCurveTo(6 * scale, 40 * scale, 24 * scale, 34 * scale);
      ctx.quadraticCurveTo(36 * scale, 37 * scale, 39 * scale, 22 * scale);
      ctx.bezierCurveTo(45 * scale, 8 * scale, 44 * scale, -10 * scale, 39 * scale, -24 * scale);
      ctx.closePath();
      ctx.fill();
    } else if (hairStyle === 'mullet') {
      // Party-in-the-back layered mullet flowing past neck
      ctx.fillStyle = hairDark;
      ctx.beginPath();
      ctx.moveTo(-36 * scale, -14 * scale);
      ctx.bezierCurveTo(-48 * scale, 14 * scale, -44 * scale, 40 * scale, -46 * scale, 58 * scale);
      ctx.quadraticCurveTo(-22 * scale, 68 * scale, 0, 56 * scale);
      ctx.quadraticCurveTo(22 * scale, 68 * scale, 42 * scale, 54 * scale);
      ctx.bezierCurveTo(42 * scale, 32 * scale, 40 * scale, 10 * scale, 35 * scale, -14 * scale);
      ctx.closePath();
      ctx.fill();
    } else if (hairStyle === 'braids') {
      // Textured braids / dreadlocks draping cleanly past both shoulders
      [-40, -30, -20, 20, 30, 39].forEach((bx, idx) => {
        const len = 54 + (idx % 2) * 10;
        ctx.fillStyle = idx % 2 === 0 ? hair : hairDark;
        for (let by = -8; by < len; by += 11) {
          ctx.beginPath();
          ctx.ellipse(bx * scale, by * scale, 5.5 * scale, 7.5 * scale, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    } else if (hairStyle === 'pigtails') {
      // Twin lively pigtails on left & right sides
      [[-42, -16, -1], [40, -16, 1]].forEach(([px, py, dir]) => {
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.moveTo(px * scale, py * scale);
        ctx.bezierCurveTo((px + dir * 24) * scale, (py + 4) * scale, (px + dir * 26) * scale, (py + 38) * scale, (px + dir * 12) * scale, (py + 56) * scale);
        ctx.quadraticCurveTo((px + dir * 2) * scale, (py + 44) * scale, (px - dir * 2) * scale, (py + 12) * scale);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = shirt;
        ctx.beginPath(); ctx.arc(px * scale, (py + 2) * scale, 5 * scale, 0, Math.PI * 2); ctx.fill();
      });
    } else if (hairStyle === 'spacebuns') {
      // Twin high space buns
      ctx.fillStyle = hair;
      [[-28, -48], [28, -48]].forEach(([bx, by]) => {
        ctx.beginPath(); ctx.arc(bx * scale, by * scale, 16 * scale, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = shirt; ctx.lineWidth = 3 * scale;
        ctx.beginPath(); ctx.arc(bx * scale, (by + 8) * scale, 11 * scale, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
      });
    } else if (hairStyle === 'manbun') {
      // High tied-back top knot / man bun
      ctx.fillStyle = hair;
      ctx.beginPath(); ctx.arc(-6 * scale, -58 * scale, 14 * scale, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#18181b'; ctx.lineWidth = 3 * scale;
      ctx.beginPath(); ctx.arc(-6 * scale, -48 * scale, 10 * scale, Math.PI, Math.PI * 2); ctx.stroke();
    }

    // Ears
    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.ellipse(-36 * scale, 5 * scale, 7.5 * scale, 11 * scale, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(35 * scale, 5 * scale, 6.5 * scale, 10 * scale, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Anatomically sculpted head + tapered human jawline & chin
    ctx.beginPath();
    ctx.moveTo(0, -45 * scale);
    ctx.bezierCurveTo(28 * scale, -45 * scale, 37 * scale, -26 * scale, 36 * scale, 2 * scale);
    ctx.bezierCurveTo(35 * scale, 24 * scale, 22 * scale, 42 * scale, 2 * scale, 46 * scale);
    ctx.bezierCurveTo(-18 * scale, 45 * scale, -34 * scale, 26 * scale, -36 * scale, 2 * scale);
    ctx.bezierCurveTo(-37 * scale, -26 * scale, -28 * scale, -45 * scale, 0, -45 * scale);
    ctx.closePath();
    ctx.fillStyle = skin;
    ctx.fill();

    // Subtle soft cheek warmth
    ctx.fillStyle = 'rgba(225, 112, 125, 0.15)';
    ctx.beginPath();
    ctx.ellipse(-14 * scale, 14 * scale, 9 * scale, 5 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(21 * scale, 14 * scale, 8 * scale, 4.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted layered top hair + natural hairline per style (20+ styles including custom!)
    ctx.fillStyle = hair;
    if (hairStyle === 'bald') {
      // Clean bald head with gentle crown sheen
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath(); ctx.ellipse(-10 * scale, -32 * scale, 12 * scale, 5 * scale, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = hair;
    } else if (hairStyle === 'mohawk') {
      // Sculpted spiky mohawk crest down center
      ctx.beginPath();
      ctx.moveTo(-14 * scale, -34 * scale);
      ctx.lineTo(-16 * scale, -62 * scale);
      ctx.lineTo(-6 * scale, -54 * scale);
      ctx.lineTo(2 * scale, -72 * scale);
      ctx.lineTo(10 * scale, -56 * scale);
      ctx.lineTo(18 * scale, -66 * scale);
      ctx.lineTo(16 * scale, -32 * scale);
      ctx.closePath();
      ctx.fill();
    } else if (hairStyle === 'curtains') {
      // Full continuous crown + symmetrical middle-part curtains framing both sides (ZERO bald gap!)
      ctx.beginPath();
      ctx.moveTo(-38 * scale, 4 * scale);
      ctx.bezierCurveTo(-43 * scale, -30 * scale, -26 * scale, -54 * scale, 0, -53 * scale);
      ctx.bezierCurveTo(26 * scale, -54 * scale, 43 * scale, -30 * scale, 38 * scale, 4 * scale);
      ctx.bezierCurveTo(24 * scale, -14 * scale, 12 * scale, -26 * scale, 0, -32 * scale);
      ctx.bezierCurveTo(-12 * scale, -26 * scale, -24 * scale, -14 * scale, -34 * scale, 4 * scale);
      ctx.closePath();
      ctx.fill();
      // Natural center-part line & flowing curtain strand texture
      ctx.strokeStyle = hairDark;
      ctx.lineWidth = 2.2 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -52 * scale); ctx.lineTo(0, -31 * scale); ctx.stroke();
      ctx.strokeStyle = hairHighlight;
      ctx.lineWidth = 1.9 * scale;
      ctx.beginPath();
      ctx.moveTo(-6 * scale, -44 * scale); ctx.quadraticCurveTo(-22 * scale, -36 * scale, -32 * scale, -12 * scale);
      ctx.moveTo(6 * scale, -44 * scale); ctx.quadraticCurveTo(22 * scale, -36 * scale, 32 * scale, -12 * scale);
      ctx.stroke();
    } else if (hairStyle === 'mullet' || hairStyle === 'braids' || hairStyle === 'pigtails' || hairStyle === 'spacebuns' || hairStyle === 'manbun') {
      ctx.beginPath();
      ctx.moveTo(-36 * scale, -8 * scale);
      ctx.bezierCurveTo(-40 * scale, -34 * scale, -24 * scale, -51 * scale, 2 * scale, -50 * scale);
      ctx.bezierCurveTo(28 * scale, -50 * scale, 40 * scale, -32 * scale, 36 * scale, -10 * scale);
      ctx.quadraticCurveTo(14 * scale, -28 * scale, -14 * scale, -27 * scale);
      ctx.quadraticCurveTo(-26 * scale, -23 * scale, -32 * scale, -8 * scale);
      ctx.closePath();
      ctx.fill();
    } else if (hairStyle === 'buzz') {
      // Clean athletic close-cropped buzz cut following skull contour with subtle stipple depth
      ctx.beginPath();
      ctx.moveTo(-35 * scale, -10 * scale);
      ctx.bezierCurveTo(-37 * scale, -36 * scale, -22 * scale, -49 * scale, 1 * scale, -49 * scale);
      ctx.bezierCurveTo(24 * scale, -49 * scale, 37 * scale, -35 * scale, 35 * scale, -10 * scale);
      ctx.quadraticCurveTo(22 * scale, -26 * scale, 0, -27 * scale);
      ctx.quadraticCurveTo(-22 * scale, -26 * scale, -35 * scale, -10 * scale);
      ctx.closePath();
      ctx.fill();
    } else if (hairStyle === 'fade') {
      // Crisp taper fade with full textured top volume & blended temple gradient (ZERO gaps!)
      ctx.beginPath();
      ctx.moveTo(-36 * scale, -8 * scale);
      ctx.bezierCurveTo(-39 * scale, -38 * scale, -22 * scale, -55 * scale, 3 * scale, -55 * scale);
      ctx.bezierCurveTo(26 * scale, -54 * scale, 39 * scale, -38 * scale, 36 * scale, -10 * scale);
      ctx.quadraticCurveTo(16 * scale, -28 * scale, -16 * scale, -27 * scale);
      ctx.quadraticCurveTo(-28 * scale, -24 * scale, -33 * scale, -8 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = rgba(hair, 0.34);
      ctx.fillRect(-36 * scale, -10 * scale, 6 * scale, 14 * scale);
      ctx.fillRect(30 * scale, -10 * scale, 6 * scale, 12 * scale);
      // Textured top crop strokes
      ctx.strokeStyle = hairHighlight;
      ctx.lineWidth = 2 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18 * scale, -44 * scale); ctx.quadraticCurveTo(-2 * scale, -49 * scale, 16 * scale, -44 * scale);
      ctx.moveTo(-12 * scale, -36 * scale); ctx.quadraticCurveTo(4 * scale, -41 * scale, 20 * scale, -35 * scale);
      ctx.stroke();
      ctx.fillStyle = hair;
    } else if (hairStyle === 'quiff') {
      // Modern textured quiff / pompadour with swept-up front volume & layered brush strokes
      ctx.beginPath();
      ctx.moveTo(-36 * scale, -8 * scale);
      ctx.bezierCurveTo(-40 * scale, -36 * scale, -26 * scale, -54 * scale, -6 * scale, -56 * scale);
      ctx.bezierCurveTo(18 * scale, -65 * scale, 39 * scale, -52 * scale, 41 * scale, -28 * scale);
      ctx.quadraticCurveTo(37 * scale, -14 * scale, 34 * scale, -10 * scale);
      ctx.quadraticCurveTo(20 * scale, -30 * scale, -12 * scale, -27 * scale);
      ctx.quadraticCurveTo(-26 * scale, -25 * scale, -33 * scale, -8 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = hairHighlight;
      ctx.lineWidth = 2.1 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18 * scale, -42 * scale); ctx.quadraticCurveTo(4 * scale, -54 * scale, 28 * scale, -44 * scale);
      ctx.moveTo(-8 * scale, -34 * scale); ctx.quadraticCurveTo(12 * scale, -44 * scale, 31 * scale, -33 * scale);
      ctx.stroke();
    } else if (hairStyle === 'sidepart') {
      // Full, natural sculpted executive side-part: continuous crown coverage (ZERO bald notch!) + layered comb-over texture!
      // 1. Deep shadow under-volume covering full skull cleanly
      ctx.fillStyle = hairDark;
      ctx.beginPath();
      ctx.moveTo(-37 * scale, -4 * scale);
      ctx.bezierCurveTo(-41 * scale, -32 * scale, -26 * scale, -53 * scale, 2 * scale, -54 * scale);
      ctx.bezierCurveTo(28 * scale, -54 * scale, 41 * scale, -34 * scale, 37 * scale, -6 * scale);
      ctx.quadraticCurveTo(18 * scale, -26 * scale, -14 * scale, -26 * scale);
      ctx.quadraticCurveTo(-28 * scale, -22 * scale, -34 * scale, -4 * scale);
      ctx.closePath();
      ctx.fill();

      // 2. Main sculpted comb-over top wave sweeping smoothly from the left side part across the forehead
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.moveTo(-36 * scale, -6 * scale);
      ctx.bezierCurveTo(-40 * scale, -30 * scale, -28 * scale, -50 * scale, -14 * scale, -51 * scale);
      ctx.bezierCurveTo(4 * scale, -57 * scale, 32 * scale, -53 * scale, 38 * scale, -28 * scale);
      ctx.bezierCurveTo(40 * scale, -18 * scale, 38 * scale, -10 * scale, 35 * scale, -8 * scale);
      ctx.quadraticCurveTo(18 * scale, -25 * scale, -12 * scale, -25 * scale);
      ctx.quadraticCurveTo(-26 * scale, -23 * scale, -33 * scale, -6 * scale);
      ctx.closePath();
      ctx.fill();

      // 3. Natural fine side-part crease (hairDark line — NOT a skin cutout!) + directional comb-over strand texture!
      ctx.strokeStyle = hairDark;
      ctx.lineWidth = 2.2 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-16 * scale, -49 * scale);
      ctx.quadraticCurveTo(-18 * scale, -38 * scale, -15 * scale, -26 * scale);
      ctx.stroke();

      ctx.strokeStyle = hairHighlight;
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(-11 * scale, -46 * scale); ctx.quadraticCurveTo(8 * scale, -51 * scale, 26 * scale, -39 * scale);
      ctx.moveTo(-10 * scale, -38 * scale); ctx.quadraticCurveTo(10 * scale, -42 * scale, 29 * scale, -29 * scale);
      ctx.moveTo(-8 * scale, -31 * scale); ctx.quadraticCurveTo(10 * scale, -33 * scale, 25 * scale, -23 * scale);
      ctx.moveTo(-22 * scale, -38 * scale); ctx.quadraticCurveTo(-30 * scale, -28 * scale, -33 * scale, -14 * scale);
      ctx.stroke();
    } else if (hairStyle === 'messy') {
      // Modern messy textured fringe with full crown & layered forehead tufts + highlight strands
      ctx.beginPath();
      ctx.moveTo(-37 * scale, -6 * scale);
      ctx.bezierCurveTo(-41 * scale, -36 * scale, -24 * scale, -56 * scale, 2 * scale, -55 * scale);
      ctx.bezierCurveTo(28 * scale, -54 * scale, 41 * scale, -36 * scale, 37 * scale, -8 * scale);
      ctx.quadraticCurveTo(28 * scale, -24 * scale, 22 * scale, -14 * scale);
      ctx.quadraticCurveTo(14 * scale, -26 * scale, 6 * scale, -15 * scale);
      ctx.quadraticCurveTo(-2 * scale, -28 * scale, -12 * scale, -16 * scale);
      ctx.quadraticCurveTo(-22 * scale, -25 * scale, -33 * scale, -6 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = hairHighlight;
      ctx.lineWidth = 1.9 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18 * scale, -45 * scale); ctx.quadraticCurveTo(-6 * scale, -36 * scale, -10 * scale, -20 * scale);
      ctx.moveTo(4 * scale, -48 * scale); ctx.quadraticCurveTo(14 * scale, -38 * scale, 8 * scale, -19 * scale);
      ctx.moveTo(18 * scale, -44 * scale); ctx.quadraticCurveTo(26 * scale, -34 * scale, 22 * scale, -18 * scale);
      ctx.stroke();
    } else if (hairStyle === 'slickback') {
      // Confident swept-back hair with clean sideburns & sleek comb waves
      ctx.beginPath();
      ctx.moveTo(-36 * scale, -4 * scale);
      ctx.bezierCurveTo(-44 * scale, -30 * scale, -32 * scale, -54 * scale, -2 * scale, -54 * scale);
      ctx.bezierCurveTo(22 * scale, -54 * scale, 36 * scale, -42 * scale, 36 * scale, -14 * scale);
      ctx.quadraticCurveTo(22 * scale, -32 * scale, 0, -32 * scale);
      ctx.quadraticCurveTo(-20 * scale, -32 * scale, -32 * scale, -4 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = hairHighlight;
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(12 * scale, -44 * scale); ctx.quadraticCurveTo(-6 * scale, -46 * scale, -24 * scale, -34 * scale);
      ctx.moveTo(22 * scale, -36 * scale); ctx.quadraticCurveTo(4 * scale, -40 * scale, -18 * scale, -28 * scale);
      ctx.stroke();
    } else if (hairStyle === 'short') {
      ctx.beginPath();
      ctx.moveTo(-36 * scale, -6 * scale);
      ctx.bezierCurveTo(-40 * scale, -34 * scale, -24 * scale, -52 * scale, 4 * scale, -52 * scale);
      ctx.bezierCurveTo(28 * scale, -51 * scale, 40 * scale, -34 * scale, 36 * scale, -10 * scale);
      ctx.quadraticCurveTo(14 * scale, -27 * scale, -16 * scale, -24 * scale);
      ctx.quadraticCurveTo(-28 * scale, -22 * scale, -32 * scale, -6 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = hairHighlight;
      ctx.lineWidth = 1.9 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18 * scale, -42 * scale); ctx.quadraticCurveTo(2 * scale, -47 * scale, 22 * scale, -40 * scale);
      ctx.moveTo(-12 * scale, -34 * scale); ctx.quadraticCurveTo(6 * scale, -38 * scale, 24 * scale, -31 * scale);
      ctx.stroke();
    } else if (hairStyle === 'curly') {
      // Soft curly fringe along forehead
      [[-24, -30, 10], [-10, -34, 11], [6, -34, 11], [20, -30, 10]].forEach(([px, py, pr]) => {
        ctx.beginPath();
        ctx.arc(px * scale, py * scale, pr * scale, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (hairStyle === 'wavy') {
      // Swept wavy fringe with layered side waves
      ctx.beginPath();
      ctx.moveTo(-38 * scale, 2 * scale);
      ctx.bezierCurveTo(-43 * scale, -34 * scale, -20 * scale, -54 * scale, 6 * scale, -53 * scale);
      ctx.bezierCurveTo(30 * scale, -52 * scale, 42 * scale, -32 * scale, 37 * scale, -6 * scale);
      ctx.bezierCurveTo(20 * scale, -26 * scale, 4 * scale, -18 * scale, -12 * scale, -26 * scale);
      ctx.quadraticCurveTo(-28 * scale, -22 * scale, -34 * scale, 2 * scale);
      ctx.closePath();
      ctx.fill();
    } else if (hairStyle === 'ponytail' || hairStyle === 'bun') {
      // Sleek pulled-back crown + soft face-framing wisps
      ctx.beginPath();
      ctx.moveTo(-37 * scale, -6 * scale);
      ctx.bezierCurveTo(-40 * scale, -32 * scale, -24 * scale, -49 * scale, 2 * scale, -49 * scale);
      ctx.bezierCurveTo(28 * scale, -49 * scale, 40 * scale, -30 * scale, 36 * scale, -8 * scale);
      ctx.quadraticCurveTo(16 * scale, -29 * scale, -12 * scale, -28 * scale);
      ctx.quadraticCurveTo(-26 * scale, -24 * scale, -34 * scale, -6 * scale);
      ctx.closePath();
      ctx.fill();
      // Delicate curved face-framing strands
      ctx.strokeStyle = hair;
      ctx.lineWidth = 2.6 * scale;
      ctx.beginPath();
      ctx.moveTo(-32 * scale, -12 * scale); ctx.quadraticCurveTo(-38 * scale, 4 * scale, -30 * scale, 16 * scale);
      ctx.moveTo(33 * scale, -10 * scale); ctx.quadraticCurveTo(38 * scale, 4 * scale, 31 * scale, 15 * scale);
      ctx.stroke();
    } else {
      // Long Layered / Layered Bob: natural off-center part + organic face-framing flowing locks!
      ctx.beginPath();
      ctx.moveTo(-39 * scale, 10 * scale);
      ctx.bezierCurveTo(-45 * scale, -26 * scale, -28 * scale, -52 * scale, 2 * scale, -51 * scale);
      ctx.bezierCurveTo(28 * scale, -50 * scale, 43 * scale, -30 * scale, 38 * scale, 6 * scale);
      ctx.quadraticCurveTo(22 * scale, -26 * scale, -4 * scale, -26 * scale);
      ctx.quadraticCurveTo(-24 * scale, -24 * scale, -33 * scale, 10 * scale);
      ctx.closePath();
      ctx.fill();

      // Left & right sculpted face-framing curtain locks curving smoothly past the jawline
      const lockLen = hairStyle === 'long' ? 62 : 38;
      ctx.beginPath();
      ctx.moveTo(-36 * scale, -12 * scale);
      ctx.bezierCurveTo(-45 * scale, 12 * scale, -41 * scale, (lockLen * 0.65) * scale, -30 * scale, lockLen * scale);
      ctx.bezierCurveTo(-30 * scale, (lockLen * 0.55) * scale, -34 * scale, 16 * scale, -29 * scale, -8 * scale);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(35 * scale, -10 * scale);
      ctx.bezierCurveTo(43 * scale, 12 * scale, 39 * scale, (lockLen * 0.62) * scale, 28 * scale, (lockLen - 4) * scale);
      ctx.bezierCurveTo(29 * scale, (lockLen * 0.52) * scale, 33 * scale, 14 * scale, 29 * scale, -6 * scale);
      ctx.closePath();
      ctx.fill();
    }
    // Subtle hair sheen highlight (skip on bald, buzz cut, mohawk & slickback)
    if (hairStyle !== 'bald' && hairStyle !== 'buzz' && hairStyle !== 'mohawk' && hairStyle !== 'slickback') {
      ctx.strokeStyle = hairHighlight;
      ctx.lineWidth = 3 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -28 * scale, 22 * scale, Math.PI * 1.18, Math.PI * 1.65);
      ctx.stroke();
    }

    // Optional Custom Headwear (Beanie, Baseball Cap, Ski Helmet, Cowboy Hat, Headband, Crown)
    if (hairSpec.headwear) {
      const hwCol = hairSpec.headwearColor || shirt;
      const hwDark = shadeHex(hwCol, -24);
      ctx.save();
      if (hairSpec.headwear === 'beanie') {
        ctx.fillStyle = hwCol;
        ctx.beginPath();
        ctx.arc(0, -26 * scale, 38 * scale, Math.PI, 0);
        ctx.lineTo(38 * scale, -18 * scale);
        ctx.lineTo(-38 * scale, -18 * scale);
        ctx.closePath();
        ctx.fill();
        // Ribbed fold-up beanie cuff
        ctx.fillStyle = hwDark;
        roundRect(ctx, -40 * scale, -27 * scale, 80 * scale, 16 * scale, 7 * scale);
        ctx.fill();
        ctx.strokeStyle = rgba('#ffffff', 0.18);
        ctx.lineWidth = 1.6 * scale;
        for (let rx = -30 * scale; rx <= 30 * scale; rx += 10 * scale) {
          ctx.beginPath(); ctx.moveTo(rx, -25 * scale); ctx.lineTo(rx, -13 * scale); ctx.stroke();
        }
      } else if (hairSpec.headwear === 'cap') {
        ctx.fillStyle = hwCol;
        ctx.beginPath(); ctx.arc(0, -24 * scale, 38 * scale, Math.PI, 0); ctx.closePath(); ctx.fill();
        // Curved front baseball cap brim
        ctx.fillStyle = hwDark;
        ctx.beginPath();
        ctx.moveTo(-36 * scale, -24 * scale);
        ctx.quadraticCurveTo(10 * scale, -32 * scale, 54 * scale, -18 * scale);
        ctx.quadraticCurveTo(14 * scale, -14 * scale, -36 * scale, -20 * scale);
        ctx.closePath();
        ctx.fill();
      } else if (hairSpec.headwear === 'helmet') {
        // Sleek alpine ski / bike helmet shell positioned cleanly above eyebrows so ski goggles fit right beneath!
        ctx.fillStyle = hwCol;
        ctx.beginPath(); ctx.arc(0, -23 * scale, 41 * scale, Math.PI * 0.98, Math.PI * 0.02); ctx.closePath(); ctx.fill();
        ctx.fillStyle = hwDark;
        roundRect(ctx, -41 * scale, -27 * scale, 82 * scale, 7 * scale, 3 * scale); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.24)';
        roundRect(ctx, -18 * scale, -54 * scale, 36 * scale, 7 * scale, 3 * scale); ctx.fill();
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3 * scale;
        ctx.beginPath(); ctx.moveTo(-36 * scale, -18 * scale); ctx.lineTo(-30 * scale, 22 * scale); ctx.stroke();
      } else if (hairSpec.headwear === 'cowboy') {
        ctx.fillStyle = hwCol;
        ctx.beginPath();
        ctx.ellipse(0, -26 * scale, 58 * scale, 10 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        roundRect(ctx, -30 * scale, -58 * scale, 60 * scale, 34 * scale, 12 * scale); ctx.fill();
        ctx.fillStyle = hwDark;
        ctx.fillRect(-30 * scale, -34 * scale, 60 * scale, 7 * scale);
      } else if (hairSpec.headwear === 'headband') {
        ctx.fillStyle = hwCol;
        roundRect(ctx, -37 * scale, -28 * scale, 74 * scale, 10 * scale, 4 * scale);
        ctx.fill();
      } else if (hairSpec.headwear === 'crown') {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(-26 * scale, -40 * scale);
        ctx.lineTo(-28 * scale, -66 * scale);
        ctx.lineTo(-10 * scale, -52 * scale);
        ctx.lineTo(0, -72 * scale);
        ctx.lineTo(10 * scale, -52 * scale);
        ctx.lineTo(28 * scale, -66 * scale);
        ctx.lineTo(26 * scale, -40 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 2 * scale; ctx.stroke();
      }
      ctx.restore();
    }

    // Expressive natural eyebrows
    const browY = -14 * scale + (emotion === 'surprised' || emotion === 'curious' ? -3.5 * scale : emotion === 'excited' ? -2 * scale : 0);
    ctx.strokeStyle = hair;
    ctx.lineWidth = (isFemale ? 2.6 : 3.4) * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-19 * scale, browY + 1 * scale);
    ctx.quadraticCurveTo(-11 * scale, browY - 3 * scale, -3 * scale, browY);
    ctx.moveTo(10 * scale, browY);
    ctx.quadraticCurveTo(18 * scale, browY - 3 * scale, 26 * scale, browY + 1 * scale);
    ctx.stroke();

    // Eyes (with natural gaze toward partner or viewer!)
    const gazeShift = lookAtCamera ? 0.5 * scale : 2.2 * scale;
    if (isBlinking) {
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2.4 * scale;
      ctx.beginPath();
      ctx.moveTo(-17 * scale, -2 * scale); ctx.quadraticCurveTo(-11 * scale, 1 * scale, -5 * scale, -2 * scale);
      ctx.moveTo(11 * scale, -2 * scale); ctx.quadraticCurveTo(17 * scale, 1 * scale, 23 * scale, -2 * scale);
      ctx.stroke();
    } else {
      [-11, 17].forEach((ex) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex * scale, -2 * scale, 6.4 * scale, 6.8 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#27201c';
        ctx.beginPath();
        ctx.arc(ex * scale + gazeShift, -2 * scale, 3.6 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex * scale + gazeShift + 1.2 * scale, -3.6 * scale, 1.3 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = (isFemale ? 2.2 : 1.7) * scale;
        ctx.beginPath();
        ctx.arc(ex * scale, -1 * scale, 6.6 * scale, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      });
    }

    // Optional Stackable Custom Facewear (Glasses, Ski Goggles, Aviators, Beard, Headphones, Mask, Earrings, Freckles!)
    if (facewear.freckles) {
      ctx.fillStyle = rgba(skinShadow, 0.72);
      [[-18, 12], [-12, 14], [-8, 11], [14, 11], [20, 14], [25, 11]].forEach(([fx, fy]) => {
        ctx.beginPath(); ctx.arc(fx * scale, fy * scale, 1.5 * scale, 0, Math.PI * 2); ctx.fill();
      });
    }
    if (facewear.earrings) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.4 * scale;
      ctx.beginPath();
      ctx.arc(-36 * scale, 18 * scale, 5.5 * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(35 * scale, 18 * scale, 5.5 * scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (facewear.earbuds) {
      ctx.fillStyle = '#f8fafc';
      roundRect(ctx, -38 * scale, 6 * scale, 5 * scale, 14 * scale, 2 * scale); ctx.fill();
      roundRect(ctx, 33 * scale, 6 * scale, 5 * scale, 14 * scale, 2 * scale); ctx.fill();
    }
    if (facewear.headphones) {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 6 * scale;
      ctx.beginPath(); ctx.arc(0, -6 * scale, 43 * scale, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
      ctx.fillStyle = '#0f172a';
      roundRect(ctx, -47 * scale, -10 * scale, 13 * scale, 28 * scale, 6 * scale); ctx.fill();
      roundRect(ctx, 34 * scale, -10 * scale, 13 * scale, 28 * scale, 6 * scale); ctx.fill();
      ctx.fillStyle = shirt;
      roundRect(ctx, -45 * scale, -4 * scale, 4 * scale, 16 * scale, 2 * scale); ctx.fill();
      roundRect(ctx, 41 * scale, -4 * scale, 4 * scale, 16 * scale, 2 * scale); ctx.fill();
    }
    if (facewear.glasses) {
      ctx.save();
      const gType = facewear.glasses;
      const gCol = facewear.glassesColor;
      if (gType === 'goggles') {
        // Elastic ski goggle strap + wide reflective snow goggles!
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-38 * scale, -8 * scale, 76 * scale, 10 * scale);
        roundRect(ctx, -27 * scale, -15 * scale, 60 * scale, 26 * scale, 10 * scale);
        ctx.fillStyle = gCol || '#0f172a';
        ctx.fill();
        roundRect(ctx, -23 * scale, -11 * scale, 52 * scale, 18 * scale, 7 * scale);
        const gg = ctx.createLinearGradient(-23 * scale, -11 * scale, 29 * scale, 7 * scale);
        gg.addColorStop(0, '#38bdf8'); gg.addColorStop(0.55, '#f97316'); gg.addColorStop(1, '#facc15');
        ctx.fillStyle = gg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2.2 * scale;
        ctx.beginPath(); ctx.moveTo(-14 * scale, -7 * scale); ctx.lineTo(-4 * scale, 3 * scale); ctx.stroke();
      } else if (gType === 'visor') {
        roundRect(ctx, -26 * scale, -11 * scale, 58 * scale, 18 * scale, 8 * scale);
        ctx.fillStyle = gCol ? rgba(gCol, 0.88) : 'rgba(56, 189, 248, 0.85)';
        ctx.fill();
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.4 * scale; ctx.stroke();
      } else if (gType === 'monocle') {
        ctx.strokeStyle = '#eab308'; ctx.lineWidth = 2.4 * scale;
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.beginPath(); ctx.arc(17 * scale, -1.5 * scale, 11 * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 1.4 * scale;
        ctx.beginPath(); ctx.moveTo(28 * scale, 2 * scale); ctx.quadraticCurveTo(32 * scale, 24 * scale, 24 * scale, 44 * scale); ctx.stroke();
      } else {
        const isSun = gType === 'sunglasses' || gType === 'aviator';
        const isRound = gType === 'round';
        ctx.strokeStyle = gType === 'aviator' ? '#eab308' : (gCol || (isSun ? '#0f172a' : '#1e293b'));
        ctx.lineWidth = 2.6 * scale;
        ctx.fillStyle = isSun ? (gCol ? rgba(gCol, 0.82) : 'rgba(15, 23, 42, 0.88)') : 'rgba(255, 255, 255, 0.14)';

        [-11, 17].forEach((gx) => {
          ctx.beginPath();
          if (isRound) {
            ctx.arc(gx * scale, -1.5 * scale, 10.5 * scale, 0, Math.PI * 2);
          } else if (gType === 'aviator') {
            ctx.moveTo((gx - 11) * scale, -9 * scale);
            ctx.lineTo((gx + 11) * scale, -9 * scale);
            ctx.bezierCurveTo((gx + 13) * scale, 4 * scale, (gx + 7) * scale, 11 * scale, gx * scale, 10 * scale);
            ctx.bezierCurveTo((gx - 8) * scale, 10 * scale, (gx - 13) * scale, 2 * scale, (gx - 11) * scale, -9 * scale);
            ctx.closePath();
          } else if (gType === 'cateye') {
            ctx.moveTo((gx - 12) * scale, -11 * scale);
            ctx.lineTo((gx + 12) * scale, -11 * scale);
            ctx.lineTo((gx + 9) * scale, 6 * scale);
            ctx.lineTo((gx - 9) * scale, 6 * scale);
            ctx.closePath();
          } else {
            roundRect(ctx, (gx - 11.5) * scale, -10.5 * scale, 23 * scale, 17.5 * scale, 5 * scale);
          }
          ctx.fill();
          ctx.stroke();
          if (isSun) {
            ctx.strokeStyle = 'rgba(255,255,255,0.28)';
            ctx.lineWidth = 1.6 * scale;
            ctx.beginPath();
            ctx.moveTo((gx - 6) * scale, -6 * scale);
            ctx.lineTo((gx - 1) * scale, 2 * scale);
            ctx.stroke();
            ctx.strokeStyle = gType === 'aviator' ? '#eab308' : (gCol || '#0f172a');
            ctx.lineWidth = 2.6 * scale;
          }
        });
        // Bridge + temple arm
        ctx.beginPath();
        ctx.moveTo(0.5 * scale, -2.5 * scale);
        ctx.quadraticCurveTo(3 * scale, -4.5 * scale, 5.5 * scale, -2.5 * scale);
        ctx.moveTo(-22.5 * scale, -3 * scale);
        ctx.lineTo(-35 * scale, -1 * scale);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Soft anatomical nose bridge & tip
    ctx.strokeStyle = skinShadow;
    ctx.lineWidth = 2.1 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(5 * scale, -2 * scale);
    ctx.quadraticCurveTo(9 * scale, 8 * scale, 3 * scale, 11 * scale);
    ctx.stroke();
    if (facewear.noseRing) {
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.8 * scale;
      ctx.beginPath(); ctx.arc(4 * scale, 11 * scale, 3 * scale, 0, Math.PI * 1.4); ctx.stroke();
    }

    // Optional Custom Facial Hair (Full Beard, Goatee, Mustache, Stubble) drawn cleanly around lip-sync mouth!
    if (facewear.facialHair) {
      ctx.save();
      if (facewear.facialHair === 'beard' || facewear.facialHair === 'stubble') {
        ctx.fillStyle = facewear.facialHair === 'stubble' ? rgba(hair, 0.34) : hair;
        ctx.beginPath();
        ctx.moveTo(-34 * scale, 8 * scale);
        ctx.bezierCurveTo(-32 * scale, 32 * scale, -16 * scale, 48 * scale, 2 * scale, 49 * scale);
        ctx.bezierCurveTo(21 * scale, 48 * scale, 34 * scale, 31 * scale, 35 * scale, 8 * scale);
        ctx.quadraticCurveTo(22 * scale, 24 * scale, 14 * scale, 17 * scale);
        ctx.quadraticCurveTo(4 * scale, 14 * scale, -8 * scale, 17 * scale);
        ctx.quadraticCurveTo(-22 * scale, 24 * scale, -34 * scale, 8 * scale);
        ctx.closePath();
        ctx.fill();
      } else if (facewear.facialHair === 'goatee') {
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.ellipse(3 * scale, 35 * scale, 14 * scale, 12 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (facewear.facialHair === 'mustache' || facewear.facialHair === 'beard' || facewear.facialHair === 'goatee') {
        ctx.fillStyle = hair;
        ctx.beginPath();
        ctx.moveTo(-12 * scale, 18 * scale);
        ctx.quadraticCurveTo(-4 * scale, 13 * scale, 3 * scale, 16 * scale);
        ctx.quadraticCurveTo(11 * scale, 13 * scale, 18 * scale, 18 * scale);
        ctx.quadraticCurveTo(10 * scale, 21 * scale, 3 * scale, 19 * scale);
        ctx.quadraticCurveTo(-4 * scale, 21 * scale, -12 * scale, 18 * scale);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Smooth Audio-Driven Lip-Sync Mouth (organic multi-shape articulation!)
    const mouthY = 23 * scale;
    const open = isSpeaking ? clamp01(voiceEnergy) : 0;
    if (open > 0.06) {
      const mw = (9 + open * 6.5) * scale;
      const mh = (2.5 + open * 10.5) * scale;
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.ellipse(3.5 * scale, mouthY, mw, mh, 0, 0, Math.PI * 2);
      ctx.fill();

      if (open > 0.45) {
        ctx.fillStyle = '#dc6b6b';
        ctx.beginPath();
        ctx.ellipse(3.5 * scale, mouthY + mh * 0.45, mw * 0.55, mh * 0.42, 0, 0, Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, 3.5 * scale - mw * 0.62, mouthY - mh * 0.78, mw * 1.24, Math.min(4.2 * scale, mh * 0.52), 2.5 * scale);
      ctx.fill();

      ctx.strokeStyle = isFemale ? '#be5b64' : '#9a584a';
      ctx.lineWidth = 1.8 * scale;
      ctx.beginPath();
      ctx.ellipse(3.5 * scale, mouthY, mw, mh, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = isFemale ? '#b4535c' : '#8a4f42';
      ctx.lineWidth = 2.6 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (emotion === 'curious' || emotion === 'thinking') {
        ctx.moveTo(-6 * scale, mouthY + 1 * scale);
        ctx.quadraticCurveTo(4 * scale, mouthY + 3 * scale, 12 * scale, mouthY - 1 * scale);
      } else {
        ctx.moveTo(-8 * scale, mouthY - 1 * scale);
        ctx.quadraticCurveTo(3.5 * scale, mouthY + 7.5 * scale, 14 * scale, mouthY - 1 * scale);
      }
      ctx.stroke();
    }

    // Optional Face Mask / Ski Gaiter over lower face (drawn on top of mouth!)
    if (facewear.mask) {
      ctx.fillStyle = facewear.maskColor || '#1e293b';
      ctx.beginPath();
      ctx.moveTo(-28 * scale, 12 * scale);
      ctx.quadraticCurveTo(3 * scale, 7 * scale, 31 * scale, 12 * scale);
      ctx.bezierCurveTo(31 * scale, 32 * scale, 18 * scale, 45 * scale, 2 * scale, 46 * scale);
      ctx.bezierCurveTo(-15 * scale, 45 * scale, -28 * scale, 32 * scale, -28 * scale, 12 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.8 * scale;
      ctx.beginPath();
      ctx.moveTo(-28 * scale, 14 * scale); ctx.lineTo(-36 * scale, 6 * scale);
      ctx.moveTo(31 * scale, 14 * scale); ctx.lineTo(35 * scale, 6 * scale);
      ctx.stroke();
    }

    ctx.restore(); // end head

    // ---- 5. FRONT ARTICULATED ARM (Shoulder -> Elbow -> Forearm -> Natural Sculpted Hand) ----
    const shX = shoulderW - 10 * scale;
    const shY = 24 * scale;

    const restElbX = shX + (isSeated ? 10 : 12) * scale;
    const restElbY = (isSeated ? 92 : 88) * scale;
    const restHandX = isSeated ? (shX - 24 * scale) : (shX - 8 * scale);
    const restHandY = (isSeated ? 156 : 140) * scale;

    const talkElbX = shX + 16 * scale;
    const talkElbY = 82 * scale + microShift * 0.5;
    const talkHandX = shX + 36 * scale + voiceEnergy * 6 * scale;
    const talkHandY = 58 * scale - voiceEnergy * 9 * scale + microShift;

    const elbX = restElbX + (talkElbX - restElbX) * speakBlend;
    const elbY = restElbY + (talkElbY - restElbY) * speakBlend;
    const handX = restHandX + (talkHandX - restHandX) * speakBlend;
    const handY = restHandY + (talkHandY - restHandY) * speakBlend;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (isSleeveless) {
      ctx.strokeStyle = skin;
      ctx.lineWidth = armWidth * 0.88;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(elbX, elbY);
      ctx.lineTo(handX, handY);
      ctx.stroke();
    } else if (isShortSleeve) {
      // Bare skin arm + short sleeve upper shoulder cap
      ctx.strokeStyle = skin;
      ctx.lineWidth = armWidth * 0.88;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(elbX, elbY);
      ctx.lineTo(handX, handY);
      ctx.stroke();

      const slX = shX + (elbX - shX) * 0.54;
      const slY = shY + (elbY - shY) * 0.54;
      ctx.strokeStyle = outfit === 'labcoat' || outfit === 'chef' ? '#f8fafc' : shirt;
      ctx.lineWidth = armWidth * 1.06;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(slX, slY);
      ctx.stroke();
    } else {
      ctx.strokeStyle = outfit === 'varsity' || outfit === 'vest' ? '#f8fafc' : outfit === 'labcoat' || outfit === 'chef' || outfit === 'spacesuit' ? '#f8fafc' : outfit === 'wetsuit' ? (outfitSpec.secondaryColor || shirtDark) : shirt;
      ctx.lineWidth = armWidth * (outfit === 'puffer' || outfit === 'windbreaker' ? 1.14 : 1);
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(elbX, elbY);
      ctx.lineTo(handX, handY);
      ctx.stroke();

      ctx.strokeStyle = shirtDark;
      ctx.lineWidth = 2.2 * scale;
      ctx.beginPath();
      ctx.arc(elbX, elbY, 8 * scale, 0.4, 1.8);
      ctx.stroke();
    }

    // Sculpted natural hand (palm + thumb silhouette)
    ctx.save();
    ctx.translate(handX, handY);
    const armAngle = Math.atan2(handY - elbY, handX - elbX);
    ctx.rotate(armAngle);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(8 * scale, 0, 12 * scale, 8.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(6 * scale, -8 * scale, 6 * scale, 3.6 * scale, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore(); // end torso breath
    ctx.restore(); // end character root
  }

  // ---- Sleek Animated Live Smartphone Product / App Mockup ----
  function drawLiveProductMockup(ctx, cx, cy, scale, plan, activeStepIdx, localTime) {
    const pop = easeOutBack(localTime / 0.48);
    const pw = 215 * scale;
    const ph = 370 * scale;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pop, pop);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 32 * scale;
    ctx.shadowOffsetY = 14 * scale;

    roundRect(ctx, -pw / 2, -ph / 2, pw, ph, 28 * scale);
    ctx.fillStyle = '#0b0d12';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2.5 * scale;
    ctx.stroke();

    const pad = 9 * scale;
    const sw = pw - pad * 2;
    const sh = ph - pad * 2;
    roundRect(ctx, -sw / 2, -sh / 2, sw, sh, 20 * scale);
    ctx.fillStyle = '#131722';
    ctx.fill();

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
    ctx.fillText((plan.brand || 'App').slice(0, 22), -sw / 2 + 48 * scale, topY + 13 * scale, sw - 64 * scale);

    // Demo Title Banner
    const bannerY = topY + 38 * scale;
    roundRect(ctx, -sw / 2 + 14 * scale, bannerY, sw - 28 * scale, 46 * scale, 10 * scale);
    ctx.fillStyle = rgba(plan.accent, 0.2);
    ctx.fill();
    ctx.strokeStyle = rgba(plan.accent, 0.55);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(12.5 * scale)}px "Inter", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText((plan.appDemo && plan.appDemo.demoTitle) || plan.brand, 0, bannerY + 23 * scale, sw - 42 * scale);

    // 3 Concrete Animated Feature / Step Cards (wrapped cleanly to 2 lines)
    const steps = (plan.appDemo && plan.appDemo.steps) || ['Fast setup', 'Smart workflow', 'Instant results'];
    steps.slice(0, 3).forEach((stepText, idx) => {
      const sy = bannerY + 58 * scale + idx * 54 * scale;
      const isHighlighted = idx <= activeStepIdx;
      const cardPop = easeOutCubic((localTime - idx * 0.16) / 0.35);

      ctx.save();
      ctx.globalAlpha = 0.35 + 0.65 * cardPop;
      roundRect(ctx, -sw / 2 + 14 * scale, sy, sw - 28 * scale, 45 * scale, 10 * scale);
      ctx.fillStyle = isHighlighted ? rgba(plan.accent, 0.24) : '#1b2030';
      ctx.fill();
      ctx.strokeStyle = isHighlighted ? plan.accent : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = isHighlighted ? 1.8 : 1;
      ctx.stroke();

      ctx.fillStyle = isHighlighted ? '#22c55e' : '#334155';
      ctx.beginPath();
      ctx.arc(-sw / 2 + 31 * scale, sy + 22.5 * scale, 9 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(11 * scale)}px "Inter", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(isHighlighted ? '✓' : String(idx + 1), -sw / 2 + 31 * scale, sy + 23 * scale);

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
        ctx.fillText(stepLines[0], -sw / 2 + 46 * scale, sy + 22.5 * scale);
      } else {
        ctx.fillText(stepLines[0] || '', -sw / 2 + 46 * scale, sy + 15.5 * scale);
        ctx.fillText(stepLines[1] || '', -sw / 2 + 46 * scale, sy + 29.5 * scale);
      }
      ctx.restore();
    });

    const pCtaY = sh / 2 - 44 * scale;
    roundRect(ctx, -sw / 2 + 18 * scale, pCtaY, sw - 36 * scale, 32 * scale, 16 * scale);
    ctx.fillStyle = plan.accent;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(12 * scale)}px "Space Grotesk", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(plan.cta || 'Get Started', 0, pCtaY + 16.5 * scale, sw - 52 * scale);

    ctx.restore();
  }

  // ---- Speaker-Tagged Word-Highlighted Captions ----
  function drawCaptions(ctx, w, h, scene, speechProgress, plan, scale) {
    const words = String(scene.narration || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;

    // Speaker highlight colors: guarantee clear visual contrast between Person 1 and Person 2
    const voiceColors = {
      ava: '#f472b6', emma: '#c084fc', jenny: '#fb7185', aria: '#e879f9', michelle: '#34d399',
      guy: '#38bdf8', andrew: '#38bdf8', brian: '#fbbf24', christopher: '#60a5fa', eric: '#fb923c', steffan: '#a78bfa'
    };
    let highlightColor = plan.accent;
    if (plan.isDialogue) {
      const c0 = (plan.cast && plan.cast[0] && voiceColors[plan.cast[0].voice]) || '#f472b6';
      const c1 = (plan.cast && plan.cast[1] && voiceColors[plan.cast[1].voice]) || '#38bdf8';
      if (c0 === c1) {
        highlightColor = scene.speakerIdx === 0 ? '#f472b6' : '#38bdf8';
      } else {
        highlightColor = scene.speakerIdx === 0 ? c0 : c1;
      }
    }

    const chunkSize = 6;
    const totalChunks = Math.ceil(words.length / chunkSize);
    const activeWordIdx = Math.min(words.length - 1, Math.floor(clamp01(speechProgress) * words.length));
    const chunkIdx = Math.min(totalChunks - 1, Math.floor(activeWordIdx / chunkSize));
    const chunkWords = words.slice(chunkIdx * chunkSize, (chunkIdx + 1) * chunkSize);
    const localHighlight = activeWordIdx - chunkIdx * chunkSize;

    const isTallReels = h > w * 1.45;
    const isPortraitPost = !isTallReels && h > w * 1.15;
    const fontSize = Math.round((isTallReels ? 19.5 : isPortraitPost ? 20.5 : 22) * scale);
    ctx.save();
    ctx.font = `800 ${fontSize}px "Inter", sans-serif`;

    // Keep captions comfortably inside Instagram Reels, 4:5 Post & 1:1 crop safe width!
    const maxLineW = w * (isTallReels ? 0.74 : 0.82);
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

    const lineH = Math.round(fontSize * 1.34);
    const padY = Math.round(10 * scale);
    const padX = Math.round(15 * scale);
    const boxH = lines.length * lineH + padY * 2;
    const widest = lines.reduce((m, ln) => Math.max(m, ln.reduce((s, x) => s + x.w, 0) + spaceW * (ln.length - 1)), 0);
    const boxW = Math.min(w * (isTallReels ? 0.82 : 0.88), widest + padX * 2);
    const bx = (w - boxW) / 2;
    // On 9:16 Reels keep bottom edge above 77% (inside 1:1, 4:5 & IG Reels safe core!); on 4:5 keep 8% bottom safe margin
    const bottomSafe = isTallReels ? Math.round(h * 0.23) : isPortraitPost ? Math.round(h * 0.075) : Math.round(42 * scale);
    const by = h - bottomSafe - boxH;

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
    const isTallReels = h > w * 1.45;
    const isWide = w > h * 1.2;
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
    const voiceDur = scene.audioBuffer && scene.audioBuffer.duration > 0.2
      ? (scene.audioBuffer.duration / VOICE_PITCH_RATE)
      : Math.max(0.4, sceneDur - 0.16);
    const speechProgress = clamp01((localTime - VOICE_LEAD_IN) / voiceDur);
    const voiceEnergy = sampleVoiceEnergy(scene, localTime);

    // Keep the top progress bar & brand pill sleek and tight near the top edge on ALL formats (9:16, 4:5, 1:1, 16:9)
    const pad = Math.round(18 * scale);
    const topSafeY = isTallReels ? Math.round(24 * scale) : Math.round(14 * scale);
    const pillBottom = topSafeY + Math.round(44 * scale);
    // Keep interactive cards/phone/hook banner in the comfortable upper-center viewing band on tall 9:16 Reels
    const contentTopY = isTallReels ? Math.max(pillBottom + 14 * scale, Math.round(h * 0.145)) : (pillBottom + 8 * scale);

    // Subtle opening 0.95s pattern-interrupt zoom-settle (1.045 -> 1.0) so the first second immediately catches the eye!
    const introZoom = elapsedSec < 0.95 ? (1 + 0.045 * (1 - easeOutCubic(elapsedSec / 0.95))) : 1;
    ctx.save();
    if (introZoom > 1.0005) {
      ctx.translate(w / 2, h / 2);
      ctx.scale(introZoom, introZoom);
      ctx.translate(-w / 2, -h / 2);
    }

    // 1. Background Environment (18 rich built-ins OR any custom prompt-driven background!)
    drawEnvironment(ctx, w, h, plan.setting, plan.accent, elapsedSec, scale, plan);

    // 2. Grounded Characters at ONE Steady, Balanced Camera Distance (Standing OR Seated Directly on Benches!)
    const cast = plan.cast || [];
    const activeChar = cast[scene.speakerIdx] || cast[0];
    const shot = scene.shot || 'two-shot';
    const resolvedSetting = resolveIllustratedSetting(plan.setting, plan.customBackground);
    const benchType = getSeatedBenchType(resolvedSetting, plan);
    const isSeatedChar = Boolean(benchType) || resolvedSetting === 'car' || resolvedSetting === 'airplane';
    const isFullBodyView = isOpenFloorSetting(resolvedSetting) || Boolean(benchType);

    const charY = isTallReels
      ? h * (benchType ? 0.54 : isFullBodyView ? 0.565 : 0.60)
      : isVert
      ? h * (benchType ? 0.57 : isFullBodyView ? 0.60 : 0.66)
      : h * (benchType ? 0.49 : isFullBodyView ? 0.54 : 0.63);
    const steadyScale = scale * (isTallReels
      ? (isFullBodyView ? 0.71 : 0.81)
      : isVert
      ? (isFullBodyView ? 0.73 : 0.84)
      : (isFullBodyView ? 0.78 : 1.0));

    // Exact top-of-head clearance (accounts for hairstyles & hats!)
    const headTopY = charY - 122 * steadyScale;

    // Draw full-scale gondola bench, park bench, or living room sofa aligned directly under seated characters' hips!
    if (benchType) {
      drawSeatedBench(ctx, w, h, benchType, charY, steadyScale, plan.accent);
    }

    const pose = isSeatedChar ? 'seated' : 'standing';
    // Side-by-side clearance on 16:9 / 1:1 when showing a Phone Demo or CTA Finale so overlays NEVER cover faces!
    const isSideSplit = !isVert && (shot === 'phone-demo' || shot === 'cta-finale');
    const soloX = isSideSplit ? w * 0.27 : w * 0.5;
    const leftX = isTallReels ? w * 0.30 : (isSideSplit && isWide ? w * 0.19 : (isSideSplit ? w * 0.22 : w * 0.27));
    const rightX = isTallReels ? w * 0.70 : (isSideSplit && isWide && shot === 'phone-demo' ? w * 0.44 : (isSideSplit && isWide ? w * 0.81 : (isSideSplit ? w * 0.78 : w * 0.73)));
    const lookFront = shot === 'cta-finale' || shot === 'speaker-closeup' || !plan.isDialogue;

    if (shot === 'phone-demo') {
      if (isVert) {
        // Vertical (9:16 Reels & 4:5 Post): fit phone strictly inside the open space ABOVE headTopY & BELOW top HUD!
        const availH = Math.max(90 * scale, (headTopY - 12 * scale) - contentTopY);
        const phoneScale = Math.min(scale * 0.56, availH / 370);
        const phoneY = (contentTopY + headTopY - 12 * scale) / 2;
        drawLiveProductMockup(ctx, w * 0.5, phoneY, phoneScale, plan, scene.demoStepIdx, localTime);
        if (plan.isDialogue && cast.length >= 2) {
          drawCharacter(ctx, {
            x: leftX, y: charY, scale: steadyScale, facing: 1, showGroundShadow: isFullBodyView && !isSeatedChar, pose,
            character: cast[0], isSpeaking: scene.speakerIdx === 0, voiceEnergy: scene.speakerIdx === 0 ? voiceEnergy : 0,
            emotion: scene.speakerIdx === 0 ? scene.emotion : 'curious', elapsed: elapsedSec, localTime, charSeed: 1, lookAtCamera: false
          });
          drawCharacter(ctx, {
            x: rightX, y: charY, scale: steadyScale, facing: -1, showGroundShadow: isFullBodyView && !isSeatedChar, pose,
            character: cast[1], isSpeaking: scene.speakerIdx === 1, voiceEnergy: scene.speakerIdx === 1 ? voiceEnergy : 0,
            emotion: scene.speakerIdx === 1 ? scene.emotion : 'curious', elapsed: elapsedSec, localTime, charSeed: 2, lookAtCamera: false
          });
        } else {
          drawCharacter(ctx, {
            x: w * 0.5, y: charY, scale: steadyScale, facing: 1, showGroundShadow: isFullBodyView && !isSeatedChar, pose,
            character: activeChar, isSpeaking: true, voiceEnergy, emotion: scene.emotion, elapsed: elapsedSec, localTime, charSeed: 1, lookAtCamera: true
          });
        }
      } else if (plan.isDialogue && cast.length >= 2) {
        if (isWide) {
          // 16:9 Wide 2-person: both speakers cleanly on the left/center-left, phone cleanly on the open right!
          drawCharacter(ctx, {
            x: leftX, y: charY, scale: steadyScale * 0.94, facing: 1, showGroundShadow: isFullBodyView && !isSeatedChar, pose,
            character: cast[0], isSpeaking: scene.speakerIdx === 0, voiceEnergy: scene.speakerIdx === 0 ? voiceEnergy : 0,
            emotion: scene.speakerIdx === 0 ? scene.emotion : 'curious', elapsed: elapsedSec, localTime, charSeed: 1, lookAtCamera: false
          });
          drawCharacter(ctx, {
            x: rightX, y: charY, scale: steadyScale * 0.94, facing: -1, showGroundShadow: isFullBodyView && !isSeatedChar, pose,
            character: cast[1], isSpeaking: scene.speakerIdx === 1, voiceEnergy: scene.speakerIdx === 1 ? voiceEnergy : 0,
            emotion: scene.speakerIdx === 1 ? scene.emotion : 'curious', elapsed: elapsedSec, localTime, charSeed: 2, lookAtCamera: false
          });
          drawLiveProductMockup(ctx, w * 0.78, h * 0.44, scale * 0.68, plan, scene.demoStepIdx, localTime);
        } else {
          // 1:1 Square 2-person: speakers on left & right edges, compact phone neatly centered ABOVE/BETWEEN heads!
          drawCharacter(ctx, {
            x: leftX, y: charY, scale: steadyScale * 0.92, facing: 1, showGroundShadow: isFullBodyView && !isSeatedChar, pose,
            character: cast[0], isSpeaking: scene.speakerIdx === 0, voiceEnergy: scene.speakerIdx === 0 ? voiceEnergy : 0,
            emotion: scene.speakerIdx === 0 ? scene.emotion : 'curious', elapsed: elapsedSec, localTime, charSeed: 1, lookAtCamera: false
          });
          drawCharacter(ctx, {
            x: rightX, y: charY, scale: steadyScale * 0.92, facing: -1, showGroundShadow: isFullBodyView && !isSeatedChar, pose,
            character: cast[1], isSpeaking: scene.speakerIdx === 1, voiceEnergy: scene.speakerIdx === 1 ? voiceEnergy : 0,
            emotion: scene.speakerIdx === 1 ? scene.emotion : 'curious', elapsed: elapsedSec, localTime, charSeed: 2, lookAtCamera: false
          });
          drawLiveProductMockup(ctx, w * 0.5, h * 0.25, scale * 0.44, plan, scene.demoStepIdx, localTime);
        }
      } else {
        // 16:9 Wide & 1:1 Square Solo: speaker on left, phone cleanly on open right — ZERO face overlap!
        drawCharacter(ctx, {
          x: soloX, y: charY, scale: steadyScale, facing: 1, showGroundShadow: isFullBodyView && !isSeatedChar, pose,
          character: activeChar, isSpeaking: true, voiceEnergy, emotion: scene.emotion, elapsed: elapsedSec, localTime, charSeed: scene.speakerIdx + 1, lookAtCamera: false
        });
        drawLiveProductMockup(ctx, w * (isWide ? 0.74 : 0.73), h * 0.43, scale * (isWide ? 0.70 : 0.60), plan, scene.demoStepIdx, localTime);
      }
    } else if (plan.isDialogue && cast.length >= 2) {
      // Steady 2-Person Conversation Framing
      drawCharacter(ctx, {
        x: leftX, y: charY, scale: steadyScale, facing: 1, showGroundShadow: isFullBodyView && !isSeatedChar, pose,
        character: cast[0], isSpeaking: scene.speakerIdx === 0, voiceEnergy: scene.speakerIdx === 0 ? voiceEnergy : 0,
        emotion: shot === 'cta-finale' ? 'excited' : (scene.speakerIdx === 0 ? scene.emotion : 'curious'),
        elapsed: elapsedSec, localTime, charSeed: 1, lookAtCamera: lookFront
      });
      drawCharacter(ctx, {
        x: rightX, y: charY, scale: steadyScale, facing: -1, showGroundShadow: isFullBodyView && !isSeatedChar, pose,
        character: cast[1], isSpeaking: scene.speakerIdx === 1, voiceEnergy: scene.speakerIdx === 1 ? voiceEnergy : 0,
        emotion: shot === 'cta-finale' ? 'excited' : (scene.speakerIdx === 1 ? scene.emotion : 'curious'),
        elapsed: elapsedSec, localTime, charSeed: 2, lookAtCamera: lookFront
      });
    } else {
      // Steady Solo Framing (shifts smoothly to left on wide/square CTA finale so card sits cleanly beside them!)
      drawCharacter(ctx, {
        x: soloX, y: charY, scale: steadyScale, facing: 1, showGroundShadow: isFullBodyView && !isSeatedChar, pose,
        character: cast[0], isSpeaking: true, voiceEnergy,
        emotion: shot === 'cta-finale' ? 'excited' : scene.emotion,
        elapsed: elapsedSec, localTime, charSeed: 1, lookAtCamera: true
      });
    }

    // 3. Foreground Table / Car Dashboard / Props (locked at exact same height from frame 1 to end!)
    drawForegroundTable(ctx, w, h, plan.setting, plan.accent, elapsedSec, scale, plan);
    ctx.restore(); // end subtle opening zoom-settle

    // 3b. Scroll-Stopping Opening 3-5s Hook Headline Banner (Scene 1 ONLY, strictly clear of every face!)
    if (activeIdx === 0 && shot !== 'phone-demo' && shot !== 'cta-finale') {
      const headline = (plan.hookHeadline && plan.hookHeadline.trim())
        || (plan.offerBadge && plan.offerBadge.trim().toUpperCase())
        || 'WHY MOST OPTIONS FALL SHORT';
      const showDur = Math.min(sceneDur, 4.4);
      const fadeIn = easeOutBack(Math.min(1, localTime / 0.36));
      const fadeOut = localTime > showDur - 0.35 ? clamp01((showDur - localTime) / 0.35) : 1;
      if (fadeOut > 0.02) {
        ctx.save();
        ctx.globalAlpha = fadeOut;
        const hFont = Math.round((isWide ? 14 : isTallReels ? 14.5 : 15) * scale);
        ctx.font = `800 ${hFont}px "Space Grotesk", sans-serif`;
        const maxBannerW = isWide ? w * 0.44 : w * (isTallReels ? 0.78 : 0.82);
        const textW = Math.min(maxBannerW - 36 * scale, ctx.measureText(headline).width);
        const banW = textW + 36 * scale;
        const banH = Math.round(38 * scale);

        // Place strictly clear of character faces & brand pill across ALL 4 ratios!
        let banX = w / 2;
        let banY = (contentTopY + headTopY - 12 * scale) / 2;
        if (isWide) {
          // Top-right across from brand pill — 100% clear of center/side speakers!
          banX = w - pad - banW / 2;
          banY = topSafeY + Math.round(26 * scale);
        } else {
          // Clamp strictly above headTopY - 12*scale and below contentTopY
          banY = Math.min(headTopY - 12 * scale - banH / 2, Math.max(contentTopY + banH / 2, banY));
        }

        ctx.translate(banX, banY);
        ctx.scale(fadeIn, fadeIn);

        roundRect(ctx, -banW / 2, -banH / 2, banW, banH, 10 * scale);
        ctx.fillStyle = 'rgba(9, 12, 20, 0.88)';
        ctx.fill();
        ctx.strokeStyle = rgba(plan.accent, 0.75);
        ctx.lineWidth = 1.8 * scale;
        ctx.stroke();

        // Crisp glowing accent bar on left edge
        roundRect(ctx, -banW / 2 + 6 * scale, -banH / 2 + 7 * scale, 4.5 * scale, banH - 14 * scale, 2.5 * scale);
        ctx.fillStyle = plan.accent;
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(headline, 4 * scale, 0.5, banW - 26 * scale);
        ctx.restore();
      }
    }

    // 4. CTA Card — Strictly Non-Overlapping Placement (beside speaker on Wide/Square, strictly above head on Vertical!)
    if (shot === 'cta-finale') {
      const enter = easeOutBack(localTime / 0.48);
      const hasBadge = Boolean(plan.offerBadge && plan.offerBadge.trim());
      const rawCardH = (hasBadge ? 168 : 144) * scale;
      let cardX = w / 2;
      let cardY;
      let cardW;
      let cardFit = 1;

      if (isVert) {
        // Strictly inside the open vertical space between top HUD & character headTopY!
        const topLim = contentTopY;
        const botLim = headTopY - 12 * scale;
        const availH = Math.max(88 * scale, botLim - topLim);
        cardFit = Math.min(1, availH / rawCardH);
        cardY = (topLim + botLim) / 2;
        cardW = Math.min(w * (isTallReels ? 0.78 : 0.84), 390 * scale);
      } else if (!plan.isDialogue || cast.length < 2) {
        // Wide (16:9) & Square (1:1) Solo: character is on left (0.27w), card sits cleanly on right!
        cardX = w * (isWide ? 0.69 : 0.70);
        cardY = h * 0.40;
        cardW = isWide ? Math.min(w * 0.44, 380 * scale) : Math.min(w * 0.50, 290 * scale);
        cardFit = isWide ? 0.94 : 0.84;
      } else {
        // Wide (16:9) & Square (1:1) 2-person: speakers on far left & right, compact card sits cleanly between/above!
        cardX = w * 0.5;
        cardY = isWide ? h * 0.34 : Math.max(pillBottom + 62 * scale, (pillBottom + headTopY) / 2);
        cardW = isWide ? Math.min(w * 0.36, 330 * scale) : Math.min(w * 0.56, 320 * scale);
        cardFit = isWide ? 0.86 : Math.min(0.78, Math.max(0.62, ((headTopY - pillBottom) / rawCardH)));
      }

      ctx.save();
      ctx.translate(cardX, cardY);
      ctx.scale(enter * cardFit, enter * cardFit);

      const cardH = Math.round(rawCardH);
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
        ctx.fillText(badgeText, 0, -cardH / 2 + 28 * scale, bdw - 14 * scale);
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(28 * scale)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(plan.brand, 0, (hasBadge ? -12 : -24) * scale, cardW - 36 * scale);

      const pulse = 1 + 0.025 * Math.sin(elapsedSec * 5.5);
      ctx.save();
      ctx.translate(0, (hasBadge ? 42 : 30) * scale);
      ctx.scale(pulse, pulse);
      const ctaText = (plan.cta || 'Try It Now') + '  →';
      ctx.font = `800 ${Math.round(19 * scale)}px "Space Grotesk", sans-serif`;
      const maxBtnW = cardW - 32 * scale;
      const bw = Math.min(maxBtnW, Math.max(185 * scale, ctx.measureText(ctaText).width + 44 * scale));
      const bh = Math.round(46 * scale);
      roundRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
      ctx.fillStyle = plan.accent;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(ctaText, 0, 1, bw - 24 * scale);
      ctx.restore();

      ctx.restore();
    }

    // 5. Top Progress Segments + Brand Pill (on 9:16 kept inside y=20%+ so even an IG 1:1/4:5 Post crop never cuts it off!)
    const gap = Math.round(5 * scale);
    const segW = (w - pad * 2 - gap * (scenes.length - 1)) / scenes.length;
    const barH = Math.max(3, Math.round(3.5 * scale));
    scenes.forEach((_, idx) => {
      const sx = pad + idx * (segW + gap);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      roundRect(ctx, sx, topSafeY, segW, barH, barH / 2);
      ctx.fill();
      const fill = idx < activeIdx ? 1 : idx === activeIdx ? sceneProgress : 0;
      if (fill > 0) {
        ctx.fillStyle = idx === activeIdx ? plan.accent : '#ffffff';
        roundRect(ctx, sx, topSafeY, segW * fill, barH, barH / 2);
        ctx.fill();
      }
    });

    ctx.save();
    const bLabel = (plan.brand || 'QUICK CREATE').toUpperCase();
    ctx.font = `700 ${Math.round(13.5 * scale)}px "Space Grotesk", sans-serif`;
    const maxPillW = w - pad * 2;
    const bw = Math.min(maxPillW, ctx.measureText(bLabel).width + 24 * scale);
    const bh = Math.round(28 * scale);
    const pillY = topSafeY + Math.round(12 * scale);
    roundRect(ctx, pad, pillY, bw, bh, bh / 2);
    ctx.fillStyle = 'rgba(9, 10, 15, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bLabel, pad + bw / 2, pillY + bh / 2 + 0.5, bw - 18 * scale);
    ctx.restore();

    // 6. Captions
    drawCaptions(ctx, w, h, scene, speechProgress, plan, scale);

    return activeIdx;
  }

  // ---- Studio Vocal EQ + Deep Warm Background Groove Engine ----
  // Tuned to sit softly behind spoken voices: deep sub-bass, warm low-mid chords,
  // muffled brush percussion, and a 1.15 kHz master low-pass so nothing ever sounds high-pitched.
  const BEAT_PRESETS = {
    upbeat: {
      bpm: 102,
      swing: 0.03,
      masterVol: 0.13,
      chords: [
        [130.81, 164.81, 196.0, 246.94],   // Cmaj7 (warm low-mid)
        [98.0, 146.83, 196.0, 246.94],     // G
        [110.0, 164.81, 196.0, 261.63],    // Am7
        [87.31, 130.81, 174.61, 220.0]     // Fmaj7
      ],
      bass: [65.41, 49.0, 55.0, 43.65],
      kick:   [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      snare:  [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      snareStyle: 'soft',
      hat:    [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
      bassPat:[1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0],
      stabPat:[1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      pluckNotes: [null, null, 2, null, null, null, null, null, null, null, 1, null, null, null, null, null],
      chordWave: 'sine',
      chordCutoff: 640
    },
    lofi: {
      bpm: 80,
      swing: 0.08,
      masterVol: 0.13,
      chords: [
        [116.54, 146.83, 174.61, 220.0],   // Bbmaj7
        [110.0, 130.81, 164.81, 196.0],    // Am7
        [98.0, 116.54, 146.83, 174.61],    // Gm7
        [87.31, 110.0, 130.81, 164.81]     // Fmaj7
      ],
      bass: [58.27, 55.0, 49.0, 43.65],
      kick:   [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],
      snare:  [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      snareStyle: 'lofi',
      hat:    [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      bassPat:[1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      stabPat:[1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      pluckNotes: [null, null, null, null, null, null, 2, null, null, null, null, null, null, null, 1, null],
      chordWave: 'sine',
      chordCutoff: 520
    },
    hiphop: {
      bpm: 88,
      swing: 0.04,
      masterVol: 0.14,
      chords: [
        [110.0, 130.81, 164.81],           // Am (deep)
        [87.31, 130.81, 164.81],           // Fmaj7
        [98.0, 116.54, 146.83],            // Gm
        [82.41, 123.47, 164.81]            // Em
      ],
      bass: [55.0, 43.65, 49.0, 41.2],
      kick:   [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      snare:  [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      snareStyle: 'lofi',
      hat:    [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0],
      bassPat:[1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      stabPat:[1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      pluckNotes: [null, null, null, null, null, null, 1, null, null, null, null, null, null, null, 0, null],
      chordWave: 'sine',
      chordCutoff: 560,
      is808: true
    },
    acoustic: {
      bpm: 94,
      swing: 0.03,
      masterVol: 0.13,
      chords: [
        [98.0, 146.83, 196.0, 246.94],     // G (warm guitar body)
        [110.0, 146.83, 185.0, 220.0],     // D/A
        [82.41, 123.47, 164.81, 196.0],    // Em7
        [130.81, 164.81, 196.0, 246.94]    // Cmaj7
      ],
      bass: [49.0, 55.0, 41.2, 65.41],
      kick:   [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      snare:  [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      snareStyle: 'rim',
      hat:    [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0],
      bassPat:[1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      stabPat:[1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
      pluckNotes: [null, null, 1, null, null, null, 2, null, null, null, 1, null, null, null, 0, null],
      chordWave: 'triangle',
      chordCutoff: 620,
      strum: true
    },
    tropical: {
      bpm: 98,
      swing: 0.03,
      masterVol: 0.13,
      chords: [
        [110.0, 130.81, 164.81, 196.0],    // Am7
        [87.31, 130.81, 174.61, 220.0],    // Fmaj7
        [130.81, 164.81, 196.0, 246.94],   // Cmaj7
        [98.0, 146.83, 196.0, 246.94]      // G
      ],
      bass: [55.0, 43.65, 65.41, 49.0],
      kick:   [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      snare:  [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      snareStyle: 'soft',
      hat:    [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
      bassPat:[1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      stabPat:[1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      pluckNotes: [null, null, 2, null, null, null, 1, null, null, null, 2, null, null, null, 0, null],
      chordWave: 'sine',
      chordCutoff: 680,
      marimba: true
    },
    cinematic: {
      bpm: 100,
      swing: 0.0,
      masterVol: 0.13,
      chords: [
        [110.0, 146.83, 174.61, 220.0],    // Dm7/A
        [116.54, 146.83, 174.61, 220.0],   // Bbmaj7
        [87.31, 130.81, 174.61, 220.0],    // F
        [98.0, 130.81, 164.81, 196.0]      // C/G
      ],
      bass: [55.0, 58.27, 43.65, 49.0],
      kick:   [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      snare:  [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      snareStyle: 'soft',
      hat:    [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
      bassPat:[1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      stabPat:[1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      pluckNotes: [null, null, null, null, 2, null, null, null, null, null, null, null, 1, null, null, null],
      chordWave: 'triangle',
      chordCutoff: 540,
      pulseBass: true
    }
  };

  class CommercialAudioMixer {
    constructor() {
      this.ctx = null;
      this.voiceBus = null;
      this.musicBus = null;
      this.musicGain = null;
      this.noiseBuffer = null;
      this.masterGain = null;
      this.mediaDest = null;
      this.activeNodes = [];
      this.musicTimer = null;
      this.playbackToken = 0;
    }

    ensureContext() {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) {
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.94;

        // Clean, transparent broadcast vocal EQ tailored for Kokoro-82M / Supertonic WAV
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 65;

        const warmth = this.ctx.createBiquadFilter();
        warmth.type = 'lowshelf';
        warmth.frequency.value = 190;
        warmth.gain.value = 2.8;

        const deHarsh = this.ctx.createBiquadFilter();
        deHarsh.type = 'peaking';
        deHarsh.frequency.value = 3500;
        deHarsh.Q.value = 1.0;
        deHarsh.gain.value = -2.2;

        const silkyTop = this.ctx.createBiquadFilter();
        silkyTop.type = 'highshelf';
        silkyTop.frequency.value = 7500;
        silkyTop.gain.value = -2.5;

        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.knee.value = 20;
        comp.ratio.value = 2.2;
        comp.attack.value = 0.015;
        comp.release.value = 0.22;

        hp.connect(warmth);
        warmth.connect(deHarsh);
        deHarsh.connect(silkyTop);
        silkyTop.connect(comp);
        comp.connect(this.masterGain);
        this.voiceBus = hp;

        // Warm, deep background music bus: rich low-end boost + silky 1.15 kHz low-pass
        // so the beat sits softly & deeply behind spoken voices with ZERO high-pitched squeaks!
        const musicWarm = this.ctx.createBiquadFilter();
        musicWarm.type = 'lowshelf';
        musicWarm.frequency.value = 140;
        musicWarm.gain.value = 3.6;

        const musicScoop = this.ctx.createBiquadFilter();
        musicScoop.type = 'peaking';
        musicScoop.frequency.value = 2000;
        musicScoop.Q.value = 0.85;
        musicScoop.gain.value = -6.0;

        const musicLowpass = this.ctx.createBiquadFilter();
        musicLowpass.type = 'lowpass';
        musicLowpass.frequency.value = 1150;
        musicLowpass.Q.value = 0.5;

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.13;

        musicWarm.connect(musicScoop);
        musicScoop.connect(musicLowpass);
        musicLowpass.connect(this.musicGain);
        this.musicGain.connect(this.masterGain);
        this.musicBus = musicWarm;

        // Pre-bake 1 second of crisp white noise for studio snares, claps, rimshots & hi-hats
        const sr = this.ctx.sampleRate || 44100;
        this.noiseBuffer = this.ctx.createBuffer(1, sr, sr);
        const ch = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < sr; i++) ch[i] = Math.random() * 2 - 1;

        this.masterGain.connect(this.ctx.destination);
        if (typeof this.ctx.createMediaStreamDestination === 'function') {
          this.mediaDest = this.ctx.createMediaStreamDestination();
          this.masterGain.connect(this.mediaDest);
        }
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    trimAudioSilence(audioBuffer) {
      if (!audioBuffer || !this.ctx || audioBuffer.length < 400) return audioBuffer;
      const sr = audioBuffer.sampleRate;
      const chCount = audioBuffer.numberOfChannels || 1;
      const len = audioBuffer.length;
      const edgeThresh = 0.005; // Ultra-sensitive so soft opening 's', 'h', 'f', 'th', 'p' consonants are NEVER clipped!
      let start = 0;
      let end = len - 1;

      outerStart:
      for (let i = 0; i < len; i += 16) {
        for (let c = 0; c < chCount; c++) {
          if (Math.abs(audioBuffer.getChannelData(c)[i]) > edgeThresh) {
            start = i;
            break outerStart;
          }
        }
      }

      outerEnd:
      for (let i = len - 1; i >= start; i -= 16) {
        for (let c = 0; c < chCount; c++) {
          if (Math.abs(audioBuffer.getChannelData(c)[i]) > edgeThresh) {
            end = i;
            break outerEnd;
          }
        }
      }

      // 1. Trim leading & trailing dead silence cleanly with generous cushions (70ms lead-in + 135ms natural tail — ZERO abrupt cutoffs!)
      const trimStart = Math.max(0, start - Math.floor(sr * 0.07));
      const trimEnd = Math.min(len, end + Math.floor(sr * 0.135));
      if (trimEnd - trimStart < Math.floor(sr * 0.18)) return audioBuffer;

      // 2. Gently compress ONLY truly dead awkward pauses (>=420ms of silence) to a natural 180ms breath
      //    using a smooth 28ms half-cosine crossfade — NEVER cuts off soft syllables or consonants!
      const win = Math.max(64, Math.floor(sr * 0.01)); // 10ms analysis windows
      const midThresh = 0.005;
      const maxSilentWins = 42; // >=420ms dead silence triggers gentle compression
      const keepSilentSamples = Math.floor(sr * 0.18); // natural 180ms conversational breath
      const fadeSamples = Math.max(64, Math.floor(sr * 0.028)); // 28ms silky half-cosine crossfade

      const segments = [];
      let segStart = trimStart;
      let silRunStart = -1;
      let silWins = 0;

      for (let pos = trimStart; pos < trimEnd; pos += win) {
        const wEnd = Math.min(trimEnd, pos + win);
        let peak = 0;
        for (let c = 0; c < chCount; c++) {
          const ch = audioBuffer.getChannelData(c);
          for (let i = pos; i < wEnd; i += 4) {
            const v = Math.abs(ch[i]);
            if (v > peak) peak = v;
          }
        }
        if (peak < midThresh) {
          if (silRunStart === -1) silRunStart = pos;
          silWins += 1;
        } else {
          if (silRunStart !== -1 && silWins >= maxSilentWins) {
            const gapLen = pos - silRunStart;
            if (gapLen > keepSilentSamples + fadeSamples * 2) {
              const halfKeep = Math.floor(keepSilentSamples / 2);
              const cutA = Math.min(pos, silRunStart + halfKeep);
              const cutB = Math.max(cutA, pos - (keepSilentSamples - halfKeep));
              if (cutA > segStart) segments.push([segStart, cutA]);
              segStart = cutB;
            }
          }
          silRunStart = -1;
          silWins = 0;
        }
      }
      if (trimEnd > segStart) segments.push([segStart, trimEnd]);

      // Compute final stitched sample length (accounting for crossfade overlaps between segments)
      let outLen = 0;
      for (let s = 0; s < segments.length; s++) {
        const segLen = segments[s][1] - segments[s][0];
        outLen += s === 0 ? segLen : Math.max(0, segLen - Math.min(fadeSamples, segLen));
      }
      if (outLen < Math.floor(sr * 0.18)) return audioBuffer;

      const outBuf = this.ctx.createBuffer(chCount, outLen, sr);
      for (let c = 0; c < chCount; c++) {
        const src = audioBuffer.getChannelData(c);
        const dst = outBuf.getChannelData(c);
        let writePos = 0;
        for (let s = 0; s < segments.length; s++) {
          const [a, b] = segments[s];
          const segLen = b - a;
          if (s === 0) {
            dst.set(src.subarray(a, b), 0);
            writePos = segLen;
          } else {
            const ov = Math.min(fadeSamples, segLen, writePos);
            const ovStart = writePos - ov;
            for (let k = 0; k < ov; k++) {
              const t = 0.5 - 0.5 * Math.cos((Math.PI * k) / ov);
              dst[ovStart + k] = dst[ovStart + k] * (1 - t) + src[a + k] * t;
            }
            if (segLen > ov) {
              dst.set(src.subarray(a + ov, b), writePos);
              writePos += segLen - ov;
            }
          }
        }
        // Silky edge fade-in (18ms) and fade-out (38ms) so NO clip ever clicks or cuts off abruptly!
        const fi = Math.min(Math.floor(sr * 0.018), Math.floor(outLen * 0.15));
        const fo = Math.min(Math.floor(sr * 0.038), Math.floor(outLen * 0.2));
        for (let k = 0; k < fi; k++) dst[k] *= k / fi;
        for (let k = 0; k < fo; k++) dst[outLen - 1 - k] *= k / fo;
      }
      return outBuf;
    }

    getPlayedDuration(audioBuffer) {
      if (!audioBuffer || !audioBuffer.duration) return 0;
      return audioBuffer.duration / VOICE_PITCH_RATE;
    }

    async decodeMp3Blob(blob) {
      const ctx = this.ensureContext();
      if (!ctx) return null;
      const arr = await blob.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr.slice(0));
      return this.trimAudioSilence(decoded);
    }

    getStream() {
      this.ensureContext();
      return this.mediaDest ? this.mediaDest.stream : null;
    }

    _trackNode(node) {
      this.activeNodes.push(node);
      node.onended = () => {
        const i = this.activeNodes.indexOf(node);
        if (i !== -1) this.activeNodes.splice(i, 1);
      };
    }

    // ---- Deep, Warm Background Beat Instruments ----
    _triggerKick(t, is808) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(is808 ? 102 : 108, t);
      osc.frequency.exponentialRampToValueAtTime(is808 ? 38 : 42, t + (is808 ? 0.085 : 0.065));
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(is808 ? 0.68 : 0.6, t + 0.007);
      g.gain.exponentialRampToValueAtTime(0.001, t + (is808 ? 0.36 : 0.22));
      osc.connect(g);
      g.connect(this.musicBus);
      this._trackNode(osc);
      osc.start(t);
      osc.stop(t + (is808 ? 0.38 : 0.24));
    }

    _triggerSnare(t, style) {
      const ctx = this.ctx;
      if (!this.noiseBuffer) return;

      // Muffled warm studio brush/snap (bandpassed low so it never sounds bright or harsh)
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = style === 'rim' ? 920 : style === 'lofi' ? 720 : 840;
      filt.Q.value = 1.4;

      const g = ctx.createGain();
      const peak = style === 'rim' ? 0.14 : 0.16;
      const dec = style === 'rim' ? 0.05 : 0.1;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + dec);

      src.connect(filt);
      filt.connect(g);
      g.connect(this.musicBus);
      this._trackNode(src);
      src.start(t);
      src.stop(t + dec + 0.02);

      // Deep warm drum body
      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'sine';
      body.frequency.setValueAtTime(style === 'rim' ? 210 : 145, t);
      body.frequency.exponentialRampToValueAtTime(style === 'rim' ? 115 : 82, t + 0.05);
      bg.gain.setValueAtTime(0.22, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      body.connect(bg);
      bg.connect(this.musicBus);
      this._trackNode(body);
      body.start(t);
      body.stop(t + 0.11);
    }

    _triggerHat(t, accent) {
      const ctx = this.ctx;
      if (!this.noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2400; // Soft warm brushed shaker instead of piercing 7.4kHz sizzle
      bp.Q.value = 1.2;
      const g = ctx.createGain();
      const dec = accent ? 0.045 : 0.026;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(accent ? 0.055 : 0.038, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, t + dec);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.musicBus);
      this._trackNode(src);
      src.start(t);
      src.stop(t + dec + 0.015);
    }

    _triggerBass(t, freq, dur, isPulse, is808) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = isPulse ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(isPulse ? 280 : 220, t);
      filt.frequency.exponentialRampToValueAtTime(120, t + Math.max(0.08, dur));

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(is808 ? 0.52 : 0.44, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(filt);
      filt.connect(g);
      g.connect(this.musicBus);
      this._trackNode(osc);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    _triggerChord(t, freqs, dur, wave, cutoff, strum) {
      const ctx = this.ctx;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(cutoff, t);
      filt.frequency.exponentialRampToValueAtTime(Math.max(240, cutoff * 0.5), t + dur);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.035);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);

      filt.connect(g);
      g.connect(this.musicBus);

      freqs.forEach((f, i) => {
        const delay = strum ? i * 0.018 : 0;
        const osc = ctx.createOscillator();
        osc.type = wave || 'sine';
        osc.frequency.setValueAtTime(f, t + delay);
        osc.detune.value = (i % 2 === 0 ? -3 : 3);
        osc.connect(filt);
        this._trackNode(osc);
        osc.start(t + delay);
        osc.stop(t + delay + dur + 0.04);
      });
    }

    _triggerPluck(t, freq) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      filt.type = 'lowpass';
      filt.frequency.value = 620;

      const dec = 0.24;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + dec);

      osc.connect(filt);
      filt.connect(g);
      g.connect(this.musicBus);
      this._trackNode(osc);
      osc.start(t);
      osc.stop(t + dec + 0.03);
    }

    stop() {
      this.playbackToken += 1;
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      this.activeNodes.forEach((n) => {
        try { n.stop(); } catch {}
        try { n.disconnect(); } catch {}
      });
      this.activeNodes = [];
    }

    async startPlayback(scenes, startOffsetSec, muteSpeakers, musicVibe, seedText) {
      this.stop();
      const token = this.playbackToken;
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        try { await ctx.resume(); } catch {}
      }
      if (this.playbackToken !== token) return;

      try {
        this.masterGain.disconnect();
        if (!muteSpeakers) this.masterGain.connect(ctx.destination);
        if (this.mediaDest) this.masterGain.connect(this.mediaDest);
      } catch {}

      const now = ctx.currentTime + 0.05;
      let acc = 0;

      (scenes || []).forEach((scene) => {
        const dur = scene.actualDuration || scene.duration || 4;
        const start = acc;
        acc += dur;
        if (!scene.audioBuffer) return;

        const vStart = start + VOICE_LEAD_IN;
        const playedDur = scene.audioBuffer.duration / VOICE_PITCH_RATE;
        if (vStart + playedDur <= startOffsetSec) return;

        const src = ctx.createBufferSource();
        src.buffer = scene.audioBuffer;
        src.playbackRate.value = VOICE_PITCH_RATE;
        src.connect(this.voiceBus || this.masterGain);
        this._trackNode(src);

        if (vStart >= startOffsetSec) {
          src.start(now + (vStart - startOffsetSec), 0);
        } else {
          const skip = (startOffsetSec - vStart) * VOICE_PITCH_RATE;
          if (skip < scene.audioBuffer.duration - 0.05) src.start(now, skip);
        }
      });

      // Multi-track lookahead step-sequenced commercial beat (skip when musicVibe === 'none')
      const vibeKey = String(musicVibe || 'upbeat').toLowerCase();
      if (vibeKey === 'none') return;
      const preset = BEAT_PRESETS[vibeKey] || BEAT_PRESETS.upbeat;

      // Subtle brand-seeded downward pitch variation (-3..0 semitones) so every business stays warm & deep!
      let hash = 0;
      const seedStr = String(seedText || '');
      for (let i = 0; i < seedStr.length; i++) hash = ((hash * 31) + seedStr.charCodeAt(i)) | 0;
      const semis = [-3, -2, -1, 0][Math.abs(hash) % 4];
      const transpose = Math.pow(2, semis / 12);

      if (this.musicGain) {
        this.musicGain.gain.setValueAtTime(0.001, now);
        this.musicGain.gain.linearRampToValueAtTime(preset.masterVol, now + 0.28);
      }

      const stepDur = 60 / preset.bpm / 4; // 16th-note duration in seconds
      let stepIdx = Math.max(0, Math.floor((startOffsetSec || 0) / stepDur));
      let nextTime = now;

      const scheduleStep = (idx, baseT) => {
        const s = idx % 16;
        const bar = Math.floor(idx / 16) % preset.chords.length;
        const swingOffset = (s % 2 === 1) ? stepDur * preset.swing : 0;
        const t = baseT + swingOffset;

        if (preset.kick[s]) this._triggerKick(t, Boolean(preset.is808));
        if (preset.snare[s]) this._triggerSnare(t, preset.snareStyle);
        if (preset.hat[s]) this._triggerHat(t, s === 14);

        const chord = preset.chords[bar].map((f) => f * transpose);
        if (preset.bassPat[s]) {
          const bassFreq = preset.bass[bar] * transpose;
          const bDur = preset.pulseBass ? stepDur * 1.4 : stepDur * 2.6;
          this._triggerBass(t, bassFreq, bDur, Boolean(preset.pulseBass), Boolean(preset.is808));
        }
        if (preset.stabPat[s]) {
          const cDur = stepDur * 5.2;
          this._triggerChord(t, chord, cDur, preset.chordWave, preset.chordCutoff, Boolean(preset.strum));
        }
        const pNote = preset.pluckNotes[s];
        if (pNote !== null && pNote !== undefined) {
          // Keep warm accents in the exact same low-mid octave — never pitched up an octave!
          const f = chord[pNote % chord.length];
          this._triggerPluck(t, f);
        }
      };

      const pump = () => {
        if (!this.ctx || this.playbackToken !== token) return;
        const horizon = this.ctx.currentTime + 0.22;
        while (nextTime < horizon) {
          scheduleStep(stepIdx, nextTime);
          nextTime += stepDur;
          stepIdx += 1;
        }
      };

      pump();
      this.musicTimer = setInterval(pump, 45);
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
