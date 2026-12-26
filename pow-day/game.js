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
  const btnMute = document.getElementById("btn-mute");
  const btnPause = document.getElementById("btn-pause");

  const trickButtons = Array.from(document.querySelectorAll(".trick-btn"));
  const actionButtons = Array.from(document.querySelectorAll(".action-btn"));

  const audio = new window.SkiAudio();

  const STORAGE_KEY = "pow_day_high_score_v1";

  // Trick catalog — each button performs a distinct animated trick
  const TRICKS = {
    backflip: {
      id: "backflip",
      name: "BACKFLIP",
      points: 250,
      duration: 0.54,
      type: "flip",
      dir: -1,
      color: "#38bdf8",
    },
    grab: {
      id: "grab",
      name: "MUTE GRAB",
      points: 150,
      duration: 0.36,
      type: "pose",
      color: "#fbbf24",
    },
    eagle: {
      id: "eagle",
      name: "SPREAD EAGLE",
      points: 180,
      duration: 0.44,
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
      color: "#f472b6",
    },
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

  function drawRoundedRect(x, y, w, h, r) {
    if (typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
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
    tucking: false,
    jumpBuffer: 0,
    coyoteTime: 0,
    airTime: 0,
    peakClearance: 0,
    invulnTimer: 0,
    crashTimer: 0,
    boostTimer: 0,
    currentTrick: null,
    queuedTrick: null,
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
    return (
      220 +
      x * 0.235 +
      Math.sin(x * 0.0021 + s) * 88 +
      Math.sin(x * 0.0053 + s * 1.7) * 34 +
      Math.cos(x * 0.0011 + s * 0.6) * 115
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

  // Procedural chunk spawner for ramps, coin arcs, obstacles, pine trees, and distance signs
  function spawnWorldAhead(targetX) {
    while (generatedUntilX < targetX) {
      segmentIndex++;
      const segStart = generatedUntilX;
      const difficulty = clamp(segStart / 30000, 0, 1);
      const segLen = 780 + Math.random() * 340;

      // Background & foreground pine trees along the slope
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

      // Choose feature type for this slope segment
      // Early segments guarantee fun ramps & coins right away
      let feature;
      if (segmentIndex <= 2) {
        feature = segmentIndex === 1 ? "coins_slope" : "ramp_big";
      } else {
        const roll = Math.random();
        if (roll < 0.44) {
          feature = "ramp_big";
        } else if (roll < 0.66) {
          feature = "ramp_double";
        } else if (roll < 0.84) {
          feature = "coins_slope";
        } else {
          feature = "obstacle_jump";
        }
      }

      if (feature === "ramp_big") {
        const rampWidth = 175 + Math.random() * 55;
        const rampHeight = 62 + Math.random() * 28;
        const rampStart = segStart + 110 + Math.random() * 110;
        const rampEnd = rampStart + rampWidth;
        const rampId = segmentIndex * 10 + 1;

        ramps.push({
          id: rampId,
          xStart: rampStart,
          xEnd: rampEnd,
          height: rampHeight,
          boost: 1.08 + Math.random() * 0.14,
        });

        // Parabolic arc of coins tuned to natural ramp launch & big-air trajectory
        const arcCount = 7;
        const arcSpan = 450 + rampHeight * 1.4;
        for (let i = 0; i < arcCount; i++) {
          const u = i / (arcCount - 1);
          const cx = rampEnd + 48 + u * arcSpan;
          const groundAtC = baseSlopeY(cx);
          const isStar = i === Math.floor(arcCount / 2);
          const archLift =
            Math.sin(u * Math.PI) * (155 + rampHeight * 0.95) +
            44 +
            (isStar ? 24 : 0);
          const cy = groundAtC - archLift;
          coins.push({
            x: cx,
            y: cy,
            value: isStar ? 5 : 1,
            points: isStar ? 100 : 25,
            isStar,
            collected: false,
            phase: i * 0.45,
          });
        }
      } else if (feature === "ramp_double") {
        // Quick roller kicker + coin ribbon
        const rampStart = segStart + 130;
        const rampEnd = rampStart + 155;
        const rampHeight = 54;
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
          const cx = rampEnd + 46 + u * 380;
          const cy = baseSlopeY(cx) - 44 - Math.sin(u * Math.PI) * 145;
          coins.push({
            x: cx,
            y: cy,
            value: 1,
            points: 25,
            isStar: false,
            collected: false,
            phase: i * 0.5,
          });
        }

        // Optional hazard well after landing
        if (Math.random() < 0.55 + difficulty * 0.25) {
          const obsX = rampEnd + 500;
          if (obsX < segStart + segLen - 80) {
            obstacles.push({
              x: obsX,
              type: Math.random() < 0.55 ? "rock" : "stump",
              radius: 21,
              cleared: false,
              hit: false,
            });
            // Guiding coins arcing over the obstacle
            for (let j = -1; j <= 1; j++) {
              const cx = obsX + j * 54;
              const cy = baseSlopeY(cx) - (j === 0 ? 115 : 74);
              coins.push({
                x: cx,
                y: cy,
                value: 1,
                points: 25,
                isStar: false,
                collected: false,
                phase: j * 0.6,
              });
            }
          }
        }
      } else if (feature === "coins_slope") {
        // Fast downhill ribbon of coins hugging the snow
        const count = 8 + Math.floor(Math.random() * 4);
        const startX = segStart + 100;
        const spacing = 54;
        for (let i = 0; i < count; i++) {
          const cx = startX + i * spacing;
          const cy = baseSlopeY(cx) - 34;
          coins.push({
            x: cx,
            y: cy,
            value: 1,
            points: 25,
            isStar: false,
            collected: false,
            phase: i * 0.35,
          });
        }
      } else if (feature === "obstacle_jump") {
        // One or two well-spaced obstacles with jump-over coin arcs
        const obsX = segStart + 260 + Math.random() * 120;
        obstacles.push({
          x: obsX,
          type: Math.random() < 0.5 ? "rock" : "stump",
          radius: 22,
          cleared: false,
          hit: false,
        });

        for (let i = 0; i < 5; i++) {
          const u = i / 4;
          const cx = obsX - 110 + u * 220;
          const cy = baseSlopeY(cx) - 42 - Math.sin(u * Math.PI) * 95;
          coins.push({
            x: cx,
            y: cy,
            value: i === 2 ? 5 : 1,
            points: i === 2 ? 100 : 25,
            isStar: i === 2,
            collected: false,
            phase: i * 0.4,
          });
        }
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
    worldSeed = Math.random() * 1000;
    score = 0;
    coinsCollected = 0;
    distanceMeters = 0;
    lives = 3;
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
    skier.vx = 370;
    skier.vy = 0;
    skier.grounded = true;
    skier.angle = Math.atan(getTerrainSlope(skier.x));
    skier.tucking = false;
    skier.jumpBuffer = 0;
    skier.coyoteTime = 0;
    skier.airTime = 0;
    skier.peakClearance = 0;
    skier.invulnTimer = 0;
    skier.crashTimer = 0;
    skier.boostTimer = 0;
    skier.currentTrick = null;
    skier.queuedTrick = null;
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

  function requestTrick(trickId) {
    if (mode !== "playing" || skier.crashTimer > 0) return;
    const trick = TRICKS[trickId];
    if (!trick) return;

    flashControlButton(`[data-trick="${trickId}"]`);

    // Allow tricks when airborne (or give a mini-hop if player hits a trick key right on a ramp lip!)
    const clearance = getTerrainY(skier.x) - skier.y;
    const canTrick = !skier.grounded && (clearance > 14 || skier.airTime > 0.04 || skier.vy < -40);

    if (!canTrick) {
      // Helpful nudge: if player presses a trick button while on a ramp, auto-jump so it feels responsive!
      if (skier.grounded && getRampAt(skier.x)) {
        skier.jumpBuffer = 0.15;
        skier.queuedTrick = trickId;
      } else if (skier.grounded && elapsedTime - lastGroundTrickHint > 2.5) {
        lastGroundTrickHint = elapsedTime;
        spawnPopup(skier.x, skier.y - 54, "JUMP FIRST! (SPACE)", "#bae6fd", 15);
      }
      return;
    }

    if (!skier.currentTrick) {
      startTrick(trick);
    } else if (skier.currentTrick.elapsed / skier.currentTrick.duration >= 0.45) {
      // Queue the next trick smoothly so combos feel effortless
      skier.queuedTrick = trickId;
    }
  }

  function startTrick(trick) {
    skier.currentTrick = {
      ...trick,
      elapsed: 0,
      startAngle: skier.angle,
    };
    skier.queuedTrick = null;
    audio.playTrickStart(trick.id);
    spawnSparkles(skier.x, skier.y - 24, trick.color, 9);
    updateTrickDockHighlight();
  }

  function completeCurrentTrick() {
    const tr = skier.currentTrick;
    if (!tr) return;

    skier.airComboCount += 1;
    skier.airComboPoints += tr.points;
    skier.airComboNames.push(tr.name);
    skier.currentTrick = null;

    // Normalize angle gently after a full 360 flip
    skier.angle = clamp(getTerrainSlope(skier.x) * 0.5, -0.35, 0.35);

    audio.playTrickComplete(skier.airComboCount);
    spawnSparkles(skier.x, skier.y - 26, tr.color, 15);
    spawnPopup(
      skier.x,
      skier.y - 62,
      `${tr.name}! +${tr.points}`,
      tr.color,
      20
    );

    updateComboBanner();
    updateTrickDockHighlight();

    // Immediately chain queued trick if still well above the snow
    if (skier.queuedTrick && !skier.grounded) {
      const nextTrick = TRICKS[skier.queuedTrick];
      const clearance = getTerrainY(skier.x) - skier.y;
      if (nextTrick && clearance > 26) {
        startTrick(nextTrick);
      } else {
        skier.queuedTrick = null;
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
    skier.currentTrick = null;
    skier.queuedTrick = null;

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
      h.classList.toggle("active", idx < lives);
    });
  }

  function updateComboBanner() {
    if (skier.airComboCount > 0 && mode === "playing") {
      comboBannerEl.classList.remove("hidden");
      comboMultEl.textContent = `x${skier.airComboCount} COMBO`;
      comboPointsEl.textContent = `+${(skier.airComboPoints * skier.airComboCount).toLocaleString()}`;
      comboListEl.textContent = skier.airComboNames.join(" + ");
    } else {
      comboBannerEl.classList.add("hidden");
    }
  }

  function updateTrickDockHighlight() {
    const isAir = !skier.grounded && mode === "playing" && skier.crashTimer <= 0;
    trickDockEl.classList.toggle("airborne", isAir);
    trickButtons.forEach((btn) => {
      const active = Boolean(skier.currentTrick && skier.currentTrick.id === btn.dataset.trick);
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
    resetWorld();
    mode = "playing";
    startScreenEl.classList.add("hidden");
    pauseScreenEl.classList.add("hidden");
    gameOverScreenEl.classList.add("hidden");
    hudEl.classList.remove("hidden");
    dockEl.classList.remove("hidden");
    updateHud();
    updateTrickDockHighlight();
  }

  function togglePause() {
    if (mode === "playing") {
      mode = "paused";
      pauseScreenEl.classList.remove("hidden");
    } else if (mode === "paused") {
      mode = "playing";
      pauseScreenEl.classList.add("hidden");
      lastFrameTime = performance.now();
    }
  }

  function endGame() {
    mode = "gameover";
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

    hudEl.classList.add("hidden");
    dockEl.classList.add("hidden");
    comboBannerEl.classList.add("hidden");
    gameOverScreenEl.classList.remove("hidden");
  }

  // Simulation Update
  function update(dt) {
    elapsedTime += dt;

    // Snowflakes always drift across screen
    for (let i = 0; i < snowFlakes.length; i++) {
      const f = snowFlakes[i];
      f.x += (f.speedX - (skier.vx * 0.14)) * dt;
      f.y += f.speedY * dt + Math.sin(elapsedTime * 1.5 + f.phase) * 8 * dt;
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
      if (!skier.grounded && !skier.currentTrick && skier.vy < -60 && getTerrainY(skier.x) - skier.y > 70) {
        const demoTricks = ["backflip", "grab", "eagle"];
        const chosen = TRICKS[demoTricks[Math.floor(Math.random() * demoTricks.length)]];
        skier.currentTrick = { ...chosen, elapsed: 0, startAngle: skier.angle };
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

    // Horizontal speed dynamics (gradually speeds up with distance, faster when tucking or going steep downhill)
    const slope = getTerrainSlope(skier.x);
    const slopeAngle = Math.atan(slope);
    const speedProgression = clamp(distanceMeters * 0.14, 0, 170);
    const baseCruise = 385 + speedProgression;
    const maxSpeed = (skier.tucking ? 730 : 620) + speedProgression + (skier.boostTimer > 0 ? 110 : 0);
    const minSpeed = 290 + speedProgression * 0.45;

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

      // Immediately launch queued trick if player tapped trick on ramp
      if (skier.queuedTrick) {
        const queued = TRICKS[skier.queuedTrick];
        if (queued) startTrick(queued);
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
        skier.currentTrick && skier.currentTrick.glide && skier.vy > 0 ? 0.62 : 1.0;
      const gravity = 1040 * glideFactor;
      skier.vy += gravity * dt;
      skier.y += skier.vy * dt;

      const groundY = getTerrainY(skier.x);
      const clearance = groundY - skier.y;
      if (clearance > skier.peakClearance) {
        skier.peakClearance = clearance;
      }

      // Advance active trick
      if (skier.currentTrick) {
        const tr = skier.currentTrick;
        tr.elapsed += dt;
        const progress = clamp(tr.elapsed / tr.duration, 0, 1);

        if (tr.type === "flip") {
          // Smooth eased 360° rotation
          const eased = progress < 0.5
            ? 2 * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 2) / 2;
          skier.angle = tr.startAngle + tr.dir * Math.PI * 2 * eased;
        } else {
          // Stylish air posture
          const targetAngle = clamp(skier.vy * 0.00055, -0.35, 0.42);
          skier.angle = lerp(skier.angle, targetAngle, clamp(dt * 10, 0, 1));
        }

        if (tr.elapsed >= tr.duration) {
          if (isTitleDemo) {
            skier.currentTrick = null;
          } else {
            completeCurrentTrick();
          }
        }
      } else if (skier.crashTimer > 0) {
        skier.angle += dt * 9;
      } else {
        // Naturally align skis toward trajectory / landing slope
        const targetAngle = clamp(Math.atan2(skier.vy, skier.vx) * 0.55, -0.45, 0.52);
        skier.angle = lerp(skier.angle, targetAngle, clamp(dt * 6, 0, 1));
      }

      // Touchdown detection
      if (skier.y >= groundY && skier.vy >= 0) {
        skier.y = groundY;
        const landingSlope = getTerrainSlope(skier.x);
        const landingAngle = Math.atan(landingSlope);

        // Check if skier landed mid-flip (upside down!)
        let botchedFlip = false;
        if (!isTitleDemo && skier.currentTrick && skier.currentTrick.type === "flip") {
          const p = skier.currentTrick.elapsed / skier.currentTrick.duration;
          if (p > 0.22 && p < 0.8) {
            botchedFlip = true;
          }
        }

        skier.grounded = true;
        skier.vy = landingSlope * skier.vx;

        if (botchedFlip) {
          triggerCrash("BOTCHED FLIP!");
        } else {
          // If a flip was >= 80% done on landing, generously credit it!
          if (!isTitleDemo && skier.currentTrick) {
            const p = skier.currentTrick.elapsed / skier.currentTrick.duration;
            if (p >= 0.78 || (skier.currentTrick.type === "pose" && p >= 0.55)) {
              completeCurrentTrick();
            } else {
              skier.currentTrick = null;
            }
          }
          skier.queuedTrick = null;
          skier.angle = landingAngle;

          // Bank combo points on clean landing!
          if (!isTitleDemo && skier.airComboCount > 0) {
            const totalComboScore = skier.airComboPoints * skier.airComboCount;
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
      score += dx * 0.04;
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
          score += 50;
          spawnPopup(o.x, oy - 48, "CLEAR! +50", "#6ee7b7", 16);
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
    const cycleDist = (Math.max(0, skier.x - 120) / 12) / 900; // palette shifts every 900m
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

    // Carved ski tracks
    if (skier.skiTrail.length > 1) {
      ctx.save();
      ctx.lineCap = "round";
      for (let i = 1; i < skier.skiTrail.length; i++) {
        const p1 = skier.skiTrail[i - 1];
        const p2 = skier.skiTrail[i];
        if (Math.hypot(p2.x - p1.x, p2.y - p1.y) > 45) continue;
        ctx.strokeStyle = `rgba(120, 170, 220, ${(p2.life * 0.45).toFixed(2)})`;
        ctx.lineWidth = 3.5;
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

  function drawSkier() {
    // Draw flowing scarf in world coordinates first
    if (skier.scarf.length > 1) {
      ctx.save();
      ctx.strokeStyle = "#f43f5e";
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

    // Active trick pose info
    const trickId = skier.currentTrick ? skier.currentTrick.id : null;
    const isTuck = skier.tucking || trickId === "backflip" || trickId === "frontflip";
    const isGrab = trickId === "grab";
    const isEagle = trickId === "eagle";

    ctx.save();
    ctx.translate(skier.x, skier.y);
    ctx.rotate(skier.angle);

    // Subtle trick aura ring while performing a trick
    if (skier.currentTrick) {
      ctx.save();
      ctx.strokeStyle = skier.currentTrick.color;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -22, 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Skis
    ctx.lineCap = "round";
    if (isGrab) {
      // Crossed skis in an X for Mute Grab!
      ctx.save();
      ctx.translate(0, -8);
      ctx.rotate(-0.42);
      ctx.strokeStyle = "#0ea5e9";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(24, 0);
      ctx.stroke();
      ctx.rotate(0.84);
      ctx.strokeStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(24, 0);
      ctx.stroke();
      ctx.restore();
    } else if (isEagle) {
      // Wide splayed skis for Spread Eagle!
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-24, -4);
      ctx.lineTo(-4, -10);
      ctx.moveTo(4, -10);
      ctx.lineTo(26, -2);
      ctx.stroke();
    } else {
      // Standard twin skis with curved tips
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-24, -1);
      ctx.lineTo(22, -1);
      ctx.quadraticCurveTo(28, -1, 31, -7);
      ctx.stroke();

      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-20, -2);
      ctx.lineTo(21, -2);
      ctx.stroke();
    }

    // Legs & boots
    const hipY = isTuck ? -16 : isGrab ? -18 : -21;
    const shoulderX = isTuck ? 8 : isEagle ? 0 : 4;
    const shoulderY = isTuck ? -27 : isEagle ? -38 : -36;

    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";
    if (isEagle) {
      // Star-splayed legs
      ctx.beginPath();
      ctx.moveTo(-14, -7);
      ctx.lineTo(0, hipY);
      ctx.lineTo(14, -7);
      ctx.stroke();
    } else if (isGrab) {
      // Tucked knees pulled up for grab
      ctx.beginPath();
      ctx.moveTo(-5, -9);
      ctx.lineTo(8, -15);
      ctx.lineTo(-2, hipY);
      ctx.stroke();
    } else {
      // Athletic bent ski stance
      ctx.beginPath();
      ctx.moveTo(-3, -3);
      ctx.lineTo(6, isTuck ? -10 : -12);
      ctx.lineTo(-2, hipY);
      ctx.stroke();
    }

    // Torso (vibrant alpine jacket)
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 9.5;
    ctx.beginPath();
    ctx.moveTo(-2, hipY);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.stroke();

    // Jacket accent stripe
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, (hipY + shoulderY) * 0.5);
    ctx.lineTo(shoulderX - 1, shoulderY + 3);
    ctx.stroke();

    // Arms & Ski Poles
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 4.2;
    if (isEagle) {
      // Arms raised wide in classic Spread Eagle star!
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY);
      ctx.lineTo(-18, shoulderY - 12);
      ctx.moveTo(shoulderX, shoulderY);
      ctx.lineTo(18, shoulderY - 12);
      ctx.stroke();

      // Poles flying out wide
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-18, shoulderY - 12);
      ctx.lineTo(-32, shoulderY - 22);
      ctx.moveTo(18, shoulderY - 12);
      ctx.lineTo(32, shoulderY - 22);
      ctx.stroke();
    } else if (isGrab) {
      // One hand reaching down to grab the crossed ski tip, other out for style
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY);
      ctx.lineTo(10, -10);
      ctx.moveTo(shoulderX, shoulderY);
      ctx.lineTo(-14, shoulderY - 5);
      ctx.stroke();
    } else {
      // Normal / tuck skiing arms + trailing poles
      const handX = isTuck ? 14 : 11;
      const handY = isTuck ? -20 : -26;
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY);
      ctx.lineTo(handX, handY);
      ctx.stroke();

      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.lineTo(handX - 24, handY + (isTuck ? 5 : 14));
      ctx.stroke();
    }

    // Head + Helmet + Reflective Goggles
    const headX = shoulderX + (isTuck ? 4 : 2);
    const headY = shoulderY - 8;

    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.arc(headX, headY, 6.8, 0, Math.PI * 2);
    ctx.fill();

    // Helmet
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(headX - 0.5, headY - 1.2, 7.2, Math.PI * 0.92, Math.PI * 2.08);
    ctx.fill();

    // Bright cyan goggles
    ctx.fillStyle = "#38bdf8";
    drawRoundedRect(headX + 1.5, headY - 3, 6.2, 4.2, 2);
    ctx.fill();

    ctx.restore();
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
    requestAnimationFrame(frame);
  }

  // Keyboard Controls
  window.addEventListener("keydown", (e) => {
    const code = e.code;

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
      const muted = audio.toggleMute();
      btnMute.textContent = muted ? "🔇" : "🔊";
      return;
    }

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

    if (code === "ArrowDown" || code === "KeyS") {
      keys.tuck = true;
      flashControlButton('[data-action="tuck"]');
      return;
    }

    // Distinct buttons for distinct tricks (Z/X/C/V, 1/2/3/4, or J/K/L/I)
    if (code === "KeyZ" || code === "Digit1" || code === "KeyJ") {
      requestTrick("backflip");
    } else if (code === "KeyX" || code === "Digit2" || code === "KeyK") {
      requestTrick("grab");
    } else if (code === "KeyC" || code === "Digit3" || code === "KeyL") {
      requestTrick("eagle");
    } else if (code === "KeyV" || code === "Digit4" || code === "KeyI") {
      requestTrick("frontflip");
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

  btnMute.addEventListener("click", () => {
    const muted = audio.toggleMute();
    btnMute.textContent = muted ? "🔇" : "🔊";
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
  resetWorld();
  requestAnimationFrame(frame);
})();
