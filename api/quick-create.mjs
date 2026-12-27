/**
 * Vercel Serverless Function for Quick Create — Custom Animated Commercial Studio
 *
 * Endpoints:
 *   GET  /api/quick-create?action=config  -> returns engine capabilities
 *   POST /api/quick-create action="tts"   -> Microsoft Neural US English TTS (Ava, Andrew, Emma, Brian)
 *                                            with automatic retry + always-on Google US English MP3 fallback
 *   POST /api/quick-create action="script"-> Free AI scriptwriter backup for custom animated commercial scenes
 */

export const maxDuration = 60;

const EDGE_TTS_BASE = "https://innoai-edge-tts-text-to-speech.hf.space";
const POLLINATIONS_TEXT_URL = "https://text.pollinations.ai/openai";

const ALLOWED_VOICES = {
  ava: "en-US-AvaNeural - en-US (Female)",
  andrew: "en-US-AndrewNeural - en-US (Male)",
  emma: "en-US-EmmaNeural - en-US (Female)",
  brian: "en-US-BrianNeural - en-US (Male)",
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

async function callEdgeTtsOnce(text, voice, rate) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 16000);
  try {
    const startRes = await fetch(`${EDGE_TTS_BASE}/gradio_api/call/tts_interface`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ data: [text, voice, rate, 0] }),
      signal: controller.signal,
    });
    if (!startRes.ok) throw new Error(`TTS queue error ${startRes.status}`);
    const { event_id } = await startRes.json();
    if (!event_id) throw new Error("No TTS event_id returned");

    const sseRes = await fetch(`${EDGE_TTS_BASE}/gradio_api/call/tts_interface/${encodeURIComponent(event_id)}`, {
      signal: controller.signal,
    });
    if (!sseRes.ok || !sseRes.body) throw new Error(`TTS stream error ${sseRes.status}`);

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
        if (line.startsWith("event:")) evt = line.slice(6).trim();
        else if (line.startsWith("data:") && evt === "complete") {
          const parsed = JSON.parse(line.slice(5).trim());
          const first = Array.isArray(parsed) ? parsed[0] : parsed;
          const url = (first && first.url) || (first && first.path ? `${EDGE_TTS_BASE}/gradio_api/file=${first.path}` : null);
          if (!url) throw new Error("Empty Edge-TTS audio URL");
          const audioRes = await fetch(url, { signal: controller.signal });
          if (!audioRes.ok) throw new Error(`Edge-TTS audio fetch ${audioRes.status}`);
          const bytes = new Uint8Array(await audioRes.arrayBuffer());
          if (bytes.byteLength < 1000) throw new Error("Edge-TTS audio too small");
          return bytes;
        } else if (line.startsWith("data:") && evt === "error") {
          throw new Error("Edge-TTS synthesis error");
        }
      }
    }
    throw new Error("Edge-TTS stream closed early");
  } finally {
    clearTimeout(timer);
  }
}

function splitChunksForGoogleTts(text, maxLen = 175) {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks = [];
  let cur = "";
  for (const w of words) {
    if (cur && cur.length + 1 + w.length > maxLen) {
      chunks.push(cur);
      cur = w;
    } else {
      cur = cur ? `${cur} ${w}` : w;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

async function fetchGoogleFallbackMp3(text) {
  const chunks = splitChunksForGoogleTts(text, 175);
  const parts = [];
  for (const chunk of chunks) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=en-US&client=tw-ob&q=${encodeURIComponent(chunk)}`;
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!res.ok) throw new Error(`Google TTS fallback ${res.status}`);
    parts.push(new Uint8Array(await res.arrayBuffer()));
  }
  const totalLen = parts.reduce((sum, p) => sum + p.byteLength, 0);
  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const p of parts) {
    merged.set(p, offset);
    offset += p.byteLength;
  }
  return merged;
}

export async function GET(request) {
  const url = new URL(request.url);
  if (url.searchParams.get("action") === "config") {
    return jsonResponse({
      engine: "quick-create-custom-animation-v3.1",
      free: true,
      voices: Object.keys(ALLOWED_VOICES),
    });
  }
  return jsonResponse({ error: "Unsupported GET action" }, 400);
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) return jsonResponse({ error: "Invalid JSON body" }, 400);

    // 1. Bulletproof US English TTS (2x Edge-TTS neural retries -> instant Google US English MP3 fallback!)
    if (body.action === "tts") {
      const text = String(body.text || "").replace(/\s+/g, " ").trim().slice(0, 600);
      if (!text) return jsonResponse({ error: "Missing narration text" }, 400);
      const voice = ALLOWED_VOICES[String(body.voice || "ava").toLowerCase()] || ALLOWED_VOICES.ava;
      const rate = Math.max(-15, Math.min(25, Number(body.rate) || 5));

      let mp3Bytes = null;
      let providerUsed = "edge-tts";

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          mp3Bytes = await callEdgeTtsOnce(text, voice, rate);
          break;
        } catch (err) {
          console.warn(`[Edge-TTS attempt ${attempt + 1} failed]`, err.message);
        }
      }

      if (!mp3Bytes) {
        providerUsed = "google-tts-fallback";
        mp3Bytes = await fetchGoogleFallbackMp3(text);
      }

      return new Response(mp3Bytes, {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "X-TTS-Provider": providerUsed,
          "Cache-Control": "no-store",
        },
      });
    }

    // 2. Server backup AI Scriptwriter for Custom Animation Studio
    if (body.action === "script") {
      const prompt = String(body.prompt || "").trim().slice(0, 1500);
      if (!prompt) return jsonResponse({ error: "Missing prompt" }, 400);
      const durationSec = [10, 30, 60].includes(Number(body.durationSec)) ? Number(body.durationSec) : 10;
      const voice = ALLOWED_VOICES[String(body.voice || "ava").toLowerCase()] ? String(body.voice).toLowerCase() : "ava";
      const sceneCount = durationSec === 10 ? 3 : durationSec === 30 ? 6 : 9;
      const perSceneSec = Number((durationSec / sceneCount).toFixed(1));
      const seed = Number(body.seed) || Math.floor(Math.random() * 999999);

      const sys = [
        "You are a creative director for a 2D animated commercial studio.",
        "Return ONLY valid JSON (no markdown fences) matching:",
        '{"brand":"Exact Name","setting":"cafe|gym|office|bakery|outdoor|studio","accentColor":"#hex","cta":"2-4 words","offerBadge":"","caption":"social caption + 4 hashtags","isDialogue":true/false,"cast":[{"name":"First Name","voice":"ava|andrew|emma|brian"}],"appDemo":{"demoTitle":"What app does","steps":["Concrete step 1","Concrete step 2","Concrete step 3"]},"scenes":[{"beat":"label","speakerIdx":0,"emotion":"happy|curious|surprised|excited|thinking","shot":"two-shot|speaker-closeup|phone-demo|cta-finale","demoStepIdx":0,"duration":' + perSceneSec + ',"narration":"natural spoken US English"}]}',
        "Rules: NEVER echo meta-prompt instructions aloud. Clearly explain what the product/app ACTUALLY does. If 2 people/friends/guys/girls talking, set isDialogue=true, provide 2 characters in cast with gender-matched voices, and alternate speakerIdx 0 and 1. Return exactly " + sceneCount + " scenes with cta-finale on the last scene."
      ].join("\n");

      for (const modelName of ["openai-fast", "openai"]) {
        try {
          const r = await fetch(POLLINATIONS_TEXT_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json", "User-Agent": "QuickCreate/3.1" },
            body: JSON.stringify({
              model: modelName,
              seed,
              temperature: 1.0,
              messages: [
                { role: "system", content: sys },
                { role: "user", content: `Variation #${seed}. Length: ${durationSec}s (${sceneCount} scenes). Solo voice: ${voice}.\n\nPrompt: ${prompt}` },
              ],
            }),
          });
          if (!r.ok) continue;
          const d = await r.json();
          let txt = d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
          if (!txt) continue;
          txt = String(txt).trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
          const s = txt.indexOf("{"), e = txt.lastIndexOf("}");
          if (s !== -1 && e > s) txt = txt.slice(s, e + 1);
          const plan = JSON.parse(txt);
          if (plan && Array.isArray(plan.scenes) && plan.scenes.length) {
            return jsonResponse({ plan, source: "ai" }, 200);
          }
        } catch {
          // try next
        }
      }
      return jsonResponse({ error: "AI script backup unavailable" }, 502);
    }

    return jsonResponse({ error: "Unsupported action" }, 400);
  } catch (err) {
    console.error("[quick-create POST error]", err);
    return jsonResponse({ error: err.message || "Unexpected server error" }, 500);
  }
}
