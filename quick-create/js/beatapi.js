(function (global) {
  'use strict';

  const QuickCreate = (global.QuickCreate = global.QuickCreate || {});
  const KEY_STORAGE = 'quickcreate_beatapi_key_v1';
  const PROVIDER_STORAGE = 'quickcreate_provider_v1';

  const LTX25_BASE = 'https://lightricks-ltx-2-5.hf.space';
  const LTX23_BASE = 'https://lightricks-ltx-2-3.hf.space';

  const RATIO_DIMS = {
    '9:16': { width: 512, height: 896 },
    '1:1': { width: 640, height: 640 },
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

  function buildProxyHeaders(includeJson) {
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

  function parseSseText(text, baseUrl, provider, model) {
    const lines = String(text || '').split('\n');
    let evt = '';
    for (const raw of lines) {
      const line = raw.trim();
      if (line.startsWith('event:')) {
        evt = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        const rawData = line.slice(5).trim();
        if (evt === 'complete') {
          let parsed = null;
          try { parsed = JSON.parse(rawData); } catch { parsed = null; }
          const first = Array.isArray(parsed) ? parsed[0] : parsed;
          const vObj = first && first.video ? first.video : first;
          const vUrl = (vObj && vObj.url) || (vObj && vObj.path ? `${baseUrl}/gradio_api/file=${vObj.path}` : null);
          if (vUrl) {
            return { status: 'succeeded', videoUrl: vUrl, provider, model };
          }
        } else if (evt === 'error') {
          let msg = 'Free GPU worker was busy — trying backup worker...';
          try {
            const parsed = JSON.parse(rawData);
            if (typeof parsed === 'string' && parsed) msg = parsed;
            else if (parsed && parsed.error) msg = String(parsed.error);
            else if (parsed && parsed.message) msg = String(parsed.message);
          } catch {
            if (rawData && rawData !== 'null') msg = rawData;
          }
          return { status: 'failed', error: msg, provider, model };
        }
      }
    }
    return { status: 'failed', error: 'Free GPU stream closed early.', provider, model };
  }

  // Run a free HF Space directly from the user's browser (so each visitor gets their own IP quota!)
  async function runFreeSpaceDirect({ space, prompt, aspectRatio, duration, signal }) {
    const dims = RATIO_DIMS[aspectRatio] || RATIO_DIMS['9:16'];
    const enhanced = buildPeopleAdPrompt(prompt);
    const isLtx25 = space === 'ltx-2.5';
    const baseUrl = isLtx25 ? LTX25_BASE : LTX23_BASE;
    const ep = isLtx25 ? 'run' : 'generate_video';
    const model = isLtx25 ? 'LTX-2.5 (Free)' : 'LTX-2.3 (Free)';
    const dur = isLtx25
      ? Math.round(Math.max(2, Math.min(5, Number(duration) || 4)) * 2) / 2
      : Math.max(2, Math.min(4, Number(duration) || 3));

    const payload = isLtx25
      ? [enhanced, null, dims.height, dims.width, dur, 42, 'conv', false, true, true]
      : [null, enhanced, dur, true, 10, true, dims.height, dims.width];

    const startRes = await fetch(`${baseUrl}/gradio_api/call/${ep}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: payload }),
      signal
    });
    if (!startRes.ok) {
      throw new Error(`${model} queue error (${startRes.status})`);
    }
    const startData = await startRes.json();
    if (!startData || !startData.event_id) {
      throw new Error(`${model} did not return a job ID`);
    }

    const sseRes = await fetch(`${baseUrl}/gradio_api/call/${ep}/${encodeURIComponent(startData.event_id)}`, {
      signal
    });
    if (!sseRes.ok) {
      throw new Error(`${model} render error (${sseRes.status})`);
    }
    const sseText = await sseRes.text();
    const parsed = parseSseText(sseText, baseUrl, space, model);
    return { ...parsed, taskId: startData.event_id, duration: dur };
  }

  // Run a free space via our Vercel proxy (backup IP if browser direct fails or hits quota)
  async function runFreeSpaceViaProxy({ space, prompt, aspectRatio, duration, signal }) {
    const startRes = await fetch('/api/quick-create', {
      method: 'POST',
      headers: buildProxyHeaders(true),
      body: JSON.stringify({ prompt, aspectRatio, duration, provider: space }),
      signal
    });
    const created = await startRes.json().catch(() => ({}));
    if (!startRes.ok || !created.taskId) {
      throw new Error(created.error || `Server queue failed (${startRes.status})`);
    }
    const waitRes = await fetch(
      `/api/quick-create?provider=${encodeURIComponent(created.provider || space)}&taskId=${encodeURIComponent(created.taskId)}`,
      { headers: buildProxyHeaders(false), cache: 'no-store', signal }
    );
    const result = await waitRes.json().catch(() => ({}));
    return {
      ...result,
      taskId: created.taskId,
      provider: created.provider || space,
      model: created.model || (space === 'ltx-2.3' ? 'LTX-2.3 (Free)' : 'LTX-2.5 (Free)'),
      duration: created.duration || duration
    };
  }

  // Smart Free Cascade:
  // 1) Browser-direct LTX-2.5 (visitor's own IP, native audio + people)
  // 2) Browser-direct LTX-2.3 (visitor's own IP, lighter GPU footprint)
  // 3) Vercel proxy LTX-2.5 / LTX-2.3 (server IP fallback)
  async function generateFreeWithFallback({ prompt, aspectRatio, duration, useProxy, signal, onStatus }) {
    const attempts = [
      { mode: 'direct', space: 'ltx-2.5', label: 'LTX-2.5 (Free)' },
      { mode: 'direct', space: 'ltx-2.3', label: 'LTX-2.3 (Free)' }
    ];
    if (useProxy) {
      attempts.push({ mode: 'proxy', space: 'ltx-2.5', label: 'LTX-2.5 Cloud' });
      attempts.push({ mode: 'proxy', space: 'ltx-2.3', label: 'LTX-2.3 Cloud' });
    }

    let lastError = 'Free GPU workers are temporarily busy. Please try again in a moment.';

    for (let i = 0; i < attempts.length; i++) {
      const step = attempts[i];
      if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
      if (onStatus) {
        onStatus(
          i === 0
            ? `Rendering realistic people & audio on ${step.label}...`
            : `First GPU busy — automatically switching to ${step.label}...`,
          step.label
        );
      }

      try {
        const res = step.mode === 'direct'
          ? await runFreeSpaceDirect({ space: step.space, prompt, aspectRatio, duration, signal })
          : await runFreeSpaceViaProxy({ space: step.space, prompt, aspectRatio, duration, signal });

        if (res.status === 'succeeded' && res.videoUrl) {
          return res;
        }
        if (res.error) lastError = res.error;
      } catch (err) {
        if (err.name === 'AbortError') throw err;
        lastError = err.message || lastError;
      }
    }

    return { status: 'failed', error: lastError };
  }

  async function createBeatApiTask({ prompt, aspectRatio, duration }) {
    const res = await fetch('/api/quick-create', {
      method: 'POST',
      headers: buildProxyHeaders(true),
      body: JSON.stringify({ prompt, aspectRatio, duration: Math.max(5, duration), provider: 'beatapi' })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `BeatAPI request failed (${res.status})`);
      err.code = data.code || (res.status === 401 ? 'MISSING_API_KEY' : 'API_ERROR');
      throw err;
    }
    return data;
  }

  async function pollBeatApiTask({ taskId }) {
    const res = await fetch(`/api/quick-create?provider=beatapi&taskId=${encodeURIComponent(taskId)}`, {
      headers: buildProxyHeaders(false),
      cache: 'no-store'
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Status check failed (${res.status})`);
    }
    return data;
  }

  async function downloadVideoFile(entry, useProxy) {
    if (useProxy) {
      const proxyUrl = entry.provider === 'beatapi'
        ? `/api/quick-create?download=${encodeURIComponent(entry.taskId)}`
        : `/api/quick-create?downloadUrl=${encodeURIComponent(entry.videoUrl)}`;

      const res = await fetch(proxyUrl, { headers: buildProxyHeaders(false) });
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
    generateFreeWithFallback,
    createBeatApiTask,
    pollBeatApiTask,
    downloadVideoFile
  };
})(window);
