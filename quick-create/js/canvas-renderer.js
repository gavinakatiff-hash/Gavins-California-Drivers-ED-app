(function (global) {
  'use strict';

  const AdForge = (global.AdForge = global.AdForge || {});

  const VIDEO_FORMATS = {
    vertical: {
      id: 'vertical',
      label: 'Reels / TikTok / Shorts',
      ratio: '9:16',
      previewW: 540,
      previewH: 960,
      exportW: 1080,
      exportH: 1920
    },
    square: {
      id: 'square',
      label: 'Instagram / FB / LinkedIn',
      ratio: '1:1',
      previewW: 720,
      previewH: 720,
      exportW: 1080,
      exportH: 1080
    },
    widescreen: {
      id: 'widescreen',
      label: 'YouTube / X / Web',
      ratio: '16:9',
      previewW: 960,
      previewH: 540,
      exportW: 1920,
      exportH: 1080
    }
  };

  function hexToRgb(hex) {
    const clean = (hex || '#0f172a').replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function rgba(hex, alpha) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function luminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }

  function contrastOn(hex) {
    return luminance(hex) > 0.58 ? '#09090b' : '#ffffff';
  }

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function easeOutCubic(t) {
    const x = clamp01(t);
    return 1 - Math.pow(1 - x, 3);
  }

  function easeOutBack(t) {
    const x = clamp01(t);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function drawCoverImage(ctx, img, x, y, w, h, zoom, panX, panY) {
    if (!img || !img.naturalWidth) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    const z = zoom || 1;
    const drawW = w * z;
    const drawH = h * z;
    const dx = x - (drawW - w) / 2 + (panX || 0);
    const dy = y - (drawH - h) / 2 + (panY || 0);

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

  function wrapLines(ctx, text, maxWidth, maxLines) {
    const words = (text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let current = words[0];

    for (let i = 1; i < words.length; i++) {
      const test = current + ' ' + words[i];
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        lines.push(current);
        current = words[i];
        if (maxLines && lines.length >= maxLines - 1) {
          const rest = [current, ...words.slice(i + 1)].join(' ');
          let trimmed = rest;
          while (trimmed.length > 4 && ctx.measureText(trimmed + '…').width > maxWidth) {
            trimmed = trimmed.slice(0, -1);
          }
          lines.push(trimmed === rest ? trimmed : trimmed.trim() + '…');
          return lines;
        }
      }
    }
    lines.push(current);
    return lines;
  }

  function fitWrappedText(ctx, text, maxWidth, maxHeight, fontWeight, fontFamily, startSize, minSize, lineHeightRatio, maxLines) {
    let size = startSize;
    let lines = [];
    while (size >= minSize) {
      ctx.font = `${fontWeight} ${Math.round(size)}px ${fontFamily}`;
      lines = wrapLines(ctx, text, maxWidth, maxLines);
      const totalH = lines.length * size * lineHeightRatio;
      const widest = lines.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 0);
      if (totalH <= maxHeight && widest <= maxWidth * 1.02) break;
      size -= 2;
    }
    return { size: Math.round(size), lines, lineHeight: Math.round(size * lineHeightRatio) };
  }

  function drawBrandLockup(ctx, x, y, brand, logoImg, palette, scale, centered) {
    ctx.save();
    const text = (brand || 'YOUR BRAND').toUpperCase();
    const iconSize = Math.round(34 * scale);
    const gap = Math.round(11 * scale);
    ctx.font = `700 ${Math.round(21 * scale)}px "Space Grotesk", "Inter", sans-serif`;
    const textW = ctx.measureText(text).width;
    const totalW = iconSize + gap + textW;
    const startX = centered ? x - totalW / 2 : x;

    if (logoImg && logoImg.naturalWidth) {
      ctx.save();
      roundRectPath(ctx, startX, y, iconSize, iconSize, 9 * scale);
      ctx.clip();
      drawCoverImage(ctx, logoImg, startX, y, iconSize, iconSize, 1, 0, 0);
      ctx.restore();
    } else {
      ctx.fillStyle = palette.accent;
      roundRectPath(ctx, startX, y, iconSize, iconSize, 9 * scale);
      ctx.fill();
      ctx.fillStyle = contrastOn(palette.accent);
      ctx.font = `800 ${Math.round(19 * scale)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text.charAt(0) || 'A', startX + iconSize / 2, y + iconSize / 2 + 1);
    }

    ctx.fillStyle = palette.text;
    ctx.font = `700 ${Math.round(20 * scale)}px "Space Grotesk", "Inter", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, startX + iconSize + gap, y + iconSize / 2 + 1);
    ctx.restore();
  }

  function drawPill(ctx, cx, y, text, palette, scale, variant) {
    if (!text) return 0;
    ctx.save();
    const fontSize = Math.round(16 * scale);
    ctx.font = `700 ${fontSize}px "Inter", sans-serif`;
    const label = text.toUpperCase();
    const padX = Math.round(18 * scale);
    const h = Math.round(36 * scale);
    const w = ctx.measureText(label).width + padX * 2;
    const x = cx - w / 2;

    roundRectPath(ctx, x, y, w, h, variant === 'sharp' ? 6 * scale : h / 2);
    if (variant === 'glass') {
      ctx.fillStyle = rgba(palette.accent, 0.24);
      ctx.fill();
      ctx.strokeStyle = rgba(palette.accent, 0.65);
      ctx.lineWidth = Math.max(1.5, 1.5 * scale);
      ctx.stroke();
      ctx.fillStyle = palette.text;
    } else if (variant === 'outline') {
      ctx.strokeStyle = rgba(palette.accent, 0.9);
      ctx.lineWidth = Math.max(1.8, 1.8 * scale);
      ctx.stroke();
      ctx.fillStyle = palette.accent;
    } else {
      ctx.fillStyle = palette.accent;
      ctx.fill();
      ctx.fillStyle = contrastOn(palette.accent);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, y + h / 2 + 1);
    ctx.restore();
    return h;
  }

  function drawAnimatedBackdrop(ctx, w, h, theme, palette, elapsed, beatPulse, photo, sceneIdx) {
    const isDark = luminance(palette.bg) < 0.5;
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, w, h);

    // Full-bleed Ken Burns photo backdrop when provided
    if (photo && photo.naturalWidth) {
      const zoom = 1.04 + 0.08 * ((elapsed * 0.25 + sceneIdx * 0.2) % 1);
      const panX = Math.sin(elapsed * 0.4 + sceneIdx) * w * 0.025;
      const panY = Math.cos(elapsed * 0.35 + sceneIdx) * h * 0.02;
      drawCoverImage(ctx, photo, 0, 0, w, h, zoom, panX, panY);

      // Rich readability scrim
      const scrim = ctx.createLinearGradient(0, 0, 0, h);
      scrim.addColorStop(0, rgba(palette.bg, 0.78));
      scrim.addColorStop(0.5, rgba(palette.bg, 0.64));
      scrim.addColorStop(1, rgba(palette.bg, 0.88));
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);
    }

    // Theme-specific motion background elements
    if (theme === 'tech' || theme === 'kinetic') {
      const ox1 = w * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(elapsed * 0.65 + sceneIdx)));
      const oy1 = h * (0.25 + 0.45 * (0.5 + 0.5 * Math.cos(elapsed * 0.5)));
      const r1 = Math.max(w, h) * (0.48 + beatPulse * 0.06);
      const g1 = ctx.createRadialGradient(ox1, oy1, 10, ox1, oy1, r1);
      g1.addColorStop(0, rgba(palette.accent, isDark ? 0.44 : 0.26));
      g1.addColorStop(1, rgba(palette.accent, 0));
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      const ox2 = w * (0.8 - 0.5 * (0.5 + 0.5 * Math.cos(elapsed * 0.55)));
      const oy2 = h * 0.78;
      const g2 = ctx.createRadialGradient(ox2, oy2, 10, ox2, oy2, Math.max(w, h) * 0.45);
      g2.addColorStop(0, rgba('#ec4899', isDark ? 0.26 : 0.14));
      g2.addColorStop(1, rgba('#ec4899', 0));
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);
    }

    if (theme === 'neon') {
      ctx.save();
      ctx.strokeStyle = rgba(palette.accent, 0.13 + beatPulse * 0.07);
      ctx.lineWidth = Math.max(1.5, w * 0.0025);
      const step = Math.round(Math.min(w, h) * 0.09);
      const shift = (elapsed * 36) % step;
      for (let i = -h; i < w + h; i += step) {
        ctx.beginPath();
        ctx.moveTo(i + shift, h);
        ctx.lineTo(i + shift + h * 0.45, 0);
        ctx.stroke();
      }
      const inset = Math.round(Math.min(w, h) * 0.035);
      ctx.strokeStyle = rgba(palette.accent, 0.55 + beatPulse * 0.35);
      ctx.lineWidth = Math.max(2, w * 0.004);
      roundRectPath(ctx, inset, inset, w - inset * 2, h - inset * 2, Math.round(inset * 0.8));
      ctx.stroke();
      ctx.restore();
    } else if (theme === 'editorial') {
      // Soft ambient light leak + hairline luxury border + floating bokeh
      const lx = w * (0.5 + 0.28 * Math.sin(elapsed * 0.4));
      const ly = h * 0.24;
      const glow = ctx.createRadialGradient(lx, ly, 10, lx, ly, Math.max(w, h) * 0.65);
      glow.addColorStop(0, rgba(palette.accent, 0.26));
      glow.addColorStop(1, rgba(palette.accent, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      const inset = Math.round(Math.min(w, h) * 0.042);
      ctx.strokeStyle = rgba(palette.accent, 0.42);
      ctx.lineWidth = Math.max(1.5, w * 0.0022);
      ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);

      // Gentle bokeh particles
      ctx.save();
      for (let i = 0; i < 10; i++) {
        const px = ((i * 197 + elapsed * (12 + (i % 4) * 5)) % (w + 60)) - 30;
        const py = ((i * 263 - elapsed * (10 + (i % 3) * 4)) % (h + 60) + (h + 60)) % (h + 60) - 30;
        ctx.fillStyle = rgba(palette.accent, 0.14 + 0.08 * Math.sin(elapsed * 2 + i));
        ctx.beginPath();
        ctx.arc(px, py, (4 + (i % 4) * 3) * (w / 540), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (theme === 'artisan') {
      const glow = ctx.createRadialGradient(w * 0.85, h * 0.15, 10, w * 0.85, h * 0.15, Math.max(w, h) * 0.58);
      glow.addColorStop(0, rgba(palette.accent, 0.28));
      glow.addColorStop(1, rgba(palette.accent, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Animated subtle dot matrix
      ctx.save();
      ctx.fillStyle = rgba(palette.text, 0.06);
      const step = Math.round(Math.min(w, h) * 0.06);
      for (let x = step / 2; x < w; x += step) {
        for (let y = step / 2; y < h; y += step) {
          ctx.beginPath();
          ctx.arc(x, y, Math.max(1, w * 0.002), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    } else if (theme === 'kinetic') {
      // Bold top progress accent strip & moving geometric ring
      ctx.save();
      ctx.strokeStyle = rgba(palette.accent, 0.18 + beatPulse * 0.12);
      ctx.lineWidth = Math.max(2, w * 0.004);
      ctx.beginPath();
      ctx.arc(w * 0.88, h * 0.84, Math.min(w, h) * (0.28 + beatPulse * 0.03), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawSceneProgressSegments(ctx, w, scenes, activeIdx, sceneProgress, palette, scale) {
    const pad = Math.round(22 * scale);
    const gap = Math.round(6 * scale);
    const segW = (w - pad * 2 - gap * (scenes.length - 1)) / scenes.length;
    const barH = Math.max(3, Math.round(4 * scale));
    const y = Math.round(18 * scale);

    scenes.forEach((_, idx) => {
      const x = pad + idx * (segW + gap);
      ctx.fillStyle = rgba(palette.text, 0.22);
      roundRectPath(ctx, x, y, segW, barH, barH / 2);
      ctx.fill();

      const fillPct = idx < activeIdx ? 1 : idx === activeIdx ? clamp01(sceneProgress) : 0;
      if (fillPct > 0) {
        ctx.fillStyle = idx === activeIdx ? palette.accent : rgba(palette.text, 0.85);
        roundRectPath(ctx, x, y, segW * fillPct, barH, barH / 2);
        ctx.fill();
      }
    });
  }

  function drawCaptionBar(ctx, w, h, text, palette, scale, easeIn) {
    if (!text) return;
    const clean = text.replace(/^"|"$/g, '').trim();
    if (!clean) return;
    ctx.save();
    ctx.globalAlpha = easeIn;
    const maxW = w * 0.84;
    const fit = fitWrappedText(ctx, clean, maxW - 36 * scale, 110 * scale, '700', '"Inter", sans-serif', 22 * scale, 14 * scale, 1.32, 2);
    const boxW = Math.min(maxW, fit.lines.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 0) + 42 * scale);
    const boxH = fit.lines.length * fit.lineHeight + 22 * scale;
    const bx = (w - boxW) / 2;
    const by = h - Math.round((h > w ? 148 : 88) * scale) - boxH;

    roundRectPath(ctx, bx, by, boxW, boxH, 12 * scale);
    ctx.fillStyle = 'rgba(8, 10, 14, 0.78)';
    ctx.fill();
    ctx.strokeStyle = rgba(palette.accent, 0.45);
    ctx.lineWidth = Math.max(1.2, 1.2 * scale);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${fit.size}px "Inter", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    fit.lines.forEach((line, i) => {
      ctx.fillText(line, w / 2, by + 11 * scale + i * fit.lineHeight);
    });
    ctx.restore();
  }

  function renderVideoFrame(canvas, opts) {
    const {
      concept,
      scenes,
      elapsedSec,
      totalSec,
      theme = 'kinetic',
      showCaptions = true,
      photos = [],
      logoImg = null,
      bpm = 116
    } = opts;

    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const isVertical = h > w * 1.15;
    const isWide = w > h * 1.25;
    const scale = Math.min(w, h) / 540;
    const palette = concept.palette || { bg: '#0f172a', accent: '#6366f1', text: '#ffffff' };

    // Determine active scene
    let acc = 0;
    let activeIdx = 0;
    let sceneLocal = 0;
    let sceneDur = 3;
    for (let i = 0; i < scenes.length; i++) {
      const dur = scenes[i].duration || totalSec / scenes.length;
      if (elapsedSec < acc + dur || i === scenes.length - 1) {
        activeIdx = i;
        sceneLocal = Math.max(0, elapsedSec - acc);
        sceneDur = dur;
        break;
      }
      acc += dur;
    }

    const scene = scenes[activeIdx] || scenes[0];
    const sceneProgress = clamp01(sceneLocal / Math.max(0.4, sceneDur));
    const easeIn = easeOutCubic(sceneLocal / 0.42);
    const popIn = easeOutBack(sceneLocal / 0.5);
    const beatPhase = ((elapsedSec * bpm) / 60) % 1;
    const beatPulse = Math.pow(1 - beatPhase, 3);

    const activePhoto = photos.length > 0 ? photos[activeIdx % photos.length] : null;

    // 1. Animated Backdrop
    drawAnimatedBackdrop(ctx, w, h, theme, palette, elapsedSec, beatPulse, activePhoto, activeIdx);

    // 2. Story-style top scene progress bars
    drawSceneProgressSegments(ctx, w, scenes, activeIdx, sceneProgress, palette, scale);

    // 3. Brand Header Lockup
    drawBrandLockup(ctx, Math.round(28 * scale), Math.round(42 * scale), concept.brand, logoImg, palette, scale * 0.9, false);

    // Font pairing by theme
    const isSerif = theme === 'editorial' || theme === 'artisan';
    const displayFont = isSerif ? '"Playfair Display", Georgia, serif' : '"Space Grotesk", "Inter", sans-serif';
    const displayWeight = isSerif ? '700' : '800';
    const isFinalScene = activeIdx === scenes.length - 1;
    const isProofScene = (scene.beat || '').toLowerCase().includes('proof') || (scenes.length >= 5 && activeIdx === 3);
    const isShowcaseScene = activeIdx === 2 && !isFinalScene;

    // 4. Scene-Specific Cinematic Composition
    ctx.save();
    ctx.globalAlpha = easeIn;

    if (isFinalScene) {
      // === FINAL CTA END-CARD ===
      const centerY = h * (isVertical ? 0.36 : 0.34);

      // Offer Pill Pop
      ctx.save();
      ctx.translate(w / 2, centerY - 62 * scale);
      ctx.scale(0.85 + 0.15 * popIn, 0.85 + 0.15 * popIn);
      drawPill(ctx, 0, 0, concept.badge || 'LIMITED-TIME OFFER', palette, scale, theme === 'neon' ? 'sharp' : 'solid');
      ctx.restore();

      // Big Final Headline
      const headText = theme === 'neon' ? (scene.overlay || concept.headline).toUpperCase() : (scene.overlay || concept.headline);
      const fit = fitWrappedText(ctx, headText, w * 0.84, h * 0.24, displayWeight, displayFont, (isVertical ? 54 : 50) * scale, 24 * scale, 1.08, 3);
      ctx.fillStyle = palette.text;
      ctx.font = `${displayWeight} ${fit.size}px ${displayFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const slideY = centerY + (1 - easeIn) * 28 * scale;
      fit.lines.forEach((line, i) => {
        ctx.fillText(line, w / 2, slideY + i * fit.lineHeight);
      });

      // Pulsing CTA Button
      const ctaY = slideY + fit.lines.length * fit.lineHeight + 36 * scale;
      const pulse = 1 + 0.035 * Math.sin(elapsedSec * 9);
      ctx.save();
      ctx.translate(w / 2, ctaY + 30 * scale);
      ctx.scale(pulse, pulse);
      const ctaLabel = (concept.cta || 'Shop Now') + '  →';
      ctx.font = `800 ${Math.round(23 * scale)}px "Space Grotesk", "Inter", sans-serif`;
      const btnW = Math.max(210 * scale, ctx.measureText(ctaLabel).width + 64 * scale);
      const btnH = Math.round(60 * scale);
      ctx.shadowColor = rgba(palette.accent, 0.55);
      ctx.shadowBlur = 24 * scale;
      roundRectPath(ctx, -btnW / 2, -btnH / 2, btnW, btnH, theme === 'neon' ? 8 * scale : btnH / 2);
      ctx.fillStyle = palette.accent;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = contrastOn(palette.accent);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ctaLabel, 0, 1);
      ctx.restore();

      // Website / Handle URL
      ctx.fillStyle = rgba(palette.text, 0.78);
      ctx.font = `600 ${Math.round(19 * scale)}px "Inter", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(concept.url || '', w / 2, ctaY + 78 * scale);
    } else if (isProofScene) {
      // === 5-STAR SOCIAL PROOF CARD ===
      const cardW = Math.min(w * 0.86, 620 * scale);
      const cardH = Math.round((isVertical ? 320 : 250) * scale);
      const cx = (w - cardW) / 2;
      const cy = h * 0.5 - cardH / 2 - (isVertical ? 30 * scale : 15 * scale) + (1 - easeIn) * 26 * scale;

      roundRectPath(ctx, cx, cy, cardW, cardH, 22 * scale);
      ctx.fillStyle = rgba(luminance(palette.bg) < 0.5 ? '#ffffff' : '#09090b', 0.12);
      ctx.fill();
      ctx.strokeStyle = rgba(palette.accent, 0.55);
      ctx.lineWidth = Math.max(1.5, 1.8 * scale);
      ctx.stroke();

      // Animated staggered 5 gold stars
      const starCount = 5;
      const starGap = 36 * scale;
      const startStarX = w / 2 - ((starCount - 1) * starGap) / 2;
      const starY = cy + 48 * scale;
      for (let s = 0; s < starCount; s++) {
        const sProg = easeOutBack((sceneLocal - s * 0.08) / 0.35);
        ctx.save();
        ctx.translate(startStarX + s * starGap, starY);
        ctx.scale(sProg, sProg);
        ctx.fillStyle = '#fbbf24';
        ctx.font = `700 ${Math.round(30 * scale)}px "Inter", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, 0);
        ctx.restore();
      }

      // Quote headline
      const quote = concept.proofQuote || scene.overlay || 'Rated 4.9★ by Happy Customers';
      const qFit = fitWrappedText(ctx, `“${quote}”`, cardW - 56 * scale, cardH * 0.48, displayWeight, displayFont, 32 * scale, 18 * scale, 1.2, 3);
      ctx.fillStyle = palette.text;
      ctx.font = `${displayWeight} ${qFit.size}px ${displayFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      qFit.lines.forEach((line, i) => {
        ctx.fillText(line, w / 2, cy + 88 * scale + i * qFit.lineHeight);
      });

      ctx.fillStyle = palette.accent;
      ctx.font = `700 ${Math.round(15 * scale)}px "Inter", sans-serif`;
      ctx.fillText(`VERIFIED ${concept.brand.toUpperCase()} CUSTOMER`, w / 2, cy + cardH - 36 * scale);
    } else if (isShowcaseScene) {
      // === SOLUTION / HERO SHOWCASE SCENE ===
      const topY = Math.round((isVertical ? 145 : 108) * scale);
      drawPill(ctx, w / 2, topY, scene.beat || 'THE SOLUTION', palette, scale * 0.9, 'glass');

      const headText = theme === 'neon' ? (scene.overlay || concept.brand).toUpperCase() : (scene.overlay || concept.brand);
      const hFit = fitWrappedText(ctx, headText, w * 0.84, h * 0.2, displayWeight, displayFont, (isVertical ? 46 : 42) * scale, 22 * scale, 1.1, 2);
      ctx.fillStyle = palette.text;
      ctx.font = `${displayWeight} ${hFit.size}px ${displayFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const headY = topY + 52 * scale + (1 - easeIn) * 20 * scale;
      hFit.lines.forEach((line, i) => {
        ctx.fillText(line, w / 2, headY + i * hFit.lineHeight);
      });

      // Animated Feature / Benefit Pills (staggered)
      const benefits = concept.benefits && concept.benefits.length
        ? concept.benefits
        : ['Built for real results', concept.badge || 'Special launch offer', 'Fast & effortless'];
      const listY = headY + hFit.lines.length * hFit.lineHeight + 28 * scale;
      const itemW = Math.min(w * 0.82, 460 * scale);
      const itemH = Math.round(52 * scale);

      benefits.slice(0, 3).forEach((item, idx) => {
        const bEase = easeOutCubic((sceneLocal - idx * 0.22) / 0.38);
        const y = listY + idx * (itemH + 12 * scale) + (1 - bEase) * 20 * scale;
        ctx.save();
        ctx.globalAlpha = bEase;
        const bx = (w - itemW) / 2;
        roundRectPath(ctx, bx, y, itemW, itemH, 13 * scale);
        ctx.fillStyle = rgba(luminance(palette.bg) < 0.5 ? '#ffffff' : '#09090b', 0.11);
        ctx.fill();
        ctx.strokeStyle = rgba(palette.accent, 0.45);
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Checkmark circle
        ctx.fillStyle = palette.accent;
        ctx.beginPath();
        ctx.arc(bx + 26 * scale, y + itemH / 2, 12 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = contrastOn(palette.accent);
        ctx.font = `800 ${Math.round(14 * scale)}px "Inter", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✓', bx + 26 * scale, y + itemH / 2 + 1);

        ctx.fillStyle = palette.text;
        ctx.font = `600 ${Math.round(18 * scale)}px "Inter", sans-serif`;
        ctx.textAlign = 'left';
        ctx.fillText(AdForge.Engine.clampText(item, 36), bx + 48 * scale, y + itemH / 2 + 1);
        ctx.restore();
      });
    } else {
      // === HOOK (Scene 0) & PROBLEM (Scene 1) KINETIC TYPOGRAPHY ===
      const pillY = Math.round((isVertical ? h * 0.24 : h * 0.2) + (1 - easeIn) * 18 * scale);
      const pillLabel = activeIdx === 0 ? (concept.badge || scene.beat) : (scene.beat || 'THE PROBLEM');
      const pillVariant = activeIdx === 0 ? (theme === 'editorial' ? 'outline' : 'solid') : 'glass';
      const pillH = drawPill(ctx, w / 2, pillY, pillLabel, palette, scale * 0.92, pillVariant);

      const rawTitle = scene.overlay || concept.headline;
      const titleText = theme === 'neon' ? rawTitle.toUpperCase() : rawTitle;
      const fit = fitWrappedText(
        ctx,
        titleText,
        w * (isWide ? 0.78 : 0.86),
        h * 0.34,
        displayWeight,
        displayFont,
        (isVertical ? 58 : isWide ? 54 : 52) * scale,
        26 * scale,
        1.08,
        4
      );

      const titleY = pillY + pillH + Math.round(30 * scale) + (1 - easeIn) * 32 * scale;
      ctx.fillStyle = palette.text;
      ctx.font = `${displayWeight} ${fit.size}px ${displayFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      fit.lines.forEach((line, i) => {
        ctx.fillText(line, w / 2, titleY + i * fit.lineHeight);
      });

      // Expanding accent rule under headline
      const ruleW = Math.round(88 * scale * easeIn);
      const ruleY = titleY + fit.lines.length * fit.lineHeight + 24 * scale;
      ctx.fillStyle = palette.accent;
      roundRectPath(ctx, w / 2 - ruleW / 2, ruleY, ruleW, Math.max(4, 4 * scale), 3);
      ctx.fill();

      // Secondary line on Hook scene
      if (activeIdx === 0 && concept.subhead) {
        const sFit = fitWrappedText(ctx, concept.subhead, w * 0.78, h * 0.14, '500', '"Inter", sans-serif', 21 * scale, 15 * scale, 1.38, 2);
        ctx.fillStyle = rgba(palette.text, 0.82);
        ctx.font = `500 ${sFit.size}px "Inter", sans-serif`;
        sFit.lines.forEach((l, i) => {
          ctx.fillText(l, w / 2, ruleY + 24 * scale + i * sFit.lineHeight);
        });
      }
    }

    ctx.restore();

    // 5. Optional Captions / Voiceover Subtitles (non-final scenes or all scenes)
    if (showCaptions && scene.voiceover) {
      drawCaptionBar(ctx, w, h, scene.voiceover, palette, scale, easeIn);
    }

    // 6. Smooth Accent Wipe Flash on scene cuts (first 0.22s of scenes > 0)
    if (activeIdx > 0 && sceneLocal < 0.22) {
      const t = sceneLocal / 0.22;
      ctx.save();
      ctx.fillStyle = rgba(palette.accent, (1 - t) * 0.28);
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    return activeIdx;
  }

  AdForge.VIDEO_FORMATS = VIDEO_FORMATS;
  AdForge.Renderer = {
    renderVideoFrame
  };
})(window);
