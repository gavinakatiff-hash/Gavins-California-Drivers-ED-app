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

const OWNER_COOKIE_NAME = "qc_owner_pass";
const OWNER_TOKEN_SALT = "quick-create-owner-v1:";
const OWNER_TOKEN_HASH = "e468d58532cb7c38751b4c1662c1d20af90502edd74e7041959a104410134270";

function parseCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  if (!header) return "";
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    if (part.slice(0, idx).trim() === name) {
      try { return decodeURIComponent(part.slice(idx + 1).trim()); }
      catch { return part.slice(idx + 1).trim(); }
    }
  }
  return "";
}

function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function sha256Hex(str) {
  const bytes = new TextEncoder().encode(str);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function isValidOwnerKey(candidate) {
  const key = String(candidate || "").trim();
  if (!key || key.length < 16 || key.length > 200) return false;
  const envKey = String(process.env.QUICK_CREATE_OWNER_KEY || "").trim();
  if (envKey && constantTimeEqual(key, envKey)) return true;
  const hash = await sha256Hex(OWNER_TOKEN_SALT + key);
  return constantTimeEqual(hash, OWNER_TOKEN_HASH);
}

async function hasOwnerCookie(request) {
  const cookieVal = parseCookie(request, OWNER_COOKIE_NAME);
  if (!cookieVal) return false;
  return isValidOwnerKey(cookieVal);
}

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

// Deep phonemizer-friendly text normalizer: eliminates Kokoro-82M / neural TTS pronunciation hiccups!
function smoothTextForSpeech(text) {
  let s = String(text || "")
    // 1. Normalize smart quotes, apostrophes & dashes so G2P never splits contractions ("don’t" -> "don t")
    .replace(/[\u2018\u2019\u2032]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026|\.{2,}/g, ",")
    .replace(/\s*[\u2014\u2013]\s*|\s+-\s+/g, ", ")
    .replace(/\s*;\s*/g, ", ")
    .replace(/&/g, " and ")
    // 2. Common symbols, times, currencies & ratios that neural phonemizers misread
    .replace(/\b24\s*\/\s*7\b/g, "twenty four seven")
    .replace(/\b(\d+)\s*x\b/gi, "$1 times")
    .replace(/\$(\d+(?:\.\d{1,2})?)/g, (_, n) => `${n} dollars`)
    .replace(/(\d+)\s*%/g, "$1 percent")
    .replace(/\b(\d{1,2})\s*am\b/gi, "$1 A.M.")
    .replace(/\b(\d{1,2})\s*pm\b/gi, "$1 P.M.")
    .replace(/\b(\d+)\s*secs?\b/gi, "$1 seconds")
    .replace(/\b(\d+)\s*mins?\b/gi, "$1 minutes")
    .replace(/\b(\d+)\s*hrs?\b/gi, "$1 hours")
    .replace(/\b(\d+)s\b/g, (m, n) => (Number(n) >= 10 && Number(n) <= 90 && Number(n) % 10 === 0 ? `${n} seconds` : m))
    // 3. Common abbreviations & acronyms that Kokoro can mispronounce ("AI" -> "eye", "vs" -> "viss", "SaaS" -> "sahs")
    .replace(/\bvs\.?\b/gi, "versus")
    .replace(/\betc\.?\b/gi, "and more")
    .replace(/\bw\/\b/gi, "with ")
    .replace(/\bAI\b/g, "A.I.")
    .replace(/\bDIY\b/g, "D.I.Y.")
    .replace(/\bDMV\b/g, "D.M.V.")
    .replace(/\bUGC\b/g, "U.G.C.")
    .replace(/\bROI\b/g, "R.O.I.")
    .replace(/\bSEO\b/g, "S.E.O.")
    .replace(/\bFAQ\b/g, "F.A.Q.")
    .replace(/\bVIP\b/g, "V.I.P.")
    .replace(/\bSaaS\b/gi, "software")
    // 4. Split CamelCase brand names for clean pronunciation ("FitTrack" -> "Fit Track", "QuickCreate" -> "Quick Create")
    //    while preserving normal words and acronyms
    .replace(/\b([A-Z][a-z]{2,})([A-Z][a-z]{2,})\b/g, "$1 $2")
    // 5. Replace mid-word hyphens that cause robotic syllable breaks ("five-star" -> "five star", "stress-free" -> "stress free")
    .replace(/([A-Za-z0-9])-([A-Za-z])/g, "$1 $2")
    // 6. Clean duplicate punctuation & stray quotes
    .replace(/["`*_~]/g, "")
    .replace(/,{2,}/g, ",")
    .replace(/,\s*([.!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 600);

  if (s && !/[.!?]$/.test(s)) s += ".";
  return s;
}

function isAudioLengthPlausible(bytes, contentType, text) {
  // Reject clipped/truncated TTS outputs (e.g. a 0.3s glitch for a 15-word sentence)
  const wordCount = String(text || "").trim().split(/\s+/).filter(Boolean).length;
  if (contentType === "audio/wav") {
    // 24kHz 16-bit mono WAV = 48,000 bytes/sec; even fast speech is >= 0.16s/word (~7,500 bytes/word)
    const minWavBytes = Math.max(8000, wordCount * 5200);
    return bytes.byteLength >= minWavBytes;
  }
  const minMp3Bytes = Math.max(2200, wordCount * 420);
  return bytes.byteLength >= minMp3Bytes;
}

async function callKokoroTts(text, voiceKey) {
  const voiceId = KOKORO_VOICES[voiceKey] || KOKORO_VOICES.ava;
  const clean = smoothTextForSpeech(text);
  // Calm, poised 0.98x cadence so speakers sound articulate, educated, and unhurried with zero clipped words!
  const res = await callGradioAudio(KOKORO_TTS_BASE, "speak", [clean, voiceId, 0.98, "wav"], 18000);
  if (!isAudioLengthPlausible(res.bytes, res.contentType, clean)) {
    throw new Error(`Kokoro audio unusually short (${res.bytes.byteLength} bytes for "${clean.slice(0, 30)}")`);
  }
  return res;
}

async function callKittenTts(text, voiceKey) {
  const voiceId = KITTEN_VOICES[voiceKey] || KITTEN_VOICES.ava;
  const clean = smoothTextForSpeech(text);
  const res = await callGradioAudio(KITTEN_TTS_BASE, "synthesize", [clean, "kitten-tts-2", voiceId, 1.0, "en"], 16000);
  if (!isAudioLengthPlausible(res.bytes, res.contentType, clean)) {
    throw new Error(`Kitten audio unusually short (${res.bytes.byteLength} bytes)`);
  }
  return res;
}

async function callSupertonicTts(text, voiceKey) {
  const voiceId = SUPERTONIC_VOICES[voiceKey] || SUPERTONIC_VOICES.ava;
  const clean = smoothTextForSpeech(text);
  const res = await callGradioAudio(SUPERTONIC_BASE, "generate_speech", [clean, voiceId, "English"], 22000);
  if (!isAudioLengthPlausible(res.bytes, res.contentType, clean)) {
    throw new Error(`Supertonic audio unusually short (${res.bytes.byteLength} bytes)`);
  }
  return res;
}

async function callEdgeTtsOnce(text, voice, rate) {
  const clean = smoothTextForSpeech(text);
  const res = await callGradioAudio(EDGE_TTS_BASE, "tts_interface", [clean, voice, rate, 0], 14000);
  if (!isAudioLengthPlausible(res.bytes, res.contentType, clean)) {
    throw new Error(`Edge audio unusually short (${res.bytes.byteLength} bytes)`);
  }
  return res;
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

  if (action === "owner-unlock") {
    const key = String(url.searchParams.get("key") || "").trim();
    if (!(await isValidOwnerKey(key))) {
      return jsonResponse({ unlocked: false, error: "Invalid owner key" }, 403);
    }
    const isHttps = url.protocol === "https:";
    const cookie = [
      `${OWNER_COOKIE_NAME}=${encodeURIComponent(key)}`,
      "Path=/",
      "Max-Age=315360000",
      "SameSite=Lax",
      "HttpOnly",
      isHttps ? "Secure" : "",
    ].filter(Boolean).join("; ");
    return new Response(null, {
      status: 302,
      headers: {
        Location: "/quick-create/?owner_unlocked=1",
        "Set-Cookie": cookie,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  }

  if (action === "owner-lock") {
    const isHttps = url.protocol === "https:";
    const cookie = [
      `${OWNER_COOKIE_NAME}=`,
      "Path=/",
      "Max-Age=0",
      "SameSite=Lax",
      "HttpOnly",
      isHttps ? "Secure" : "",
    ].filter(Boolean).join("; ");
    return new Response(null, {
      status: 302,
      headers: {
        Location: "/quick-create/?owner_locked=1",
        "Set-Cookie": cookie,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  }

  if (action === "config") {
    const ownerUnlimited = await hasOwnerCookie(request);
    const sk = String(process.env.STRIPE_SECRET_KEY || "").trim();
    const stripeMode = !sk ? "unconfigured" : (sk.startsWith("sk_live_") ? "live" : "test");
    return jsonResponse({
      engine: "quick-create-custom-animation-v6.5",
      freeAdsLimit: 3,
      singleAdPriceUsd: 3,
      proMonthlyPriceUsd: 19,
      ownerUnlimited,
      stripeConfigured: Boolean(sk),
      stripeMode,
      ttsEngine: "kokoro-82m",
      illustratedScenes: 18,
      seatedCharacters: true,
      customCharacterBuilder: true,
      musicBeats: ["upbeat", "lofi", "hiphop", "acoustic", "tropical", "cinematic", "none"],
      voices: Object.keys(VOICE_CHAINS).filter((v) => v !== "andrew"),
    });
  }

  if (action === "verify-session") {
    const sessionId = String(url.searchParams.get("session_id") || "").trim();
    if (!/^cs_(?:test|live)_[A-Za-z0-9_]+$/.test(sessionId)) {
      return jsonResponse({ verified: false, error: "Invalid Stripe session ID" }, 400);
    }
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey) {
      return jsonResponse({ verified: false, needsStripeSetup: true, error: "Stripe is not configured on this server." }, 503);
    }
    try {
      const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=subscription`, {
        headers: { Authorization: `Bearer ${stripeKey}` },
      });
      const data = await r.json();
      if (!r.ok) {
        return jsonResponse({ verified: false, error: (data.error && data.error.message) || "Could not verify checkout session" }, 400);
      }
      const isPaid = data.payment_status === "paid" || (data.mode === "subscription" && data.status === "complete");
      if (!isPaid) {
        return jsonResponse({ verified: false, error: "Payment has not completed yet." }, 402);
      }
      const plan = (data.metadata && data.metadata.plan) || (data.mode === "subscription" ? "pro" : "single");
      const sub = data.subscription && typeof data.subscription === "object" ? data.subscription : null;
      const periodEndMs = sub && Number(sub.current_period_end)
        ? (Number(sub.current_period_end) * 1000 + 24 * 60 * 60 * 1000)
        : (Date.now() + 32 * 24 * 60 * 60 * 1000);
      const customerEmail = String((data.customer_details && data.customer_details.email) || data.customer_email || "").trim().toLowerCase();
      return jsonResponse({
        verified: true,
        plan,
        sessionId: data.id,
        customerId: typeof data.customer === "string" ? data.customer : "",
        customerEmail,
        expiresAt: plan === "pro" ? periodEndMs : 0,
      });
    } catch (err) {
      return jsonResponse({ verified: false, error: err.message || "Stripe verification failed" }, 502);
    }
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
        "You are a top-tier direct-response strategist writing for an educated, seasoned industry veteran who has spent years in this exact field.",
        "Return ONLY valid JSON (no markdown fences) matching:",
        '{"brand":"' + (quotedBrand ? quotedBrand.replace(/"/g, '\\"') : 'Exact Name') + '","hookHeadline":"3-5 punchy uppercase words for first 3s","setting":"gondola|park-bench|car|beach|airplane|restaurant|salon|garage|space|library|cafe|gym|office|bakery|outdoor|home|street|studio","customBackground":"2-4 word place ONLY if prompt names a location outside the 18 built-ins else empty","musicVibe":"upbeat|lofi|hiphop|acoustic|tropical|cinematic|none","accentColor":"#hex","cta":"2-4 word action CTA","offerBadge":"short promo or trust badge","caption":"persuasive social caption + 4 hashtags","isDialogue":' + (isDialogueHint ? 'true' : 'false') + ',"cast":[{"name":"First Name","voice":"ava|emma|jenny|aria|michelle|guy|brian|christopher|eric|steffan"}],"appDemo":{"demoTitle":"Punchy proof title","steps":["Specific advantage 1","Specific advantage 2","Specific advantage 3"]},"scenes":[{"beat":"label","speakerIdx":0,"emotion":"happy|curious|surprised|excited|thinking","shot":"' + (isDialogueHint ? 'two-shot' : 'speaker-closeup') + '|phone-demo|cta-finale","demoStepIdx":0,"duration":' + perSceneSec + ',"narration":"natural spoken US English"}]}',
        "Rules: 1) HIGH-STAKES FIRST 3-5 SECONDS (SCENE 1 IS EVERYTHING): Make Scene 1 impossible to scroll past! Hook the viewer in the FIRST 4 WORDS using real personal stakes (wasted money, lost hours, or a specific costly mistake tied directly to THIS exact business — e.g. 'Before you spend another dollar on...', 'Stop wasting...', 'I wasted hundreds before I caught...'; NEVER slow warm-ups or generic filler). Keep Scene 1 punchy (10-16 words) with an open curiosity loop that pulls straight into Scene 2. Set hookHeadline to 3-5 bold curiosity words (max 32 chars, e.g. 'BEFORE YOU OVERPAY AGAIN'). " +
          "2) NATURAL, HUMAN, EDUCATED PERSUASION (MANDATORY): Sound like a real, articulate, experienced person talking naturally out loud — NEVER like a stiff brochure or robotic sales script with pasted-in buzzwords! NEVER use clunky phrases like 'effortlessly outclasses', 'decisively outperforms', 'unbeatable value', 'far superior craftsmanship', or 'engineered to be', and NEVER use juvenile slang ('say less', 'bro', 'dude'). Instead, weave clear, persuasive value and side-by-side comparisons naturally into fluid everyday conversation (backed by 1-2 real domain details so viewers genuinely trust why this beats standard competitors). " +
          (isDialogueHint
            ? "2) 2-PERSON DIALOGUE: Set isDialogue=true, provide 2 characters in cast with distinct voices, alternate speakerIdx 0 and 1, and keep strict continuity so nobody reacts to something not yet mentioned. "
            : "2) STRICT SOLO FIRST-PERSON POV: Set isDialogue=false, 1 character in cast, speakerIdx=0 on every scene. Talk straight to the camera in first person ('I' / 'we' talking to 'you'). NEVER speak in third person ('he', 'she', or own name) and NEVER reply as if an invisible second person spoke. ") +
          "3) NEVER echo meta-prompt instructions aloud. " +
          (quotedBrand ? `EXACT BRAND NAME: "${quotedBrand}" — use this exact spelling verbatim as brand and whenever spoken, never rename it. ` : "Use the exact brand/company name from the prompt verbatim — never rename it. ") +
          "4) VOICE-CLEAN SPOKEN ENGLISH: Write poised, natural conversational sentences with contractions (it's, don't, you'll), zero slashes or weird abbreviations (write 'twenty four seven', 'five star', 'sixty seconds', 'versus'), no ellipses, no tongue-twisters. NEVER say character names in narration and NEVER put 'Name:' or 'Host:' prefixes inside narration. Mention the brand 1-2 times naturally. On recommendations and CTAs always address the viewer with 'your' ('Start your ad today', 'Book your spot'), never 'start my ad', and spell 'ad' with one 'd'. Return exactly " + sceneCount + " scenes with cta-finale on the last scene."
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

    // 3. Stripe Checkout ($3/ad one-time credit OR $19/month Unlimited Pro subscription)
    if (body.action === "checkout") {
      const plan = body.plan === "pro" ? "pro" : "single";
      const stripeKey = process.env.STRIPE_SECRET_KEY;
      if (!stripeKey) {
        return jsonResponse({
          needsStripeSetup: true,
          error: "Stripe Checkout is almost ready — add STRIPE_SECRET_KEY in Vercel Project Settings -> Environment Variables to enable live $3/ad and $19/mo payments.",
        }, 503);
      }
      let baseReturn = "https://www.gavinakatiff.com/quick-create/";
      try {
        const parsed = new URL(String(body.returnUrl || ""));
        if (parsed.protocol === "https:" || parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
          baseReturn = `${parsed.origin}${parsed.pathname}`;
        }
      } catch { /* keep default */ }

      const params = new URLSearchParams();
      params.set("mode", plan === "pro" ? "subscription" : "payment");
      params.set("success_url", `${baseReturn}?qc_checkout=success&session_id={CHECKOUT_SESSION_ID}`);
      params.set("cancel_url", `${baseReturn}?qc_checkout=canceled`);
      params.set("allow_promotion_codes", "true");
      params.set("metadata[app]", "quick-create");
      params.set("metadata[plan]", plan);
      params.set("line_items[0][quantity]", "1");
      if (plan === "pro") {
        params.set("subscription_data[metadata][app]", "quick-create");
        params.set("subscription_data[metadata][plan]", "pro");
        const proPriceId = String(process.env.STRIPE_PRO_PRICE_ID || "").trim();
        if (proPriceId) {
          params.set("line_items[0][price]", proPriceId);
        } else {
          params.set("line_items[0][price_data][currency]", "usd");
          params.set("line_items[0][price_data][unit_amount]", "1900");
          params.set("line_items[0][price_data][recurring][interval]", "month");
          params.set("line_items[0][price_data][product_data][name]", "Quick Create Pro — Unlimited Monthly Ads");
          params.set("line_items[0][price_data][product_data][description]", "Unlimited animated commercial videos every month, 18 scenes, 10 voices, custom character builder & HD MP4 export.");
        }
      } else {
        params.set("customer_creation", "always");
        const singlePriceId = String(process.env.STRIPE_SINGLE_PRICE_ID || "").trim();
        if (singlePriceId) {
          params.set("line_items[0][price]", singlePriceId);
        } else {
          params.set("line_items[0][price_data][currency]", "usd");
          params.set("line_items[0][price_data][unit_amount]", "300");
          params.set("line_items[0][price_data][product_data][name]", "Quick Create — 1 Animated Ad Credit");
          params.set("line_items[0][price_data][product_data][description]", "Create 1 complete lip-synced animated commercial video (10s, 30s, or 1 min) with HD MP4 export.");
        }
      }

      const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      });
      const data = await r.json();
      if (!r.ok || !data.url) {
        return jsonResponse({ error: (data.error && data.error.message) || "Could not start Stripe checkout" }, 502);
      }
      return jsonResponse({ url: data.url, sessionId: data.id }, 200);
    }

    // 4. Restore active Quick Create Pro subscription on any browser/device by buyer email
    if (body.action === "restore-purchase") {
      const email = String(body.email || "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return jsonResponse({ restored: false, error: "Please enter a valid email address." }, 400);
      }
      const stripeKey = process.env.STRIPE_SECRET_KEY;
      if (!stripeKey) {
        return jsonResponse({ restored: false, needsStripeSetup: true, error: "Stripe is not configured on this server yet." }, 503);
      }
      const custRes = await fetch(`https://api.stripe.com/v1/customers?email=${encodeURIComponent(email)}&limit=5`, {
        headers: { Authorization: `Bearer ${stripeKey}` },
      });
      const custData = await custRes.json();
      if (!custRes.ok) {
        return jsonResponse({ restored: false, error: (custData.error && custData.error.message) || "Could not look up Stripe customer" }, 502);
      }
      const customers = Array.isArray(custData.data) ? custData.data : [];
      for (const cust of customers) {
        const subRes = await fetch(`https://api.stripe.com/v1/subscriptions?customer=${encodeURIComponent(cust.id)}&status=all&limit=10`, {
          headers: { Authorization: `Bearer ${stripeKey}` },
        });
        const subData = await subRes.json();
        const subs = Array.isArray(subData.data) ? subData.data : [];
        for (const sub of subs) {
          if (sub.status !== "active" && sub.status !== "trialing") continue;
          const isQcSub = (sub.metadata && sub.metadata.app === "quick-create") ||
            (sub.items && Array.isArray(sub.items.data) && sub.items.data.some((it) => it.price && Number(it.price.unit_amount) === 1900));
          if (!isQcSub) continue;
          const periodEndMs = Number(sub.current_period_end)
            ? (Number(sub.current_period_end) * 1000 + 24 * 60 * 60 * 1000)
            : (Date.now() + 32 * 24 * 60 * 60 * 1000);
          return jsonResponse({
            restored: true,
            plan: "pro",
            customerId: cust.id,
            customerEmail: email,
            expiresAt: periodEndMs,
          }, 200);
        }
      }
      return jsonResponse({ restored: false, error: "No active Quick Create Pro subscription found for that email." }, 404);
    }

    // 5. Stripe Customer Billing Portal (let Pro subscribers manage card or cancel anytime)
    if (body.action === "customer-portal") {
      const stripeKey = process.env.STRIPE_SECRET_KEY;
      if (!stripeKey) {
        return jsonResponse({ needsStripeSetup: true, error: "Stripe is not configured on this server yet." }, 503);
      }
      let customerId = String(body.customerId || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      if (!/^cus_[A-Za-z0-9]+$/.test(customerId) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        const custRes = await fetch(`https://api.stripe.com/v1/customers?email=${encodeURIComponent(email)}&limit=1`, {
          headers: { Authorization: `Bearer ${stripeKey}` },
        });
        const custData = await custRes.json();
        if (custRes.ok && Array.isArray(custData.data) && custData.data[0]) {
          customerId = custData.data[0].id;
        }
      }
      if (!/^cus_[A-Za-z0-9]+$/.test(customerId)) {
        return jsonResponse({ error: "No Stripe customer found yet — restore with your billing email first." }, 400);
      }
      let returnUrl = "https://www.gavinakatiff.com/quick-create/";
      try {
        const parsed = new URL(String(body.returnUrl || ""));
        if (parsed.protocol === "https:" || parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
          returnUrl = `${parsed.origin}${parsed.pathname}`;
        }
      } catch { /* keep default */ }

      const pParams = new URLSearchParams();
      pParams.set("customer", customerId);
      pParams.set("return_url", returnUrl);
      const r = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: pParams.toString(),
      });
      const data = await r.json();
      if (!r.ok || !data.url) {
        return jsonResponse({ error: (data.error && data.error.message) || "Could not open Stripe billing portal (enable Customer Portal in Stripe Dashboard -> Settings -> Billing)." }, 502);
      }
      return jsonResponse({ url: data.url }, 200);
    }

    return jsonResponse({ error: "Unsupported action" }, 400);
  } catch (err) {
    console.error("[quick-create POST error]", err);
    return jsonResponse({ error: err.message || "Unexpected server error" }, 500);
  }
}
