/**
 * Vercel Serverless Function for Quick Create — BeatAPI (Meta Muse Video 2)
 *
 * Endpoints:
 *   GET  /api/quick-create?action=config      -> checks whether server BEATAPI_API_KEY is configured
 *   POST /api/quick-create                    -> creates a BeatAPI muse-video-2 video generation task
 *   GET  /api/quick-create?taskId=<id>        -> polls BeatAPI task status & returns MP4 URL when succeeded
 *   GET  /api/quick-create?download=<taskId>  -> proxies completed MP4 as an attachment download
 */

import crypto from "crypto";

const BEATAPI_BASE = "https://api.beatapi.io";
const MODEL_ID = "muse-video-2";
const VALID_RATIOS = new Set(["9:16", "1:1", "16:9"]);
const VALID_DURATIONS = new Set([5, 8, 10, 12, 15, 20]);

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

function resolveApiKey(request) {
  const headerKey = (request.headers.get("x-beatapi-key") || "").trim();
  const envKey = (process.env.BEATAPI_API_KEY || process.env.BEAT_API_KEY || "").trim();
  return headerKey || envKey;
}

function buildPeopleAdPrompt(rawPrompt) {
  const clean = String(rawPrompt || "").replace(/\s+/g, " ").trim();
  const mentionsPeople = /\b(person|people|woman|man|customer|barista|founder|owner|chef|trainer|friends|couple|family|actor|spokesperson|smiling|talking|holding|walking)\b/i.test(clean);

  if (mentionsPeople) {
    return `${clean}. Shot as an authentic, high-production social media commercial with realistic human expressions, natural lighting, smooth cinematic camera movement, and synchronized natural speech and ambient audio.`;
  }

  return `A lively, authentic social media commercial video featuring real, expressive people genuinely experiencing and enthusiastically showcasing: ${clean}. Filmed with warm natural lighting, crisp cinematic camera movement, realistic human interactions, natural spoken dialogue, and realistic ambient sound.`;
}

function extractTaskData(json) {
  const d = json && json.data ? json.data : json || {};
  const mediaList = d.output && Array.isArray(d.output.media) ? d.output.media : [];
  const videoEntry = mediaList.find((m) => m && m.url && (!m.type || m.type === "video")) || mediaList[0];
  const videoUrl = (videoEntry && videoEntry.url) || (d.output && d.output.url) || d.video_url || null;

  return {
    taskId: d.id || d.task_id || null,
    status: String(d.status || "queued").toLowerCase(),
    pollAfterSeconds: Math.max(3, Math.min(15, Number(d.poll_after_seconds) || 6)),
    videoUrl,
    error: d.error_message || d.error || null,
    errorCode: d.error_code || null,
    creditsCharged: d.usage ? d.usage.credits_charged : null,
    model: d.model || MODEL_ID,
  };
}

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const action = url.searchParams.get("action");
    const taskId = (url.searchParams.get("taskId") || "").trim();
    const downloadTaskId = (url.searchParams.get("download") || "").trim();

    if (action === "config") {
      return jsonResponse({
        serverKeyConfigured: Boolean((process.env.BEATAPI_API_KEY || process.env.BEAT_API_KEY || "").trim()),
        model: MODEL_ID,
        provider: "BeatAPI",
      });
    }

    const apiKey = resolveApiKey(request);
    if (!apiKey) {
      return jsonResponse({ error: "BeatAPI key is not configured.", code: "MISSING_API_KEY" }, 401);
    }

    // Download MP4 proxy by verified taskId (avoids SSRF and cross-origin download blocks)
    if (downloadTaskId) {
      if (!/^[a-zA-Z0-9_-]{3,128}$/.test(downloadTaskId)) {
        return jsonResponse({ error: "Invalid task ID" }, 400);
      }
      const statusRes = await fetch(`${BEATAPI_BASE}/v1/tasks/${encodeURIComponent(downloadTaskId)}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (!statusRes.ok) {
        return jsonResponse({ error: `Unable to look up task (${statusRes.status})` }, statusRes.status);
      }
      const task = extractTaskData(await statusRes.json());
      if (!task.videoUrl) {
        return jsonResponse({ error: "Video is not ready for download yet." }, 404);
      }

      const parsed = new URL(task.videoUrl);
      if (parsed.protocol !== "https:") {
        return jsonResponse({ error: "Invalid video URL protocol" }, 400);
      }

      const mediaRes = await fetch(task.videoUrl);
      if (!mediaRes.ok || !mediaRes.body) {
        return jsonResponse({ error: "Failed to fetch generated video file." }, 502);
      }

      return new Response(mediaRes.body, {
        status: 200,
        headers: {
          "Content-Type": mediaRes.headers.get("content-type") || "video/mp4",
          "Content-Disposition": `attachment; filename="quick-create-${downloadTaskId}.mp4"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (!taskId) {
      return jsonResponse({ error: "Missing taskId query parameter" }, 400);
    }
    if (!/^[a-zA-Z0-9_-]{3,128}$/.test(taskId)) {
      return jsonResponse({ error: "Invalid taskId format" }, 400);
    }

    const pollRes = await fetch(`${BEATAPI_BASE}/v1/tasks/${encodeURIComponent(taskId)}`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
    });

    const rawText = await pollRes.text();
    let parsed = {};
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { error_message: rawText.slice(0, 240) };
    }

    if (!pollRes.ok) {
      console.error("[quick-create poll error]", pollRes.status, rawText.slice(0, 300));
      return jsonResponse(
        {
          error: parsed.error_message || parsed.message || (parsed.error && parsed.error.message) || `BeatAPI error (${pollRes.status})`,
          status: "failed",
        },
        pollRes.status
      );
    }

    return jsonResponse(extractTaskData(parsed), 200);
  } catch (err) {
    console.error("[quick-create GET error]", err);
    return jsonResponse({ error: err.message || "Unexpected server error" }, 500);
  }
}

export async function POST(request) {
  try {
    const apiKey = resolveApiKey(request);
    if (!apiKey) {
      return jsonResponse(
        {
          error: "Add your BeatAPI key to generate Muse Video 2 ads (or set BEATAPI_API_KEY in Vercel).",
          code: "MISSING_API_KEY",
        },
        401
      );
    }

    const body = await request.json().catch(() => null);
    const rawPrompt = body && typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!rawPrompt || rawPrompt.length < 4) {
      return jsonResponse({ error: "Please enter a prompt describing the video ad you want to create." }, 400);
    }
    if (rawPrompt.length > 1500) {
      return jsonResponse({ error: "Prompt is too long (max 1500 characters)." }, 400);
    }

    const aspectRatio = body && VALID_RATIOS.has(body.aspectRatio) ? body.aspectRatio : "9:16";
    const requestedDur = Number(body && body.duration);
    const duration = VALID_DURATIONS.has(requestedDur) ? requestedDur : 10;

    const enhancedPrompt = buildPeopleAdPrompt(rawPrompt);
    const idempotencyKey = crypto.randomUUID();

    const createRes = await fetch(`${BEATAPI_BASE}/v1/videos/tasks`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        model: MODEL_ID,
        prompt: enhancedPrompt,
        duration,
        aspect_ratio: aspectRatio,
        resolution: "720p",
        generate_audio: true,
        audio_prompt: "Natural spoken human dialogue, authentic real-world ambient sounds, and subtle upbeat modern commercial background music.",
      }),
    });

    const rawText = await createRes.text();
    let parsed = {};
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { error_message: rawText.slice(0, 240) };
    }

    if (!createRes.ok) {
      console.error("[quick-create POST error]", createRes.status, rawText.slice(0, 300));
      return jsonResponse(
        {
          error: parsed.error_message || parsed.message || (parsed.error && parsed.error.message) || `BeatAPI request failed (${createRes.status})`,
          code: createRes.status === 401 ? "INVALID_API_KEY" : "BEATAPI_ERROR",
        },
        createRes.status
      );
    }

    const task = extractTaskData(parsed);
    return jsonResponse(
      {
        ...task,
        prompt: rawPrompt,
        enhancedPrompt,
        aspectRatio,
        duration,
      },
      200
    );
  } catch (err) {
    console.error("[quick-create POST error]", err);
    return jsonResponse({ error: err.message || "Failed to start video generation" }, 500);
  }
}
