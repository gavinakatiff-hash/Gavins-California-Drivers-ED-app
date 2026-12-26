/**
 * Vercel Serverless Function for Pow Day Per-Run Distance Leaderboard.
 * Supports persistent Upstash Redis (via UPSTASH_REDIS_REST_URL / KV_REST_API_URL)
 * with graceful Fluid Compute warm-memory fallback when no Redis store is linked yet.
 */

const VALID_TRAILS = new Set(["green", "blue", "black", "double-black", "triple-black"]);
const MAX_ENTRIES_PER_TRAIL = 25;
const REDIS_KEY_PREFIX = "powday:lb:v1:";

// Warm-instance fallback store when Redis env vars are not yet provisioned
const memoryStore = new Map();

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

async function redisCommand(cfg, args) {
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) {
    throw new Error(`Redis HTTP ${res.status}`);
  }
  const data = await res.json();
  if (data && data.error) {
    throw new Error(String(data.error));
  }
  return data ? data.result : null;
}

function sanitizeUsername(raw) {
  if (typeof raw !== "string") return "";
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9 _-]/g, "")
    .replace(/\s+/g, " ")
    .slice(0, 18)
    .trim();
  return cleaned.length >= 2 ? cleaned : "";
}

function normalizeEntries(list) {
  if (!Array.isArray(list)) return [];
  const byUser = new Map();
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const username = sanitizeUsername(item.username);
    const distance = Math.floor(Number(item.distance) || 0);
    const score = Math.floor(Number(item.score) || 0);
    if (!username || distance <= 0 || distance > 500000) continue;
    const key = username.toLowerCase();
    const prev = byUser.get(key);
    const entry = {
      username,
      distance,
      score: Math.max(0, Math.min(50000000, score)),
      rideStyle: item.rideStyle === "snowboard" ? "snowboard" : "ski",
      updatedAt: Number(item.updatedAt) || Date.now(),
    };
    if (!prev || entry.distance > prev.distance || (entry.distance === prev.distance && entry.score > prev.score)) {
      byUser.set(key, entry);
    }
  }
  return Array.from(byUser.values())
    .sort((a, b) => b.distance - a.distance || b.score - a.score || a.updatedAt - b.updatedAt)
    .slice(0, MAX_ENTRIES_PER_TRAIL);
}

async function loadTrailBoard(trailId) {
  const cfg = getRedisConfig();
  if (cfg) {
    const raw = await redisCommand(cfg, ["GET", `${REDIS_KEY_PREFIX}${trailId}`]);
    if (!raw) return { entries: [], mode: "global" };
    try {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      return { entries: normalizeEntries(parsed), mode: "global" };
    } catch {
      return { entries: [], mode: "global" };
    }
  }
  return {
    entries: normalizeEntries(memoryStore.get(trailId) || []),
    mode: "shared",
  };
}

async function saveTrailBoard(trailId, entries) {
  const clean = normalizeEntries(entries);
  const cfg = getRedisConfig();
  if (cfg) {
    await redisCommand(cfg, ["SET", `${REDIS_KEY_PREFIX}${trailId}`, JSON.stringify(clean)]);
    return { entries: clean, mode: "global" };
  }
  memoryStore.set(trailId, clean);
  return { entries: clean, mode: "shared" };
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const trail = url.searchParams.get("trail");

    if (trail) {
      if (!VALID_TRAILS.has(trail)) {
        return jsonResponse({ error: "Invalid trail id" }, 400);
      }
      const { entries, mode } = await loadTrailBoard(trail);
      return jsonResponse({ trail, entries, mode });
    }

    const boards = {};
    let mode = "shared";
    await Promise.all(
      Array.from(VALID_TRAILS).map(async (id) => {
        const res = await loadTrailBoard(id);
        boards[id] = res.entries;
        mode = res.mode;
      })
    );
    return jsonResponse({ boards, mode });
  } catch (err) {
    console.error("[pow-day leaderboard GET error]", err);
    return jsonResponse({ error: "Failed to load leaderboard" }, 500);
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const trail = body && typeof body.trail === "string" ? body.trail : "";
    const username = sanitizeUsername(body && body.username);
    const distance = Math.floor(Number(body && body.distance) || 0);
    const score = Math.floor(Number(body && body.score) || 0);
    const rideStyle = body && body.rideStyle === "snowboard" ? "snowboard" : "ski";

    if (!VALID_TRAILS.has(trail)) {
      return jsonResponse({ error: "Invalid trail id" }, 400);
    }
    if (!username) {
      return jsonResponse({ error: "Username must be 2-18 valid characters" }, 400);
    }
    if (distance <= 0 || distance > 500000) {
      return jsonResponse({ error: "Invalid distance" }, 400);
    }

    const current = await loadTrailBoard(trail);
    const nextList = current.entries.concat([
      {
        username,
        distance,
        score: Math.max(0, Math.min(50000000, score)),
        rideStyle,
        updatedAt: Date.now(),
      },
    ]);
    const saved = await saveTrailBoard(trail, nextList);
    const rankIndex = saved.entries.findIndex(
      (e) => e.username.toLowerCase() === username.toLowerCase()
    );

    return jsonResponse({
      trail,
      entries: saved.entries,
      rank: rankIndex >= 0 ? rankIndex + 1 : null,
      mode: saved.mode,
    });
  } catch (err) {
    console.error("[pow-day leaderboard POST error]", err);
    return jsonResponse({ error: "Failed to submit score" }, 500);
  }
}
