(function (global) {
  'use strict';

  const AdForge = global.AdForge;
  const HISTORY_KEY = 'quickcreate_history_v1';

  const state = {
    campaign: null,
    activeConceptIdx: 0,
    activeFormat: 'vertical',
    activeTab: 'video',
    videoDuration: 15,
    activeSceneIdx: 0,
    showCaptions: true,
    photos: [],
    logoImg: null,
    playing: false,
    rafId: null,
    playAnchorPerf: 0,
    playAnchorElapsed: 0,
    currentElapsed: 0,
    lastSceneCutIdx: -1,
    recording: false
  };

  const $ = (id) => document.getElementById(id);

  function showToast(message) {
    const toast = $('toast');
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.add('hidden'), 3200);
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

  function getActiveScenes() {
    const c = activeConcept();
    if (!c) return [];
    return c.video.scripts[state.videoDuration] || c.video.scripts[15] || [];
  }

  function getTotalDuration() {
    const scenes = getActiveScenes();
    return scenes.reduce((sum, s) => sum + (s.duration || 3), 0) || state.videoDuration;
  }

  function getSceneStartTime(idx) {
    const scenes = getActiveScenes();
    let acc = 0;
    for (let i = 0; i < idx && i < scenes.length; i++) {
      acc += scenes[i].duration || 3;
    }
    return acc;
  }

  function formatTime(sec) {
    const whole = Math.max(0, Math.floor(sec));
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  // Detect best postable video MIME type (prefer MP4 for Instagram/TikTok/iOS!)
  function pickBestVideoMime() {
    if (typeof MediaRecorder === 'undefined') return null;
    const candidates = [
      { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4', label: 'MP4' },
      { mime: 'video/mp4;codecs=avc1,mp4a', ext: 'mp4', label: 'MP4' },
      { mime: 'video/mp4', ext: 'mp4', label: 'MP4' },
      { mime: 'video/webm;codecs=vp9,opus', ext: 'webm', label: 'WebM' },
      { mime: 'video/webm;codecs=vp8,opus', ext: 'webm', label: 'WebM' },
      { mime: 'video/webm', ext: 'webm', label: 'WebM' }
    ];
    for (const c of candidates) {
      if (MediaRecorder.isTypeSupported(c.mime)) return c;
    }
    return { mime: '', ext: 'webm', label: 'Video' };
  }

  function updateExportButtonLabel() {
    const fmt = pickBestVideoMime();
    const label = fmt && fmt.ext === 'mp4' ? 'Download MP4 Video' : 'Download Video (.webm)';
    $('exportVideoLabel').textContent = label;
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
      // ignore quota limits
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
      container.innerHTML = '<p class="empty-state">No saved video ads yet. Create your first video ad to see it here.</p>';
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
          showToast(`Loaded "${found.brand}" video ad`);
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

    aiImgBtn.classList.toggle('hidden', !(live && settings.provider === 'openai'));
  }

  // ---- Canvas Sizing & Frame Rendering ----
  function syncVideoCanvasSize() {
    const fmt = AdForge.VIDEO_FORMATS[state.activeFormat] || AdForge.VIDEO_FORMATS.vertical;
    const canvas = $('videoCanvas');
    if (canvas.width !== fmt.previewW || canvas.height !== fmt.previewH) {
      canvas.width = fmt.previewW;
      canvas.height = fmt.previewH;
    }
    const shell = $('videoFrameShell');
    shell.className = `video-frame-shell ratio-${fmt.id}`;
  }

  function renderFrameAt(elapsedSec, targetCanvas) {
    const concept = activeConcept();
    if (!concept) return 0;
    const scenes = getActiveScenes();
    const total = getTotalDuration();
    const track = AdForge.Audio.getTrack(concept.musicVibe || 'upbeat');

    const canvas = targetCanvas || $('videoCanvas');
    const activeIdx = AdForge.Renderer.renderVideoFrame(canvas, {
      concept,
      scenes,
      elapsedSec,
      totalSec: total,
      theme: concept.theme || 'kinetic',
      showCaptions: state.showCaptions,
      photos: state.photos,
      logoImg: state.logoImg,
      bpm: track.bpm
    });

    if (!targetCanvas) {
      state.currentElapsed = elapsedSec;
      $('timelineScrubber').max = String(total);
      $('timelineScrubber').value = String(Math.min(total, elapsedSec));
      $('timecodeLabel').textContent = `${formatTime(elapsedSec)} / ${formatTime(total)}`;

      if (activeIdx !== state.activeSceneIdx) {
        state.activeSceneIdx = activeIdx;
        syncSceneEditorFields();
        highlightActiveSceneChip();
      }
    }

    return activeIdx;
  }

  // ---- Playback Engine ----
  function stopPlayback() {
    state.playing = false;
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = null;
    AdForge.Audio.stop();
    $('playVideoLabel').textContent = 'Play with Music';
    $('playIconSvg').innerHTML = '<polygon points="5 3 19 12 5 21 5 3"/>';
  }

  function startPlayback(fromStart) {
    if (state.recording) return;
    const concept = activeConcept();
    if (!concept) return;

    const total = getTotalDuration();
    if (fromStart || state.currentElapsed >= total - 0.1) {
      state.currentElapsed = 0;
    }

    stopPlayback();
    state.playing = true;
    state.playAnchorPerf = performance.now();
    state.playAnchorElapsed = state.currentElapsed;
    state.lastSceneCutIdx = state.activeSceneIdx;

    AdForge.Audio.start(concept.musicVibe || 'upbeat', false);
    $('playVideoLabel').textContent = 'Pause';
    $('playIconSvg').innerHTML = '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>';

    function tick(now) {
      if (!state.playing) return;
      const elapsed = state.playAnchorElapsed + (now - state.playAnchorPerf) / 1000;
      if (elapsed >= total) {
        renderFrameAt(total);
        stopPlayback();
        return;
      }
      const sceneIdx = renderFrameAt(elapsed);
      if (sceneIdx !== state.lastSceneCutIdx) {
        state.lastSceneCutIdx = sceneIdx;
        AdForge.Audio.playSwoosh();
      }
      state.rafId = requestAnimationFrame(tick);
    }

    state.rafId = requestAnimationFrame(tick);
  }

  // ---- Real HD Video Export (MP4 preferred, WebM fallback, with muxed Music!) ----
  function exportHDVideo() {
    if (state.recording) return;
    const concept = activeConcept();
    if (!concept) return;

    const mimeInfo = pickBestVideoMime();
    if (!mimeInfo || typeof HTMLCanvasElement.prototype.captureStream !== 'function') {
      showToast('Video export is not supported in this browser — try Chrome, Safari, or Edge.');
      return;
    }

    stopPlayback();
    state.recording = true;
    $('exportVideoBtn').disabled = true;
    $('playVideoBtn').disabled = true;
    $('exportOverlay').classList.remove('hidden');

    const fmt = AdForge.VIDEO_FORMATS[state.activeFormat] || AdForge.VIDEO_FORMATS.vertical;
    const total = getTotalDuration();

    // Render on an offscreen full-HD canvas (1080×1920, 1080×1080, or 1920×1080)
    const hdCanvas = document.createElement('canvas');
    hdCanvas.width = fmt.exportW;
    hdCanvas.height = fmt.exportH;

    // Paint initial frame before capturing stream
    renderFrameAt(0, hdCanvas);
    renderFrameAt(0);

    const videoStream = hdCanvas.captureStream(30);
    const tracks = [...videoStream.getVideoTracks()];

    // Attach procedural music stream if not muted
    const vibe = concept.musicVibe || 'upbeat';
    if (vibe !== 'mute') {
      AdForge.Audio.start(vibe, true); // route silently to MediaStreamDestination while recording
      const audioStream = AdForge.Audio.getAudioStream();
      if (audioStream) {
        audioStream.getAudioTracks().forEach((t) => tracks.push(t));
      }
    }

    const combinedStream = new MediaStream(tracks);
    let recorder;
    try {
      const opts = { videoBitsPerSecond: 6000000 };
      if (mimeInfo.mime) opts.mimeType = mimeInfo.mime;
      recorder = new MediaRecorder(combinedStream, opts);
    } catch {
      recorder = new MediaRecorder(combinedStream);
    }

    const chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      AdForge.Audio.stop();
      state.recording = false;
      $('exportVideoBtn').disabled = false;
      $('playVideoBtn').disabled = false;
      $('exportOverlay').classList.add('hidden');

      const outType = recorder.mimeType || mimeInfo.mime || 'video/webm';
      const ext = outType.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: outType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = (concept.brand || 'video').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      a.href = url;
      a.download = `quick-create-${slug}-${fmt.id}-${state.videoDuration}s.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2500);
      showToast(`Downloaded ${ext.toUpperCase()} social video (${fmt.exportW}×${fmt.exportH})!`);
    };

    recorder.start(250);
    const startPerf = performance.now();
    let prevScene = 0;

    function recTick(now) {
      const elapsed = (now - startPerf) / 1000;
      const pct = Math.min(100, Math.round((elapsed / total) * 100));
      $('exportProgressText').textContent = `Rendering ${fmt.exportW}×${fmt.exportH} ${mimeInfo.label}... ${pct}%`;

      if (elapsed >= total) {
        renderFrameAt(total, hdCanvas);
        renderFrameAt(total);
        recorder.stop();
        return;
      }

      const sceneIdx = renderFrameAt(elapsed, hdCanvas);
      renderFrameAt(elapsed);
      if (sceneIdx !== prevScene) {
        prevScene = sceneIdx;
        if (vibe !== 'mute') AdForge.Audio.playSwoosh();
      }
      requestAnimationFrame(recTick);
    }

    requestAnimationFrame(recTick);
  }

  function downloadCoverPng() {
    const concept = activeConcept();
    if (!concept) return;
    const fmt = AdForge.VIDEO_FORMATS[state.activeFormat] || AdForge.VIDEO_FORMATS.vertical;
    const hd = document.createElement('canvas');
    hd.width = fmt.exportW;
    hd.height = fmt.exportH;
    renderFrameAt(state.currentElapsed, hd);
    const slug = (concept.brand || 'video').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const a = document.createElement('a');
    a.download = `quick-create-${slug}-cover-${fmt.id}.png`;
    a.href = hd.toDataURL('image/png');
    a.click();
    showToast(`Downloaded HD cover PNG (${fmt.exportW}×${fmt.exportH})`);
  }

  // ---- Inspector & Scene Sync ----
  function highlightActiveSceneChip() {
    document.querySelectorAll('#sceneTimelineChips .scene-chip').forEach((chip, idx) => {
      chip.classList.toggle('active', idx === state.activeSceneIdx);
    });
  }

  function renderSceneTimelineChips() {
    const scenes = getActiveScenes();
    const container = $('sceneTimelineChips');
    container.innerHTML = scenes.map((s, idx) => `
      <button type="button" class="scene-chip ${idx === state.activeSceneIdx ? 'active' : ''}" data-idx="${idx}">
        ${escapeHtml(s.time)} · ${escapeHtml(s.beat)}
      </button>
    `).join('');

    container.querySelectorAll('.scene-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopPlayback();
        const idx = Number(btn.dataset.idx);
        state.activeSceneIdx = idx;
        const jumpTime = getSceneStartTime(idx) + 0.55;
        renderFrameAt(jumpTime);
        syncSceneEditorFields();
        highlightActiveSceneChip();
      });
    });
  }

  function syncSceneEditorFields() {
    const scenes = getActiveScenes();
    const scene = scenes[state.activeSceneIdx] || scenes[0];
    if (!scene) return;
    $('activeSceneEditorLabel').textContent = `Editing Scene ${state.activeSceneIdx + 1} · ${scene.beat} (${scene.time})`;
    $('editSceneOverlay').value = scene.overlay || '';
    $('editSceneVoiceover').value = (scene.voiceover || '').replace(/^"|"$/g, '');
  }

  function syncInspectorFromConcept() {
    const c = activeConcept();
    if (!c) return;
    $('musicSelect').value = c.musicVibe || 'upbeat';
    $('captionsToggle').checked = state.showCaptions;
    $('editBrand').value = c.brand || '';
    $('editBadge').value = c.badge || '';
    $('editCta').value = c.cta || '';
    $('editUrl').value = c.url || '';
    $('colorBg').value = c.palette.bg || '#0f172a';
    $('colorAccent').value = c.palette.accent || '#6366f1';
    $('colorText').value = c.palette.text || '#f8fafc';

    document.querySelectorAll('#themeStrip .tpl-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.theme === (c.theme || 'kinetic'));
    });

    syncSceneEditorFields();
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
        state.activeSceneIdx = 0;
        stopPlayback();
        renderAllViews();
      });
    });
  }

  // ---- Tab 2: Social Captions & Script ----
  function renderCopyAndScript() {
    const concept = activeConcept();
    if (!concept) return;
    const { meta, google, linkedin, x, targeting } = concept.copy;
    const scenes = getActiveScenes();

    $('copyGrid').innerHTML = `
      <article class="copy-card">
        <div class="copy-card-head">
          <div class="platform-pill"><span class="platform-dot" style="background:#ec4899"></span>Instagram Reels &amp; TikTok Caption</div>
          <button type="button" class="btn btn-secondary btn-xs copy-section-btn" data-copy="meta">Copy</button>
        </div>
        <div class="copy-block">
          <div class="copy-block-label"><span>Post Caption</span><span class="char-badge">${escapeHtml(meta.cta)}</span></div>
          <p class="copy-block-text">${escapeHtml(meta.primaryText)}</p>
        </div>
        <div class="tag-list">
          ${(meta.hashtags || []).map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join('')}
        </div>
      </article>

      <article class="copy-card">
        <div class="copy-card-head">
          <div class="platform-pill"><span class="platform-dot" style="background:#0ea5e9"></span>LinkedIn &amp; Facebook Video Post</div>
          <button type="button" class="btn btn-secondary btn-xs copy-section-btn" data-copy="linkedin">Copy</button>
        </div>
        <div class="copy-block">
          <div class="copy-block-label"><span>Post Copy</span></div>
          <p class="copy-block-text">${escapeHtml(linkedin.intro)}</p>
        </div>
        <div class="copy-block">
          <div class="copy-block-label"><span>Video Title / Headline</span></div>
          <p class="copy-block-text">${escapeHtml(linkedin.headline)}</p>
        </div>
      </article>

      <article class="copy-card">
        <div class="copy-card-head">
          <div class="platform-pill"><span class="platform-dot" style="background:#ef4444"></span>YouTube Shorts &amp; X Post</div>
          <button type="button" class="btn btn-secondary btn-xs copy-section-btn" data-copy="x">Copy</button>
        </div>
        <div class="copy-block">
          <div class="copy-block-label"><span>Short Video Caption</span><span class="char-badge ${x.post.length > 280 ? 'over' : ''}">${x.post.length}/280</span></div>
          <p class="copy-block-text">${escapeHtml(x.post)}</p>
        </div>
        <div class="copy-block">
          <div class="copy-block-label"><span>Google / Search Companion Headlines</span></div>
          <p class="copy-block-text">${escapeHtml(google.headlines.join('  |  '))}</p>
        </div>
      </article>

      <article class="copy-card">
        <div class="copy-card-head">
          <div class="platform-pill"><span class="platform-dot" style="background:#22c55e"></span>Audience &amp; Ad Boost Guide</div>
        </div>
        <div class="copy-block">
          <div class="copy-block-label"><span>Best Audiences to Target</span></div>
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
          copyToClipboard(`${meta.primaryText}\n\n${(meta.hashtags || []).join(' ')}`, 'Reels/TikTok caption');
        } else if (key === 'linkedin') {
          copyToClipboard(`${linkedin.intro}\n\n${linkedin.headline}`, 'LinkedIn/FB post');
        } else if (key === 'x') {
          copyToClipboard(x.post, 'Shorts/X caption');
        }
      });
    });

    $('scriptMusicNote').textContent = 'Audio direction: ' + (concept.video.musicNote || 'Upbeat social soundtrack.');
    $('storyboardScenes').innerHTML = scenes.map((s) => `
      <div class="scene-card">
        <div class="scene-head">
          <span class="scene-time">${escapeHtml(s.time)}</span>
          <span class="scene-beat">${escapeHtml(s.beat)}</span>
        </div>
        <div class="scene-grid">
          <div>
            <div class="scene-col-label">Visual Direction</div>
            <p class="scene-col-text">${escapeHtml(s.visual)}</p>
          </div>
          <div>
            <div class="scene-col-label">On-Screen Text</div>
            <p class="scene-col-text"><strong>${escapeHtml(s.overlay)}</strong></p>
          </div>
          <div>
            <div class="scene-col-label">Subtitle / Voiceover</div>
            <p class="scene-col-text">${escapeHtml(s.voiceover)}</p>
          </div>
        </div>
      </div>
    `).join('');
  }

  function buildFullTextBrief() {
    const c = activeConcept();
    if (!c) return '';
    const scenes = getActiveScenes();
    return [
      `QUICK CREATE — SOCIAL VIDEO AD BRIEF (${c.brand.toUpperCase()})`,
      `Concept: ${c.label} (${c.tag})`,
      `Prompt: ${state.campaign.prompt}`,
      `========================================`,
      ``,
      `[REELS / TIKTOK CAPTION]`,
      c.copy.meta.primaryText,
      `Hashtags: ${(c.copy.meta.hashtags || []).join(' ')}`,
      ``,
      `[LINKEDIN / FACEBOOK POST]`,
      c.copy.linkedin.intro,
      `Title: ${c.copy.linkedin.headline}`,
      ``,
      `[YOUTUBE SHORTS / X CAPTION]`,
      c.copy.x.post,
      ``,
      `[TARGETING & BUDGET]`,
      `Audiences: ${(c.copy.targeting.audiences || []).join(' | ')}`,
      `Location: ${c.copy.targeting.location}`,
      `Budget Tip: ${c.copy.targeting.budgetTip}`,
      ``,
      `[VIDEO SCRIPT (${state.videoDuration}s)]`,
      `Music: ${c.video.musicNote}`,
      ...scenes.map((s) => `${s.time} [${s.beat}]\n  Visual: ${s.visual}\n  Text Overlay: ${s.overlay}\n  Voiceover: ${s.voiceover}`)
    ].join('\n');
  }

  // ---- Master Render ----
  function renderAllViews() {
    if (!state.campaign) return;
    $('studioWorkspace').classList.remove('hidden');
    $('engineBadge').textContent = state.campaign.source || 'Smart Engine';
    renderAngleSwitcher();
    syncVideoCanvasSize();
    renderSceneTimelineChips();
    syncInspectorFromConcept();
    renderFrameAt(0.55); // Show crisp animated hook frame immediately!
    renderCopyAndScript();
  }

  function loadCampaignIntoStudio(campaign) {
    state.campaign = JSON.parse(JSON.stringify(campaign));
    state.activeConceptIdx = 0;
    state.activeSceneIdx = 0;
    $('promptInput').value = campaign.prompt || '';
    if (campaign.goal) $('goalSelect').value = campaign.goal;
    if (campaign.tone) $('toneSelect').value = campaign.tone;
    stopPlayback();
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
        const c = activeConcept();
        if (!c) return;
        c.palette = { ...AdForge.PALETTE_PRESETS[Number(btn.dataset.idx)] };
        syncInspectorFromConcept();
        renderFrameAt(state.currentElapsed);
      });
    });
  }

  function loadFileAsImage(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function updateClearImagesButton() {
    $('clearImagesBtn').classList.toggle('hidden', state.photos.length === 0 && !state.logoImg);
  }

  // ---- Event Bindings ----
  function bindEvents() {
    $('promptForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const prompt = $('promptInput').value.trim();
      if (!prompt) {
        showToast('Describe your business first.');
        $('promptInput').focus();
        return;
      }

      stopPlayback();
      const live = AdForge.AI.isLiveConfigured();
      $('generateBtn').disabled = true;
      $('generateBtnText').textContent = live ? 'Directing with AI...' : 'Creating Video...';
      $('loadingBanner').classList.remove('hidden');

      try {
        const { campaign, warning } = await AdForge.AI.generateCampaign({
          prompt,
          goal: $('goalSelect').value,
          tone: $('toneSelect').value,
          style: $('styleSelect').value
        });
        state.campaign = campaign;
        state.activeConceptIdx = 0;
        state.activeSceneIdx = 0;
        saveToHistory(campaign);
        renderAllViews();
        if (warning) showToast(warning);
        else showToast(`Created 3 video ad concepts for ${campaign.brand}!`);
      } finally {
        $('generateBtn').disabled = false;
        $('generateBtnText').textContent = 'Create Video Ad';
        $('loadingBanner').classList.add('hidden');
      }
    });

    $('exampleChips').querySelectorAll('.chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        $('promptInput').value = chip.dataset.prompt;
        $('promptForm').requestSubmit();
      });
    });

    // Tabs
    document.querySelectorAll('.studio-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        state.activeTab = target;
        document.querySelectorAll('.studio-tab').forEach((t) => {
          const active = t.dataset.tab === target;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', String(active));
        });
        document.querySelectorAll('.tab-panel').forEach((p) => {
          p.classList.toggle('active', p.id === 'tab-' + target);
        });
        if (target !== 'video') stopPlayback();
      });
    });

    // Video Aspect Ratio Pills
    $('formatPills').querySelectorAll('.format-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        state.activeFormat = pill.dataset.format;
        $('formatPills').querySelectorAll('.format-pill').forEach((p) => {
          p.classList.toggle('active', p.dataset.format === state.activeFormat);
        });
        syncVideoCanvasSize();
        renderFrameAt(state.currentElapsed);
      });
    });

    // Duration Toggle
    $('videoDurationToggle').querySelectorAll('.dur-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.videoDuration = Number(btn.dataset.duration);
        state.activeSceneIdx = 0;
        $('videoDurationToggle').querySelectorAll('.dur-btn').forEach((b) => {
          b.classList.toggle('active', Number(b.dataset.duration) === state.videoDuration);
        });
        stopPlayback();
        renderSceneTimelineChips();
        syncSceneEditorFields();
        renderFrameAt(0.55);
        renderCopyAndScript();
      });
    });

    // Playback & Scrubber
    $('playVideoBtn').addEventListener('click', () => {
      if (state.playing) stopPlayback();
      else startPlayback(false);
    });

    $('restartVideoBtn').addEventListener('click', () => startPlayback(true));

    $('timelineScrubber').addEventListener('input', (e) => {
      stopPlayback();
      renderFrameAt(parseFloat(e.target.value) || 0);
    });

    $('exportVideoBtn').addEventListener('click', exportHDVideo);
    $('downloadCoverBtn').addEventListener('click', downloadCoverPng);

    // Motion Theme Strip
    $('themeStrip').querySelectorAll('.tpl-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = activeConcept();
        if (!c) return;
        c.theme = btn.dataset.theme;
        $('themeStrip').querySelectorAll('.tpl-btn').forEach((b) => {
          b.classList.toggle('active', b.dataset.theme === c.theme);
        });
        renderFrameAt(state.currentElapsed);
      });
    });

    // Music & Captions Controls
    $('musicSelect').addEventListener('change', (e) => {
      const c = activeConcept();
      if (!c) return;
      c.musicVibe = e.target.value;
      if (state.playing) {
        AdForge.Audio.start(c.musicVibe, false);
      }
    });

    $('captionsToggle').addEventListener('change', (e) => {
      state.showCaptions = e.target.checked;
      renderFrameAt(state.currentElapsed);
    });

    // Active Scene Live Editing
    $('editSceneOverlay').addEventListener('input', (e) => {
      const scenes = getActiveScenes();
      const s = scenes[state.activeSceneIdx];
      if (!s) return;
      s.overlay = e.target.value;
      renderFrameAt(state.currentElapsed);
      renderCopyAndScript();
    });

    $('editSceneVoiceover').addEventListener('input', (e) => {
      const scenes = getActiveScenes();
      const s = scenes[state.activeSceneIdx];
      if (!s) return;
      s.voiceover = e.target.value;
      renderFrameAt(state.currentElapsed);
      renderCopyAndScript();
    });

    // Brand & Offer Live Editing
    const bindConceptField = (id, key) => {
      $(id).addEventListener('input', (e) => {
        const c = activeConcept();
        if (!c) return;
        c[key] = e.target.value;
        renderFrameAt(state.currentElapsed);
      });
    };
    bindConceptField('editBrand', 'brand');
    bindConceptField('editBadge', 'badge');
    bindConceptField('editCta', 'cta');
    bindConceptField('editUrl', 'url');

    const bindColor = (id, key) => {
      $(id).addEventListener('input', (e) => {
        const c = activeConcept();
        if (!c) return;
        c.palette[key] = e.target.value;
        renderFrameAt(state.currentElapsed);
      });
    };
    bindColor('colorBg', 'bg');
    bindColor('colorAccent', 'accent');
    bindColor('colorText', 'text');

    $('shufflePaletteBtn').addEventListener('click', () => {
      const c = activeConcept();
      if (!c) return;
      const presets = AdForge.PALETTE_PRESETS;
      const idx = presets.findIndex((p) => p.bg === c.palette.bg);
      c.palette = { ...presets[(idx + 1) % presets.length] };
      syncInspectorFromConcept();
      renderFrameAt(state.currentElapsed);
    });

    // Multi-Photo & Logo Uploads
    $('bgImageInput').addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      const imgs = await Promise.all(files.slice(0, 6).map(loadFileAsImage));
      state.photos = imgs;
      $('bgUploadBox').classList.add('has-file');
      $('bgUploadLabel').textContent = `✓ ${imgs.length} Photo${imgs.length > 1 ? 's' : ''}`;
      updateClearImagesButton();
      renderFrameAt(state.currentElapsed);
      showToast(`Added ${imgs.length} photo${imgs.length > 1 ? 's' : ''} with Ken Burns motion`);
    });

    $('logoImageInput').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      state.logoImg = await loadFileAsImage(file);
      $('logoUploadBox').classList.add('has-file');
      $('logoUploadLabel').textContent = '✓ Logo Added';
      updateClearImagesButton();
      renderFrameAt(state.currentElapsed);
    });

    $('clearImagesBtn').addEventListener('click', () => {
      state.photos = [];
      state.logoImg = null;
      $('bgImageInput').value = '';
      $('logoImageInput').value = '';
      $('bgUploadBox').classList.remove('has-file');
      $('logoUploadBox').classList.remove('has-file');
      $('bgUploadLabel').textContent = '+ Add Photos';
      $('logoUploadLabel').textContent = '+ Brand Logo';
      updateClearImagesButton();
      renderFrameAt(state.currentElapsed);
    });

    $('generateAiImageBtn').addEventListener('click', async () => {
      if (!state.campaign) return;
      const btn = $('generateAiImageBtn');
      btn.disabled = true;
      btn.textContent = 'Generating visual...';
      try {
        const dataUrl = await AdForge.AI.generateBackgroundVisual(state.campaign.prompt);
        const img = new Image();
        img.onload = () => {
          state.photos = [img];
          $('bgUploadBox').classList.add('has-file');
          $('bgUploadLabel').textContent = '✓ AI Visual';
          updateClearImagesButton();
          renderFrameAt(state.currentElapsed);
          showToast('Added AI-generated background visual!');
        };
        img.src = dataUrl;
      } catch (err) {
        showToast(err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Generate AI Visual';
      }
    });

    // Copy & Export Brief
    $('copyAllKitBtn').addEventListener('click', () => copyToClipboard(buildFullTextBrief(), 'full social campaign'));

    $('copyScriptBtn').addEventListener('click', () => {
      const c = activeConcept();
      if (!c) return;
      const scenes = getActiveScenes();
      const txt = [
        `${c.brand} — ${state.videoDuration}s Social Video Script`,
        `Music: ${c.video.musicNote}`,
        '',
        ...scenes.map((s) => `${s.time} (${s.beat})\nVisual: ${s.visual}\nOn-Screen Text: ${s.overlay}\nVO: ${s.voiceover}\n`)
      ].join('\n');
      copyToClipboard(txt, `${state.videoDuration}s video script`);
    });

    $('exportCampaignBtn').addEventListener('click', () => {
      const brief = buildFullTextBrief();
      const blob = new Blob([brief], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = (activeConcept()?.brand || 'campaign').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      a.href = url;
      a.download = `quick-create-${slug}-brief.txt`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Exported campaign brief (.txt)');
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
      showToast('Cleared saved video history');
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

  function init() {
    initPalettePresets();
    renderHistoryList();
    syncAiStatusUI();
    updateExportButtonLabel();
    bindEvents();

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
