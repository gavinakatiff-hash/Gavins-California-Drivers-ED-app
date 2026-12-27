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
    const mime = QuickCreate.Composer.pickBestVideoMime();
    $('downloadVideoLabel').textContent = mime && mime.ext === 'mp4' ? 'Download MP4' : 'Download Video (.webm)';
  }

  function setProgress(pct, headline, sub, detail) {
    $('progressPct').textContent = `${Math.round(pct)}%`;
    $('progressFill').style.width = `${Math.min(100, Math.max(4, pct))}%`;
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

  // ---- Asset Fetchers (Same-Origin Vercel API so Canvas is NEVER tainted!) ----
  async function fetchAiScriptPlan(prompt, durationSec, aspectRatio, voice, signal) {
    // 1. Try browser-direct free LLM first (uses visitor's own residential IP + random seed = fresh every click!)
    try {
      const directPlan = await QuickCreate.Director.generateAiPlanDirect({
        prompt,
        durationSec,
        aspectRatio,
        voice,
        signal
      });
      if (directPlan && directPlan.scenes && directPlan.scenes.length) {
        return directPlan;
      }
    } catch (err) {
      if (err.name === 'AbortError') throw err;
    }

    // 2. Fallback to Vercel /api/quick-create AI Director with a fresh seed
    try {
      const res = await fetch('/api/quick-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'script',
          prompt,
          durationSec,
          aspectRatio,
          voice,
          seed: Math.floor(Math.random() * 999999)
        }),
        signal
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.plan && Array.isArray(data.plan.scenes) && data.plan.scenes.length) {
          return data.plan;
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') throw err;
    }

    // 3. Smart dialogue-aware local fallback (never echoes raw prompt verbatim)
    return QuickCreate.Director.buildSmartFallbackPlan({ prompt, durationSec, aspectRatio, voice });
  }

  async function fetchSceneAudio(narration, voice, signal) {
    const res = await fetch('/api/quick-create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'tts', text: narration, voice, rate: 5 }),
      signal
    });
    if (!res.ok) throw new Error(`Voice synthesis failed (${res.status})`);
    const blob = await res.blob();
    return await QuickCreate.AudioMixer.decodeMp3Blob(blob);
  }

  function blobToImage(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Image decode failed'));
      };
      img.src = url;
    });
  }

  async function fetchSceneImage(scene, aspectRatio, seed, signal) {
    const res = await fetch('/api/quick-create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'image',
        prompt: scene.imagePrompt,
        keywords: scene.keywords,
        aspectRatio,
        seed
      }),
      signal
    });
    if (!res.ok) throw new Error(`Image failed (${res.status})`);
    const blob = await res.blob();
    return await blobToImage(blob);
  }

  // ---- Playback Engine ----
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
    QuickCreate.Composer.renderCommercialFrame(canvas, state.plan, elapsedSec);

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

  function startPlayback(fromStart) {
    if (!state.plan || state.recording) return;
    if (fromStart || state.currentElapsed >= state.totalDuration - 0.1) {
      state.currentElapsed = 0;
    }

    stopPlayback();
    state.playing = true;
    state.playAnchorPerf = performance.now();
    state.playAnchorElapsed = state.currentElapsed;

    QuickCreate.AudioMixer.startPlayback(state.plan.scenes, state.currentElapsed, false);
    $('playPauseLabel').textContent = 'Pause';
    $('playPauseIcon').innerHTML = '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>';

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

  // ---- Export Real HD Video (MP4/WebM) with English Voiceover + Music ----
  function exportVideoFile() {
    if (!state.plan || state.recording) return;
    const mimeInfo = QuickCreate.Composer.pickBestVideoMime();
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

    // Route real English voiceover + subtle music silently into MediaStreamDestination
    QuickCreate.AudioMixer.startPlayback(state.plan.scenes, 0, true);
    const aStream = QuickCreate.AudioMixer.getStream();
    if (aStream) {
      aStream.getAudioTracks().forEach((t) => tracks.push(t));
    }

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
      showToast(`Downloaded ${ext.toUpperCase()} commercial (${state.plan.durationSec}s)!`);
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

  // ---- Main Generation Pipeline ----
  async function generateCommercial(prompt) {
    hideError();
    stopPlayback();

    // Unlock Web Audio context on user click so voiceover plays cleanly right after generation!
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
      6,
      'AI Director is writing your custom script & shot list...',
      'Reading your exact prompt to craft specific dialogue, product explanation, and visual shots.',
      'Step 1 · Script & Direction'
    );

    try {
      const plan = await fetchAiScriptPlan(prompt, state.durationSec, state.aspectRatio, state.voice, signal);
      if (state.canceled || signal.aborted) return;

      const totalScenes = plan.scenes.length;
      const totalTasks = totalScenes * 2;
      let completedTasks = 0;

      const modeDesc = plan.isDialogue
        ? `2-person conversation (Ava & Andrew) across ${totalScenes} scenes.`
        : `${totalScenes} custom real-people scenes with US English voiceover.`;

      setProgress(
        14,
        `Directing your ${state.durationSec === 60 ? '1-minute' : state.durationSec + '-second'} commercial...`,
        modeDesc,
        `0 / ${totalScenes} scenes ready`
      );

      const bump = (label) => {
        completedTasks += 1;
        const pct = 15 + (completedTasks / totalTasks) * 82;
        setProgress(pct, label, modeDesc, `${Math.min(totalScenes, Math.floor(completedTasks / 2))} / ${totalScenes} scenes ready`);
      };

      const baseSeed = Math.floor(Math.random() * 900000);
      const batchSize = 2;

      for (let i = 0; i < totalScenes; i += batchSize) {
        if (state.canceled || signal.aborted) return;
        const slice = plan.scenes.slice(i, i + batchSize);

        await Promise.all(
          slice.map(async (scene, offset) => {
            const idx = i + offset;
            const sceneVoice = scene.voice || state.voice;
            const [audioBuf, img] = await Promise.all([
              fetchSceneAudio(scene.narration, sceneVoice, signal)
                .then((buf) => {
                  bump(`Recorded ${scene.speaker || 'English'} voice for scene ${idx + 1}/${totalScenes}...`);
                  return buf;
                })
                .catch(() => {
                  bump(`Scene ${idx + 1}/${totalScenes} voice fallback...`);
                  return null;
                }),
              fetchSceneImage(scene, state.aspectRatio, baseSeed + idx * 37, signal)
                .then((loadedImg) => {
                  bump(`Generated scene ${idx + 1}/${totalScenes} visual...`);
                  return loadedImg;
                })
                .catch(() => {
                  bump(`Styled visual ${idx + 1}/${totalScenes}...`);
                  return null;
                })
            ]);

            scene.audioBuffer = audioBuf;
            scene.image = img;
            const minSpeechDur = audioBuf ? audioBuf.duration + 0.45 : scene.duration;
            scene.actualDuration = Math.max(scene.duration, minSpeechDur);
          })
        );
      }

      if (state.canceled || signal.aborted) return;

      const rawTotal = plan.scenes.reduce((sum, s) => sum + (s.actualDuration || s.duration), 0);
      state.plan = plan;
      state.totalDuration = Number(rawTotal.toFixed(2));
      state.currentElapsed = 0;

      const durLabel = state.durationSec === 60 ? '1 min' : `${state.durationSec} sec`;
      const voiceMeta = plan.isDialogue ? '2-Person Dialogue (Ava & Andrew)' : (state.voice === 'andrew' ? 'Andrew (US)' : 'Ava (US)');
      $('resultTitle').textContent = prompt.length > 90 ? prompt.slice(0, 88) + '…' : prompt;
      $('resultMeta').textContent = `${state.aspectRatio} · ${durLabel} (${formatTime(state.totalDuration)}) · ${voiceMeta}`;
      $('socialCaptionText').textContent = plan.caption;

      $('sceneList').innerHTML = plan.scenes.map((s, idx) => `
        <div class="scene-row">
          <div class="scene-row-head">Scene ${idx + 1} · ${escapeHtml(s.beat)}${s.speaker ? ' · ' + escapeHtml(s.speaker) : ''} (${(s.actualDuration || s.duration).toFixed(1)}s)</div>
          <p class="scene-row-text">"${escapeHtml(s.narration)}"</p>
        </div>
      `).join('');

      $('resultSection').classList.remove('hidden');
      syncCanvasSize();
      drawAt(0);
      startPlayback(true);
      showToast(plan.isDialogue ? `Your ${durLabel} 2-person dialogue ad is ready!` : `Your ${durLabel} English video ad is ready!`);
    } catch (err) {
      if (err.name === 'AbortError' || state.canceled) return;
      showError('Could not finish creating video', err.message || 'Please try again.');
    } finally {
      state.generating = false;
      $('generateBtn').disabled = false;
      $('generateBtnText').textContent = 'Generate Video';
      $('progressCard').classList.add('hidden');
    }
  }

  // ---- Bind Events ----
  function bindEvents() {
    $('promptForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const prompt = $('promptInput').value.trim();
      if (!prompt) {
        showToast('Enter a prompt describing your business first.');
        $('promptInput').focus();
        return;
      }
      generateCommercial(prompt);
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

    $('cancelBtn').addEventListener('click', () => {
      state.canceled = true;
      if (state.abortController) state.abortController.abort();
      $('progressCard').classList.add('hidden');
      $('generateBtn').disabled = false;
      $('generateBtnText').textContent = 'Generate Video';
      showToast('Canceled video build');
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

    $('copyCaptionBtn').addEventListener('click', () => {
      copyText($('socialCaptionText').textContent, 'social caption');
    });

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
