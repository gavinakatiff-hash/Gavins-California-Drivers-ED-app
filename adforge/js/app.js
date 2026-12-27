(function (global) {
  'use strict';

  const AdForge = global.AdForge;
  const HISTORY_KEY = 'adforge_history_v1';

  const state = {
    campaign: null,
    activeConceptIdx: 0,
    activeFormat: 'square',
    activeTab: 'visuals',
    videoDuration: 15,
    bgImg: null,
    logoImg: null,
    motionPlaying: false,
    motionRaf: null,
    motionStartTime: 0,
    motionElapsed: 0,
    recording: false
  };

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  function showToast(message) {
    const toast = $('toast');
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.add('hidden'), 3000);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function copyToClipboard(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label ? `Copied ${label}` : 'Copied to clipboard');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(label ? `Copied ${label}` : 'Copied to clipboard');
    }
  }

  function activeConcept() {
    if (!state.campaign) return null;
    return state.campaign.concepts[state.activeConceptIdx] || state.campaign.concepts[0];
  }

  // ---- History Persistence ----
  function loadHistory() {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function saveToHistory(campaign) {
    try {
      const list = loadHistory().filter((c) => c.id !== campaign.id);
      list.unshift(campaign);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 20)));
      renderHistoryList();
    } catch {
      // ignore storage limits
    }
  }

  function renderHistoryList() {
    const list = loadHistory();
    const badge = $('historyCountBadge');
    const container = $('historyList');

    if (list.length > 0) {
      badge.textContent = String(list.length);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }

    if (!list.length) {
      container.innerHTML = '<p class="empty-state">No saved campaigns yet. Generate your first ad to see it here.</p>';
      return;
    }

    container.innerHTML = list.map((item) => {
      const dateStr = new Date(item.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
      return `
        <button type="button" class="history-item" data-id="${escapeHtml(item.id)}">
          <div class="history-item-title">${escapeHtml(item.brand)} · ${escapeHtml(item.goal)}</div>
          <div class="history-item-prompt">${escapeHtml(item.prompt)}</div>
          <div class="history-item-meta">${escapeHtml(item.source || 'Smart Engine')} · ${escapeHtml(dateStr)}</div>
        </button>
      `;
    }).join('');

    container.querySelectorAll('.history-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = list.find((x) => x.id === btn.dataset.id);
        if (found) {
          loadCampaignIntoStudio(found);
          $('historyOverlay').classList.add('hidden');
          showToast(`Loaded "${found.brand}" campaign`);
        }
      });
    });
  }

  // ---- AI Status UI ----
  function syncAiStatusUI() {
    const settings = AdForge.AI.getSettings();
    const live = AdForge.AI.isLiveConfigured(settings);
    const dot = $('aiStatusDot');
    const label = $('aiStatusLabel');
    const aiImgBtn = $('generateAiImageBtn');

    if (live) {
      dot.className = 'status-dot dot-live';
      const names = { gemini: 'Gemini Live', openai: 'OpenAI Live', vercel: 'Vercel AI Gateway' };
      label.textContent = names[settings.provider] || 'AI Live';
    } else {
      dot.className = 'status-dot dot-local';
      label.textContent = 'Instant Mode';
    }

    if (live && settings.provider === 'openai') {
      aiImgBtn.classList.remove('hidden');
    } else {
      aiImgBtn.classList.add('hidden');
    }
  }

  // ---- Rendering the Visual Canvas ----
  function renderVisualCanvas() {
    const concept = activeConcept();
    if (!concept) return;
    AdForge.Renderer.renderAdGraphic($('adCanvas'), {
      format: state.activeFormat,
      layout: concept.layout,
      palette: concept.palette,
      brand: concept.brand,
      badge: concept.badge,
      headline: concept.headline,
      subhead: concept.subhead,
      cta: concept.cta,
      url: concept.url,
      bgImg: state.bgImg,
      logoImg: state.logoImg
    });
  }

  function syncInspectorFromConcept() {
    const concept = activeConcept();
    if (!concept) return;
    $('editBrand').value = concept.brand || '';
    $('editBadge').value = concept.badge || '';
    $('editHeadline').value = concept.headline || '';
    $('editSubhead').value = concept.subhead || '';
    $('editCta').value = concept.cta || '';
    $('editUrl').value = concept.url || '';
    $('colorBg').value = concept.palette.bg || '#0f172a';
    $('colorAccent').value = concept.palette.accent || '#6366f1';
    $('colorText').value = concept.palette.text || '#f8fafc';

    document.querySelectorAll('#templateStrip .tpl-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.layout === concept.layout);
    });
  }

  function renderAngleSwitcher() {
    const container = $('angleSwitcher');
    if (!state.campaign) return;
    container.innerHTML = state.campaign.concepts.map((c, idx) => `
      <button type="button" class="angle-btn ${idx === state.activeConceptIdx ? 'active' : ''}" data-idx="${idx}" role="tab" aria-selected="${idx === state.activeConceptIdx}">
        <span>${idx + 1}. ${escapeHtml(c.label)}</span>
        <span class="angle-tag">${escapeHtml(c.tag)}</span>
      </button>
    `).join('');

    container.querySelectorAll('.angle-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeConceptIdx = Number(btn.dataset.idx);
        stopMotion();
        renderAllViews();
      });
    });
  }

  // ---- Rendering Platform Copy Kit ----
  function renderCopyKit() {
    const concept = activeConcept();
    if (!concept) return;
    const { meta, google, linkedin, x, targeting } = concept.copy;

    const googleHeadlinesHtml = google.headlines.map((h, i) => {
      const over = h.length > 30;
      return `
        <div class="copy-block">
          <div class="copy-block-label">
            <span>Headline ${i + 1}</span>
            <span class="char-badge ${over ? 'over' : ''}">${h.length}/30</span>
          </div>
          <p class="copy-block-text">${escapeHtml(h)}</p>
        </div>
      `;
    }).join('');

    const googleDescsHtml = google.descriptions.map((d, i) => {
      const over = d.length > 90;
      return `
        <div class="copy-block">
          <div class="copy-block-label">
            <span>Description ${i + 1}</span>
            <span class="char-badge ${over ? 'over' : ''}">${d.length}/90</span>
          </div>
          <p class="copy-block-text">${escapeHtml(d)}</p>
        </div>
      `;
    }).join('');

    $('copyGrid').innerHTML = `
      <article class="copy-card">
        <div class="copy-card-head">
          <div class="platform-pill"><span class="platform-dot" style="background:#3b82f6"></span>Meta (Instagram &amp; Facebook)</div>
          <button type="button" class="btn btn-secondary btn-xs copy-section-btn" data-copy="meta">Copy</button>
        </div>
        <div class="copy-block">
          <div class="copy-block-label"><span>Primary Text</span></div>
          <p class="copy-block-text">${escapeHtml(meta.primaryText)}</p>
        </div>
        <div class="copy-block">
          <div class="copy-block-label"><span>Headline &amp; Link Description</span><span class="char-badge">${escapeHtml(meta.cta)}</span></div>
          <p class="copy-block-text"><strong>${escapeHtml(meta.headline)}</strong>\n${escapeHtml(meta.description)}</p>
        </div>
        <div class="tag-list">
          ${(meta.hashtags || []).map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join('')}
        </div>
      </article>

      <article class="copy-card">
        <div class="copy-card-head">
          <div class="platform-pill"><span class="platform-dot" style="background:#22c55e"></span>Google Search Ads</div>
          <button type="button" class="btn btn-secondary btn-xs copy-section-btn" data-copy="google">Copy</button>
        </div>
        <div class="copy-block">
          <div class="copy-block-label"><span>Display Path</span></div>
          <p class="copy-block-text">${escapeHtml(google.displayUrl)}</p>
        </div>
        ${googleHeadlinesHtml}
        ${googleDescsHtml}
      </article>

      <article class="copy-card">
        <div class="copy-card-head">
          <div class="platform-pill"><span class="platform-dot" style="background:#0ea5e9"></span>LinkedIn Sponsored Content</div>
          <button type="button" class="btn btn-secondary btn-xs copy-section-btn" data-copy="linkedin">Copy</button>
        </div>
        <div class="copy-block">
          <div class="copy-block-label"><span>Introductory Text</span></div>
          <p class="copy-block-text">${escapeHtml(linkedin.intro)}</p>
        </div>
        <div class="copy-block">
          <div class="copy-block-label"><span>Card Headline</span><span class="char-badge">${escapeHtml(linkedin.cta)}</span></div>
          <p class="copy-block-text">${escapeHtml(linkedin.headline)}</p>
        </div>
      </article>

      <article class="copy-card">
        <div class="copy-card-head">
          <div class="platform-pill"><span class="platform-dot" style="background:#f4f5f7"></span>X (Twitter) &amp; Targeting Brief</div>
          <button type="button" class="btn btn-secondary btn-xs copy-section-btn" data-copy="x">Copy Post</button>
        </div>
        <div class="copy-block">
          <div class="copy-block-label"><span>Promoted Post</span><span class="char-badge ${x.post.length > 280 ? 'over' : ''}">${x.post.length}/280</span></div>
          <p class="copy-block-text">${escapeHtml(x.post)}</p>
        </div>
        <div class="copy-block">
          <div class="copy-block-label"><span>Recommended Audiences</span></div>
          <div class="tag-list">
            ${(targeting.audiences || []).map((a) => `<span class="tag-pill">${escapeHtml(a)}</span>`).join('')}
          </div>
        </div>
        <div class="copy-block">
          <div class="copy-block-label"><span>Geo &amp; Starter Budget</span></div>
          <p class="copy-block-text">${escapeHtml(targeting.location)}\n${escapeHtml(targeting.budgetTip)}</p>
        </div>
      </article>
    `;

    $('copyGrid').querySelectorAll('.copy-section-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.copy;
        if (key === 'meta') {
          copyToClipboard(
            `${meta.primaryText}\n\nHeadline: ${meta.headline}\nDescription: ${meta.description}\nCTA: ${meta.cta}\n${(meta.hashtags || []).join(' ')}`,
            'Meta ad copy'
          );
        } else if (key === 'google') {
          copyToClipboard(
            `Display URL: ${google.displayUrl}\nHeadlines:\n- ${google.headlines.join('\n- ')}\nDescriptions:\n- ${google.descriptions.join('\n- ')}`,
            'Google Search ads'
          );
        } else if (key === 'linkedin') {
          copyToClipboard(`${linkedin.intro}\n\nHeadline: ${linkedin.headline}\nCTA: ${linkedin.cta}`, 'LinkedIn copy');
        } else if (key === 'x') {
          copyToClipboard(x.post, 'X post');
        }
      });
    });
  }

  // ---- Video Storyboard & Motion Preview ----
  function getActiveScenes() {
    const concept = activeConcept();
    if (!concept) return [];
    return concept.video.scripts[state.videoDuration] || concept.video.scripts[15] || [];
  }

  function renderVideoStoryboard() {
    const concept = activeConcept();
    if (!concept) return;
    const scenes = getActiveScenes();
    $('scriptMusicNote').textContent = 'Audio direction: ' + (concept.video.musicNote || 'Upbeat modern soundtrack.');

    $('storyboardScenes').innerHTML = scenes.map((s, idx) => `
      <div class="scene-card" data-scene-idx="${idx}">
        <div class="scene-head">
          <span class="scene-time">${escapeHtml(s.time)}</span>
          <span class="scene-beat">${escapeHtml(s.beat)}</span>
        </div>
        <div class="scene-grid">
          <div>
            <div class="scene-col-label">Visual Shot</div>
            <p class="scene-col-text">${escapeHtml(s.visual)}</p>
          </div>
          <div>
            <div class="scene-col-label">On-Screen Text</div>
            <p class="scene-col-text"><strong>${escapeHtml(s.overlay)}</strong></p>
          </div>
          <div>
            <div class="scene-col-label">Voiceover</div>
            <p class="scene-col-text">${escapeHtml(s.voiceover)}</p>
          </div>
        </div>
      </div>
    `).join('');

    drawMotionAt(0);
  }

  function drawMotionAt(elapsedSec) {
    const concept = activeConcept();
    if (!concept) return;
    const scenes = getActiveScenes();
    const total = scenes.reduce((acc, s) => acc + (s.duration || 3), 0) || state.videoDuration;
    const activeIdx = AdForge.Renderer.renderMotionFrame(
      $('motionCanvas'),
      concept,
      scenes,
      elapsedSec,
      total,
      state.bgImg,
      state.logoImg
    );

    const pct = Math.min(100, (elapsedSec / total) * 100);
    $('motionProgressBar').style.width = pct.toFixed(1) + '%';

    document.querySelectorAll('#storyboardScenes .scene-card').forEach((card, idx) => {
      card.classList.toggle('active-scene', idx === activeIdx);
    });
  }

  function stopMotion() {
    state.motionPlaying = false;
    if (state.motionRaf) cancelAnimationFrame(state.motionRaf);
    state.motionRaf = null;
    $('playMotionLabel').textContent = 'Play Preview';
  }

  function toggleMotion() {
    if (state.motionPlaying) {
      stopMotion();
      return;
    }
    const scenes = getActiveScenes();
    const total = scenes.reduce((acc, s) => acc + (s.duration || 3), 0) || state.videoDuration;
    state.motionPlaying = true;
    state.motionStartTime = performance.now();
    $('playMotionLabel').textContent = 'Pause Preview';

    function tick(now) {
      if (!state.motionPlaying) return;
      const elapsed = (now - state.motionStartTime) / 1000;
      if (elapsed >= total) {
        drawMotionAt(total);
        stopMotion();
        return;
      }
      drawMotionAt(elapsed);
      state.motionRaf = requestAnimationFrame(tick);
    }
    state.motionRaf = requestAnimationFrame(tick);
  }

  function recordMotionVideo() {
    if (state.recording) return;
    const canvas = $('motionCanvas');
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
      showToast('Video recording is not supported in this browser — try Chrome or Edge.');
      return;
    }

    stopMotion();
    const scenes = getActiveScenes();
    const total = scenes.reduce((acc, s) => acc + (s.duration || 3), 0) || state.videoDuration;
    const stream = canvas.captureStream(30);
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';

    let recorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType: mime });
    } catch {
      recorder = new MediaRecorder(stream);
    }

    const chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      state.recording = false;
      $('recordVideoBtn').disabled = false;
      $('recordVideoLabel').textContent = 'Export Video (.webm)';
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = (activeConcept()?.brand || 'ad').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      a.href = url;
      a.download = `${slug}-motion-ad-${state.videoDuration}s.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast('Downloaded motion ad video (.webm)');
    };

    state.recording = true;
    $('recordVideoBtn').disabled = true;
    $('recordVideoLabel').textContent = `Recording ${total}s...`;

    const start = performance.now();
    recorder.start();

    function recFrame(now) {
      const elapsed = (now - start) / 1000;
      if (elapsed >= total) {
        drawMotionAt(total);
        recorder.stop();
        return;
      }
      drawMotionAt(elapsed);
      requestAnimationFrame(recFrame);
    }
    requestAnimationFrame(recFrame);
  }

  // ---- Export Helpers ----
  function downloadCanvasAsPng(formatId) {
    const concept = activeConcept();
    if (!concept) return;
    const tempCanvas = document.createElement('canvas');
    AdForge.Renderer.renderAdGraphic(tempCanvas, {
      format: formatId,
      layout: concept.layout,
      palette: concept.palette,
      brand: concept.brand,
      badge: concept.badge,
      headline: concept.headline,
      subhead: concept.subhead,
      cta: concept.cta,
      url: concept.url,
      bgImg: state.bgImg,
      logoImg: state.logoImg
    });
    const slug = (concept.brand || 'ad').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const link = document.createElement('a');
    link.download = `${slug}-${concept.id}-${formatId}.png`;
    link.href = tempCanvas.toDataURL('image/png');
    link.click();
  }

  function buildFullTextBrief() {
    const c = activeConcept();
    if (!c) return '';
    const scenes = getActiveScenes();
    return [
      `ADFORGE CAMPAIGN BRIEF — ${c.brand.toUpperCase()}`,
      `Concept: ${c.label} (${c.tag})`,
      `Prompt: ${state.campaign.prompt}`,
      `========================================`,
      ``,
      `[VISUAL AD GRAPHIC]`,
      `Badge: ${c.badge}`,
      `Headline: ${c.headline}`,
      `Subheadline: ${c.subhead}`,
      `CTA: ${c.cta}`,
      `URL: ${c.url}`,
      ``,
      `[META — INSTAGRAM & FACEBOOK]`,
      c.copy.meta.primaryText,
      `Headline: ${c.copy.meta.headline}`,
      `Description: ${c.copy.meta.description}`,
      `Hashtags: ${(c.copy.meta.hashtags || []).join(' ')}`,
      ``,
      `[GOOGLE SEARCH ADS]`,
      `Display URL: ${c.copy.google.displayUrl}`,
      ...c.copy.google.headlines.map((h, i) => `Headline ${i + 1}: ${h}`),
      ...c.copy.google.descriptions.map((d, i) => `Description ${i + 1}: ${d}`),
      ``,
      `[LINKEDIN SPONSORED CONTENT]`,
      c.copy.linkedin.intro,
      `Headline: ${c.copy.linkedin.headline}`,
      ``,
      `[X / TWITTER]`,
      c.copy.x.post,
      ``,
      `[TARGETING & BUDGET]`,
      `Audiences: ${(c.copy.targeting.audiences || []).join(' | ')}`,
      `Location: ${c.copy.targeting.location}`,
      `Budget Tip: ${c.copy.targeting.budgetTip}`,
      ``,
      `[SHORT-FORM VIDEO SCRIPT (${state.videoDuration}s)]`,
      `Music: ${c.video.musicNote}`,
      ...scenes.map((s) => `${s.time} [${s.beat}]\n  Visual: ${s.visual}\n  Text Overlay: ${s.overlay}\n  Voiceover: ${s.voiceover}`)
    ].join('\n');
  }

  // ---- Master View Render ----
  function renderAllViews() {
    if (!state.campaign) return;
    $('studioWorkspace').classList.remove('hidden');
    $('engineBadge').textContent = state.campaign.source || 'Smart Engine';
    renderAngleSwitcher();
    syncInspectorFromConcept();
    renderVisualCanvas();
    renderCopyKit();
    renderVideoStoryboard();
  }

  function loadCampaignIntoStudio(campaign) {
    state.campaign = JSON.parse(JSON.stringify(campaign));
    state.activeConceptIdx = 0;
    $('promptInput').value = campaign.prompt || '';
    if (campaign.goal) $('goalSelect').value = campaign.goal;
    if (campaign.tone) $('toneSelect').value = campaign.tone;
    stopMotion();
    renderAllViews();
  }

  // ---- Palette Presets ----
  function initPalettePresets() {
    const container = $('palettePresets');
    container.innerHTML = AdForge.PALETTE_PRESETS.map((p, idx) => `
      <button type="button" class="swatch-btn" data-idx="${idx}" title="${escapeHtml(p.name)}">
        <span style="background:${p.bg}"></span>
        <span style="background:${p.accent}"></span>
        <span style="background:${p.text}"></span>
      </button>
    `).join('');

    container.querySelectorAll('.swatch-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const concept = activeConcept();
        if (!concept) return;
        const p = AdForge.PALETTE_PRESETS[Number(btn.dataset.idx)];
        concept.palette = { ...p };
        syncInspectorFromConcept();
        renderVisualCanvas();
        drawMotionAt(0);
      });
    });
  }

  // ---- Image Upload Helpers ----
  function loadFileAsImage(file, onLoad) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => onLoad(img, file.name);
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function updateClearImagesButton() {
    const btn = $('clearImagesBtn');
    if (state.bgImg || state.logoImg) btn.classList.remove('hidden');
    else btn.classList.add('hidden');
  }

  // ---- Event Bindings ----
  function bindEvents() {
    // Generate Form
    $('promptForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const prompt = $('promptInput').value.trim();
      if (!prompt) {
        showToast('Type a quick description of your business first.');
        $('promptInput').focus();
        return;
      }

      const live = AdForge.AI.isLiveConfigured();
      $('generateBtn').disabled = true;
      $('generateBtnText').textContent = live ? 'Generating with AI...' : 'Generating...';
      $('loadingBanner').classList.remove('hidden');
      $('loadingTitle').textContent = live
        ? 'Generating custom campaign with your AI provider...'
        : 'Crafting your multi-format campaign...';

      try {
        const { campaign, warning } = await AdForge.AI.generateCampaign({
          prompt,
          goal: $('goalSelect').value,
          tone: $('toneSelect').value,
          style: $('styleSelect').value
        });
        state.campaign = campaign;
        state.activeConceptIdx = 0;
        stopMotion();
        saveToHistory(campaign);
        renderAllViews();
        if (warning) {
          showToast(warning);
        } else {
          showToast(`Created 3 ad concepts for ${campaign.brand}`);
        }
      } finally {
        $('generateBtn').disabled = false;
        $('generateBtnText').textContent = 'Generate Ad Campaign';
        $('loadingBanner').classList.add('hidden');
      }
    });

    // Example prompt chips
    $('exampleChips').querySelectorAll('.chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        $('promptInput').value = chip.dataset.prompt;
        $('promptForm').requestSubmit();
      });
    });

    // Studio tabs
    document.querySelectorAll('.studio-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        state.activeTab = target;
        document.querySelectorAll('.studio-tab').forEach((t) => {
          const isActive = t.dataset.tab === target;
          t.classList.toggle('active', isActive);
          t.setAttribute('aria-selected', String(isActive));
        });
        document.querySelectorAll('.tab-panel').forEach((p) => {
          p.classList.toggle('active', p.id === 'tab-' + target);
        });
        if (target === 'video') drawMotionAt(0);
        else stopMotion();
      });
    });

    // Aspect ratio pills
    $('formatPills').querySelectorAll('.format-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        state.activeFormat = pill.dataset.format;
        $('formatPills').querySelectorAll('.format-pill').forEach((p) => {
          p.classList.toggle('active', p.dataset.format === state.activeFormat);
        });
        renderVisualCanvas();
      });
    });

    // Layout template buttons
    $('templateStrip').querySelectorAll('.tpl-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const concept = activeConcept();
        if (!concept) return;
        concept.layout = btn.dataset.layout;
        $('templateStrip').querySelectorAll('.tpl-btn').forEach((b) => {
          b.classList.toggle('active', b.dataset.layout === concept.layout);
        });
        renderVisualCanvas();
      });
    });

    // Live text & color editing
    const bindField = (id, key) => {
      $(id).addEventListener('input', (e) => {
        const concept = activeConcept();
        if (!concept) return;
        concept[key] = e.target.value;
        renderVisualCanvas();
        if (state.activeTab === 'video') drawMotionAt(0);
      });
    };
    bindField('editBrand', 'brand');
    bindField('editBadge', 'badge');
    bindField('editHeadline', 'headline');
    bindField('editSubhead', 'subhead');
    bindField('editCta', 'cta');
    bindField('editUrl', 'url');

    const bindColor = (id, key) => {
      $(id).addEventListener('input', (e) => {
        const concept = activeConcept();
        if (!concept) return;
        concept.palette[key] = e.target.value;
        renderVisualCanvas();
        if (state.activeTab === 'video') drawMotionAt(0);
      });
    };
    bindColor('colorBg', 'bg');
    bindColor('colorAccent', 'accent');
    bindColor('colorText', 'text');

    $('shufflePaletteBtn').addEventListener('click', () => {
      const concept = activeConcept();
      if (!concept) return;
      const presets = AdForge.PALETTE_PRESETS;
      const curIdx = presets.findIndex((p) => p.bg === concept.palette.bg);
      const next = presets[(curIdx + 1) % presets.length];
      concept.palette = { ...next };
      syncInspectorFromConcept();
      renderVisualCanvas();
      drawMotionAt(0);
    });

    // Image & logo uploads
    $('bgImageInput').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      loadFileAsImage(file, (img, name) => {
        state.bgImg = img;
        $('bgUploadBox').classList.add('has-file');
        $('bgUploadLabel').textContent = '✓ ' + (name.length > 14 ? name.slice(0, 12) + '…' : name);
        updateClearImagesButton();
        renderVisualCanvas();
        drawMotionAt(0);
      });
    });

    $('logoImageInput').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      loadFileAsImage(file, (img, name) => {
        state.logoImg = img;
        $('logoUploadBox').classList.add('has-file');
        $('logoUploadLabel').textContent = '✓ ' + (name.length > 14 ? name.slice(0, 12) + '…' : name);
        updateClearImagesButton();
        renderVisualCanvas();
        drawMotionAt(0);
      });
    });

    $('clearImagesBtn').addEventListener('click', () => {
      state.bgImg = null;
      state.logoImg = null;
      $('bgImageInput').value = '';
      $('logoImageInput').value = '';
      $('bgUploadBox').classList.remove('has-file');
      $('logoUploadBox').classList.remove('has-file');
      $('bgUploadLabel').textContent = '+ Product Photo';
      $('logoUploadLabel').textContent = '+ Brand Logo';
      updateClearImagesButton();
      renderVisualCanvas();
      drawMotionAt(0);
    });

    // Optional OpenAI DALL-E visual generator
    $('generateAiImageBtn').addEventListener('click', async () => {
      if (!state.campaign) return;
      const btn = $('generateAiImageBtn');
      btn.disabled = true;
      btn.textContent = 'Generating art...';
      try {
        const dataUrl = await AdForge.AI.generateBackgroundVisual(state.campaign.prompt);
        const img = new Image();
        img.onload = () => {
          state.bgImg = img;
          $('bgUploadBox').classList.add('has-file');
          $('bgUploadLabel').textContent = '✓ AI Visual';
          updateClearImagesButton();
          renderVisualCanvas();
          drawMotionAt(0);
          showToast('Generated AI background visual!');
        };
        img.src = dataUrl;
      } catch (err) {
        showToast(err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Generate AI Visual';
      }
    });

    // PNG Exports
    $('downloadPngBtn').addEventListener('click', () => {
      downloadCanvasAsPng(state.activeFormat);
      showToast(`Downloaded ${AdForge.FORMATS[state.activeFormat].label} PNG`);
    });

    $('downloadAllBtn').addEventListener('click', () => {
      const keys = Object.keys(AdForge.FORMATS);
      keys.forEach((fmt, idx) => {
        setTimeout(() => downloadCanvasAsPng(fmt), idx * 240);
      });
      showToast('Downloading all 4 ad sizes as PNG...');
    });

    // Copy All Kit & Export Brief
    $('copyAllKitBtn').addEventListener('click', () => {
      copyToClipboard(buildFullTextBrief(), 'full campaign kit');
    });

    $('exportCampaignBtn').addEventListener('click', () => {
      const brief = buildFullTextBrief();
      const blob = new Blob([brief], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = (activeConcept()?.brand || 'campaign').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      a.href = url;
      a.download = `${slug}-ad-campaign-brief.txt`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Exported campaign brief (.txt)');
    });

    // Video controls
    $('videoDurationToggle').querySelectorAll('.dur-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.videoDuration = Number(btn.dataset.duration);
        $('videoDurationToggle').querySelectorAll('.dur-btn').forEach((b) => {
          b.classList.toggle('active', Number(b.dataset.duration) === state.videoDuration);
        });
        stopMotion();
        renderVideoStoryboard();
      });
    });

    $('playMotionBtn').addEventListener('click', toggleMotion);
    $('recordVideoBtn').addEventListener('click', recordMotionVideo);
    $('copyScriptBtn').addEventListener('click', () => {
      const c = activeConcept();
      if (!c) return;
      const scenes = getActiveScenes();
      const txt = [
        `${c.brand} — ${state.videoDuration}s Short-Form Video Script`,
        `Music: ${c.video.musicNote}`,
        '',
        ...scenes.map((s) => `${s.time} (${s.beat})\nVisual: ${s.visual}\nOn-Screen Text: ${s.overlay}\nVO: ${s.voiceover}\n`)
      ].join('\n');
      copyToClipboard(txt, `${state.videoDuration}s video script`);
    });

    // History Drawer
    $('historyToggleBtn').addEventListener('click', () => $('historyOverlay').classList.remove('hidden'));
    $('closeHistoryBtn').addEventListener('click', () => $('historyOverlay').classList.add('hidden'));
    $('historyOverlay').addEventListener('click', (e) => {
      if (e.target === $('historyOverlay')) $('historyOverlay').classList.add('hidden');
    });
    $('clearHistoryBtn').addEventListener('click', () => {
      localStorage.removeItem(HISTORY_KEY);
      renderHistoryList();
      showToast('Cleared campaign history');
    });

    // AI Settings Modal
    const syncModalFields = () => {
      const provider = $('providerSelect').value;
      const isLocal = provider === 'local';
      $('providerKeyFields').classList.toggle('hidden', isLocal);
      $('endpointField').classList.toggle('hidden', provider !== 'vercel');
      if (!isLocal) {
        const labels = {
          gemini: 'Google Gemini API Key',
          openai: 'OpenAI API Key',
          vercel: 'Vercel AI Gateway API Key'
        };
        $('apiKeyLabel').textContent = labels[provider] || 'API Key';
        $('modelInput').placeholder = AdForge.AI.DEFAULT_MODELS[provider] || '';
      }
    };

    $('aiSettingsBtn').addEventListener('click', () => {
      const s = AdForge.AI.getSettings();
      $('providerSelect').value = s.provider;
      $('apiKeyInput').value = s.apiKey || '';
      $('modelInput').value = s.model || '';
      $('endpointInput').value = s.endpoint || 'https://ai-gateway.vercel.sh/v1/chat/completions';
      syncModalFields();
      $('aiModalOverlay').classList.remove('hidden');
    });

    $('providerSelect').addEventListener('change', () => {
      const provider = $('providerSelect').value;
      if (AdForge.AI.DEFAULT_MODELS[provider]) {
        $('modelInput').value = AdForge.AI.DEFAULT_MODELS[provider];
      }
      syncModalFields();
    });

    $('closeAiModalBtn').addEventListener('click', () => $('aiModalOverlay').classList.add('hidden'));
    $('aiModalOverlay').addEventListener('click', (e) => {
      if (e.target === $('aiModalOverlay')) $('aiModalOverlay').classList.add('hidden');
    });

    $('resetAiBtn').addEventListener('click', () => {
      AdForge.AI.saveSettings({ provider: 'local', apiKey: '', model: '' });
      syncAiStatusUI();
      $('aiModalOverlay').classList.add('hidden');
      showToast('Switched to Instant Mode (no API key required)');
    });

    $('aiSettingsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const provider = $('providerSelect').value;
      const apiKey = $('apiKeyInput').value.trim();
      const model = $('modelInput').value.trim();
      const endpoint = $('endpointInput').value.trim();

      if (provider !== 'local' && !apiKey) {
        showToast('Enter an API key or choose Instant Mode.');
        return;
      }

      AdForge.AI.saveSettings({ provider, apiKey, model, endpoint });
      syncAiStatusUI();
      $('aiModalOverlay').classList.add('hidden');
      showToast(provider === 'local' ? 'Saved Instant Mode' : `Connected ${provider.toUpperCase()} provider`);
    });
  }

  // ---- Init ----
  function init() {
    initPalettePresets();
    renderHistoryList();
    syncAiStatusUI();
    bindEvents();

    // Pre-generate a clean starter example after fonts load so the studio feels alive immediately
    const history = loadHistory();
    const boot = () => {
      if (history.length > 0) {
        loadCampaignIntoStudio(history[0]);
      } else {
        const starterPrompt = 'Promote Solace Botanics, an organic vitamin C glow serum for sensitive skin. Offer 20% off first order + free shipping. Luxury minimalist vibe.';
        $('promptInput').value = starterPrompt;
        const starter = AdForge.Engine.generateCampaign({
          prompt: starterPrompt,
          goal: 'sales',
          tone: 'luxury',
          style: 'auto'
        });
        state.campaign = starter;
        renderAllViews();
      }
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(boot);
    } else {
      boot();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
