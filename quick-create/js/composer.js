(function (global) {
  'use strict';

  const QuickCreate = (global.QuickCreate = global.QuickCreate || {});

  const RATIO_CONFIG = {
    '9:16': { previewW: 540, previewH: 960, exportW: 720, exportH: 1280, cssClass: 'ratio-9-16' },
    '1:1': { previewW: 720, previewH: 720, exportW: 900, exportH: 900, cssClass: 'ratio-1-1' },
    '16:9': { previewW: 960, previewH: 540, exportW: 1280, exportH: 720, cssClass: 'ratio-16-9' }
  };

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function easeOutCubic(t) {
    const x = clamp01(t);
    return 1 - Math.pow(1 - x, 3);
  }

  function hexToRgb(hex) {
    const clean = (hex || '#6366f1').replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
    const n = parseInt(full, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgba(hex, a) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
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

  function drawKenBurnsImage(ctx, img, w, h, motion, progress, alpha) {
    if (!img || !img.naturalWidth) return;
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();

    const p = clamp01(progress);
    let zoom = 1.06;
    let panX = 0;
    let panY = 0;

    if (motion === 'zoom-in') {
      zoom = 1.04 + p * 0.12;
      panY = -p * h * 0.018;
    } else if (motion === 'zoom-out') {
      zoom = 1.16 - p * 0.11;
    } else if (motion === 'pan-right') {
      zoom = 1.12;
      panX = (p - 0.5) * w * 0.07;
    } else if (motion === 'pan-left') {
      zoom = 1.12;
      panX = (0.5 - p) * w * 0.07;
    }

    const drawW = w * zoom;
    const drawH = h * zoom;
    const dx = -(drawW - w) / 2 + panX;
    const dy = -(drawH - h) / 2 + panY;

    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = drawW / drawH;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (imgRatio > boxRatio) {
      sw = img.naturalHeight * boxRatio;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth / boxRatio;
      sy = (img.naturalHeight - sh) / 2;
    }

    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, drawW, drawH);
    ctx.restore();
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let cur = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = cur + ' ' + words[i];
      if (ctx.measureText(test).width <= maxW) {
        cur = test;
      } else {
        lines.push(cur);
        cur = words[i];
        if (maxLines && lines.length >= maxLines - 1) {
          let rest = [cur, ...words.slice(i + 1)].join(' ');
          while (rest.length > 4 && ctx.measureText(rest + '…').width > maxW) rest = rest.slice(0, -1);
          lines.push(rest + '…');
          return lines;
        }
      }
    }
    lines.push(cur);
    return lines;
  }

  function drawSceneVisual(ctx, w, h, scene, progress, alpha, palette) {
    if (scene.image && scene.image.naturalWidth) {
      drawKenBurnsImage(ctx, scene.image, w, h, scene.motion || 'zoom-in', progress, alpha);
    } else {
      // Rich fallback atmospheric gradient if an individual image fails
      ctx.save();
      ctx.globalAlpha = clamp01(alpha);
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, palette.bg || '#111827');
      grad.addColorStop(1, rgba(palette.accent || '#6366f1', 0.45));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  function drawKaraokeCaptions(ctx, w, h, narration, sceneProgress, accent, scale, speakerName, isDialogue, speakerVoice) {
    const words = String(narration || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;

    // Distinct highlight color per speaker when 2 people are talking!
    const voiceColors = { ava: '#f472b6', emma: '#c084fc', andrew: '#38bdf8', brian: '#fbbf24' };
    const highlightColor = isDialogue
      ? (voiceColors[speakerVoice] || accent)
      : accent;

    // Show clean 6-word chunks synced across the scene's speaking progress
    const chunkSize = 6;
    const totalChunks = Math.ceil(words.length / chunkSize);
    const activeWordIdx = Math.min(words.length - 1, Math.floor(clamp01(sceneProgress / 0.92) * words.length));
    const chunkIdx = Math.min(totalChunks - 1, Math.floor(activeWordIdx / chunkSize));
    const chunkWords = words.slice(chunkIdx * chunkSize, (chunkIdx + 1) * chunkSize);
    const localHighlight = activeWordIdx - chunkIdx * chunkSize;

    const fontSize = Math.round(23 * scale);
    ctx.save();
    ctx.font = `800 ${fontSize}px "Inter", sans-serif`;

    const maxLineW = w * 0.84;
    const lines = [];
    let currentLine = [];
    let currentW = 0;
    const spaceW = ctx.measureText(' ').width;

    chunkWords.forEach((word, idx) => {
      const ww = ctx.measureText(word).width;
      if (currentLine.length > 0 && currentW + spaceW + ww > maxLineW) {
        lines.push(currentLine);
        currentLine = [{ word, idx, w: ww }];
        currentW = ww;
      } else {
        currentLine.push({ word, idx, w: ww });
        currentW += (currentLine.length > 1 ? spaceW : 0) + ww;
      }
    });
    if (currentLine.length) lines.push(currentLine);

    const lineH = Math.round(fontSize * 1.38);
    const boxPadY = Math.round(14 * scale);
    const boxPadX = Math.round(20 * scale);
    const boxH = lines.length * lineH + boxPadY * 2;
    const widest = lines.reduce((m, ln) => {
      const lw = ln.reduce((s, item) => s + item.w, 0) + spaceW * (ln.length - 1);
      return Math.max(m, lw);
    }, 0);
    const boxW = Math.min(w * 0.9, widest + boxPadX * 2);
    const bx = (w - boxW) / 2;
    const by = h - Math.round((h > w ? 140 : 74) * scale) - boxH;

    // Speaker Name Pill directly above caption box for 2-person dialogues
    if (isDialogue && speakerName && speakerName.toLowerCase() !== 'narrator') {
      ctx.save();
      const sLabel = speakerName.toUpperCase();
      ctx.font = `800 ${Math.round(13 * scale)}px "Space Grotesk", "Inter", sans-serif`;
      const sw = ctx.measureText(sLabel).width + 24 * scale;
      const sh = Math.round(26 * scale);
      const sx = w / 2 - sw / 2;
      const sy = by - sh - 8 * scale;
      roundRect(ctx, sx, sy, sw, sh, sh / 2);
      ctx.fillStyle = highlightColor;
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sLabel, w / 2, sy + sh / 2 + 0.5);
      ctx.restore();
    }

    roundRect(ctx, bx, by, boxW, boxH, 14 * scale);
    ctx.fillStyle = 'rgba(7, 9, 13, 0.8)';
    ctx.fill();
    ctx.strokeStyle = rgba(highlightColor, 0.45);
    ctx.lineWidth = Math.max(1.2, 1.4 * scale);
    ctx.stroke();

    ctx.font = `800 ${fontSize}px "Inter", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    lines.forEach((ln, lIdx) => {
      const lw = ln.reduce((s, item) => s + item.w, 0) + spaceW * (ln.length - 1);
      let cursorX = w / 2 - lw / 2;
      const cy = by + boxPadY + lIdx * lineH + lineH / 2;

      ln.forEach((item) => {
        const isCurrent = item.idx === localHighlight;
        ctx.fillStyle = isCurrent ? highlightColor : '#ffffff';
        ctx.fillText(item.word, cursorX, cy);
        cursorX += item.w + spaceW;
      });
    });

    ctx.restore();
  }

  function renderCommercialFrame(canvas, plan, elapsedSec) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const scale = Math.min(w, h) / 540;
    const scenes = plan.scenes || [];
    const palette = plan.palette || { bg: '#0f172a', accent: '#6366f1', text: '#ffffff' };

    // Locate active scene & previous scene (for smooth cross-dissolve)
    let acc = 0;
    let activeIdx = 0;
    let localTime = 0;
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
    const sceneProgress = clamp01(localTime / Math.max(0.5, sceneDur));
    const fadeWindow = 0.55;
    const fadeAlpha = activeIdx > 0 && localTime < fadeWindow ? localTime / fadeWindow : 1;

    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, w, h);

    // Draw outgoing scene underneath during cross-dissolve
    if (activeIdx > 0 && fadeAlpha < 1) {
      drawSceneVisual(ctx, w, h, scenes[activeIdx - 1], 1, 1, palette);
    }

    // Draw current photorealistic real-people scene with Ken Burns motion
    drawSceneVisual(ctx, w, h, scene, sceneProgress, fadeAlpha, palette);

    // Subtle cinematic top & bottom gradient scrims so text is always crisp
    const topGrad = ctx.createLinearGradient(0, 0, 0, h * 0.28);
    topGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    topGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, w, h * 0.28);

    const botGrad = ctx.createLinearGradient(0, h * 0.54, 0, h);
    botGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    botGrad.addColorStop(1, 'rgba(0, 0, 0, 0.84)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, h * 0.54, w, h * 0.46);

    // Top story progress segments
    const pad = Math.round(18 * scale);
    const gap = Math.round(5 * scale);
    const segW = (w - pad * 2 - gap * (scenes.length - 1)) / scenes.length;
    const barH = Math.max(3, Math.round(3.5 * scale));
    scenes.forEach((_, idx) => {
      const sx = pad + idx * (segW + gap);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
      roundRect(ctx, sx, Math.round(14 * scale), segW, barH, barH / 2);
      ctx.fill();
      const fill = idx < activeIdx ? 1 : idx === activeIdx ? sceneProgress : 0;
      if (fill > 0) {
        ctx.fillStyle = idx === activeIdx ? palette.accent : '#ffffff';
        roundRect(ctx, sx, Math.round(14 * scale), segW * fill, barH, barH / 2);
        ctx.fill();
      }
    });

    // Top-left Brand Pill
    ctx.save();
    const brandLabel = (plan.brand || 'QUICK CREATE').toUpperCase();
    ctx.font = `700 ${Math.round(15 * scale)}px "Space Grotesk", "Inter", sans-serif`;
    const bw = ctx.measureText(brandLabel).width + 26 * scale;
    const bh = Math.round(32 * scale);
    roundRect(ctx, pad, Math.round(30 * scale), bw, bh, bh / 2);
    ctx.fillStyle = 'rgba(9, 10, 14, 0.68)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(brandLabel, pad + bw / 2, Math.round(30 * scale) + bh / 2 + 0.5);
    ctx.restore();

    const enter = easeOutCubic(localTime / 0.45);

    // Scene Headline Banner (clean upper-middle on intro/CTA, or 5-star badge on proof)
    if (scene.showStars) {
      ctx.save();
      ctx.globalAlpha = enter;
      ctx.fillStyle = '#fbbf24';
      ctx.font = `700 ${Math.round(30 * scale)}px "Inter", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('★ ★ ★ ★ ★', w / 2, Math.round(115 * scale));
      ctx.restore();
    }

    if (scene.isCta) {
      // Closing Offer Pill + Pulsing CTA Button above caption
      ctx.save();
      ctx.globalAlpha = enter;
      const centerY = h * (h > w ? 0.44 : 0.4);

      if (plan.offerBadge) {
        ctx.font = `800 ${Math.round(16 * scale)}px "Inter", sans-serif`;
        const pw = ctx.measureText(plan.offerBadge).width + 32 * scale;
        const ph = Math.round(36 * scale);
        roundRect(ctx, w / 2 - pw / 2, centerY - 62 * scale, pw, ph, ph / 2);
        ctx.fillStyle = 'rgba(9, 10, 14, 0.78)';
        ctx.fill();
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = Math.max(1.5, 2 * scale);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(plan.offerBadge, w / 2, centerY - 62 * scale + ph / 2 + 1);
      }

      // Headline
      ctx.font = `800 ${Math.round(36 * scale)}px "Space Grotesk", "Inter", sans-serif`;
      const lines = wrapLines(ctx, scene.headline, w * 0.84, 2);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 16 * scale;
      lines.forEach((l, i) => {
        ctx.fillText(l, w / 2, centerY - 12 * scale + i * Math.round(42 * scale));
      });
      ctx.shadowColor = 'transparent';

      // Pulsing CTA button
      const pulse = 1 + 0.03 * Math.sin(elapsedSec * 8);
      const ctaY = centerY + lines.length * Math.round(42 * scale) + 34 * scale;
      ctx.save();
      ctx.translate(w / 2, ctaY);
      ctx.scale(pulse, pulse);
      const ctaLabel = (plan.cta || 'Learn More') + '  →';
      ctx.font = `800 ${Math.round(20 * scale)}px "Space Grotesk", "Inter", sans-serif`;
      const cw = Math.max(190 * scale, ctx.measureText(ctaLabel).width + 52 * scale);
      const ch = Math.round(52 * scale);
      roundRect(ctx, -cw / 2, -ch / 2, cw, ch, ch / 2);
      ctx.fillStyle = palette.accent;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ctaLabel, 0, 1);
      ctx.restore();
      ctx.restore();
    }

    // Live Word-Highlighted English Captions (with Speaker Badge in dialogues!)
    if (scene.narration) {
      drawKaraokeCaptions(ctx, w, h, scene.narration, sceneProgress, palette.accent, scale, scene.speaker, plan.isDialogue, scene.voice);
    }

    return activeIdx;
  }

  // ---- Audio Mixer: Real Neural English Voiceover + Subtle Ducked Commercial Music Bed ----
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
        this.masterGain.gain.value = 0.92;
        this.masterGain.connect(this.ctx.destination);
        if (typeof this.ctx.createMediaStreamDestination === 'function') {
          this.mediaDest = this.ctx.createMediaStreamDestination();
          this.masterGain.connect(this.mediaDest);
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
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

    startPlayback(scenes, startOffsetSec, muteSpeakers) {
      this.stop();
      const ctx = this.ensureContext();
      if (!ctx) return;

      try {
        this.masterGain.disconnect();
        if (!muteSpeakers) this.masterGain.connect(ctx.destination);
        if (this.mediaDest) this.masterGain.connect(this.mediaDest);
      } catch {}

      const now = ctx.currentTime + 0.04;

      // 1. Schedule every scene's real neural English voiceover cleanly
      let acc = 0;
      scenes.forEach((scene) => {
        const dur = scene.actualDuration || scene.duration || 4;
        const sceneStart = acc;
        const sceneEnd = acc + dur;
        acc = sceneEnd;

        if (!scene.audioBuffer) return;
        const voiceStartInTimeline = sceneStart + 0.15;
        if (voiceStartInTimeline + scene.audioBuffer.duration <= startOffsetSec) return;

        const src = ctx.createBufferSource();
        src.buffer = scene.audioBuffer;
        const vGain = ctx.createGain();
        vGain.gain.value = 1.0;
        src.connect(vGain);
        vGain.connect(this.masterGain);

        if (voiceStartInTimeline >= startOffsetSec) {
          const delay = voiceStartInTimeline - startOffsetSec;
          src.start(now + delay, 0);
        } else {
          const skip = startOffsetSec - voiceStartInTimeline;
          if (skip < scene.audioBuffer.duration - 0.05) {
            src.start(now, skip);
          }
        }
        this.activeNodes.push(src);
      });

      // 2. Subtle warm background music bed ducked low (~12%) so English voiceover is 100% crystal clear
      const chords = [
        [261.63, 329.63, 392.0],
        [196.0, 246.94, 293.66],
        [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63]
      ];
      let step = 0;
      const playBedBar = () => {
        if (!this.ctx) return;
        const t = this.ctx.currentTime + 0.03;
        const chord = chords[step % chords.length];
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1200;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.055, t + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.95);

        filter.connect(gain);
        gain.connect(this.masterGain);

        chord.forEach((f) => {
          const osc = this.ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, t);
          osc.connect(filter);
          osc.start(t);
          osc.stop(t + 2.0);
          this.activeNodes.push(osc);
        });
        step++;
      };

      playBedBar();
      this.musicTimer = setInterval(playBedBar, 2000);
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
  QuickCreate.Composer = {
    renderCommercialFrame,
    pickBestVideoMime
  };
})(window);
