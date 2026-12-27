(function (global) {
  'use strict';

  const QuickCreate = (global.QuickCreate = global.QuickCreate || {});
  const KEY_STORAGE = 'quickcreate_beatapi_key_v1';
  const BEATAPI_DIRECT_BASE = 'https://api.beatapi.io';

  function getSavedKey() {
    try {
      return (localStorage.getItem(KEY_STORAGE) || '').trim();
    } catch {
      return '';
    }
  }

  function saveKey(key) {
    try {
      const clean = (key || '').trim();
      if (clean) localStorage.setItem(KEY_STORAGE, clean);
      else localStorage.removeItem(KEY_STORAGE);
    } catch {
      // ignore storage errors
    }
  }

  function isHostedHttp() {
    return location.protocol === 'http:' || location.protocol === 'https:';
  }

  function buildAuthHeaders(includeJson) {
    const headers = { Accept: 'application/json' };
    if (includeJson) headers['Content-Type'] = 'application/json';
    const userKey = getSavedKey();
    if (userKey) headers['x-beatapi-key'] = userKey;
    return headers;
  }

  function buildPeopleAdPrompt(rawPrompt) {
    const clean = String(rawPrompt || '').replace(/\s+/g, ' ').trim();
    const mentionsPeople = /\b(person|people|woman|man|customer|barista|founder|owner|chef|trainer|friends|couple|family|actor|spokesperson|smiling|talking|holding|walking)\b/i.test(clean);
    if (mentionsPeople) {
      return `${clean}. Shot as an authentic, high-production social media commercial with realistic human expressions, natural lighting, smooth cinematic camera movement, and synchronized natural speech and ambient audio.`;
    }
    return `A lively, authentic social media commercial video featuring real, expressive people genuinely experiencing and enthusiastically showcasing: ${clean}. Filmed with warm natural lighting, crisp cinematic camera movement, realistic human interactions, natural spoken dialogue, and realistic ambient sound.`;
  }

  function extractDirectTask(json) {
    const d = json && json.data ? json.data : json || {};
    const mediaList = d.output && Array.isArray(d.output.media) ? d.output.media : [];
    const videoEntry = mediaList.find((m) => m && m.url && (!m.type || m.type === 'video')) || mediaList[0];
    return {
      taskId: d.id || d.task_id || null,
      status: String(d.status || 'queued').toLowerCase(),
      pollAfterSeconds: Math.max(3, Math.min(15, Number(d.poll_after_seconds) || 6)),
      videoUrl: (videoEntry && videoEntry.url) || (d.output && d.output.url) || d.video_url || null,
      error: d.error_message || d.error || null,
      model: d.model || 'muse-video-2'
    };
  }

  async function checkServerConfig() {
    if (!isHostedHttp()) {
      return { serverKeyConfigured: false, useProxy: false };
    }
    try {
      const res = await fetch('/api/quick-create?action=config', { cache: 'no-store' });
      if (!res.ok) return { serverKeyConfigured: false, useProxy: false };
      const data = await res.json();
      return {
        serverKeyConfigured: Boolean(data && data.serverKeyConfigured),
        useProxy: true
      };
    } catch {
      return { serverKeyConfigured: false, useProxy: false };
    }
  }

  async function createVideoTask({ prompt, aspectRatio, duration, useProxy }) {
    if (useProxy) {
      const res = await fetch('/api/quick-create', {
        method: 'POST',
        headers: buildAuthHeaders(true),
        body: JSON.stringify({ prompt, aspectRatio, duration })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(data.error || `Request failed (${res.status})`);
        err.code = data.code || (res.status === 401 ? 'MISSING_API_KEY' : 'API_ERROR');
        throw err;
      }
      return data;
    }

    // Direct BeatAPI call fallback (e.g. when opened directly from file://)
    const apiKey = getSavedKey();
    if (!apiKey) {
      const err = new Error('Add your BeatAPI key to generate Muse Video 2 ads.');
      err.code = 'MISSING_API_KEY';
      throw err;
    }

    const res = await fetch(`${BEATAPI_DIRECT_BASE}/v1/videos/tasks`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'Idempotency-Key': (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random())
      },
      body: JSON.stringify({
        model: 'muse-video-2',
        prompt: buildPeopleAdPrompt(prompt),
        duration,
        aspect_ratio: aspectRatio,
        resolution: '720p',
        generate_audio: true,
        audio_prompt: 'Natural spoken human dialogue, authentic real-world ambient sounds, and subtle upbeat modern commercial background music.'
      })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error_message || data.message || `BeatAPI error (${res.status})`);
      err.code = res.status === 401 ? 'INVALID_API_KEY' : 'API_ERROR';
      throw err;
    }
    return extractDirectTask(data);
  }

  async function pollVideoTask({ taskId, useProxy }) {
    if (useProxy) {
      const res = await fetch(`/api/quick-create?taskId=${encodeURIComponent(taskId)}`, {
        headers: buildAuthHeaders(false),
        cache: 'no-store'
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Status check failed (${res.status})`);
      }
      return data;
    }

    const apiKey = getSavedKey();
    const res = await fetch(`${BEATAPI_DIRECT_BASE}/v1/tasks/${encodeURIComponent(taskId)}`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json'
      }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error_message || data.message || `BeatAPI status error (${res.status})`);
    }
    return extractDirectTask(data);
  }

  function buildDownloadUrl(taskId, videoUrl, useProxy) {
    if (useProxy && taskId && !getSavedKey()) {
      return `/api/quick-create?download=${encodeURIComponent(taskId)}`;
    }
    return videoUrl;
  }

  async function downloadVideoFile(taskId, videoUrl, useProxy) {
    if (useProxy && taskId) {
      const res = await fetch(`/api/quick-create?download=${encodeURIComponent(taskId)}`, {
        headers: buildAuthHeaders(false)
      });
      if (res.ok) {
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = `quick-create-${taskId}.mp4`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 2500);
        return;
      }
    }
    // Fallback direct open/download
    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = `quick-create-${taskId || 'video'}.mp4`;
    a.target = '_blank';
    a.rel = 'noopener';
    a.click();
  }

  QuickCreate.API = {
    getSavedKey,
    saveKey,
    checkServerConfig,
    createVideoTask,
    pollVideoTask,
    buildDownloadUrl,
    downloadVideoFile
  };
})(window);
