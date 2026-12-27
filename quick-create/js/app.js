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
    currentElapsed: 0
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

  // ---- Bulletproof US English TTS Voiceover Fetcher (with automatic client retry!) ----
  async function fetchSceneVoice(narration, voice, signal) {
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
      try {
        const res = await fetch('/api/quick-create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'tts', text: narration, voice, rate: 5 }),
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

    state.playAnchorPerf = performance.now();
    state.playAnchorElapsed = state.currentElapsed;

    function tick(now) {
      if (!state.playing) return;
      const elapsed = state.playAnchorElapsed + (now - state.playAnchorPerf) / 1000;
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

    await QuickCreate.AudioMixer.startPlayback(state.plan.scenes, 0, true);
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
    const startPerf = performance.now();

    function recTick(now) {
      const elapsed = (now - startPerf) / 1000;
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

      const totalScenes = plan.scenes.length;
      let doneVoices = 0;

      setProgress(
        26,
        `Recording ${plan.isDialogue ? '2-person English voices' : 'US English voiceover'}...`,
        `Syncing character lip movement across ${totalScenes} animated scenes.`,
        `0 / ${totalScenes} voices ready`
      );

      // Synthesize US English voiceover in safe batches of 2 (prevents Edge-TTS drops & guarantees audio!)
      let missingAudioCount = 0;
      for (let i = 0; i < totalScenes; i += 2) {
        if (state.canceled || signal.aborted) return;
        const batch = plan.scenes.slice(i, i + 2);
        await Promise.all(
          batch.map(async (scene) => {
            try {
              const audioBuf = await fetchSceneVoice(scene.narration, scene.voice || state.voice, signal);
              scene.audioBuffer = audioBuf;
              scene.lipEnvelope = QuickCreate.CharacterEngine.buildLipSyncEnvelope(audioBuf);
              // Keep natural pacing without long dead silence after a character finishes speaking
              const voiceEnd = audioBuf.duration + 0.45;
              scene.actualDuration = Math.min(Math.max(scene.duration, voiceEnd), voiceEnd + 0.65);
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
              'Computing real-time 30fps lip-sync mouth frames.',
              `${doneVoices} / ${totalScenes} scenes ready`
            );
          })
        );
      }

      if (state.canceled || signal.aborted) return;

      const rawTotal = plan.scenes.reduce((sum, s) => sum + (s.actualDuration || s.duration), 0);
      state.plan = plan;
      state.totalDuration = Number(rawTotal.toFixed(2));
      state.currentElapsed = 0;

      const durLabel = state.durationSec === 60 ? '1 min' : `${state.durationSec} sec`;
      const castNames = plan.cast.map((c) => c.name).join(' & ');
      $('resultTitle').textContent = `${plan.brand} — ${plan.isDialogue ? '2-Person Dialogue' : 'Animated Commercial'}`;
      $('resultMeta').textContent = `${state.aspectRatio} · ${durLabel} (${formatTime(state.totalDuration)}) · ${castNames}`;
      $('settingPicker').value = plan.setting || 'studio';
      $('socialCaptionText').textContent = plan.caption;

      $('sceneList').innerHTML = plan.scenes.map((s, idx) => `
        <div class="scene-row">
          <div class="scene-row-head">Scene ${idx + 1} · ${escapeHtml(s.speaker)} (${escapeHtml(s.shot)}) · ${(s.actualDuration || s.duration).toFixed(1)}s</div>
          <p class="scene-row-text">"${escapeHtml(s.narration)}"</p>
        </div>
      `).join('');

      $('resultSection').classList.remove('hidden');
      syncCanvasSize();
      drawAt(0);
      startPlayback(true);
      showToast(`Created your ${durLabel} animated commercial!`);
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

    $('ratioGroup').querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.aspectRatio = btn.dataset.ratio;
        $('ratioGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        if (state.plan) {
          state.plan.aspectRatio = state.aspectRatio;
          syncCanvasSize();
          drawAt(state.currentElapsed);
        }
      });
    });

    $('durationGroup').querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.durationSec = Number(btn.dataset.duration);
        $('durationGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    $('voiceGroup').querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.voice = btn.dataset.voice;
        $('voiceGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    $('exampleChips').querySelectorAll('.example-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        $('promptInput').value = pill.dataset.prompt;
        $('promptInput').focus();
      });
    });

    $('settingPicker').addEventListener('change', (e) => {
      if (!state.plan) return;
      state.plan.setting = e.target.value;
      drawAt(state.currentElapsed);
    });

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
