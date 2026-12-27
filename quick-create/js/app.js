(function (global) {
  'use strict';

  const QuickCreate = global.QuickCreate;
  const RECENT_KEY = 'quickcreate_muse2_videos_v1';

  const state = {
    aspectRatio: '9:16',
    duration: 10,
    serverKeyConfigured: false,
    useProxy: false,
    generating: false,
    canceled: false,
    pollTimer: null,
    elapsedTimer: null,
    startedAt: 0,
    activeVideo: null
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

  function formatElapsed(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function buildSocialCaption(prompt) {
    const clean = String(prompt || '').trim();
    const words = clean
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 4 && !/^(about|their|first|today|smiling|camera|saying|video|commercial|friendly|fresh|every|morning|start|hands|pours)$/i.test(w))
      .slice(0, 3)
      .map((w) => '#' + w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());

    const tags = [...new Set([...words, '#SmallBusiness', '#Reels', '#TikTokMadeMeBuyIt'])].slice(0, 5);
    return `${clean}\n\n👉 Tap the link in bio to check it out today.\n${tags.join(' ')}`;
  }

  function updateApiStatusBadge() {
    const hasUserKey = Boolean(QuickCreate.API.getSavedKey());
    const ready = state.serverKeyConfigured || hasUserKey;
    const dot = $('apiDot');
    const text = $('apiStatusText');

    if (ready) {
      dot.className = 'status-dot dot-ready';
      text.textContent = hasUserKey ? 'BeatAPI Key Saved' : 'BeatAPI Ready';
    } else {
      dot.className = 'status-dot dot-warn';
      text.textContent = 'Add BeatAPI Key';
    }
    $('serverKeyNotice').classList.toggle('hidden', !state.serverKeyConfigured);
  }

  function showError(title, message, showKeyAction) {
    $('errorTitle').textContent = title;
    $('errorMessage').textContent = message;
    $('errorActionBtn').classList.toggle('hidden', !showKeyAction);
    $('errorBanner').classList.remove('hidden');
  }

  function hideError() {
    $('errorBanner').classList.add('hidden');
  }

  // ---- Recent Videos Storage ----
  function loadRecent() {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function saveRecent(entry) {
    try {
      const list = loadRecent().filter((item) => item.taskId !== entry.taskId);
      list.unshift(entry);
      localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 12)));
      renderRecent();
    } catch {
      // ignore storage limits
    }
  }

  function renderRecent() {
    const list = loadRecent();
    const section = $('recentSection');
    const grid = $('recentGrid');
    if (!list.length) {
      section.classList.add('hidden');
      return;
    }
    section.classList.remove('hidden');
    grid.innerHTML = list.map((item) => {
      const when = new Date(item.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
      return `
        <button type="button" class="recent-card" data-id="${escapeHtml(item.taskId)}">
          <div class="recent-prompt">${escapeHtml(item.prompt)}</div>
          <div class="recent-meta">${escapeHtml(item.aspectRatio)} · ${escapeHtml(item.duration)}s · ${escapeHtml(when)}</div>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('.recent-card').forEach((card) => {
      card.addEventListener('click', () => {
        const found = list.find((x) => x.taskId === card.dataset.id);
        if (found) {
          displayResult(found);
          $('resultSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  // ---- Display Finished Video ----
  function displayResult(entry) {
    state.activeVideo = entry;
    const ratioClass = entry.aspectRatio === '1:1' ? 'ratio-1-1' : entry.aspectRatio === '16:9' ? 'ratio-16-9' : 'ratio-9-16';
    $('videoContainer').className = `video-container ${ratioClass}`;

    const videoEl = $('resultVideo');
    videoEl.src = entry.videoUrl;
    videoEl.load();
    videoEl.play().catch(() => {});

    $('resultPromptTitle').textContent = entry.prompt.length > 90 ? entry.prompt.slice(0, 88) + '…' : entry.prompt;
    $('resultMeta').textContent = `Muse Video 2 · ${entry.aspectRatio} · ${entry.duration}s · 720p`;
    $('openDirectUrlBtn').href = entry.videoUrl;
    $('socialCaptionText').textContent = entry.caption || buildSocialCaption(entry.prompt);

    $('resultSection').classList.remove('hidden');
  }

  // ---- Progress / Polling Lifecycle ----
  function stopTimers() {
    if (state.pollTimer) clearTimeout(state.pollTimer);
    if (state.elapsedTimer) clearInterval(state.elapsedTimer);
    state.pollTimer = null;
    state.elapsedTimer = null;
  }

  function setGeneratingUI(active) {
    state.generating = active;
    $('generateBtn').disabled = active;
    $('generateBtnText').textContent = active ? 'Generating...' : 'Generate Video';
    $('progressCard').classList.toggle('hidden', !active);
  }

  function startElapsedClock() {
    state.startedAt = Date.now();
    $('elapsedTimer').textContent = '0:00';
    $('progressFill').style.width = '14%';

    state.elapsedTimer = setInterval(() => {
      const sec = (Date.now() - state.startedAt) / 1000;
      $('elapsedTimer').textContent = formatElapsed(sec);
      // Smoothly ease progress bar toward 92% while waiting for BeatAPI render
      const pct = Math.min(92, 14 + (1 - Math.exp(-sec / 38)) * 78);
      $('progressFill').style.width = `${pct.toFixed(1)}%`;
    }, 500);
  }

  async function generateVideo(prompt) {
    hideError();
    stopTimers();
    state.canceled = false;

    const hasAnyKey = state.serverKeyConfigured || Boolean(QuickCreate.API.getSavedKey());
    if (!hasAnyKey) {
      openKeyModal();
      showError(
        'Connect BeatAPI to generate real-people videos',
        'Paste your BeatAPI key (or set BEATAPI_API_KEY in Vercel) so Quick Create can render Muse Video 2 MP4 ads.',
        true
      );
      return;
    }

    setGeneratingUI(true);
    startElapsedClock();
    $('progressHeadline').textContent = 'Starting Muse Video 2 on BeatAPI...';
    $('progressSub').textContent = 'Directing realistic people, camera motion, and native synchronized audio.';
    $('taskIdLabel').textContent = `Model: muse-video-2 · ${state.aspectRatio} · ${state.duration}s · 720p`;

    try {
      const created = await QuickCreate.API.createVideoTask({
        prompt,
        aspectRatio: state.aspectRatio,
        duration: state.duration,
        useProxy: state.useProxy
      });

      if (state.canceled) return;
      if (!created.taskId) {
        throw new Error('BeatAPI did not return a task ID.');
      }

      $('taskIdLabel').textContent = `Task ${created.taskId} · muse-video-2 · ${state.aspectRatio} · ${state.duration}s`;

      const pollLoop = async (delaySec) => {
        if (state.canceled) return;
        state.pollTimer = setTimeout(async () => {
          if (state.canceled) return;
          try {
            const res = await QuickCreate.API.pollVideoTask({
              taskId: created.taskId,
              useProxy: state.useProxy
            });
            if (state.canceled) return;

            if (res.status === 'succeeded' && res.videoUrl) {
              stopTimers();
              $('progressFill').style.width = '100%';
              setGeneratingUI(false);

              const entry = {
                taskId: created.taskId,
                prompt,
                aspectRatio: state.aspectRatio,
                duration: state.duration,
                videoUrl: res.videoUrl,
                caption: buildSocialCaption(prompt),
                createdAt: new Date().toISOString()
              };
              saveRecent(entry);
              displayResult(entry);
              showToast('Your Muse Video 2 ad is ready!');
              return;
            }

            if (res.status === 'failed' || res.status === 'canceled') {
              stopTimers();
              setGeneratingUI(false);
              showError('Video generation failed', res.error || 'Muse Video 2 could not complete this prompt. Try rephrasing and generating again.', false);
              return;
            }

            // Still queued / processing
            if (res.status === 'processing' || res.status === 'running') {
              $('progressHeadline').textContent = 'Rendering video & audio on Muse Video 2...';
              $('progressSub').textContent = 'Generating realistic people, natural speech, and smooth motion — usually takes 30–90 seconds.';
            } else {
              $('progressHeadline').textContent = 'Queued on BeatAPI Muse Video 2...';
              $('progressSub').textContent = 'Waiting for GPU slot to start rendering your video.';
            }

            pollLoop(res.pollAfterSeconds || 6);
          } catch (pollErr) {
            stopTimers();
            setGeneratingUI(false);
            showError('Status check interrupted', pollErr.message, false);
          }
        }, Math.max(3, delaySec) * 1000);
      };

      pollLoop(created.pollAfterSeconds || 5);
    } catch (err) {
      stopTimers();
      setGeneratingUI(false);
      const isKeyErr = err.code === 'MISSING_API_KEY' || err.code === 'INVALID_API_KEY';
      showError(
        isKeyErr ? 'BeatAPI key required' : 'Could not start video generation',
        err.message,
        isKeyErr
      );
      if (isKeyErr) openKeyModal();
    }
  }

  // ---- Modal Helpers ----
  function openKeyModal() {
    $('beatApiKeyInput').value = QuickCreate.API.getSavedKey();
    $('keyModalOverlay').classList.remove('hidden');
  }

  function closeKeyModal() {
    $('keyModalOverlay').classList.add('hidden');
  }

  // ---- Bind Events ----
  function bindEvents() {
    $('promptForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const prompt = $('promptInput').value.trim();
      if (!prompt) {
        showToast('Type a prompt describing your ad first.');
        $('promptInput').focus();
        return;
      }
      generateVideo(prompt);
    });

    // Cmd+Enter / Ctrl+Enter quick submit
    $('promptInput').addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        $('promptForm').requestSubmit();
      }
    });

    // Aspect ratio & duration pills
    $('ratioGroup').querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.aspectRatio = btn.dataset.ratio;
        $('ratioGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    $('durationGroup').querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.duration = Number(btn.dataset.duration);
        $('durationGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    // Example prompt pills — fill the single prompt box immediately
    $('exampleChips').querySelectorAll('.example-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        $('promptInput').value = pill.dataset.prompt;
        $('promptInput').focus();
      });
    });

    // Cancel polling
    $('cancelTaskBtn').addEventListener('click', () => {
      state.canceled = true;
      stopTimers();
      setGeneratingUI(false);
      showToast('Canceled video generation');
    });

    // Download MP4 & Copy Caption
    $('downloadMp4Btn').addEventListener('click', async () => {
      if (!state.activeVideo) return;
      const btn = $('downloadMp4Btn');
      btn.disabled = true;
      try {
        await QuickCreate.API.downloadVideoFile(
          state.activeVideo.taskId,
          state.activeVideo.videoUrl,
          state.useProxy
        );
        showToast('Downloading MP4 video...');
      } catch {
        window.open(state.activeVideo.videoUrl, '_blank', 'noopener');
      } finally {
        btn.disabled = false;
      }
    });

    $('copyCaptionBtn').addEventListener('click', () => {
      copyText($('socialCaptionText').textContent, 'social caption');
    });

    $('clearRecentBtn').addEventListener('click', () => {
      localStorage.removeItem(RECENT_KEY);
      renderRecent();
      showToast('Cleared recent videos');
    });

    // BeatAPI Key Modal
    $('apiKeyBtn').addEventListener('click', openKeyModal);
    $('errorActionBtn').addEventListener('click', openKeyModal);
    $('closeKeyModalBtn').addEventListener('click', closeKeyModal);
    $('keyModalOverlay').addEventListener('click', (e) => {
      if (e.target === $('keyModalOverlay')) closeKeyModal();
    });

    $('removeKeyBtn').addEventListener('click', () => {
      QuickCreate.API.saveKey('');
      $('beatApiKeyInput').value = '';
      updateApiStatusBadge();
      closeKeyModal();
      showToast('Cleared saved BeatAPI key');
    });

    $('keyForm').addEventListener('submit', (e) => {
      e.preventDefault();
      QuickCreate.API.saveKey($('beatApiKeyInput').value);
      updateApiStatusBadge();
      hideError();
      closeKeyModal();
      showToast(QuickCreate.API.getSavedKey() ? 'Saved BeatAPI key' : 'Cleared BeatAPI key');
    });
  }

  async function init() {
    bindEvents();
    renderRecent();

    const cfg = await QuickCreate.API.checkServerConfig();
    state.serverKeyConfigured = cfg.serverKeyConfigured;
    state.useProxy = cfg.useProxy;
    updateApiStatusBadge();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
