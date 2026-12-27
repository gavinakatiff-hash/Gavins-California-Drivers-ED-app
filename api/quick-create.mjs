/**
 * Vercel Serverless Function for Quick Create
 *
 * Free Commercial Video Pipeline (Zero API Key):
 *   - action=tts    -> Microsoft Neural English TTS (en-US-AvaNeural / en-US-AndrewNeural) via Edge-TTS Space
 *   - action=image  -> Photorealistic real-people commercial photography via FLUX.1-schnell
 *                      with automatic Z-Image-Turbo & Openverse commercial photo fallback
 *   - action=media  -> Same-origin proxy for allowlisted HF Space / Openverse assets (prevents canvas tainting)
 *
 * Optional Pro Model:
 *   - provider=beatapi -> BeatAPI Meta Muse Video 2 (when user supplies BeatAPI key or BEATAPI_API_KEY env var)
 */

import crypto from "crypto";

export const maxDuration = 120;

const EDGE_TTS_BASE = "https://innoai-edge-tts-text-to-speech.hf.space";
const FLUX_BASE = "https://black-forest-labs-flux-1-schnell.hf.space";
const ZIMAGE_BASE = "https://mrfakename-z-image-turbo.hf.space";
const POLLINATIONS_TEXT_URL = "https://text.pollinations.ai/openai";
const BEATAPI_BASE = "https://api.beatapi.io";

const ALLOWED_VOICES = {
  ava: "en-US-AvaNeural - en-US (Female)",
  andrew: "en-US-AndrewNeural - en-US (Male)",
  emma: "en-US-EmmaNeural - en-US (Female)",
  brian: "en-US-BrianNeural - en-US (Male)",
};

const RATIO_DIMS = {
  "9:16": { width: 576, height: 1024 },
  "1:1": { width: 768, height: 768 },
  "16:9": { width: 1024, height: 576 },
};

const ALLOWED_MEDIA_HOSTS = new Set([
  "innoai-edge-tts-text-to-speech.hf.space",
  "black-forest-labs-flux-1-schnell.hf.space",
  "mrfakename-z-image-turbo.hf.space",
  "tongyi-mai-z-image-turbo.hf.space",
  "api.openverse.org",
]);

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

function hfHeaders(includeJson) {
  const headers = { Accept: "application/json" };
  if (includeJson) headers["Content-Type"] = "application/json";
  const token = (process.env.HF_TOKEN || process.env.HUGGINGFACE_TOKEN || "").trim();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function resolveBeatApiKey(request) {
  const headerKey = (request.headers.get("x-beatapi-key") || "").trim();
  const envKey = (process.env.BEATAPI_API_KEY || process.env.BEAT_API_KEY || "").trim();
  return headerKey || envKey;
}

async function callGradioEndpoint(baseUrl, ep, dataArray, timeoutMs = 45000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const startRes = await fetch(`${baseUrl}/gradio_api/call/${ep}`, {
      method: "POST",
      headers: hfHeaders(true),
      body: JSON.stringify({ data: dataArray }),
      signal: controller.signal,
    });
    if (!startRes.ok) {
      throw new Error(`Queue error ${startRes.status}`);
    }
    const startJson = await startRes.json();
    const eventId = startJson && startJson.event_id;
    if (!eventId) throw new Error("No event_id returned");

    const sseRes = await fetch(`${baseUrl}/gradio_api/call/${ep}/${encodeURIComponent(eventId)}`, {
      headers: hfHeaders(false),
      signal: controller.signal,
    });
    if (!sseRes.ok || !sseRes.body) {
      throw new Error(`Stream error ${sseRes.status}`);
    }

    const reader = sseRes.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    let evt = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop() || "";

      for (const raw of lines) {
        const line = raw.trim();
        if (line.startsWith("event:")) {
          evt = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          const payload = line.slice(5).trim();
          if (evt === "complete") {
            return JSON.parse(payload);
          }
          if (evt === "error") {
            let msg = "Worker error";
            try {
              const p = JSON.parse(payload);
              msg = (p && (p.error || p.message)) || (typeof p === "string" ? p : msg);
            } catch {
              if (payload && payload !== "null") msg = payload;
            }
            throw new Error(String(msg));
          }
        }
      }
    }
    throw new Error("Stream closed without result");
  } finally {
    clearTimeout(timer);
  }
}

async function fetchOpenverseFallbackImage(keywords) {
  const cleanQ = String(keywords || "happy business customer")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 3)
    .join(" ");

  const queries = [cleanQ, cleanQ.split(" ").slice(0, 2).join(" "), "happy people business"].filter(Boolean);
  for (const q of queries) {
    try {
      const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=6&license_type=commercial`;
      const res = await fetch(url, { headers: { "User-Agent": "QuickCreate/2.0" } });
      if (!res.ok) continue;
      const json = await res.json();
      const results = Array.isArray(json && json.results) ? json.results : [];
      for (const item of results) {
        const imgUrl = item.thumbnail || item.url;
        if (!imgUrl || !imgUrl.startsWith("https://")) continue;
        const imgRes = await fetch(imgUrl, { headers: { "User-Agent": "QuickCreate/2.0" } });
        const ct = imgRes.headers.get("content-type") || "";
        if (imgRes.ok && ct.startsWith("image/") && imgRes.body) {
          return { response: imgRes, contentType: ct, source: "openverse" };
        }
      }
    } catch {
      // try next query
    }
  }
  return null;
}

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const action = url.searchParams.get("action") || "";

    if (action === "config") {
      return jsonResponse({
        mode: "free-commercial",
        voiceEngine: "Microsoft Neural English (Edge-TTS)",
        visualEngine: "FLUX.1-schnell + Real Photo Fallback",
        beatApiServerKeyConfigured: Boolean((process.env.BEATAPI_API_KEY || process.env.BEAT_API_KEY || "").trim()),
      });
    }

    // Same-origin media proxy for allowlisted HF Space assets (prevents tainted canvas)
    if (action === "media") {
      const target = (url.searchParams.get("url") || "").trim();
      let parsed;
      try {
        parsed = new URL(target);
      } catch {
        return jsonResponse({ error: "Invalid url" }, 400);
      }
      if (parsed.protocol !== "https:" || !ALLOWED_MEDIA_HOSTS.has(parsed.hostname)) {
        return jsonResponse({ error: "Host not allowed" }, 403);
      }
      const upstream = await fetch(target, { headers: { "User-Agent": "QuickCreate/2.0" } });
      if (!upstream.ok || !upstream.body) {
        return jsonResponse({ error: "Failed to fetch media" }, 502);
      }
      return new Response(upstream.body, {
        status: 200,
        headers: {
          "Content-Type": upstream.headers.get("content-type") || "application/octet-stream",
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    // BeatAPI Muse 2 task poll (optional pro mode)
    const taskId = (url.searchParams.get("taskId") || "").trim();
    if (taskId) {
      const apiKey = resolveBeatApiKey(request);
      if (!apiKey) return jsonResponse({ error: "BeatAPI key required." }, 401);
      const pollRes = await fetch(`${BEATAPI_BASE}/v1/tasks/${encodeURIComponent(taskId)}`, {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
      });
      const parsed = await pollRes.json().catch(() => ({}));
      if (!pollRes.ok) {
        return jsonResponse({ error: parsed.error_message || `BeatAPI error (${pollRes.status})`, status: "failed" }, pollRes.status);
      }
      const d = parsed.data || parsed;
      const media = d.output && Array.isArray(d.output.media) ? d.output.media : [];
      const videoUrl = (media[0] && media[0].url) || (d.output && d.output.url) || null;
      return jsonResponse({
        taskId: d.id || taskId,
        status: String(d.status || "queued").toLowerCase(),
        pollAfterSeconds: Number(d.poll_after_seconds) || 6,
        videoUrl,
        error: d.error_message || null,
      });
    }

    return jsonResponse({ error: "Unsupported GET action" }, 400);
  } catch (err) {
    console.error("[quick-create GET error]", err);
    return jsonResponse({ error: err.message || "Server error" }, 500);
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) return jsonResponse({ error: "Invalid JSON body" }, 400);

    const action = body.action || "";

    // 0. FREE AI COMMERCIAL DIRECTOR (Reads the user's exact prompt & writes a fresh, literal, on-prompt script + shot list!)
    if (action === "script") {
      const prompt = String(body.prompt || "").trim().slice(0, 1500);
      if (!prompt) return jsonResponse({ error: "Missing prompt" }, 400);
      const durationSec = [10, 30, 60].includes(Number(body.durationSec)) ? Number(body.durationSec) : 10;
      const defaultVoice = ALLOWED_VOICES[String(body.voice || "ava").toLowerCase()] ? String(body.voice).toLowerCase() : "ava";
      const aspectRatio = RATIO_DIMS[body.aspectRatio] ? body.aspectRatio : "9:16";

      const sceneCount = durationSec === 10 ? 3 : durationSec === 30 ? 6 : 9;
      const wordTarget = durationSec === 10 ? "22-28" : durationSec === 30 ? "68-82" : "135-155";
      const perSceneSec = Number((durationSec / sceneCount).toFixed(1));
      const seed = Number(body.seed) || Math.floor(Math.random() * 999999);

      const creativeAngles = [
        "Start mid-conversation with a genuinely curious question about how the product works.",
        "Start with one person amazed at a real result they just saw on the spot.",
        "Start with a relatable everyday frustration that the product solves right in front of them.",
        "Start with playful skepticism that immediately flips into excitement once they hear what it does.",
        "Start with a candid, unscripted-feeling friend-to-friend recommendation."
      ];
      const angleHint = creativeAngles[seed % creativeAngles.length];

      const systemPrompt = [
        "You are an elite commercial film director and dialogue writer.",
        "Turn the user's prompt into a fresh, natural, 100% prompt-faithful English video ad storyboard in STRICT JSON (no markdown fences).",
        "",
        "STRICT RULES:",
        "1. NEVER read, echo, or quote the user's meta-prompt instructions aloud (NEVER say 'a scene with two people talking' or copy the prompt text verbatim into narration). Rewrite everything into natural spoken human speech!",
        "2. CLEARLY EXPLAIN WHAT THE APP/PRODUCT/BUSINESS ACTUALLY DOES in plain, concrete, compelling everyday speech so a stranger immediately understands how it works and why it's useful.",
        "3. CREATIVE VARIETY: " + angleHint + " NEVER use cliché hooks like 'Looking for something better?', 'Stop scrolling!', 'Have you tried X yet?', or 'No gimmicks, no compromises'.",
        "4. MULTI-PERSON DIALOGUE: If the prompt mentions 2 people / 2 ppl / two friends / 2 guys / 2 girls / coworkers / talking / chatting / conversation / interview / skit, set isDialogue=true and write a REAL back-and-forth conversation alternating between two characters! Match voice gender accurately: use 'ava' and 'emma' for female speakers, 'andrew' and 'brian' for male speakers (e.g., two guys -> 'andrew' & 'brian'; two women -> 'ava' & 'emma'; mixed -> 'ava' & 'andrew'). Invent fresh natural names each time.",
        "5. LITERAL VISUAL CONTINUITY: Define consistent visual appearance (age, clothing, hair) for the exact people and setting requested in the prompt, and repeat those exact details in every scene's imagePrompt across varied camera angles (two-shot, over-the-shoulder, reaction close-up, looking at phone/product together). End every imagePrompt with ', candid 35mm commercial film still, natural lighting, no text or words in image'.",
        "6. PACING: Return EXACTLY " + sceneCount + " scenes totaling " + durationSec + " seconds (~" + perSceneSec + "s each), " + wordTarget + " total spoken words. Set isCta=true ONLY on the last scene.",
        "",
        "JSON SCHEMA:",
        '{"brand":"Exact Name","cta":"2-4 words","offerBadge":"short or empty","accentColor":"#hex","caption":"social post caption + 4 hashtags","isDialogue":true/false,"scenes":[{"beat":"short label","speaker":"Name","voice":"ava|andrew|emma|brian","duration":' + perSceneSec + ',"headline":"short CTA line","narration":"natural spoken English line","imagePrompt":"vivid 35mm film still prompt","keywords":"2-3 photo keywords","motion":"zoom-in|zoom-out|pan-right|pan-left","isCta":false}]}'
      ].join("\n");

      let rawContent = null;
      for (const modelName of ["openai-fast", "openai"]) {
        try {
          const llmRes = await fetch(POLLINATIONS_TEXT_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "User-Agent": "QuickCreate/2.1",
            },
            body: JSON.stringify({
              model: modelName,
              seed,
              temperature: 1.0,
              messages: [
                { role: "system", content: systemPrompt },
                {
                  role: "user",
                  content: `Variation #${seed}. Target length: ${durationSec}s (${sceneCount} scenes, ${aspectRatio}). Default solo voice: ${defaultVoice}.\n\nUser request: ${prompt}`,
                },
              ],
            }),
          });
          if (!llmRes.ok) continue;
          const llmJson = await llmRes.json();
          const txt = llmJson && llmJson.choices && llmJson.choices[0] && llmJson.choices[0].message && llmJson.choices[0].message.content;
          if (txt) {
            rawContent = txt;
            break;
          }
        } catch {
          // try next model
        }
      }

      if (!rawContent) {
        return jsonResponse({ error: "AI Director temporarily busy" }, 502);
      }

      let cleaned = String(rawContent).trim();
      if (cleaned.startsWith("```")) {
        cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
      }
      const startIdx = cleaned.indexOf("{");
      const endIdx = cleaned.lastIndexOf("}");
      if (startIdx !== -1 && endIdx > startIdx) {
        cleaned = cleaned.slice(startIdx, endIdx + 1);
      }

      const plan = JSON.parse(cleaned);
      if (!plan || !Array.isArray(plan.scenes) || !plan.scenes.length) {
        return jsonResponse({ error: "AI Director returned invalid scene list" }, 502);
      }

      const validVoices = new Set(["ava", "andrew", "emma", "brian"]);
      const accent = /^#[0-9a-fA-F]{6}$/.test(plan.accentColor || "") ? plan.accentColor : "#6366f1";
      const normalized = {
        prompt,
        brand: String(plan.brand || "Featured").slice(0, 36),
        cta: String(plan.cta || "Try It Now").slice(0, 28),
        offerBadge: String(plan.offerBadge || "").slice(0, 40),
        aspectRatio,
        durationSec,
        isDialogue: Boolean(plan.isDialogue),
        palette: { bg: "#0f172a", accent, text: "#ffffff" },
        caption: String(plan.caption || prompt),
        scenes: plan.scenes.slice(0, sceneCount).map((s, idx, arr) => ({
          beat: String(s.beat || `Scene ${idx + 1}`).slice(0, 32),
          speaker: String(s.speaker || (plan.isDialogue ? (idx % 2 === 0 ? "Chloe" : "Marcus") : "Narrator")).slice(0, 20),
          voice: validVoices.has(String(s.voice || "").toLowerCase()) ? String(s.voice).toLowerCase() : defaultVoice,
          duration: Math.max(2.2, Math.min(12, Number(s.duration) || perSceneSec)),
          headline: String(s.headline || plan.brand || "").slice(0, 54),
          narration: String(s.narration || "").replace(/\s+/g, " ").trim(),
          imagePrompt: String(s.imagePrompt || prompt).trim(),
          keywords: String(s.keywords || "two people talking").trim(),
          motion: ["zoom-in", "zoom-out", "pan-right", "pan-left"].includes(s.motion)
            ? s.motion
            : ["zoom-in", "pan-right", "pan-left", "zoom-out"][idx % 4],
          isCta: idx === arr.length - 1 ? true : Boolean(s.isCta),
        })),
      };

      return jsonResponse({ plan: normalized, source: "ai-director" }, 200);
    }

    // 1. FREE NEURAL ENGLISH VOICEOVER (Microsoft Edge Neural TTS — crystal-clear English, zero gibberish!)
    if (action === "tts") {
      const text = String(body.text || "").replace(/\s+/g, " ").trim().slice(0, 600);
      if (!text) return jsonResponse({ error: "Missing narration text" }, 400);
      const voiceKey = String(body.voice || "ava").toLowerCase();
      const voice = ALLOWED_VOICES[voiceKey] || ALLOWED_VOICES.ava;
      const rate = Math.max(-15, Math.min(25, Number(body.rate) || 6));

      const result = await callGradioEndpoint(EDGE_TTS_BASE, "tts_interface", [text, voice, rate, 0], 28000);
      const first = Array.isArray(result) ? result[0] : result;
      const audioUrl =
        (first && first.url) ||
        (first && first.path ? `${EDGE_TTS_BASE}/gradio_api/file=${first.path}` : null);
      if (!audioUrl) return jsonResponse({ error: "No audio URL returned by Edge-TTS" }, 502);

      const audioRes = await fetch(audioUrl);
      if (!audioRes.ok || !audioRes.body) {
        return jsonResponse({ error: "Failed to download TTS audio" }, 502);
      }

      return new Response(audioRes.body, {
        status: 200,
        headers: {
          "Content-Type": audioRes.headers.get("content-type") || "audio/mpeg",
          "Cache-Control": "no-store",
        },
      });
    }

    // 2. FREE PHOTOREALISTIC REAL-PEOPLE SCENE IMAGE (FLUX.1-schnell -> Z-Image-Turbo -> Openverse fallback)
    if (action === "image") {
      const prompt = String(body.prompt || "").trim().slice(0, 500);
      if (!prompt) return jsonResponse({ error: "Missing image prompt" }, 400);
      const dims = RATIO_DIMS[body.aspectRatio] || RATIO_DIMS["9:16"];
      const seed = Number(body.seed) || Math.floor(Math.random() * 1000000);
      const keywords = String(body.keywords || prompt);

      // Attempt 1: FLUX.1-schnell (4 steps, fast & prompt-faithful photorealistic people)
      try {
        const res = await callGradioEndpoint(
          FLUX_BASE,
          "infer",
          [prompt, seed, false, dims.width, dims.height, 4],
          32000
        );
        const first = Array.isArray(res) ? res[0] : res;
        const imgUrl = (first && first.url) || (first && first.path ? `${FLUX_BASE}/gradio_api/file=${first.path}` : null);
        if (imgUrl) {
          const imgRes = await fetch(imgUrl);
          if (imgRes.ok && imgRes.body) {
            return new Response(imgRes.body, {
              status: 200,
              headers: {
                "Content-Type": imgRes.headers.get("content-type") || "image/webp",
                "X-Image-Source": "flux-schnell",
                "Cache-Control": "no-store",
              },
            });
          }
        }
      } catch (fluxErr) {
        console.warn("[FLUX.1-schnell fallback triggered]", fluxErr.message);
      }

      // Attempt 2: Z-Image-Turbo
      try {
        const res = await callGradioEndpoint(
          ZIMAGE_BASE,
          "generate_image",
          [prompt, dims.height, dims.width, 8, seed, false],
          28000
        );
        const first = Array.isArray(res) ? res[0] : res;
        const imgUrl = (first && first.url) || (first && first.path ? `${ZIMAGE_BASE}/gradio_api/file=${first.path}` : null);
        if (imgUrl) {
          const imgRes = await fetch(imgUrl);
          if (imgRes.ok && imgRes.body) {
            return new Response(imgRes.body, {
              status: 200,
              headers: {
                "Content-Type": imgRes.headers.get("content-type") || "image/webp",
                "X-Image-Source": "z-image-turbo",
                "Cache-Control": "no-store",
              },
            });
          }
        }
      } catch (zErr) {
        console.warn("[Z-Image-Turbo fallback triggered]", zErr.message);
      }

      // Attempt 3: Real commercial stock photo via Openverse (zero quota limits!)
      const stock = await fetchOpenverseFallbackImage(keywords);
      if (stock) {
        return new Response(stock.response.body, {
          status: 200,
          headers: {
            "Content-Type": stock.contentType,
            "X-Image-Source": "openverse",
            "Cache-Control": "no-store",
          },
        });
      }

      return jsonResponse({ error: "Could not fetch scene visual" }, 503);
    }

    // 3. OPTIONAL BEATAPI MUSE VIDEO 2 (Pro mode)
    if (body.provider === "beatapi") {
      const apiKey = resolveBeatApiKey(request);
      if (!apiKey) {
        return jsonResponse({ error: "BeatAPI key required for Muse Video 2.", code: "MISSING_API_KEY" }, 401);
      }
      const prompt = String(body.prompt || "").trim();
      const duration = Math.max(5, Math.min(30, Number(body.duration) || 10));
      const aspectRatio = RATIO_DIMS[body.aspectRatio] ? body.aspectRatio : "9:16";
      const createRes = await fetch(`${BEATAPI_BASE}/v1/videos/tasks`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          model: "muse-video-2",
          prompt: `${prompt}. Authentic English-speaking commercial featuring real expressive people, clear spoken American English dialogue, natural lighting.`,
          duration,
          aspect_ratio: aspectRatio,
          resolution: "720p",
          generate_audio: true,
        }),
      });
      const parsed = await createRes.json().catch(() => ({}));
      if (!createRes.ok) {
        return jsonResponse({ error: parsed.error_message || `BeatAPI error (${createRes.status})` }, createRes.status);
      }
      const d = parsed.data || parsed;
      return jsonResponse({
        taskId: d.id || d.task_id,
        status: String(d.status || "queued").toLowerCase(),
        pollAfterSeconds: Number(d.poll_after_seconds) || 6,
      });
    }

    return jsonResponse({ error: "Unsupported POST action" }, 400);
  } catch (err) {
    console.error("[quick-create POST error]", err);
    return jsonResponse({ error: err.message || "Unexpected server error" }, 500);
  }
}
