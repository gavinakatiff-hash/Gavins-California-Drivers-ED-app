(function (global) {
  'use strict';

  const QuickCreate = global.QuickCreate;
  const RECENT_KEY = 'quickcreate_videos_v2';

  const state = {
    aspectRatio: '9:16',
    duration: 6,
    provider: 'ltx-2.5',
    beatApiServerKeyConfigured: false,
    useProxy: false,
    generating: false,
    canceled: false,
    abortController: null,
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

  function updateModelStatusUI() {
    const isBeat = state.provider === 'beatapi';
    const hasBeatKey = state.beatApiServerKeyConfigured || Boolean(QuickCreate.API.getSavedKey());
    const dot = $('apiDot');
    const text = $('apiStatusText');
    const pill = $('modelPill');

    if (!isBeat) {
      pill.textContent = 'Free · LTX-2.5';
      dot.className = 'status-dot dot-ready';
      text.textContent = 'Free Model Ready';
    } else {
      pill.textContent = 'BeatAPI · Muse 2';
      dot.className = hasBeatKey ? 'status-dot dot-ready' : 'status-dot dot-warn';
      text.textContent = hasBeatKey ? 'Muse 2 Ready' : 'Add BeatAPI Key';
    }

    $('serverKeyNotice').classList.toggle('hidden', !state.beatApiServerKeyConfigured);
  }

  function showError(title, message, showSettingsAction) {
    $('errorTitle').textContent = title;
    $('errorMessage').textContent = message;
    $('errorActionBtn').classList.toggle('hidden', !showSettingsAction);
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
      // ignore quota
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
          <div class="recent-meta">${escapeHtml(item.model || 'LTX-2.5')} · ${escapeHtml(item.aspectRatio)} · ${escapeHtml(item.duration)}s · ${escapeHtml(when)}</div>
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
    $('resultMeta').textContent = `${entry.model || 'LTX-2.5 (Free)'} · ${entry.aspectRatio} · ${entry.duration}s`;
    $('openDirectUrlBtn').href = entry.videoUrl;
    $('socialCaptionText').textContent = entry.caption || buildSocialCaption(entry.prompt);

    $('resultSection').classList.remove('hidden');
  }

  // ---- Generation Lifecycle ----
  function stopTimers() {
    if (state.pollTimer) clearTimeout(state.pollTimer);
    if (state.elapsedTimer) clearInterval(state.elapsedTimer);
    if (state.abortController) {
      state.abortController.abort();
      state.abortController = null;
    }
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
      const pct = Math.min(93, 14 + (1 - Math.exp(-sec / 34)) * 79);
      $('progressFill').style.width = `${pct.toFixed(1)}%`;
    }, 500);
  }

  async function generateVideo(prompt) {
    hideError();
    stopTimers();
    state.canceled = false;

    if (state.provider === 'beatapi' && !state.beatApiServerKeyConfigured && !QuickCreate.API.getSavedKey()) {
      openSettingsModal();
      showError(
        'BeatAPI key needed for Muse Video 2',
        'Paste your BeatAPI key or switch back to the Free LTX-2.5 model in Model Settings.',
        true
      );
      return;
    }

    setGeneratingUI(true);
    startElapsedClock();
    const isFree = state.provider !== 'beatapi';
    $('progressHeadline').textContent = isFree
      ? 'Generating your free AI video ad on LTX-2.5...'
      : 'Starting BeatAPI Muse Video 2...';
    $('progressSub').textContent = 'Rendering realistic people, natural movement, and synchronized audio — usually takes 30–60 seconds.';
    $('taskIdLabel').textContent = `Model: ${isFree ? 'LTX-2.5 (Free)' : 'Muse Video 2'} · ${state.aspectRatio} · ${state.duration}s`;

    try {
      const created = await QuickCreate.API.createVideoTask({
        prompt,
        aspectRatio: state.aspectRatio,
        duration: state.duration,
        provider: state.provider,
        useProxy: state.useProxy
      });

      if (state.canceled) return;
      if (!created.taskId) throw new Error('Video engine did not return a job ID.');

      const activeProvider = created.provider || state.provider;
      const modelLabel = created.model || (isFree ? 'LTX-2.5 (Free)' : 'Muse Video 2');
      $('taskIdLabel').textContent = `${modelLabel} · ${state.aspectRatio} · ${state.duration}s`;

      // Free LTX-2.5 / LTX-2.3 waits on a single clean SSE request; BeatAPI polls every few seconds
      if (activeProvider === 'ltx-2.5' || activeProvider === 'ltx-2.3') {
        state.abortController = new AbortController();
        $('progressHeadline').textContent = `Rendering people & synced audio on ${modelLabel}...`;
        const res = await QuickCreate.API.waitOrPollTask({
          taskId: created.taskId,
          provider: activeProvider,
          useProxy: state.useProxy,
          signal: state.abortController.signal
        });
        if (state.canceled) return;
        stopTimers();
        setGeneratingUI(false);

        if (res.status === 'succeeded' && res.videoUrl) {
          const entry = {
            taskId: created.taskId,
            provider: activeProvider,
            model: modelLabel,
            prompt,
            aspectRatio: state.aspectRatio,
            duration: state.duration,
            videoUrl: res.videoUrl,
            caption: buildSocialCaption(prompt),
            createdAt: new Date().toISOString()
          };
          saveRecent(entry);
          displayResult(entry);
          showToast('Your AI video ad is ready!');
        } else {
          showError('Free GPU worker was busy', res.error || 'Try hitting Generate Video again in a few seconds.', false);
        }
        return;
      }

      // BeatAPI polling loop
      const pollLoop = (delaySec) => {
        if (state.canceled) return;
        state.pollTimer = setTimeout(async () => {
          if (state.canceled) return;
          try {
            const res = await QuickCreate.API.waitOrPollTask({
              taskId: created.taskId,
              provider: 'beatapi',
              useProxy: state.useProxy
            });
            if (state.canceled) return;

            if (res.status === 'succeeded' && res.videoUrl) {
              stopTimers();
              setGeneratingUI(false);
              const entry = {
                taskId: created.taskId,
                provider: 'beatapi',
                model: 'Muse Video 2',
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
              showError('Video generation failed', res.error || 'Could not complete this prompt.', false);
              return;
            }
            $('progressHeadline').textContent = res.status === 'processing'
              ? 'Rendering video & audio on Muse Video 2...'
              : 'Queued on BeatAPI Muse Video 2...';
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
      if (err.name === 'AbortError' || state.canceled) return;
      stopTimers();
      setGeneratingUI(false);
      const isKeyErr = err.code === 'MISSING_API_KEY' || err.code === 'INVALID_API_KEY';
      showError(
        isKeyErr ? 'BeatAPI key required' : 'Could not generate video',
        err.message,
        isKeyErr
      );
      if (isKeyErr) openSettingsModal();
    }
  }

  // ---- Modal Helpers ----
  function syncModalVisibility() {
    const selected = $('modelProviderSelect').value;
    $('beatApiKeyGroup').classList.toggle('hidden', selected !== 'beatapi');
  }

  function openSettingsModal() {
    $('modelProviderSelect').value = state.provider;
    $('beatApiKeyInput').value = QuickCreate.API.getSavedKey();
    syncModalVisibility();
    $('keyModalOverlay').classList.remove('hidden');
  }

  function closeSettingsModal() {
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
        state.duration = Number(btn.dataset.duration);
        $('durationGroup').querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    $('exampleChips').querySelectorAll('.example-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        $('promptInput').value = pill.dataset.prompt;
        $('promptInput').focus();
      });
    });

    $('cancelTaskBtn').addEventListener('click', () => {
      state.canceled = true;
      stopTimers();
      setGeneratingUI(false);
      showToast('Canceled video generation');
    });

    $('downloadMp4Btn').addEventListener('click', async () => {
      if (!state.activeVideo) return;
      const btn = $('downloadMp4Btn');
      btn.disabled = true;
      try {
        await QuickCreate.API.downloadVideoFile(state.activeVideo, state.useProxy);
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

    // Settings modal
    $('apiKeyBtn').addEventListener('click', openSettingsModal);
    $('errorActionBtn').addEventListener('click', openSettingsModal);
    $('closeKeyModalBtn').addEventListener('click', closeSettingsModal);
    $('modelProviderSelect').addEventListener('change', syncModalVisibility);
    $('keyModalOverlay').addEventListener('click', (e) => {
      if (e.target === $('keyModalOverlay')) closeSettingsModal();
    });

    $('removeKeyBtn').addEventListener('click', () => {
      state.provider = 'ltx-2.5';
      QuickCreate.API.saveProvider('ltx-2.5');
      QuickCreate.API.saveKey('');
      updateModelStatusUI();
      hideError();
      closeSettingsModal();
      showToast('Switched to Free LTX-2.5 model');
    });

    $('keyForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const chosen = $('modelProviderSelect').value;
      state.provider = chosen;
      QuickCreate.API.saveProvider(chosen);
      if (chosen === 'beatapi') {
        QuickCreate.API.saveKey($('beatApiKeyInput').value);
      }
      updateModelStatusUI();
      hideError();
      closeSettingsModal();
      showToast(chosen === 'beatapi' ? 'Switched to BeatAPI · Muse Video 2' : 'Using Free LTX-2.5 model');
    });
  }

  async function init() {
    state.provider = QuickCreate.API.getSavedProvider();
    bindEvents();
    renderRecent();

    const cfg = await QuickCreate.API.checkServerConfig();
    state.beatApiServerKeyConfigured = cfg.beatApiServerKeyConfigured;
    state.useProxy = cfg.useProxy;
    updateModelStatusUI();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
