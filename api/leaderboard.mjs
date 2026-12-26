/**
 * Vercel Serverless Function for Pow Day Dual Per-Run Leaderboards (Distance + Score).
 * Tracks two independent Top-25 boards per run:
 *   - "distance": ranked by furthest distance (meters), tie-broken by score
 *   - "score":    ranked by highest score, tie-broken by distance
 * Persists via Upstash Redis (UPSTASH_REDIS_REST_URL / KV_REST_API_URL) with
 * graceful Fluid Compute warm-memory fallback when no Redis store is linked yet.
 */

const VALID_TRAILS = new Set(["green", "blue", "black", "double-black", "triple-black"]);
const VALID_RIDE_STYLES = new Set(["ski", "snowboard", "yeti", "blake", "tube"]);
const MAX_ENTRIES_PER_TRAIL = 25;
const REDIS_KEY_PREFIX = "powday:lb:v2:";

// Warm-instance fallback store keyed by "<metric>:<trail>"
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

function isBetterEntry(candidate, existing, metric) {
  if (!existing) return true;
  if (metric === "score") {
    return (
      candidate.score > existing.score ||
      (candidate.score === existing.score && candidate.distance > existing.distance)
    );
  }
  return (
    candidate.distance > existing.distance ||
    (candidate.distance === existing.distance && candidate.score > existing.score)
  );
}

function normalizeEntries(list, metric) {
  if (!Array.isArray(list)) return [];
  const byUser = new Map();
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const username = sanitizeUsername(item.username);
    const distance = Math.floor(Number(item.distance) || 0);
    const score = Math.floor(Number(item.score) || 0);
    if (!username) continue;
    if (metric === "distance" && (distance <= 0 || distance > 500000)) continue;
    if (metric === "score" && (score <= 0 || score > 50000000)) continue;

    const key = username.toLowerCase();
    const entry = {
      username,
      distance: Math.max(0, Math.min(500000, distance)),
      score: Math.max(0, Math.min(50000000, score)),
      rideStyle: VALID_RIDE_STYLES.has(item.rideStyle) ? item.rideStyle : "ski",
      updatedAt: Number(item.updatedAt) || Date.now(),
    };
    if (isBetterEntry(entry, byUser.get(key), metric)) {
      byUser.set(key, entry);
    }
  }
  return Array.from(byUser.values())
    .sort((a, b) => {
      if (metric === "score") {
        return b.score - a.score || b.distance - a.distance || a.updatedAt - b.updatedAt;
      }
      return b.distance - a.distance || b.score - a.score || a.updatedAt - b.updatedAt;
    })
    .slice(0, MAX_ENTRIES_PER_TRAIL);
}

async function loadBoard(metric, trailId) {
  const storeKey = `${metric}:${trailId}`;
  const cfg = getRedisConfig();
  if (cfg) {
    const raw = await redisCommand(cfg, ["GET", `${REDIS_KEY_PREFIX}${storeKey}`]);
    if (!raw) return { entries: [], mode: "global" };
    try {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      return { entries: normalizeEntries(parsed, metric), mode: "global" };
    } catch {
      return { entries: [], mode: "global" };
    }
  }
  return {
    entries: normalizeEntries(memoryStore.get(storeKey) || [], metric),
    mode: "shared",
  };
}

async function saveBoard(metric, trailId, entries) {
  const storeKey = `${metric}:${trailId}`;
  const clean = normalizeEntries(entries, metric);
  const cfg = getRedisConfig();
  if (cfg) {
    await redisCommand(cfg, ["SET", `${REDIS_KEY_PREFIX}${storeKey}`, JSON.stringify(clean)]);
    return { entries: clean, mode: "global" };
  }
  memoryStore.set(storeKey, clean);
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
      const [distRes, scoreRes] = await Promise.all([
        loadBoard("distance", trail),
        loadBoard("score", trail),
      ]);
      return jsonResponse({
        trail,
        distanceEntries: distRes.entries,
        scoreEntries: scoreRes.entries,
        entries: distRes.entries,
        mode: distRes.mode,
      });
    }

    const distanceBoards = {};
    const scoreBoards = {};
    let mode = "shared";
    await Promise.all(
      Array.from(VALID_TRAILS).map(async (id) => {
        const [d, s] = await Promise.all([loadBoard("distance", id), loadBoard("score", id)]);
        distanceBoards[id] = d.entries;
        scoreBoards[id] = s.entries;
        mode = d.mode;
      })
    );
    return jsonResponse({ distanceBoards, scoreBoards, mode });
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
    const rideStyle = body && VALID_RIDE_STYLES.has(body.rideStyle) ? body.rideStyle : "ski";

    if (!VALID_TRAILS.has(trail)) {
      return jsonResponse({ error: "Invalid trail id" }, 400);
    }
    if (!username) {
      return jsonResponse({ error: "Username must be 2-18 valid characters" }, 400);
    }
    if (distance <= 0 || distance > 500000) {
      return jsonResponse({ error: "Invalid distance" }, 400);
    }

    const submission = {
      username,
      distance,
      score: Math.max(0, Math.min(50000000, score)),
      rideStyle,
      updatedAt: Date.now(),
    };

    const [curDist, curScore] = await Promise.all([
      loadBoard("distance", trail),
      loadBoard("score", trail),
    ]);

    const [savedDist, savedScore] = await Promise.all([
      saveBoard("distance", trail, curDist.entries.concat([submission])),
      submission.score > 0
        ? saveBoard("score", trail, curScore.entries.concat([submission]))
        : Promise.resolve(curScore),
    ]);

    const lower = username.toLowerCase();
    const dIdx = savedDist.entries.findIndex((e) => e.username.toLowerCase() === lower);
    const sIdx = savedScore.entries.findIndex((e) => e.username.toLowerCase() === lower);

    return jsonResponse({
      trail,
      distanceEntries: savedDist.entries,
      scoreEntries: savedScore.entries,
      distanceRank: dIdx >= 0 ? dIdx + 1 : null,
      scoreRank: sIdx >= 0 ? sIdx + 1 : null,
      entries: savedDist.entries,
      rank: dIdx >= 0 ? dIdx + 1 : null,
      mode: savedDist.mode,
    });
  } catch (err) {
    console.error("[pow-day leaderboard POST error]", err);
    return jsonResponse({ error: "Failed to submit score" }, 500);
  }
}
