(function (global) {
  'use strict';

  const QuickCreate = global.QuickCreate;

  const state = {
    aspectRatio: '9:16',
    durationSec: 10,
    voice: 'ava',
    plan: null,
    totalDuration: 10,
    generating: false,
    canceled: false,
    abortController: null,
    playing: false,
    recording: false,
    rafId: null,
    playAnchorPerf: 0,
    playAnchorElapsed: 0,
    currentElapsed: 0,
    voiceEditTokens: {}
  };

  const $ = (id) => document.getElementById(id);

  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(showToast._id);
    showToast._id = setTimeout(() => t.classList.add('hidden'), 3000);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(label ? `Copied ${label}` : 'Copied');
  }

  function updateExportButtonText() {
    const mime = QuickCreate.CharacterEngine.pickBestVideoMime();
    $('downloadVideoLabel').textContent = mime && mime.ext === 'mp4' ? 'Download MP4' : 'Download Video (.webm)';
  }

  function setProgress(pct, headline, sub, detail) {
    $('progressPct').textContent = `${Math.round(pct)}%`;
    $('progressFill').style.width = `${Math.min(100, Math.max(5, pct))}%`;
    if (headline) $('progressHeadline').textContent = headline;
    if (sub) $('progressSub').textContent = sub;
    if (detail) $('progressDetail').textContent = detail;
  }

  function showError(title, msg) {
    $('errorTitle').textContent = title;
    $('errorMessage').textContent = msg;
    $('errorBanner').classList.remove('hidden');
  }

  function hideError() {
    $('errorBanner').classList.add('hidden');
  }

  // ---- Custom Prompt Background Loader (Taint-Free Proxy for Canvas MP4 Export!) ----
  function loadProxiedImage(rawUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (img.naturalWidth > 0) resolve(img);
        else reject(new Error('Empty image'));
      };
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = `/api/quick-create?action=bg-img&url=${encodeURIComponent(rawUrl)}`;
    });
  }

  async function applyCustomBackgroundToPlan(plan, query, signal) {
    const q = String(query || '').trim();
    if (!plan || !q) return false;
    plan.customBackground = q;
    plan.setting = 'custom';
    plan.customBgImages = [];
    plan.customBgIdx = 0;
    plan.customBgImage = null;

    try {
      const res = await fetch(`/api/quick-create?action=bg-search&q=${encodeURIComponent(q)}`, { signal });
      if (!res.ok) return false;
      const data = await res.json();
      const images = Array.isArray(data && data.images) ? data.images : [];
      plan.customBgImages = images;
      for (let i = 0; i < images.length; i++) {
        if (signal && signal.aborted) return false;
        try {
          const img = await loadProxiedImage(images[i].url);
          plan.customBgIdx = i;
          plan.customBgImage = img;
          return true;
        } catch {
          // try next matching photo
        }
      }
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
    }
    return false;
  }

  // ---- Bulletproof US English TTS Voiceover Fetcher (with automatic client retry!) ----
  async function fetchSceneVoice(narration, voice, signal) {
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
      try {
        const res = await fetch('/api/quick-create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'tts', text: narration, voice, rate: 0 }),
          signal
        });
        if (!res.ok) throw new Error(`TTS failed (${res.status})`);
        const blob = await res.blob();
        if (!blob || blob.size < 800) throw new Error('Empty audio payload');
        const decoded = await QuickCreate.AudioMixer.decodeMp3Blob(blob);
        if (decoded && decoded.duration > 0.2) return decoded;
        throw new Error('Decoded audio empty');
      } catch (err) {
        if (err.name === 'AbortError') throw err;
        lastErr = err;
        await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
      }
    }
    throw lastErr || new Error('Voice synthesis unavailable');
  }

  // ---- Canvas & Playback ----
  function syncCanvasSize() {
    const cfg = QuickCreate.RATIO_CONFIG[state.plan ? state.plan.aspectRatio : state.aspectRatio] || QuickCreate.RATIO_CONFIG['9:16'];
    const canvas = $('commercialCanvas');
    canvas.width = cfg.previewW;
    canvas.height = cfg.previewH;
    $('videoContainer').className = `video-container ${cfg.cssClass}`;
  }

  function drawAt(elapsedSec, targetCanvas) {
    if (!state.plan) return;
    const canvas = targetCanvas || $('commercialCanvas');
    QuickCreate.CharacterEngine.renderFrame(canvas, state.plan, elapsedSec);

    if (!targetCanvas) {
      state.currentElapsed = elapsedSec;
      $('timelineScrubber').max = String(state.totalDuration);
      $('timelineScrubber').value = String(Math.min(state.totalDuration, elapsedSec));
      $('timecodeText').textContent = `${formatTime(elapsedSec)} / ${formatTime(state.totalDuration)}`;
    }
  }

  function stopPlayback() {
    state.playing = false;
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = null;
    QuickCreate.AudioMixer.stop();
    $('playPauseLabel').textContent = 'Play with Voice';
    $('playPauseIcon').innerHTML = '<polygon points="5 3 19 12 5 21 5 3"/>';
  }

  async function startPlayback(fromStart) {
    if (!state.plan || state.recording) return;
    if (fromStart || state.currentElapsed >= state.totalDuration - 0.1) {
      state.currentElapsed = 0;
    }

    stopPlayback();
    state.playing = true;
    $('playPauseLabel').textContent = 'Pause';
    $('playPauseIcon').innerHTML = '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>';

    await QuickCreate.AudioMixer.startPlayback(state.plan.scenes, state.currentElapsed, false);
    if (!state.playing) return;

    // Match the 50ms Web Audio lookahead offset so lip-sync & captions lock tightly to spoken audio
    state.playAnchorPerf = performance.now() + 50;
    state.playAnchorElapsed = state.currentElapsed;

    function tick(now) {
      if (!state.playing) return;
      const elapsed = Math.max(0, state.playAnchorElapsed + (now - state.playAnchorPerf) / 1000);
      if (elapsed >= state.totalDuration) {
        drawAt(state.totalDuration);
        stopPlayback();
        return;
      }
      drawAt(elapsed);
      state.rafId = requestAnimationFrame(tick);
    }

    state.rafId = requestAnimationFrame(tick);
  }

  // ---- Export Real HD Video (MP4/WebM) with Lip-Synced Characters + Voices + Music ----
  async function exportVideoFile() {
    if (!state.plan || state.recording) return;
    const mimeInfo = QuickCreate.CharacterEngine.pickBestVideoMime();
    if (!mimeInfo || typeof HTMLCanvasElement.prototype.captureStream !== 'function') {
      showToast('Video export is not supported in this browser — try Chrome, Safari, or Edge.');
      return;
    }

    stopPlayback();
    state.recording = true;
    $('downloadVideoBtn').disabled = true;
    $('playPauseBtn').disabled = true;
    $('exportOverlay').classList.remove('hidden');

    const cfg = QuickCreate.RATIO_CONFIG[state.plan.aspectRatio] || QuickCreate.RATIO_CONFIG['9:16'];
    const hd = document.createElement('canvas');
    hd.width = cfg.exportW;
    hd.height = cfg.exportH;

    drawAt(0, hd);
    drawAt(0);

    const vStream = hd.captureStream(30);
    const tracks = [...vStream.getVideoTracks()];
    const aStream = QuickCreate.AudioMixer.getStream();
    if (aStream) aStream.getAudioTracks().forEach((t) => tracks.push(t));

    const combined = new MediaStream(tracks);
    let recorder;
    try {
      const opts = { videoBitsPerSecond: 4500000 };
      if (mimeInfo.mime) opts.mimeType = mimeInfo.mime;
      recorder = new MediaRecorder(combined, opts);
    } catch {
      recorder = new MediaRecorder(combined);
    }

    const chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      QuickCreate.AudioMixer.stop();
      state.recording = false;
      $('downloadVideoBtn').disabled = false;
      $('playPauseBtn').disabled = false;
      $('exportOverlay').classList.add('hidden');

      const outMime = recorder.mimeType || mimeInfo.mime || 'video/webm';
      const ext = outMime.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: outMime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = (state.plan.brand || 'video').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      a.href = url;
      a.download = `quick-create-${slug}-${state.plan.durationSec}s.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      showToast(`Downloaded ${ext.toUpperCase()} animated ad (${formatTime(state.totalDuration)})!`);
    };

    const total = state.totalDuration;
    recorder.start(250);
    await QuickCreate.AudioMixer.startPlayback(state.plan.scenes, 0, true);
    const startPerf = performance.now() + 50;

    function recTick(now) {
      const elapsed = Math.max(0, (now - startPerf) / 1000);
      const pct = Math.min(100, Math.round((elapsed / total) * 100));
      $('exportProgressLabel').textContent = `Exporting ${mimeInfo.label}... ${pct}%`;

      if (elapsed >= total) {
        drawAt(total, hd);
        drawAt(total);
        recorder.stop();
        return;
      }

      drawAt(elapsed, hd);
      drawAt(elapsed);
      requestAnimationFrame(recTick);
    }

    requestAnimationFrame(recTick);
  }

  // ---- Main Fast Generation Pipeline (~5–8s total! Zero flaky image GPUs!) ----
  async function generateVideo(prompt) {
    hideError();
    stopPlayback();
    QuickCreate.AudioMixer.ensureContext();

    if (state.abortController) state.abortController.abort();
    state.abortController = new AbortController();
    const signal = state.abortController.signal;
    state.canceled = false;
    state.generating = true;

    $('generateBtn').disabled = true;
    $('generateBtnText').textContent = 'Creating...';
    $('progressCard').classList.remove('hidden');

    setProgress(
      12,
      'Writing your custom commercial script & character scenes...',
      'Designing character cast, live product demo mockup, and natural dialogue.',
      'Step 1 · Script & Animation Setup'
    );

    try {
      const { plan } = await QuickCreate.StoryEngine.createCommercialPlan({
        prompt,
        durationSec: state.durationSec,
        aspectRatio: state.aspectRatio,
        voice: state.voice,
        signal
      });
      if (state.canceled || signal.aborted) return;

      // If the prompt mentions a custom place (e.g. "ski gondola", "barbershop", "beach"), load it automatically!
      if (plan.customBackground) {
        setProgress(
          20,
          `Finding your custom "${plan.customBackground}" scene...`,
          'Styling background with subtle depth-of-field behind your characters.',
          'Step 1b · Custom Scene Setup'
        );
        await applyCustomBackgroundToPlan(plan, plan.customBackground, signal);
        if (state.canceled || signal.aborted) return;
      }

      const totalScenes = plan.scenes.length;
      let doneVoices = 0;

      setProgress(
        26,
        `Recording ${plan.isDialogue ? '2-person English voices' : 'US English voiceover'}...`,
        `Syncing character lip movement across ${totalScenes} animated scenes.`,
        `0 / ${totalScenes} voices ready`
      );

      // Synthesize expressive human voiceover sequentially (zero concurrent drops!)
      let missingAudioCount = 0;
      for (let i = 0; i < totalScenes; i++) {
        if (state.canceled || signal.aborted) return;
        const scene = plan.scenes[i];
        try {
          const audioBuf = await fetchSceneVoice(scene.narration, scene.voice || state.voice, signal);
          scene.audioBuffer = audioBuf;
          scene.lipEnvelope = QuickCreate.CharacterEngine.buildLipSyncEnvelope(audioBuf);
          // Smooth natural turn-taking & generous final CTA finish so no word ever cuts off!
          const tailPad = scene.isCta ? 0.42 : (plan.isDialogue ? 0.14 : 0.22);
          scene.actualDuration = Number(Math.max(0.7, QuickCreate.AudioMixer.getPlayedDuration(audioBuf) + tailPad).toFixed(2));
        } catch (err) {
          if (err.name === 'AbortError') throw err;
          missingAudioCount += 1;
          scene.audioBuffer = null;
          scene.lipEnvelope = null;
          scene.actualDuration = scene.duration;
        }
        doneVoices += 1;
        const pct = 28 + (doneVoices / totalScenes) * 68;
        setProgress(
          pct,
          `Recorded ${scene.speaker}'s voice (${doneVoices}/${totalScenes})...`,
          'Smoothing natural 30fps lip-sync and conversational gestures.',
          `${doneVoices} / ${totalScenes} scenes ready`
        );
      }

      if (state.canceled || signal.aborted) return;

      state.plan = plan;
      state.currentElapsed = 0;
      refreshPlanUI();
      renderCastCustomizer();

      $('resultSection').classList.remove('hidden');
      syncCanvasSize();
      drawAt(0);
      startPlayback(true);
      const durLabel = state.durationSec === 60 ? '1 min' : `${state.durationSec} sec`;
      if (missingAudioCount > 0) {
        showToast(`Created your ${durLabel} ad (${missingAudioCount} line missed audio — switch that voice below to retry).`);
      } else {
        showToast(`Created your ${durLabel} animated commercial!`);
      }
    } catch (err) {
      if (err.name === 'AbortError' || state.canceled) return;
      showError('Could not create video', err.message || 'Please try again.');
    } finally {
      state.generating = false;
      $('generateBtn').disabled = false;
      $('generateBtnText').textContent = 'Create Video';
      $('progressCard').classList.add('hidden');
    }
  }

  function refreshPlanUI() {
    if (!state.plan) return;
    const plan = state.plan;
    const rawTotal = plan.scenes.reduce((sum, s) => sum + (s.actualDuration || s.duration), 0);
    state.totalDuration = Number(rawTotal.toFixed(2));

    const durLabel = state.durationSec === 60 ? '1 min' : `${state.durationSec} sec`;
    const castNames = plan.cast.map((c) => c.name).join(' & ');
    $('resultTitle').textContent = `${plan.brand} — ${plan.isDialogue ? '2-Person Dialogue' : 'Animated Commercial'}`;
    $('resultMeta').textContent = `${state.aspectRatio} · ${durLabel} (${formatTime(state.totalDuration)}) · ${castNames}`;
    $('settingPicker').value = plan.setting || 'studio';
    if ($('exportRatioPicker')) $('exportRatioPicker').value = state.aspectRatio;
    if ($('customBgInput')) $('customBgInput').value = plan.customBackground || '';
    if ($('nextCustomBgBtn')) {
      const hasMulti = plan.setting === 'custom' && Array.isArray(plan.customBgImages) && plan.customBgImages.length > 1;
      $('nextCustomBgBtn').classList.toggle('hidden', !hasMulti);
    }
    $('socialCaptionText').textContent = plan.caption;

    $('sceneList').innerHTML = plan.scenes.map((s, idx) => `
      <div class="scene-row">
        <div class="scene-row-head">Scene ${idx + 1} · ${escapeHtml(s.speaker)} (${escapeHtml(s.shot)}) · ${(s.actualDuration || s.duration).toFixed(1)}s</div>
        <p class="scene-row-text">"${escapeHtml(s.narration)}"</p>
      </div>
    `).join('');

    $('timelineScrubber').max = String(state.totalDuration);
    $('timecodeText').textContent = `${formatTime(state.currentElapsed)} / ${formatTime(state.totalDuration)}`;
  }

  // ---- Live Cast Customization Studio (Hair, Outfits, Colors, Glasses & Voices) ----
  async function rerecordCharacterVoice(charIdx, newVoice, statusEl, selectEl) {
    if (!state.plan || !state.plan.cast[charIdx]) return;
    const plan = state.plan;
    const token = (state.voiceEditTokens[charIdx] || 0) + 1;
    state.voiceEditTokens[charIdx] = token;

    const member = plan.cast[charIdx];
    const SE = QuickCreate.StoryEngine;
    const voiceMeta = SE.VOICE_CATALOG.find((v) => v.id === newVoice);

    member.voice = newVoice;
    if (voiceMeta) member.gender = voiceMeta.gender;

    const matchingScenes = plan.scenes.filter((s) => s.speakerIdx === charIdx);
    matchingScenes.forEach((s) => { s.voice = newVoice; });

    stopPlayback();
    drawAt(state.currentElapsed);

    if (selectEl) selectEl.disabled = true;
    if (statusEl) {
      statusEl.classList.remove('hidden');
      statusEl.innerHTML = `<span class="mini-spin"></span> Re-recording ${escapeHtml(member.name)} (0/${matchingScenes.length})...`;
    }

    try {
      for (let i = 0; i < matchingScenes.length; i++) {
        if (state.plan !== plan || state.voiceEditTokens[charIdx] !== token) return;
        const scene = matchingScenes[i];
        const audioBuf = await fetchSceneVoice(scene.narration, newVoice);
        if (state.plan !== plan || state.voiceEditTokens[charIdx] !== token) return;
        scene.audioBuffer = audioBuf;
        scene.lipEnvelope = QuickCreate.CharacterEngine.buildLipSyncEnvelope(audioBuf);
        const tailPad = scene.isCta ? 0.42 : (plan.isDialogue ? 0.14 : 0.22);
        scene.actualDuration = Number(Math.max(0.7, QuickCreate.AudioMixer.getPlayedDuration(audioBuf) + tailPad).toFixed(2));
        if (statusEl) {
          statusEl.innerHTML = `<span class="mini-spin"></span> Re-recording ${escapeHtml(member.name)} (${i + 1}/${matchingScenes.length})...`;
        }
      }
      if (state.plan !== plan || state.voiceEditTokens[charIdx] !== token) return;
      refreshPlanUI();
      drawAt(0);
      startPlayback(true);
      showToast(`Updated ${member.name}'s voice to ${voiceMeta ? voiceMeta.label.split(' — ')[0] : newVoice}`);
    } catch (err) {
      if (state.plan === plan && state.voiceEditTokens[charIdx] === token) {
        showToast('Could not switch voice right now — try again');
      }
    } finally {
      if (state.plan === plan && state.voiceEditTokens[charIdx] === token) {
        if (selectEl) selectEl.disabled = false;
        if (statusEl) {
          statusEl.classList.add('hidden');
          statusEl.textContent = '';
        }
      }
    }
  }

  function renderCastCustomizer() {
    const card = $('castCustomizerCard');
    const grid = $('castCustomizerGrid');
    if (!state.plan || !state.plan.cast || !state.plan.cast.length) {
      card.classList.add('hidden');
      return;
    }

    const SE = QuickCreate.StoryEngine;
    card.classList.remove('hidden');

    grid.innerHTML = state.plan.cast.map((member, idx) => {
      const voiceOpts = SE.VOICE_CATALOG.map((v) =>
        `<option value="${v.id}" ${member.voice === v.id ? 'selected' : ''}>${escapeHtml(v.label)}</option>`
      ).join('');
      const hairOpts = SE.HAIR_STYLES.map((h) =>
        `<option value="${h.id}" ${(member.hairStyle || 'short') === h.id ? 'selected' : ''}>${escapeHtml(h.label)}</option>`
      ).join('');
      const outfitOpts = SE.OUTFIT_STYLES.map((o) =>
        `<option value="${o.id}" ${(member.outfit || 'jacket') === o.id ? 'selected' : ''}>${escapeHtml(o.label)}</option>`
      ).join('');
      const accOpts = SE.ACCESSORIES.map((a) =>
        `<option value="${a.id}" ${(member.accessory || 'none') === a.id ? 'selected' : ''}>${escapeHtml(a.label)}</option>`
      ).join('');

      const makeSwatches = (field, list, activeHex) => list.map((hex) =>
        `<button type="button" class="swatch-btn ${String(activeHex || '').toLowerCase() === hex.toLowerCase() ? 'active' : ''}" data-char="${idx}" data-swatch-field="${field}" data-hex="${hex}" style="background:${hex}" title="${hex}"></button>`
      ).join('');

      return `
        <div class="cast-card" data-char-card="${idx}">
          <div class="cast-card-head">
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="cast-badge">Person ${idx + 1}</span>
              <input type="text" class="cast-name-input" data-char="${idx}" data-field="name" value="${escapeHtml(member.name)}" maxlength="16" aria-label="Person ${idx + 1} name" />
            </div>
            <button type="button" class="btn btn-ghost btn-xs" data-randomize="${idx}" title="Randomize look">Shuffle</button>
          </div>

          <div class="cast-row">
            <label>Voice</label>
            <select class="cast-select" data-char="${idx}" data-field="voice">${voiceOpts}</select>
          </div>

          <div class="cast-row">
            <label>Hairstyle</label>
            <select class="cast-select" data-char="${idx}" data-field="hairStyle">${hairOpts}</select>
          </div>

          <div class="cast-row">
            <label>Hair Color</label>
            <div class="swatch-row">${makeSwatches('hair', SE.HAIR_SWATCHES, member.hair)}</div>
          </div>

          <div class="cast-row">
            <label>Outfit</label>
            <select class="cast-select" data-char="${idx}" data-field="outfit">${outfitOpts}</select>
          </div>

          <div class="cast-row">
            <label>Outfit Color</label>
            <div class="swatch-row">${makeSwatches('shirt', SE.OUTFIT_SWATCHES, member.shirt)}</div>
          </div>

          <div class="cast-row">
            <label>Skin Tone</label>
            <div class="swatch-row">${makeSwatches('skin', SE.SKIN_SWATCHES, member.skin)}</div>
          </div>

          <div class="cast-row">
            <label>Glasses</label>
            <select class="cast-select" data-char="${idx}" data-field="accessory">${accOpts}</select>
          </div>

          <div class="cast-voice-status hidden" data-voice-status="${idx}"></div>
        </div>
      `;
    }).join('');

    // Wire up instant live editing handlers
    grid.querySelectorAll('.cast-name-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const idx = Number(inp.dataset.char);
        const val = inp.value.trim() || `Person ${idx + 1}`;
        state.plan.cast[idx].name = val;
        state.plan.scenes.forEach((s) => { if (s.speakerIdx === idx) s.speaker = val; });
        refreshPlanUI();
        drawAt(state.currentElapsed);
      });
    });

    grid.querySelectorAll('.cast-select').forEach((sel) => {
      sel.addEventListener('change', () => {
        const idx = Number(sel.dataset.char);
        const field = sel.dataset.field;
        if (field === 'voice') {
          const statusEl = grid.querySelector(`[data-voice-status="${idx}"]`);
          rerecordCharacterVoice(idx, sel.value, statusEl, sel);
          return;
        }
        state.plan.cast[idx][field] = sel.value;
        drawAt(state.currentElapsed);
      });
    });

    grid.querySelectorAll('.swatch-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.char);
        const field = btn.dataset.swatchField;
        const hex = btn.dataset.hex;
        state.plan.cast[idx][field] = hex;
        btn.parentElement.querySelectorAll('.swatch-btn').forEach((b) => b.classList.toggle('active', b === btn));
        drawAt(state.currentElapsed);
      });
    });

    grid.querySelectorAll('[data-randomize]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.randomize);
        const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
        const m = state.plan.cast[idx];
        m.hairStyle = pick(SE.HAIR_STYLES).id;
        m.hair = pick(SE.HAIR_SWATCHES);
        m.outfit = pick(SE.OUTFIT_STYLES).id;
        m.shirt = pick(SE.OUTFIT_SWATCHES);
        m.skin = pick(SE.SKIN_SWATCHES);
        m.accessory = pick(SE.ACCESSORIES).id;
        renderCastCustomizer();
        drawAt(state.currentElapsed);
      });
    });
  }

  // ---- Events ----
  function bindEvents() {
    $('promptForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const prompt = $('promptInput').value.trim();
      if (!prompt) {
        showToast('Enter a prompt describing your ad first.');
        $('promptInput').focus();
        return;
      }
      generateVideo(prompt);
    });

    $('promptInput').addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        $('promptForm').requestSubmit();
      }
    });

    function applyAspectRatio(ratio) {
      state.aspectRatio = ratio;
      $('ratioGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.ratio === ratio));
      if ($('exportRatioPicker')) $('exportRatioPicker').value = ratio;
      if (state.plan) {
        state.plan.aspectRatio = ratio;
        syncCanvasSize();
        refreshPlanUI();
        drawAt(state.currentElapsed);
      }
    }

    $('ratioGroup').querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyAspectRatio(btn.dataset.ratio));
    });

    if ($('exportRatioPicker')) {
      $('exportRatioPicker').addEventListener('change', (e) => applyAspectRatio(e.target.value));
    }

    $('durationGroup').querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.durationSec = Number(btn.dataset.duration);
        $('durationGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    if ($('voiceSelect')) {
      $('voiceSelect').addEventListener('change', (e) => {
        state.voice = e.target.value;
      });
    }

    $('exampleChips').querySelectorAll('.example-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        $('promptInput').value = pill.dataset.prompt;
        $('promptInput').focus();
      });
    });

    $('settingPicker').addEventListener('change', (e) => {
      if (!state.plan) return;
      state.plan.setting = e.target.value;
      if (state.plan.setting === 'custom' && !state.plan.customBgImage && $('customBgInput') && $('customBgInput').value.trim()) {
        $('applyCustomBgBtn').click();
        return;
      }
      refreshPlanUI();
      drawAt(state.currentElapsed);
    });

    async function handleApplyCustomBg() {
      if (!state.plan || !$('customBgInput')) return;
      const q = $('customBgInput').value.trim();
      if (!q) {
        showToast('Type any background place first (e.g. ski gondola).');
        $('customBgInput').focus();
        return;
      }
      const btn = $('applyCustomBgBtn');
      const prevTxt = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Loading...';
      try {
        const ok = await applyCustomBackgroundToPlan(state.plan, q);
        refreshPlanUI();
        drawAt(state.currentElapsed);
        showToast(ok ? `Background updated to "${q}"!` : `Styled illustrated "${q}" background!`);
      } finally {
        btn.disabled = false;
        btn.textContent = prevTxt;
      }
    }

    if ($('applyCustomBgBtn')) {
      $('applyCustomBgBtn').addEventListener('click', handleApplyCustomBg);
    }
    if ($('customBgInput')) {
      $('customBgInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleApplyCustomBg();
        }
      });
    }
    if ($('nextCustomBgBtn')) {
      $('nextCustomBgBtn').addEventListener('click', async () => {
        if (!state.plan || !state.plan.customBgImages || state.plan.customBgImages.length < 2) return;
        const btn = $('nextCustomBgBtn');
        btn.disabled = true;
        try {
          const imgs = state.plan.customBgImages;
          for (let step = 1; step <= imgs.length; step++) {
            const nextIdx = (state.plan.customBgIdx + step) % imgs.length;
            try {
              const loaded = await loadProxiedImage(imgs[nextIdx].url);
              state.plan.customBgIdx = nextIdx;
              state.plan.customBgImage = loaded;
              state.plan.setting = 'custom';
              drawAt(state.currentElapsed);
              showToast(`Switched background photo (${nextIdx + 1}/${imgs.length})`);
              break;
            } catch {
              // try next
            }
          }
        } finally {
          btn.disabled = false;
        }
      });
    }

    $('cancelBtn').addEventListener('click', () => {
      state.canceled = true;
      if (state.abortController) state.abortController.abort();
      $('progressCard').classList.add('hidden');
      $('generateBtn').disabled = false;
      $('generateBtnText').textContent = 'Create Video';
      showToast('Canceled');
    });

    $('playPauseBtn').addEventListener('click', () => {
      if (state.playing) stopPlayback();
      else startPlayback(false);
    });

    $('restartBtn').addEventListener('click', () => startPlayback(true));

    $('timelineScrubber').addEventListener('input', (e) => {
      stopPlayback();
      drawAt(parseFloat(e.target.value) || 0);
    });

    $('downloadVideoBtn').addEventListener('click', exportVideoFile);
    $('copyCaptionBtn').addEventListener('click', () => copyText($('socialCaptionText').textContent, 'social caption'));

    $('settingsBtn').addEventListener('click', () => $('settingsOverlay').classList.remove('hidden'));
    $('closeSettingsBtn').addEventListener('click', () => $('settingsOverlay').classList.add('hidden'));
    $('doneSettingsBtn').addEventListener('click', () => $('settingsOverlay').classList.add('hidden'));
    $('settingsOverlay').addEventListener('click', (e) => {
      if (e.target === $('settingsOverlay')) $('settingsOverlay').classList.add('hidden');
    });
  }

  function init() {
    bindEvents();
    updateExportButtonText();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
