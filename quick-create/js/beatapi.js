(function (global) {
  'use strict';

  const QuickCreate = (global.QuickCreate = global.QuickCreate || {});
  const KEY_STORAGE = 'quickcreate_beatapi_key_v1';
  const PROVIDER_STORAGE = 'quickcreate_provider_v1';
  const LTX25_DIRECT = 'https://lightricks-ltx-2-5.hf.space';

  const RATIO_DIMS = {
    '9:16': { width: 512, height: 896 },
    '1:1': { width: 768, height: 768 },
    '16:9': { width: 896, height: 512 }
  };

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

  function getSavedProvider() {
    try {
      const p = localStorage.getItem(PROVIDER_STORAGE);
      return p === 'beatapi' ? 'beatapi' : 'ltx-2.5';
    } catch {
      return 'ltx-2.5';
    }
  }

  function saveProvider(provider) {
    try {
      localStorage.setItem(PROVIDER_STORAGE, provider === 'beatapi' ? 'beatapi' : 'ltx-2.5');
    } catch {
      // ignore storage errors
    }
  }

  function isHostedHttp() {
    return location.protocol === 'http:' || location.protocol === 'https:';
  }

  function buildHeaders(includeJson) {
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

  async function checkServerConfig() {
    if (!isHostedHttp()) {
      return { beatApiServerKeyConfigured: false, useProxy: false };
    }
    try {
      const res = await fetch('/api/quick-create?action=config', { cache: 'no-store' });
      if (!res.ok) return { beatApiServerKeyConfigured: false, useProxy: false };
      const data = await res.json();
      return {
        beatApiServerKeyConfigured: Boolean(data && data.beatApiServerKeyConfigured),
        useProxy: true
      };
    } catch {
      return { beatApiServerKeyConfigured: false, useProxy: false };
    }
  }

  async function createVideoTask({ prompt, aspectRatio, duration, provider, useProxy }) {
    if (useProxy) {
      const res = await fetch('/api/quick-create', {
        method: 'POST',
        headers: buildHeaders(true),
        body: JSON.stringify({ prompt, aspectRatio, duration, provider })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(data.error || `Request failed (${res.status})`);
        err.code = data.code || (res.status === 401 ? 'MISSING_API_KEY' : 'API_ERROR');
        throw err;
      }
      return data;
    }

    // Direct free LTX-2.5 fallback when opened locally from file://
    const dims = RATIO_DIMS[aspectRatio] || RATIO_DIMS['9:16'];
    const res = await fetch(`${LTX25_DIRECT}/gradio_api/call/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: [buildPeopleAdPrompt(prompt), null, dims.height, dims.width, Math.min(10, duration), 42, 'conv', false, true, true]
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.event_id) {
      throw new Error('Could not reach free LTX-2.5 worker. Try again in a moment.');
    }
    return {
      provider: 'ltx-2.5',
      model: 'LTX-2.5 (Free)',
      taskId: data.event_id,
      status: 'queued',
      pollAfterSeconds: 2
    };
  }

  async function waitOrPollTask({ taskId, provider, useProxy, signal }) {
    if (useProxy) {
      const url = `/api/quick-create?provider=${encodeURIComponent(provider)}&taskId=${encodeURIComponent(taskId)}`;
      const res = await fetch(url, {
        headers: buildHeaders(false),
        cache: 'no-store',
        signal
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Status check failed (${res.status})`);
      }
      return data;
    }

    // Direct SSE read for file:// local mode
    const res = await fetch(`${LTX25_DIRECT}/gradio_api/call/run/${encodeURIComponent(taskId)}`, { signal });
    const text = await res.text();
    const lines = text.split('\n');
    let evt = '';
    for (const raw of lines) {
      const line = raw.trim();
      if (line.startsWith('event:')) evt = line.slice(6).trim();
      else if (line.startsWith('data:') && evt === 'complete') {
        const parsed = JSON.parse(line.slice(5).trim());
        const first = Array.isArray(parsed) ? parsed[0] : parsed;
        const vUrl = (first && first.url) || (first && first.video && first.video.url);
        if (vUrl) return { status: 'succeeded', videoUrl: vUrl, provider: 'ltx-2.5', model: 'LTX-2.5 (Free)' };
      } else if (line.startsWith('data:') && evt === 'error') {
        return { status: 'failed', error: 'Free GPU worker returned an error. Try again!' };
      }
    }
    return { status: 'failed', error: 'No video returned by LTX-2.5.' };
  }

  async function downloadVideoFile(entry, useProxy) {
    if (useProxy) {
      const proxyUrl = entry.provider === 'beatapi'
        ? `/api/quick-create?download=${encodeURIComponent(entry.taskId)}`
        : `/api/quick-create?downloadUrl=${encodeURIComponent(entry.videoUrl)}`;

      const res = await fetch(proxyUrl, { headers: buildHeaders(false) });
      if (res.ok) {
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = `quick-create-${entry.taskId || 'video'}.mp4`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 2500);
        return;
      }
    }

    const a = document.createElement('a');
    a.href = entry.videoUrl;
    a.download = `quick-create-${entry.taskId || 'video'}.mp4`;
    a.target = '_blank';
    a.rel = 'noopener';
    a.click();
  }

  QuickCreate.API = {
    getSavedKey,
    saveKey,
    getSavedProvider,
    saveProvider,
    checkServerConfig,
    createVideoTask,
    waitOrPollTask,
    downloadVideoFile
  };
})(window);
