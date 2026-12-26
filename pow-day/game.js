(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  // UI Elements
  const hudEl = document.getElementById("hud");
  const dockEl = document.getElementById("controls-dock");
  const trickDockEl = document.getElementById("trick-dock");
  const startScreenEl = document.getElementById("screen-start");
  const pauseScreenEl = document.getElementById("screen-pause");
  const gameOverScreenEl = document.getElementById("screen-gameover");
  const shopScreenEl = document.getElementById("screen-shop");
  const lbScreenEl = document.getElementById("screen-leaderboard");
  const usernameScreenEl = document.getElementById("screen-username");
  const lbRowsEl = document.getElementById("lb-rows");
  const lbModeBadgeEl = document.getElementById("lb-mode-badge");
  const lbSubtitleBadgeEl = document.getElementById("lb-subtitle-badge");
  const lbColPrimaryEl = document.getElementById("lb-col-primary");
  const lbColSecondaryEl = document.getElementById("lb-col-secondary");
  const lbUserBestEl = document.getElementById("lb-user-best");
  const lbRankBannerEl = document.getElementById("lb-rank-banner");
  const lbMetricTabButtons = Array.from(document.querySelectorAll(".lb-metric-tab"));
  const lbTrailTabButtons = Array.from(document.querySelectorAll(".lb-trail-tab"));
  const usernameFormEl = document.getElementById("username-form");
  const usernameInputEl = document.getElementById("username-input");
  const usernameErrorEl = document.getElementById("username-error");
  const btnRandomUsername = document.getElementById("btn-random-username");
  const btnUsernameCancel = document.getElementById("btn-username-cancel");
  const usernameDisplayEls = Array.from(document.querySelectorAll("[data-username-display]"));
  const editUsernameButtons = Array.from(document.querySelectorAll("[data-edit-username]"));
  const btnLbStart = document.getElementById("btn-lb-start");
  const btnLbPause = document.getElementById("btn-lb-pause");
  const btnLbGameover = document.getElementById("btn-lb-gameover");
  const btnLbClose = document.getElementById("btn-lb-close");
  const btnLbDone = document.getElementById("btn-lb-done");
  const shopPreviewCanvas = document.getElementById("shop-preview-canvas");
  const shopPreviewCtx = shopPreviewCanvas ? shopPreviewCanvas.getContext("2d") : null;
  const shopPreviewFrameEl = shopPreviewCanvas ? shopPreviewCanvas.parentElement : null;
  const shopPreviewBadgeEl = document.getElementById("shop-preview-badge");
  const shopItemsGridEl = document.getElementById("shop-items-grid");
  const shopBankCoinsEl = document.getElementById("shop-bank-coins");
  const eqSkiNameEl = document.getElementById("eq-ski-name");
  const eqSkiLabelEl = document.getElementById("eq-ski-label");
  const eqPoleNameEl = document.getElementById("eq-pole-name");
  const eqPoleRowEl = document.getElementById("eq-pole-row");
  const eqOutfitNameEl = document.getElementById("eq-outfit-name");
  const shopTabButtons = Array.from(document.querySelectorAll(".shop-tab"));
  const shopTabSkisEl = document.getElementById("shop-tab-skis");
  const shopTabPolesEl = document.getElementById("shop-tab-poles");
  const rideStyleButtons = Array.from(document.querySelectorAll("[data-ride-style]"));
  const playAgainLabelEl = document.getElementById("play-again-label");
  const bankDisplayEls = Array.from(document.querySelectorAll("[data-bank-display]"));

  const hudScoreEl = document.getElementById("hud-score");
  const hudCoinsEl = document.getElementById("hud-coins");
  const hudDistanceEl = document.getElementById("hud-distance");
  const hudBestEl = document.getElementById("hud-best");
  const hudLivesEl = document.getElementById("hud-lives");

  const comboBannerEl = document.getElementById("combo-banner");
  const comboMultEl = document.getElementById("combo-mult");
  const comboPointsEl = document.getElementById("combo-points");
  const comboListEl = document.getElementById("combo-list");

  const finalScoreEl = document.getElementById("final-score");
  const finalCoinsEl = document.getElementById("final-coins");
  const finalDistanceEl = document.getElementById("final-distance");
  const finalTricksEl = document.getElementById("final-tricks");
  const finalComboEl = document.getElementById("final-combo");
  const finalBestEl = document.getElementById("final-best");
  const newRecordBannerEl = document.getElementById("new-record-banner");

  const btnStart = document.getElementById("btn-start");
  const btnResume = document.getElementById("btn-resume");
  const btnRestartPause = document.getElementById("btn-restart-pause");
  const btnPlayAgain = document.getElementById("btn-play-again");
  const btnMusicToggles = Array.from(document.querySelectorAll("[data-music-toggle]"));
  const musicSliders = Array.from(document.querySelectorAll("[data-music-slider]"));
  const musicPctEls = Array.from(document.querySelectorAll("[data-music-pct]"));
  const trackNameEls = Array.from(document.querySelectorAll("[data-track-name]"));
  const btnMute = document.getElementById("btn-mute");
  const btnPause = document.getElementById("btn-pause");
  const btnShopStart = document.getElementById("btn-shop-start");
  const btnShopPause = document.getElementById("btn-shop-pause");
  const btnShopGameover = document.getElementById("btn-shop-gameover");
  const btnShopClose = document.getElementById("btn-shop-close");
  const btnShopDone = document.getElementById("btn-shop-done");
  const btnChangeRun = document.getElementById("btn-change-run");

  const trailButtons = Array.from(document.querySelectorAll(".trail-btn"));
  const trailInfoTitleEl = document.getElementById("trail-info-title");
  const trailInfoDescEl = document.getElementById("trail-info-desc");
  const trailInfoBonusEl = document.getElementById("trail-info-bonus");
  const hudTrailPillEl = document.getElementById("hud-trail-pill");
  const hudTrailIconEl = document.getElementById("hud-trail-icon");
  const hudTrailNameEl = document.getElementById("hud-trail-name");
  const hudSwitchPillEl = document.getElementById("hud-switch-pill");
  const btn180LabelEl = document.getElementById("btn-180-label");
  const gameoverTrailTagEl = document.getElementById("gameover-trail-tag");

  const trickButtons = Array.from(document.querySelectorAll(".trick-btn"));
  const actionButtons = Array.from(document.querySelectorAll(".action-btn"));

  const audio = new window.SkiAudio();

  const STORAGE_KEY = "pow_day_high_score_v1";
  const SHOP_STORAGE_KEY = "pow_day_shop_v1";
  const TRAIL_STORAGE_KEY = "pow_day_selected_trail_v1";
  const RIDE_STYLE_STORAGE_KEY = "pow_day_ride_style_v1";
  const USERNAME_COOKIE_NAME = "pow_day_username";
  const USERNAME_FALLBACK_KEY = "pow_day_username_v1";
  const LEADERBOARD_STORAGE_KEY = "pow_day_leaderboard_v2";
  const LEGACY_LEADERBOARD_STORAGE_KEY = "pow_day_leaderboard_v1";

  const RANDOM_RIDER_NAMES = [
    "PowderKing",
    "SwitchShredder",
    "Cork9Legend",
    "AlpineGhost",
    "FreshTracks",
    "KickerBoss",
    "GlacierCarver",
    "JapanGrabber",
    "SummitSniper",
    "PowChaser",
    "BackcountryPro",
    "RailWizard",
  ];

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

  function getCookie(name) {
    try {
      const pairs = (document.cookie || "").split(";");
      const prefix = `${name}=`;
      for (let i = 0; i < pairs.length; i++) {
        const part = pairs[i].trim();
        if (part.startsWith(prefix)) {
          return decodeURIComponent(part.slice(prefix.length));
        }
      }
    } catch {
      // Ignore cookie read errors
    }
    return "";
  }

  function setCookie(name, value, days = 365) {
    try {
      const maxAge = Math.floor(days * 86400);
      document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
    } catch {
      // Ignore cookie write errors
    }
  }

  function loadSavedUsername() {
    const fromCookie = sanitizeUsername(getCookie(USERNAME_COOKIE_NAME));
    if (fromCookie) return fromCookie;
    try {
      const fromStorage = sanitizeUsername(localStorage.getItem(USERNAME_FALLBACK_KEY) || "");
      if (fromStorage) {
        setCookie(USERNAME_COOKIE_NAME, fromStorage, 365);
        return fromStorage;
      }
    } catch {
      // Ignore storage errors
    }
    return "";
  }

  function saveUsername(name) {
    const clean = sanitizeUsername(name);
    if (!clean) return "";
    setCookie(USERNAME_COOKIE_NAME, clean, 365);
    try {
      localStorage.setItem(USERNAME_FALLBACK_KEY, clean);
    } catch {
      // Ignore storage errors
    }
    return clean;
  }

  let playerUsername = loadSavedUsername();
  let usernameModalOpen = false;
  let usernameReturnTarget = "title"; // "title" | "leaderboard"

  function updateUsernameDisplays() {
    const label = playerUsername || "Rider";
    usernameDisplayEls.forEach((el) => {
      el.textContent = label;
    });
  }

  function openUsernameModal(allowCancel = false, returnTarget = "title") {
    usernameModalOpen = true;
    usernameReturnTarget = returnTarget;
    if (usernameErrorEl) usernameErrorEl.classList.add("hidden");
    if (btnUsernameCancel) btnUsernameCancel.classList.toggle("hidden", !allowCancel);
    if (usernameInputEl) {
      usernameInputEl.value = playerUsername || "";
    }
    if (usernameScreenEl) {
      usernameScreenEl.classList.remove("hidden");
    }
    if (usernameInputEl && typeof usernameInputEl.focus === "function") {
      setTimeout(() => {
        usernameInputEl.focus();
        if (typeof usernameInputEl.select === "function") usernameInputEl.select();
      }, 30);
    }
  }

  function closeUsernameModal() {
    usernameModalOpen = false;
    if (usernameScreenEl) usernameScreenEl.classList.add("hidden");
    if (usernameReturnTarget === "leaderboard" && leaderboardOpen) {
      renderLeaderboard();
    }
  }

  // Dual Per-Run Leaderboards (Distance + Score, merged API + localStorage)
  function emptyTrailMap() {
    return { green: [], blue: [], black: [], "double-black": [], "triple-black": [] };
  }

  function loadLocalLeaderboards() {
    const base = { distance: emptyTrailMap(), score: emptyTrailMap() };
    try {
      const rawV2 = localStorage.getItem(LEADERBOARD_STORAGE_KEY);
      if (rawV2) {
        const parsed = JSON.parse(rawV2);
        if (parsed && typeof parsed === "object") {
          ["distance", "score"].forEach((metric) => {
            if (parsed[metric] && typeof parsed[metric] === "object") {
              Object.keys(base[metric]).forEach((id) => {
                if (Array.isArray(parsed[metric][id])) {
                  base[metric][id] = mergeLeaderboardEntries(parsed[metric][id], [], metric);
                }
              });
            }
          });
          return base;
        }
      }
      // Migrate any existing v1 distance leaderboard entries into both boards
      const rawV1 = localStorage.getItem(LEGACY_LEADERBOARD_STORAGE_KEY);
      if (rawV1) {
        const parsedV1 = JSON.parse(rawV1);
        if (parsedV1 && typeof parsedV1 === "object") {
          Object.keys(base.distance).forEach((id) => {
            if (Array.isArray(parsedV1[id])) {
              base.distance[id] = mergeLeaderboardEntries(parsedV1[id], [], "distance");
              base.score[id] = mergeLeaderboardEntries(parsedV1[id], [], "score");
            }
          });
        }
      }
    } catch {
      // Ignore parse errors
    }
    return base;
  }

  function saveLocalLeaderboards() {
    try {
      localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(leaderboardBoards));
    } catch {
      // Ignore storage errors
    }
  }

  function mergeLeaderboardEntries(listA, listB, metric = "distance") {
    const combined = []
      .concat(Array.isArray(listA) ? listA : [])
      .concat(Array.isArray(listB) ? listB : []);
    const byUser = new Map();
    for (let i = 0; i < combined.length; i++) {
      const item = combined[i];
      if (!item || typeof item !== "object") continue;
      const username = sanitizeUsername(item.username);
      const distance = Math.floor(Number(item.distance) || 0);
      const sc = Math.floor(Number(item.score) || 0);
      if (!username) continue;
      if (metric === "distance" && distance <= 0) continue;
      if (metric === "score" && sc <= 0) continue;
      const key = username.toLowerCase();
      const prev = byUser.get(key);
      const entry = {
        username,
        distance: Math.max(0, distance),
        score: Math.max(0, sc),
        rideStyle: RIDE_STYLES[item.rideStyle] ? item.rideStyle : "ski",
        updatedAt: Number(item.updatedAt) || Date.now(),
      };
      const isBetter = !prev
        ? true
        : metric === "score"
          ? entry.score > prev.score || (entry.score === prev.score && entry.distance > prev.distance)
          : entry.distance > prev.distance || (entry.distance === prev.distance && entry.score > prev.score);
      if (isBetter) {
        byUser.set(key, entry);
      }
    }
    return Array.from(byUser.values())
      .sort((a, b) =>
        metric === "score"
          ? b.score - a.score || b.distance - a.distance || a.updatedAt - b.updatedAt
          : b.distance - a.distance || b.score - a.score || a.updatedAt - b.updatedAt
      )
      .slice(0, 25);
  }

  let leaderboardBoards = loadLocalLeaderboards();
  let leaderboardOpen = false;
  let leaderboardReturnMode = "title";
  let activeLeaderboardTrail = "blue";
  let activeLeaderboardMetric = "distance"; // "distance" | "score"
  let leaderboardApiMode = "local"; // "global" | "shared" | "local"

  function canUseLeaderboardApi() {
    try {
      return (
        typeof fetch === "function" &&
        typeof location !== "undefined" &&
        (location.protocol === "https:" || location.protocol === "http:")
      );
    } catch {
      return false;
    }
  }

  function updateLeaderboardModeBadge() {
    if (!lbModeBadgeEl) return;
    if (leaderboardApiMode === "global") {
      lbModeBadgeEl.textContent = "🌐 Global Board";
    } else if (leaderboardApiMode === "shared") {
      lbModeBadgeEl.textContent = "🏔️ Live Board";
    } else {
      lbModeBadgeEl.textContent = "🏔️ Local Board";
    }
  }

  function renderLeaderboard() {
    if (!lbRowsEl) return;
    updateLeaderboardModeBadge();

    const isScoreBoard = activeLeaderboardMetric === "score";
    if (lbSubtitleBadgeEl) {
      lbSubtitleBadgeEl.textContent = isScoreBoard ? "HIGHEST SCORE PER RUN" : "FURTHEST DISTANCE PER RUN";
    }
    if (lbColPrimaryEl) {
      lbColPrimaryEl.textContent = isScoreBoard ? "SCORE" : "FURTHEST";
    }
    if (lbColSecondaryEl) {
      lbColSecondaryEl.textContent = isScoreBoard ? "DISTANCE" : "SCORE";
    }

    lbMetricTabButtons.forEach((btn) => {
      const isAct = btn.dataset.lbMetric === activeLeaderboardMetric;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-selected", String(isAct));
    });

    lbTrailTabButtons.forEach((btn) => {
      const isAct = btn.dataset.lbTrail === activeLeaderboardTrail;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-selected", String(isAct));
    });

    const entries = (leaderboardBoards[activeLeaderboardMetric] && leaderboardBoards[activeLeaderboardMetric][activeLeaderboardTrail]) || [];
    const meKey = (playerUsername || "").toLowerCase();
    lbRowsEl.innerHTML = "";

    if (entries.length === 0) {
      const empty = document.createElement("div");
      empty.className = "lb-empty";
      const trailObj = TRAILS.find((t) => t.id === activeLeaderboardTrail) || TRAILS[1];
      empty.textContent = isScoreBoard
        ? `No score records on ${trailObj.label} (${trailObj.title}) yet. Drop in and claim #1!`
        : `No distance records on ${trailObj.label} (${trailObj.title}) yet. Drop in and claim #1!`;
      lbRowsEl.appendChild(empty);
    } else {
      entries.forEach((entry, idx) => {
        const rank = idx + 1;
        const isMe = Boolean(meKey && entry.username.toLowerCase() === meKey);
        const row = document.createElement("div");
        row.className = `lb-row${isMe ? " is-me" : ""}`;

        const rankEl = document.createElement("span");
        rankEl.className = `lb-rank${rank <= 3 ? ` rank-${rank}` : ""}`;
        rankEl.textContent = rank === 1 ? "🥇 #1" : rank === 2 ? "🥈 #2" : rank === 3 ? "🥉 #3" : `#${rank}`;

        const riderEl = document.createElement("span");
        riderEl.className = "lb-rider";
        const iconSpan = document.createElement("span");
        iconSpan.textContent = getRideMeta(entry.rideStyle).icon;
        const nameSpan = document.createElement("span");
        nameSpan.className = "lb-rider-name";
        nameSpan.textContent = entry.username;
        riderEl.appendChild(iconSpan);
        riderEl.appendChild(nameSpan);
        if (isMe) {
          const youTag = document.createElement("span");
          youTag.className = "lb-you-tag";
          youTag.textContent = "YOU";
          riderEl.appendChild(youTag);
        }

        const primaryEl = document.createElement("span");
        primaryEl.className = `lb-primary-val${isScoreBoard ? " is-score" : ""}`;
        primaryEl.textContent = isScoreBoard
          ? entry.score.toLocaleString()
          : `${entry.distance.toLocaleString()}m`;

        const secondaryEl = document.createElement("span");
        secondaryEl.className = "lb-secondary-val";
        secondaryEl.textContent = isScoreBoard
          ? `${entry.distance.toLocaleString()}m`
          : entry.score.toLocaleString();

        row.appendChild(rankEl);
        row.appendChild(riderEl);
        row.appendChild(primaryEl);
        row.appendChild(secondaryEl);
        lbRowsEl.appendChild(row);
      });
    }

    if (lbUserBestEl) {
      const myIdx = meKey ? entries.findIndex((e) => e.username.toLowerCase() === meKey) : -1;
      const trailObj = TRAILS.find((t) => t.id === activeLeaderboardTrail) || TRAILS[1];
      if (myIdx >= 0) {
        lbUserBestEl.textContent = isScoreBoard
          ? `Your best score on ${trailObj.label}: #${myIdx + 1} • ${entries[myIdx].score.toLocaleString()} pts`
          : `Your furthest on ${trailObj.label}: #${myIdx + 1} • ${entries[myIdx].distance.toLocaleString()}m`;
      } else {
        lbUserBestEl.textContent = isScoreBoard
          ? `Your best score on ${trailObj.label}: Not ranked yet`
          : `Your furthest on ${trailObj.label}: Not ranked yet`;
      }
    }
  }

  function fetchLeaderboardForTrail(trailId) {
    if (!canUseLeaderboardApi()) return;
    fetch(`/api/leaderboard?trail=${encodeURIComponent(trailId)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const dList = Array.isArray(data.distanceEntries)
          ? data.distanceEntries
          : Array.isArray(data.entries)
            ? data.entries
            : [];
        const sList = Array.isArray(data.scoreEntries) ? data.scoreEntries : [];
        leaderboardBoards.distance[trailId] = mergeLeaderboardEntries(dList, leaderboardBoards.distance[trailId], "distance");
        leaderboardBoards.score[trailId] = mergeLeaderboardEntries(sList, leaderboardBoards.score[trailId], "score");
        saveLocalLeaderboards();
        if (data.mode === "global" || data.mode === "shared") {
          leaderboardApiMode = data.mode;
        }
        if (leaderboardOpen && activeLeaderboardTrail === trailId) {
          renderLeaderboard();
        }
      })
      .catch(() => {
        // Offline / local fallback already rendered
      });
  }

  function submitRunToLeaderboard(trailId, dist, finalSc) {
    const cleanName = sanitizeUsername(playerUsername);
    const cleanDist = Math.floor(Number(dist) || 0);
    const cleanScore = Math.floor(Number(finalSc) || 0);
    if (!cleanName || cleanDist <= 0) {
      if (lbRankBannerEl) lbRankBannerEl.classList.add("hidden");
      return;
    }

    const entry = {
      username: cleanName,
      distance: cleanDist,
      score: Math.max(0, cleanScore),
      rideStyle,
      updatedAt: Date.now(),
    };
    leaderboardBoards.distance[trailId] = mergeLeaderboardEntries(leaderboardBoards.distance[trailId], [entry], "distance");
    if (entry.score > 0) {
      leaderboardBoards.score[trailId] = mergeLeaderboardEntries(leaderboardBoards.score[trailId], [entry], "score");
    }
    saveLocalLeaderboards();

    const showRankBanner = () => {
      if (!lbRankBannerEl) return;
      const lower = cleanName.toLowerCase();
      const dEntries = leaderboardBoards.distance[trailId] || [];
      const sEntries = leaderboardBoards.score[trailId] || [];
      const dIdx = dEntries.findIndex((e) => e.username.toLowerCase() === lower);
      const sIdx = sEntries.findIndex((e) => e.username.toLowerCase() === lower);
      const trailObj = TRAILS.find((t) => t.id === trailId) || TRAILS[1];
      const parts = [];
      if (dIdx >= 0 && dIdx < 10) parts.push(`#${dIdx + 1} DISTANCE (${dEntries[dIdx].distance.toLocaleString()}m)`);
      if (sIdx >= 0 && sIdx < 10) parts.push(`#${sIdx + 1} SCORE (${sEntries[sIdx].score.toLocaleString()})`);
      if (parts.length > 0) {
        lbRankBannerEl.textContent = `🏆 ${parts.join(" • ")} ON ${trailObj.label.toUpperCase()}`;
        lbRankBannerEl.classList.remove("hidden");
      } else {
        lbRankBannerEl.classList.add("hidden");
      }
    };

    showRankBanner();

    if (canUseLeaderboardApi()) {
      fetch("/api/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trail: trailId,
          username: cleanName,
          distance: cleanDist,
          score: entry.score,
          rideStyle,
        }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!data) return;
          if (Array.isArray(data.distanceEntries)) {
            leaderboardBoards.distance[trailId] = mergeLeaderboardEntries(data.distanceEntries, leaderboardBoards.distance[trailId], "distance");
          }
          if (Array.isArray(data.scoreEntries)) {
            leaderboardBoards.score[trailId] = mergeLeaderboardEntries(data.scoreEntries, leaderboardBoards.score[trailId], "score");
          }
          saveLocalLeaderboards();
          if (data.mode === "global" || data.mode === "shared") {
            leaderboardApiMode = data.mode;
          }
          showRankBanner();
          if (leaderboardOpen && activeLeaderboardTrail === trailId) {
            renderLeaderboard();
          }
        })
        .catch(() => {
          // Local leaderboard already saved
        });
    }
  }

  function openLeaderboard(fromMode, trailId) {
    audio.unlock();
    audio.setMusicDucked(true);
    leaderboardReturnMode = fromMode || mode;
    leaderboardOpen = true;
    activeLeaderboardTrail = trailId || selectedTrailId;
    startScreenEl.classList.add("hidden");
    pauseScreenEl.classList.add("hidden");
    gameOverScreenEl.classList.add("hidden");
    if (shopScreenEl) shopScreenEl.classList.add("hidden");
    if (lbScreenEl) lbScreenEl.classList.remove("hidden");
    renderLeaderboard();
    fetchLeaderboardForTrail(activeLeaderboardTrail);
  }

  function closeLeaderboard() {
    if (!leaderboardOpen) return;
    leaderboardOpen = false;
    audio.setMusicDucked(leaderboardReturnMode === "paused");
    if (lbScreenEl) lbScreenEl.classList.add("hidden");
    if (leaderboardReturnMode === "title") {
      startScreenEl.classList.remove("hidden");
    } else if (leaderboardReturnMode === "paused") {
      pauseScreenEl.classList.remove("hidden");
    } else if (leaderboardReturnMode === "gameover") {
      gameOverScreenEl.classList.remove("hidden");
    }
  }

  const RIDE_STYLES = {
    ski: {
      id: "ski",
      icon: "⛷️",
      tab: "⛷️ Skis (10)",
      eqLabel: "Skis:",
      playAgain: "SKI AGAIN",
      trailWidth: 3.5,
      previewTrail: 4.5,
      previewScale: 2.35,
      usesPoles: true,
    },
    snowboard: {
      id: "snowboard",
      icon: "🏂",
      tab: "🏂 Boards (10)",
      eqLabel: "Board:",
      playAgain: "SHRED AGAIN",
      trailWidth: 5.6,
      previewTrail: 6.8,
      previewScale: 2.35,
      usesPoles: false,
    },
    yeti: {
      id: "yeti",
      icon: "🐾",
      tab: "🐾 Yeti Style (10)",
      eqLabel: "Yeti Style:",
      playAgain: "RIDE YETI AGAIN",
      trailWidth: 7.5,
      previewTrail: 8.5,
      previewScale: 1.92,
      usesPoles: false,
    },
    blake: {
      id: "blake",
      icon: "🧑",
      tab: "🧑 Blake Hoodie (10)",
      eqLabel: "Blake Style:",
      playAgain: "RIDE BLAKE AGAIN",
      trailWidth: 6.4,
      previewTrail: 7.2,
      previewScale: 1.85,
      usesPoles: false,
    },
    tube: {
      id: "tube",
      icon: "🛷",
      tab: "🛷 Tubes (10)",
      eqLabel: "Tube:",
      playAgain: "TUBE AGAIN",
      trailWidth: 7.2,
      previewTrail: 8.2,
      previewScale: 2.2,
      usesPoles: false,
    },
  };

  function getRideMeta(style) {
    return RIDE_STYLES[style] || RIDE_STYLES.ski;
  }

  function loadRideStyle() {
    try {
      const saved = localStorage.getItem(RIDE_STYLE_STORAGE_KEY);
      return RIDE_STYLES[saved] ? saved : "ski";
    } catch {
      return "ski";
    }
  }

  function saveRideStyle(style) {
    try {
      localStorage.setItem(RIDE_STYLE_STORAGE_KEY, style);
    } catch {
      // Ignore storage errors
    }
  }

  let rideStyle = loadRideStyle();

  function updateRideStyleUI() {
    const meta = getRideMeta(rideStyle);
    const hidePoles = !meta.usesPoles;
    rideStyleButtons.forEach((btn) => {
      const active = btn.dataset.rideStyle === rideStyle;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
    if (shopTabSkisEl) {
      shopTabSkisEl.textContent = meta.tab;
    }
    if (shopTabPolesEl) {
      shopTabPolesEl.textContent = hidePoles ? "🥢 Poles (Ski)" : "🥢 Poles (10)";
      shopTabPolesEl.classList.toggle("tab-dimmed", hidePoles);
    }
    if (eqSkiLabelEl) {
      eqSkiLabelEl.textContent = meta.eqLabel;
    }
    if (eqPoleRowEl) {
      eqPoleRowEl.style.display = hidePoles ? "none" : "";
    }
    if (playAgainLabelEl) {
      playAgainLabelEl.textContent = meta.playAgain;
    }
    if (shopOpen) {
      if (hidePoles && activeShopTab === "poles") {
        activeShopTab = "skis";
      }
      renderShopItems();
    }
  }

  function setRideStyle(style, playFeedback = true) {
    const next = RIDE_STYLES[style] ? style : "ski";
    if (next === rideStyle) return;
    rideStyle = next;
    saveRideStyle(rideStyle);
    hoveredShopPreview = null;
    updateRideStyleUI();
    if (playFeedback) audio.playEquip();
  }

  // 5 Progressive Ski Runs: Green → Blue → Black → Double Black → Triple Black
  const TRAILS = [
    {
      id: "green",
      label: "Green",
      shortHud: "GREEN",
      symbol: "●",
      title: "Meadow Run",
      desc: "Gentle rollers, wide landings, and very few hazards.",
      bonusLabel: "♥♥♥ 3 Lives • 1x Score • 1x Coins",
      lives: 3,
      slope: 0.195,
      waveScale: 0.72,
      baseCruise: 335,
      minSpeed: 260,
      maxSpeed: 540,
      tuckMax: 630,
      speedRamp: 0.09,
      rampHeightScale: 0.92,
      obstacleChance: 0.12,
      doubleHazardChance: 0,
      segMin: 860,
      segVar: 320,
      scoreMult: 1.0,
      coinMult: 1,
      paletteOffset: 0.0,
      snowWind: 0.75,
    },
    {
      id: "blue",
      label: "Blue",
      shortHud: "BLUE",
      symbol: "■",
      title: "Alpine Cruiser",
      desc: "Balanced hills, clean kickers, and moderate boulders.",
      bonusLabel: "♥♥♥ 3 Lives • 1.25x Score • 1x Coins",
      lives: 3,
      slope: 0.235,
      waveScale: 1.0,
      baseCruise: 390,
      minSpeed: 295,
      maxSpeed: 625,
      tuckMax: 735,
      speedRamp: 0.14,
      rampHeightScale: 1.0,
      obstacleChance: 0.28,
      doubleHazardChance: 0.05,
      segMin: 780,
      segVar: 320,
      scoreMult: 1.25,
      coinMult: 1,
      paletteOffset: 0.12,
      snowWind: 1.0,
    },
    {
      id: "black",
      label: "Black",
      shortHud: "BLACK",
      symbol: "◆",
      title: "Ridge Chute",
      desc: "Steep drops, big kickers, and frequent boulder fields.",
      bonusLabel: "♥♥ 2 Lives • 1.6x Score • 1.5x Coins",
      lives: 2,
      slope: 0.28,
      waveScale: 1.24,
      baseCruise: 455,
      minSpeed: 345,
      maxSpeed: 710,
      tuckMax: 825,
      speedRamp: 0.18,
      rampHeightScale: 1.14,
      obstacleChance: 0.46,
      doubleHazardChance: 0.2,
      segMin: 710,
      segVar: 280,
      scoreMult: 1.6,
      coinMult: 1.5,
      paletteOffset: 1.0,
      snowWind: 1.38,
    },
    {
      id: "double-black",
      label: "Double Black",
      shortHud: "2x BLACK",
      symbol: "◆◆",
      title: "Avalanche Face",
      desc: "Blistering steep face, paired hazards, and twilight winds.",
      bonusLabel: "♥♥ 2 Lives • 2.2x Score • 2x Coins",
      lives: 2,
      slope: 0.33,
      waveScale: 1.48,
      baseCruise: 520,
      minSpeed: 395,
      maxSpeed: 795,
      tuckMax: 910,
      speedRamp: 0.22,
      rampHeightScale: 1.24,
      obstacleChance: 0.62,
      doubleHazardChance: 0.4,
      segMin: 650,
      segVar: 240,
      scoreMult: 2.2,
      coinMult: 2,
      paletteOffset: 1.72,
      snowWind: 1.8,
    },
    {
      id: "triple-black",
      label: "Triple Black",
      shortHud: "3x BLACK",
      symbol: "◆◆◆",
      title: "Doomsday Couloir",
      desc: "Extreme cliff chutes, blizzard speeds, and relentless gauntlets!",
      bonusLabel: "♥ 1 Life • 3x Score • 3x Coins",
      lives: 1,
      slope: 0.38,
      waveScale: 1.7,
      baseCruise: 590,
      minSpeed: 450,
      maxSpeed: 885,
      tuckMax: 1000,
      speedRamp: 0.26,
      rampHeightScale: 1.32,
      obstacleChance: 0.78,
      doubleHazardChance: 0.6,
      segMin: 590,
      segVar: 220,
      scoreMult: 3.0,
      coinMult: 3,
      paletteOffset: 2.15,
      snowWind: 2.3,
    },
  ];

  function loadSelectedTrailId() {
    try {
      const saved = localStorage.getItem(TRAIL_STORAGE_KEY);
      if (TRAILS.some((tr) => tr.id === saved)) return saved;
    } catch {
      // Ignore storage errors
    }
    return "blue";
  }

  function saveSelectedTrailId(id) {
    try {
      localStorage.setItem(TRAIL_STORAGE_KEY, id);
    } catch {
      // Ignore storage errors
    }
  }

  let selectedTrailId = loadSelectedTrailId();

  function getSelectedTrail() {
    return TRAILS.find((tr) => tr.id === selectedTrailId) || TRAILS[1];
  }

  function updateTrailUI() {
    const trail = getSelectedTrail();
    trailButtons.forEach((btn) => {
      const isSelected = btn.dataset.trail === trail.id;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-checked", String(isSelected));
    });
    if (trailInfoTitleEl) trailInfoTitleEl.textContent = `${trail.symbol} ${trail.title}`;
    if (trailInfoDescEl) trailInfoDescEl.textContent = trail.desc;
    if (trailInfoBonusEl) trailInfoBonusEl.textContent = trail.bonusLabel;

    if (hudTrailPillEl) {
      hudTrailPillEl.className = `stat-pill trail-hud-pill trail-${trail.id}`;
    }
    if (hudTrailIconEl) hudTrailIconEl.textContent = trail.symbol;
    if (hudTrailNameEl) hudTrailNameEl.textContent = trail.shortHud;

    if (gameoverTrailTagEl) {
      gameoverTrailTagEl.className = `gameover-trail-tag trail-${trail.id}`;
      gameoverTrailTagEl.textContent = `${trail.symbol} ${trail.label} • ${trail.title}`;
    }

    const track = audio.setTrackForTrail(trail.id);
    if (track) {
      trackNameEls.forEach((el) => {
        el.textContent = track.name;
      });
    }
  }

  function selectTrail(trailId, playFeedback = true) {
    if (!TRAILS.some((tr) => tr.id === trailId)) return;
    selectedTrailId = trailId;
    saveSelectedTrailId(trailId);
    updateTrailUI();
    if (playFeedback) audio.playEquip();
    if (mode === "title") {
      resetWorld();
    }
  }

  // Expanded Flagship Pro Shop Catalog: 10 Skis, 10 Poles, 10 Outfits (30 total!)
  const SHOP_CATALOG = {
    skis: [
      {
        id: "alpine-blue",
        name: "Alpine Blue",
        desc: "Classic twin-tip resort carvers.",
        price: 0,
        primary: "#0284c7",
        secondary: "#38bdf8",
        trail: "rgba(120, 170, 220, 0.45)",
        swatch: "linear-gradient(135deg, #0284c7, #38bdf8)",
      },
      {
        id: "sunset-carver",
        name: "Sunset Carver",
        desc: "Fiery orange & gold freestyle twin tips.",
        price: 30,
        primary: "#ea580c",
        secondary: "#fbbf24",
        trail: "rgba(251, 146, 60, 0.48)",
        swatch: "linear-gradient(135deg, #ea580c, #fbbf24)",
      },
      {
        id: "cherry-blossom",
        name: "Sakura Pow",
        desc: "Soft cherry-blossom pink powder boards.",
        price: 50,
        primary: "#ec4899",
        secondary: "#fbcfe8",
        trail: "rgba(244, 114, 182, 0.48)",
        swatch: "linear-gradient(135deg, #ec4899, #fbcfe8)",
      },
      {
        id: "mint-freestyle",
        name: "Mint Freestyle",
        desc: "Crisp teal park skis built for rails & kickers.",
        price: 70,
        primary: "#0d9488",
        secondary: "#5eead4",
        trail: "rgba(45, 212, 191, 0.48)",
        swatch: "linear-gradient(135deg, #0d9488, #5eead4)",
      },
      {
        id: "glacier-crystal",
        name: "Glacier Crystal",
        desc: "Frosted arctic crystal skis with icy shimmer.",
        price: 95,
        primary: "#67e8f9",
        secondary: "#ffffff",
        trail: "rgba(165, 243, 252, 0.62)",
        swatch: "linear-gradient(135deg, #cffafe, #06b6d4)",
      },
      {
        id: "stealth-carbon",
        name: "Stealth Carbon",
        desc: "Ultra-light matte black carbon with crimson edge.",
        price: 130,
        primary: "#0f172a",
        secondary: "#f43f5e",
        trail: "rgba(244, 63, 94, 0.48)",
        swatch: "linear-gradient(135deg, #0f172a 45%, #f43f5e)",
      },
      {
        id: "electric-volt",
        name: "Electric Volt",
        desc: "High-voltage neon lime & obsidian park skis.",
        price: 175,
        primary: "#84cc16",
        secondary: "#ecfccb",
        trail: "rgba(163, 230, 53, 0.56)",
        swatch: "linear-gradient(135deg, #1a2e05, #a3e635)",
      },
      {
        id: "magma-core",
        name: "Magma Core",
        desc: "Molten volcano red skis with glowing ember edge.",
        price: 210,
        primary: "#b91c1c",
        secondary: "#fb923c",
        trail: "rgba(239, 68, 68, 0.56)",
        swatch: "linear-gradient(135deg, #7f1d1d, #f97316, #fde047)",
      },
      {
        id: "rainbow-pow",
        name: "Rainbow Pow",
        desc: "Prismatic legend skis with shifting spectrum glow.",
        price: 260,
        primary: "#ec4899",
        secondary: "#38bdf8",
        rainbow: true,
        trail: "rainbow",
        swatch: "linear-gradient(135deg, #f43f5e, #fbbf24, #34d399, #38bdf8, #a855f7)",
      },
      {
        id: "aurora-borealis",
        name: "Aurora Borealis",
        desc: "Northern-lights emerald & violet cosmic skis.",
        price: 380,
        primary: "#34d399",
        secondary: "#a855f7",
        aurora: true,
        trail: "aurora",
        swatch: "linear-gradient(135deg, #059669, #22d3ee, #8b5cf6)",
      },
    ],
    poles: [
      {
        id: "classic-alloy",
        name: "Classic Alloy",
        desc: "Reliable brushed aluminum poles.",
        price: 0,
        shaft: "#cbd5e1",
        basket: "#334155",
        swatch: "linear-gradient(135deg, #e2e8f0, #64748b)",
      },
      {
        id: "neon-slalom",
        name: "Neon Slalom",
        desc: "High-visibility electric lime race poles.",
        price: 25,
        shaft: "#a3e635",
        basket: "#1e293b",
        swatch: "linear-gradient(135deg, #bef264, #4d7c0f)",
      },
      {
        id: "bamboo-freeride",
        name: "Bamboo Freeride",
        desc: "Handcrafted backcountry bamboo & leather baskets.",
        price: 45,
        shaft: "#d97706",
        basket: "#78350f",
        swatch: "linear-gradient(135deg, #fcd34d, #92400e)",
      },
      {
        id: "glacier-ice",
        name: "Glacier Ice",
        desc: "Frosty cyan poles with snow-crystal baskets.",
        price: 60,
        shaft: "#67e8f9",
        basket: "#ffffff",
        swatch: "linear-gradient(135deg, #cffafe, #06b6d4)",
      },
      {
        id: "crimson-carbon",
        name: "Crimson Carbon",
        desc: "Stealth carbon shafts with racing red baskets.",
        price: 85,
        shaft: "#334155",
        basket: "#ef4444",
        swatch: "linear-gradient(135deg, #1e293b 50%, #ef4444)",
      },
      {
        id: "sunset-fade",
        name: "Sunset Fade",
        desc: "Warm coral-orange freestyle poles.",
        price: 110,
        shaft: "#fb923c",
        basket: "#f43f5e",
        swatch: "linear-gradient(135deg, #fdba74, #e11d48)",
      },
      {
        id: "gold-24k",
        name: "24K Gold",
        desc: "Gleaming championship gold alloy poles.",
        price: 140,
        shaft: "#facc15",
        basket: "#b91c1c",
        swatch: "linear-gradient(135deg, #fef08a, #ca8a04)",
      },
      {
        id: "emerald-laser",
        name: "Emerald Laser",
        desc: "Glowing neon-emerald beam poles.",
        price: 185,
        shaft: "#6ee7b7",
        basket: "#10b981",
        glow: "#34d399",
        swatch: "linear-gradient(135deg, #a7f3d0, #059669)",
      },
      {
        id: "plasma-saber",
        name: "Plasma Saber",
        desc: "Glowing neon-magenta energy poles.",
        price: 230,
        shaft: "#f0abfc",
        basket: "#d946ef",
        glow: "#e879f9",
        swatch: "linear-gradient(135deg, #f0abfc, #a21caf)",
      },
      {
        id: "prism-starlight",
        name: "Prism Starlight",
        desc: "Legendary rainbow-shifting luminous poles.",
        price: 340,
        shaft: "#38bdf8",
        basket: "#fde047",
        prism: true,
        glow: "#38bdf8",
        swatch: "linear-gradient(135deg, #f43f5e, #fbbf24, #34d399, #38bdf8, #a855f7)",
      },
    ],
    outfits: [
      {
        id: "resort-red",
        name: "Resort Red",
        desc: "Classic coral-red jacket with cyan goggles.",
        price: 0,
        jacket: "#ef4444",
        stripe: "#fef08a",
        sleeve: "#f8fafc",
        pants: "#1e293b",
        helmet: "#0f172a",
        goggles: "#38bdf8",
        scarf: "#f43f5e",
        swatch: "linear-gradient(135deg, #ef4444 55%, #38bdf8)",
      },
      {
        id: "forest-ranger",
        name: "Alpine Pine",
        desc: "Deep evergreen backcountry shell & amber visor.",
        price: 30,
        jacket: "#15803d",
        stripe: "#fde68a",
        sleeve: "#bbf7d0",
        pants: "#365314",
        helmet: "#14532d",
        goggles: "#f59e0b",
        scarf: "#fbbf24",
        swatch: "linear-gradient(135deg, #15803d 55%, #fbbf24)",
      },
      {
        id: "glacier-pro",
        name: "Glacier Pro",
        desc: "Crisp arctic white shell & gold mirror visor.",
        price: 45,
        jacket: "#f1f5f9",
        stripe: "#38bdf8",
        sleeve: "#bae6fd",
        pants: "#334155",
        helmet: "#e2e8f0",
        goggles: "#f59e0b",
        scarf: "#0284c7",
        swatch: "linear-gradient(135deg, #f8fafc 50%, #0284c7)",
      },
      {
        id: "sunset-patrol",
        name: "Sunset Patrol",
        desc: "Bright tangerine ski-patrol jacket & blue goggles.",
        price: 65,
        jacket: "#f97316",
        stripe: "#ffffff",
        sleeve: "#fed7aa",
        pants: "#1e293b",
        helmet: "#c2410c",
        goggles: "#38bdf8",
        scarf: "#f8fafc",
        swatch: "linear-gradient(135deg, #f97316 55%, #ffffff)",
      },
      {
        id: "retro-80s",
        name: "Retro 80s",
        desc: "Neon purple & hot-pink throwback shred suit.",
        price: 90,
        jacket: "#9333ea",
        stripe: "#22d3ee",
        sleeve: "#f472b6",
        pants: "#0f766e",
        helmet: "#ec4899",
        goggles: "#fde047",
        scarf: "#22d3ee",
        swatch: "linear-gradient(135deg, #9333ea, #ec4899, #22d3ee)",
      },
      {
        id: "yeti-whiteout",
        name: "Yeti Whiteout",
        desc: "Pure snow-camo white parka & frosty blue visor.",
        price: 125,
        jacket: "#ffffff",
        stripe: "#a5f3fc",
        sleeve: "#f1f5f9",
        pants: "#cbd5e1",
        helmet: "#f8fafc",
        goggles: "#06b6d4",
        scarf: "#e0f2fe",
        swatch: "linear-gradient(135deg, #ffffff 55%, #67e8f9)",
      },
      {
        id: "midnight-ninja",
        name: "Midnight Stealth",
        desc: "All-black alpine parka with neon emerald trim.",
        price: 160,
        jacket: "#111827",
        stripe: "#10b981",
        sleeve: "#1f2937",
        pants: "#030712",
        helmet: "#09090b",
        goggles: "#34d399",
        scarf: "#10b981",
        swatch: "linear-gradient(135deg, #111827 55%, #10b981)",
      },
      {
        id: "cyberpunk-neon",
        name: "Cyber Shred",
        desc: "Dark violet tech-shell with hot-pink & cyan glow.",
        price: 210,
        jacket: "#3b0764",
        stripe: "#f43f5e",
        sleeve: "#6b21a8",
        pants: "#1e1b4b",
        helmet: "#0f172a",
        goggles: "#22d3ee",
        scarf: "#f43f5e",
        swatch: "linear-gradient(135deg, #3b0764, #f43f5e, #22d3ee)",
      },
      {
        id: "golden-champ",
        name: "Golden Champion",
        desc: "Podium gold & royal blue legendary kit.",
        price: 290,
        jacket: "#f59e0b",
        stripe: "#ffffff",
        sleeve: "#fde047",
        pants: "#1d4ed8",
        helmet: "#fbbf24",
        goggles: "#fb7185",
        scarf: "#fde047",
        swatch: "linear-gradient(135deg, #fde047, #f59e0b 55%, #1d4ed8)",
      },
      {
        id: "aurora-legend",
        name: "Aurora Legend",
        desc: "Cosmic indigo suit with shifting northern-lights visor.",
        price: 420,
        jacket: "#1e1b4b",
        stripe: "#34d399",
        sleeve: "#312e81",
        pants: "#0f172a",
        helmet: "#1e1b4b",
        goggles: "#34d399",
        scarf: "#a855f7",
        aurora: true,
        swatch: "linear-gradient(135deg, #1e1b4b, #34d399, #a855f7)",
      },
    ],
  };

  // Trick catalog — 5 Spin/Flip/Cork tricks + 3 independent Grab/Pose tricks!
  const TRICKS = {
    backflip: {
      id: "backflip",
      name: "BACKFLIP",
      points: 250,
      duration: 0.54,
      type: "flip",
      dir: -1,
      flipTurns: 1,
      spinTurns: 0,
      riskyLanding: true,
      color: "#38bdf8",
    },
    grab: {
      id: "grab",
      name: "MUTE GRAB",
      points: 150,
      duration: 0.48,
      type: "pose",
      color: "#fbbf24",
    },
    eagle: {
      id: "eagle",
      name: "SPREAD EAGLE",
      points: 180,
      duration: 0.5,
      type: "pose",
      glide: true,
      color: "#34d399",
    },
    frontflip: {
      id: "frontflip",
      name: "FRONTFLIP",
      points: 300,
      duration: 0.56,
      type: "flip",
      dir: 1,
      flipTurns: 1,
      spinTurns: 0,
      riskyLanding: true,
      color: "#f472b6",
    },
    spin180: {
      id: "spin180",
      name: "180",
      points: 180,
      duration: 0.36,
      type: "flip",
      dir: 1,
      flipTurns: 0,
      spinTurns: 0.5,
      togglesSwitch: true,
      riskyLanding: false,
      color: "#c084fc",
    },
    spin360: {
      id: "spin360",
      name: "360",
      points: 240,
      duration: 0.5,
      type: "flip",
      dir: 1,
      flipTurns: 0,
      spinTurns: 1,
      riskyLanding: false,
      color: "#60a5fa",
    },
    japan: {
      id: "japan",
      name: "JAPAN GRAB",
      points: 190,
      duration: 0.54,
      type: "pose",
      color: "#fb923c",
    },
    cork7: {
      id: "cork7",
      name: "CORK 7",
      points: 520,
      duration: 0.68,
      type: "flip",
      dir: -1,
      flipTurns: 1,
      spinTurns: 2,
      isCork: true,
      riskyLanding: true,
      color: "#22d3ee",
    },
    cork9: {
      id: "cork9",
      name: "CORK 9",
      points: 720,
      duration: 0.82,
      type: "flip",
      dir: -1,
      flipTurns: 1,
      spinTurns: 2.5,
      isCork: true,
      riskyLanding: true,
      color: "#f97316",
    },
  };

  // All 15 Simultaneous Spin/Flip/Cork + Grab/Pose Fusion Combos!
  const FUSION_TRICKS = {
    "backflip+grab": { name: "MUTE BACKFLIP", points: 500, color: "#fde047" },
    "backflip+eagle": { name: "EAGLE BACKFLIP", points: 550, color: "#34d399" },
    "backflip+japan": { name: "JAPAN BACKFLIP", points: 560, color: "#fb923c" },
    "frontflip+grab": { name: "MUTE FRONTFLIP", points: 550, color: "#f472b6" },
    "frontflip+eagle": { name: "EAGLE FRONTFLIP", points: 600, color: "#c084fc" },
    "frontflip+japan": { name: "JAPAN FRONTFLIP", points: 610, color: "#fb923c" },
    "spin180+grab": { name: "180 MUTE GRAB", points: 360, color: "#e879f9" },
    "spin180+eagle": { name: "180 SPREAD EAGLE", points: 390, color: "#34d399" },
    "spin180+japan": { name: "180 JAPAN GRAB", points: 400, color: "#fb923c" },
    "spin360+grab": { name: "360 MUTE GRAB", points: 440, color: "#fde047" },
    "spin360+eagle": { name: "360 SPREAD EAGLE", points: 460, color: "#34d399" },
    "spin360+japan": { name: "360 JAPAN GRAB", points: 480, color: "#fb923c" },
    "cork7+grab": { name: "MUTE CORK 7", points: 750, color: "#fde047" },
    "cork7+eagle": { name: "EAGLE CORK 7", points: 800, color: "#34d399" },
    "cork7+japan": { name: "JAPAN CORK 7", points: 820, color: "#fb923c" },
    "cork9+grab": { name: "MUTE CORK 9", points: 1000, color: "#fbbf24" },
    "cork9+eagle": { name: "EAGLE CORK 9", points: 1050, color: "#c084fc" },
    "cork9+japan": { name: "JAPAN CORK 9", points: 1080, color: "#fb923c" },
  };

  // Sky palettes that smoothly cycle as you descend further down the mountain
  const SKY_PALETTES = [
    {
      top: [23, 74, 152],
      mid: [78, 162, 232],
      bot: [204, 236, 255],
      farMtn: [106, 152, 206],
      midMtn: [71, 114, 168],
      sun: [255, 246, 198],
      stars: 0,
    },
    {
      top: [48, 36, 98],
      mid: [194, 92, 112],
      bot: [255, 198, 140],
      farMtn: [122, 86, 134],
      midMtn: [84, 58, 108],
      sun: [255, 214, 128],
      stars: 0.15,
    },
    {
      top: [14, 24, 58],
      mid: [42, 62, 118],
      bot: [118, 136, 186],
      farMtn: [48, 66, 114],
      midMtn: [31, 46, 86],
      sun: [236, 244, 255],
      stars: 0.85,
    },
    {
      top: [20, 48, 96],
      mid: [82, 126, 184],
      bot: [216, 204, 224],
      farMtn: [88, 118, 166],
      midMtn: [58, 86, 134],
      sun: [255, 236, 190],
      stars: 0.2,
    },
  ];

  // Utility helpers
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpColor = (c1, c2, t) =>
    `rgb(${Math.round(lerp(c1[0], c2[0], t))}, ${Math.round(lerp(c1[1], c2[1], t))}, ${Math.round(lerp(c1[2], c2[2], t))})`;

  function drawRoundedRectOn(targetCtx, x, y, w, h, r) {
    if (typeof targetCtx.roundRect === "function") {
      targetCtx.beginPath();
      targetCtx.roundRect(x, y, w, h, r);
      return;
    }
    const rad = Math.min(r, w / 2, h / 2);
    targetCtx.beginPath();
    targetCtx.moveTo(x + rad, y);
    targetCtx.lineTo(x + w - rad, y);
    targetCtx.quadraticCurveTo(x + w, y, x + w, y + rad);
    targetCtx.lineTo(x + w, y + h - rad);
    targetCtx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    targetCtx.lineTo(x + rad, y + h);
    targetCtx.quadraticCurveTo(x, y + h, x, y + h - rad);
    targetCtx.lineTo(x, y + rad);
    targetCtx.quadraticCurveTo(x, y, x + rad, y);
    targetCtx.closePath();
  }

  function drawRoundedRect(x, y, w, h, r) {
    drawRoundedRectOn(ctx, x, y, w, h, r);
  }

  function loadHighScore() {
    try {
      const val = Number(localStorage.getItem(STORAGE_KEY));
      return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
    } catch {
      return 0;
    }
  }

  function saveHighScore(val) {
    try {
      localStorage.setItem(STORAGE_KEY, String(Math.floor(val)));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  function defaultShopState() {
    return {
      coins: 0,
      owned: {
        skis: ["alpine-blue"],
        poles: ["classic-alloy"],
        outfits: ["resort-red"],
      },
      equipped: {
        skis: "alpine-blue",
        poles: "classic-alloy",
        outfits: "resort-red",
      },
    };
  }

  function loadShopState() {
    const base = defaultShopState();
    try {
      const raw = localStorage.getItem(SHOP_STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return base;

      const coins = Number.isFinite(Number(parsed.coins)) && Number(parsed.coins) >= 0
        ? Math.floor(Number(parsed.coins))
        : 0;

      const sanitizeList = (cat, fallback) => {
        const validIds = new Set(SHOP_CATALOG[cat].map((i) => i.id));
        const arr = Array.isArray(parsed.owned && parsed.owned[cat]) ? parsed.owned[cat] : [];
        const clean = arr.filter((id) => validIds.has(id));
        if (!clean.includes(fallback)) clean.unshift(fallback);
        return Array.from(new Set(clean));
      };

      const owned = {
        skis: sanitizeList("skis", "alpine-blue"),
        poles: sanitizeList("poles", "classic-alloy"),
        outfits: sanitizeList("outfits", "resort-red"),
      };

      const pickEquipped = (cat, fallback) => {
        const eq = parsed.equipped && parsed.equipped[cat];
        return owned[cat].includes(eq) ? eq : fallback;
      };

      return {
        coins,
        owned,
        equipped: {
          skis: pickEquipped("skis", "alpine-blue"),
          poles: pickEquipped("poles", "classic-alloy"),
          outfits: pickEquipped("outfits", "resort-red"),
        },
      };
    } catch {
      return base;
    }
  }

  function saveShopState() {
    try {
      localStorage.setItem(SHOP_STORAGE_KEY, JSON.stringify(shopState));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  let shopState = loadShopState();
  let activeShopTab = "skis";
  let shopOpen = false;
  let shopReturnMode = "title";
  let hoveredShopPreview = null; // { category, id } when hovering an item in the Pro Shop

  function getEquippedGear() {
    const ski = SHOP_CATALOG.skis.find((s) => s.id === shopState.equipped.skis) || SHOP_CATALOG.skis[0];
    const pole = SHOP_CATALOG.poles.find((p) => p.id === shopState.equipped.poles) || SHOP_CATALOG.poles[0];
    const outfit = SHOP_CATALOG.outfits.find((o) => o.id === shopState.equipped.outfits) || SHOP_CATALOG.outfits[0];
    return { ski, pole, outfit };
  }

  function getPreviewGear() {
    const gear = getEquippedGear();
    if (!hoveredShopPreview) return gear;
    const { category, id } = hoveredShopPreview;
    if (category === "skis") {
      const found = SHOP_CATALOG.skis.find((s) => s.id === id);
      if (found) gear.ski = found;
    } else if (category === "poles") {
      const found = SHOP_CATALOG.poles.find((p) => p.id === id);
      if (found) gear.pole = found;
    } else if (category === "outfits") {
      const found = SHOP_CATALOG.outfits.find((o) => o.id === id);
      if (found) gear.outfit = found;
    }
    return gear;
  }

  function updateShopPreviewSummary() {
    const gear = getPreviewGear();
    const isPreviewing = Boolean(
      hoveredShopPreview &&
      shopState.equipped[hoveredShopPreview.category] !== hoveredShopPreview.id
    );

    if (eqSkiNameEl) {
      eqSkiNameEl.textContent = gear.ski.name;
      eqSkiNameEl.classList.toggle(
        "preview-highlight",
        isPreviewing && hoveredShopPreview.category === "skis"
      );
    }
    if (eqPoleNameEl) {
      eqPoleNameEl.textContent = gear.pole.name;
      eqPoleNameEl.classList.toggle(
        "preview-highlight",
        isPreviewing && hoveredShopPreview.category === "poles"
      );
    }
    if (eqOutfitNameEl) {
      eqOutfitNameEl.textContent = gear.outfit.name;
      eqOutfitNameEl.classList.toggle(
        "preview-highlight",
        isPreviewing && hoveredShopPreview.category === "outfits"
      );
    }
    if (shopPreviewBadgeEl) {
      shopPreviewBadgeEl.classList.toggle("hidden", !isPreviewing);
      if (isPreviewing) {
        const previewItem =
          hoveredShopPreview.category === "skis"
            ? gear.ski
            : hoveredShopPreview.category === "poles"
              ? gear.pole
              : gear.outfit;
        shopPreviewBadgeEl.textContent = `PREVIEW: ${previewItem.name.toUpperCase()}`;
      }
    }
    if (shopPreviewFrameEl) {
      shopPreviewFrameEl.classList.toggle("is-previewing", isPreviewing);
    }
  }

  function setHoveredShopPreview(preview) {
    hoveredShopPreview = preview;
    updateShopPreviewSummary();
  }

  function updateCoinBankDisplays() {
    const text = shopState.coins.toLocaleString();
    bankDisplayEls.forEach((el) => {
      el.textContent = text;
    });
    if (shopBankCoinsEl) {
      shopBankCoinsEl.textContent = text;
    }
  }

  function renderShopItems() {
    if (!shopItemsGridEl) return;
    updateShopPreviewSummary();

    shopTabButtons.forEach((btn) => {
      const isActive = btn.dataset.tab === activeShopTab;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    const items = SHOP_CATALOG[activeShopTab] || [];
    const ownedList = shopState.owned[activeShopTab] || [];
    const equippedId = shopState.equipped[activeShopTab];

    shopItemsGridEl.innerHTML = "";
    items.forEach((item) => {
      const isOwned = ownedList.includes(item.id);
      const isEquipped = equippedId === item.id;
      const canAfford = shopState.coins >= item.price;

      const card = document.createElement("div");
      card.className = `shop-item-card${isEquipped ? " equipped" : ""}`;

      const top = document.createElement("div");
      top.className = "item-top";

      const swatch = document.createElement("div");
      swatch.className = "item-swatch";
      swatch.style.background = item.swatch;

      const meta = document.createElement("div");
      meta.className = "item-meta";

      const nameEl = document.createElement("div");
      nameEl.className = "item-name";
      nameEl.textContent = item.name;

      const descEl = document.createElement("div");
      descEl.className = "item-desc";
      descEl.textContent = item.desc;

      meta.appendChild(nameEl);
      meta.appendChild(descEl);
      top.appendChild(swatch);
      top.appendChild(meta);

      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      if (isEquipped) {
        actionBtn.className = "item-action-btn btn-equipped";
        actionBtn.textContent = "✓ EQUIPPED";
        actionBtn.disabled = true;
      } else if (isOwned) {
        actionBtn.className = "item-action-btn btn-equip";
        actionBtn.textContent = "EQUIP";
        actionBtn.addEventListener("click", () => buyOrEquipItem(activeShopTab, item.id));
      } else {
        actionBtn.className = "item-action-btn btn-buy";
        actionBtn.textContent = `BUY • ${item.price} 🪙`;
        actionBtn.disabled = !canAfford;
        if (!canAfford) {
          actionBtn.title = `Need ${item.price - shopState.coins} more coins`;
        }
        actionBtn.addEventListener("click", () => buyOrEquipItem(activeShopTab, item.id));
      }

      card.appendChild(top);
      card.appendChild(actionBtn);

      // Hover or focus any shop item card to preview it live on the character!
      const previewCat = activeShopTab;
      card.addEventListener("mouseenter", () => {
        setHoveredShopPreview({ category: previewCat, id: item.id });
      });
      card.addEventListener("mouseleave", () => {
        if (hoveredShopPreview && hoveredShopPreview.category === previewCat && hoveredShopPreview.id === item.id) {
          setHoveredShopPreview(null);
        }
      });
      card.addEventListener("focusin", () => {
        setHoveredShopPreview({ category: previewCat, id: item.id });
      });
      card.addEventListener("focusout", () => {
        if (hoveredShopPreview && hoveredShopPreview.category === previewCat && hoveredShopPreview.id === item.id) {
          setHoveredShopPreview(null);
        }
      });

      shopItemsGridEl.appendChild(card);
    });
  }

  function buyOrEquipItem(category, itemId) {
    const items = SHOP_CATALOG[category];
    if (!items) return;
    const item = items.find((i) => i.id === itemId);
    if (!item) return;

    const ownedList = shopState.owned[category];
    if (ownedList.includes(itemId)) {
      shopState.equipped[category] = itemId;
      saveShopState();
      audio.playEquip();
      renderShopItems();
      return;
    }

    if (shopState.coins < item.price) return;
    shopState.coins -= item.price;
    ownedList.push(itemId);
    shopState.equipped[category] = itemId;
    saveShopState();
    audio.playPurchase();
    updateCoinBankDisplays();
    renderShopItems();
  }

  function openShop(fromMode) {
    audio.unlock();
    audio.setMusicDucked(true);
    shopReturnMode = fromMode || mode;
    shopOpen = true;
    hoveredShopPreview = null;
    startScreenEl.classList.add("hidden");
    pauseScreenEl.classList.add("hidden");
    gameOverScreenEl.classList.add("hidden");
    if (shopScreenEl) shopScreenEl.classList.remove("hidden");
    updateCoinBankDisplays();
    renderShopItems();
  }

  function closeShop() {
    if (!shopOpen) return;
    shopOpen = false;
    hoveredShopPreview = null;
    audio.setMusicDucked(shopReturnMode === "paused");
    if (shopScreenEl) shopScreenEl.classList.add("hidden");
    updateCoinBankDisplays();
    if (shopReturnMode === "title") {
      startScreenEl.classList.remove("hidden");
    } else if (shopReturnMode === "paused") {
      pauseScreenEl.classList.remove("hidden");
    } else if (shopReturnMode === "gameover") {
      gameOverScreenEl.classList.remove("hidden");
    }
  }

  // Main game state
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let mode = "title"; // "title" | "playing" | "paused" | "gameover"
  let highScore = loadHighScore();
  let lastFrameTime = performance.now();
  let elapsedTime = 0;

  // World & run data
  let score = 0;
  let coinsCollected = 0;
  let distanceMeters = 0;
  let maxLives = 3;
  let lives = 3;
  let tricksLanded = 0;
  let bestCombo = 1;
  let nextMilestoneM = 250;
  let lastGroundTrickHint = -10;

  // Terrain & entities
  let ramps = [];
  let coins = [];
  let obstacles = [];
  let trees = [];
  let signs = [];
  let particles = [];
  let popups = [];
  let snowFlakes = [];
  let stars = [];
  let generatedUntilX = 0;
  let segmentIndex = 0;
  let worldSeed = Math.random() * 1000;

  // Camera
  const camera = {
    x: 0,
    y: 0,
    zoom: 1,
    shake: 0,
  };

  // Input state
  const keys = {
    tuck: false,
  };

  // Skier state
  const skier = {
    x: 0,
    y: 0,
    vx: 360,
    vy: 0,
    grounded: true,
    angle: 0.22,
    spinScaleX: 1,
    ridingSwitch: false,
    groundSpin: null,
    tucking: false,
    jumpBuffer: 0,
    coyoteTime: 0,
    airTime: 0,
    peakClearance: 0,
    invulnTimer: 0,
    crashTimer: 0,
    boostTimer: 0,
    activeFlip: null,
    activePose: null,
    queuedFlip: null,
    queuedPose: null,
    airComboCount: 0,
    airComboPoints: 0,
    airComboNames: [],
    scarf: [],
    skiTrail: [],
    lastRampId: -1,
  };

  // Init background snow & stars
  function initAtmosphere() {
    snowFlakes = [];
    for (let i = 0; i < 85; i++) {
      snowFlakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.2 + Math.random() * 2.4,
        speedY: 28 + Math.random() * 55,
        speedX: -35 - Math.random() * 55,
        alpha: 0.25 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
      });
    }

    stars = [];
    for (let i = 0; i < 70; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random() * 0.48,
        r: 0.8 + Math.random() * 1.5,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
  }

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initAtmosphere();
  }

  // Continuous downhill slope function (y increases downward)
  function baseSlopeY(x) {
    const s = worldSeed;
    const trail = getSelectedTrail();
    const w = trail.waveScale;
    return (
      220 +
      x * trail.slope +
      Math.sin(x * 0.0021 + s) * 88 * w +
      Math.sin(x * 0.0053 + s * 1.7) * 34 * w +
      Math.cos(x * 0.0011 + s * 0.6) * 115 * w
    );
  }

  function getRampAt(x) {
    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i];
      if (x >= r.xStart && x <= r.xEnd) {
        return r;
      }
    }
    return null;
  }

  function getTerrainY(x) {
    let y = baseSlopeY(x);
    const ramp = getRampAt(x);
    if (ramp) {
      const t = (x - ramp.xStart) / (ramp.xEnd - ramp.xStart);
      // Smooth upward kicker curve
      y -= ramp.height * (t * t);
    }
    return y;
  }

  function getTerrainSlope(x) {
    const dx = 4;
    const ramp = getRampAt(x);
    if (ramp) {
      const x1 = Math.max(ramp.xStart, x - dx);
      const x2 = Math.min(ramp.xEnd, x + dx);
      if (x2 > x1) {
        return (getTerrainY(x2) - getTerrainY(x1)) / (x2 - x1);
      }
    }
    return (baseSlopeY(x + dx) - baseSlopeY(x - dx)) / (dx * 2);
  }

  // Safe clearance math so NO obstacle ever spawns in a ramp landing zone
  // and every obstacle has clean approach snow to jump over cleanly!
  function getSafeClearances(trail) {
    return {
      afterRampLanding: Math.max(920, Math.round(trail.tuckMax * 1.52)),
      beforeRampTakeoff: 260,
      afterObstacleBeforeRamp: Math.max(460, Math.round(trail.maxSpeed * 0.85)),
      betweenObstacles: Math.max(760, Math.round(trail.maxSpeed * 1.15 + 180)),
      betweenRamps: Math.max(620, Math.round(trail.maxSpeed * 1.05)),
    };
  }

  function canPlaceObstacleAt(obsX, trail) {
    const c = getSafeClearances(trail);
    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i];
      if (obsX >= r.xStart - c.beforeRampTakeoff && obsX <= r.xEnd + c.afterRampLanding) {
        return false;
      }
    }
    for (let i = 0; i < obstacles.length; i++) {
      if (Math.abs(obsX - obstacles[i].x) < c.betweenObstacles) {
        return false;
      }
    }
    return true;
  }

  function canPlaceRampAt(rampStart, trail) {
    const c = getSafeClearances(trail);
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (rampStart >= o.x - c.beforeRampTakeoff && rampStart <= o.x + c.afterObstacleBeforeRamp) {
        return false;
      }
    }
    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i];
      if (rampStart <= r.xEnd + c.betweenRamps) {
        return false;
      }
    }
    return true;
  }

  function spawnObstacleWithArc(obsX, trail, coinVal, coinPts, radius = 22, bigArc = true) {
    if (!canPlaceObstacleAt(obsX, trail)) return false;
    obstacles.push({
      x: obsX,
      type: Math.random() < 0.55 ? "rock" : "stump",
      radius,
      cleared: false,
      hit: false,
    });

    if (bigArc) {
      for (let i = 0; i < 5; i++) {
        const u = i / 4;
        const cx = obsX - 110 + u * 220;
        const cy = baseSlopeY(cx) - 42 - Math.sin(u * Math.PI) * 98;
        const isStar = i === 2;
        coins.push({
          x: cx,
          y: cy,
          value: coinVal(isStar),
          points: coinPts(isStar),
          isStar,
          collected: false,
          phase: i * 0.4,
        });
      }
    } else {
      for (let j = -1; j <= 1; j++) {
        const cx = obsX + j * 56;
        const cy = baseSlopeY(cx) - (j === 0 ? 118 : 74);
        coins.push({
          x: cx,
          y: cy,
          value: coinVal(j === 0),
          points: coinPts(j === 0),
          isStar: j === 0,
          collected: false,
          phase: j * 0.6,
        });
      }
    }
    return true;
  }

  // Procedural chunk spawner for ramps, coin arcs, obstacles, pine trees, and distance signs
  function spawnWorldAhead(targetX) {
    const trail = getSelectedTrail();
    const clearances = getSafeClearances(trail);
    const coinVal = (isStar) => Math.max(1, Math.round((isStar ? 5 : 1) * trail.coinMult));
    const coinPts = (isStar) => Math.round((isStar ? 100 : 25) * trail.scoreMult);

    while (generatedUntilX < targetX) {
      segmentIndex++;
      const segStart = generatedUntilX;
      let segLen = trail.segMin + Math.random() * trail.segVar;

      // Choose feature type based on trail difficulty
      let feature;
      if (segmentIndex <= 2) {
        feature = segmentIndex === 1 ? "coins_slope" : "ramp_big";
      } else {
        const roll = Math.random();
        const obsCut = clamp(trail.obstacleChance * 0.65, 0.06, 0.52);
        if (roll < obsCut) {
          feature = "obstacle_jump";
        } else if (roll < obsCut + 0.34) {
          feature = "ramp_big";
        } else if (roll < obsCut + 0.56) {
          feature = "ramp_double";
        } else {
          feature = "coins_slope";
        }
      }

      if (feature === "ramp_big") {
        const rampWidth = 170 + Math.random() * 52;
        const rampHeight = (60 + Math.random() * 26) * trail.rampHeightScale;
        let rampStart = segStart + 100 + Math.random() * 90;
        if (!canPlaceRampAt(rampStart, trail)) {
          feature = "coins_slope";
        } else {
          const rampEnd = rampStart + rampWidth;
          const rampId = segmentIndex * 10 + 1;

          ramps.push({
            id: rampId,
            xStart: rampStart,
            xEnd: rampEnd,
            height: rampHeight,
            boost: 1.06 + Math.random() * 0.14,
          });

          // Parabolic arc of coins tuned to natural ramp launch & big-air trajectory
          const arcCount = 7;
          const arcSpan = 440 + rampHeight * 1.4;
          for (let i = 0; i < arcCount; i++) {
            const u = i / (arcCount - 1);
            const cx = rampEnd + 48 + u * arcSpan;
            const groundAtC = baseSlopeY(cx);
            const isStar = i === Math.floor(arcCount / 2);
            const archLift =
              Math.sin(u * Math.PI) * (150 + rampHeight * 0.92) +
              44 +
              (isStar ? 24 : 0);
            const cy = groundAtC - archLift;
            coins.push({
              x: cx,
              y: cy,
              value: coinVal(isStar),
              points: coinPts(isStar),
              isStar,
              collected: false,
              phase: i * 0.45,
            });
          }

          // Guarantee segment extends well into the clean landing zone
          segLen = Math.max(segLen, rampEnd - segStart + Math.min(clearances.afterRampLanding * 0.7, 760));
        }
      } else if (feature === "ramp_double") {
        const rampStart = segStart + 115;
        if (!canPlaceRampAt(rampStart, trail)) {
          feature = "coins_slope";
        } else {
          const rampEnd = rampStart + 150;
          const rampHeight = 52 * trail.rampHeightScale;
          ramps.push({
            id: segmentIndex * 10 + 2,
            xStart: rampStart,
            xEnd: rampEnd,
            height: rampHeight,
            boost: 1.0,
          });

          const arcCount = 6;
          for (let i = 0; i < arcCount; i++) {
            const u = i / (arcCount - 1);
            const cx = rampEnd + 46 + u * 370;
            const cy = baseSlopeY(cx) - 44 - Math.sin(u * Math.PI) * 142;
            coins.push({
              x: cx,
              y: cy,
              value: coinVal(false),
              points: coinPts(false),
              isStar: false,
              collected: false,
              phase: i * 0.5,
            });
          }

          // Optional hazard strictly AFTER the full safe landing + recovery zone!
          if (Math.random() < trail.obstacleChance * 0.85) {
            const obsX = rampEnd + clearances.afterRampLanding + 80;
            if (spawnObstacleWithArc(obsX, trail, coinVal, coinPts, 21, false)) {
              segLen = Math.max(segLen, obsX - segStart + 260);
            }
          }
        }
      }

      if (feature === "coins_slope") {
        // Fast downhill ribbon of coins hugging the snow
        const count = 8 + Math.floor(Math.random() * 4);
        const startX = segStart + 90;
        const spacing = 54;
        for (let i = 0; i < count; i++) {
          const cx = startX + i * spacing;
          const cy = baseSlopeY(cx) - 34;
          coins.push({
            x: cx,
            y: cy,
            value: coinVal(false),
            points: coinPts(false),
            isStar: false,
            collected: false,
            phase: i * 0.35,
          });
        }

        // Trailing boulder on black-diamond runs — only if strictly outside all ramp landings!
        if (trail.obstacleChance >= 0.45 && Math.random() < trail.obstacleChance * 0.65) {
          const obsX = startX + count * spacing + 140;
          if (spawnObstacleWithArc(obsX, trail, coinVal, coinPts, 22, false)) {
            segLen = Math.max(segLen, obsX - segStart + 240);
          }
        }
      } else if (feature === "obstacle_jump") {
        // Push obstacle safely past any prior ramp landing zone & prior obstacle jump arc
        const lastRampEnd = ramps.length > 0 ? ramps[ramps.length - 1].xEnd : -Infinity;
        const lastObsX = obstacles.length > 0 ? obstacles[obstacles.length - 1].x : -Infinity;
        const obsX = Math.max(
          segStart + 210 + Math.random() * 90,
          lastRampEnd + clearances.afterRampLanding + 40,
          lastObsX + clearances.betweenObstacles + 20
        );

        if (spawnObstacleWithArc(obsX, trail, coinVal, coinPts, 22, true)) {
          segLen = Math.max(segLen, obsX - segStart + 280);

          // Optional second obstacle with full guaranteed jump + landing + reaction runway between them!
          if (Math.random() < trail.doubleHazardChance) {
            const obs2X = obsX + clearances.betweenObstacles + 60 + Math.random() * 90;
            if (spawnObstacleWithArc(obs2X, trail, coinVal, coinPts, 22, false)) {
              segLen = Math.max(segLen, obs2X - segStart + 280);
            }
          }
        }
      }

      // Background & foreground pine trees along the full finalized segment
      const treeCount = 4 + Math.floor(Math.random() * 4);
      for (let i = 0; i < treeCount; i++) {
        const tx = segStart + Math.random() * segLen;
        trees.push({
          x: tx,
          scale: 0.72 + Math.random() * 0.68,
          layer: Math.random() < 0.72 ? "back" : "front",
          tint: Math.random(),
        });
      }

      // Distance milestone signs every 250m (1m = 12px)
      while (nextMilestoneM * 12 < segStart + segLen) {
        signs.push({
          x: nextMilestoneM * 12,
          label: `${nextMilestoneM}m`,
        });
        nextMilestoneM += 250;
      }

      generatedUntilX = segStart + segLen;
    }
  }

  function pruneOldWorld() {
    const cutoff = skier.x - 1500;
    ramps = ramps.filter((r) => r.xEnd > cutoff);
    coins = coins.filter((c) => !c.collected && c.x > cutoff);
    obstacles = obstacles.filter((o) => o.x > cutoff);
    trees = trees.filter((t) => t.x > cutoff);
    signs = signs.filter((s) => s.x > cutoff);
  }

  function resetWorld() {
    const trail = getSelectedTrail();
    worldSeed = Math.random() * 1000;
    score = 0;
    coinsCollected = 0;
    distanceMeters = 0;
    maxLives = trail.lives;
    lives = maxLives;
    tricksLanded = 0;
    bestCombo = 1;
    nextMilestoneM = 250;

    ramps = [];
    coins = [];
    obstacles = [];
    trees = [];
    signs = [];
    particles = [];
    popups = [];
    generatedUntilX = 480;
    segmentIndex = 0;

    spawnWorldAhead(3400);

    skier.x = 120;
    skier.y = getTerrainY(skier.x);
    skier.vx = trail.baseCruise;
    skier.vy = 0;
    skier.grounded = true;
    skier.angle = Math.atan(getTerrainSlope(skier.x));
    skier.ridingSwitch = false;
    skier.groundSpin = null;
    skier.spinScaleX = 1;
    skier.tucking = false;
    skier.jumpBuffer = 0;
    skier.coyoteTime = 0;
    skier.airTime = 0;
    skier.peakClearance = 0;
    skier.invulnTimer = 0;
    skier.crashTimer = 0;
    skier.boostTimer = 0;
    skier.activeFlip = null;
    skier.activePose = null;
    skier.queuedFlip = null;
    skier.queuedPose = null;
    skier.airComboCount = 0;
    skier.airComboPoints = 0;
    skier.airComboNames = [];
    skier.lastRampId = -1;
    skier.skiTrail = [];
    skier.scarf = [];
    for (let i = 0; i < 8; i++) {
      skier.scarf.push({ x: skier.x - i * 6, y: skier.y - 34 });
    }

    camera.x = skier.x - width * 0.25;
    camera.y = skier.y - height * 0.55;
    camera.zoom = 1;
    camera.shake = 0;

    updateHud();
    updateSwitchUI();
    updateComboBanner();
  }

  // Particles & Popups
  function spawnSnowSpray(x, y, count, speedScale = 1) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * (0.45 + Math.random() * 0.52);
      const speed = (65 + Math.random() * 165) * speedScale;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed - skier.vx * 0.15,
        vy: Math.sin(angle) * speed,
        r: 2 + Math.random() * 3.8,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        color: "rgba(255, 255, 255, 0.92)",
        gravity: 380,
      });
    }
  }

  function spawnSparkles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const spd = 70 + Math.random() * 150;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd + skier.vx * 0.25,
        vy: Math.sin(a) * spd,
        r: 2.2 + Math.random() * 2.8,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        color,
        gravity: 120,
      });
    }
  }

  function spawnPopup(x, y, text, color = "#ffffff", size = 18) {
    popups.push({
      x,
      y,
      text,
      color,
      size,
      vy: -62,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  // Trick execution
  function requestJump() {
    if (shopOpen || leaderboardOpen || usernameModalOpen) return;
    if (mode === "title") {
      startGame();
      return;
    }
    if (mode === "gameover") {
      startGame();
      return;
    }
    if (mode !== "playing" || skier.crashTimer > 0) return;
    skier.jumpBuffer = 0.16;
    flashControlButton('[data-action="jump"]');
  }

  function getBaseFacing() {
    return skier.ridingSwitch ? -1 : 1;
  }

  function updateSwitchUI() {
    if (hudSwitchPillEl) {
      hudSwitchPillEl.classList.toggle("hidden", !skier.ridingSwitch);
    }
    if (btn180LabelEl) {
      btn180LabelEl.textContent = skier.ridingSwitch ? "180 Reg" : "180 Switch";
    }
    const btn180 = document.querySelector('[data-trick="spin180"]');
    if (btn180) {
      btn180.classList.toggle("is-switch", skier.ridingSwitch);
    }
  }

  function requestTrick(trickId) {
    if (mode !== "playing" || skier.crashTimer > 0) return;
    const trick = TRICKS[trickId];
    if (!trick) return;

    flashControlButton(`[data-trick="${trickId}"]`);

    // Allow tricks when airborne (or auto-jump + queue if pressed on a ramp!)
    const clearance = getTerrainY(skier.x) - skier.y;
    const canTrick = !skier.grounded && (clearance > 14 || skier.airTime > 0.04 || skier.vy < -40);

    if (!canTrick) {
      if (skier.grounded && getRampAt(skier.x)) {
        skier.jumpBuffer = 0.15;
        if (trick.type === "flip") skier.queuedFlip = trickId;
        else skier.queuedPose = trickId;
      } else if (trick.togglesSwitch && skier.grounded && !skier.groundSpin) {
        // Stylish flat-ground 180 Revert right on the snow to enter/exit Switch anytime!
        skier.groundSpin = {
          elapsed: 0,
          duration: 0.28,
          startFacing: getBaseFacing(),
        };
        audio.playTrickStart("spin180");
        spawnSnowSpray(skier.x, skier.y, 12, 0.9);
      } else if (skier.grounded && elapsedTime - lastGroundTrickHint > 2.5) {
        lastGroundTrickHint = elapsedTime;
        spawnPopup(skier.x, skier.y - 54, "JUMP FIRST! (SPACE)", "#bae6fd", 15);
      }
      return;
    }

    if (trick.type === "flip") {
      if (!skier.activeFlip) {
        startFlipTrick(trick);
      } else if (skier.activeFlip.elapsed / skier.activeFlip.duration >= 0.45) {
        skier.queuedFlip = trickId;
      }
    } else {
      if (!skier.activePose) {
        startPoseTrick(trick);
      } else if (
        skier.activePose.id !== trick.id &&
        !skier.activePose.fusedWithFlip &&
        skier.activePose.elapsed / skier.activePose.duration >= 0.45
      ) {
        skier.queuedPose = trickId;
      }
    }
  }

  function startFlipTrick(trick) {
    const canFuse = !trick.builtInPose && Boolean(skier.activePose);
    const fusedPoseId = canFuse ? skier.activePose.id : null;
    skier.groundSpin = null;
    skier.activeFlip = {
      ...trick,
      elapsed: 0,
      startAngle: skier.angle,
      startFacing: getBaseFacing(),
      fusedWithPoseId: fusedPoseId,
    };
    if (canFuse && skier.activePose) {
      skier.activePose.fusedWithFlip = true;
    } else if (trick.builtInPose) {
      skier.activePose = null;
    }
    skier.queuedFlip = null;
    audio.playTrickStart(trick.id);
    spawnSparkles(skier.x, skier.y - 24, fusedPoseId ? "#fde047" : trick.color, fusedPoseId || trick.isCork ? 14 : 9);
    updateTrickDockHighlight();
  }

  function startPoseTrick(trick) {
    const hasFusibleFlip = Boolean(skier.activeFlip && !skier.activeFlip.builtInPose);
    skier.activePose = {
      ...trick,
      elapsed: 0,
      fusedWithFlip: hasFusibleFlip,
      lockSparked: false,
    };
    if (hasFusibleFlip && skier.activeFlip) {
      skier.activeFlip.fusedWithPoseId = trick.id;
    }
    skier.queuedPose = null;
    audio.playTrickStart(trick.id);
    spawnSparkles(skier.x, skier.y - 24, hasFusibleFlip ? "#fde047" : trick.color, hasFusibleFlip ? 14 : 9);
    updateTrickDockHighlight();
  }

  function completeActiveFlip() {
    const fl = skier.activeFlip;
    if (!fl) return;

    const fusionKey = fl.fusedWithPoseId ? `${fl.id}+${fl.fusedWithPoseId}` : null;
    const fusion = fusionKey ? FUSION_TRICKS[fusionKey] : null;

    skier.activeFlip = null;
    if (fusion && skier.activePose && skier.activePose.fusedWithFlip) {
      skier.activePose = null;
    }

    const wasSwitch = skier.ridingSwitch;
    if (fl.togglesSwitch) {
      skier.ridingSwitch = !skier.ridingSwitch;
      updateSwitchUI();
    }

    const switchMult = !fl.togglesSwitch && wasSwitch ? 1.25 : 1;
    const switchPrefix = !fl.togglesSwitch && wasSwitch ? "SWITCH " : "";
    const stanceTag = fl.togglesSwitch
      ? skier.ridingSwitch
        ? " → SWITCH"
        : " → REG"
      : "";

    if (fusion) {
      const pts = Math.round(fusion.points * switchMult);
      const label = `${switchPrefix}${fusion.name}${stanceTag}`;
      skier.airComboCount += 2;
      skier.airComboPoints += pts;
      skier.airComboNames.push(label);
      audio.playTrickComplete(skier.airComboCount, true);
      spawnSparkles(skier.x, skier.y - 26, fusion.color, 22);
      spawnPopup(skier.x, skier.y - 68, `★ ${label}! +${pts}`, fusion.color, 22);
    } else {
      const pts = Math.round(fl.points * switchMult);
      const label = `${switchPrefix}${fl.name}${stanceTag}`;
      skier.airComboCount += 1;
      skier.airComboPoints += pts;
      skier.airComboNames.push(label);
      audio.playTrickComplete(skier.airComboCount, false);
      spawnSparkles(skier.x, skier.y - 26, fl.color, 15);
      spawnPopup(skier.x, skier.y - 62, `${label}! +${pts}`, fl.color, 20);
    }

    // Normalize angle & spin perspective after finishing flip/cork/360/180
    skier.angle = clamp(getTerrainSlope(skier.x) * 0.5, -0.35, 0.35);
    skier.spinScaleX = getBaseFacing();

    updateComboBanner();
    updateTrickDockHighlight();

    // Immediately chain queued flip/pose if still high enough
    const clearance = getTerrainY(skier.x) - skier.y;
    if (skier.queuedFlip && !skier.grounded && clearance > 26) {
      const nextFlip = TRICKS[skier.queuedFlip];
      if (nextFlip) startFlipTrick(nextFlip);
    } else {
      skier.queuedFlip = null;
    }
    if (skier.queuedPose && !skier.activePose && !skier.grounded && clearance > 26) {
      const nextPose = TRICKS[skier.queuedPose];
      if (nextPose) startPoseTrick(nextPose);
    }
  }

  function completeActivePose() {
    const ps = skier.activePose;
    if (!ps) return;

    skier.activePose = null;
    const isSw = skier.ridingSwitch;
    const pts = Math.round(ps.points * (isSw ? 1.25 : 1));
    const label = isSw ? `SWITCH ${ps.name}` : ps.name;
    skier.airComboCount += 1;
    skier.airComboPoints += pts;
    skier.airComboNames.push(label);

    audio.playTrickComplete(skier.airComboCount, false);
    spawnSparkles(skier.x, skier.y - 26, ps.color, 14);
    spawnPopup(skier.x, skier.y - 62, `${label}! +${pts}`, ps.color, 19);

    updateComboBanner();
    updateTrickDockHighlight();

    if (skier.queuedPose && !skier.grounded) {
      const nextPose = TRICKS[skier.queuedPose];
      const clearance = getTerrainY(skier.x) - skier.y;
      if (nextPose && clearance > 26) {
        startPoseTrick(nextPose);
      } else {
        skier.queuedPose = null;
      }
    }
  }

  function triggerCrash(reason) {
    if (skier.invulnTimer > 0 || skier.crashTimer > 0) return;

    lives = Math.max(0, lives - 1);
    skier.crashTimer = 0.65;
    skier.invulnTimer = 2.0;
    skier.vx = Math.max(240, skier.vx * 0.56);
    skier.vy = -120;
    skier.grounded = false;
    skier.activeFlip = null;
    skier.activePose = null;
    skier.queuedFlip = null;
    skier.queuedPose = null;
    skier.groundSpin = null;
    skier.spinScaleX = getBaseFacing();

    const lostCombo = skier.airComboCount > 0;
    skier.airComboCount = 0;
    skier.airComboPoints = 0;
    skier.airComboNames = [];

    camera.shake = 14;
    audio.playCrash();
    spawnSnowSpray(skier.x, skier.y, 26, 1.45);
    spawnPopup(
      skier.x,
      skier.y - 56,
      lostCombo ? `${reason} (COMBO LOST)` : reason,
      "#fb7185",
      20
    );

    updateHud();
    updateComboBanner();
    updateTrickDockHighlight();

    if (lives <= 0) {
      endGame();
    }
  }

  function updateHud() {
    hudScoreEl.textContent = Math.floor(score).toLocaleString();
    hudCoinsEl.textContent = String(coinsCollected);
    hudDistanceEl.textContent = `${distanceMeters}m`;
    hudBestEl.textContent = Math.max(highScore, Math.floor(score)).toLocaleString();

    const hearts = hudLivesEl.querySelectorAll(".heart");
    hearts.forEach((h, idx) => {
      h.style.display = idx < maxLives ? "" : "none";
      h.classList.toggle("active", idx < lives);
    });
  }

  function updateComboBanner() {
    if (skier.airComboCount > 0 && mode === "playing") {
      const trail = getSelectedTrail();
      const previewPts = Math.round(skier.airComboPoints * skier.airComboCount * trail.scoreMult);
      comboBannerEl.classList.remove("hidden");
      comboMultEl.textContent = `x${skier.airComboCount} COMBO`;
      comboPointsEl.textContent = `+${previewPts.toLocaleString()}`;
      comboListEl.textContent = skier.airComboNames.join(" + ");
    } else {
      comboBannerEl.classList.add("hidden");
    }
  }

  function updateTrickDockHighlight() {
    const isAir = !skier.grounded && mode === "playing" && skier.crashTimer <= 0;
    trickDockEl.classList.toggle("airborne", isAir);
    trickButtons.forEach((btn) => {
      const id = btn.dataset.trick;
      const active = Boolean(
        (skier.activeFlip && skier.activeFlip.id === id) ||
        (skier.activePose && skier.activePose.id === id)
      );
      btn.classList.toggle("active-trick", active);
    });
  }

  function flashControlButton(selector) {
    const el = document.querySelector(selector);
    if (!el) return;
    el.classList.add("pressed");
    setTimeout(() => el.classList.remove("pressed"), 140);
  }

  // Game Flow
  function startGame() {
    audio.unlock();
    audio.setMusicDucked(false);
    shopOpen = false;
    leaderboardOpen = false;
    hoveredShopPreview = null;
    resetWorld();
    mode = "playing";
    startScreenEl.classList.add("hidden");
    pauseScreenEl.classList.add("hidden");
    gameOverScreenEl.classList.add("hidden");
    if (shopScreenEl) shopScreenEl.classList.add("hidden");
    if (lbScreenEl) lbScreenEl.classList.add("hidden");
    hudEl.classList.remove("hidden");
    dockEl.classList.remove("hidden");
    updateHud();
    updateTrickDockHighlight();
  }

  function togglePause() {
    if (usernameModalOpen) return;
    if (shopOpen) {
      closeShop();
      return;
    }
    if (leaderboardOpen) {
      closeLeaderboard();
      return;
    }
    if (mode === "playing") {
      mode = "paused";
      audio.setMusicDucked(true);
      updateCoinBankDisplays();
      pauseScreenEl.classList.remove("hidden");
    } else if (mode === "paused") {
      mode = "playing";
      audio.setMusicDucked(false);
      pauseScreenEl.classList.add("hidden");
      lastFrameTime = performance.now();
    }
  }

  function endGame() {
    mode = "gameover";
    saveShopState();
    const finalScore = Math.floor(score);
    const isRecord = finalScore > highScore && finalScore > 0;
    if (isRecord) {
      highScore = finalScore;
      saveHighScore(highScore);
    }

    finalScoreEl.textContent = finalScore.toLocaleString();
    finalCoinsEl.textContent = String(coinsCollected);
    finalDistanceEl.textContent = `${distanceMeters}m`;
    finalTricksEl.textContent = String(tricksLanded);
    finalComboEl.textContent = `x${bestCombo}`;
    finalBestEl.textContent = highScore.toLocaleString();
    newRecordBannerEl.classList.toggle("hidden", !isRecord);
    updateCoinBankDisplays();
    submitRunToLeaderboard(getSelectedTrail().id, distanceMeters, finalScore);

    hudEl.classList.add("hidden");
    dockEl.classList.add("hidden");
    comboBannerEl.classList.add("hidden");
    updateTrailUI();
    gameOverScreenEl.classList.remove("hidden");
  }

  function returnToHomeMenu() {
    mode = "title";
    shopOpen = false;
    leaderboardOpen = false;
    gameOverScreenEl.classList.add("hidden");
    pauseScreenEl.classList.add("hidden");
    if (shopScreenEl) shopScreenEl.classList.add("hidden");
    if (lbScreenEl) lbScreenEl.classList.add("hidden");
    hudEl.classList.add("hidden");
    dockEl.classList.add("hidden");
    comboBannerEl.classList.add("hidden");
    startScreenEl.classList.remove("hidden");
    updateTrailUI();
    updateCoinBankDisplays();
    resetWorld();
  }

  // Simulation Update
  function update(dt) {
    elapsedTime += dt;
    const trail = getSelectedTrail();

    // Snowflakes drift faster in intense black-diamond storms
    for (let i = 0; i < snowFlakes.length; i++) {
      const f = snowFlakes[i];
      f.x += (f.speedX * trail.snowWind - (skier.vx * 0.14)) * dt;
      f.y += f.speedY * (0.75 + trail.snowWind * 0.25) * dt + Math.sin(elapsedTime * 1.5 + f.phase) * 8 * dt;
      if (f.x < -10) f.x = width + 10;
      if (f.y > height + 10) {
        f.y = -10;
        f.x = Math.random() * width;
      }
    }

    if (mode === "paused" || mode === "gameover") {
      return;
    }

    const isTitleDemo = mode === "title";

    // Autopilot during title screen so the live mountain background feels alive
    if (isTitleDemo) {
      skier.tucking = false;
      const upcomingRamp = ramps.find((r) => r.xEnd > skier.x && r.xEnd - skier.x < 45);
      const upcomingObs = obstacles.find((o) => o.x > skier.x && o.x - skier.x < 120);
      if ((upcomingRamp || upcomingObs) && skier.grounded) {
        skier.jumpBuffer = 0.12;
      }
      if (!skier.grounded && !skier.activeFlip && !skier.activePose && skier.vy < -60 && getTerrainY(skier.x) - skier.y > 70) {
        const roll = Math.random();
        if (roll < 0.45) {
          skier.activeFlip = { ...TRICKS.backflip, elapsed: 0, startAngle: skier.angle, fusedWithPoseId: "grab" };
          skier.activePose = { ...TRICKS.grab, elapsed: 0, fusedWithFlip: true };
        } else if (roll < 0.75) {
          skier.activeFlip = { ...TRICKS.backflip, elapsed: 0, startAngle: skier.angle, fusedWithPoseId: null };
        } else {
          skier.activePose = { ...TRICKS.eagle, elapsed: 0, fusedWithFlip: false };
        }
      }
    } else {
      skier.tucking = keys.tuck && skier.grounded && skier.crashTimer <= 0;
    }

    // Timers
    if (skier.jumpBuffer > 0) skier.jumpBuffer -= dt;
    if (skier.coyoteTime > 0) skier.coyoteTime -= dt;
    if (skier.invulnTimer > 0) skier.invulnTimer -= dt;
    if (skier.crashTimer > 0) skier.crashTimer -= dt;
    if (skier.boostTimer > 0) skier.boostTimer -= dt;
    if (camera.shake > 0) camera.shake = Math.max(0, camera.shake - dt * 36);

    const prevX = skier.x;
    const prevRamp = getRampAt(prevX);

    // Horizontal speed dynamics (scaled by selected trail difficulty!)
    const slope = getTerrainSlope(skier.x);
    const slopeAngle = Math.atan(slope);
    const speedProgression = clamp(distanceMeters * trail.speedRamp, 0, 220);
    const baseCruise = trail.baseCruise + speedProgression;
    const maxSpeed = (skier.tucking ? trail.tuckMax : trail.maxSpeed) + speedProgression + (skier.boostTimer > 0 ? 115 : 0);
    const minSpeed = trail.minSpeed + speedProgression * 0.45;

    if (skier.grounded) {
      // Gravity along slope + tuck boost
      const slopeAccel = Math.sin(slopeAngle) * 520;
      const tuckAccel = skier.tucking ? 260 : 0;
      const drag = (skier.vx - baseCruise) * (skier.tucking ? 0.45 : 0.9);
      skier.vx += (slopeAccel + tuckAccel - drag) * dt;
      skier.vx = clamp(skier.vx, minSpeed, maxSpeed);
      skier.coyoteTime = 0.12;
    } else {
      // Mild air resistance
      skier.vx = clamp(skier.vx - 18 * dt, minSpeed * 0.88, maxSpeed + 40);
    }

    // Execute jump if buffered and eligible
    if (skier.jumpBuffer > 0 && (skier.grounded || skier.coyoteTime > 0) && skier.crashTimer <= 0) {
      const onRamp = getRampAt(skier.x);
      const baseSlope = (baseSlopeY(skier.x + 4) - baseSlopeY(skier.x - 4)) / 8;
      const targetRelUp = onRamp ? 690 * onRamp.boost : 485;
      skier.vy = baseSlope * skier.vx - targetRelUp;
      skier.grounded = false;
      skier.jumpBuffer = 0;
      skier.coyoteTime = 0;
      skier.airTime = 0;
      skier.peakClearance = 0;
      if (onRamp) {
        skier.lastRampId = onRamp.id;
        skier.vx += 40;
        if (!isTitleDemo) {
          spawnPopup(skier.x, skier.y - 52, "BIG AIR!", "#7dd3fc", 17);
        }
      }
      if (!isTitleDemo) audio.playJump(Boolean(onRamp));
      spawnSnowSpray(skier.x, skier.y, onRamp ? 16 : 10, 1.0);

      // Immediately launch queued tricks if player tapped trick buttons on ramp
      if (skier.queuedFlip) {
        const queuedF = TRICKS[skier.queuedFlip];
        if (queuedF) startFlipTrick(queuedF);
      }
      if (skier.queuedPose) {
        const queuedP = TRICKS[skier.queuedPose];
        if (queuedP) startPoseTrick(queuedP);
      }
    }

    // Integrate motion
    skier.x += skier.vx * dt;

    if (skier.grounded) {
      const currRamp = getRampAt(skier.x);
      const groundY = getTerrainY(skier.x);

      // Natural launch off the lip of a jump kicker!
      if (prevRamp && !currRamp && skier.lastRampId !== prevRamp.id) {
        skier.lastRampId = prevRamp.id;
        const baseSlope = (baseSlopeY(skier.x + 4) - baseSlopeY(skier.x - 4)) / 8;
        const launchRelUp = (490 + prevRamp.height * 1.45) * prevRamp.boost;
        skier.vy = baseSlope * skier.vx - launchRelUp;
        skier.grounded = false;
        skier.airTime = 0;
        skier.peakClearance = 0;
        if (!isTitleDemo) audio.playJump(true);
        spawnSnowSpray(skier.x, groundY, 14, 1.05);
      } else {
        // Follow terrain smoothly, or launch off very sharp downhill crests at high speed
        const predictedY = skier.y + skier.vy * dt;
        const nextSlope = getTerrainSlope(skier.x);
        const crestDrop = groundY - predictedY;
        if (crestDrop > 16 && skier.vx > 520 && !currRamp) {
          skier.grounded = false;
          skier.airTime = 0;
        } else {
          skier.y = groundY;
          skier.vy = nextSlope * skier.vx;
          skier.angle = lerp(skier.angle, Math.atan(nextSlope), clamp(dt * 18, 0, 1));

          // Advance smooth flat-ground 180 Revert spin on the snow
          if (skier.groundSpin) {
            const gs = skier.groundSpin;
            gs.elapsed += dt;
            const gp = clamp(gs.elapsed / gs.duration, 0, 1);
            const ge = gp < 0.5 ? 2 * gp * gp : 1 - Math.pow(-2 * gp + 2, 2) / 2;
            const gCos = Math.cos(ge * Math.PI) * gs.startFacing;
            skier.spinScaleX = (gCos >= 0 ? 1 : -1) * Math.max(0.24, Math.abs(gCos));
            if (gp >= 1) {
              skier.groundSpin = null;
              skier.ridingSwitch = !skier.ridingSwitch;
              skier.spinScaleX = getBaseFacing();
              updateSwitchUI();
              if (!isTitleDemo) {
                const revPts = Math.round(50 * trail.scoreMult);
                score += revPts;
                spawnSparkles(skier.x, skier.y - 16, "#c084fc", 10);
                spawnPopup(
                  skier.x,
                  skier.y - 54,
                  skier.ridingSwitch ? `180 → SWITCH! +${revPts}` : `180 → REGULAR! +${revPts}`,
                  skier.ridingSwitch ? "#e879f9" : "#7dd3fc",
                  18
                );
              }
            }
          } else {
            skier.spinScaleX = lerp(skier.spinScaleX, getBaseFacing(), clamp(dt * 14, 0, 1));
          }

          // Continuous light snow spray while carving
          if (Math.random() < (skier.tucking ? 0.72 : 0.42)) {
            particles.push({
              x: skier.x - 10,
              y: skier.y - 1,
              vx: -skier.vx * 0.28 - Math.random() * 40,
              vy: -25 - Math.random() * 50,
              r: 1.8 + Math.random() * 2.4,
              life: 0.25 + Math.random() * 0.2,
              maxLife: 0.45,
              color: "rgba(255, 255, 255, 0.82)",
              gravity: 300,
            });
          }
        }
      }
    } else {
      // Airborne physics
      skier.airTime += dt;
      const glideFactor =
        skier.activePose && skier.activePose.glide && skier.vy > 0 ? 0.62 : 1.0;
      const gravity = 1040 * glideFactor;
      skier.vy += gravity * dt;
      skier.y += skier.vy * dt;

      const groundY = getTerrainY(skier.x);
      const clearance = groundY - skier.y;
      if (clearance > skier.peakClearance) {
        skier.peakClearance = clearance;
      }

      // Advance active flip / 360 / cork (rotation + 3D spin perspective channel)
      if (skier.activeFlip) {
        const fl = skier.activeFlip;
        fl.elapsed += dt;
        const progress = clamp(fl.elapsed / fl.duration, 0, 1);
        const eased = progress < 0.5
          ? 2 * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 2) / 2;

        const startFacing = fl.startFacing || getBaseFacing();
        const endFacing = fl.togglesSwitch ? -startFacing : startFacing;

        if (fl.flipTurns) {
          // Full inverted flip or off-axis corkscrew pitch (oriented to current facing!)
          const wobble = fl.isCork ? Math.sin(eased * Math.PI * 2 * fl.spinTurns) * 0.22 : 0;
          skier.angle = fl.startAngle + fl.dir * startFacing * Math.PI * 2 * fl.flipTurns * eased + wobble;
        } else {
          // Upright stylish 180 / 360 lean
          skier.angle = fl.startAngle + Math.sin(eased * Math.PI * 2) * 0.24;
        }

        if (fl.spinTurns) {
          // 3D horizontal spin perspective scaling; smoothly lands Regular or Switch!
          const spinPhase = eased * Math.PI * 2 * fl.spinTurns;
          let rawCos = Math.cos(spinPhase) * startFacing;
          if (progress > 0.88) {
            const settle = (progress - 0.88) / 0.12;
            rawCos = lerp(rawCos, endFacing, settle);
          }
          skier.spinScaleX = (rawCos >= 0 ? 1 : -1) * Math.max(0.24, Math.abs(rawCos));

          // Spiral sparkle trail during corks, 360s, & 180s
          if (Math.random() < (fl.isCork ? 0.85 : 0.45)) {
            const orbitA = spinPhase * 1.4;
            particles.push({
              x: skier.x + Math.cos(orbitA) * 20,
              y: skier.y - 22 + Math.sin(orbitA) * 16,
              vx: -skier.vx * 0.12 + (Math.random() - 0.5) * 40,
              vy: (Math.random() - 0.5) * 40,
              r: fl.isCork ? 2.6 + Math.random() * 2.2 : 2.0 + Math.random() * 1.6,
              life: 0.28 + Math.random() * 0.18,
              maxLife: 0.46,
              color: fl.color,
              gravity: 40,
            });
          }
        } else {
          skier.spinScaleX = startFacing;
        }

        if (fl.elapsed >= fl.duration) {
          if (isTitleDemo) {
            if (fl.togglesSwitch) skier.ridingSwitch = !skier.ridingSwitch;
            skier.activeFlip = null;
            skier.spinScaleX = getBaseFacing();
            if (skier.activePose && skier.activePose.fusedWithFlip) skier.activePose = null;
          } else {
            completeActiveFlip();
          }
        }
      } else if (skier.crashTimer > 0) {
        skier.angle += dt * 9;
        skier.spinScaleX = getBaseFacing();
      } else {
        // Naturally align skis toward trajectory / landing slope
        const targetAngle = clamp(Math.atan2(skier.vy, skier.vx) * 0.55, -0.45, 0.52);
        skier.angle = lerp(skier.angle, targetAngle, clamp(dt * 6, 0, 1));
        skier.spinScaleX = lerp(skier.spinScaleX, getBaseFacing(), clamp(dt * 12, 0, 1));
      }

      // Advance active pose (grab / eagle channel — held through flip if fused!)
      if (skier.activePose) {
        const ps = skier.activePose;
        ps.elapsed += dt;
        const lockProgress = ps.fusedWithFlip && skier.activeFlip
          ? clamp(skier.activeFlip.elapsed / skier.activeFlip.duration, 0, 1)
          : clamp(ps.elapsed / ps.duration, 0, 1);
        // Trigger a crisp sparkle right when the rider's hand locks onto the skis/board!
        if (!ps.lockSparked && lockProgress >= 0.24 && (ps.id === "grab" || ps.id === "japan")) {
          ps.lockSparked = true;
          spawnSparkles(skier.x, skier.y - 12, ps.color, 7);
        }
        if (!ps.fusedWithFlip && ps.elapsed >= ps.duration) {
          if (isTitleDemo) {
            skier.activePose = null;
          } else {
            completeActivePose();
          }
        }
      }

      // Touchdown detection
      if (skier.y >= groundY && skier.vy >= 0) {
        skier.y = groundY;
        const landingSlope = getTerrainSlope(skier.x);
        const landingAngle = Math.atan(landingSlope);

        // Check if skier landed mid-flip / mid-cork (upside down!)
        let botchedFlip = false;
        if (!isTitleDemo && skier.activeFlip && skier.activeFlip.riskyLanding) {
          const p = skier.activeFlip.elapsed / skier.activeFlip.duration;
          if (p > 0.22 && p < 0.8) {
            botchedFlip = true;
          }
        }

        skier.grounded = true;
        skier.vy = landingSlope * skier.vx;

        if (botchedFlip) {
          triggerCrash(skier.activeFlip && skier.activeFlip.isCork ? "BOTCHED CORK!" : "BOTCHED FLIP!");
        } else {
          // Generously credit a flip/360/cork >= 76% done (including its fused grab/eagle!)
          if (!isTitleDemo && skier.activeFlip) {
            const p = skier.activeFlip.elapsed / skier.activeFlip.duration;
            if (p >= 0.76 || (!skier.activeFlip.riskyLanding && p >= 0.65)) {
              completeActiveFlip();
            } else {
              skier.activeFlip = null;
            }
          }
          if (!isTitleDemo && skier.activePose && !skier.activePose.fusedWithFlip) {
            const p = skier.activePose.elapsed / skier.activePose.duration;
            if (p >= 0.5) {
              completeActivePose();
            }
          }
          skier.activeFlip = null;
          skier.activePose = null;
          skier.queuedFlip = null;
          skier.queuedPose = null;
          skier.groundSpin = null;
          skier.spinScaleX = getBaseFacing();
          skier.angle = landingAngle;

          // Bank combo points on clean landing (scaled by trail score multiplier!)
          if (!isTitleDemo && skier.airComboCount > 0) {
            const totalComboScore = Math.round(skier.airComboPoints * skier.airComboCount * trail.scoreMult);
            score += totalComboScore;
            tricksLanded += skier.airComboCount;
            if (skier.airComboCount > bestCombo) {
              bestCombo = skier.airComboCount;
            }
            skier.boostTimer = 0.85;
            skier.vx = Math.min(skier.vx + 75, maxSpeed + 80);

            spawnPopup(
              skier.x,
              skier.y - 68,
              skier.airComboCount > 1
                ? `CLEAN ${skier.airComboCount}x COMBO! +${totalComboScore}`
                : `CLEAN LANDING! +${totalComboScore}`,
              "#fde047",
              21
            );
            spawnSparkles(skier.x, skier.y - 16, "#fde047", 18);
            audio.playLand(true);

            skier.airComboCount = 0;
            skier.airComboPoints = 0;
            skier.airComboNames = [];
            updateComboBanner();
          } else if (skier.airTime > 0.25 && !isTitleDemo) {
            audio.playLand(false);
          }

          if (skier.airTime > 0.2) {
            spawnSnowSpray(skier.x, skier.y, 16, 1.15);
          }
        }
        skier.airTime = 0;
      }
    }

    // Distance & continuous skiing score
    if (!isTitleDemo) {
      const dx = Math.max(0, skier.x - prevX);
      score += dx * 0.04 * trail.scoreMult;
      distanceMeters = Math.floor(Math.max(0, (skier.x - 120) / 12));
    }

    // Ski track ribbon on snow
    if (skier.grounded) {
      skier.skiTrail.push({ x: skier.x - 6, y: skier.y + 1, life: 1.0 });
      if (skier.skiTrail.length > 75) skier.skiTrail.shift();
    }
    for (let i = skier.skiTrail.length - 1; i >= 0; i--) {
      skier.skiTrail[i].life -= dt * 0.65;
      if (skier.skiTrail[i].life <= 0) skier.skiTrail.splice(i, 1);
    }

    // Flowing scarf trail physics
    const neckX = skier.x - Math.sin(skier.angle) * 26;
    const neckY = skier.y - Math.cos(skier.angle) * 26;
    if (skier.scarf.length > 0) {
      skier.scarf[0].x = neckX;
      skier.scarf[0].y = neckY;
      for (let i = 1; i < skier.scarf.length; i++) {
        const prev = skier.scarf[i - 1];
        const curr = skier.scarf[i];
        curr.x -= skier.vx * 0.035 * dt;
        curr.y += Math.sin(elapsedTime * 16 + i * 0.9) * 38 * dt;
        const ddx = curr.x - prev.x;
        const ddy = curr.y - prev.y;
        const dist = Math.hypot(ddx, ddy) || 1;
        const segDist = 6.2;
        if (dist > segDist) {
          curr.x = prev.x + (ddx / dist) * segDist;
          curr.y = prev.y + (ddy / dist) * segDist;
        }
      }
    }

    // Coin collection (generous magnetic feel)
    const skierCenterY = skier.y - 22;
    for (let i = 0; i < coins.length; i++) {
      const c = coins[i];
      if (c.collected) continue;
      const dx = c.x - skier.x;
      const dy = c.y - skierCenterY;
      const distSq = dx * dx + dy * dy;

      // Subtle magnetic pull when close
      if (distSq < 92 * 92 && distSq > 36 * 36) {
        const pull = 7.5 * dt;
        c.x = lerp(c.x, skier.x, pull);
        c.y = lerp(c.y, skierCenterY, pull);
      }

      if (distSq < 40 * 40) {
        c.collected = true;
        if (!isTitleDemo) {
          coinsCollected += c.value;
          shopState.coins += c.value;
          saveShopState();
          score += c.points;
          audio.playCoin(c.isStar);
          spawnSparkles(c.x, c.y, c.isStar ? "#fb7185" : "#fde047", c.isStar ? 16 : 9);
          spawnPopup(
            c.x,
            c.y - 14,
            c.isStar ? `STAR COIN! +${c.points}` : `+${c.points}`,
            c.isStar ? "#fda4af" : "#fde047",
            c.isStar ? 18 : 15
          );
        }
      }
    }

    // Obstacle collision & jump-clear bonus
    if (!isTitleDemo) {
      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        if (o.hit) continue;
        const oy = getTerrainY(o.x) - o.radius * 0.55;
        const dx = skier.x - o.x;
        const dy = skier.y - 12 - oy;

        if (Math.abs(dx) < o.radius + 13 && Math.abs(dy) < o.radius + 14) {
          o.hit = true;
          triggerCrash(o.type === "rock" ? "HIT A BOULDER!" : "HIT A STUMP!");
        } else if (!o.cleared && skier.x > o.x + 28 && !skier.grounded) {
          o.cleared = true;
          const clearBonus = Math.round(50 * trail.scoreMult);
          score += clearBonus;
          spawnPopup(o.x, oy - 48, `CLEAR! +${clearBonus}`, "#6ee7b7", 16);
        }
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // Update popups
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= 0.96;
    }

    // Spawn ahead & prune behind
    spawnWorldAhead(skier.x + 2600);
    pruneOldWorld();

    // Smooth camera tracking with dynamic zoom-out on big air!
    const clearance = Math.max(0, getTerrainY(skier.x) - skier.y);
    const targetZoom = clamp(1 - clearance / 980, 0.76, 1.0);
    camera.zoom = lerp(camera.zoom, targetZoom, clamp(dt * 4.5, 0, 1));

    const viewW = width / camera.zoom;
    const viewH = height / camera.zoom;
    const lookAheadX = viewW * 0.26;
    const targetCamX = skier.x - lookAheadX;
    const targetCamY = skier.y - viewH * 0.54 + Math.min(clearance * 0.28, 95);

    camera.x = lerp(camera.x, targetCamX, clamp(dt * 12, 0, 1));
    camera.y = lerp(camera.y, targetCamY, clamp(dt * 8.5, 0, 1));

    if (!isTitleDemo) {
      updateHud();
      updateTrickDockHighlight();
    }
  }

  // Rendering helpers
  function getCurrentPalette() {
    const trail = getSelectedTrail();
    const cycleDist = trail.paletteOffset + (Math.max(0, skier.x - 120) / 12) / 900;
    const idx = Math.floor(cycleDist) % SKY_PALETTES.length;
    const nextIdx = (idx + 1) % SKY_PALETTES.length;
    const t = cycleDist - Math.floor(cycleDist);
    const smoothT = t * t * (3 - 2 * t);
    return {
      a: SKY_PALETTES[idx],
      b: SKY_PALETTES[nextIdx],
      t: smoothT,
    };
  }

  function drawSkyAndMountains() {
    const { a, b, t } = getCurrentPalette();
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, lerpColor(a.top, b.top, t));
    skyGrad.addColorStop(0.55, lerpColor(a.mid, b.mid, t));
    skyGrad.addColorStop(1, lerpColor(a.bot, b.bot, t));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Twinkling stars at dusk/night
    const starAlpha = lerp(a.stars, b.stars, t);
    if (starAlpha > 0.03) {
      ctx.save();
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const tw = 0.55 + 0.45 * Math.sin(elapsedTime * 2.4 + st.twinkle);
        ctx.fillStyle = `rgba(255, 255, 255, ${(starAlpha * tw).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(st.x * width, st.y * height, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Sun / Moon glow
    const sunX = width * 0.78;
    const sunY = height * 0.21;
    const sunColor = lerpColor(a.sun, b.sun, t);
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
    glow.addColorStop(0, sunColor);
    glow.addColorStop(0.28, "rgba(255, 245, 210, 0.32)");
    glow.addColorStop(1, "rgba(255, 245, 210, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 130, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = sunColor;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
    ctx.fill();

    // Far parallax mountain range
    drawMountainLayer(
      0.08,
      height * 0.68,
      145,
      0.0028,
      lerpColor(a.farMtn, b.farMtn, t),
      "rgba(255, 255, 255, 0.35)"
    );

    // Mid parallax jagged peaks
    drawMountainLayer(
      0.16,
      height * 0.77,
      115,
      0.0044,
      lerpColor(a.midMtn, b.midMtn, t),
      "rgba(240, 249, 255, 0.24)"
    );
  }

  function drawMountainLayer(parallax, baseY, amp, freq, fillColor, snowCapColor) {
    const offset = camera.x * parallax;
    const step = 48;
    ctx.beginPath();
    ctx.moveTo(-step, height);
    for (let sx = -step; sx <= width + step; sx += step) {
      const wx = sx + offset;
      const peak =
        Math.abs(Math.sin(wx * freq)) * amp +
        Math.sin(wx * freq * 2.3 + 1.4) * (amp * 0.28);
      const sy = baseY - peak;
      ctx.lineTo(sx, sy);
    }
    ctx.lineTo(width + step, height);
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();

    // Subtle sunlit ridge highlight
    ctx.beginPath();
    for (let sx = -step; sx <= width + step; sx += step) {
      const wx = sx + offset;
      const peak =
        Math.abs(Math.sin(wx * freq)) * amp +
        Math.sin(wx * freq * 2.3 + 1.4) * (amp * 0.28);
      const sy = baseY - peak;
      if (sx === -step) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.strokeStyle = snowCapColor;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function drawPineTree(tx, scale, tint, isFront) {
    const ty = baseSlopeY(tx);
    // Avoid putting a tree right inside a ramp
    if (getRampAt(tx)) return;

    const h = 72 * scale;
    const w = 32 * scale;

    ctx.save();
    ctx.translate(tx, ty + 4);

    // Trunk
    ctx.fillStyle = isFront ? "#4a3327" : "#5a463c";
    ctx.fillRect(-3.5 * scale, -14 * scale, 7 * scale, 18 * scale);

    // Layered pine boughs
    const baseGreen = isFront
      ? tint > 0.5 ? "#134e4a" : "#166534"
      : tint > 0.5 ? "#1e4b5b" : "#255754";

    for (let tier = 0; tier < 3; tier++) {
      const tierY = -12 * scale - tier * (h * 0.24);
      const tierW = w * (1 - tier * 0.22);
      const tierH = h * 0.42;

      ctx.fillStyle = baseGreen;
      ctx.beginPath();
      ctx.moveTo(0, tierY - tierH);
      ctx.lineTo(-tierW, tierY);
      ctx.lineTo(tierW, tierY);
      ctx.closePath();
      ctx.fill();

      // Snow-dusted top cap on each pine tier
      ctx.fillStyle = "rgba(240, 249, 255, 0.85)";
      ctx.beginPath();
      ctx.moveTo(0, tierY - tierH);
      ctx.lineTo(-tierW * 0.45, tierY - tierH * 0.55);
      ctx.lineTo(0, tierY - tierH * 0.65);
      ctx.lineTo(tierW * 0.45, tierY - tierH * 0.55);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function drawSlopeAndRamps(viewLeft, viewRight, viewBottom) {
    const step = 14;
    const startX = Math.floor(viewLeft / step) * step - step;
    const endX = Math.ceil(viewRight / step) * step + step;

    // Deep snow body
    ctx.beginPath();
    ctx.moveTo(startX, viewBottom + 300);
    for (let wx = startX; wx <= endX; wx += step) {
      ctx.lineTo(wx, getTerrainY(wx));
    }
    ctx.lineTo(endX, viewBottom + 300);
    ctx.closePath();

    const snowGrad = ctx.createLinearGradient(0, camera.y + 120, 0, viewBottom + 240);
    snowGrad.addColorStop(0, "#f8fcff");
    snowGrad.addColorStop(0.24, "#dceeff");
    snowGrad.addColorStop(1, "#9cc2e6");
    ctx.fillStyle = snowGrad;
    ctx.fill();

    // Crisp sunlit top crust
    ctx.beginPath();
    for (let wx = startX; wx <= endX; wx += step) {
      const wy = getTerrainY(wx);
      if (wx === startX) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.stroke();

    // Subtle icy contour shadow line just below crust
    ctx.beginPath();
    for (let wx = startX; wx <= endX; wx += step) {
      const wy = getTerrainY(wx) + 14;
      if (wx === startX) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.strokeStyle = "rgba(125, 175, 224, 0.32)";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Highlighted jump kickers (wooden supports + red/white lip + waving flag!)
    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i];
      if (r.xEnd < viewLeft - 60 || r.xStart > viewRight + 60) continue;

      const lipX = r.xEnd;
      const lipTopY = getTerrainY(lipX);
      const lipBaseY = baseSlopeY(lipX);

      // Wooden kicker face under the lip
      ctx.fillStyle = "#92400e";
      ctx.beginPath();
      ctx.moveTo(lipX, lipTopY);
      ctx.lineTo(lipX + 10, lipTopY + 4);
      ctx.lineTo(lipX + 10, lipBaseY + 6);
      ctx.lineTo(lipX - 4, lipBaseY + 6);
      ctx.closePath();
      ctx.fill();

      // Striped bright launch edge along the ramp
      ctx.beginPath();
      const segs = 12;
      for (let s = 0; s <= segs; s++) {
        const wx = lerp(r.xStart, r.xEnd, s / segs);
        const wy = getTerrainY(wx);
        if (s === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 5;
      ctx.stroke();

      // Red triangular jump marker flag at ramp lip
      const wave = Math.sin(elapsedTime * 7 + r.id) * 4;
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(lipX - 4, lipTopY);
      ctx.lineTo(lipX - 4, lipTopY - 40);
      ctx.stroke();

      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.moveTo(lipX - 4, lipTopY - 40);
      ctx.lineTo(lipX + 18, lipTopY - 33 + wave);
      ctx.lineTo(lipX - 4, lipTopY - 25);
      ctx.closePath();
      ctx.fill();
    }

    // Carved ski tracks (tinted to match equipped skis!)
    if (skier.skiTrail.length > 1) {
      const { ski } = getEquippedGear();
      ctx.save();
      ctx.lineCap = "round";
      for (let i = 1; i < skier.skiTrail.length; i++) {
        const p1 = skier.skiTrail[i - 1];
        const p2 = skier.skiTrail[i];
        if (Math.hypot(p2.x - p1.x, p2.y - p1.y) > 45) continue;
        if (ski.trail === "rainbow") {
          const hue = (elapsedTime * 180 + i * 10) % 360;
          ctx.strokeStyle = `hsla(${hue}, 92%, 62%, ${(p2.life * 0.58).toFixed(2)})`;
        } else if (ski.trail === "aurora") {
          const hue = 150 + Math.sin(elapsedTime * 2.5 + i * 0.25) * 65;
          ctx.strokeStyle = `hsla(${hue}, 88%, 62%, ${(p2.life * 0.62).toFixed(2)})`;
        } else {
          ctx.strokeStyle = ski.trail;
          ctx.globalAlpha = clamp(p2.life, 0, 1);
        }
        ctx.lineWidth = getRideMeta(rideStyle).trailWidth;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawSigns(viewLeft, viewRight) {
    for (let i = 0; i < signs.length; i++) {
      const s = signs[i];
      if (s.x < viewLeft - 60 || s.x > viewRight + 60) continue;
      if (getRampAt(s.x)) continue;
      const sy = baseSlopeY(s.x);

      ctx.save();
      ctx.translate(s.x, sy);
      ctx.fillStyle = "#6b4226";
      ctx.fillRect(-3, -44, 6, 48);

      ctx.fillStyle = "#1e3a5f";
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 2;
      drawRoundedRect(-26, -54, 52, 22, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s.label, 0, -43);
      ctx.restore();
    }
  }

  function drawObstacles(viewLeft, viewRight) {
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (o.x < viewLeft - 60 || o.x > viewRight + 60) continue;
      const oy = getTerrainY(o.x);

      ctx.save();
      ctx.translate(o.x, oy);

      if (o.type === "rock") {
        // Jagged alpine boulder with snow cap
        ctx.fillStyle = "#475569";
        ctx.beginPath();
        ctx.moveTo(-24, 5);
        ctx.lineTo(-18, -16);
        ctx.lineTo(-4, -26);
        ctx.lineTo(14, -20);
        ctx.lineTo(24, 5);
        ctx.closePath();
        ctx.fill();

        // Highlight facet
        ctx.fillStyle = "#64748b";
        ctx.beginPath();
        ctx.moveTo(-4, -26);
        ctx.lineTo(14, -20);
        ctx.lineTo(6, 4);
        ctx.lineTo(-10, -4);
        ctx.closePath();
        ctx.fill();

        // Snow cap
        ctx.fillStyle = "#f1f5f9";
        ctx.beginPath();
        ctx.moveTo(-14, -15);
        ctx.lineTo(-4, -26);
        ctx.lineTo(10, -21);
        ctx.lineTo(4, -13);
        ctx.lineTo(-7, -11);
        ctx.closePath();
        ctx.fill();
      } else {
        // Wooden pine stump
        ctx.fillStyle = "#78350f";
        ctx.beginPath();
        ctx.moveTo(-18, 6);
        ctx.lineTo(-13, -22);
        ctx.lineTo(13, -22);
        ctx.lineTo(18, 6);
        ctx.closePath();
        ctx.fill();

        // Cut wood top ring
        ctx.fillStyle = "#d97706";
        ctx.beginPath();
        ctx.ellipse(0, -22, 13, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#fef3c7";
        ctx.beginPath();
        ctx.ellipse(0, -22, 8, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  function drawCoins(viewLeft, viewRight) {
    for (let i = 0; i < coins.length; i++) {
      const c = coins[i];
      if (c.collected || c.x < viewLeft - 40 || c.x > viewRight + 40) continue;

      const bob = Math.sin(elapsedTime * 4.5 + c.phase) * 4;
      const spinScaleX = 0.38 + Math.abs(Math.cos(elapsedTime * 4.2 + c.phase)) * 0.62;
      const r = c.isStar ? 16 : 12;

      ctx.save();
      ctx.translate(c.x, c.y + bob);

      // Soft radiant halo
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.9);
      halo.addColorStop(0, c.isStar ? "rgba(251, 113, 133, 0.55)" : "rgba(251, 191, 36, 0.45)");
      halo.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(spinScaleX, 1);

      // Coin outer rim
      ctx.fillStyle = c.isStar ? "#f43f5e" : "#f59e0b";
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Coin inner face
      ctx.fillStyle = c.isStar ? "#fde047" : "#fef08a";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
      ctx.fill();

      // Center emblem
      ctx.fillStyle = c.isStar ? "#e11d48" : "#d97706";
      ctx.font = `900 ${c.isStar ? 13 : 11}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(c.isStar ? "★" : "$", 0, 1);

      ctx.restore();
    }
  }

  function drawPoleSegment(targetCtx, pole, x1, y1, x2, y2) {
    targetCtx.save();
    const shaftColor = pole.prism
      ? `hsl(${(elapsedTime * 200) % 360}, 94%, 68%)`
      : pole.shaft;
    const basketColor = pole.prism
      ? `hsl(${(elapsedTime * 200 + 90) % 360}, 96%, 64%)`
      : pole.basket;
    if (pole.glow || pole.prism) {
      targetCtx.shadowColor = pole.prism ? shaftColor : pole.glow;
      targetCtx.shadowBlur = 11;
    }
    targetCtx.strokeStyle = shaftColor;
    targetCtx.lineWidth = 2.4;
    targetCtx.lineCap = "round";
    targetCtx.beginPath();
    targetCtx.moveTo(x1, y1);
    targetCtx.lineTo(x2, y2);
    targetCtx.stroke();

    // Snow basket near pole tip
    const bx = lerp(x1, x2, 0.84);
    const by = lerp(y1, y2, 0.84);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * 3.4;
    const ny = (dx / len) * 3.4;
    targetCtx.strokeStyle = basketColor;
    targetCtx.lineWidth = 2.4;
    targetCtx.beginPath();
    targetCtx.moveTo(bx - nx, by - ny);
    targetCtx.lineTo(bx + nx, by + ny);
    targetCtx.stroke();
    targetCtx.restore();
  }

  // Smooth 3-phase grab envelope: Reach (0 -> 0.26) -> Locked Hold & Tweak (0.26 -> 0.72) -> Release (0.72 -> 1.0)
  function computePoseEnvelope(progress) {
    const p = clamp(progress, 0, 1);
    if (p < 0.26) {
      const u = p / 0.26;
      const amount = 1 - Math.pow(1 - u, 3);
      return { amount, tweak: 0, isLocked: false };
    }
    if (p <= 0.72) {
      const holdT = (p - 0.26) / 0.46;
      return { amount: 1, tweak: Math.sin(holdT * Math.PI), isLocked: true };
    }
    const u = (p - 0.72) / 0.28;
    const smooth = u * u * (3 - 2 * u);
    return { amount: 1 - smooth, tweak: 0, isLocked: false };
  }

  function drawGloveAndLock(targetCtx, x, y, outfit, isLocked, lockColor) {
    // Crisp lock-on grab ring right where the glove clamps the ski/board edge!
    if (isLocked) {
      targetCtx.save();
      targetCtx.strokeStyle = lockColor || "#fde047";
      targetCtx.lineWidth = 2;
      targetCtx.globalAlpha = 0.85;
      targetCtx.beginPath();
      targetCtx.arc(x, y, 5.8 + Math.sin(elapsedTime * 28) * 1.1, 0, Math.PI * 2);
      targetCtx.stroke();
      targetCtx.restore();
    }
    targetCtx.save();
    targetCtx.fillStyle = outfit.helmet || "#0f172a";
    targetCtx.strokeStyle = outfit.stripe || "#ffffff";
    targetCtx.lineWidth = 1.2;
    targetCtx.beginPath();
    targetCtx.arc(x, y, 3.1, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.stroke();
    targetCtx.restore();
  }

  function drawSkierRig(targetCtx, gear, pose) {
    const { ski, pole, outfit } = gear;
    const {
      isTuck,
      grabAmt = 0,
      japanAmt = 0,
      eagleAmt = 0,
      grabTweak = 0,
      isGrabLocked = false,
      isCork = false,
      trickColor = null,
    } = pose;

    const auroraHue = 155 + Math.sin(elapsedTime * 2.4) * 65;
    const skiPrimary = ski.rainbow
      ? `hsl(${(elapsedTime * 190) % 360}, 92%, 56%)`
      : ski.aurora
        ? `hsl(${auroraHue}, 88%, 58%)`
        : ski.primary;
    const skiSecondary = ski.rainbow
      ? `hsl(${(elapsedTime * 190 + 75) % 360}, 96%, 68%)`
      : ski.aurora
        ? `hsl(${auroraHue + 55}, 92%, 68%)`
        : ski.secondary;

    // Subtle trick aura ring while performing a trick (double orbital ring for Cork 7 / Cork 9!)
    if (trickColor) {
      targetCtx.save();
      targetCtx.strokeStyle = trickColor;
      targetCtx.globalAlpha = 0.52;
      targetCtx.lineWidth = 2.8;
      targetCtx.beginPath();
      targetCtx.arc(0, -22, 32, 0, Math.PI * 2);
      targetCtx.stroke();
      if (isCork) {
        targetCtx.globalAlpha = 0.42;
        targetCtx.lineWidth = 2.2;
        targetCtx.beginPath();
        targetCtx.ellipse(0, -22, 39, 17, elapsedTime * 8, 0, Math.PI * 2);
        targetCtx.stroke();
      }
      targetCtx.restore();
    }

    // 1. Skis — smoothly lift, scissor-cross (Mute Grab), kick behind (Japan Grab), or spread (Eagle)!
    const skiY = lerp(-1, -11 - grabTweak * 2, grabAmt) + lerp(0, -13 - grabTweak * 2, japanAmt);
    const skiX = lerp(0, -10 - grabTweak * 1.5, japanAmt);
    const japanAngle = (-0.84 - grabTweak * 0.08) * japanAmt;
    const muteCross = (0.46 + grabTweak * 0.07) * grabAmt;

    targetCtx.lineCap = "round";
    if (eagleAmt > 0.02) {
      // Smoothly split skis outward for Spread Eagle
      const spread = eagleAmt;
      targetCtx.save();
      targetCtx.strokeStyle = skiPrimary;
      targetCtx.lineWidth = 4.6;
      targetCtx.beginPath();
      targetCtx.moveTo(lerp(-24, -26, spread), lerp(-1, -4, spread));
      targetCtx.lineTo(lerp(0, -4, spread), lerp(-1, -10, spread));
      targetCtx.moveTo(lerp(0, 4, spread), lerp(-1, -10, spread));
      targetCtx.lineTo(lerp(24, 28, spread), lerp(-1, -2, spread));
      targetCtx.stroke();
      targetCtx.restore();
    } else {
      // Draw back ski (scissors opposite during Mute Grab so you clearly watch them cross & uncross!)
      targetCtx.save();
      targetCtx.translate(skiX, skiY);
      targetCtx.rotate(japanAngle - muteCross);
      if (ski.rainbow || ski.aurora) {
        targetCtx.shadowColor = skiPrimary;
        targetCtx.shadowBlur = 9;
      }
      targetCtx.strokeStyle = skiPrimary;
      targetCtx.lineWidth = 4.8;
      targetCtx.beginPath();
      targetCtx.moveTo(-23, 0);
      targetCtx.lineTo(22, 0);
      targetCtx.quadraticCurveTo(28, 0, 31, -6);
      targetCtx.stroke();

      targetCtx.strokeStyle = skiSecondary;
      targetCtx.lineWidth = 2.2;
      targetCtx.beginPath();
      targetCtx.moveTo(-19, -1.3);
      targetCtx.lineTo(21, -1.3);
      targetCtx.stroke();
      targetCtx.restore();

      // Draw crossed second ski fading in smoothly during Mute Grab
      if (grabAmt > 0.03) {
        targetCtx.save();
        targetCtx.translate(skiX, skiY);
        targetCtx.rotate(muteCross);
        targetCtx.globalAlpha = clamp(grabAmt * 1.4, 0, 1);
        targetCtx.strokeStyle = skiSecondary;
        targetCtx.lineWidth = 4.4;
        targetCtx.beginPath();
        targetCtx.moveTo(-22, 0);
        targetCtx.lineTo(23, 0);
        targetCtx.quadraticCurveTo(28, 0, 30, -5);
        targetCtx.stroke();
        targetCtx.restore();
      }
    }

    // 2. Articulated Body Coordinates (smoothly interpolated from neutral -> grabbed -> released!)
    const baseHipY = isTuck ? -16 : -21;
    const baseShoulderX = isTuck ? 8 : 4;
    const baseShoulderY = isTuck ? -27 : -36;

    const hipX = -2;
    let hipY = baseHipY;
    let shoulderX = baseShoulderX;
    let shoulderY = baseShoulderY;

    if (grabAmt > 0) {
      hipY = lerp(hipY, -19.5, grabAmt);
      shoulderX = lerp(shoulderX, 6.5, grabAmt);
      shoulderY = lerp(shoulderY, -32.5, grabAmt);
    }
    if (japanAmt > 0) {
      hipY = lerp(hipY, -20, japanAmt);
      shoulderX = lerp(shoulderX, 7.5, japanAmt);
      shoulderY = lerp(shoulderY, -33.5, japanAmt);
    }
    if (eagleAmt > 0) {
      shoulderX = lerp(shoulderX, 0, eagleAmt);
      shoulderY = lerp(shoulderY, -38.5, eagleAmt);
    }

    // Legs & knees
    targetCtx.strokeStyle = outfit.pants;
    targetCtx.lineWidth = 5.5;
    targetCtx.lineJoin = "round";
    if (eagleAmt > 0.02) {
      const fLx = lerp(-3, -15, eagleAmt);
      const fRx = lerp(-3, 15, eagleAmt);
      const fY = lerp(-3, -7, eagleAmt);
      targetCtx.beginPath();
      targetCtx.moveTo(fLx, fY);
      targetCtx.lineTo(0, hipY);
      targetCtx.lineTo(fRx, fY);
      targetCtx.stroke();
    } else {
      let bootX = -3;
      let bootY = -3;
      let kneeX = 6;
      let kneeY = isTuck ? -10 : -12;

      if (grabAmt > 0) {
        bootX = lerp(bootX, -4, grabAmt);
        bootY = lerp(bootY, -11 - grabTweak * 1.5, grabAmt);
        kneeX = lerp(kneeX, 9.5, grabAmt);
        kneeY = lerp(kneeY, -17.5 - grabTweak, grabAmt);
      }
      if (japanAmt > 0) {
        bootX = lerp(bootX, -12 - grabTweak * 1.5, japanAmt);
        bootY = lerp(bootY, -15 - grabTweak * 1.5, japanAmt);
        kneeX = lerp(kneeX, 9, japanAmt);
        kneeY = lerp(kneeY, -15.5, japanAmt);
      }

      targetCtx.beginPath();
      targetCtx.moveTo(bootX, bootY);
      targetCtx.lineTo(kneeX, kneeY);
      targetCtx.lineTo(hipX, hipY);
      targetCtx.stroke();
    }

    // 3. Torso (alpine jacket)
    targetCtx.strokeStyle = outfit.jacket;
    targetCtx.lineWidth = 9.5;
    targetCtx.beginPath();
    targetCtx.moveTo(hipX, hipY);
    targetCtx.lineTo(shoulderX, shoulderY);
    targetCtx.stroke();

    targetCtx.strokeStyle = outfit.stripe;
    targetCtx.lineWidth = 3;
    targetCtx.beginPath();
    targetCtx.moveTo((hipX + shoulderX) * 0.35, (hipY + shoulderY) * 0.52);
    targetCtx.lineTo(shoulderX - 1, shoulderY + 3);
    targetCtx.stroke();

    // 4. Articulated Arms, Gloves & Ski Poles (watch the arm reach down, clamp the ski, and release!)
    targetCtx.strokeStyle = outfit.sleeve;
    targetCtx.lineWidth = 4.2;
    targetCtx.lineJoin = "round";

    if (eagleAmt > 0.02) {
      const lHandX = lerp(-10, -19, eagleAmt);
      const lHandY = lerp(shoulderY + 8, shoulderY - 12, eagleAmt);
      const rHandX = lerp(11, 19, eagleAmt);
      const rHandY = lerp(shoulderY + 10, shoulderY - 12, eagleAmt);
      targetCtx.beginPath();
      targetCtx.moveTo(shoulderX, shoulderY);
      targetCtx.lineTo(lHandX, lHandY);
      targetCtx.moveTo(shoulderX, shoulderY);
      targetCtx.lineTo(rHandX, rHandY);
      targetCtx.stroke();
      drawPoleSegment(targetCtx, pole, lHandX, lHandY, lHandX - 15, lHandY - 10 * eagleAmt + 12 * (1 - eagleAmt));
      drawPoleSegment(targetCtx, pole, rHandX, rHandY, rHandX + 15, rHandY - 10 * eagleAmt + 12 * (1 - eagleAmt));
      drawGloveAndLock(targetCtx, lHandX, lHandY, outfit, false, trickColor);
      drawGloveAndLock(targetCtx, rHandX, rHandY, outfit, false, trickColor);
    } else if (grabAmt > 0.01 || japanAmt > 0.01) {
      const neutralHandX = isTuck ? 14 : 11;
      const neutralHandY = isTuck ? -20 : -26;
      const neutralElbowX = lerp(shoulderX, neutralHandX, 0.55) + 2;
      const neutralElbowY = lerp(shoulderY, neutralHandY, 0.55) + 3;

      if (japanAmt >= grabAmt) {
        // Japan Grab: back arm reaches behind knees to clamp the outside ski edge; lead arm + pole flares forward!
        const grabHandX = lerp(shoulderX - 7, skiX - 1, japanAmt);
        const grabHandY = lerp(shoulderY + 9, skiY - 1, japanAmt);
        const grabElbowX = lerp(shoulderX - 4, -8, japanAmt);
        const grabElbowY = lerp(shoulderY + 5, -24, japanAmt);

        const leadHandX = lerp(neutralHandX, 21, japanAmt);
        const leadHandY = lerp(neutralHandY, shoulderY - 10, japanAmt);
        const leadElbowX = lerp(neutralElbowX, 14, japanAmt);
        const leadElbowY = lerp(neutralElbowY, shoulderY - 3, japanAmt);

        // Reaching back arm (elbow -> glove on ski!)
        targetCtx.beginPath();
        targetCtx.moveTo(shoulderX, shoulderY);
        targetCtx.lineTo(grabElbowX, grabElbowY);
        targetCtx.lineTo(grabHandX, grabHandY);
        targetCtx.stroke();

        // Lead balance arm + pole
        targetCtx.beginPath();
        targetCtx.moveTo(shoulderX, shoulderY);
        targetCtx.lineTo(leadElbowX, leadElbowY);
        targetCtx.lineTo(leadHandX, leadHandY);
        targetCtx.stroke();
        drawPoleSegment(
          targetCtx,
          pole,
          leadHandX,
          leadHandY,
          leadHandX + lerp(-24, 15, japanAmt),
          leadHandY + lerp(15, -10, japanAmt)
        );

        drawGloveAndLock(targetCtx, grabHandX, grabHandY, outfit, isGrabLocked, trickColor);
        drawGloveAndLock(targetCtx, leadHandX, leadHandY, outfit, false, trickColor);
      } else {
        // Mute Grab: lead arm swings DOWN with bent elbow to clamp the crossed skis; free arm + pole flares back!
        const grabHandX = lerp(neutralHandX, 8, grabAmt);
        const grabHandY = lerp(neutralHandY, skiY - 1, grabAmt);
        const grabElbowX = lerp(neutralElbowX, 15, grabAmt);
        const grabElbowY = lerp(neutralElbowY, -21, grabAmt);

        const freeHandX = lerp(shoulderX - 6, -16, grabAmt);
        const freeHandY = lerp(shoulderY + 9, shoulderY - 6, grabAmt);
        const freeElbowX = lerp(shoulderX - 4, -8, grabAmt);
        const freeElbowY = lerp(shoulderY + 5, shoulderY - 1, grabAmt);

        // Balance arm + trailing ski pole
        targetCtx.beginPath();
        targetCtx.moveTo(shoulderX, shoulderY);
        targetCtx.lineTo(freeElbowX, freeElbowY);
        targetCtx.lineTo(freeHandX, freeHandY);
        targetCtx.stroke();
        drawPoleSegment(targetCtx, pole, freeHandX, freeHandY, freeHandX - 15, freeHandY + 11);

        // Reaching grab arm (shoulder -> elbow -> glove clamping crossed skis!)
        targetCtx.beginPath();
        targetCtx.moveTo(shoulderX, shoulderY);
        targetCtx.lineTo(grabElbowX, grabElbowY);
        targetCtx.lineTo(grabHandX, grabHandY);
        targetCtx.stroke();

        drawGloveAndLock(targetCtx, freeHandX, freeHandY, outfit, false, trickColor);
        drawGloveAndLock(targetCtx, grabHandX, grabHandY, outfit, isGrabLocked, trickColor);
      }
    } else {
      const handX = isTuck ? 14 : 11;
      const handY = isTuck ? -20 : -26;
      const elbowX = lerp(shoulderX, handX, 0.5) + 1.5;
      const elbowY = lerp(shoulderY, handY, 0.5) + 3;
      targetCtx.beginPath();
      targetCtx.moveTo(shoulderX, shoulderY);
      targetCtx.lineTo(elbowX, elbowY);
      targetCtx.lineTo(handX, handY);
      targetCtx.stroke();

      drawPoleSegment(targetCtx, pole, handX, handY, handX - 25, handY + (isTuck ? 5 : 15));
      drawGloveAndLock(targetCtx, handX, handY, outfit, false, trickColor);
    }

    // 5. Head + Helmet + Reflective Goggles
    const headX = shoulderX + (isTuck ? 4 : 2);
    const headY = shoulderY - 8;

    targetCtx.fillStyle = "#fde68a";
    targetCtx.beginPath();
    targetCtx.arc(headX, headY, 6.8, 0, Math.PI * 2);
    targetCtx.fill();

    targetCtx.fillStyle = outfit.helmet;
    targetCtx.beginPath();
    targetCtx.arc(headX - 0.5, headY - 1.2, 7.2, Math.PI * 0.92, Math.PI * 2.08);
    targetCtx.fill();

    targetCtx.fillStyle = outfit.aurora
      ? `hsl(${155 + Math.sin(elapsedTime * 2.8) * 65}, 92%, 62%)`
      : outfit.goggles;
    drawRoundedRectOn(targetCtx, headX + 1.5, headY - 3, 6.2, 4.2, 2);
    targetCtx.fill();
  }

  // Full Snowboarder Character Rig (sideways stance, twin-tip freestyle board, no poles, smooth grab/release!)
  function drawSnowboarderRig(targetCtx, gear, pose) {
    const { ski: board, outfit } = gear;
    const {
      isTuck,
      grabAmt = 0,
      japanAmt = 0,
      eagleAmt = 0,
      grabTweak = 0,
      isGrabLocked = false,
      isCork = false,
      trickColor = null,
    } = pose;

    const auroraHue = 155 + Math.sin(elapsedTime * 2.4) * 65;
    const boardPrimary = board.rainbow
      ? `hsl(${(elapsedTime * 190) % 360}, 92%, 56%)`
      : board.aurora
        ? `hsl(${auroraHue}, 88%, 58%)`
        : board.primary;
    const boardSecondary = board.rainbow
      ? `hsl(${(elapsedTime * 190 + 75) % 360}, 96%, 68%)`
      : board.aurora
        ? `hsl(${auroraHue + 55}, 92%, 68%)`
        : board.secondary;

    // Trick aura ring
    if (trickColor) {
      targetCtx.save();
      targetCtx.strokeStyle = trickColor;
      targetCtx.globalAlpha = 0.52;
      targetCtx.lineWidth = 2.8;
      targetCtx.beginPath();
      targetCtx.arc(0, -22, 33, 0, Math.PI * 2);
      targetCtx.stroke();
      if (isCork) {
        targetCtx.globalAlpha = 0.42;
        targetCtx.lineWidth = 2.2;
        targetCtx.beginPath();
        targetCtx.ellipse(0, -22, 40, 17, elapsedTime * 8, 0, Math.PI * 2);
        targetCtx.stroke();
      }
      targetCtx.restore();
    }

    // 1. Twin-Tip Freestyle Snowboard (tweaks cleanly for Mute/Indy, Japan Air, & Method/Spread!)
    const boardY =
      -2 +
      lerp(0, -10.5 - grabTweak * 2.2, grabAmt) +
      lerp(0, -12.5 - grabTweak * 2.2, japanAmt) +
      lerp(0, -8.5, eagleAmt);
    const boardX = lerp(0, -5, japanAmt) + lerp(0, -4, eagleAmt);
    const boardAngle =
      (-0.34 - grabTweak * 0.09) * grabAmt +
      (0.56 + grabTweak * 0.1) * japanAmt +
      (-0.48) * eagleAmt;

    // Compute world-in-rig binding positions so boots stay locked to the board during grabs & tweaks!
    const cosB = Math.cos(boardAngle);
    const sinB = Math.sin(boardAngle);
    const backFootX = boardX - 9.5 * cosB;
    const backFootY = boardY - 9.5 * sinB - 2;
    const frontFootX = boardX + 9.5 * cosB;
    const frontFootY = boardY + 9.5 * sinB - 2;

    // Draw the wide twin-tip snowboard deck
    targetCtx.save();
    targetCtx.translate(boardX, boardY);
    targetCtx.rotate(boardAngle);
    if (board.rainbow || board.aurora) {
      targetCtx.shadowColor = boardPrimary;
      targetCtx.shadowBlur = 11;
    }
    targetCtx.lineCap = "round";
    // Outer board deck with upturned twin nose & tail
    targetCtx.strokeStyle = boardPrimary;
    targetCtx.lineWidth = 7.0;
    targetCtx.beginPath();
    targetCtx.moveTo(-28, -4.5);
    targetCtx.quadraticCurveTo(-24, 0, -19, 0);
    targetCtx.lineTo(19, 0);
    targetCtx.quadraticCurveTo(24, 0, 28, -4.5);
    targetCtx.stroke();

    // Center graphic stripe
    targetCtx.strokeStyle = boardSecondary;
    targetCtx.lineWidth = 3.0;
    targetCtx.beginPath();
    targetCtx.moveTo(-21, -0.8);
    targetCtx.lineTo(21, -0.8);
    targetCtx.stroke();

    // Two snowboard bindings mounted on the deck
    targetCtx.fillStyle = "#0f172a";
    targetCtx.fillRect(-12, -5.5, 5.5, 4.5);
    targetCtx.fillRect(6.5, -5.5, 5.5, 4.5);
    targetCtx.restore();

    // 2. Sideways Snowboarder Stance (two distinct bent knees locked into the bindings!)
    const hipX = lerp(0, 1.5, grabAmt) + lerp(0, 3, japanAmt);
    const hipY = isTuck ? -16 : lerp(-20.5, -22, Math.max(grabAmt, japanAmt));
    const shoulderX = isTuck ? 5 : lerp(1.5, 4, grabAmt) + lerp(0, 5, japanAmt);
    const shoulderY = isTuck ? -27.5 : lerp(-36, -33.5, Math.max(grabAmt, japanAmt));

    const backKneeX = lerp(backFootX, hipX, 0.5) - (isTuck ? 3 : 2) - japanAmt * 3;
    const backKneeY = lerp(backFootY, hipY, 0.52) - (grabAmt * 3 + japanAmt * 4);
    const frontKneeX = lerp(frontFootX, hipX, 0.5) + (isTuck ? 4 : 3) + grabAmt * 2;
    const frontKneeY = lerp(frontFootY, hipY, 0.52) - (grabAmt * 3.5 + japanAmt * 3);

    targetCtx.strokeStyle = outfit.pants;
    targetCtx.lineWidth = 5.4;
    targetCtx.lineJoin = "round";
    targetCtx.lineCap = "round";
    // Back leg
    targetCtx.beginPath();
    targetCtx.moveTo(backFootX, backFootY);
    targetCtx.lineTo(backKneeX, backKneeY);
    targetCtx.lineTo(hipX - 2, hipY);
    targetCtx.stroke();
    // Front leg
    targetCtx.beginPath();
    targetCtx.moveTo(frontFootX, frontFootY);
    targetCtx.lineTo(frontKneeX, frontKneeY);
    targetCtx.lineTo(hipX + 2, hipY);
    targetCtx.stroke();

    // 3. Snowboard Jacket Torso (slightly broader sideways stance)
    targetCtx.strokeStyle = outfit.jacket;
    targetCtx.lineWidth = 10.2;
    targetCtx.beginPath();
    targetCtx.moveTo(hipX, hipY);
    targetCtx.lineTo(shoulderX, shoulderY);
    targetCtx.stroke();

    targetCtx.strokeStyle = outfit.stripe;
    targetCtx.lineWidth = 3.2;
    targetCtx.beginPath();
    targetCtx.moveTo(hipX - 2, (hipY + shoulderY) * 0.5);
    targetCtx.lineTo(shoulderX + 3, (hipY + shoulderY) * 0.5 - 2);
    targetCtx.stroke();

    // 4. Dynamic Free Balance Arms (NO poles!) — smooth animated grab reach, edge clamp, & release!
    const sway = Math.sin(elapsedTime * 5.2) * 1.4;
    const baseBackHandX = isTuck ? -9 : -15;
    const baseBackHandY = isTuck ? -22 : -29 + sway;
    const baseFrontHandX = isTuck ? 14 : 16;
    const baseFrontHandY = isTuck ? -21 : -28 - sway;

    let backHandX = baseBackHandX;
    let backHandY = baseBackHandY;
    let backElbowX = lerp(shoulderX, backHandX, 0.5) - 2;
    let backElbowY = lerp(shoulderY, backHandY, 0.5) + 2;

    let frontHandX = baseFrontHandX;
    let frontHandY = baseFrontHandY;
    let frontElbowX = lerp(shoulderX, frontHandX, 0.5) + 2;
    let frontElbowY = lerp(shoulderY, frontHandY, 0.5) + 2;

    let lockBack = false;
    let lockFront = false;

    if (eagleAmt > 0.01) {
      // Method / Spread Eagle: both arms flung wide open for huge hangtime!
      backHandX = lerp(backHandX, -23, eagleAmt);
      backHandY = lerp(backHandY, shoulderY - 12, eagleAmt);
      backElbowX = lerp(backElbowX, -13, eagleAmt);
      backElbowY = lerp(backElbowY, shoulderY - 5, eagleAmt);

      frontHandX = lerp(frontHandX, 23, eagleAmt);
      frontHandY = lerp(frontHandY, shoulderY - 12, eagleAmt);
      frontElbowX = lerp(frontElbowX, 13, eagleAmt);
      frontElbowY = lerp(frontElbowY, shoulderY - 5, eagleAmt);
    } else if (japanAmt >= grabAmt && japanAmt > 0.01) {
      // Snowboard Japan Air: front hand reaches down to clamp the tweaked toe edge; back arm flings skyward!
      const targetX = boardX - 1 * cosB;
      const targetY = boardY - 1 * sinB - 1;
      frontHandX = lerp(frontHandX, targetX, japanAmt);
      frontHandY = lerp(frontHandY, targetY, japanAmt);
      frontElbowX = lerp(frontElbowX, 11, japanAmt);
      frontElbowY = lerp(frontElbowY, -22, japanAmt);

      backHandX = lerp(backHandX, -20, japanAmt);
      backHandY = lerp(backHandY, shoulderY - 13, japanAmt);
      backElbowX = lerp(backElbowX, -11, japanAmt);
      backElbowY = lerp(backElbowY, shoulderY - 5, japanAmt);
      lockFront = isGrabLocked;
    } else if (grabAmt > 0.01) {
      // Snowboard Mute / Indy Grab: back hand reaches cleanly DOWN onto the center board edge; lead arm throws up!
      const targetX = boardX + 2 * cosB;
      const targetY = boardY + 2 * sinB - 1;
      backHandX = lerp(backHandX, targetX, grabAmt);
      backHandY = lerp(backHandY, targetY, grabAmt);
      backElbowX = lerp(backElbowX, -9, grabAmt);
      backElbowY = lerp(backElbowY, -21, grabAmt);

      frontHandX = lerp(frontHandX, 21, grabAmt);
      frontHandY = lerp(frontHandY, shoulderY - 11, grabAmt);
      frontElbowX = lerp(frontElbowX, 12, grabAmt);
      frontElbowY = lerp(frontElbowY, shoulderY - 4, grabAmt);
      lockBack = isGrabLocked;
    }

    targetCtx.strokeStyle = outfit.sleeve;
    targetCtx.lineWidth = 4.2;
    targetCtx.lineJoin = "round";
    // Back arm
    targetCtx.beginPath();
    targetCtx.moveTo(shoulderX - 2, shoulderY);
    targetCtx.lineTo(backElbowX, backElbowY);
    targetCtx.lineTo(backHandX, backHandY);
    targetCtx.stroke();
    // Front arm
    targetCtx.beginPath();
    targetCtx.moveTo(shoulderX + 2, shoulderY);
    targetCtx.lineTo(frontElbowX, frontElbowY);
    targetCtx.lineTo(frontHandX, frontHandY);
    targetCtx.stroke();

    drawGloveAndLock(targetCtx, backHandX, backHandY, outfit, lockBack, trickColor);
    drawGloveAndLock(targetCtx, frontHandX, frontHandY, outfit, lockFront, trickColor);

    // 5. Head + Helmet + Goggles looking downhill
    const headX = shoulderX + (isTuck ? 3 : 1.5);
    const headY = shoulderY - 8;

    targetCtx.fillStyle = "#fde68a";
    targetCtx.beginPath();
    targetCtx.arc(headX, headY, 6.8, 0, Math.PI * 2);
    targetCtx.fill();

    targetCtx.fillStyle = outfit.helmet;
    targetCtx.beginPath();
    targetCtx.arc(headX - 0.5, headY - 1.2, 7.2, Math.PI * 0.92, Math.PI * 2.08);
    targetCtx.fill();

    targetCtx.fillStyle = outfit.aurora
      ? `hsl(${155 + Math.sin(elapsedTime * 2.8) * 65}, 92%, 62%)`
      : outfit.goggles;
    drawRoundedRectOn(targetCtx, headX + 1.5, headY - 3, 6.2, 4.2, 2);
    targetCtx.fill();
  }

  // Shared helper for equipped board/ride theme colors
  function getGearAccentColors(gear) {
    const { ski } = gear;
    const auroraHue = 155 + Math.sin(elapsedTime * 2.4) * 65;
    const primary = ski.rainbow
      ? `hsl(${(elapsedTime * 190) % 360}, 92%, 56%)`
      : ski.aurora
        ? `hsl(${auroraHue}, 88%, 58%)`
        : ski.primary;
    const secondary = ski.rainbow
      ? `hsl(${(elapsedTime * 190 + 75) % 360}, 96%, 68%)`
      : ski.aurora
        ? `hsl(${auroraHue + 55}, 92%, 68%)`
        : ski.secondary;
    return { primary, secondary, glowing: Boolean(ski.rainbow || ski.aurora) };
  }

  function drawTrickAura(targetCtx, trickColor, isCork, cy = -24, r = 34) {
    if (!trickColor) return;
    targetCtx.save();
    targetCtx.strokeStyle = trickColor;
    targetCtx.globalAlpha = 0.52;
    targetCtx.lineWidth = 2.8;
    targetCtx.beginPath();
    targetCtx.arc(0, cy, r, 0, Math.PI * 2);
    targetCtx.stroke();
    if (isCork) {
      targetCtx.globalAlpha = 0.42;
      targetCtx.lineWidth = 2.2;
      targetCtx.beginPath();
      targetCtx.ellipse(0, cy, r + 7, r * 0.52, elapsedTime * 8, 0, Math.PI * 2);
      targetCtx.stroke();
    }
    targetCtx.restore();
  }

  // Ride 3: ABOMINABLE SNOWMAN (Yeti!) — Huge shaggy snow beast carrying YOU on his shoulders!
  function drawYetiRig(targetCtx, gear, pose) {
    const { outfit } = gear;
    const { primary, secondary, glowing } = getGearAccentColors(gear);
    const {
      isTuck,
      grabAmt = 0,
      japanAmt = 0,
      eagleAmt = 0,
      grabTweak = 0,
      isGrabLocked = false,
      isCork = false,
      trickColor = null,
    } = pose;

    drawTrickAura(targetCtx, trickColor, isCork, -30, 42);

    const stride = Math.sin(elapsedTime * 10.5) * (1 - Math.max(grabAmt, japanAmt, eagleAmt));
    const yetiLean = (-0.28 - grabTweak * 0.08) * grabAmt + (0.34 + grabTweak * 0.08) * japanAmt;

    targetCtx.save();
    targetCtx.rotate(yetiLean);

    // 1. Yeti Big Shaggy Legs & Snow Feet
    const footLift = (grabAmt * 7 + japanAmt * 9 + grabTweak * 2);
    const bFootX = -9 - stride * 5 - japanAmt * 5;
    const bFootY = -2 - footLift;
    const fFootX = 10 + stride * 5 - japanAmt * 3;
    const fFootY = -2 - footLift;

    targetCtx.lineCap = "round";
    targetCtx.lineJoin = "round";
    targetCtx.strokeStyle = "#cbd5e1";
    targetCtx.lineWidth = 9.5;
    targetCtx.beginPath();
    targetCtx.moveTo(bFootX, bFootY);
    targetCtx.lineTo(-7, -14);
    targetCtx.stroke();

    targetCtx.strokeStyle = "#f1f5f9";
    targetCtx.lineWidth = 10;
    targetCtx.beginPath();
    targetCtx.moveTo(fFootX, fFootY);
    targetCtx.lineTo(8, -14);
    targetCtx.stroke();

    // Chunky Yeti Feet
    targetCtx.fillStyle = "#e2e8f0";
    targetCtx.beginPath();
    targetCtx.ellipse(bFootX + 2, bFootY + 1, 7.5, 4, 0, 0, Math.PI * 2);
    targetCtx.ellipse(fFootX + 3, fFootY + 1, 8, 4.2, 0, 0, Math.PI * 2);
    targetCtx.fill();

    // 2. Massive Shaggy Yeti Torso (frosty white fur + equipped ice-crystal crest!)
    targetCtx.save();
    if (glowing) {
      targetCtx.shadowColor = primary;
      targetCtx.shadowBlur = 10;
    }
    targetCtx.fillStyle = "#f8fafc";
    targetCtx.strokeStyle = "#bae6fd";
    targetCtx.lineWidth = 2.2;
    targetCtx.beginPath();
    targetCtx.ellipse(1, -22, 16.5, 14.5, isTuck ? 0.25 : 0.08, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.stroke();
    targetCtx.restore();

    // Shaggy frost belly fur & Pro Shop color ice spikes on Yeti's back!
    targetCtx.fillStyle = secondary;
    targetCtx.beginPath();
    targetCtx.moveTo(-14, -27);
    targetCtx.lineTo(-22, -31);
    targetCtx.lineTo(-15, -21);
    targetCtx.lineTo(-21, -21);
    targetCtx.lineTo(-14, -15);
    targetCtx.closePath();
    targetCtx.fill();

    targetCtx.fillStyle = "#e0f2fe";
    targetCtx.beginPath();
    targetCtx.ellipse(6, -21, 9, 8.5, 0.1, 0, Math.PI * 2);
    targetCtx.fill();

    // 3. Yeti Swinging Furry Arms
    const armOutX = isTuck ? 18 : lerp(19, 25, eagleAmt) + stride * 3;
    const armOutY = isTuck ? -16 : lerp(-19, -31, eagleAmt) - grabAmt * 5;
    targetCtx.strokeStyle = "#f1f5f9";
    targetCtx.lineWidth = 7.5;
    targetCtx.beginPath();
    targetCtx.moveTo(8, -26);
    targetCtx.lineTo(armOutX, armOutY);
    targetCtx.stroke();
    if (eagleAmt > 0.05) {
      targetCtx.beginPath();
      targetCtx.moveTo(-8, -26);
      targetCtx.lineTo(lerp(-14, -26, eagleAmt), lerp(-18, -32, eagleAmt));
      targetCtx.stroke();
    }
    // Yeti paw
    targetCtx.fillStyle = "#cbd5e1";
    targetCtx.beginPath();
    targetCtx.arc(armOutX + 1, armOutY, 4.3, 0, Math.PI * 2);
    targetCtx.fill();

    // 4. Yeti Head + Curved Horns + Glowing Icy Eyes + Roaring Grin!
    const yHeadX = isTuck ? 14 : 11;
    const yHeadY = isTuck ? -32 : -36;

    // Fur ruff around head
    targetCtx.fillStyle = "#f8fafc";
    targetCtx.beginPath();
    targetCtx.arc(yHeadX, yHeadY, 10.5, 0, Math.PI * 2);
    targetCtx.fill();

    // Frosty Yeti face
    targetCtx.fillStyle = "#94a3b8";
    targetCtx.beginPath();
    targetCtx.ellipse(yHeadX + 3.5, yHeadY + 1, 6.8, 6.2, 0, 0, Math.PI * 2);
    targetCtx.fill();

    // Curved Yeti Horns (your rider grabs right onto these during Mute Grab!)
    const hornTipX = yHeadX + 5;
    const hornTipY = yHeadY - 14;
    targetCtx.strokeStyle = primary;
    targetCtx.lineWidth = 3.6;
    targetCtx.beginPath();
    targetCtx.moveTo(yHeadX - 1, yHeadY - 8);
    targetCtx.quadraticCurveTo(yHeadX + 3, yHeadY - 15, hornTipX + 3, hornTipY + 1);
    targetCtx.moveTo(yHeadX - 5, yHeadY - 7);
    targetCtx.quadraticCurveTo(yHeadX - 6, yHeadY - 15, yHeadX - 1, hornTipY + 2);
    targetCtx.stroke();

    // Fierce glowing Yeti eye
    targetCtx.fillStyle = secondary;
    targetCtx.beginPath();
    targetCtx.arc(yHeadX + 5.5, yHeadY - 1.5, 2.2, 0, Math.PI * 2);
    targetCtx.fill();
    // Fanged grin
    targetCtx.fillStyle = "#0f172a";
    targetCtx.beginPath();
    targetCtx.ellipse(yHeadX + 5.5, yHeadY + 3.8, 4.2, 2.1, 0, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.fillStyle = "#ffffff";
    targetCtx.fillRect(yHeadX + 3.2, yHeadY + 2.2, 1.8, 2.2);
    targetCtx.fillRect(yHeadX + 6.8, yHeadY + 2.2, 1.8, 2.2);

    // 5. YOUR RIDER Riding on the Yeti's Shoulders!
    const rHipX = -3;
    const rHipY = -36;
    const rShX = isTuck ? 2 : lerp(-1, 3, grabAmt) - japanAmt * 3;
    const rShY = isTuck ? -46 : lerp(-50, -47, grabAmt);

    // Rider legs straddling Yeti's shoulders
    targetCtx.strokeStyle = outfit.pants;
    targetCtx.lineWidth = 4.6;
    targetCtx.beginPath();
    targetCtx.moveTo(rHipX, rHipY);
    targetCtx.lineTo(rHipX + 5, rHipY + 8);
    targetCtx.lineTo(rHipX + 1, rHipY + 14);
    targetCtx.stroke();

    // Rider jacket torso
    targetCtx.strokeStyle = outfit.jacket;
    targetCtx.lineWidth = 8.4;
    targetCtx.beginPath();
    targetCtx.moveTo(rHipX, rHipY);
    targetCtx.lineTo(rShX, rShY);
    targetCtx.stroke();
    targetCtx.strokeStyle = outfit.stripe;
    targetCtx.lineWidth = 2.6;
    targetCtx.beginPath();
    targetCtx.moveTo(rHipX + 1, (rHipY + rShY) * 0.5);
    targetCtx.lineTo(rShX, rShY + 2);
    targetCtx.stroke();

    // Rider articulated arms: Mute Grab clamps Yeti's Horn! Japan Grab grabs Yeti's Back!
    let grabHandX = lerp(rShX + 9, hornTipX + 1, grabAmt);
    let grabHandY = lerp(rShY + 7, hornTipY + 2, grabAmt);
    let freeHandX = lerp(rShX - 8, -16, grabAmt);
    let freeHandY = lerp(rShY + 4, rShY - 12, grabAmt);
    let lockMain = isGrabLocked && grabAmt > 0.5;
    let lockBack = false;

    if (eagleAmt > 0.02) {
      grabHandX = lerp(rShX + 9, rShX + 18, eagleAmt);
      grabHandY = lerp(rShY + 7, rShY - 12, eagleAmt);
      freeHandX = lerp(rShX - 8, rShX - 18, eagleAmt);
      freeHandY = lerp(rShY + 4, rShY - 12, eagleAmt);
    } else if (japanAmt > grabAmt && japanAmt > 0.02) {
      freeHandX = lerp(rShX - 8, -15, japanAmt);
      freeHandY = lerp(rShY + 4, -27, japanAmt);
      grabHandX = lerp(rShX + 9, rShX + 16, japanAmt);
      grabHandY = lerp(rShY + 7, rShY - 13, japanAmt);
      lockMain = false;
      lockBack = isGrabLocked;
    }

    targetCtx.strokeStyle = outfit.sleeve;
    targetCtx.lineWidth = 3.8;
    targetCtx.beginPath();
    targetCtx.moveTo(rShX, rShY);
    targetCtx.lineTo(lerp(rShX, grabHandX, 0.5) + 2, lerp(rShY, grabHandY, 0.5) + 2);
    targetCtx.lineTo(grabHandX, grabHandY);
    targetCtx.moveTo(rShX, rShY);
    targetCtx.lineTo(lerp(rShX, freeHandX, 0.5) - 2, lerp(rShY, freeHandY, 0.5) + 2);
    targetCtx.lineTo(freeHandX, freeHandY);
    targetCtx.stroke();

    drawGloveAndLock(targetCtx, grabHandX, grabHandY, outfit, lockMain, trickColor);
    drawGloveAndLock(targetCtx, freeHandX, freeHandY, outfit, lockBack, trickColor);

    // Rider head + helmet + goggles
    const rHeadX = rShX + 1.5;
    const rHeadY = rShY - 7;
    targetCtx.fillStyle = "#fde68a";
    targetCtx.beginPath();
    targetCtx.arc(rHeadX, rHeadY, 6.2, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.fillStyle = outfit.helmet;
    targetCtx.beginPath();
    targetCtx.arc(rHeadX - 0.5, rHeadY - 1, 6.6, Math.PI * 0.92, Math.PI * 2.08);
    targetCtx.fill();
    targetCtx.fillStyle = outfit.aurora
      ? `hsl(${155 + Math.sin(elapsedTime * 2.8) * 65}, 92%, 62%)`
      : outfit.goggles;
    drawRoundedRectOn(targetCtx, rHeadX + 1.2, rHeadY - 2.6, 5.6, 3.8, 1.8);
    targetCtx.fill();

    targetCtx.restore();
  }

  // Ride 4: YOUR BROTHER BLAKE! — Tall, brown curly hair, sliding belly-down Superman-style with "BLAKE" hoodie while YOU surf his back!
  function drawBlakeRig(targetCtx, gear, pose) {
    const { outfit } = gear;
    const { primary, secondary, glowing } = getGearAccentColors(gear);
    const {
      isTuck,
      grabAmt = 0,
      japanAmt = 0,
      eagleAmt = 0,
      grabTweak = 0,
      isGrabLocked = false,
      isCork = false,
      trickColor = null,
    } = pose;

    drawTrickAura(targetCtx, trickColor, isCork, -26, 44);

    // Blake's body tweaks/arches just like a longboard when you do grabs!
    const blakeY =
      -6.5 +
      lerp(0, -8.5 - grabTweak * 2, grabAmt) +
      lerp(0, -10.5 - grabTweak * 2, japanAmt) +
      lerp(0, -6, eagleAmt);
    const blakeAngle =
      (-0.26 - grabTweak * 0.08) * grabAmt +
      (0.42 + grabTweak * 0.09) * japanAmt +
      (-0.34) * eagleAmt;

    const cosB = Math.cos(blakeAngle);
    const sinB = Math.sin(blakeAngle);
    const kick = Math.sin(elapsedTime * 11) * 2.5;

    // 1. Draw tall Blake sliding horizontally like a human longboard!
    targetCtx.save();
    targetCtx.translate(0, blakeY);
    targetCtx.rotate(blakeAngle);
    targetCtx.lineCap = "round";
    targetCtx.lineJoin = "round";

    // Blake's extra-long legs / jeans kicking behind
    targetCtx.strokeStyle = "#1e293b";
    targetCtx.lineWidth = 6.4;
    targetCtx.beginPath();
    targetCtx.moveTo(-10, 0);
    targetCtx.lineTo(-34, -1 + kick * 0.55);
    targetCtx.moveTo(-10, 1.8);
    targetCtx.lineTo(-31, -4.5 - kick * 0.55);
    targetCtx.stroke();

    // Blake's bright sneakers! (Target for Japan Grab!)
    targetCtx.fillStyle = "#ef4444";
    drawRoundedRectOn(targetCtx, -41, -4.8 + kick * 0.55, 7.6, 4.4, 2);
    targetCtx.fill();
    targetCtx.fillStyle = "#ffffff";
    targetCtx.fillRect(-40, -1.1 + kick * 0.55, 6, 1.3);

    // Tall Blake's hoodie torso (tinted by Pro Shop board color!)
    targetCtx.save();
    if (glowing) {
      targetCtx.shadowColor = primary;
      targetCtx.shadowBlur = 10;
    }
    targetCtx.fillStyle = primary;
    targetCtx.strokeStyle = secondary;
    targetCtx.lineWidth = 2.1;
    drawRoundedRectOn(targetCtx, -14, -7, 34, 12.6, 6);
    targetCtx.fill();
    targetCtx.stroke();
    targetCtx.restore();

    // Crisp "BLAKE" label on his hoodie!
    targetCtx.fillStyle = "#ffffff";
    targetCtx.font = "900 6.4px sans-serif";
    targetCtx.textAlign = "center";
    targetCtx.textBaseline = "middle";
    targetCtx.fillText("BLAKE", 3, -0.5);

    // Blake's long Superman outstretched arms steering ahead!
    targetCtx.strokeStyle = primary;
    targetCtx.lineWidth = 4.4;
    targetCtx.beginPath();
    targetCtx.moveTo(17, -2);
    targetCtx.lineTo(35, -5.5 - eagleAmt * 6);
    targetCtx.stroke();
    targetCtx.fillStyle = "#fde68a";
    targetCtx.beginPath();
    targetCtx.arc(36, -5.5 - eagleAmt * 6, 2.7, 0, Math.PI * 2);
    targetCtx.fill();

    // Blake's head + lush brown curly hair + hilarious wide grin!
    const bHeadX = 25;
    const bHeadY = -9;
    targetCtx.fillStyle = "#fde68a";
    targetCtx.beginPath();
    targetCtx.arc(bHeadX, bHeadY, 6.6, 0, Math.PI * 2);
    targetCtx.fill();

    // Lush brown curly hair puffs (layered dark chocolate, chestnut & warm brown curls!)
    const curlWave = Math.sin(elapsedTime * 12) * 0.55;
    const darkCurls = [
      [-5.5, -3.2, 3.1],
      [-4.2, -6.2, 3.3],
      [-1.0, -7.6, 3.4],
      [2.5, -7.1, 3.1],
      [5.2, -5.2, 2.7],
      [-6.5, -0.4, 2.7],
    ];
    targetCtx.fillStyle = "#5c3317";
    for (let i = 0; i < darkCurls.length; i++) {
      const [cx, cy, cr] = darkCurls[i];
      targetCtx.beginPath();
      targetCtx.arc(bHeadX + cx, bHeadY + cy + (i % 2 === 0 ? curlWave : -curlWave) * 0.5, cr, 0, Math.PI * 2);
      targetCtx.fill();
    }
    const midCurls = [
      [-3.4, -4.8, 2.6],
      [0.2, -6.4, 2.7],
      [3.4, -5.5, 2.4],
      [-5.2, -1.6, 2.3],
      [-1.8, -7.8, 2.4],
    ];
    targetCtx.fillStyle = "#854d27";
    for (let i = 0; i < midCurls.length; i++) {
      const [cx, cy, cr] = midCurls[i];
      targetCtx.beginPath();
      targetCtx.arc(bHeadX + cx, bHeadY + cy - curlWave * 0.4, cr, 0, Math.PI * 2);
      targetCtx.fill();
    }
    // Subtle sunlit curl highlights
    targetCtx.fillStyle = "#a16236";
    targetCtx.beginPath();
    targetCtx.arc(bHeadX - 1.5, bHeadY - 6.8, 1.5, 0, Math.PI * 2);
    targetCtx.arc(bHeadX + 2.0, bHeadY - 6.1, 1.4, 0, Math.PI * 2);
    targetCtx.arc(bHeadX - 4.4, bHeadY - 4.4, 1.3, 0, Math.PI * 2);
    targetCtx.fill();

    // Excited eyes & huge shouting grin
    targetCtx.fillStyle = "#0f172a";
    targetCtx.beginPath();
    targetCtx.arc(bHeadX + 3.0, bHeadY - 1.0, 1.35, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.fillStyle = "#991b1b";
    targetCtx.beginPath();
    targetCtx.arc(bHeadX + 3.0, bHeadY + 2.5, 2.3, 0, Math.PI);
    targetCtx.fill();
    targetCtx.restore();

    // 2. YOUR RIDER Surfing on tall Blake's Back!
    const backFootX = -9 * cosB;
    const backFootY = blakeY - 9 * sinB - 6.5;
    const frontFootX = 11 * cosB;
    const frontFootY = blakeY + 11 * sinB - 6.5;

    const hipX = lerp(1, 3, grabAmt) + lerp(0, 3, japanAmt);
    const hipY = blakeY - (isTuck ? 18.5 : 22.5);
    const shX = hipX + (isTuck ? 5 : 2) + grabAmt * 3;
    const shY = hipY - (isTuck ? 11 : 15) + grabAmt * 2;

    targetCtx.strokeStyle = outfit.pants;
    targetCtx.lineWidth = 5.0;
    targetCtx.lineCap = "round";
    targetCtx.lineJoin = "round";
    targetCtx.beginPath();
    targetCtx.moveTo(backFootX, backFootY);
    targetCtx.lineTo(lerp(backFootX, hipX, 0.5) - 2, lerp(backFootY, hipY, 0.5) - 2);
    targetCtx.lineTo(hipX - 2, hipY);
    targetCtx.moveTo(frontFootX, frontFootY);
    targetCtx.lineTo(lerp(frontFootX, hipX, 0.5) + 3, lerp(frontFootY, hipY, 0.5) - 2);
    targetCtx.lineTo(hipX + 2, hipY);
    targetCtx.stroke();

    // Rider jacket
    targetCtx.strokeStyle = outfit.jacket;
    targetCtx.lineWidth = 9.4;
    targetCtx.beginPath();
    targetCtx.moveTo(hipX, hipY);
    targetCtx.lineTo(shX, shY);
    targetCtx.stroke();
    targetCtx.strokeStyle = outfit.stripe;
    targetCtx.lineWidth = 3;
    targetCtx.beginPath();
    targetCtx.moveTo(hipX - 1, (hipY + shY) * 0.5);
    targetCtx.lineTo(shX + 2, (hipY + shY) * 0.5 - 2);
    targetCtx.stroke();

    // Rider articulated arms: Mute Grab clamps Blake's hoodie! Japan Grab clamps Blake's sneaker!
    const sway = Math.sin(elapsedTime * 5.2) * 1.4;
    let bHandX = isTuck ? -9 : -15;
    let bHandY = isTuck ? shY + 6 : shY + 5 + sway;
    let fHandX = isTuck ? 14 : 16;
    let fHandY = isTuck ? shY + 7 : shY + 6 - sway;
    let lockBack = false;
    let lockFront = false;

    if (eagleAmt > 0.02) {
      bHandX = lerp(bHandX, -22, eagleAmt);
      bHandY = lerp(bHandY, shY - 12, eagleAmt);
      fHandX = lerp(fHandX, 22, eagleAmt);
      fHandY = lerp(fHandY, shY - 12, eagleAmt);
    } else if (japanAmt > grabAmt && japanAmt > 0.02) {
      // Reach behind to grab tall Blake's sneaker!
      const shoeX = -32 * cosB;
      const shoeY = blakeY - 32 * sinB - 2;
      bHandX = lerp(bHandX, shoeX, japanAmt);
      bHandY = lerp(bHandY, shoeY, japanAmt);
      fHandX = lerp(fHandX, 22, japanAmt);
      fHandY = lerp(fHandY, shY - 12, japanAmt);
      lockBack = isGrabLocked;
    } else if (grabAmt > 0.02) {
      // Reach down to grab Blake's hoodie collar!
      const collarX = 14 * cosB;
      const collarY = blakeY + 14 * sinB - 6;
      fHandX = lerp(fHandX, collarX, grabAmt);
      fHandY = lerp(fHandY, collarY, grabAmt);
      bHandX = lerp(bHandX, -18, grabAmt);
      bHandY = lerp(bHandY, shY - 11, grabAmt);
      lockFront = isGrabLocked;
    }

    targetCtx.strokeStyle = outfit.sleeve;
    targetCtx.lineWidth = 4.0;
    targetCtx.beginPath();
    targetCtx.moveTo(shX - 2, shY);
    targetCtx.lineTo(lerp(shX, bHandX, 0.5) - 2, lerp(shY, bHandY, 0.5) + 2);
    targetCtx.lineTo(bHandX, bHandY);
    targetCtx.moveTo(shX + 2, shY);
    targetCtx.lineTo(lerp(shX, fHandX, 0.5) + 2, lerp(shY, fHandY, 0.5) + 2);
    targetCtx.lineTo(fHandX, fHandY);
    targetCtx.stroke();

    drawGloveAndLock(targetCtx, bHandX, bHandY, outfit, lockBack, trickColor);
    drawGloveAndLock(targetCtx, fHandX, fHandY, outfit, lockFront, trickColor);

    // Rider head + helmet + goggles
    const headX = shX + (isTuck ? 3 : 1.5);
    const headY = shY - 7.5;
    targetCtx.fillStyle = "#fde68a";
    targetCtx.beginPath();
    targetCtx.arc(headX, headY, 6.5, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.fillStyle = outfit.helmet;
    targetCtx.beginPath();
    targetCtx.arc(headX - 0.5, headY - 1.1, 6.9, Math.PI * 0.92, Math.PI * 2.08);
    targetCtx.fill();
    targetCtx.fillStyle = outfit.aurora
      ? `hsl(${155 + Math.sin(elapsedTime * 2.8) * 65}, 92%, 62%)`
      : outfit.goggles;
    drawRoundedRectOn(targetCtx, headX + 1.4, headY - 2.8, 5.9, 4.0, 2);
    targetCtx.fill();
  }

  // Ride 5: TURBO SNOW TUBE! — Glossy bouncy inflatable snow tube with grab handles!
  function drawTubeRig(targetCtx, gear, pose) {
    const { outfit } = gear;
    const { primary, secondary, glowing } = getGearAccentColors(gear);
    const {
      isTuck,
      grabAmt = 0,
      japanAmt = 0,
      eagleAmt = 0,
      grabTweak = 0,
      isGrabLocked = false,
      isCork = false,
      trickColor = null,
    } = pose;

    drawTrickAura(targetCtx, trickColor, isCork, -24, 36);

    const bounce = Math.sin(elapsedTime * 9) * 0.8;
    const tubeY =
      -7 +
      bounce +
      lerp(0, -8.5 - grabTweak * 2, grabAmt) +
      lerp(0, -10 - grabTweak * 2, japanAmt);
    const tubeAngle =
      (-0.32 - grabTweak * 0.08) * grabAmt +
      (0.46 + grabTweak * 0.09) * japanAmt +
      (-0.38) * eagleAmt;

    const cosT = Math.cos(tubeAngle);
    const sinT = Math.sin(tubeAngle);

    // 1. Inflatable Turbo Snow Tube
    targetCtx.save();
    targetCtx.translate(0, tubeY);
    targetCtx.rotate(tubeAngle);
    if (glowing) {
      targetCtx.shadowColor = primary;
      targetCtx.shadowBlur = 12;
    }

    // Main outer inflated donut
    targetCtx.fillStyle = primary;
    targetCtx.strokeStyle = "#0f172a";
    targetCtx.lineWidth = 2;
    targetCtx.beginPath();
    targetCtx.ellipse(0, 0, 26, 9.5, 0, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.stroke();

    // Accent racing stripe band
    targetCtx.strokeStyle = secondary;
    targetCtx.lineWidth = 3.2;
    targetCtx.beginPath();
    targetCtx.ellipse(0, -1, 21, 5.5, 0, 0.15, Math.PI - 0.15);
    targetCtx.stroke();

    // Dark recessed center pocket
    targetCtx.fillStyle = "#0f172a";
    targetCtx.beginPath();
    targetCtx.ellipse(0, -2, 11.5, 3.8, 0, 0, Math.PI * 2);
    targetCtx.fill();

    // Glossy vinyl shine
    targetCtx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    targetCtx.lineWidth = 2;
    targetCtx.beginPath();
    targetCtx.arc(10, -3.5, 7, Math.PI * 1.1, Math.PI * 1.75);
    targetCtx.stroke();

    // Front & back grab handles on the rim!
    targetCtx.strokeStyle = "#f8fafc";
    targetCtx.lineWidth = 2.6;
    targetCtx.beginPath();
    targetCtx.moveTo(-18, -5.5);
    targetCtx.quadraticCurveTo(-15, -10.5, -12, -5.5);
    targetCtx.moveTo(12, -5.5);
    targetCtx.quadraticCurveTo(15, -10.5, 18, -5.5);
    targetCtx.stroke();
    targetCtx.restore();

    // 2. Rider perched/surfing in the Turbo Snow Tube!
    const hipX = 0;
    const hipY = tubeY - (isTuck ? 10 : 14);
    const shX = isTuck ? 5 : 2 + grabAmt * 3;
    const shY = hipY - (isTuck ? 11 : 15);

    // Legs tucked into tube pocket
    targetCtx.strokeStyle = outfit.pants;
    targetCtx.lineWidth = 5.2;
    targetCtx.lineCap = "round";
    targetCtx.lineJoin = "round";
    targetCtx.beginPath();
    targetCtx.moveTo(hipX - 2, hipY);
    targetCtx.lineTo(hipX + 8, hipY + 5);
    targetCtx.lineTo(hipX + 3, tubeY - 2);
    targetCtx.stroke();

    // Torso
    targetCtx.strokeStyle = outfit.jacket;
    targetCtx.lineWidth = 9.4;
    targetCtx.beginPath();
    targetCtx.moveTo(hipX, hipY);
    targetCtx.lineTo(shX, shY);
    targetCtx.stroke();
    targetCtx.strokeStyle = outfit.stripe;
    targetCtx.lineWidth = 3;
    targetCtx.beginPath();
    targetCtx.moveTo(hipX, (hipY + shY) * 0.5);
    targetCtx.lineTo(shX, shY + 3);
    targetCtx.stroke();

    // Articulated arms grabbing front/back tube handles!
    const fHandleX = 15 * cosT;
    const fHandleY = tubeY + 15 * sinT - 8;
    const bHandleX = -15 * cosT;
    const bHandleY = tubeY - 15 * sinT - 8;

    let fHandX = lerp(shX + 12, fHandleX, grabAmt);
    let fHandY = lerp(shY + 9, fHandleY, grabAmt);
    let bHandX = lerp(shX - 11, -18, grabAmt);
    let bHandY = lerp(shY + 8, shY - 10, grabAmt);
    let lockFront = isGrabLocked && grabAmt > 0.5;
    let lockBack = false;

    if (eagleAmt > 0.02) {
      fHandX = lerp(shX + 12, 22, eagleAmt);
      fHandY = lerp(shY + 9, shY - 13, eagleAmt);
      bHandX = lerp(shX - 11, -22, eagleAmt);
      bHandY = lerp(shY + 8, shY - 13, eagleAmt);
    } else if (japanAmt > grabAmt && japanAmt > 0.02) {
      bHandX = lerp(shX - 11, bHandleX, japanAmt);
      bHandY = lerp(shY + 8, bHandleY, japanAmt);
      fHandX = lerp(shX + 12, 20, japanAmt);
      fHandY = lerp(shY + 9, shY - 12, japanAmt);
      lockFront = false;
      lockBack = isGrabLocked;
    }

    targetCtx.strokeStyle = outfit.sleeve;
    targetCtx.lineWidth = 4.0;
    targetCtx.beginPath();
    targetCtx.moveTo(shX + 2, shY);
    targetCtx.lineTo(lerp(shX, fHandX, 0.5) + 2, lerp(shY, fHandY, 0.5) + 2);
    targetCtx.lineTo(fHandX, fHandY);
    targetCtx.moveTo(shX - 2, shY);
    targetCtx.lineTo(lerp(shX, bHandX, 0.5) - 2, lerp(shY, bHandY, 0.5) + 2);
    targetCtx.lineTo(bHandX, bHandY);
    targetCtx.stroke();

    drawGloveAndLock(targetCtx, fHandX, fHandY, outfit, lockFront, trickColor);
    drawGloveAndLock(targetCtx, bHandX, bHandY, outfit, lockBack, trickColor);

    // Rider head + helmet + goggles
    const headX = shX + (isTuck ? 3 : 1.5);
    const headY = shY - 7.5;
    targetCtx.fillStyle = "#fde68a";
    targetCtx.beginPath();
    targetCtx.arc(headX, headY, 6.5, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.fillStyle = outfit.helmet;
    targetCtx.beginPath();
    targetCtx.arc(headX - 0.5, headY - 1.1, 6.9, Math.PI * 0.92, Math.PI * 2.08);
    targetCtx.fill();
    targetCtx.fillStyle = outfit.aurora
      ? `hsl(${155 + Math.sin(elapsedTime * 2.8) * 65}, 92%, 62%)`
      : outfit.goggles;
    drawRoundedRectOn(targetCtx, headX + 1.4, headY - 2.8, 5.9, 4.0, 2);
    targetCtx.fill();
  }

  function drawRiderRig(targetCtx, gear, pose) {
    if (rideStyle === "snowboard") {
      drawSnowboarderRig(targetCtx, gear, pose);
    } else if (rideStyle === "yeti") {
      drawYetiRig(targetCtx, gear, pose);
    } else if (rideStyle === "blake") {
      drawBlakeRig(targetCtx, gear, pose);
    } else if (rideStyle === "tube") {
      drawTubeRig(targetCtx, gear, pose);
    } else {
      drawSkierRig(targetCtx, gear, pose);
    }
  }

  function drawSkier() {
    const gear = getEquippedGear();

    // Draw flowing scarf in world coordinates first
    if (skier.scarf.length > 1) {
      ctx.save();
      ctx.strokeStyle = gear.outfit.aurora
        ? `hsl(${175 + Math.sin(elapsedTime * 2.6) * 70}, 90%, 64%)`
        : gear.outfit.scarf;
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(skier.scarf[0].x, skier.scarf[0].y);
      for (let i = 1; i < skier.scarf.length; i++) {
        ctx.lineTo(skier.scarf[i].x, skier.scarf[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Blink briefly during post-crash invulnerability
    if (skier.invulnTimer > 0 && Math.floor(elapsedTime * 14) % 2 === 0 && skier.crashTimer <= 0) {
      return;
    }

    // Soft ground shadow directly below skier
    const groundY = getTerrainY(skier.x);
    const clearance = Math.max(0, groundY - skier.y);
    const shadowScale = clamp(1 - clearance / 380, 0.25, 1);
    ctx.save();
    ctx.translate(skier.x, groundY + 2);
    ctx.rotate(Math.atan(getTerrainSlope(skier.x)));
    ctx.fillStyle = `rgba(15, 35, 68, ${(0.22 * shadowScale).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Active trick pose info with smooth Reach -> Lock/Tweak -> Release envelope!
    const ps = skier.activePose;
    const fl = skier.activeFlip;
    let env = { amount: 0, tweak: 0, isLocked: false };
    if (ps) {
      const p = ps.fusedWithFlip && fl
        ? clamp(fl.elapsed / fl.duration, 0, 1)
        : clamp(ps.elapsed / ps.duration, 0, 1);
      env = computePoseEnvelope(p);
    }

    const grabAmt = ps && ps.id === "grab" ? env.amount : 0;
    const japanAmt = ps && ps.id === "japan" ? env.amount : 0;
    const eagleAmt = ps && ps.id === "eagle" ? env.amount : 0;
    const isCork = Boolean(fl && fl.isCork);
    const isFusion = Boolean(fl && ps);
    const pose = {
      isTuck: !ps && (skier.tucking || Boolean(fl)),
      grabAmt,
      japanAmt,
      eagleAmt,
      grabTweak: env.tweak,
      isGrabLocked: env.isLocked && (grabAmt > 0 || japanAmt > 0),
      isCork,
      trickColor: isFusion
        ? "#fde047"
        : fl
          ? fl.color
          : ps
            ? ps.color
            : null,
    };

    ctx.save();
    ctx.translate(skier.x, skier.y);
    ctx.rotate(skier.angle);
    ctx.scale(skier.spinScaleX, 1);
    drawRiderRig(ctx, gear, pose);
    ctx.restore();
  }

  function renderShopPreview() {
    if (!shopOpen || !shopPreviewCtx || !shopPreviewCanvas) return;
    const pCtx = shopPreviewCtx;
    const w = shopPreviewCanvas.width;
    const h = shopPreviewCanvas.height;
    const gear = getPreviewGear();

    pCtx.clearRect(0, 0, w, h);

    // Alpine showcase backdrop
    const bg = pCtx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#1e3a8a");
    bg.addColorStop(0.58, "#38bdf8");
    bg.addColorStop(1, "#e0f2fe");
    pCtx.fillStyle = bg;
    pCtx.fillRect(0, 0, w, h);

    // Distant mountain peak
    pCtx.fillStyle = "rgba(15, 23, 42, 0.22)";
    pCtx.beginPath();
    pCtx.moveTo(0, h * 0.72);
    pCtx.lineTo(w * 0.34, h * 0.42);
    pCtx.lineTo(w * 0.65, h * 0.64);
    pCtx.lineTo(w * 0.86, h * 0.46);
    pCtx.lineTo(w, h * 0.66);
    pCtx.lineTo(w, h);
    pCtx.lineTo(0, h);
    pCtx.closePath();
    pCtx.fill();

    // Snowy slope podium
    pCtx.fillStyle = "#f8fcff";
    pCtx.beginPath();
    pCtx.moveTo(0, h * 0.72);
    pCtx.lineTo(w, h * 0.84);
    pCtx.lineTo(w, h);
    pCtx.lineTo(0, h);
    pCtx.closePath();
    pCtx.fill();

    // Preview carved ski/board/ride trail on the showcase slope
    const rideMeta = getRideMeta(rideStyle);
    pCtx.save();
    pCtx.lineCap = "round";
    pCtx.lineWidth = rideMeta.previewTrail;
    if (gear.ski.trail === "rainbow") {
      const grad = pCtx.createLinearGradient(0, h * 0.72, w * 0.5, h * 0.78);
      grad.addColorStop(0, "rgba(244, 63, 94, 0.05)");
      grad.addColorStop(0.35, `hsla(${(elapsedTime * 180) % 360}, 92%, 62%, 0.65)`);
      grad.addColorStop(0.7, `hsla(${(elapsedTime * 180 + 120) % 360}, 92%, 62%, 0.75)`);
      grad.addColorStop(1, `hsla(${(elapsedTime * 180 + 240) % 360}, 92%, 62%, 0.85)`);
      pCtx.strokeStyle = grad;
    } else if (gear.ski.trail === "aurora") {
      const grad = pCtx.createLinearGradient(0, h * 0.72, w * 0.5, h * 0.78);
      grad.addColorStop(0, "rgba(52, 211, 153, 0.08)");
      grad.addColorStop(0.5, "rgba(34, 211, 238, 0.72)");
      grad.addColorStop(1, "rgba(168, 85, 247, 0.82)");
      pCtx.strokeStyle = grad;
    } else {
      pCtx.strokeStyle = gear.ski.trail;
    }
    pCtx.beginPath();
    pCtx.moveTo(8, h * 0.735);
    pCtx.lineTo(w * 0.46, h * 0.78);
    pCtx.stroke();
    pCtx.restore();

    // Flowing scarf in showcase breeze
    const bob = Math.sin(elapsedTime * 3.2) * 2.5;
    pCtx.save();
    pCtx.translate(w * 0.5, h * 0.78 + bob);
    pCtx.scale(rideMeta.previewScale, rideMeta.previewScale);
    pCtx.rotate(0.11);

    pCtx.strokeStyle = gear.outfit.aurora
      ? `hsl(${175 + Math.sin(elapsedTime * 2.6) * 70}, 90%, 64%)`
      : gear.outfit.scarf;
    pCtx.lineWidth = 4.6;
    pCtx.lineCap = "round";
    pCtx.beginPath();
    pCtx.moveTo(2, -34);
    for (let i = 1; i <= 5; i++) {
      const sx = 2 - i * 5.2;
      const sy = -34 + Math.sin(elapsedTime * 8 + i * 0.9) * 2.4;
      pCtx.lineTo(sx, sy);
    }
    pCtx.stroke();

    drawRiderRig(pCtx, gear, {
      isTuck: false,
      grabAmt: 0,
      japanAmt: 0,
      eagleAmt: 0,
      grabTweak: 0,
      isGrabLocked: false,
      trickColor: null,
    });
    pCtx.restore();
  }

  function drawParticlesAndPopups() {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = 0; i < popups.length; i++) {
      const pop = popups[i];
      const alpha = clamp(pop.life / pop.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${pop.size}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(8, 18, 36, 0.85)";
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  function drawSnowflakesOverlay() {
    ctx.save();
    for (let i = 0; i < snowFlakes.length; i++) {
      const f = snowFlakes[i];
      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function render() {
    drawSkyAndMountains();

    // World space render with camera zoom + shake
    const shakeX = camera.shake > 0 ? (Math.random() - 0.5) * camera.shake : 0;
    const shakeY = camera.shake > 0 ? (Math.random() - 0.5) * camera.shake : 0;

    ctx.save();
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x + shakeX, -camera.y + shakeY);

    const viewLeft = camera.x - 140;
    const viewRight = camera.x + width / camera.zoom + 180;
    const viewBottom = camera.y + height / camera.zoom + 160;

    // Back pine trees behind slope crest
    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      if (tr.layer === "back" && tr.x >= viewLeft && tr.x <= viewRight) {
        drawPineTree(tr.x, tr.scale, tr.tint, false);
      }
    }

    drawSigns(viewLeft, viewRight);
    drawSlopeAndRamps(viewLeft, viewRight, viewBottom);
    drawObstacles(viewLeft, viewRight);
    drawCoins(viewLeft, viewRight);
    drawSkier();
    drawParticlesAndPopups();

    // Occasional foreground trees slightly below the skier path
    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      if (tr.layer === "front" && tr.x >= viewLeft && tr.x <= viewRight) {
        ctx.save();
        ctx.translate(0, 38);
        drawPineTree(tr.x, tr.scale * 1.15, tr.tint, true);
        ctx.restore();
      }
    }

    ctx.restore();

    // Screen-space falling snow
    drawSnowflakesOverlay();
  }

  // Main animation loop
  function frame(now) {
    const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;

    update(dt);
    render();
    renderShopPreview();
    requestAnimationFrame(frame);
  }

  function syncAudioButtons() {
    const musicIsOff = !audio.musicEnabled || audio.muted || audio.musicVolume <= 0.001;
    const volPct = Math.round(audio.musicVolume * 100);

    if (btnMute) {
      btnMute.textContent = audio.muted ? "🔇" : "🔊";
      btnMute.classList.toggle("muted-off", audio.muted);
    }
    btnMusicToggles.forEach((btn) => {
      btn.textContent = musicIsOff ? "🔇" : "🎵";
      btn.classList.toggle("muted-off", musicIsOff);
    });
    musicSliders.forEach((slider) => {
      slider.value = String(musicIsOff ? 0 : volPct);
    });
    musicPctEls.forEach((el) => {
      el.textContent = musicIsOff ? "OFF" : `${volPct}%`;
    });
  }

  // Unlock Web Audio + start calm alpine house music on first user gesture
  const unlockOnce = () => {
    audio.unlock();
    syncAudioButtons();
  };
  window.addEventListener("pointerdown", unlockOnce, { once: true });

  // Keyboard Controls
  window.addEventListener("keydown", (e) => {
    audio.unlock();
    const code = e.code;

    // Never hijack typing while the Username modal is open!
    if (usernameModalOpen) {
      if (code === "Escape" && playerUsername) {
        closeUsernameModal();
      }
      return;
    }

    if (["Space", "ArrowUp", "ArrowDown"].includes(code)) {
      e.preventDefault();
    }

    if (e.repeat) {
      if (code === "ArrowDown" || code === "KeyS") {
        keys.tuck = true;
      }
      return;
    }

    if (code === "KeyM") {
      audio.toggleMute();
      syncAudioButtons();
      return;
    }

    if (code === "KeyN") {
      audio.toggleMusic();
      syncAudioButtons();
      return;
    }

    if (code === "Escape" && shopOpen) {
      closeShop();
      return;
    }

    if (code === "Escape" && leaderboardOpen) {
      closeLeaderboard();
      return;
    }

    if (shopOpen || leaderboardOpen) return;

    if (code === "KeyP" || code === "Escape") {
      if (mode === "playing" || mode === "paused") {
        togglePause();
      }
      return;
    }

    if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
      requestJump();
      return;
    }

    if (mode === "title" && (code === "ArrowLeft" || code === "ArrowRight")) {
      e.preventDefault();
      const idx = TRAILS.findIndex((tr) => tr.id === selectedTrailId);
      const nextIdx = (idx + (code === "ArrowRight" ? 1 : -1) + TRAILS.length) % TRAILS.length;
      selectTrail(TRAILS[nextIdx].id, true);
      return;
    }

    if (code === "ArrowDown" || code === "KeyS") {
      keys.tuck = true;
      flashControlButton('[data-action="tuck"]');
      return;
    }

    // Distinct buttons for distinct tricks (Z/X/C/V/B/D/F/G/E, 1-9, or J/K/L/I/U/Y/O/H/R)
    if (code === "KeyZ" || code === "Digit1" || code === "KeyJ") {
      requestTrick("backflip");
    } else if (code === "KeyX" || code === "Digit2" || code === "KeyK") {
      requestTrick("grab");
    } else if (code === "KeyC" || code === "Digit3" || code === "KeyL") {
      requestTrick("eagle");
    } else if (code === "KeyV" || code === "Digit4" || code === "KeyI") {
      requestTrick("frontflip");
    } else if (code === "KeyE" || code === "Digit9" || code === "KeyR") {
      requestTrick("spin180");
    } else if (code === "KeyB" || code === "Digit5" || code === "KeyU") {
      requestTrick("spin360");
    } else if (code === "KeyD" || code === "Digit6" || code === "KeyY") {
      requestTrick("japan");
    } else if (code === "KeyF" || code === "Digit7" || code === "KeyO") {
      requestTrick("cork7");
    } else if (code === "KeyG" || code === "Digit8" || code === "KeyH") {
      requestTrick("cork9");
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowDown" || e.code === "KeyS") {
      keys.tuck = false;
    }
  });

  window.addEventListener("blur", () => {
    keys.tuck = false;
  });

  // Button & Touch Controls
  btnStart.addEventListener("click", startGame);
  btnPlayAgain.addEventListener("click", startGame);
  btnResume.addEventListener("click", togglePause);
  btnRestartPause.addEventListener("click", startGame);
  btnPause.addEventListener("click", togglePause);

  if (btnShopStart) btnShopStart.addEventListener("click", () => openShop("title"));
  if (btnShopPause) btnShopPause.addEventListener("click", () => openShop("paused"));
  if (btnShopGameover) btnShopGameover.addEventListener("click", () => openShop("gameover"));
  if (btnShopClose) btnShopClose.addEventListener("click", closeShop);
  if (btnShopDone) btnShopDone.addEventListener("click", closeShop);
  if (btnChangeRun) btnChangeRun.addEventListener("click", returnToHomeMenu);

  if (btnLbStart) btnLbStart.addEventListener("click", () => openLeaderboard("title", selectedTrailId));
  if (btnLbPause) btnLbPause.addEventListener("click", () => openLeaderboard("paused", selectedTrailId));
  if (btnLbGameover) btnLbGameover.addEventListener("click", () => openLeaderboard("gameover", selectedTrailId));
  if (btnLbClose) btnLbClose.addEventListener("click", closeLeaderboard);
  if (btnLbDone) btnLbDone.addEventListener("click", closeLeaderboard);

  lbMetricTabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeLeaderboardMetric = btn.dataset.lbMetric === "score" ? "score" : "distance";
      audio.playEquip();
      renderLeaderboard();
    });
  });

  lbTrailTabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeLeaderboardTrail = btn.dataset.lbTrail || "blue";
      audio.playEquip();
      renderLeaderboard();
      fetchLeaderboardForTrail(activeLeaderboardTrail);
    });
  });

  editUsernameButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      openUsernameModal(true, leaderboardOpen ? "leaderboard" : "title");
    });
  });

  if (btnRandomUsername) {
    btnRandomUsername.addEventListener("click", () => {
      const pick = RANDOM_RIDER_NAMES[Math.floor(Math.random() * RANDOM_RIDER_NAMES.length)];
      const num = Math.floor(10 + Math.random() * 89);
      if (usernameInputEl) usernameInputEl.value = `${pick}${num}`;
      if (usernameErrorEl) usernameErrorEl.classList.add("hidden");
    });
  }

  if (btnUsernameCancel) {
    btnUsernameCancel.addEventListener("click", closeUsernameModal);
  }

  if (usernameFormEl) {
    usernameFormEl.addEventListener("submit", (e) => {
      e.preventDefault();
      const rawVal = usernameInputEl ? usernameInputEl.value : "";
      const saved = saveUsername(rawVal);
      if (!saved) {
        if (usernameErrorEl) usernameErrorEl.classList.remove("hidden");
        return;
      }
      playerUsername = saved;
      updateUsernameDisplays();
      audio.playEquip();
      closeUsernameModal();
    });
  }

  trailButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectTrail(btn.dataset.trail, true);
    });
  });

  rideStyleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setRideStyle(btn.dataset.rideStyle, true);
    });
  });

  shopTabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeShopTab = btn.dataset.tab;
      hoveredShopPreview = null;
      renderShopItems();
    });
  });

  if (shopItemsGridEl) {
    shopItemsGridEl.addEventListener("mouseleave", () => {
      setHoveredShopPreview(null);
    });
  }

  btnMusicToggles.forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.toggleMusic();
      syncAudioButtons();
    });
  });

  musicSliders.forEach((slider) => {
    slider.addEventListener("input", (e) => {
      const val = Number(e.target.value) / 100;
      audio.setMusicVolume(val);
      syncAudioButtons();
    });
  });

  btnMute.addEventListener("click", () => {
    audio.toggleMute();
    syncAudioButtons();
  });

  trickButtons.forEach((btn) => {
    const trigger = (ev) => {
      ev.preventDefault();
      requestTrick(btn.dataset.trick);
    };
    btn.addEventListener("pointerdown", trigger);
  });

  actionButtons.forEach((btn) => {
    const act = btn.dataset.action;
    if (act === "jump") {
      btn.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        requestJump();
      });
    } else if (act === "tuck") {
      btn.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        keys.tuck = true;
        btn.classList.add("pressed");
      });
      const releaseTuck = () => {
        keys.tuck = false;
        btn.classList.remove("pressed");
      };
      btn.addEventListener("pointerup", releaseTuck);
      btn.addEventListener("pointerleave", releaseTuck);
      btn.addEventListener("pointercancel", releaseTuck);
    }
  });

  // Tapping canvas jumps during active gameplay
  canvas.addEventListener("pointerdown", () => {
    if (mode === "playing") {
      requestJump();
    }
  });

  window.addEventListener("resize", resizeCanvas);

  // Boot up!
  resizeCanvas();
  updateTrailUI();
  updateRideStyleUI();
  updateUsernameDisplays();
  resetWorld();
  updateCoinBankDisplays();
  syncAudioButtons();
  if (!playerUsername) {
    openUsernameModal(false, "title");
  }
  requestAnimationFrame(frame);
})();
