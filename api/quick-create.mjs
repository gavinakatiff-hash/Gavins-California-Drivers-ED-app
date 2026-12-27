/**
 * Vercel Serverless Function for Quick Create
 *
 * Default Free Model (Zero API Key):
 *   - Lightricks LTX-2.5 (free public ZeroGPU Space with native audio + realistic people)
 *   - Automatic fallback to Lightricks LTX-2.3 if LTX-2.5 is busy
 *
 * Optional Pro Model (switchable anytime):
 *   - BeatAPI Meta Muse Video 2 (requires BEATAPI_API_KEY env var or x-beatapi-key header)
 *
 * Endpoints:
 *   GET  /api/quick-create?action=config
 *   POST /api/quick-create                       -> starts video generation job
 *   GET  /api/quick-create?provider=...&taskId=  -> waits/polls for completed MP4 URL
 *   GET  /api/quick-create?downloadUrl=...       -> streams allowlisted HF Space MP4 as attachment
 *   GET  /api/quick-create?download=<taskId>     -> streams BeatAPI MP4 as attachment
 */

import crypto from "crypto";

export const maxDuration = 300;

const LTX25_BASE = "https://lightricks-ltx-2-5.hf.space";
const LTX23_BASE = "https://lightricks-ltx-2-3.hf.space";
const BEATAPI_BASE = "https://api.beatapi.io";

const ALLOWED_MP4_HOSTS = new Set([
  "lightricks-ltx-2-5.hf.space",
  "lightricks-ltx-2-3.hf.space",
]);

const RATIO_DIMS = {
  "9:16": { width: 512, height: 896 },
  "1:1": { width: 640, height: 640 },
  "16:9": { width: 896, height: 512 },
};

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

function resolveBeatApiKey(request) {
  const headerKey = (request.headers.get("x-beatapi-key") || "").trim();
  const envKey = (process.env.BEATAPI_API_KEY || process.env.BEAT_API_KEY || "").trim();
  return headerKey || envKey;
}

function resolveHfToken() {
  return (process.env.HF_TOKEN || process.env.HUGGINGFACE_TOKEN || "").trim();
}

function buildPeopleAdPrompt(rawPrompt) {
  const clean = String(rawPrompt || "").replace(/\s+/g, " ").trim();
  const mentionsPeople = /\b(person|people|woman|man|customer|barista|founder|owner|chef|trainer|friends|couple|family|actor|spokesperson|smiling|talking|holding|walking)\b/i.test(clean);

  if (mentionsPeople) {
    return `${clean}. Shot as an authentic, high-production social media commercial with realistic human expressions, natural lighting, smooth cinematic camera movement, and synchronized natural speech and ambient audio.`;
  }

  return `A lively, authentic social media commercial video featuring real, expressive people genuinely experiencing and enthusiastically showcasing: ${clean}. Filmed with warm natural lighting, crisp cinematic camera movement, realistic human interactions, natural spoken dialogue, and realistic ambient sound.`;
}

function hfHeaders(includeJson) {
  const headers = { Accept: "application/json" };
  if (includeJson) headers["Content-Type"] = "application/json";
  const token = resolveHfToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function startLtx25(prompt, aspectRatio, duration) {
  const dims = RATIO_DIMS[aspectRatio] || RATIO_DIMS["9:16"];
  // LTX-2.5 slider strictly allows 1.0 to 5.0 in 0.5 increments
  const clamped = Math.max(2, Math.min(5, Number(duration) || 4));
  const dur = Math.round(clamped * 2) / 2;

  const res = await fetch(`${LTX25_BASE}/gradio_api/call/run`, {
    method: "POST",
    headers: hfHeaders(true),
    body: JSON.stringify({
      data: [
        prompt,
        null,
        dims.height,
        dims.width,
        dur,
        42,
        "conv",
        false,
        true,
        true,
      ],
    }),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`LTX-2.5 queue error (${res.status}): ${txt.slice(0, 160)}`);
  }

  const data = await res.json();
  if (!data || !data.event_id) {
    throw new Error("LTX-2.5 did not return an event ID.");
  }

  return {
    provider: "ltx-2.5",
    model: "LTX-2.5 (Free)",
    taskId: data.event_id,
    status: "queued",
    pollAfterSeconds: 2,
  };
}

async function startLtx23(prompt, aspectRatio, duration) {
  const dims = RATIO_DIMS[aspectRatio] || RATIO_DIMS["9:16"];
  const dur = Math.max(2, Math.min(5, Number(duration) || 3));

  const res = await fetch(`${LTX23_BASE}/gradio_api/call/generate_video`, {
    method: "POST",
    headers: hfHeaders(true),
    body: JSON.stringify({
      data: [
        null,
        prompt,
        dur,
        true,
        10,
        true,
        dims.height,
        dims.width,
      ],
    }),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`LTX-2.3 queue error (${res.status}): ${txt.slice(0, 160)}`);
  }

  const data = await res.json();
  if (!data || !data.event_id) {
    throw new Error("LTX-2.3 did not return an event ID.");
  }

  return {
    provider: "ltx-2.3",
    model: "LTX-2.3 (Free)",
    taskId: data.event_id,
    status: "queued",
    pollAfterSeconds: 2,
  };
}

async function readGradioSseResult(baseUrl, endpointPath, eventId) {
  const sseUrl = `${baseUrl}/gradio_api/call/${endpointPath}/${encodeURIComponent(eventId)}`;
  const res = await fetch(sseUrl, {
    headers: hfHeaders(false),
  });

  if (!res.ok || !res.body) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Free GPU worker error (${res.status}): ${txt.slice(0, 180)}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let currentEvent = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (line.startsWith("event:")) {
        currentEvent = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        const rawData = line.slice(5).trim();
        if (currentEvent === "complete") {
          let parsed = null;
          try {
            parsed = JSON.parse(rawData);
          } catch {
            parsed = null;
          }
          const first = Array.isArray(parsed) ? parsed[0] : parsed;
          const videoObj = first && first.video ? first.video : first;
          const videoUrl =
            (videoObj && videoObj.url) ||
            (videoObj && videoObj.path ? `${baseUrl}/gradio_api/file=${videoObj.path}` : null);
          if (!videoUrl) {
            throw new Error("Model finished but did not return a video URL.");
          }
          return {
            status: "succeeded",
            videoUrl,
          };
        }
        if (currentEvent === "error") {
          let errMsg = "Free GPU worker was busy — please try again in a moment.";
          try {
            const parsed = JSON.parse(rawData);
            if (typeof parsed === "string" && parsed) errMsg = parsed;
            else if (parsed && parsed.error) errMsg = String(parsed.error);
            else if (parsed && parsed.message) errMsg = String(parsed.message);
          } catch {
            if (rawData && rawData !== "null") errMsg = rawData;
          }
          return {
            status: "failed",
            error: errMsg,
          };
        }
      }
    }
  }

  return {
    status: "failed",
    error: "Connection to free video worker closed before completion. Try again!",
  };
}

function extractBeatApiTask(json) {
  const d = json && json.data ? json.data : json || {};
  const mediaList = d.output && Array.isArray(d.output.media) ? d.output.media : [];
  const videoEntry = mediaList.find((m) => m && m.url && (!m.type || m.type === "video")) || mediaList[0];
  const videoUrl = (videoEntry && videoEntry.url) || (d.output && d.output.url) || d.video_url || null;

  return {
    provider: "beatapi",
    model: d.model || "muse-video-2",
    taskId: d.id || d.task_id || null,
    status: String(d.status || "queued").toLowerCase(),
    pollAfterSeconds: Math.max(3, Math.min(15, Number(d.poll_after_seconds) || 6)),
    videoUrl,
    error: d.error_message || d.error || null,
  };
}

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const action = url.searchParams.get("action");
    const provider = (url.searchParams.get("provider") || "ltx-2.5").trim();
    const taskId = (url.searchParams.get("taskId") || "").trim();
    const downloadUrl = (url.searchParams.get("downloadUrl") || "").trim();
    const downloadTaskId = (url.searchParams.get("download") || "").trim();

    if (action === "config") {
      return jsonResponse({
        defaultProvider: "ltx-2.5",
        defaultModelLabel: "LTX-2.5 (Free)",
        beatApiServerKeyConfigured: Boolean((process.env.BEATAPI_API_KEY || process.env.BEAT_API_KEY || "").trim()),
      });
    }

    // Safe MP4 attachment download proxy for allowlisted HF Space URLs
    if (downloadUrl) {
      let parsed;
      try {
        parsed = new URL(downloadUrl);
      } catch {
        return jsonResponse({ error: "Invalid download URL" }, 400);
      }
      if (
        parsed.protocol !== "https:" ||
        !ALLOWED_MP4_HOSTS.has(parsed.hostname) ||
        !parsed.pathname.startsWith("/gradio_api/file=")
      ) {
        return jsonResponse({ error: "Download host not allowed" }, 403);
      }
      const mediaRes = await fetch(downloadUrl);
      if (!mediaRes.ok || !mediaRes.body) {
        return jsonResponse({ error: "Could not fetch generated video file." }, 502);
      }
      return new Response(mediaRes.body, {
        status: 200,
        headers: {
          "Content-Type": "video/mp4",
          "Content-Disposition": `attachment; filename="quick-create-video.mp4"`,
          "Cache-Control": "no-store",
        },
      });
    }

    // BeatAPI MP4 download proxy by taskId
    if (downloadTaskId) {
      const apiKey = resolveBeatApiKey(request);
      if (!apiKey) return jsonResponse({ error: "BeatAPI key missing" }, 401);
      if (!/^[a-zA-Z0-9_-]{3,128}$/.test(downloadTaskId)) {
        return jsonResponse({ error: "Invalid task ID" }, 400);
      }
      const statusRes = await fetch(`${BEATAPI_BASE}/v1/tasks/${encodeURIComponent(downloadTaskId)}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (!statusRes.ok) return jsonResponse({ error: "Unable to locate BeatAPI task" }, statusRes.status);
      const task = extractBeatApiTask(await statusRes.json());
      if (!task.videoUrl) return jsonResponse({ error: "Video not ready yet" }, 404);
      const mediaRes = await fetch(task.videoUrl);
      if (!mediaRes.ok || !mediaRes.body) return jsonResponse({ error: "Failed to fetch MP4" }, 502);
      return new Response(mediaRes.body, {
        status: 200,
        headers: {
          "Content-Type": "video/mp4",
          "Content-Disposition": `attachment; filename="quick-create-${downloadTaskId}.mp4"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (!taskId || !/^[a-zA-Z0-9_-]{3,128}$/.test(taskId)) {
      return jsonResponse({ error: "Missing or invalid taskId" }, 400);
    }

    // Wait for Free LTX-2.5 or LTX-2.3 SSE completion
    if (provider === "ltx-2.5") {
      const result = await readGradioSseResult(LTX25_BASE, "run", taskId);
      return jsonResponse({ taskId, provider: "ltx-2.5", model: "LTX-2.5 (Free)", ...result }, 200);
    }

    if (provider === "ltx-2.3") {
      const result = await readGradioSseResult(LTX23_BASE, "generate_video", taskId);
      return jsonResponse({ taskId, provider: "ltx-2.3", model: "LTX-2.3 (Free)", ...result }, 200);
    }

    // Poll BeatAPI Muse Video 2
    const apiKey = resolveBeatApiKey(request);
    if (!apiKey) {
      return jsonResponse({ error: "BeatAPI key required for Muse Video 2.", code: "MISSING_API_KEY" }, 401);
    }
    const pollRes = await fetch(`${BEATAPI_BASE}/v1/tasks/${encodeURIComponent(taskId)}`, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
    });
    const parsed = await pollRes.json().catch(() => ({}));
    if (!pollRes.ok) {
      return jsonResponse(
        { error: parsed.error_message || parsed.message || `BeatAPI error (${pollRes.status})`, status: "failed" },
        pollRes.status
      );
    }
    return jsonResponse(extractBeatApiTask(parsed), 200);
  } catch (err) {
    console.error("[quick-create GET error]", err);
    return jsonResponse({ error: err.message || "Unexpected server error", status: "failed" }, 500);
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const rawPrompt = body && typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!rawPrompt || rawPrompt.length < 4) {
      return jsonResponse({ error: "Please enter a prompt describing the video ad you want to create." }, 400);
    }
    if (rawPrompt.length > 1500) {
      return jsonResponse({ error: "Prompt is too long (max 1500 characters)." }, 400);
    }

    const aspectRatio = body && RATIO_DIMS[body.aspectRatio] ? body.aspectRatio : "9:16";
    const requestedDur = Number(body && body.duration) || 4;
    const provider = body && (body.provider === "beatapi" || body.provider === "ltx-2.3") ? body.provider : "ltx-2.5";
    const enhancedPrompt = buildPeopleAdPrompt(rawPrompt);

    // Optional BeatAPI Muse Video 2 route
    if (provider === "beatapi") {
      const apiKey = resolveBeatApiKey(request);
      if (!apiKey) {
        return jsonResponse(
          { error: "Add your BeatAPI key in Model Settings (or switch back to Free LTX-2.5).", code: "MISSING_API_KEY" },
          401
        );
      }
      const beatDur = Math.max(5, Math.min(15, requestedDur));
      const createRes = await fetch(`${BEATAPI_BASE}/v1/videos/tasks`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          model: "muse-video-2",
          prompt: enhancedPrompt,
          duration: beatDur,
          aspect_ratio: aspectRatio,
          resolution: "720p",
          generate_audio: true,
          audio_prompt: "Natural spoken human dialogue, authentic real-world ambient sounds, and subtle upbeat modern commercial background music.",
        }),
      });
      const parsed = await createRes.json().catch(() => ({}));
      if (!createRes.ok) {
        return jsonResponse(
          {
            error: parsed.error_message || parsed.message || `BeatAPI request failed (${createRes.status})`,
            code: createRes.status === 401 ? "INVALID_API_KEY" : "BEATAPI_ERROR",
          },
          createRes.status
        );
      }
      return jsonResponse({ ...extractBeatApiTask(parsed), prompt: rawPrompt, aspectRatio, duration: beatDur }, 200);
    }

    const freeDur = Math.max(2, Math.min(5, requestedDur));
    if (provider === "ltx-2.3") {
      const task = await startLtx23(enhancedPrompt, aspectRatio, Math.min(4, freeDur));
      return jsonResponse({ ...task, prompt: rawPrompt, aspectRatio, duration: Math.min(4, freeDur) }, 200);
    }

    // Default: Free LTX-2.5 with automatic fallback to Free LTX-2.3
    try {
      const task = await startLtx25(enhancedPrompt, aspectRatio, freeDur);
      return jsonResponse({ ...task, prompt: rawPrompt, aspectRatio, duration: freeDur }, 200);
    } catch (ltx25Err) {
      console.error("[LTX-2.5 start failed, trying LTX-2.3 fallback]", ltx25Err.message);
      const fallbackTask = await startLtx23(enhancedPrompt, aspectRatio, Math.min(4, freeDur));
      return jsonResponse({ ...fallbackTask, prompt: rawPrompt, aspectRatio, duration: Math.min(4, freeDur) }, 200);
    }
  } catch (err) {
    console.error("[quick-create POST error]", err);
    return jsonResponse({ error: err.message || "Failed to start video generation" }, 500);
  }
}
