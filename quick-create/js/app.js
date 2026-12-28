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

  const FREE_AD_LIMIT = 3;
  const BILLING_STORAGE_KEY = 'qc_billing_v1';
  let ownerCookieUnlimited = false;
  let ownerStatusPromise = null;

  async function checkOwnerCookieStatus() {
    try {
      const params = new URLSearchParams(window.location.search);
      const justUnlocked = params.get('owner_unlocked') === '1';
      const justLocked = params.get('owner_locked') === '1';
      if (justUnlocked || justLocked) {
        const cleanUrl = `${window.location.origin}${window.location.pathname}`;
        window.history.replaceState({}, '', cleanUrl);
      }
      const res = await fetch('/api/quick-create?action=config', { credentials: 'same-origin', cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      ownerCookieUnlimited = Boolean(res.ok && data && data.ownerUnlimited === true);
      updateBillingUI();
      if (justUnlocked && ownerCookieUnlimited) {
        showToast('Owner browser cookie active — unlimited ads unlocked!');
      } else if (justLocked) {
        showToast('Owner cookie cleared — back to standard visitor view.');
      }
    } catch { /* ignore */ }
  }

  function loadBillingState() {
    const def = { freeUsed: 0, paidCredits: 0, proActiveUntil: 0, customerId: '', customerEmail: '', redeemedSessions: [] };
    try {
      const raw = localStorage.getItem(BILLING_STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      return {
        freeUsed: Math.max(0, Number(parsed.freeUsed) || 0),
        paidCredits: Math.max(0, Number(parsed.paidCredits) || 0),
        proActiveUntil: Math.max(0, Number(parsed.proActiveUntil) || 0),
        customerId: String(parsed.customerId || ''),
        customerEmail: String(parsed.customerEmail || ''),
        redeemedSessions: Array.isArray(parsed.redeemedSessions) ? parsed.redeemedSessions.slice(-40) : []
      };
    } catch {
      return def;
    }
  }

  function saveBillingState(b) {
    try { localStorage.setItem(BILLING_STORAGE_KEY, JSON.stringify(b)); } catch {}
  }

  function getBillingStatus() {
    if (ownerCookieUnlimited) {
      return { allowed: true, mode: 'owner', remaining: Infinity, badge: 'Owner · Unlimited', isWarn: false };
    }
    const b = loadBillingState();
    if (b.proActiveUntil > Date.now()) {
      return { allowed: true, mode: 'pro', remaining: Infinity, badge: 'Pro · Unlimited', isWarn: false };
    }
    const freeLeft = Math.max(0, FREE_AD_LIMIT - b.freeUsed);
    if (freeLeft > 0) {
      return {
        allowed: true,
        mode: 'free',
        remaining: freeLeft,
        badge: `${freeLeft} Free Ad${freeLeft === 1 ? '' : 's'} Left`,
        isWarn: freeLeft === 1
      };
    }
    if (b.paidCredits > 0) {
      return {
        allowed: true,
        mode: 'credit',
        remaining: b.paidCredits,
        badge: `${b.paidCredits} Ad Credit${b.paidCredits === 1 ? '' : 's'}`,
        isWarn: false
      };
    }
    return { allowed: false, mode: 'paywall', remaining: 0, badge: '0 Free Left · Upgrade', isWarn: true };
  }

  function consumeOneAdCredit() {
    if (ownerCookieUnlimited) return;
    const b = loadBillingState();
    if (b.proActiveUntil > Date.now()) return;
    if (b.freeUsed < FREE_AD_LIMIT) {
      b.freeUsed += 1;
    } else if (b.paidCredits > 0) {
      b.paidCredits -= 1;
    }
    saveBillingState(b);
    updateBillingUI();
  }

  function updateBillingUI() {
    const st = getBillingStatus();
    if ($('billingBadgeText')) $('billingBadgeText').textContent = st.badge;
    if ($('billingDot')) {
      $('billingDot').classList.toggle('dot-ready', !st.isWarn);
      $('billingDot').classList.toggle('dot-warn', st.isWarn);
    }
    if ($('billingSubtitle')) {
      if (st.mode === 'owner') {
        $('billingSubtitle').textContent = 'Owner browser cookie active — unlimited animated video ads are unlocked on this browser.';
      } else if (st.mode === 'pro') {
        $('billingSubtitle').textContent = 'You are on Quick Create Pro — enjoy unlimited animated video ads!';
      } else if (st.mode === 'free') {
        $('billingSubtitle').textContent = `You have ${st.remaining} free ad${st.remaining === 1 ? '' : 's'} remaining. Upgrade anytime for $3/ad or $19/mo unlimited:`;
      } else if (st.mode === 'credit') {
        $('billingSubtitle').textContent = `You have ${st.remaining} paid ad credit${st.remaining === 1 ? '' : 's'} ready. Add more or switch to Unlimited Pro:`;
      } else {
        $('billingSubtitle').textContent = 'You have used your 3 free ads. Pay $3 for one ad or unlock unlimited ads for $19/month:';
      }
    }
    const b = loadBillingState();
    if ($('manageSubWrap')) {
      const canManage = st.mode === 'pro' && Boolean(b.customerId || b.customerEmail);
      $('manageSubWrap').classList.toggle('hidden', !canManage);
    }
  }

  function openBillingModal(noticeMsg) {
    updateBillingUI();
    const notice = $('billingNotice');
    if (notice) {
      if (noticeMsg) {
        notice.textContent = noticeMsg;
        notice.classList.remove('hidden');
      } else {
        notice.classList.add('hidden');
        notice.textContent = '';
      }
    }
    if ($('billingOverlay')) $('billingOverlay').classList.remove('hidden');
  }

  function closeBillingModal() {
    if ($('billingOverlay')) $('billingOverlay').classList.add('hidden');
  }

  async function startStripeCheckout(plan, btn) {
    const notice = $('billingNotice');
    if (notice) notice.classList.add('hidden');
    const prevTxt = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Opening Stripe...';
    }
    try {
      const res = await fetch('/api/quick-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'checkout', plan, returnUrl: window.location.href })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      if (notice) {
        notice.textContent = data.error || 'Could not start Stripe checkout. Please try again.';
        notice.classList.remove('hidden');
      } else {
        showToast(data.error || 'Checkout unavailable right now.');
      }
    } catch (err) {
      if (notice) {
        notice.textContent = 'Network error starting checkout. Please try again.';
        notice.classList.remove('hidden');
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = prevTxt;
      }
    }
  }

  async function handleStripeReturn() {
    try {
      const params = new URLSearchParams(window.location.search);
      const status = params.get('qc_checkout');
      const sessionId = params.get('session_id');
      if (!status) return;

      const cleanUrl = `${window.location.origin}${window.location.pathname}`;
      window.history.replaceState({}, '', cleanUrl);

      if (status === 'canceled') {
        showToast('Checkout canceled — no charge was made.');
        return;
      }
      if (status === 'success' && sessionId) {
        const b = loadBillingState();
        if (b.redeemedSessions.includes(sessionId)) {
          updateBillingUI();
          return;
        }
        showToast('Verifying your payment...');
        const res = await fetch(`/api/quick-create?action=verify-session&session_id=${encodeURIComponent(sessionId)}`);
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.verified) {
          b.redeemedSessions.push(sessionId);
          if (data.customerId) b.customerId = data.customerId;
          if (data.customerEmail) b.customerEmail = data.customerEmail;
          if (data.plan === 'pro') {
            b.proActiveUntil = Math.max(b.proActiveUntil, Number(data.expiresAt) || (Date.now() + 32 * 24 * 60 * 60 * 1000));
            saveBillingState(b);
            updateBillingUI();
            showToast('Welcome to Quick Create Pro! Unlimited ads unlocked.');
          } else {
            b.paidCredits += 1;
            saveBillingState(b);
            updateBillingUI();
            showToast('Payment confirmed! +1 Ad Credit added to your account.');
          }
        } else {
          showToast(data.error || 'Could not verify payment session.');
        }
      }
    } catch { /* ignore */ }
  }

  async function restoreStripePro(emailOverride, silent = false) {
    const input = $('restoreEmailInput');
    const btn = $('restorePurchaseBtn');
    const notice = $('billingNotice');
    const email = String(emailOverride || (input && input.value) || '').trim().toLowerCase();
    if (!email) {
      if (!silent && notice) {
        notice.textContent = 'Enter the email address you used at Stripe checkout.';
        notice.classList.remove('hidden');
      }
      return false;
    }
    if (!silent && btn) {
      btn.disabled = true;
      btn.textContent = 'Checking...';
    }
    try {
      const res = await fetch('/api/quick-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'restore-purchase', email })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.restored && data.plan === 'pro') {
        const b = loadBillingState();
        b.proActiveUntil = Math.max(b.proActiveUntil, Number(data.expiresAt) || (Date.now() + 32 * 24 * 60 * 60 * 1000));
        if (data.customerId) b.customerId = data.customerId;
        b.customerEmail = data.customerEmail || email;
        saveBillingState(b);
        updateBillingUI();
        if (!silent) {
          if (notice) notice.classList.add('hidden');
          closeBillingModal();
          showToast('Quick Create Pro restored! Unlimited ads unlocked.');
        }
        return true;
      }
      if (!silent && notice) {
        notice.textContent = data.error || 'No active Quick Create Pro subscription found for that email.';
        notice.classList.remove('hidden');
      }
      return false;
    } catch {
      if (!silent && notice) {
        notice.textContent = 'Could not reach Stripe right now. Please try again.';
        notice.classList.remove('hidden');
      }
      return false;
    } finally {
      if (!silent && btn) {
        btn.disabled = false;
        btn.textContent = 'Restore Pro';
      }
    }
  }

  async function openStripeCustomerPortal(btn) {
    const b = loadBillingState();
    const notice = $('billingNotice');
    if (notice) notice.classList.add('hidden');
    const prevTxt = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Opening Portal...';
    }
    try {
      const res = await fetch('/api/quick-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'customer-portal',
          customerId: b.customerId,
          email: b.customerEmail,
          returnUrl: `${window.location.origin}${window.location.pathname}`
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        if (notice) {
          notice.textContent = data.error || 'Could not open Stripe billing portal.';
          notice.classList.remove('hidden');
        }
        return;
      }
      window.location.href = data.url;
    } catch {
      if (notice) {
        notice.textContent = 'Network error opening Stripe billing portal.';
        notice.classList.remove('hidden');
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = prevTxt;
      }
    }
  }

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

  // ---- Instant Cohesive 2D Illustrated Custom Scene Updater ----
  function applyCustomBackgroundToPlan(plan, query) {
    const q = String(query || '').trim();
    if (!plan || !q) return false;
    plan.customBackground = q;
    plan.setting = 'custom';
    return true;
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

    await QuickCreate.AudioMixer.startPlayback(state.plan.scenes, state.currentElapsed, false, state.plan.musicVibe, state.plan.brand);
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
    await QuickCreate.AudioMixer.startPlayback(state.plan.scenes, 0, true, state.plan.musicVibe, state.plan.brand);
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

  // ---- Main Fast Generation Pipeline (First 3 Ads Free -> $3/ad or $19/mo Unlimited!) ----
  async function generateVideo(prompt) {
    if (ownerStatusPromise) {
      try { await ownerStatusPromise; } catch {}
    }
    const access = getBillingStatus();
    if (!access.allowed) {
      openBillingModal();
      return;
    }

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

      // Only count this ad toward the 3 free ads / paid credit once creation succeeds!
      consumeOneAdCredit();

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
    if ($('musicPicker')) $('musicPicker').value = plan.musicVibe || 'upbeat';
    if ($('exportRatioPicker')) $('exportRatioPicker').value = state.aspectRatio;
    if ($('customBgInput')) $('customBgInput').value = plan.customBackground || '';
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

  function matchCustomVoiceDescription(desc, currentGender) {
    const l = String(desc || '').toLowerCase().trim();
    if (!l) return '';
    const wantsFemale = /\b(female|woman|girl|lady|she|her|feminine|higher|bright)\b/.test(l);
    const wantsMale = /\b(male|man|guy|boy|he|him|masculine|baritone|bass)\b/.test(l);
    const isFemale = wantsFemale ? true : wantsMale ? false : (currentGender === 'female');
    if (isFemale) {
      if (/\b(deep|low|resonant|bold|confident)\b/.test(l)) return 'aria';
      if (/\b(velvet|gentle|silky|smooth)\b/.test(l)) return 'michelle';
      if (/\b(sooth|chill|relaxed|quiet)\b/.test(l)) return 'emma';
      if (/\b(soft|friendly|sweet|young|natural)\b/.test(l)) return 'jenny';
      return 'ava';
    }
    if (/\b(bass|very\s*deep|lowest|rumbl|deepest)\b/.test(l)) return 'christopher';
    if (/\b(confident|deep|strong|bold)\b/.test(l)) return 'eric';
    if (/\b(calm|steady|chill|relaxed|podcast)\b/.test(l)) return 'brian';
    if (/\b(smooth|warm|friendly|casual)\b/.test(l)) return 'steffan';
    return 'guy';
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
      const defaultBottom = member.bottoms || (member.outfit === 'polo' ? 'chinos' : member.outfit === 'blazer' ? 'slacks' : 'jeans');
      const bottomOpts = SE.BOTTOM_STYLES.map((b) =>
        `<option value="${b.id}" ${defaultBottom === b.id ? 'selected' : ''}>${escapeHtml(b.label)}</option>`
      ).join('');
      const accOpts = SE.ACCESSORIES.map((a) =>
        `<option value="${a.id}" ${(member.accessory || 'none') === a.id ? 'selected' : ''}>${escapeHtml(a.label)}</option>`
      ).join('');

      const makeSwatches = (field, list, activeHex) => {
        const safeHex = /^#[0-9a-fA-F]{6}$/.test(activeHex || '') ? activeHex : list[0];
        const btns = list.map((hex) =>
          `<button type="button" class="swatch-btn ${String(activeHex || '').toLowerCase() === hex.toLowerCase() ? 'active' : ''}" data-char="${idx}" data-swatch-field="${field}" data-hex="${hex}" style="background:${hex}" title="${hex}"></button>`
        ).join('');
        return `${btns}<label class="color-picker-chip" title="Pick any custom color"><input type="color" class="cast-color-input" data-char="${idx}" data-color-field="${field}" value="${safeHex}" /><span>Custom</span></label>`;
      };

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
            <div class="cast-field-stack">
              <select class="cast-select" data-char="${idx}" data-field="voice">${voiceOpts}</select>
              <div class="cast-custom-inline">
                <input type="text" class="cast-custom-input" data-char="${idx}" data-custom-field="customVoice" value="${escapeHtml(member.customVoice || '')}" placeholder="Custom voice (e.g. deep bass male, warm female)..." maxlength="40" />
                <button type="button" class="btn btn-ghost btn-xs cast-apply-voice" data-char="${idx}">Apply</button>
              </div>
            </div>
          </div>

          <div class="cast-row">
            <label>Hairstyle</label>
            <div class="cast-field-stack">
              <select class="cast-select" data-char="${idx}" data-field="hairStyle">${hairOpts}</select>
              <input type="text" class="cast-custom-input" data-char="${idx}" data-custom-field="customHair" value="${escapeHtml(member.customHair || '')}" placeholder="Custom hair or hat (e.g. red beanie, mullet, braids, cap)..." maxlength="50" />
            </div>
          </div>

          <div class="cast-row">
            <label>Hair Color</label>
            <div class="swatch-row">${makeSwatches('hair', SE.HAIR_SWATCHES, member.hair)}</div>
          </div>

          <div class="cast-row">
            <label>Outfit</label>
            <div class="cast-field-stack">
              <select class="cast-select" data-char="${idx}" data-field="outfit">${outfitOpts}</select>
              <input type="text" class="cast-custom-input" data-char="${idx}" data-custom-field="customOutfit" value="${escapeHtml(member.customOutfit || '')}" placeholder="Custom outfit (e.g. ski jacket, suit &amp; tie, jersey 23, flannel)..." maxlength="50" />
            </div>
          </div>

          <div class="cast-row">
            <label>Outfit Color</label>
            <div class="swatch-row">${makeSwatches('shirt', SE.OUTFIT_SWATCHES, member.shirt)}</div>
          </div>

          <div class="cast-row">
            <label>Shorts / Pants</label>
            <div class="cast-field-stack">
              <select class="cast-select" data-char="${idx}" data-field="bottoms">${bottomOpts}</select>
              <input type="text" class="cast-custom-input" data-char="${idx}" data-custom-field="customBottoms" value="${escapeHtml(member.customBottoms || '')}" placeholder="Custom shorts/pants (e.g. khaki shorts, red swim trunks, joggers)..." maxlength="50" />
            </div>
          </div>

          <div class="cast-row">
            <label>Shorts Color</label>
            <div class="swatch-row">${makeSwatches('bottomColor', SE.BOTTOM_SWATCHES, member.bottomColor || '#284266')}</div>
          </div>

          <div class="cast-row">
            <label>Skin Tone</label>
            <div class="swatch-row">${makeSwatches('skin', SE.SKIN_SWATCHES, member.skin)}</div>
          </div>

          <div class="cast-row">
            <label>Facewear</label>
            <div class="cast-field-stack">
              <select class="cast-select" data-char="${idx}" data-field="accessory">${accOpts}</select>
              <input type="text" class="cast-custom-input" data-char="${idx}" data-custom-field="customFacewear" value="${escapeHtml(member.customFacewear || '')}" placeholder="Custom facewear (e.g. ski goggles &amp; beard, aviators, headphones)..." maxlength="60" />
            </div>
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
          state.plan.cast[idx].customVoice = '';
          const vInp = grid.querySelector(`[data-char="${idx}"][data-custom-field="customVoice"]`);
          if (vInp) vInp.value = '';
          const statusEl = grid.querySelector(`[data-voice-status="${idx}"]`);
          rerecordCharacterVoice(idx, sel.value, statusEl, sel);
          return;
        }
        state.plan.cast[idx][field] = sel.value;
        // Clear matching custom override so preset selector updates visibly right away
        const customMap = { hairStyle: 'customHair', outfit: 'customOutfit', bottoms: 'customBottoms', accessory: 'customFacewear' };
        const cField = customMap[field];
        if (cField) {
          state.plan.cast[idx][cField] = '';
          const cInp = grid.querySelector(`[data-char="${idx}"][data-custom-field="${cField}"]`);
          if (cInp) cInp.value = '';
        }
        drawAt(state.currentElapsed);
      });
    });

    grid.querySelectorAll('.cast-custom-input').forEach((inp) => {
      const idx = Number(inp.dataset.char);
      const cField = inp.dataset.customField;
      if (cField === 'customVoice') {
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            const btn = grid.querySelector(`.cast-apply-voice[data-char="${idx}"]`);
            if (btn) btn.click();
          }
        });
        return;
      }
      inp.addEventListener('input', () => {
        state.plan.cast[idx][cField] = inp.value;
        drawAt(state.currentElapsed);
      });
    });

    grid.querySelectorAll('.cast-apply-voice').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.char);
        const inp = grid.querySelector(`[data-char="${idx}"][data-custom-field="customVoice"]`);
        const desc = inp ? inp.value.trim() : '';
        if (!desc) return;
        const member = state.plan.cast[idx];
        member.customVoice = desc;
        const matched = matchCustomVoiceDescription(desc, member.gender);
        if (!matched) return;
        const sel = grid.querySelector(`.cast-select[data-char="${idx}"][data-field="voice"]`);
        if (sel) sel.value = matched;
        const statusEl = grid.querySelector(`[data-voice-status="${idx}"]`);
        rerecordCharacterVoice(idx, matched, statusEl, sel);
      });
    });

    grid.querySelectorAll('.swatch-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.char);
        const field = btn.dataset.swatchField;
        const hex = btn.dataset.hex;
        state.plan.cast[idx][field] = hex;
        btn.parentElement.querySelectorAll('.swatch-btn').forEach((b) => b.classList.toggle('active', b === btn));
        const picker = btn.parentElement.querySelector('.cast-color-input');
        if (picker) picker.value = hex;
        drawAt(state.currentElapsed);
      });
    });

    grid.querySelectorAll('.cast-color-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const idx = Number(inp.dataset.char);
        const field = inp.dataset.colorField;
        state.plan.cast[idx][field] = inp.value;
        inp.closest('.swatch-row').querySelectorAll('.swatch-btn').forEach((b) => b.classList.remove('active'));
        drawAt(state.currentElapsed);
      });
    });

    grid.querySelectorAll('[data-randomize]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.randomize);
        const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
        const m = state.plan.cast[idx];
        m.hairStyle = pick(SE.HAIR_STYLES).id;
        m.customHair = '';
        m.hair = pick(SE.HAIR_SWATCHES);
        m.outfit = pick(SE.OUTFIT_STYLES).id;
        m.customOutfit = '';
        m.shirt = pick(SE.OUTFIT_SWATCHES);
        m.bottoms = pick(SE.BOTTOM_STYLES).id;
        m.customBottoms = '';
        m.bottomColor = pick(SE.BOTTOM_SWATCHES);
        m.skin = pick(SE.SKIN_SWATCHES);
        m.accessory = pick(SE.ACCESSORIES).id;
        m.customFacewear = '';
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

    async function syncLocationChange(prevCustomBg, newSetting, newCustomBg) {
      if (!state.plan) return;
      const SE = QuickCreate.StoryEngine;
      const plan = state.plan;

      // 1. Sync the prompt textbox & plan.prompt immediately so it reflects the new location!
      const curPrompt = ($('promptInput') && $('promptInput').value) || plan.prompt || '';
      const updatedPrompt = SE.updatePromptLocation(curPrompt, newSetting, newCustomBg, prevCustomBg);
      if ($('promptInput')) $('promptInput').value = updatedPrompt;
      plan.prompt = updatedPrompt;

      // 1b. Auto-match character outfits, bottoms, hats & facewear to the new location (ski gear, beachwear, gym gear, etc.)!
      SE.applySettingWardrobe(plan.cast, newSetting, newCustomBg);
      renderCastCustomizer();

      // 2. Sync any old-location phrasing in the social caption & spoken script scenes!
      if (plan.caption) {
        plan.caption = SE.adaptTextForNewLocation(plan.caption, newSetting, newCustomBg, prevCustomBg);
      }

      const changedScenes = [];
      (plan.scenes || []).forEach((s) => {
        const adapted = SE.adaptTextForNewLocation(s.narration, newSetting, newCustomBg, prevCustomBg);
        if (adapted !== s.narration) {
          s.narration = adapted;
          changedScenes.push(s);
        }
      });

      refreshPlanUI();
      drawAt(state.currentElapsed);

      // 3. If any spoken line actually mentioned the old location (e.g. "on a ski mountain"), re-record just that line cleanly!
      if (changedScenes.length) {
        showToast(`Updating voice line for ${SE.getSettingPhrase(newSetting, newCustomBg)}...`);
        for (const scene of changedScenes) {
          if (state.plan !== plan) return;
          try {
            const audioBuf = await fetchSceneVoice(scene.narration, scene.voice || state.voice);
            if (state.plan !== plan) return;
            scene.audioBuffer = audioBuf;
            scene.lipEnvelope = QuickCreate.CharacterEngine.buildLipSyncEnvelope(audioBuf);
            const tailPad = scene.isCta ? 0.42 : (plan.isDialogue ? 0.14 : 0.22);
            scene.actualDuration = Number(Math.max(0.7, QuickCreate.AudioMixer.getPlayedDuration(audioBuf) + tailPad).toFixed(2));
          } catch {
            // keep existing audio if offline
          }
        }
        if (state.plan === plan) {
          refreshPlanUI();
          drawAt(state.currentElapsed);
          if (state.playing) startPlayback(false);
        }
      }
    }

    $('settingPicker').addEventListener('change', (e) => {
      if (!state.plan) return;
      const prevCustomBg = state.plan.customBackground || '';
      state.plan.setting = e.target.value;
      if (state.plan.setting !== 'custom') {
        state.plan.customBackground = '';
      } else if ($('customBgInput') && $('customBgInput').value.trim()) {
        state.plan.customBackground = $('customBgInput').value.trim();
      }
      const phrase = QuickCreate.StoryEngine.getSettingPhrase(state.plan.setting, state.plan.customBackground);
      showToast(`Scene & prompt updated to "${phrase}"!`);
      syncLocationChange(prevCustomBg, state.plan.setting, state.plan.customBackground);
    });

    if ($('musicPicker')) {
      $('musicPicker').addEventListener('change', (e) => {
        if (!state.plan) return;
        state.plan.musicVibe = e.target.value;
        const opt = e.target.options[e.target.selectedIndex];
        showToast(`Music changed to ${opt ? opt.textContent.replace(/^Beat:\s*/i, '') : e.target.value}`);
        if (state.playing) {
          startPlayback(false);
        }
      });
    }

    function handleApplyCustomBg() {
      if (!state.plan || !$('customBgInput')) return;
      const q = $('customBgInput').value.trim();
      if (!q) {
        showToast('Type any scene first (e.g. ski gondola, inside a car).');
        $('customBgInput').focus();
        return;
      }
      const prevCustomBg = state.plan.customBackground || '';
      applyCustomBackgroundToPlan(state.plan, q);
      const phrase = QuickCreate.StoryEngine.getSettingPhrase('custom', q);
      showToast(`Scene & prompt updated to "${phrase}"!`);
      syncLocationChange(prevCustomBg, 'custom', q);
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

    if ($('billingBtn')) $('billingBtn').addEventListener('click', () => openBillingModal());
    if ($('closeBillingBtn')) $('closeBillingBtn').addEventListener('click', closeBillingModal);
    if ($('billingOverlay')) {
      $('billingOverlay').addEventListener('click', (e) => {
        if (e.target === $('billingOverlay')) closeBillingModal();
      });
    }
    if ($('buySingleAdBtn')) {
      $('buySingleAdBtn').addEventListener('click', (e) => startStripeCheckout('single', e.currentTarget));
    }
    if ($('buyProSubBtn')) {
      $('buyProSubBtn').addEventListener('click', (e) => startStripeCheckout('pro', e.currentTarget));
    }
    if ($('restorePurchaseBtn')) {
      $('restorePurchaseBtn').addEventListener('click', () => restoreStripePro());
    }
    if ($('restoreEmailInput')) {
      $('restoreEmailInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          restoreStripePro();
        }
      });
    }
    if ($('manageSubBtn')) {
      $('manageSubBtn').addEventListener('click', (e) => openStripeCustomerPortal(e.currentTarget));
    }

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
    updateBillingUI();
    ownerStatusPromise = checkOwnerCookieStatus();
    handleStripeReturn();
    const b = loadBillingState();
    if (b.customerEmail && b.proActiveUntil > 0 && b.proActiveUntil < Date.now() + 3 * 24 * 60 * 60 * 1000) {
      restoreStripePro(b.customerEmail, true);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
