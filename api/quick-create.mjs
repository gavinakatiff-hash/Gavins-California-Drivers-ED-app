/**
 * Vercel Serverless Function for Quick Create — Custom Animated Commercial Studio
 *
 * Endpoints:
 *   GET  /api/quick-create?action=config              -> returns engine capabilities
 *   GET  /api/quick-create?action=bg-search&q=<place> -> searches free CC-licensed photos for any custom background
 *   GET  /api/quick-create?action=bg-img&url=<url>    -> taint-free allowlisted image proxy for canvas MP4 export
 *   POST /api/quick-create action="tts"               -> Expressive human neural voices:
 *                                                        Tier 1: Kokoro-82M ONNX (10 expressive non-monotone US voices, 24kHz WAV)
 *                                                        Tier 2: Microsoft Multilingual Neural HD (expressive cloud voices)
 *                                                        Tier 3: Supertone Supertonic-3 (44.1kHz WAV)
 *                                                        Tier 4: KittenTTS-2 / Google last resort
 *   POST /api/quick-create action="script"            -> Free AI scriptwriter backup
 */

export const maxDuration = 60;

const KOKORO_TTS_BASE = "https://yakhyo-kokoro-onnx.hf.space";
const KITTEN_TTS_BASE = "https://kittenml-kittentts-demo.hf.space";
const SUPERTONIC_BASE = "https://arjunbroepic-supertonic-3-cpu.hf.space";
const EDGE_TTS_BASE = "https://innoai-edge-tts-text-to-speech.hf.space";
const POLLINATIONS_TEXT_URL = "https://text.pollinations.ai/openai";

// Tier 1: 10 expressive, non-monotone Kokoro-82M US English voices (TTS Arena top-rated, CPU WAV)
const KOKORO_VOICES = {
  ava: "af_heart",         // Warm, lively, expressive female
  emma: "af_bella",        // Smooth, rich, conversational female
  jenny: "af_sarah",       // Soft, natural, friendly female
  aria: "af_aoede",        // Resonant, confident female
  michelle: "af_nova",     // Clear, velvety female
  guy: "am_michael",       // Warm, expressive American male
  andrew: "am_michael",    // Legacy alias
  brian: "am_fenrir",      // Deep, rich, dynamic male
  christopher: "am_onyx",  // Deep, velvety bass male
  eric: "am_eric",         // Warm, conversational male
  steffan: "am_adam",      // Smooth, classic baritone male
};

// Tier 2: Expressive Microsoft Multilingual Neural HD backup voices
const EDGE_HD_VOICES = {
  ava: "en-US-AvaMultilingualNeural - en-US (Female)",
  emma: "en-US-EmmaMultilingualNeural - en-US (Female)",
  jenny: "en-US-AvaMultilingualNeural - en-US (Female)",
  aria: "en-US-EmmaMultilingualNeural - en-US (Female)",
  michelle: "en-US-AvaMultilingualNeural - en-US (Female)",
  guy: "en-US-BrianMultilingualNeural - en-US (Male)",
  andrew: "en-US-BrianMultilingualNeural - en-US (Male)",
  brian: "en-US-BrianMultilingualNeural - en-US (Male)",
  christopher: "en-US-AndrewMultilingualNeural - en-US (Male)",
  eric: "en-US-BrianMultilingualNeural - en-US (Male)",
  steffan: "en-US-AndrewMultilingualNeural - en-US (Male)",
};

const BG_ALLOWED_HOST_RE = /^(?:api\.openverse\.org|upload\.wikimedia\.org|thumb\.wikimedia\.org|live\.staticflickr\.com|farm\d+\.staticflickr\.com|images\.unsplash\.com|cdn\.pixabay\.com|images\.pexels\.com|i\.imgur\.com)$/i;

// Tier 1: 10 curated deeper, warmer, smooth podcast-style English voices (KittenML KittenTTS-2, 24kHz WAV)
const KITTEN_VOICES = {
  ava: "eleanor_en",       // Calm, warm podcast host (Female)
  emma: "june_en",         // Soothing, silky podcast host (Female)
  jenny: "daisy_en",       // Soft, warm conversational (Female)
  aria: "victoria_en",     // Deep, resonant podcast host (Female)
  michelle: "serena_en",   // Gentle, velvety tone (Female)
  guy: "matthew_en",       // Warm, smooth podcast baritone (Male)
  andrew: "matthew_en",    // Legacy alias
  brian: "nolan_en",       // Calm, steady podcast host (Male)
  christopher: "otis_en",  // Deep, rumbling bass voice (Male)
  eric: "reid_en",         // Confident, deep podcast host (Male)
  steffan: "wade_en",      // Warm, smooth American voice (Male)
};

// Tier 2: Supertone Supertonic-3 human English voices (backup if KittenML restarts)
const SUPERTONIC_VOICES = {
  ava: "F1",
  emma: "F2",
  jenny: "F3",
  aria: "F4",
  michelle: "F5",
  guy: "M1",
  andrew: "M1",
  brian: "M2",
  christopher: "M3",
  eric: "M4",
  steffan: "M5",
};

// Tier 3: Native English-only Microsoft en-US Neural safety net
const VOICE_CHAINS = {
  // 5 Native US English Female Voices
  ava: [
    "en-US-AvaNeural - en-US (Female)",
    "en-US-AvaNeural - en-US (Female)",
    "en-US-JennyNeural - en-US (Female)",
    "en-US-AriaNeural - en-US (Female)",
  ],
  emma: [
    "en-US-EmmaNeural - en-US (Female)",
    "en-US-EmmaNeural - en-US (Female)",
    "en-US-AriaNeural - en-US (Female)",
    "en-US-JennyNeural - en-US (Female)",
  ],
  jenny: [
    "en-US-JennyNeural - en-US (Female)",
    "en-US-JennyNeural - en-US (Female)",
    "en-US-AvaNeural - en-US (Female)",
    "en-US-MichelleNeural - en-US (Female)",
  ],
  aria: [
    "en-US-AriaNeural - en-US (Female)",
    "en-US-AriaNeural - en-US (Female)",
    "en-US-EmmaNeural - en-US (Female)",
    "en-US-JennyNeural - en-US (Female)",
  ],
  michelle: [
    "en-US-MichelleNeural - en-US (Female)",
    "en-US-MichelleNeural - en-US (Female)",
    "en-US-AvaNeural - en-US (Female)",
    "en-US-JennyNeural - en-US (Female)",
  ],
  // 5 Native US English Male Voices (+ legacy "andrew" alias -> GuyNeural)
  guy: [
    "en-US-GuyNeural - en-US (Male)",
    "en-US-GuyNeural - en-US (Male)",
    "en-US-ChristopherNeural - en-US (Male)",
    "en-US-EricNeural - en-US (Male)",
  ],
  andrew: [
    "en-US-GuyNeural - en-US (Male)",
    "en-US-GuyNeural - en-US (Male)",
    "en-US-ChristopherNeural - en-US (Male)",
    "en-US-EricNeural - en-US (Male)",
  ],
  brian: [
    "en-US-BrianNeural - en-US (Male)",
    "en-US-BrianNeural - en-US (Male)",
    "en-US-ChristopherNeural - en-US (Male)",
    "en-US-EricNeural - en-US (Male)",
  ],
  christopher: [
    "en-US-ChristopherNeural - en-US (Male)",
    "en-US-ChristopherNeural - en-US (Male)",
    "en-US-GuyNeural - en-US (Male)",
    "en-US-BrianNeural - en-US (Male)",
  ],
  eric: [
    "en-US-EricNeural - en-US (Male)",
    "en-US-EricNeural - en-US (Male)",
    "en-US-GuyNeural - en-US (Male)",
    "en-US-SteffanNeural - en-US (Male)",
  ],
  steffan: [
    "en-US-SteffanNeural - en-US (Male)",
    "en-US-SteffanNeural - en-US (Male)",
    "en-US-BrianNeural - en-US (Male)",
    "en-US-GuyNeural - en-US (Male)",
  ],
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

async function callGradioAudio(baseUrl, endpoint, data, timeoutMs = 18000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const startRes = await fetch(`${baseUrl}/gradio_api/call/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ data }),
      signal: controller.signal,
    });
    if (!startRes.ok) throw new Error(`Gradio queue ${startRes.status}`);
    const { event_id } = await startRes.json();
    if (!event_id) throw new Error("No event_id returned");

    const sseRes = await fetch(`${baseUrl}/gradio_api/call/${endpoint}/${encodeURIComponent(event_id)}`, {
      signal: controller.signal,
    });
    if (!sseRes.ok || !sseRes.body) throw new Error(`Gradio stream ${sseRes.status}`);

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
          const arr = Array.isArray(parsed) ? parsed : [parsed];
          let url = null;
          for (const item of arr) {
            const val = item && typeof item === "object" && item.value && typeof item.value === "object" ? item.value : item;
            if (val && typeof val === "object" && (val.url || val.path)) {
              url = val.url || `${baseUrl}/gradio_api/file=${val.path}`;
              break;
            }
          }
          if (!url) throw new Error("Empty audio payload");
          const audioRes = await fetch(url, { signal: controller.signal });
          if (!audioRes.ok) throw new Error(`Audio fetch ${audioRes.status}`);
          const bytes = new Uint8Array(await audioRes.arrayBuffer());
          if (bytes.byteLength < 1000) throw new Error("Audio too small");
          const isWav = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
          const isMp3 = (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
          if (!isWav && !isMp3) throw new Error("Unexpected non-audio payload");
          return { bytes, contentType: isWav ? "audio/wav" : "audio/mpeg" };
        } else if (line.startsWith("data:") && evt === "error") {
          throw new Error("Gradio synthesis error");
        }
      }
    }
    throw new Error("Gradio stream closed early");
  } finally {
    clearTimeout(timer);
  }
}

function smoothTextForSpeech(text) {
  return String(text || "")
    .replace(/\.{2,}/g, ",") // ellipses cause huge 1s+ stalls in neural TTS
    .replace(/\s*;\s*/g, ", ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 600);
}

async function callKokoroTts(text, voiceKey) {
  const voiceId = KOKORO_VOICES[voiceKey] || KOKORO_VOICES.ava;
  return callGradioAudio(KOKORO_TTS_BASE, "speak", [smoothTextForSpeech(text), voiceId, 1.04, "wav"], 18000);
}

async function callKittenTts(text, voiceKey) {
  const voiceId = KITTEN_VOICES[voiceKey] || KITTEN_VOICES.ava;
  // Keep pure 1.0x native speed to avoid neural time-compression robotic artifacts
  return callGradioAudio(KITTEN_TTS_BASE, "synthesize", [smoothTextForSpeech(text), "kitten-tts-2", voiceId, 1.0, "en"], 16000);
}

async function callSupertonicTts(text, voiceKey) {
  const voiceId = SUPERTONIC_VOICES[voiceKey] || SUPERTONIC_VOICES.ava;
  return callGradioAudio(SUPERTONIC_BASE, "generate_speech", [smoothTextForSpeech(text), voiceId, "English"], 22000);
}

async function callEdgeTtsOnce(text, voice, rate) {
  return callGradioAudio(EDGE_TTS_BASE, "tts_interface", [text, voice, rate, 0], 14000);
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

async function searchCustomBackgrounds(query) {
  const q = String(query || "").replace(/[^a-zA-Z0-9\s,'&-]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  if (!q) return [];
  const results = [];
  const seen = new Set();

  // 1. Openverse CC-licensed photography (free, no API key, rich real locations like "ski gondola")
  try {
    const ovUrl = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=14&mature=false`;
    const r = await fetch(ovUrl, { headers: { "User-Agent": "QuickCreate/5.1 (https://gavinakatiff.com)" } });
    if (r.ok) {
      const data = await r.json();
      for (const item of data.results || []) {
        // Prefer direct full-res allowlisted CDN URL (Flickr/Wikimedia) over Openverse's /thumb/ endpoint
        const candidates = [item.url, item.thumbnail].filter(Boolean);
        let imgUrl = "";
        for (const c of candidates) {
          try {
            const parsed = new URL(c);
            if (parsed.protocol === "https:" && BG_ALLOWED_HOST_RE.test(parsed.hostname)) {
              imgUrl = c;
              break;
            }
          } catch { /* skip */ }
        }
        const w = Number(item.width) || 0;
        const h = Number(item.height) || 0;
        if (!imgUrl || seen.has(imgUrl) || w < 500 || h < 350) continue;
        seen.add(imgUrl);
        results.push({ url: imgUrl, title: String(item.title || q).slice(0, 60), width: w, height: h });
        if (results.length >= 6) break;
      }
    }
  } catch (err) {
    console.warn("[Openverse bg search failed]", err.message);
  }

  // 2. Wikimedia Commons fallback if Openverse returned fewer than 2 photos
  if (results.length < 2) {
    try {
      const wmUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1280&format=json`;
      const r = await fetch(wmUrl, { headers: { "User-Agent": "QuickCreate/5.1 (https://gavinakatiff.com)" } });
      if (r.ok) {
        const data = await r.json();
        const pages = Object.values((data.query && data.query.pages) || {});
        for (const p of pages) {
          const ii = (p.imageinfo && p.imageinfo[0]) || {};
          const mime = ii.mime || "";
          const imgUrl = ii.thumburl || ii.url;
          const w = Number(ii.width) || 0;
          const h = Number(ii.height) || 0;
          if (!imgUrl || seen.has(imgUrl) || !/^image\/(jpeg|png|webp)$/.test(mime) || w < 650 || h < 450) continue;
          try {
            const parsed = new URL(imgUrl);
            if (parsed.protocol !== "https:" || !BG_ALLOWED_HOST_RE.test(parsed.hostname)) continue;
          } catch { continue; }
          seen.add(imgUrl);
          results.push({ url: imgUrl, title: String(p.title || q).replace(/^File:/, "").slice(0, 60), width: w, height: h });
          if (results.length >= 6) break;
        }
      }
    } catch (err) {
      console.warn("[Wikimedia bg search failed]", err.message);
    }
  }
  return results;
}

export async function GET(request) {
  const url = new URL(request.url);
  const action = url.searchParams.get("action");

  if (action === "config") {
    return jsonResponse({
      engine: "quick-create-custom-animation-v5.5",
      free: true,
      ttsEngine: "kokoro-82m",
      illustratedScenes: 18,
      seatedCharacters: true,
      customCharacterBuilder: true,
      musicBeats: ["upbeat", "lofi", "hiphop", "acoustic", "tropical", "cinematic", "none"],
      voices: Object.keys(VOICE_CHAINS).filter((v) => v !== "andrew"),
    });
  }

  if (action === "bg-search") {
    const q = url.searchParams.get("q") || "";
    const images = await searchCustomBackgrounds(q);
    return jsonResponse({ query: q, images }, 200);
  }

  if (action === "bg-img") {
    const rawTarget = url.searchParams.get("url") || "";
    let parsed;
    try {
      parsed = new URL(rawTarget);
    } catch {
      return jsonResponse({ error: "Invalid image URL" }, 400);
    }
    if (parsed.protocol !== "https:" || !BG_ALLOWED_HOST_RE.test(parsed.hostname)) {
      return jsonResponse({ error: "Image host not allowed" }, 403);
    }
    try {
      const res = await fetch(parsed.toString(), {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; QuickCreate/5.1; +https://gavinakatiff.com)", Accept: "*/*" },
      });
      if (!res.ok) return jsonResponse({ error: `Upstream ${res.status}` }, 502);
      const ct = res.headers.get("content-type") || "image/jpeg";
      if (!ct.startsWith("image/")) return jsonResponse({ error: "Upstream did not return an image" }, 502);
      const bytes = await res.arrayBuffer();
      return new Response(bytes, {
        status: 200,
        headers: {
          "Content-Type": ct,
          "Cache-Control": "public, max-age=3600",
        },
      });
    } catch (err) {
      return jsonResponse({ error: err.message || "Image fetch failed" }, 502);
    }
  }

  return jsonResponse({ error: "Unsupported GET action" }, 400);
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) return jsonResponse({ error: "Invalid JSON body" }, 400);

    // 1. Expressive Non-Monotone Human Voice Stack:
    //    Tier 1: Kokoro-82M ONNX (TTS Arena top-rated expressive US voices, 24kHz WAV, retried once for consistency)
    //    Tier 2: Microsoft Multilingual Neural HD (expressive cloud voices)
    //    Tier 3: Supertone Supertonic-3 (44.1kHz WAV)
    //    Tier 4: KittenTTS-2 (1.0x) / Google TTS last resort
    if (body.action === "tts") {
      const text = String(body.text || "").replace(/\s+/g, " ").trim().slice(0, 600);
      if (!text) return jsonResponse({ error: "Missing narration text" }, 400);
      const voiceKey = String(body.voice || "ava").toLowerCase();
      const rate = Math.max(-10, Math.min(15, Number(body.rate) || 0));

      let audioBytes = null;
      let contentType = "audio/wav";
      let providerUsed = "kokoro-82m";

      // Tier 1: Kokoro-82M ONNX (try twice to keep exact expressive voice)
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await callKokoroTts(text, voiceKey);
          audioBytes = res.bytes;
          contentType = res.contentType;
          providerUsed = "kokoro-82m";
          break;
        } catch (err) {
          console.warn(`[Kokoro-82M attempt ${attempt + 1} failed]`, err.message);
          if (attempt === 0) await new Promise((r) => setTimeout(r, 350));
        }
      }

      // Tier 2: Microsoft Multilingual Neural HD (expressive conversational backup)
      if (!audioBytes) {
        try {
          const hdVoice = EDGE_HD_VOICES[voiceKey] || EDGE_HD_VOICES.ava;
          const res = await callEdgeTtsOnce(smoothTextForSpeech(text), hdVoice, rate);
          audioBytes = res.bytes;
          contentType = res.contentType;
          providerUsed = "edge-multilingual-hd";
        } catch (err) {
          console.warn("[Edge Multilingual HD failed]", err.message);
        }
      }

      // Tier 3: Supertone Supertonic-3 (44.1kHz WAV backup)
      if (!audioBytes) {
        try {
          const res = await callSupertonicTts(text, voiceKey);
          audioBytes = res.bytes;
          contentType = res.contentType;
          providerUsed = "supertonic-3";
        } catch (err) {
          console.warn("[Supertonic-3 failed]", err.message);
        }
      }

      // Tier 4: KittenTTS-2 (1.0x)
      if (!audioBytes) {
        try {
          const res = await callKittenTts(text, voiceKey);
          audioBytes = res.bytes;
          contentType = res.contentType;
          providerUsed = "kitten-tts-2";
        } catch (err) {
          console.warn("[KittenTTS-2 failed]", err.message);
        }
      }

      // Last resort: Google TTS
      if (!audioBytes) {
        providerUsed = "google-tts-last-resort";
        contentType = "audio/mpeg";
        audioBytes = await fetchGoogleFallbackMp3(text);
      }

      return new Response(audioBytes, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "X-TTS-Provider": providerUsed,
          "Cache-Control": "no-store",
        },
      });
    }

    // 2. Server backup AI Scriptwriter
    if (body.action === "script") {
      const prompt = String(body.prompt || "").trim().slice(0, 1500);
      if (!prompt) return jsonResponse({ error: "Missing prompt" }, 400);
      const durationSec = [10, 30, 60].includes(Number(body.durationSec)) ? Number(body.durationSec) : 10;
      const voice = VOICE_CHAINS[String(body.voice || "ava").toLowerCase()] ? String(body.voice).toLowerCase() : "ava";
      const sceneCount = durationSec === 10 ? 3 : durationSec === 30 ? 6 : 9;
      const perSceneSec = Number((durationSec / sceneCount).toFixed(1));
      const seed = Number(body.seed) || Math.floor(Math.random() * 999999);
      const quotedBrand = String(body.quotedBrand || "").trim().slice(0, 42);
      const isDialogueHint = typeof body.isDialogueHint === "boolean"
        ? body.isDialogueHint
        : /\b(2\s*(?:ppl|people|friends|guys|girls|men|women|coworkers|buddies)|two\s*(?:people|friends|guys|girls|men|women|coworkers)|talking|chatting|conversation|dialogue|interview|skit|podcast)\b/i.test(prompt);

      const sys = [
        "You are an elite direct-response & viral UGC commercial scriptwriter who makes businesses sound undeniably worth trying.",
        "Return ONLY valid JSON (no markdown fences) matching:",
        '{"brand":"' + (quotedBrand ? quotedBrand.replace(/"/g, '\\"') : 'Exact Name') + '","setting":"gondola|park-bench|car|beach|airplane|restaurant|salon|garage|space|library|cafe|gym|office|bakery|outdoor|home|street|studio","customBackground":"2-4 word place ONLY if prompt names a location outside the 18 built-ins else empty","musicVibe":"upbeat|lofi|hiphop|acoustic|tropical|cinematic|none","accentColor":"#hex","cta":"2-4 word action CTA","offerBadge":"short promo or trust badge","caption":"persuasive social caption + 4 hashtags","isDialogue":' + (isDialogueHint ? 'true' : 'false') + ',"cast":[{"name":"First Name","voice":"ava|emma|jenny|aria|michelle|guy|brian|christopher|eric|steffan"}],"appDemo":{"demoTitle":"Punchy proof title","steps":["Specific benefit 1","Specific benefit 2","Specific benefit 3"]},"scenes":[{"beat":"label","speakerIdx":0,"emotion":"happy|curious|surprised|excited|thinking","shot":"' + (isDialogueHint ? 'two-shot' : 'speaker-closeup') + '|phone-demo|cta-finale","demoStepIdx":0,"duration":' + perSceneSec + ',"narration":"natural spoken US English"}]}',
        "Rules: Make the business sound genuinely impressive through CONCRETE PROOF (visible results, time saved, effortless quality, contrast vs the annoying old way) — NEVER empty hype or weak filler. " +
          (isDialogueHint
            ? "2-PERSON DIALOGUE: Set isDialogue=true, provide 2 characters in cast with distinct voices, alternate speakerIdx 0 and 1, and keep strict continuity so nobody reacts to something not yet mentioned. "
            : "STRICT SOLO FIRST-PERSON POV: Set isDialogue=false, 1 character in cast, speakerIdx=0 on every scene. Talk straight to the camera in first person ('I' / 'we' talking to 'you'). NEVER speak in third person ('he', 'she', or own name) and NEVER reply as if an invisible second person spoke. ") +
          "NEVER echo meta-prompt instructions aloud. " +
          (quotedBrand ? `EXACT BRAND NAME: "${quotedBrand}" — use this exact spelling verbatim as brand and whenever spoken, never rename it. ` : "Use the exact brand/company name from the prompt verbatim — never rename it. ") +
          "Use natural conversational contractions (it's, don't, you'll) and smooth, flowing rhythm without choppy fragments or ellipses. NEVER say character names in narration and NEVER put 'Name:' or 'Host:' prefixes inside narration. Mention the brand 1-2 times naturally. On recommendations and CTAs always address the viewer with 'your' ('Start your ad today', 'Book your spot'), never 'start my ad', and spell 'ad' with one 'd'. Return exactly " + sceneCount + " scenes with cta-finale on the last scene."
      ].join("\n");

      const brandNote = quotedBrand ? `\nExact company/product name (use verbatim): "${quotedBrand}"` : "";
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const r = await fetch(POLLINATIONS_TEXT_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json", "User-Agent": "QuickCreate/3.5" },
            body: JSON.stringify({
              model: "openai-fast",
              seed: seed + attempt,
              temperature: 0.9,
              messages: [
                { role: "system", content: sys },
                { role: "user", content: `Variation #${seed}. Length: ${durationSec}s (${sceneCount} scenes). Solo voice: ${voice}.${brandNote}\n\nPrompt: ${prompt}` },
              ],
            }),
          });
          if (!r.ok) {
            if (attempt === 0) await new Promise((res) => setTimeout(res, 550));
            continue;
          }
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
