(function (global) {
  'use strict';

  const AdForge = (global.AdForge = global.AdForge || {});

  const FORMATS = {
    square: { id: 'square', label: 'Square 1:1', width: 1080, height: 1080 },
    story: { id: 'story', label: 'Story 9:16', width: 1080, height: 1920 },
    landscape: { id: 'landscape', label: 'Feed 1.91:1', width: 1200, height: 628 },
    banner: { id: 'banner', label: 'Banner 3:1', width: 1200, height: 400 }
  };

  function hexToRgb(hex) {
    const clean = (hex || '#0f172a').replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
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

  function drawCoverImage(ctx, img, x, y, w, h) {
    if (!img || !img.naturalWidth) return;
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = w / h;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (imgRatio > boxRatio) {
      sw = img.naturalHeight * boxRatio;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth / boxRatio;
      sy = (img.naturalHeight - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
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
      if (totalH <= maxHeight && widest <= maxWidth * 1.02) {
        break;
      }
      size -= 2;
    }
    return { size: Math.round(size), lines, lineHeight: Math.round(size * lineHeightRatio) };
  }

  function drawBrandHeader(ctx, x, y, brand, logoImg, palette, scale, alignCenter) {
    const h = Math.round(36 * scale);
    ctx.save();
    ctx.font = `700 ${Math.round(24 * scale)}px "Space Grotesk", "Inter", sans-serif`;
    const brandText = (brand || 'YOUR BRAND').toUpperCase();
    const textW = ctx.measureText(brandText).width;
    const iconSize = Math.round(34 * scale);
    const gap = Math.round(12 * scale);
    const totalW = iconSize + gap + textW;
    const startX = alignCenter ? x - totalW / 2 : x;

    if (logoImg && logoImg.naturalWidth) {
      ctx.save();
      roundRectPath(ctx, startX, y, iconSize, iconSize, 8 * scale);
      ctx.clip();
      drawCoverImage(ctx, logoImg, startX, y, iconSize, iconSize);
      ctx.restore();
    } else {
      ctx.fillStyle = palette.accent;
      roundRectPath(ctx, startX, y, iconSize, iconSize, 8 * scale);
      ctx.fill();
      ctx.fillStyle = contrastOn(palette.accent);
      ctx.font = `800 ${Math.round(20 * scale)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(brandText.charAt(0) || 'A', startX + iconSize / 2, y + iconSize / 2 + 1);
    }

    ctx.fillStyle = palette.text;
    ctx.font = `700 ${Math.round(22 * scale)}px "Space Grotesk", "Inter", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(brandText, startX + iconSize + gap, y + iconSize / 2 + 1);
    ctx.restore();
    return h;
  }

  function drawBadge(ctx, x, y, text, palette, scale, style, alignCenter) {
    if (!text) return 0;
    ctx.save();
    const fontSize = Math.round(17 * scale);
    ctx.font = `700 ${fontSize}px "Inter", sans-serif`;
    const label = text.toUpperCase();
    const padX = Math.round(18 * scale);
    const h = Math.round(38 * scale);
    const w = ctx.measureText(label).width + padX * 2;
    const drawX = alignCenter ? x - w / 2 : x;

    if (style === 'outline') {
      roundRectPath(ctx, drawX, y, w, h, h / 2);
      ctx.strokeStyle = rgba(palette.accent, 0.85);
      ctx.lineWidth = Math.max(2, 2 * scale);
      ctx.stroke();
      ctx.fillStyle = palette.accent;
    } else if (style === 'glass') {
      roundRectPath(ctx, drawX, y, w, h, h / 2);
      ctx.fillStyle = rgba(palette.accent, 0.22);
      ctx.fill();
      ctx.strokeStyle = rgba(palette.accent, 0.55);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = palette.text;
    } else {
      roundRectPath(ctx, drawX, y, w, h, style === 'sharp' ? 6 * scale : h / 2);
      ctx.fillStyle = palette.accent;
      ctx.fill();
      ctx.fillStyle = contrastOn(palette.accent);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, drawX + w / 2, y + h / 2 + 1);
    ctx.restore();
    return h;
  }

  function drawCtaButton(ctx, x, y, text, palette, scale, style, alignCenter) {
    if (!text) return { w: 0, h: 0 };
    ctx.save();
    const fontSize = Math.round(22 * scale);
    ctx.font = `700 ${fontSize}px "Space Grotesk", "Inter", sans-serif`;
    const label = text + '  →';
    const padX = Math.round(30 * scale);
    const h = Math.round(58 * scale);
    const w = Math.max(Math.round(180 * scale), ctx.measureText(label).width + padX * 2);
    const drawX = alignCenter ? x - w / 2 : x;
    const radius = style === 'sharp' ? 6 * scale : style === 'pill' ? h / 2 : 12 * scale;

    if (style === 'glow') {
      ctx.shadowColor = rgba(palette.accent, 0.55);
      ctx.shadowBlur = 26 * scale;
      ctx.shadowOffsetY = 8 * scale;
    }

    roundRectPath(ctx, drawX, y, w, h, radius);
    ctx.fillStyle = palette.accent;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = contrastOn(palette.accent);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, drawX + w / 2, y + h / 2 + 1);
    ctx.restore();
    return { w, h };
  }

  function drawDotGrid(ctx, w, h, color, step, radius) {
    ctx.save();
    ctx.fillStyle = color;
    for (let x = step / 2; x < w; x += step) {
      for (let y = step / 2; y < h; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawBackdrop(ctx, w, h, layout, palette, bgImg) {
    const isDark = luminance(palette.bg) < 0.5;

    // Base fill
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, w, h);

    if (layout === 'gradient') {
      const g1 = ctx.createRadialGradient(w * 0.85, h * 0.15, w * 0.05, w * 0.85, h * 0.15, Math.max(w, h) * 0.78);
      g1.addColorStop(0, rgba(palette.accent, 0.52));
      g1.addColorStop(1, rgba(palette.accent, 0));
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      const g2 = ctx.createRadialGradient(w * 0.12, h * 0.88, 10, w * 0.12, h * 0.88, Math.max(w, h) * 0.6);
      g2.addColorStop(0, rgba('#ec4899', isDark ? 0.28 : 0.14));
      g2.addColorStop(1, rgba('#ec4899', 0));
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      drawDotGrid(ctx, w, h, rgba(palette.text, 0.06), 34, 1.5);
    } else if (layout === 'swiss') {
      // Architectural grid lines
      ctx.save();
      ctx.strokeStyle = rgba(palette.text, 0.07);
      ctx.lineWidth = 1.5;
      const cols = w > h ? 6 : 4;
      const rows = h > w ? 6 : 4;
      for (let i = 1; i < cols; i++) {
        ctx.beginPath();
        ctx.moveTo((w / cols) * i, 0);
        ctx.lineTo((w / cols) * i, h);
        ctx.stroke();
      }
      for (let j = 1; j < rows; j++) {
        ctx.beginPath();
        ctx.moveTo(0, (h / rows) * j);
        ctx.lineTo(w, (h / rows) * j);
        ctx.stroke();
      }
      // Bold geometric accent block
      ctx.fillStyle = palette.accent;
      ctx.fillRect(0, 0, w, Math.max(12, Math.round(h * 0.018)));

      // Oversized subtle accent circle in corner
      ctx.fillStyle = rgba(palette.accent, 0.14);
      ctx.beginPath();
      ctx.arc(w * 0.92, h * 0.86, Math.min(w, h) * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (layout === 'editorial') {
      // Subtle warm glow + double hairline inset frame
      const g = ctx.createRadialGradient(w * 0.5, h * 0.38, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      g.addColorStop(0, rgba(palette.accent, 0.18));
      g.addColorStop(1, rgba(palette.bg, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      const inset = Math.round(Math.min(w, h) * 0.048);
      ctx.strokeStyle = rgba(palette.accent, 0.48);
      ctx.lineWidth = 2;
      ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
      ctx.strokeStyle = rgba(palette.text, 0.14);
      ctx.lineWidth = 1;
      ctx.strokeRect(inset + 10, inset + 10, w - (inset + 10) * 2, h - (inset + 10) * 2);
    } else if (layout === 'artisan') {
      // Tactile warm corner shapes & subtle dots
      drawDotGrid(ctx, w, h, rgba(palette.text, 0.05), 26, 1.3);
      ctx.save();
      ctx.fillStyle = rgba(palette.accent, 0.16);
      ctx.beginPath();
      ctx.arc(w * 0.9, h * 0.12, Math.min(w, h) * 0.36, 0, Math.PI * 2);
      ctx.fill();

      // Bottom warm accent ribbon
      ctx.fillStyle = rgba(palette.accent, 0.12);
      ctx.fillRect(0, h - Math.round(h * 0.12), w, Math.round(h * 0.12));
      ctx.restore();
    } else if (layout === 'neon') {
      // High-energy dark cyber look with diagonal lines and glowing border
      ctx.save();
      ctx.strokeStyle = rgba(palette.accent, 0.12);
      ctx.lineWidth = 2;
      const step = 48;
      for (let i = -h; i < w + h; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, h);
        ctx.lineTo(i + h * 0.55, 0);
        ctx.stroke();
      }
      const glow = ctx.createRadialGradient(w * 0.78, h * 0.25, 10, w * 0.78, h * 0.25, Math.max(w, h) * 0.55);
      glow.addColorStop(0, rgba(palette.accent, 0.32));
      glow.addColorStop(1, rgba(palette.accent, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      const inset = Math.round(Math.min(w, h) * 0.036);
      ctx.strokeStyle = rgba(palette.accent, 0.7);
      ctx.lineWidth = 3;
      roundRectPath(ctx, inset, inset, w - inset * 2, h - inset * 2, 22);
      ctx.stroke();
      ctx.restore();
    }

    // If a product background photo is uploaded (for non-split layouts, blend smoothly with scrim)
    if (bgImg && bgImg.naturalWidth && layout !== 'split') {
      ctx.save();
      drawCoverImage(ctx, bgImg, 0, 0, w, h);
      const scrim = ctx.createLinearGradient(0, 0, w > h ? w : 0, w > h ? 0 : h);
      scrim.addColorStop(0, rgba(palette.bg, 0.92));
      scrim.addColorStop(0.58, rgba(palette.bg, 0.76));
      scrim.addColorStop(1, rgba(palette.bg, 0.35));
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  function renderSplitLayout(ctx, w, h, state) {
    const { palette, brand, badge, headline, subhead, cta, url, bgImg, logoImg } = state;
    const isStory = h > w * 1.2;
    const isBanner = w > h * 2.2;
    const scale = isBanner ? 0.62 : isStory ? 1.05 : w > h ? 0.78 : 0.95;

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, w, h);

    // Visual Showcase Pane (Right side on horizontal/square, Top on story)
    const pane = isStory
      ? { x: 0, y: 0, w: w, h: Math.round(h * 0.44) }
      : { x: Math.round(w * 0.56), y: 0, w: w - Math.round(w * 0.56), h: h };

    ctx.save();
    ctx.beginPath();
    ctx.rect(pane.x, pane.y, pane.w, pane.h);
    ctx.clip();

    if (bgImg && bgImg.naturalWidth) {
      drawCoverImage(ctx, bgImg, pane.x, pane.y, pane.w, pane.h);
      // Subtle tint for cohesion
      ctx.fillStyle = rgba(palette.accent, 0.14);
      ctx.fillRect(pane.x, pane.y, pane.w, pane.h);
    } else {
      // Stylized geometric showcase graphic when no photo uploaded
      const grad = ctx.createLinearGradient(pane.x, pane.y, pane.x + pane.w, pane.y + pane.h);
      grad.addColorStop(0, palette.accent);
      grad.addColorStop(1, rgba(palette.accent, 0.65));
      ctx.fillStyle = grad;
      ctx.fillRect(pane.x, pane.y, pane.w, pane.h);

      drawDotGrid(ctx, pane.w, pane.h, rgba('#ffffff', 0.16), 28, 2);

      // Center monogram card inside showcase pane
      const cardS = Math.min(pane.w, pane.h) * 0.56;
      const cx = pane.x + pane.w / 2;
      const cy = pane.y + pane.h / 2;
      ctx.fillStyle = rgba('#000000', 0.18);
      roundRectPath(ctx, cx - cardS / 2, cy - cardS / 2, cardS, cardS, 28 * scale);
      ctx.fill();
      ctx.strokeStyle = rgba('#ffffff', 0.35);
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = contrastOn(palette.accent);
      ctx.font = `800 ${Math.round(cardS * 0.46)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((brand || 'A').trim().charAt(0).toUpperCase(), cx, cy + 4);
    }
    ctx.restore();

    // Content Pane
    const padX = Math.round((isBanner ? 44 : 64) * scale);
    const padY = Math.round((isBanner ? 34 : 66) * scale);
    const contentX = padX;
    const contentY = isStory ? pane.h + padY : padY;
    const contentW = isStory ? w - padX * 2 : pane.x - padX * 2;
    const contentH = isStory ? h - pane.h - padY * 2 : h - padY * 2;

    // Header
    drawBrandHeader(ctx, contentX, contentY, brand, logoImg, palette, scale * 0.95, false);

    // Badge
    const badgeY = contentY + Math.round(isBanner ? 52 : 76 * scale);
    const badgeH = drawBadge(ctx, contentX, badgeY, badge, palette, scale * 0.9, 'glass', false);

    // Headline
    const headY = badgeY + (badgeH ? badgeH + Math.round(24 * scale) : 0);
    const headMaxH = Math.round(contentH * (isBanner ? 0.34 : 0.38));
    const headFit = fitWrappedText(
      ctx,
      headline,
      contentW,
      headMaxH,
      '800',
      '"Space Grotesk", "Inter", sans-serif',
      Math.round((isBanner ? 48 : isStory ? 74 : 64) * scale),
      Math.round(26 * scale),
      1.1,
      isBanner ? 2 : 4
    );

    ctx.fillStyle = palette.text;
    ctx.font = `800 ${headFit.size}px "Space Grotesk", "Inter", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    headFit.lines.forEach((line, i) => {
      ctx.fillText(line, contentX, headY + i * headFit.lineHeight);
    });

    // Subhead
    const subY = headY + headFit.lines.length * headFit.lineHeight + Math.round(18 * scale);
    if (!isBanner && subhead) {
      const subFit = fitWrappedText(
        ctx,
        subhead,
        contentW,
        Math.round(contentH * 0.2),
        '500',
        '"Inter", sans-serif',
        Math.round(26 * scale),
        Math.round(17 * scale),
        1.4,
        3
      );
      ctx.fillStyle = rgba(palette.text, 0.78);
      ctx.font = `500 ${subFit.size}px "Inter", sans-serif`;
      subFit.lines.forEach((line, i) => {
        ctx.fillText(line, contentX, subY + i * subFit.lineHeight);
      });
    }

    // Bottom CTA + URL
    const ctaY = contentY + contentH - Math.round(58 * scale);
    const ctaMetrics = drawCtaButton(ctx, contentX, ctaY, cta, palette, scale * 0.92, 'solid', false);
    if (url && !isBanner) {
      ctx.fillStyle = rgba(palette.text, 0.56);
      ctx.font = `600 ${Math.round(18 * scale)}px "Inter", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const urlX = contentX + ctaMetrics.w + Math.round(22 * scale);
      if (urlX + 120 < contentX + contentW) {
        ctx.fillText(url, urlX, ctaY + ctaMetrics.h / 2);
      }
    }
  }

  function renderAdGraphic(canvas, state) {
    const format = FORMATS[state.format] || FORMATS.square;
    if (canvas.width !== format.width || canvas.height !== format.height) {
      canvas.width = format.width;
      canvas.height = format.height;
    }

    const ctx = canvas.getContext('2d');
    const w = format.width;
    const h = format.height;
    const layout = state.layout || 'swiss';
    const palette = state.palette || { bg: '#0f172a', accent: '#6366f1', text: '#f8fafc', muted: '#cbd5e1' };

    if (layout === 'split') {
      renderSplitLayout(ctx, w, h, state);
      return;
    }

    drawBackdrop(ctx, w, h, layout, palette, state.bgImg);

    const isStory = h > w * 1.2;
    const isBanner = w > h * 2.2;
    const isLandscape = w > h && !isBanner;
    const scale = isBanner ? 0.64 : isLandscape ? 0.8 : isStory ? 1.06 : 1;

    const centered = layout === 'editorial';
    const padX = Math.round((isBanner ? 56 : centered ? 96 : 80) * scale);
    const padY = Math.round((isBanner ? 34 : 76) * scale);

    // Optional decorative frosted card for Gradient layout
    if (layout === 'gradient' && !isBanner) {
      ctx.save();
      const inset = Math.round(44 * scale);
      roundRectPath(ctx, inset, inset, w - inset * 2, h - inset * 2, 28 * scale);
      ctx.fillStyle = rgba(luminance(palette.bg) < 0.5 ? '#ffffff' : '#000000', 0.05);
      ctx.fill();
      ctx.strokeStyle = rgba(palette.text, 0.12);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Banner horizontal compact layout (text left, CTA right)
    if (isBanner) {
      drawBrandHeader(ctx, padX, padY, state.brand, state.logoImg, palette, scale * 0.9, false);
      drawBadge(ctx, padX + 260, padY - 1, state.badge, palette, scale * 0.85, layout === 'neon' ? 'sharp' : 'pill', false);

      const headFont = layout === 'editorial' || layout === 'artisan'
        ? '"Playfair Display", Georgia, serif'
        : '"Space Grotesk", "Inter", sans-serif';
      const maxTextW = Math.round(w * 0.62);
      const headFit = fitWrappedText(ctx, state.headline, maxTextW, 130, '700', headFont, 54, 28, 1.12, 2);
      ctx.fillStyle = palette.text;
      ctx.font = `700 ${headFit.size}px ${headFont}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      headFit.lines.forEach((line, i) => {
        ctx.fillText(line, padX, 118 + i * headFit.lineHeight);
      });

      if (state.subhead) {
        ctx.fillStyle = rgba(palette.text, 0.78);
        ctx.font = `500 20px "Inter", sans-serif`;
        const subLines = wrapLines(ctx, state.subhead, maxTextW, 2);
        subLines.forEach((line, i) => {
          ctx.fillText(line, padX, 260 + i * 28);
        });
      }

      const ctaStyle = layout === 'gradient' || layout === 'neon' ? 'glow' : layout === 'swiss' ? 'sharp' : 'pill';
      const ctaX = w - padX - 240;
      drawCtaButton(ctx, ctaX, Math.round(h / 2 - 28), state.cta, palette, 0.85, ctaStyle, false);

      if (state.url) {
        ctx.fillStyle = rgba(palette.text, 0.6);
        ctx.font = `600 16px "Inter", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(state.url, ctaX + 115, Math.round(h / 2 + 52));
      }
      return;
    }

    // Standard Square / Story / Landscape layout
    const anchorX = centered ? w / 2 : padX;
    const textMaxW = centered ? w - padX * 2 : (isLandscape ? w * 0.72 : w - padX * 2);

    // 1. Brand Header
    drawBrandHeader(ctx, anchorX, padY, state.brand, state.logoImg, palette, scale, centered);

    // 2. Offer Badge
    const badgeY = padY + Math.round((isStory ? 190 : isLandscape ? 82 : 115) * scale);
    const badgeStyle = layout === 'editorial' ? 'outline' : layout === 'gradient' ? 'glass' : layout === 'swiss' || layout === 'neon' ? 'sharp' : 'pill';
    const badgeH = drawBadge(ctx, anchorX, badgeY, state.badge, palette, scale, badgeStyle, centered);

    // 3. Headline
    const headY = badgeY + (badgeH ? badgeH + Math.round(32 * scale) : 0);
    const isSerif = layout === 'editorial' || layout === 'artisan';
    const headFamily = isSerif ? '"Playfair Display", Georgia, serif' : '"Space Grotesk", "Inter", sans-serif';
    const headWeight = isSerif ? '700' : '800';
    const headlineText = layout === 'neon' ? (state.headline || '').toUpperCase() : state.headline;

    const headMaxH = Math.round(h * (isStory ? 0.34 : isLandscape ? 0.35 : 0.36));
    const headFit = fitWrappedText(
      ctx,
      headlineText,
      textMaxW,
      headMaxH,
      headWeight,
      headFamily,
      Math.round((isStory ? 96 : isLandscape ? 72 : 84) * scale),
      Math.round(34 * scale),
      1.08,
      4
    );

    ctx.save();
    ctx.fillStyle = palette.text;
    ctx.font = `${headWeight} ${headFit.size}px ${headFamily}`;
    ctx.textAlign = centered ? 'center' : 'left';
    ctx.textBaseline = 'top';
    headFit.lines.forEach((line, i) => {
      ctx.fillText(line, anchorX, headY + i * headFit.lineHeight);
    });
    ctx.restore();

    // Accent divider line for Editorial / Swiss / Artisan
    const afterHeadY = headY + headFit.lines.length * headFit.lineHeight + Math.round(28 * scale);
    if (layout === 'editorial' || layout === 'artisan' || layout === 'swiss') {
      ctx.save();
      ctx.fillStyle = palette.accent;
      const lineW = Math.round(78 * scale);
      ctx.fillRect(centered ? w / 2 - lineW / 2 : padX, afterHeadY, lineW, Math.round(4 * scale));
      ctx.restore();
    }

    // 4. Subheadline
    const subY = afterHeadY + Math.round(26 * scale);
    if (state.subhead) {
      const subFit = fitWrappedText(
        ctx,
        state.subhead,
        centered ? textMaxW * 0.88 : textMaxW * 0.92,
        Math.round(h * 0.18),
        '500',
        '"Inter", sans-serif',
        Math.round((isStory ? 34 : isLandscape ? 25 : 29) * scale),
        Math.round(18 * scale),
        1.42,
        3
      );
      ctx.save();
      ctx.fillStyle = rgba(palette.text, 0.82);
      ctx.font = `500 ${subFit.size}px "Inter", sans-serif`;
      ctx.textAlign = centered ? 'center' : 'left';
      ctx.textBaseline = 'top';
      subFit.lines.forEach((line, i) => {
        ctx.fillText(line, anchorX, subY + i * subFit.lineHeight);
      });
      ctx.restore();
    }

    // Optional Artisan quality seal on Square/Story
    if (layout === 'artisan' && !isLandscape) {
      ctx.save();
      const rx = w - padX - 62 * scale;
      const ry = padY + 34 * scale;
      const rad = 52 * scale;
      ctx.strokeStyle = rgba(palette.accent, 0.85);
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = palette.accent;
      ctx.font = `700 ${Math.round(13 * scale)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FEATURED', rx, ry - 8 * scale);
      ctx.fillText('★ ★ ★', rx, ry + 12 * scale);
      ctx.restore();
    }

    // 5. Footer: CTA + URL
    const footerY = h - padY - Math.round(62 * scale);
    const ctaStyle = layout === 'gradient' || layout === 'neon' ? 'glow' : layout === 'swiss' ? 'sharp' : 'pill';
    const ctaMetrics = drawCtaButton(ctx, anchorX, footerY, state.cta, palette, scale, ctaStyle, centered);

    if (state.url) {
      ctx.save();
      ctx.fillStyle = rgba(palette.text, 0.62);
      ctx.font = `600 ${Math.round(20 * scale)}px "Inter", sans-serif`;
      if (centered) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(state.url, w / 2, footerY + ctaMetrics.h + Math.round(18 * scale));
      } else {
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(state.url, w - padX, footerY + ctaMetrics.h / 2);
      }
      ctx.restore();
    }
  }

  // Motion Ad Frame Renderer (for 9:16 vertical storyboard preview + WebM video export)
  function renderMotionFrame(canvas, concept, scenes, elapsedSec, totalSec, bgImg, logoImg) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const palette = concept.palette || { bg: '#0f172a', accent: '#6366f1', text: '#ffffff' };

    // Determine active scene
    let acc = 0;
    let activeIdx = 0;
    let sceneLocalTime = 0;
    let sceneDur = 3;
    for (let i = 0; i < scenes.length; i++) {
      const dur = scenes[i].duration || totalSec / scenes.length;
      if (elapsedSec <= acc + dur || i === scenes.length - 1) {
        activeIdx = i;
        sceneLocalTime = Math.max(0, elapsedSec - acc);
        sceneDur = dur;
        break;
      }
      acc += dur;
    }

    const scene = scenes[activeIdx];
    const progress = Math.min(1, sceneLocalTime / Math.max(0.4, sceneDur));
    const easeIn = 1 - Math.pow(1 - Math.min(1, sceneLocalTime / 0.48), 3);

    // Animated backdrop
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, w, h);

    if (bgImg && bgImg.naturalWidth) {
      ctx.save();
      const zoom = 1.03 + progress * 0.08;
      ctx.translate(w / 2, h / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-w / 2, -h / 2);
      drawCoverImage(ctx, bgImg, 0, 0, w, h);
      ctx.restore();
      ctx.fillStyle = rgba(palette.bg, 0.72);
      ctx.fillRect(0, 0, w, h);
    }

    // Drifting ambient orb
    const orbX = w * (0.25 + 0.5 * Math.sin(elapsedSec * 0.7 + activeIdx));
    const orbY = h * (0.28 + 0.35 * Math.cos(elapsedSec * 0.55));
    const orb = ctx.createRadialGradient(orbX, orbY, 10, orbX, orbY, w * 0.75);
    orb.addColorStop(0, rgba(palette.accent, 0.45));
    orb.addColorStop(1, rgba(palette.accent, 0));
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, w, h);

    drawDotGrid(ctx, w, h, rgba(palette.text, 0.06), 28, 1.2);

    // Top Brand Header
    drawBrandHeader(ctx, 36, 46, concept.brand, logoImg, palette, 0.65, false);

    // Scene beat pill
    ctx.save();
    ctx.globalAlpha = easeIn;
    const beatY = 140 + (1 - easeIn) * 24;
    drawBadge(ctx, w / 2, beatY, `${scene.time} · ${scene.beat}`, palette, 0.68, 'glass', true);

    // Main Kinetic Overlay Text
    const textY = h * 0.36 + (1 - easeIn) * 34;
    const fit = fitWrappedText(
      ctx,
      scene.overlay || concept.headline,
      w - 76,
      h * 0.28,
      '800',
      '"Space Grotesk", "Inter", sans-serif',
      54,
      26,
      1.12,
      4
    );
    ctx.fillStyle = palette.text;
    ctx.font = `800 ${fit.size}px "Space Grotesk", "Inter", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    fit.lines.forEach((line, i) => {
      ctx.fillText(line, w / 2, textY + i * fit.lineHeight);
    });

    // Voiceover subtitle caption box near bottom
    const voText = (scene.voiceover || '').replace(/^"|"$/g, '');
    if (voText) {
      const capFit = fitWrappedText(ctx, voText, w - 96, 130, '600', '"Inter", sans-serif', 20, 15, 1.35, 3);
      const boxH = capFit.lines.length * capFit.lineHeight + 28;
      const boxY = h - 220 - boxH / 2;
      roundRectPath(ctx, 32, boxY, w - 64, boxH, 14);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `600 ${capFit.size}px "Inter", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      capFit.lines.forEach((l, i) => {
        ctx.fillText(l, w / 2, boxY + 14 + i * capFit.lineHeight);
      });
    }

    // Bottom pulsing CTA bar on final scene (or subtle URL on earlier scenes)
    if (activeIdx === scenes.length - 1) {
      const pulse = 1 + 0.03 * Math.sin(elapsedSec * 9);
      ctx.save();
      ctx.translate(w / 2, h - 98);
      ctx.scale(pulse, pulse);
      drawCtaButton(ctx, 0, -24, concept.cta, palette, 0.72, 'glow', true);
      ctx.restore();
    } else {
      ctx.fillStyle = rgba(palette.text, 0.65);
      ctx.font = '600 16px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(concept.url || '', w / 2, h - 72);
    }

    ctx.restore();
    return activeIdx;
  }

  AdForge.FORMATS = FORMATS;
  AdForge.Renderer = {
    renderAdGraphic,
    renderMotionFrame
  };
})(window);
