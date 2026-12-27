// Gotta Go Faster — 8-Heist Police Chase & Drift Getaway Game
(function () {
  'use strict';

  const PIXELS_PER_METER = 14;
  const STORAGE_KEY = 'gotta_go_faster_save_v1';

  // ================= 8 SCALING ROBBERIES =================
  const HEISTS = [
    {
      id: 1,
      name: 'Corner Donut & Deli',
      emoji: '🍩',
      destination: 'Alley Garage',
      destIcon: '🏚️',
      difficulty: 1,
      diffLabel: 'EASY',
      diffClass: 'diff-easy',
      distance: 680,
      reward: 150,
      policeCount: 1,
      policeSpeed: 28.5,
      policeAggro: 0.55,
      trafficRate: 1.58,
      roadblockRate: 0,
      oilRate: 0,
      curveIntensity: 0.72,
      cornerCount: 5,
      hasChopper: false,
      hasSwat: false,
      theme: {
        sky: '#1e293b',
        ground: '#1e3a2f',
        sidewalk: '#475569',
        road: '#1f2937',
        buildingColor: '#d97706',
        buildingAccent: '#fef08a',
        stripe: '#facc15',
        ambient: 'rgba(251, 191, 36, 0.04)',
      },
    },
    {
      id: 2,
      name: 'Quick-Mart Gas Station',
      emoji: '⛽',
      destination: 'Rail Yard',
      destIcon: '🚂',
      difficulty: 2,
      diffLabel: 'EASY+',
      diffClass: 'diff-easy',
      distance: 840,
      reward: 250,
      policeCount: 2,
      policeSpeed: 30.8,
      policeAggro: 0.65,
      trafficRate: 1.38,
      roadblockRate: 0.12,
      oilRate: 0,
      curveIntensity: 0.85,
      cornerCount: 7,
      hasChopper: false,
      hasSwat: false,
      theme: {
        sky: '#172554',
        ground: '#1f2937',
        sidewalk: '#64748b',
        road: '#1e2430',
        buildingColor: '#ef4444',
        buildingAccent: '#fca5a5',
        stripe: '#fbbf24',
        ambient: 'rgba(239, 68, 68, 0.05)',
      },
    },
    {
      id: 3,
      name: 'Pawn & Gold Shop',
      emoji: '👑',
      destination: 'River Docks',
      destIcon: '⚓',
      difficulty: 3,
      diffLabel: 'MEDIUM',
      diffClass: 'diff-med',
      distance: 1020,
      reward: 400,
      policeCount: 2,
      policeSpeed: 33.0,
      policeAggro: 0.76,
      trafficRate: 1.2,
      roadblockRate: 0.24,
      oilRate: 0.12,
      curveIntensity: 0.96,
      cornerCount: 9,
      hasChopper: false,
      hasSwat: false,
      theme: {
        sky: '#1e1b4b',
        ground: '#1e293b',
        sidewalk: '#52525b',
        road: '#18181b',
        buildingColor: '#ca8a04',
        buildingAccent: '#fde047',
        stripe: '#f59e0b',
        ambient: 'rgba(245, 158, 11, 0.05)',
      },
    },
    {
      id: 4,
      name: 'Downtown Jewelry Vault',
      emoji: '💎',
      destination: 'Subway Tunnel',
      destIcon: '🚇',
      difficulty: 4,
      diffLabel: 'MEDIUM+',
      diffClass: 'diff-med',
      distance: 1220,
      reward: 600,
      policeCount: 3,
      policeSpeed: 35.4,
      policeAggro: 0.85,
      trafficRate: 1.06,
      roadblockRate: 0.34,
      oilRate: 0.2,
      curveIntensity: 1.06,
      cornerCount: 11,
      hasChopper: false,
      hasSwat: false,
      theme: {
        sky: '#0f172a',
        ground: '#172033',
        sidewalk: '#64748b',
        road: '#111827',
        buildingColor: '#0284c7',
        buildingAccent: '#7dd3fc',
        stripe: '#38bdf8',
        ambient: 'rgba(56, 189, 248, 0.06)',
      },
    },
    {
      id: 5,
      name: 'Neon Arcade & Casino',
      emoji: '🎰',
      destination: 'Old Warehouse',
      destIcon: '🏭',
      difficulty: 5,
      diffLabel: 'HARD',
      diffClass: 'diff-hard',
      distance: 1440,
      reward: 850,
      policeCount: 3,
      policeSpeed: 37.8,
      policeAggro: 0.94,
      trafficRate: 0.94,
      roadblockRate: 0.42,
      oilRate: 0.26,
      curveIntensity: 1.16,
      cornerCount: 13,
      hasChopper: false,
      hasSwat: true,
      theme: {
        sky: '#1a0b2e',
        ground: '#1f1033',
        sidewalk: '#4c1d95',
        road: '#120f1d',
        buildingColor: '#c026d3',
        buildingAccent: '#f0abfc',
        stripe: '#e879f9',
        ambient: 'rgba(217, 70, 239, 0.08)',
      },
    },
    {
      id: 6,
      name: 'Grand Art Museum',
      emoji: '🖼️',
      destination: 'Harbor Ferry',
      destIcon: '⛴️',
      difficulty: 6,
      diffLabel: 'HARD+',
      diffClass: 'diff-hard',
      distance: 1680,
      reward: 1150,
      policeCount: 4,
      policeSpeed: 40.2,
      policeAggro: 1.02,
      trafficRate: 0.85,
      roadblockRate: 0.5,
      oilRate: 0.3,
      curveIntensity: 1.24,
      cornerCount: 15,
      hasChopper: true,
      hasSwat: true,
      theme: {
        sky: '#0c1627',
        ground: '#132a3a',
        sidewalk: '#64748b',
        road: '#111827',
        buildingColor: '#e2e8f0',
        buildingAccent: '#fbbf24',
        stripe: '#facc15',
        ambient: 'rgba(148, 163, 184, 0.05)',
      },
    },
    {
      id: 7,
      name: 'Central City Bank',
      emoji: '🏦',
      destination: 'Airstrip Hangar',
      destIcon: '✈️',
      difficulty: 7,
      diffLabel: 'VERY HARD',
      diffClass: 'diff-extreme',
      distance: 1940,
      reward: 1550,
      policeCount: 4,
      policeSpeed: 42.6,
      policeAggro: 1.12,
      trafficRate: 0.78,
      roadblockRate: 0.56,
      oilRate: 0.34,
      curveIntensity: 1.32,
      cornerCount: 18,
      hasChopper: true,
      hasSwat: true,
      theme: {
        sky: '#090d16',
        ground: '#171d29',
        sidewalk: '#475569',
        road: '#0f141e',
        buildingColor: '#10b981',
        buildingAccent: '#a7f3d0',
        stripe: '#fbbf24',
        ambient: 'rgba(16, 185, 129, 0.06)',
      },
    },
    {
      id: 8,
      name: 'Federal Gold Reserve',
      emoji: '🏛️',
      destination: 'Secret Helipad',
      destIcon: '🚁',
      difficulty: 8,
      diffLabel: 'EXTREME',
      diffClass: 'diff-extreme',
      distance: 2260,
      reward: 2500,
      policeCount: 5,
      policeSpeed: 45.0,
      policeAggro: 1.22,
      trafficRate: 0.7,
      roadblockRate: 0.64,
      oilRate: 0.38,
      curveIntensity: 1.42,
      cornerCount: 21,
      hasChopper: true,
      hasSwat: true,
      theme: {
        sky: '#14080e',
        ground: '#1c1218',
        sidewalk: '#57534e',
        road: '#0d0d12',
        buildingColor: '#f59e0b',
        buildingAccent: '#fef08a',
        stripe: '#fde047',
        ambient: 'rgba(239, 68, 68, 0.08)',
      },
    },
  ];

  // ================= GARAGE CARS & UPGRADES =================
  const CARS = [
    {
      id: 'coupe',
      name: 'Street Coupe',
      desc: 'Reliable getaway hatchback. Balanced drift handling.',
      cost: 0,
      color: '#2563eb',
      stripe: '#93c5fd',
      emoji: '🚗',
      speedBonus: 0,
      nitroBonus: 0,
      handlingBonus: 0,
    },
    {
      id: 'muscle',
      name: 'Crimson V8 Muscle',
      desc: 'Heavy horsepower with smoky wide power-slides.',
      cost: 450,
      color: '#dc2626',
      stripe: '#fef08a',
      emoji: '🏎️',
      speedBonus: 4.5,
      nitroBonus: 18,
      handlingBonus: 0.1,
    },
    {
      id: 'rally',
      name: 'Cyber Rally Turbo',
      desc: 'Razor-sharp cornering and rapid drift boost charge.',
      cost: 1100,
      color: '#06b6d4',
      stripe: '#f0abfc',
      emoji: '⚡',
      speedBonus: 8.5,
      nitroBonus: 36,
      handlingBonus: 0.28,
    },
    {
      id: 'supercar',
      name: 'Apex Gold Hypercar',
      desc: 'Built to carve hairpins and outrun the Federal SWAT fleet.',
      cost: 2400,
      color: '#f59e0b',
      stripe: '#ffffff',
      emoji: '🔥',
      speedBonus: 13.5,
      nitroBonus: 55,
      handlingBonus: 0.4,
    },
  ];

  const UPGRADES = [
    {
      id: 'engine',
      name: 'Twin-Turbo Engine',
      desc: 'Boosts top getaway speed and acceleration.',
      maxLevel: 5,
      baseCost: 140,
      costStep: 170,
    },
    {
      id: 'nitro',
      name: 'Nitrous Oxide Tank',
      desc: 'Larger nitro capacity, faster recharge & stronger drift boosts.',
      maxLevel: 5,
      baseCost: 120,
      costStep: 155,
    },
    {
      id: 'tires',
      name: 'Apex Drift Tires',
      desc: 'Tighter corner grip, smoother power-slides & faster bump recovery.',
      maxLevel: 5,
      baseCost: 110,
      costStep: 140,
    },
  ];

  const CREW_PROFILES = [
    { name: 'Vinnie', color: '#ef4444', bagColor: '#22c55e', line: 'GOT THE LOOT!' },
    { name: 'Roxy', color: '#a855f7', bagColor: '#fbbf24', line: 'COPS COMING!' },
    { name: 'Tank', color: '#f59e0b', bagColor: '#38bdf8', line: 'FLOOR IT!!' },
  ];

  const TIPS = [
    'Hold ↓ / S or SHIFT while steering to DRIFT corners!',
    'Release a clean drift for a DRIFT BOOST + Nitro!',
    'Hug the inside apex on sharp bends!',
    'Hit green turbo chevrons for extra speed!',
    'Upgrade your Drift Tires & Engine in Garage!',
  ];

  // ================= PERSISTENT SAVE STATE =================
  function loadSave() {
    const defaults = {
      coins: 0,
      cleared: [],
      ownedCars: ['coupe'],
      selectedCar: 'coupe',
      upgrades: { engine: 0, nitro: 0, tires: 0 },
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        coins: Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : 0,
        cleared: Array.isArray(parsed.cleared) ? parsed.cleared : [],
        ownedCars: Array.isArray(parsed.ownedCars) && parsed.ownedCars.length ? parsed.ownedCars : ['coupe'],
        selectedCar: parsed.selectedCar || 'coupe',
        upgrades: {
          engine: parsed.upgrades?.engine || 0,
          nitro: parsed.upgrades?.nitro || 0,
          tires: parsed.upgrades?.tires || 0,
        },
      };
    } catch {
      return defaults;
    }
  }

  let save = loadSave();
  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage errors
    }
  }

  function getEquippedCar() {
    return CARS.find((c) => c.id === save.selectedCar) || CARS[0];
  }

  function getPlayerStats() {
    const car = getEquippedCar();
    const eng = save.upgrades.engine || 0;
    const nit = save.upgrades.nitro || 0;
    const tir = save.upgrades.tires || 0;

    return {
      maxSpeed: 33.5 + car.speedBonus + eng * 2.4,
      nitroBoostSpeed: 15.5 + nit * 1.8,
      accel: 22.5 + eng * 2.0 + car.speedBonus * 0.4,
      steerSpeed: 2.05 + car.handlingBonus + tir * 0.16,
      driftSteerMult: 1.48 + tir * 0.05,
      centrifugalResist: Math.min(0.45, tir * 0.06 + car.handlingBonus * 0.35),
      maxNitro: 100 + car.nitroBonus + nit * 16,
      nitroRecharge: 10 + nit * 2.2,
      nitroDrain: 34,
      bumpPenalty: Math.max(0.45, 0.66 - tir * 0.042),
    };
  }

  // ================= DOM REFERENCES =================
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const els = {
    hud: document.getElementById('hud'),
    hudHeistNum: document.getElementById('hud-heist-num'),
    hudHeistName: document.getElementById('hud-heist-name'),
    hudCrewCount: document.getElementById('hud-crew-count'),
    hudCoins: document.getElementById('hud-coins'),
    hudPoliceGap: document.getElementById('hud-police-gap'),
    hudDestName: document.getElementById('hud-dest-name'),
    trackerFill: document.getElementById('tracker-fill'),
    trackerPolice: document.getElementById('tracker-police'),
    trackerPlayer: document.getElementById('tracker-player'),
    hudSpeed: document.getElementById('hud-speed'),
    hudNitroFill: document.getElementById('hud-nitro-fill'),
    actionBanner: document.getElementById('action-banner'),
    bannerBadge: document.getElementById('banner-badge'),
    bannerText: document.getElementById('banner-text'),
    turnWarning: document.getElementById('turn-warning'),
    turnArrow: document.getElementById('turn-arrow'),
    turnLabel: document.getElementById('turn-label'),
    driftMeter: document.getElementById('drift-meter'),
    driftMeterLabel: document.getElementById('drift-meter-label'),
    driftBarFill: document.getElementById('drift-bar-fill'),
    touchControls: document.getElementById('touch-controls'),

    menuOverlay: document.getElementById('menu-overlay'),
    menuTotalCoins: document.getElementById('menu-total-coins'),
    menuHeistsCleared: document.getElementById('menu-heists-cleared'),
    selectedCarSummary: document.getElementById('selected-car-summary'),
    heistGrid: document.getElementById('heist-grid'),

    garageOverlay: document.getElementById('garage-overlay'),
    garageCoins: document.getElementById('garage-coins'),
    upgradesList: document.getElementById('upgrades-list'),
    carsList: document.getElementById('cars-list'),

    winOverlay: document.getElementById('win-overlay'),
    winTitle: document.getElementById('win-title'),
    winSubtitle: document.getElementById('win-subtitle'),
    winHeistPayout: document.getElementById('win-heist-payout'),
    winRoadCoins: document.getElementById('win-road-coins'),
    winSpeedBonus: document.getElementById('win-speed-bonus'),
    winTotalEarned: document.getElementById('win-total-earned'),
    winNewBank: document.getElementById('win-new-bank'),
    winTime: document.getElementById('win-time'),
    winTopSpeed: document.getElementById('win-top-speed'),
    winCopsDodged: document.getElementById('win-cops-dodged'),
    btnNextHeist: document.getElementById('btn-next-heist'),

    loseOverlay: document.getElementById('lose-overlay'),
    loseSubtitle: document.getElementById('lose-subtitle'),
    loseHeistLabel: document.getElementById('lose-heist-label'),
    losePercentLabel: document.getElementById('lose-percent-label'),
    loseBarFill: document.getElementById('lose-bar-fill'),
    loseRemainingText: document.getElementById('lose-remaining-text'),
    loseTime: document.getElementById('lose-time'),
    loseCoins: document.getElementById('lose-coins'),
    loseTip: document.getElementById('lose-tip'),

    pauseOverlay: document.getElementById('pause-overlay'),
    pauseHeistInfo: document.getElementById('pause-heist-info'),

    btnMusic: document.getElementById('btn-music'),
    btnMute: document.getElementById('btn-mute'),
    btnMenuSound: document.getElementById('btn-menu-sound'),
    btnPause: document.getElementById('btn-pause'),
  };

  // ================= INPUT HANDLING =================
  const keys = {
    left: false,
    right: false,
    up: false,
    down: false,
    drift: false,
    nitro: false,
  };

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;
    if (code === 'ArrowUp' || code === 'KeyW') keys.up = true;
    if (code === 'ArrowDown' || code === 'KeyS') keys.down = true;
    if (code === 'ShiftLeft' || code === 'ShiftRight') keys.drift = true;
    if (code === 'Space') keys.nitro = true;

    if (code === 'KeyP' || code === 'Escape') {
      if (state === 'chase' || state === 'pickup') togglePause();
      else if (state === 'paused') togglePause();
    }
    if (code === 'KeyM') handleToggleMute();
    if (code === 'KeyN') handleToggleMusic();
  });

  window.addEventListener('keyup', (e) => {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
    if (code === 'ArrowUp' || code === 'KeyW') keys.up = false;
    if (code === 'ArrowDown' || code === 'KeyS') keys.down = false;
    if (code === 'ShiftLeft' || code === 'ShiftRight') keys.drift = false;
    if (code === 'Space') keys.nitro = false;
  });

  // On-screen touch/pointer controls
  document.querySelectorAll('.touch-btn').forEach((btn) => {
    const ctrl = btn.dataset.control;
    const setCtrl = (val) => {
      if (ctrl === 'left') keys.left = val;
      if (ctrl === 'right') keys.right = val;
      if (ctrl === 'drift' || ctrl === 'brake') keys.drift = val;
      if (ctrl === 'nitro') keys.nitro = val;
      btn.classList.toggle('active', val);
    };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      window.HeistAudio.init();
      setCtrl(true);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => {
      btn.addEventListener(ev, () => setCtrl(false));
    });
  });

  // ================= CANVAS RESIZE & ROAD METRICS =================
  let W = window.innerWidth;
  let H = window.innerHeight;

  function getRoadMetrics() {
    const roadWidth = Math.min(440, Math.max(260, W * 0.48));
    const laneWidth = roadWidth / 4;
    const curveVisualScale = Math.max(0.55, Math.min(1.12, W / 960));
    return { roadWidth, laneWidth, centerX: W / 2, curveVisualScale };
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // ================= CURVED ROAD COURSE GENERATOR =================
  // Pre-baked 1m samples for smooth, zero-jitter curves, corners & hairpins
  const ROAD_MIN_Y = -120;
  let roadMaxY = 2600;
  let roadOffsetArr = new Float32Array(1);
  let roadSlopeArr = new Float32Array(1);
  let roadAngleArr = new Float32Array(1);
  let roadCorners = [];

  function generateRoadCourse(heist) {
    roadMaxY = heist.distance + 260;
    const len = roadMaxY - ROAD_MIN_Y + 2;
    roadOffsetArr = new Float32Array(len);
    roadSlopeArr = new Float32Array(len);
    roadAngleArr = new Float32Array(len);
    roadCorners = [];

    // Deterministic pseudo-random per heist so every robbery has its own signature route!
    let seed = heist.id * 9301 + 49297;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    // Keep pickup (worldY < 50) and safehouse arrival (worldY > distance - 65) straight
    const usableStart = 58;
    const usableEnd = heist.distance - 70;
    const span = usableEnd - usableStart;
    const count = heist.cornerCount;
    const slotLen = span / count;

    let dir = heist.id % 2 === 0 ? 1 : -1;
    for (let i = 0; i < count; i++) {
      // Alternate left/right often to create awesome S-curves, with occasional double-apex corners
      if (i > 0 && rand() < 0.78) dir *= -1;
      const isSharp = rand() < (0.22 + heist.difficulty * 0.065);
      const startY = usableStart + i * slotLen + rand() * 8;
      const cornerLen = Math.min(slotLen - 6, isSharp ? 54 + rand() * 18 : 66 + rand() * 24);
      const endY = Math.min(usableEnd, startY + cornerLen);
      const basePeak = isSharp ? 9.6 : 6.4;
      const peakSlope = dir * basePeak * heist.curveIntensity * (0.9 + rand() * 0.22);

      roadCorners.push({
        startY,
        endY,
        dir,
        peakSlope,
        sharp: isSharp,
        label: isSharp
          ? (dir > 0 ? 'SHARP RIGHT!' : 'SHARP LEFT!')
          : (dir > 0 ? 'RIGHT CURVE' : 'LEFT CURVE'),
      });
    }

    // Compute smooth slope at every 1m using raised-sine curves (C1 continuous, zero kinks!)
    for (let i = 0; i < len; i++) {
      const y = ROAD_MIN_Y + i;
      let slope = 0;
      for (let c = 0; c < roadCorners.length; c++) {
        const cn = roadCorners[c];
        if (y > cn.startY && y < cn.endY) {
          const u = (y - cn.startY) / (cn.endY - cn.startY);
          // Smooth bell curve (sin^1.3) gives crisp sustained corner apex + smooth entry/exit
          slope += cn.peakSlope * Math.pow(Math.sin(Math.PI * u), 1.25);
        }
      }
      roadSlopeArr[i] = slope;
    }

    // Integrate slope to get cumulative horizontal offset (world pixels)
    let accum = 0;
    for (let i = 0; i < len; i++) {
      roadOffsetArr[i] = accum;
      accum += roadSlopeArr[i];
      roadAngleArr[i] = Math.atan2(roadSlopeArr[i], PIXELS_PER_METER);
    }

    // Shift offset so worldY = 0 sits cleanly at 0
    const zeroIdx = Math.max(0, Math.min(len - 1, -ROAD_MIN_Y));
    const baseOff = roadOffsetArr[zeroIdx];
    for (let i = 0; i < len; i++) {
      roadOffsetArr[i] -= baseOff;
    }
  }

  function sampleRoadOffset(worldY) {
    if (state === 'menu') {
      return Math.sin(worldY * 0.025) * 140;
    }
    const f = worldY - ROAD_MIN_Y;
    const i0 = Math.max(0, Math.min(roadOffsetArr.length - 2, Math.floor(f)));
    const frac = Math.max(0, Math.min(1, f - i0));
    return roadOffsetArr[i0] + (roadOffsetArr[i0 + 1] - roadOffsetArr[i0]) * frac;
  }

  function sampleRoadSlope(worldY) {
    if (state === 'menu') {
      return Math.cos(worldY * 0.025) * 3.5;
    }
    const f = worldY - ROAD_MIN_Y;
    const i0 = Math.max(0, Math.min(roadSlopeArr.length - 2, Math.floor(f)));
    const frac = Math.max(0, Math.min(1, f - i0));
    return roadSlopeArr[i0] + (roadSlopeArr[i0 + 1] - roadSlopeArr[i0]) * frac;
  }

  function sampleRoadAngle(worldY) {
    const { curveVisualScale } = getRoadMetrics();
    const slope = sampleRoadSlope(worldY) * curveVisualScale;
    return Math.atan2(slope, PIXELS_PER_METER);
  }

  function getRoadCenterScreenX(worldY) {
    const { centerX, curveVisualScale } = getRoadMetrics();
    const camY = state === 'menu' ? menuScrollY : cameraWorldY;
    const camOff = sampleRoadOffset(camY);
    const yOff = sampleRoadOffset(worldY);
    return centerX + (yOff - camOff) * curveVisualScale;
  }

  function roadXToScreen(roadX, worldY = cameraWorldY) {
    const { roadWidth } = getRoadMetrics();
    return getRoadCenterScreenX(worldY) + roadX * (roadWidth * 0.5);
  }

  // ================= GAME STATE =================
  let state = 'menu';
  let stateBeforePause = 'chase';
  let currentHeist = HEISTS[0];
  let garageReturnTo = 'menu';

  let player = null;
  let policeCars = [];
  let traffic = [];
  let obstacles = [];
  let roadCoins = [];
  let boostPads = [];
  let skidMarks = []; // { x1, y1, x2, y2, alpha } in road-space (roadX, worldY)
  let particles = [];
  let floatingTexts = [];
  let crewMembers = [];
  let sceneryBuildings = [];

  let cameraWorldY = 0;
  let screenShake = 0;
  let globalTime = 0;
  let chaseTime = 0;
  let runCoins = 0;
  let topSpeedMph = 0;
  let copsDodged = 0;
  let boostTimer = 0;
  let nitroSoundCooldown = 0;
  let alarmTimer = 0;
  let arrivalTimer = 0;
  let bustedTimer = 0;
  let pickupPhaseTimer = 0;
  let bannerTimeoutId = null;
  let nextTrafficSpawnY = 0;
  let nextObstacleSpawnY = 0;
  let nextCoinSpawnY = 0;
  let nextBoostSpawnY = 0;
  let chopperAngle = 0;
  let menuScrollY = 0;

  // ================= UI RENDERING =================
  function updateSoundButtons() {
    const muted = window.HeistAudio.muted;
    const mMuted = window.HeistAudio.musicMuted;
    els.btnMute.textContent = muted ? '🔇' : '🔊';
    els.btnMenuSound.textContent = muted ? '🔇' : '🔊';
    els.btnMusic.textContent = mMuted ? '🚫' : '🎵';
  }

  function handleToggleMute() {
    window.HeistAudio.toggleMute();
    updateSoundButtons();
  }

  function handleToggleMusic() {
    window.HeistAudio.toggleMusic();
    updateSoundButtons();
  }

  function renderMenu() {
    els.menuTotalCoins.textContent = save.coins.toLocaleString();
    els.menuHeistsCleared.textContent = `${save.cleared.length} / ${HEISTS.length} Heists Cleared`;
    const car = getEquippedCar();
    const totalUpg = (save.upgrades.engine || 0) + (save.upgrades.nitro || 0) + (save.upgrades.tires || 0);
    els.selectedCarSummary.textContent = `Car: ${car.emoji} ${car.name} (+${totalUpg} Upgrades)`;

    els.heistGrid.innerHTML = '';
    HEISTS.forEach((h) => {
      const isCleared = save.cleared.includes(h.id);
      const stars = '★'.repeat(h.difficulty) + '☆'.repeat(8 - h.difficulty);

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `heist-card${isCleared ? ' cleared' : ''}`;
      card.innerHTML = `
        <div>
          <div class="heist-card-top">
            <span class="heist-num">ROBBERY #${h.id}</span>
            <span class="heist-diff-badge ${h.diffClass}">${h.diffLabel}</span>
          </div>
          <div class="heist-title-row" style="margin-top:6px;">
            <span class="heist-emoji">${h.emoji}</span>
            <span class="heist-name">${h.name}</span>
          </div>
          <div class="heist-route" style="margin-top:6px;">
            Escape to <strong>${h.destIcon} ${h.destination}</strong> (${h.distance}m • ${h.cornerCount} turns)
          </div>
          <div class="heist-stars" style="margin-top:5px;" title="Difficulty ${h.difficulty}/8">${stars}</div>
        </div>
        <div class="heist-card-footer">
          <span class="heist-reward">+${h.reward.toLocaleString()} coins</span>
          <span class="heist-status">${isCleared ? '✓ CLEARED' : 'PLAY →'}</span>
        </div>
      `;
      card.addEventListener('click', () => {
        window.HeistAudio.init();
        startHeist(h);
      });
      els.heistGrid.appendChild(card);
    });
  }

  function renderGarage() {
    els.garageCoins.textContent = save.coins.toLocaleString();

    els.upgradesList.innerHTML = '';
    UPGRADES.forEach((u) => {
      const lvl = save.upgrades[u.id] || 0;
      const maxed = lvl >= u.maxLevel;
      const cost = u.baseCost + lvl * u.costStep;
      const canAfford = save.coins >= cost;

      const pips = Array.from({ length: u.maxLevel }, (_, i) =>
        `<span class="pip${i < lvl ? ' filled' : ''}"></span>`
      ).join('');

      const item = document.createElement('div');
      item.className = 'upgrade-card';
      item.innerHTML = `
        <div class="upgrade-info">
          <h4>${u.name} <span style="color:#38bdf8;font-size:12px;">Lv.${lvl}/${u.maxLevel}</span></h4>
          <p>${u.desc}</p>
          <div class="pips">${pips}</div>
        </div>
        <button class="btn ${maxed ? 'btn-secondary' : 'btn-gold'}" type="button" ${maxed || !canAfford ? 'disabled' : ''}>
          ${maxed ? 'MAXED' : `$${cost}`}
        </button>
      `;
      const btn = item.querySelector('button');
      if (!maxed) {
        btn.addEventListener('click', () => {
          if (save.coins < cost) return;
          save.coins -= cost;
          save.upgrades[u.id] = lvl + 1;
          persistSave();
          window.HeistAudio.playBuy();
          renderGarage();
          renderMenu();
        });
      }
      els.upgradesList.appendChild(item);
    });

    els.carsList.innerHTML = '';
    CARS.forEach((c) => {
      const owned = save.ownedCars.includes(c.id);
      const equipped = save.selectedCar === c.id;
      const canAfford = save.coins >= c.cost;

      const card = document.createElement('div');
      card.className = `car-card${equipped ? ' equipped' : ''}`;
      card.innerHTML = `
        <div class="car-left">
          <div class="car-swatch" style="background:${c.color};">${c.emoji}</div>
          <div class="car-info">
            <h4>${c.name}</h4>
            <p>${c.desc}</p>
          </div>
        </div>
        <button class="btn ${equipped ? 'btn-primary' : owned ? 'btn-secondary' : 'btn-gold'}" type="button" ${!owned && !canAfford ? 'disabled' : ''}>
          ${equipped ? 'EQUIPPED' : owned ? 'SELECT' : `$${c.cost.toLocaleString()}`}
        </button>
      `;
      const btn = card.querySelector('button');
      btn.addEventListener('click', () => {
        if (equipped) return;
        if (owned) {
          save.selectedCar = c.id;
          persistSave();
          window.HeistAudio.playCoin();
        } else if (save.coins >= c.cost) {
          save.coins -= c.cost;
          save.ownedCars.push(c.id);
          save.selectedCar = c.id;
          persistSave();
          window.HeistAudio.playBuy();
        }
        renderGarage();
        renderMenu();
      });
      els.carsList.appendChild(card);
    });
  }

  function showOverlay(name) {
    els.menuOverlay.classList.toggle('hidden', name !== 'menu');
    els.garageOverlay.classList.toggle('hidden', name !== 'garage');
    els.winOverlay.classList.toggle('hidden', name !== 'win');
    els.loseOverlay.classList.toggle('hidden', name !== 'lose');
    els.pauseOverlay.classList.toggle('hidden', name !== 'pause');
  }

  function openMenu() {
    state = 'menu';
    window.HeistAudio.stopChaseMusic();
    els.hud.classList.add('hidden');
    els.actionBanner.classList.add('hidden');
    els.turnWarning.classList.add('hidden');
    els.driftMeter.classList.add('hidden');
    els.touchControls.classList.add('hidden');
    renderMenu();
    showOverlay('menu');
  }

  function openGarage(returnTo) {
    garageReturnTo = returnTo;
    renderGarage();
    showOverlay('garage');
  }

  function togglePause() {
    if (state === 'paused') {
      state = stateBeforePause;
      showOverlay(null);
      if (state === 'chase') window.HeistAudio.startChaseMusic();
    } else if (state === 'chase' || state === 'pickup') {
      stateBeforePause = state;
      state = 'paused';
      window.HeistAudio.stopChaseMusic();
      els.pauseHeistInfo.textContent = `Robbery #${currentHeist.id}: ${currentHeist.name} → ${currentHeist.destination}`;
      showOverlay('pause');
    }
  }

  // ================= STARTING A HEIST =================
  function generateScenery(heist) {
    sceneryBuildings = [];
    const totalMeters = heist.distance + 240;
    const colors = ['#334155', '#1e293b', '#3f3f46', '#27272a', '#2e3440', '#312e81'];
    for (let y = -100; y < totalMeters; y += 26) {
      const skipRight = Math.abs(y) < 35 || Math.abs(y - heist.distance) < 42;
      const skipLeft = Math.abs(y - heist.distance) < 42;
      if (!skipLeft) {
        sceneryBuildings.push({
          side: -1,
          worldY: y,
          heightM: 13 + ((Math.abs(y) * 7) % 8),
          depthPx: 72 + ((Math.abs(y) * 13) % 42),
          color: colors[Math.abs(y) % colors.length],
          litWindows: (Math.abs(y) * 17) % 5 !== 0,
        });
      }
      if (!skipRight) {
        sceneryBuildings.push({
          side: 1,
          worldY: y + 4,
          heightM: 13 + ((Math.abs(y) * 11) % 8),
          depthPx: 72 + ((Math.abs(y) * 19) % 42),
          color: colors[Math.abs(y + 3) % colors.length],
          litWindows: (Math.abs(y) * 23) % 4 !== 0,
        });
      }
    }
  }

  function startHeist(heist) {
    currentHeist = heist;
    const stats = getPlayerStats();
    const car = getEquippedCar();

    // Generate the curved road course for this robbery!
    generateRoadCourse(heist);

    state = 'pickup';
    pickupPhaseTimer = 0;
    chaseTime = 0;
    runCoins = 0;
    topSpeedMph = 0;
    copsDodged = 0;
    boostTimer = 0;
    alarmTimer = 0;
    arrivalTimer = 0;
    bustedTimer = 0;
    screenShake = 0;
    chopperAngle = 0;

    player = {
      roadX: 0.72,
      worldY: 0,
      speed: 0,
      vx: 0,
      angle: 0,
      driftDir: 0, // -1 left, +1 right
      driftAmount: 0, // 0..1 visual & audio slide intensity
      driftCharge: 0, // builds while drifting cleanly -> mini-turbo on release!
      isDrifting: false,
      lastSkidY: 0,
      lastSkidX: 0.72,
      nitro: stats.maxNitro,
      maxNitro: stats.maxNitro,
      usingNitro: false,
      color: car.color,
      stripe: car.stripe,
      bounce: 0,
      doorOpen: 0,
      crewInside: 0,
      hitCooldown: 0,
      slipTimer: 0,
    };

    cameraWorldY = 2;

    crewMembers = CREW_PROFILES.map((profile, idx) => ({
      ...profile,
      idx,
      roadX: 1.52,
      worldY: 3.5 - idx * 1.4,
      delay: 0.45 + idx * 0.95,
      state: 'waiting',
      bobPhase: idx * 2.1,
    }));

    policeCars = [];
    for (let i = 0; i < heist.policeCount; i++) {
      const laneChoices = [-0.72, -0.24, 0.24, 0.72];
      const isSwat = heist.hasSwat && i === heist.policeCount - 1;
      policeCars.push({
        id: i,
        roadX: laneChoices[i % laneChoices.length],
        worldY: -30 - i * 11,
        speed: heist.policeSpeed * (0.94 + i * 0.025),
        baseSpeed: heist.policeSpeed * (isSwat ? 1.03 : 0.96 + (i % 3) * 0.03),
        angle: 0,
        driftAmount: 0,
        sirenPhase: i * 1.7,
        isSwat,
        weaveSeed: i * 13.7 + 1,
        stunTimer: 0,
        countedDodge: false,
      });
    }

    traffic = [];
    obstacles = [];
    roadCoins = [];
    boostPads = [];
    skidMarks = [];
    particles = [];
    floatingTexts = [];

    nextTrafficSpawnY = 58;
    nextObstacleSpawnY = 100;
    nextCoinSpawnY = 40;
    nextBoostSpawnY = 125;

    generateScenery(heist);

    for (let i = 0; i < 6; i++) {
      spawnAheadEntities(heist, 150);
    }

    showOverlay(null);
    els.hud.classList.remove('hidden');
    els.touchControls.classList.remove('hidden');
    els.turnWarning.classList.add('hidden');
    els.driftMeter.classList.add('hidden');
    els.hudHeistNum.textContent = `HEIST ${heist.id}/8`;
    els.hudHeistName.textContent = heist.name;
    els.hudCrewCount.textContent = '0/3';
    els.hudCoins.textContent = '0';
    els.hudDestName.textContent = `→ ${heist.destination.toUpperCase()} (${heist.distance}m)`;

    showBanner('GETAWAY PICKUP', `Crew sprinting out of ${heist.name}!`);
    window.HeistAudio.init();
    window.HeistAudio.playAlarmBeep();
  }

  function showBanner(badge, text, autoHideMs = 0) {
    if (bannerTimeoutId) {
      clearTimeout(bannerTimeoutId);
      bannerTimeoutId = null;
    }
    els.bannerBadge.textContent = badge;
    els.bannerText.textContent = text;
    els.actionBanner.classList.remove('hidden');
    if (autoHideMs > 0) {
      bannerTimeoutId = setTimeout(() => {
        bannerTimeoutId = null;
        if (state === 'chase') hideBanner();
      }, autoHideMs);
    }
  }

  function hideBanner() {
    if (bannerTimeoutId) {
      clearTimeout(bannerTimeoutId);
      bannerTimeoutId = null;
    }
    els.actionBanner.classList.add('hidden');
  }

  // ================= SPAWNING ROAD ENTITIES =================
  const LANES = [-0.75, -0.25, 0.25, 0.75];
  const TRAFFIC_COLORS = ['#94a3b8', '#e2e8f0', '#475569', '#10b981', '#eab308', '#f97316', '#8b5cf6'];

  function spawnAheadEntities(heist, lookAheadM = 145) {
    const horizonY = player.worldY + lookAheadM;
    const stopSpawningY = heist.distance - 55;

    while (nextTrafficSpawnY < horizonY && nextTrafficSpawnY < stopSpawningY) {
      const lane = LANES[Math.floor(Math.random() * LANES.length)];
      const oncoming = lane < 0 && Math.random() < 0.3;
      traffic.push({
        roadX: lane,
        worldY: nextTrafficSpawnY,
        speed: oncoming ? -(10 + Math.random() * 6) : 11 + Math.random() * 9,
        color: TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)],
        width: 34,
        height: 60 + (Math.random() < 0.2 ? 14 : 0),
        hit: false,
      });
      const spacing = (26 + Math.random() * 28) * heist.trafficRate;
      nextTrafficSpawnY += Math.max(20, spacing);
    }

    while (nextObstacleSpawnY < horizonY && nextObstacleSpawnY < stopSpawningY) {
      const roll = Math.random();
      if (roll < heist.roadblockRate) {
        const startLaneIdx = Math.floor(Math.random() * 3);
        for (let k = 0; k < 2; k++) {
          obstacles.push({
            type: 'barricade',
            roadX: LANES[startLaneIdx + k],
            worldY: nextObstacleSpawnY,
            hit: false,
          });
        }
      } else if (roll < heist.roadblockRate + heist.oilRate) {
        obstacles.push({
          type: 'oil',
          roadX: LANES[Math.floor(Math.random() * LANES.length)],
          worldY: nextObstacleSpawnY,
          hit: false,
        });
      } else {
        obstacles.push({
          type: 'cone',
          roadX: LANES[Math.floor(Math.random() * LANES.length)],
          worldY: nextObstacleSpawnY,
          hit: false,
        });
      }
      nextObstacleSpawnY += Math.max(42, 78 - heist.difficulty * 4.2 + Math.random() * 28);
    }

    // Place coin arcs along the INSIDE APEX of curves!
    while (nextCoinSpawnY < horizonY && nextCoinSpawnY < stopSpawningY) {
      const slopeAtCoin = sampleRoadSlope(nextCoinSpawnY + 12);
      let lane;
      if (Math.abs(slopeAtCoin) > 3.2) {
        // Guide player toward the sweet racing apex!
        lane = slopeAtCoin > 0 ? 0.62 : -0.62;
      } else {
        lane = LANES[Math.floor(Math.random() * LANES.length)];
      }
      const count = 4 + Math.floor(Math.random() * 2);
      for (let c = 0; c < count; c++) {
        roadCoins.push({
          roadX: lane,
          worldY: nextCoinSpawnY + c * 6.5,
          value: 5 + heist.difficulty * 2,
          collected: false,
          spin: c * 0.6,
        });
      }
      nextCoinSpawnY += 54 + Math.random() * 34;
    }

    while (nextBoostSpawnY < horizonY && nextBoostSpawnY < stopSpawningY) {
      boostPads.push({
        roadX: LANES[Math.floor(Math.random() * LANES.length)],
        worldY: nextBoostSpawnY,
        used: false,
      });
      nextBoostSpawnY += 118 + Math.random() * 62;
    }
  }

  // ================= PARTICLES & FLOATING TEXT =================
  function spawnParticles(screenX, screenY, color, count, speed = 120, size = 4) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.8) * speed;
      particles.push({
        x: screenX,
        y: screenY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.32 + Math.random() * 0.42,
        maxLife: 0.74,
        color,
        size: size * (0.6 + Math.random() * 0.8),
      });
    }
  }

  function addFloatingText(roadX, worldY, text, color = '#fde047') {
    floatingTexts.push({
      roadX,
      worldY,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  // ================= UPDATE LOGIC =================
  function update(dt) {
    globalTime += dt;
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 28);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.worldY += 6 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    if (state === 'menu') {
      menuScrollY += 18 * dt;
      window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });
      return;
    }

    if (state === 'paused') {
      window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });
      return;
    }

    if (state === 'pickup') {
      updatePickupCutscene(dt);
      return;
    }

    if (state === 'chase') {
      updateChase(dt);
      return;
    }

    if (state === 'arriving') {
      updateArriving(dt);
      return;
    }

    if (state === 'busted') {
      updateBusted(dt);
      return;
    }

    window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });
  }

  function updatePickupCutscene(dt) {
    pickupPhaseTimer += dt;
    alarmTimer += dt;
    if (alarmTimer >= 0.65) {
      alarmTimer = 0;
      window.HeistAudio.playAlarmBeep();
    }

    player.bounce = Math.max(0, player.bounce - dt * 5);
    player.doorOpen = Math.max(0, player.doorOpen - dt * 3.2);

    let allBoarded = true;
    crewMembers.forEach((m) => {
      if (m.state === 'waiting') {
        allBoarded = false;
        if (pickupPhaseTimer >= m.delay) {
          m.state = 'running';
          addFloatingText(m.roadX - 0.1, m.worldY + 3, `${m.name}: "${m.line}"`, '#fef08a');
        }
      } else if (m.state === 'running') {
        allBoarded = false;
        m.bobPhase += dt * 18;
        const targetX = player.roadX + 0.14;
        const targetY = player.worldY;
        const dx = targetX - m.roadX;
        const dy = targetY - m.worldY;
        const dist = Math.hypot(dx, dy);

        if (Math.random() < 0.22) {
          spawnParticles(roadXToScreen(m.roadX, m.worldY), worldYToScreen(m.worldY), '#4ade80', 1, 45, 3);
        }

        if (dist < 0.12) {
          m.state = 'boarded';
          player.crewInside += 1;
          player.bounce = 1;
          player.doorOpen = 1;
          els.hudCrewCount.textContent = `${player.crewInside}/3`;
          window.HeistAudio.playDoorSlam(m.idx);
          addFloatingText(player.roadX, player.worldY + 4, `${m.name} IN! (${player.crewInside}/3)`, '#4ade80');
          showBanner(
            'CREW BOARDING',
            player.crewInside < 3
              ? `${m.name} jumped in! (${player.crewInside}/3 aboard)`
              : 'ALL 3 CREW IN — DRIFT THE CORNERS!'
          );
        } else {
          const runSpeed = 1.55;
          m.roadX += (dx / dist) * runSpeed * dt;
          m.worldY += (dy / dist) * (runSpeed * 5) * dt;
        }
      }
    });

    const leadPoliceTargetY = -17;
    policeCars.forEach((p, idx) => {
      p.sirenPhase += dt * 10;
      const target = leadPoliceTargetY - idx * 9;
      if (pickupPhaseTimer > 1.0 && p.worldY < target) {
        p.worldY += 15 * dt;
      }
    });

    window.HeistAudio.updateChaseLoop(dt, {
      active: false,
      idling: true,
      speedRatio: 0,
      nitro: false,
      policeProximity: pickupPhaseTimer > 1.4 ? 0.45 : 0.1,
      driftIntensity: 0,
    });

    if (allBoarded && pickupPhaseTimer > 3.25) {
      state = 'chase';
      player.speed = 20;
      player.lastSkidX = player.roadX;
      player.lastSkidY = player.worldY;
      window.HeistAudio.playTireScreech();
      window.HeistAudio.startChaseMusic();
      showBanner('POLICE CHASE!', `Hold ↓ / S or SHIFT while steering to DRIFT corners!`, 2800);
    }

    updateHud();
  }

  function updateChase(dt) {
    chaseTime += dt;
    const stats = getPlayerStats();
    const heist = currentHeist;

    if (player.hitCooldown > 0) player.hitCooldown -= dt;
    if (player.slipTimer > 0) player.slipTimer -= dt;
    if (boostTimer > 0) boostTimer -= dt;
    if (nitroSoundCooldown > 0) nitroSoundCooldown -= dt;

    // Sample current road slope/curvature right beneath the player!
    const roadSlope = sampleRoadSlope(player.worldY);
    const roadAngle = sampleRoadAngle(player.worldY);

    // Steering & Drift Input
    let steerInput = 0;
    if (keys.left) steerInput -= 1;
    if (keys.right) steerInput += 1;

    // Drift triggers when:
    // 1) Holding SHIFT or ↓/S while steering at speed, OR
    // 2) Carving into a sharp curve at high speed
    const wantsManualDrift = (keys.drift || keys.down) && steerInput !== 0 && player.speed > 14;
    const carvingSharpTurn =
      Math.abs(roadSlope) > 4.2 &&
      steerInput !== 0 &&
      Math.sign(steerInput) === Math.sign(roadSlope) &&
      player.speed > 20;

    const wasDrifting = player.isDrifting;
    player.isDrifting = wantsManualDrift || carvingSharpTurn;

    if (player.isDrifting) {
      // Lock drift direction to steering (allow slight counter-steer modulation while holding manual drift)
      if (player.driftDir === 0 || wantsManualDrift) {
        player.driftDir = steerInput;
      }
      const targetAmt = wantsManualDrift ? 1.0 : 0.72;
      player.driftAmount += (targetAmt - player.driftAmount) * Math.min(1, dt * 9);

      // Charge drift boost & refill nitro faster when drifting through an actual corner!
      const cornerBonus = Math.sign(roadSlope) === player.driftDir && Math.abs(roadSlope) > 2.0 ? 1.55 : 0.9;
      player.driftCharge = Math.min(2.8, player.driftCharge + dt * cornerBonus);
      player.nitro = Math.min(player.maxNitro, player.nitro + dt * (11 * cornerBonus));
    } else {
      // Released drift! Award Drift Mini-Turbo boost if charged!
      if (wasDrifting && player.driftCharge >= 0.58) {
        const tier = player.driftCharge >= 2.2 ? 3 : player.driftCharge >= 1.3 ? 2 : 1;
        const boostDur = tier === 3 ? 1.35 : tier === 2 ? 0.95 : 0.62;
        const bonusCoins = tier * 5;
        boostTimer = Math.max(boostTimer, boostDur);
        player.nitro = Math.min(player.maxNitro, player.nitro + tier * 10);
        runCoins += bonusCoins;
        els.hudCoins.textContent = runCoins.toLocaleString();
        window.HeistAudio.playBoostPad();

        const label = tier === 3 ? `ULTRA DRIFT BOOST! +${bonusCoins}` : tier === 2 ? `SUPER DRIFT! +${bonusCoins}` : `DRIFT BOOST! +${bonusCoins}`;
        const col = tier === 3 ? '#e879f9' : tier === 2 ? '#fb923c' : '#38bdf8';
        addFloatingText(player.roadX, player.worldY + 4, label, col);
        const px = roadXToScreen(player.roadX, player.worldY);
        const py = worldYToScreen(player.worldY) + 26;
        spawnParticles(px, py, col, 14 + tier * 5, 190, 5);
      }
      player.driftCharge = 0;
      player.driftAmount = Math.max(0, player.driftAmount - dt * 6.5);
      if (player.driftAmount < 0.05) player.driftDir = 0;
    }

    // Nitro activation
    const wantsNitro = keys.nitro && player.nitro > 4;
    if (wantsNitro) {
      if (!player.usingNitro && nitroSoundCooldown <= 0) {
        window.HeistAudio.playNitro();
        nitroSoundCooldown = 0.5;
      }
      player.usingNitro = true;
      player.nitro = Math.max(0, player.nitro - stats.nitroDrain * dt);
    } else {
      player.usingNitro = false;
      player.nitro = Math.min(player.maxNitro, player.nitro + stats.nitroRecharge * dt);
    }

    // Straight braking only when holding ↓/S WITHOUT steering
    const isBraking = keys.down && steerInput === 0;

    let targetSpeed = stats.maxSpeed;
    if (keys.up) targetSpeed *= 1.04;
    if (isBraking) targetSpeed *= 0.48;
    else if (player.isDrifting) targetSpeed *= 0.95; // Drift maintains almost full racing speed!
    if (player.usingNitro) targetSpeed += stats.nitroBoostSpeed;
    if (boostTimer > 0) targetSpeed += 14.5;

    if (player.speed < targetSpeed) {
      const rate = player.usingNitro || boostTimer > 0 ? stats.accel * 1.95 : stats.accel;
      player.speed = Math.min(targetSpeed, player.speed + rate * dt);
    } else {
      const decel = isBraking ? 36 : 14;
      player.speed = Math.max(targetSpeed, player.speed - decel * dt);
    }

    // Lateral Physics: Player Steering + Centrifugal Corner Force!
    let effectiveSteer = steerInput;
    if (player.slipTimer > 0) {
      effectiveSteer += Math.sin(globalTime * 24) * 0.9;
    }

    const driftSteerBonus = player.isDrifting ? stats.driftSteerMult : 1.0;
    const steerRate = stats.steerSpeed * driftSteerBonus;

    // Centrifugal force pushes car toward the OUTSIDE of the bend!
    // Road curves RIGHT (roadSlope > 0) -> pushes car LEFT (-roadX).
    // Drifting slashes centrifugal slide by 65% so drifting around corners feels super rewarding!
    const speedFactor = player.speed / 34;
    const driftGripMult = player.isDrifting ? 0.35 : 1.0;
    const centrifugalPush = -roadSlope * 0.145 * speedFactor * driftGripMult * (1 - stats.centrifugalResist);

    const desiredVx = effectiveSteer * steerRate + centrifugalPush;
    player.vx += (desiredVx - player.vx) * Math.min(1, dt * (player.isDrifting ? 7.5 : 11));
    player.roadX += player.vx * dt;

    // Guardrail / outer curb collision if you wash wide on a corner!
    if (player.roadX < -0.92) {
      player.roadX = -0.92;
      player.vx = Math.max(0, player.vx);
      player.speed = Math.max(13, player.speed - 11 * dt);
      if (Math.random() < 0.45) {
        spawnParticles(roadXToScreen(-0.96, player.worldY), worldYToScreen(player.worldY), '#fbbf24', 2, 110, 3);
      }
    } else if (player.roadX > 0.92) {
      player.roadX = 0.92;
      player.vx = Math.min(0, player.vx);
      player.speed = Math.max(13, player.speed - 11 * dt);
      if (Math.random() < 0.45) {
        spawnParticles(roadXToScreen(0.96, player.worldY), worldYToScreen(player.worldY), '#fbbf24', 2, 110, 3);
      }
    }

    // Visual car angle combines the road's bend + steering lean + juicy sideways drift yaw!
    const driftYaw = player.driftDir * player.driftAmount * 0.48;
    player.angle = roadAngle + Math.max(-0.22, Math.min(0.22, player.vx * 0.09)) + driftYaw;

    // Advance along the curved road
    const prevY = player.worldY;
    player.worldY += player.speed * dt;
    cameraWorldY = player.worldY;

    // Leave persistent twin black tire skid marks & drift smoke/sparks!
    if (player.driftAmount > 0.25 && player.worldY - player.lastSkidY > 0.45) {
      const tireSpread = 0.08;
      skidMarks.push({
        x1: player.lastSkidX - tireSpread,
        y1: player.lastSkidY - 1.2,
        x2: player.roadX - tireSpread,
        y2: player.worldY - 1.2,
        alpha: 0.55 * player.driftAmount,
      });
      skidMarks.push({
        x1: player.lastSkidX + tireSpread,
        y1: player.lastSkidY - 1.2,
        x2: player.roadX + tireSpread,
        y2: player.worldY - 1.2,
        alpha: 0.55 * player.driftAmount,
      });
      if (skidMarks.length > 260) skidMarks.splice(0, 2);

      // Drift tire smoke & spark tier visuals
      const px = roadXToScreen(player.roadX, player.worldY);
      const py = worldYToScreen(player.worldY) + 26;
      spawnParticles(px + (Math.random() - 0.5) * 18, py, 'rgba(226, 232, 240, 0.65)', 2, 65, 6);
      if (player.driftCharge >= 0.58) {
        const sparkCol = player.driftCharge >= 2.2 ? '#e879f9' : player.driftCharge >= 1.3 ? '#fb923c' : '#38bdf8';
        spawnParticles(px + (Math.random() - 0.5) * 16, py + 4, sparkCol, 2, 130, 3.5);
      }

      player.lastSkidX = player.roadX;
      player.lastSkidY = player.worldY;
    } else if (player.driftAmount <= 0.25) {
      player.lastSkidX = player.roadX;
      player.lastSkidY = prevY;
    }

    // Prune old skid marks behind camera
    while (skidMarks.length && skidMarks[0].y2 < player.worldY - 40) {
      skidMarks.shift();
    }

    const currentMph = Math.round(player.speed * 2.55);
    if (currentMph > topSpeedMph) topSpeedMph = currentMph;

    // Exhaust flames when nitro/boost active
    if (player.usingNitro || boostTimer > 0) {
      const px = roadXToScreen(player.roadX, player.worldY);
      const py = worldYToScreen(player.worldY) + 32;
      spawnParticles(px + (Math.random() - 0.5) * 12, py, Math.random() < 0.5 ? '#38bdf8' : '#f97316', 2, 95, 5);
    }

    spawnAheadEntities(heist, 155);

    // Update civilian traffic
    for (let i = traffic.length - 1; i >= 0; i--) {
      const t = traffic[i];
      t.worldY += t.speed * dt;
      if (t.worldY < player.worldY - 65) {
        traffic.splice(i, 1);
        continue;
      }

      if (!t.hit && player.hitCooldown <= 0 && checkCarOverlap(player.roadX, player.worldY, t.roadX, t.worldY, 0.23, 3.2)) {
        t.hit = true;
        player.hitCooldown = 0.55;
        player.speed = Math.max(11, player.speed * stats.bumpPenalty);
        player.driftCharge = 0;
        screenShake = 11;
        window.HeistAudio.playHit();
        spawnParticles(roadXToScreen(player.roadX, player.worldY), worldYToScreen(player.worldY), '#fb923c', 14, 180, 4);
        addFloatingText(player.roadX, player.worldY + 3, 'CRASH! SLOWED!', '#f87171');
        t.roadX += player.roadX < t.roadX ? 0.3 : -0.3;
      }
    }

    // Update obstacles
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const ob = obstacles[i];
      if (ob.worldY < player.worldY - 65) {
        obstacles.splice(i, 1);
        continue;
      }

      if (!ob.hit && checkCarOverlap(player.roadX, player.worldY, ob.roadX, ob.worldY, 0.23, 2.2)) {
        ob.hit = true;
        const sx = roadXToScreen(ob.roadX, ob.worldY);
        const sy = worldYToScreen(ob.worldY);

        if (ob.type === 'oil') {
          player.slipTimer = 0.75;
          player.speed = Math.max(15, player.speed * 0.85);
          window.HeistAudio.playTireScreech();
          addFloatingText(player.roadX, player.worldY + 3, 'OIL SLICK!', '#a855f7');
        } else if (ob.type === 'barricade') {
          if (player.hitCooldown <= 0) {
            player.hitCooldown = 0.55;
            player.speed = Math.max(10, player.speed * (stats.bumpPenalty - 0.08));
            player.driftCharge = 0;
            screenShake = 13;
            window.HeistAudio.playHit();
            spawnParticles(sx, sy, '#ef4444', 18, 220, 5);
            addFloatingText(player.roadX, player.worldY + 3, 'ROADBLOCK HIT!', '#ef4444');
          }
        } else {
          player.speed = Math.max(16, player.speed * 0.91);
          screenShake = 5;
          window.HeistAudio.playHit();
          spawnParticles(sx, sy, '#f97316', 8, 140, 4);
        }
      }
    }

    // Collectible gold coins
    for (let i = roadCoins.length - 1; i >= 0; i--) {
      const c = roadCoins[i];
      c.spin += dt * 6;
      if (c.worldY < player.worldY - 50) {
        roadCoins.splice(i, 1);
        continue;
      }
      if (!c.collected && checkCarOverlap(player.roadX, player.worldY, c.roadX, c.worldY, 0.25, 2.5)) {
        c.collected = true;
        runCoins += c.value;
        els.hudCoins.textContent = runCoins.toLocaleString();
        window.HeistAudio.playCoin();
        spawnParticles(roadXToScreen(c.roadX, c.worldY), worldYToScreen(c.worldY), '#fde047', 7, 110, 3);
        addFloatingText(c.roadX, c.worldY + 2, `+${c.value}`, '#fde047');
      }
    }

    // Boost pads
    for (let i = boostPads.length - 1; i >= 0; i--) {
      const b = boostPads[i];
      if (b.worldY < player.worldY - 50) {
        boostPads.splice(i, 1);
        continue;
      }
      if (!b.used && checkCarOverlap(player.roadX, player.worldY, b.roadX, b.worldY, 0.28, 3.0)) {
        b.used = true;
        boostTimer = Math.max(boostTimer, 1.15);
        player.nitro = Math.min(player.maxNitro, player.nitro + 22);
        window.HeistAudio.playBoostPad();
        addFloatingText(player.roadX, player.worldY + 4, 'TURBO PAD!', '#4ade80');
      }
    }

    // Update pursuing police cruisers (they follow the curves and drift too!)
    let closestGap = 999;
    policeCars.forEach((cop) => {
      cop.sirenPhase += dt * 11;
      if (cop.stunTimer > 0) cop.stunTimer -= dt;

      const gap = player.worldY - cop.worldY;
      let desiredSpeed = cop.baseSpeed;
      if (gap > 56) {
        desiredSpeed = Math.max(desiredSpeed, player.speed * 1.07 + 4);
      } else if (gap > 25) {
        desiredSpeed = cop.baseSpeed + heist.policeAggro * 2.2;
      } else if (gap > 0) {
        desiredSpeed = cop.baseSpeed + heist.policeAggro * 3.0;
      } else {
        desiredSpeed = player.speed * 0.96;
      }

      if (cop.stunTimer > 0) desiredSpeed *= 0.65;

      cop.speed += (desiredSpeed - cop.speed) * Math.min(1, dt * 4.5);
      cop.worldY += cop.speed * dt;

      let targetX = player.roadX + Math.sin(globalTime * 1.4 + cop.weaveSeed) * (gap > 16 ? 0.34 : 0.08);
      for (let t = 0; t < traffic.length; t++) {
        const tc = traffic[t];
        const dy = tc.worldY - cop.worldY;
        if (dy > 0 && dy < 14 && Math.abs(tc.roadX - cop.roadX) < 0.34) {
          targetX = tc.roadX > 0 ? tc.roadX - 0.55 : tc.roadX + 0.55;
          break;
        }
      }

      targetX = Math.max(-0.88, Math.min(0.88, targetX));
      const steerDelta = targetX - cop.roadX;
      const copSteerMax = (1.35 + heist.policeAggro * 0.48) * dt;
      const moveX = Math.max(-copSteerMax, Math.min(copSteerMax, steerDelta * 2.6 * dt));
      cop.roadX += moveX;

      const copSlope = sampleRoadSlope(cop.worldY);
      const copRoadAngle = sampleRoadAngle(cop.worldY);
      const copDrift = Math.abs(copSlope) > 3.5 ? Math.sign(copSlope) * 0.28 : 0;
      cop.angle = copRoadAngle + (moveX / Math.max(0.001, dt)) * 0.12 + copDrift;

      // Police drift smoke on sharp turns
      if (Math.abs(copSlope) > 4.5 && Math.random() < 0.25) {
        const cy = worldYToScreen(cop.worldY);
        if (cy > 0 && cy < H) {
          spawnParticles(roadXToScreen(cop.roadX, cop.worldY), cy + 24, 'rgba(203, 213, 225, 0.5)', 1, 50, 4);
        }
      }

      if (Math.abs(gap) < 8 && !cop.countedDodge) {
        cop.countedDodge = true;
        copsDodged += 1;
      } else if (gap > 22) {
        cop.countedDodge = false;
      }

      if (Math.abs(gap) < Math.abs(closestGap)) closestGap = gap;

      // BUSTED CHECK
      if (checkCarOverlap(player.roadX, player.worldY, cop.roadX, cop.worldY, 0.25, 3.2)) {
        triggerBusted();
      }
    });

    if (heist.hasChopper) chopperAngle += dt * 1.7;

    // Continuous engine + siren + drift tire screech!
    const speedRatio = player.speed / Math.max(1, stats.maxSpeed);
    const proximity = Math.max(0, Math.min(1, 1 - Math.max(0, closestGap) / 65));
    window.HeistAudio.updateChaseLoop(dt, {
      active: true,
      idling: false,
      speedRatio,
      nitro: player.usingNitro || boostTimer > 0,
      policeProximity: proximity,
      driftIntensity: player.driftAmount,
    });

    // Update Upcoming Corner Warning & Live Drift Charge HUD
    updateCornerAndDriftHud();

    const distLeft = heist.distance - player.worldY;
    if (distLeft <= 155 && distLeft > 12) {
      els.turnWarning.classList.add('hidden');
      showBanner('ALMOST THERE!', `${heist.destination} straight ahead — ${Math.ceil(distLeft)}m!`);
    }

    if (player.worldY >= heist.distance) {
      triggerArrival();
    }

    updateHud();
  }

  function updateCornerAndDriftHud() {
    // Check for upcoming corner 16m..62m ahead (only when actionBanner isn't shown)
    const bannerVisible = !els.actionBanner.classList.contains('hidden');
    let upcoming = null;
    for (let i = 0; i < roadCorners.length; i++) {
      const c = roadCorners[i];
      if (c.startY - player.worldY <= 58 && c.endY - player.worldY >= 12) {
        upcoming = c;
        break;
      }
    }

    if (upcoming && !bannerVisible) {
      els.turnWarning.classList.remove('hidden');
      els.turnWarning.classList.toggle('sharp', upcoming.sharp);
      els.turnArrow.textContent = upcoming.dir > 0 ? '↱' : '↰';
      els.turnLabel.textContent = upcoming.label;
    } else {
      els.turnWarning.classList.add('hidden');
    }

    // Live drift charge meter
    if (player.isDrifting && player.driftAmount > 0.25) {
      els.driftMeter.classList.remove('hidden');
      const pct = Math.min(100, Math.round((player.driftCharge / 2.4) * 100));
      els.driftBarFill.style.width = pct + '%';

      els.driftMeter.classList.remove('tier-orange', 'tier-purple');
      if (player.driftCharge >= 2.2) {
        els.driftMeter.classList.add('tier-purple');
        els.driftMeterLabel.textContent = '⚡ ULTRA DRIFT READY!';
      } else if (player.driftCharge >= 1.3) {
        els.driftMeter.classList.add('tier-orange');
        els.driftMeterLabel.textContent = '🔥 SUPER DRIFT!';
      } else if (player.driftCharge >= 0.58) {
        els.driftMeterLabel.textContent = '💨 DRIFT BOOST READY';
      } else {
        els.driftMeterLabel.textContent = '💨 DRIFTING...';
      }
    } else {
      els.driftMeter.classList.add('hidden');
    }
  }

  function checkCarOverlap(ax, ay, bx, by, xThresh, yThresh) {
    return Math.abs(ax - bx) < xThresh && Math.abs(ay - by) < yThresh;
  }

  function triggerBusted() {
    if (state !== 'chase') return;
    state = 'busted';
    bustedTimer = 0;
    screenShake = 18;
    els.turnWarning.classList.add('hidden');
    els.driftMeter.classList.add('hidden');
    window.HeistAudio.playBusted();
    window.HeistAudio.updateChaseLoop(0.016, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });

    const sx = roadXToScreen(player.roadX, player.worldY);
    const sy = worldYToScreen(player.worldY);
    spawnParticles(sx, sy, '#ef4444', 24, 240, 5);
    spawnParticles(sx, sy, '#3b82f6', 24, 240, 5);
    showBanner('BUSTED!', 'The police caught your getaway car!');

    if (runCoins > 0) {
      save.coins += runCoins;
      persistSave();
    }

    setTimeout(() => {
      if (state !== 'busted') return;
      hideBanner();
      const pct = Math.min(99, Math.max(0, Math.round((player.worldY / currentHeist.distance) * 100)));
      const remaining = Math.max(1, Math.round(currentHeist.distance - player.worldY));

      els.loseSubtitle.textContent = `Police intercepted your car before you reached ${currentHeist.destination}.`;
      els.loseHeistLabel.textContent = `Robbery #${currentHeist.id}: ${currentHeist.name}`;
      els.losePercentLabel.textContent = `${pct}% to ${currentHeist.destination}`;
      els.loseBarFill.style.width = pct + '%';
      els.loseRemainingText.textContent = `${remaining}m left to reach ${currentHeist.destination}`;
      els.loseTime.textContent = chaseTime.toFixed(1) + 's';
      els.loseCoins.textContent = `+${runCoins.toLocaleString()}`;
      els.loseTip.textContent = TIPS[Math.floor(Math.random() * TIPS.length)];

      showOverlay('lose');
    }, 950);
  }

  function triggerArrival() {
    if (state !== 'chase') return;
    state = 'arriving';
    arrivalTimer = 0;
    els.turnWarning.classList.add('hidden');
    els.driftMeter.classList.add('hidden');
    window.HeistAudio.playWin();
    window.HeistAudio.updateChaseLoop(0.016, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });
    showBanner('SAFEHOUSE REACHED!', `Pulling into ${currentHeist.destination} — Crew safe!`);

    crewMembers = CREW_PROFILES.map((profile, idx) => ({
      ...profile,
      idx,
      roadX: player.roadX,
      worldY: currentHeist.distance + 6,
      targetX: player.roadX + (idx - 1) * 0.34,
      targetY: currentHeist.distance + 12 + (idx % 2) * 2,
      bobPhase: idx * 2,
      state: 'celebrating',
    }));

    const px = roadXToScreen(player.roadX, player.worldY);
    const py = worldYToScreen(player.worldY);
    ['#22c55e', '#fde047', '#38bdf8', '#f97316'].forEach((col) => {
      spawnParticles(px, py, col, 16, 260, 5);
    });
  }

  function updateArriving(dt) {
    arrivalTimer += dt;
    player.speed = Math.max(0, player.speed - 28 * dt);
    player.worldY += player.speed * dt;
    player.roadX += (0 - player.roadX) * Math.min(1, dt * 3.5);
    player.angle *= 0.85;
    player.driftAmount = 0;
    cameraWorldY += (currentHeist.distance + 4 - cameraWorldY) * Math.min(1, dt * 4);

    policeCars.forEach((cop) => {
      cop.sirenPhase += dt * 10;
      const stopLine = currentHeist.distance - 14;
      if (cop.worldY < stopLine) {
        cop.speed = Math.max(0, cop.speed - 25 * dt);
        cop.worldY = Math.min(stopLine, cop.worldY + cop.speed * dt);
      }
    });

    if (arrivalTimer > 0.35) {
      crewMembers.forEach((m) => {
        m.bobPhase += dt * 14;
        m.roadX += (m.targetX - m.roadX) * Math.min(1, dt * 5);
        m.worldY += (m.targetY - m.worldY) * Math.min(1, dt * 5);
      });
    }

    if (Math.random() < 0.25) {
      spawnParticles(W * (0.25 + Math.random() * 0.5), H * (0.2 + Math.random() * 0.35), '#fde047', 6, 150, 4);
    }

    if (arrivalTimer >= 1.35) {
      openWinScreen();
    }
  }

  function updateBusted(dt) {
    bustedTimer += dt;
    player.speed = Math.max(0, player.speed - 40 * dt);
    player.worldY += player.speed * dt;
    policeCars.forEach((cop) => {
      cop.sirenPhase += dt * 16;
    });
  }

  function openWinScreen() {
    state = 'win';
    hideBanner();

    const heist = currentHeist;
    const heistPayout = heist.reward;
    const parTime = heist.distance / 32;
    const speedBonus = Math.max(25, Math.round(Math.max(0, (parTime - chaseTime + 8) * 10) + heist.difficulty * 25));
    const totalEarned = heistPayout + runCoins + speedBonus;

    save.coins += totalEarned;
    if (!save.cleared.includes(heist.id)) {
      save.cleared.push(heist.id);
    }
    persistSave();

    els.winTitle.textContent = `${heist.destination.toUpperCase()} REACHED!`;
    els.winSubtitle.textContent = `Robbery #${heist.id} (${heist.name}) complete — all 3 crew escaped the police!`;
    els.winHeistPayout.textContent = `+${heistPayout.toLocaleString()} coins`;
    els.winRoadCoins.textContent = `+${runCoins.toLocaleString()} coins`;
    els.winSpeedBonus.textContent = `+${speedBonus.toLocaleString()} coins`;
    els.winTime.textContent = chaseTime.toFixed(1) + 's';
    els.winTopSpeed.textContent = topSpeedMph + ' MPH';
    els.winCopsDodged.textContent = String(copsDodged);

    const nextHeist = HEISTS.find((h) => h.id === heist.id + 1);
    if (nextHeist) {
      els.btnNextHeist.classList.remove('hidden');
      els.btnNextHeist.textContent = `Next: #${nextHeist.id} ${nextHeist.name} →`;
    } else {
      els.btnNextHeist.classList.add('hidden');
    }

    showOverlay('win');

    const startBank = save.coins - totalEarned;
    const animStart = performance.now();
    const animDur = 900;
    function tickCoins(now) {
      const p = Math.min(1, (now - animStart) / animDur);
      const eased = 1 - Math.pow(1 - p, 3);
      const shownEarned = Math.round(totalEarned * eased);
      const shownBank = startBank + shownEarned;
      els.winTotalEarned.textContent = `+${shownEarned.toLocaleString()} coins`;
      els.winNewBank.textContent = `${shownBank.toLocaleString()} coins`;
      if (p < 1 && state === 'win') {
        requestAnimationFrame(tickCoins);
      }
    }
    requestAnimationFrame(tickCoins);
  }

  function updateHud() {
    if (!player) return;
    const heist = currentHeist;
    const distLeft = Math.max(0, Math.ceil(heist.distance - player.worldY));
    const playerPct = Math.max(0, Math.min(100, (player.worldY / heist.distance) * 100));

    let leadCopY = -30;
    policeCars.forEach((c) => {
      if (c.worldY > leadCopY) leadCopY = c.worldY;
    });
    const copPct = Math.max(0, Math.min(98, (leadCopY / heist.distance) * 100));

    els.hudSpeed.textContent = Math.round(player.speed * 2.55);
    els.hudNitroFill.style.width = `${Math.round((player.nitro / player.maxNitro) * 100)}%`;
    els.hudDestName.textContent = `→ ${heist.destination.toUpperCase()} (${distLeft}m)`;

    els.trackerFill.style.width = `${playerPct}%`;
    els.trackerPlayer.style.left = `${Math.max(4, Math.min(97, playerPct))}%`;
    els.trackerPolice.style.left = `${Math.max(2, Math.min(playerPct - 2, copPct))}%`;

    const gapMeters = Math.max(0, Math.round(player.worldY - leadCopY));
    if (state === 'pickup') {
      els.hudPoliceGap.textContent = 'POLICE DISPATCHED!';
      els.hudPoliceGap.classList.add('danger');
    } else if (gapMeters <= 22) {
      els.hudPoliceGap.textContent = `⚠ POLICE RIGHT BEHIND: ${gapMeters}m!`;
      els.hudPoliceGap.classList.add('danger');
    } else {
      els.hudPoliceGap.textContent = `POLICE: ${gapMeters}m BEHIND`;
      els.hudPoliceGap.classList.remove('danger');
    }
  }

  // ================= RENDERING =================
  function worldYToScreen(worldY) {
    const activeCamY = state === 'menu' ? menuScrollY : cameraWorldY;
    const playerScreenY = H * 0.60;
    return playerScreenY - (worldY - activeCamY) * PIXELS_PER_METER;
  }

  function drawCurvedRoadRibbon(theme) {
    const { roadWidth } = getRoadMetrics();
    const halfW = roadWidth * 0.5;
    const swWidth = 42;
    const activeCamY = state === 'menu' ? menuScrollY : cameraWorldY;

    // Slice the visible vertical range into smooth 2m curved quads!
    const stepM = 2;
    const minVisibleY = Math.floor((activeCamY - (H * 0.45) / PIXELS_PER_METER) / stepM) * stepM - 4;
    const maxVisibleY = Math.ceil((activeCamY + (H * 0.68) / PIXELS_PER_METER) / stepM) * stepM + 6;

    for (let y0 = minVisibleY; y0 < maxVisibleY; y0 += stepM) {
      const y1 = y0 + stepM;
      const sy0 = worldYToScreen(y0);
      const sy1 = worldYToScreen(y1);
      const cx0 = getRoadCenterScreenX(y0);
      const cx1 = getRoadCenterScreenX(y1);

      // Left & right sidewalks
      ctx.fillStyle = theme.sidewalk;
      fillQuad(cx0 - halfW - swWidth, sy0, cx0 - halfW, sy0, cx1 - halfW, sy1, cx1 - halfW - swWidth, sy1);
      fillQuad(cx0 + halfW, sy0, cx0 + halfW + swWidth, sy0, cx1 + halfW + swWidth, sy1, cx1 + halfW, sy1);

      // Road asphalt
      ctx.fillStyle = theme.road;
      fillQuad(cx0 - halfW, sy0, cx0 + halfW, sy0, cx1 + halfW, sy1, cx1 - halfW, sy1);

      // Racing red/white apex rumble strips on corners, gray curb on straights!
      const slope = sampleRoadSlope(y0);
      const isCorner = Math.abs(slope) > 2.0;
      const stripeToggle = Math.floor(y0 / 4) % 2 === 0;
      const curbCol = isCorner ? (stripeToggle ? '#ef4444' : '#f8fafc') : '#94a3b8';
      const curbW = isCorner ? 9 : 5;

      ctx.fillStyle = curbCol;
      fillQuad(cx0 - halfW - curbW, sy0, cx0 - halfW, sy0, cx1 - halfW, sy1, cx1 - halfW - curbW, sy1);
      fillQuad(cx0 + halfW, sy0, cx0 + halfW + curbW, sy0, cx1 + halfW + curbW, sy1, cx1 + halfW, sy1);

      // Double center yellow line
      ctx.fillStyle = theme.stripe;
      fillQuad(cx0 - 4, sy0, cx0 - 1.5, sy0, cx1 - 1.5, sy1, cx1 - 4, sy1);
      fillQuad(cx0 + 1.5, sy0, cx0 + 4, sy0, cx1 + 4, sy1, cx1 + 1.5, sy1);

      // Dashed lane dividers
      if (Math.floor(y0 / 4) % 2 === 0) {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.36)';
        const qW = halfW * 0.5;
        fillQuad(cx0 - qW - 2, sy0, cx0 - qW + 2, sy0, cx1 - qW + 2, sy1, cx1 - qW - 2, sy1);
        fillQuad(cx0 + qW - 2, sy0, cx0 + qW + 2, sy0, cx1 + qW + 2, sy1, cx1 + qW - 2, sy1);
      }

      // Corner chevron warning signs on the outside of sharp bends!
      if (isCorner && Math.abs(slope) > 3.2 && ((Math.floor(y0) % 14 + 14) % 14) === 0) {
        const outsideSide = slope > 0 ? -1 : 1; // outside of right turn is LEFT
        const signX = cx0 + outsideSide * (halfW + 22);
        drawCornerChevronSign(signX, sy0, slope > 0 ? 1 : -1);
      }

      // Streetlamps along sidewalks
      if (((Math.floor(y0) % 18 + 18) % 18) === 0) {
        drawStreetLamp(cx0 - halfW - 14, sy0);
        drawStreetLamp(cx0 + halfW + 14, sy0);
      }
    }
  }

  function fillQuad(x1, y1, x2, y2, x3, y3, x4, y4) {
    ctx.beginPath();
    ctx.moveTo(x1, y1 + 0.6);
    ctx.lineTo(x2, y2 + 0.6);
    ctx.lineTo(x3, y3 - 0.6);
    ctx.lineTo(x4, y4 - 0.6);
    ctx.closePath();
    ctx.fill();
  }

  function drawCornerChevronSign(x, y, dir) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.fillRect(-13, -10, 26, 20);
    ctx.strokeRect(-13, -10, 26, 20);

    // Chevron arrow pointing in curve direction
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-4 * dir, -5);
    ctx.lineTo(5 * dir, 0);
    ctx.lineTo(-4 * dir, 5);
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    const theme = currentHeist.theme;
    const { roadWidth } = getRoadMetrics();
    const halfW = roadWidth * 0.5;
    const swWidth = 42;

    ctx.save();
    if (screenShake > 0.2) {
      ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
    }

    // Ground fill
    ctx.fillStyle = theme.ground;
    ctx.fillRect(0, 0, W, H);

    // Draw the smoothly curving multi-lane road with rumble strips & chevrons!
    drawCurvedRoadRibbon(theme);

    if (state === 'menu') {
      ctx.fillStyle = theme.ambient;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
      return;
    }

    // Draw persistent drift tire skid marks glued to the curved asphalt
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < skidMarks.length; i++) {
      const s = skidMarks[i];
      const sy1 = worldYToScreen(s.y1);
      const sy2 = worldYToScreen(s.y2);
      if (sy1 < -30 && sy2 < -30) continue;
      if (sy1 > H + 30 && sy2 > H + 30) continue;
      ctx.strokeStyle = `rgba(9, 13, 22, ${s.alpha})`;
      ctx.beginPath();
      ctx.moveTo(roadXToScreen(s.x1, s.y1), sy1);
      ctx.lineTo(roadXToScreen(s.x2, s.y2), sy2);
      ctx.stroke();
    }

    // Draw city buildings aligned alongside the curving sidewalks
    sceneryBuildings.forEach((b) => {
      const sy = worldYToScreen(b.worldY);
      const bh = b.heightM * PIXELS_PER_METER;
      if (sy + bh < -80 || sy - bh > H + 80) return;

      const roadCenterX = getRoadCenterScreenX(b.worldY);
      const bx = b.side < 0 ? roadCenterX - halfW - swWidth - b.depthPx : roadCenterX + halfW + swWidth;
      ctx.fillStyle = b.color;
      ctx.fillRect(bx, sy - bh / 2, b.depthPx, bh);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, sy - bh / 2, b.depthPx, bh);

      if (b.litWindows) {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
        ctx.fillRect(bx + 12, sy - bh / 2 + 14, b.depthPx - 24, 9);
        ctx.fillRect(bx + 12, sy - bh / 2 + 36, b.depthPx - 24, 9);
      }
    });

    // Robbed location building at worldY = 2
    const robCenterX = getRoadCenterScreenX(2);
    drawRobberyBuilding(robCenterX + halfW + swWidth, worldYToScreen(2), currentHeist);

    // Safehouse Destination at worldY = heist.distance
    const safeCenterX = getRoadCenterScreenX(currentHeist.distance);
    drawSafehouseZone(safeCenterX - halfW, roadWidth, worldYToScreen(currentHeist.distance), currentHeist);

    // Boost pads
    boostPads.forEach((b) => {
      const sy = worldYToScreen(b.worldY);
      if (sy < -80 || sy > H + 80) return;
      drawBoostPad(roadXToScreen(b.roadX, b.worldY), sy, b.used, sampleRoadAngle(b.worldY));
    });

    // Obstacles
    obstacles.forEach((ob) => {
      const sy = worldYToScreen(ob.worldY);
      if (sy < -80 || sy > H + 80) return;
      drawObstacle(roadXToScreen(ob.roadX, ob.worldY), sy, ob, sampleRoadAngle(ob.worldY));
    });

    // Collectible coins
    roadCoins.forEach((c) => {
      if (c.collected) return;
      const sy = worldYToScreen(c.worldY);
      if (sy < -50 || sy > H + 50) return;
      drawCoin(roadXToScreen(c.roadX, c.worldY), sy, c.spin);
    });

    // Civilian traffic (tilted smoothly along the curve!)
    traffic.forEach((t) => {
      const sy = worldYToScreen(t.worldY);
      if (sy < -100 || sy > H + 100) return;
      const tAngle = sampleRoadAngle(t.worldY) + (t.speed < 0 ? Math.PI : 0);
      drawCar(roadXToScreen(t.roadX, t.worldY), sy, {
        width: t.width,
        height: t.height,
        color: t.color,
        stripe: null,
        angle: tAngle,
        headlights: true,
      });
    });

    // Police Cruisers
    policeCars.forEach((cop) => {
      const sx = roadXToScreen(cop.roadX, cop.worldY);
      const sy = worldYToScreen(cop.worldY);

      if (sy > H + 30) {
        drawOffscreenPoliceArrow(sx, cop.sirenPhase, Math.round(player.worldY - cop.worldY));
        return;
      }
      if (sy < -120) return;
      drawPoliceCar(sx, sy, cop);
    });

    // Player Getaway Car
    if (player) {
      const px = roadXToScreen(player.roadX, player.worldY);
      const py = worldYToScreen(player.worldY);
      const bounceScale = 1 + Math.sin(player.bounce * Math.PI) * 0.08;
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(bounceScale, bounceScale);
      drawCar(0, 0, {
        width: 38,
        height: 68,
        color: player.color,
        stripe: player.stripe,
        angle: player.angle,
        headlights: true,
        isPlayer: true,
        doorOpen: player.doorOpen,
        nitro: player.usingNitro || boostTimer > 0,
        crewCount: player.crewInside,
      });
      ctx.restore();
    }

    // Animated 3 Crew Members
    crewMembers.forEach((m) => {
      if (m.state === 'boarded' || m.state === 'waiting') return;
      drawCrewPerson(roadXToScreen(m.roadX, m.worldY), worldYToScreen(m.worldY), m);
    });

    // Overhead Police Helicopter Searchlight on Heists 6-8
    if (currentHeist.hasChopper && (state === 'chase' || state === 'busted')) {
      drawChopperSpotlight();
    }

    // Particles
    particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Floating texts
    floatingTexts.forEach((ft) => {
      const sx = roadXToScreen(ft.roadX, ft.worldY);
      const sy = worldYToScreen(ft.worldY);
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = '900 15px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, sx, sy);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sx, sy);
      ctx.restore();
    });

    // Ambient tint & close-police red/blue vignette
    ctx.fillStyle = theme.ambient;
    ctx.fillRect(0, 0, W, H);

    if (state === 'chase' || state === 'busted') {
      let minGap = 999;
      policeCars.forEach((c) => {
        const g = Math.abs(player.worldY - c.worldY);
        if (g < minGap) minGap = g;
      });
      if (minGap < 26 || state === 'busted') {
        const flashRed = Math.sin(globalTime * 16) > 0;
        const intensity = state === 'busted' ? 0.3 : (1 - minGap / 26) * 0.24;
        const grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.78);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, flashRed ? `rgba(239, 68, 68, ${intensity})` : `rgba(59, 130, 246, ${intensity})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }
    }

    ctx.restore();
  }

  // ================= DRAWING HELPERS =================
  function drawStreetLamp(x, y) {
    const grad = ctx.createRadialGradient(x, y, 2, x, y, 32);
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.24)');
    grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, 32, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRobberyBuilding(x, y, heist) {
    if (y < -260 || y > H + 260) return;
    const bw = 170;
    const bh = 160;

    ctx.save();
    ctx.fillStyle = heist.theme.buildingColor;
    ctx.fillRect(x, y - bh / 2, bw, bh);
    ctx.strokeStyle = heist.theme.buildingAccent;
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y - bh / 2, bw, bh);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 4, y - 22, 16, 44);

    const alarmPulse = Math.sin(globalTime * 15) * 0.5 + 0.5;
    const alarmGrad = ctx.createRadialGradient(x + 8, y, 4, x + 8, y, 75);
    alarmGrad.addColorStop(0, `rgba(239, 68, 68, ${0.45 * alarmPulse})`);
    alarmGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = alarmGrad;
    ctx.beginPath();
    ctx.arc(x + 8, y, 75, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#090d16';
    ctx.fillRect(x + 14, y - 34, bw - 24, 68);
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(heist.emoji, x + bw / 2 + 2, y - 6);
    ctx.font = '900 11px Inter, sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(heist.name.toUpperCase(), x + bw / 2 + 2, y + 14, bw - 32);
    ctx.fillStyle = alarmPulse > 0.5 ? '#ef4444' : '#fca5a5';
    ctx.fillText('🚨 ROBBERY SITE', x + bw / 2 + 2, y + 28, bw - 32);
    ctx.restore();
  }

  function drawSafehouseZone(roadLeft, roadWidth, y, heist) {
    if (y < -280 || y > H + 320) return;

    ctx.save();
    const zoneH = 110;
    const glow = ctx.createLinearGradient(0, y - zoneH, 0, y + 40);
    glow.addColorStop(0, 'rgba(34, 197, 94, 0.42)');
    glow.addColorStop(1, 'rgba(34, 197, 94, 0.05)');
    ctx.fillStyle = glow;
    ctx.fillRect(roadLeft, y - zoneH, roadWidth, zoneH + 40);

    const sq = 18;
    const cols = Math.ceil(roadWidth / sq);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#16a34a';
        ctx.fillRect(roadLeft + c * sq, y - r * sq, Math.min(sq, roadWidth - c * sq), sq);
      }
    }

    ctx.fillStyle = '#052e16';
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 4;
    const signW = roadWidth + 32;
    const signX = roadLeft - 16;
    const signY = y - 102;
    ctx.fillRect(signX, signY, signW, 52);
    ctx.strokeRect(signX, signY, signW, 52);

    ctx.font = '900 18px Inter, sans-serif';
    ctx.fillStyle = '#4ade80';
    ctx.textAlign = 'center';
    ctx.fillText(`${heist.destIcon}  SAFEHOUSE: ${heist.destination.toUpperCase()}  ${heist.destIcon}`, roadLeft + roadWidth / 2, signY + 24);
    ctx.font = '800 11px Inter, sans-serif';
    ctx.fillStyle = '#bbf7d0';
    ctx.fillText('DRIVE IN TO ESCAPE & CLAIM YOUR COINS!', roadLeft + roadWidth / 2, signY + 42);
    ctx.restore();
  }

  function drawBoostPad(x, y, used, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = used ? 0.35 : 0.95;
    for (let i = -1; i <= 1; i++) {
      const cy = i * 14;
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-16, cy + 7);
      ctx.lineTo(0, cy - 5);
      ctx.lineTo(16, cy + 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawObstacle(x, y, ob, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (ob.type === 'oil') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 15, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (ob.type === 'cone') {
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (ob.type === 'barricade') {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-34, -10, 68, 20);
      for (let i = -28; i < 28; i += 16) {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(i, -8, 8, 16);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(i + 8, -8, 8, 16);
      }
      const blink = Math.sin(globalTime * 12) > 0;
      ctx.fillStyle = blink ? '#fbbf24' : '#78350f';
      ctx.beginPath();
      ctx.arc(0, -12, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCoin(x, y, spin) {
    const scaleX = Math.max(0.25, Math.abs(Math.cos(spin)));
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(scaleX, 1);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#78350f';
    ctx.font = '900 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 1);
    ctx.restore();
  }

  function drawCar(x, y, opts) {
    const { width, height, color, stripe, angle, headlights, isPlayer, doorOpen, nitro, crewCount } = opts;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle || 0);

    if (headlights) {
      const beam = ctx.createLinearGradient(0, -height / 2, 0, -height / 2 - 95);
      beam.addColorStop(0, 'rgba(254, 249, 195, 0.32)');
      beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(-width * 0.42, -height / 2);
      ctx.lineTo(-width * 0.95, -height / 2 - 95);
      ctx.lineTo(width * 0.95, -height / 2 - 95);
      ctx.lineTo(width * 0.42, -height / 2);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    roundRect(ctx, -width / 2 + 4, -height / 2 + 5, width, height, 9);
    ctx.fill();

    if (doorOpen > 0.05) {
      ctx.save();
      ctx.translate(width / 2, -4);
      ctx.rotate(-0.85 * doorOpen);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 5, 22);
      ctx.restore();
    }

    ctx.fillStyle = '#090d16';
    ctx.fillRect(-width / 2 - 3, -height * 0.34, 4, 14);
    ctx.fillRect(width / 2 - 1, -height * 0.34, 4, 14);
    ctx.fillRect(-width / 2 - 3, height * 0.16, 4, 14);
    ctx.fillRect(width / 2 - 1, height * 0.16, 4, 14);

    ctx.fillStyle = color;
    roundRect(ctx, -width / 2, -height / 2, width, height, 9);
    ctx.fill();

    if (stripe) {
      ctx.fillStyle = stripe;
      ctx.fillRect(-4, -height / 2 + 2, 8, height - 4);
    }

    ctx.fillStyle = '#0f172a';
    roundRect(ctx, -width * 0.38, -height * 0.24, width * 0.76, height * 0.22, 4);
    ctx.fill();
    roundRect(ctx, -width * 0.35, height * 0.12, width * 0.7, height * 0.16, 4);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, -width * 0.34, -height * 0.02, width * 0.68, height * 0.16, 3);
    ctx.fill();

    if (isPlayer && crewCount > 0) {
      for (let i = 0; i < crewCount; i++) {
        ctx.fillStyle = CREW_PROFILES[i].color;
        ctx.beginPath();
        ctx.arc(-8 + i * 8, 3, 3.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-width * 0.4, height / 2 - 4, 9, 4);
    ctx.fillRect(width * 0.4 - 9, height / 2 - 4, 9, 4);

    if (nitro) {
      const flameLen = 16 + Math.random() * 14;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(-10, height / 2);
      ctx.lineTo(-6, height / 2 + flameLen);
      ctx.lineTo(-2, height / 2);
      ctx.moveTo(2, height / 2);
      ctx.lineTo(6, height / 2 + flameLen);
      ctx.lineTo(10, height / 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPoliceCar(x, y, cop) {
    const w = cop.isSwat ? 44 : 38;
    const h = cop.isSwat ? 78 : 68;
    const redOn = Math.sin(cop.sirenPhase) > 0;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(cop.angle || 0);

    const glowColor = redOn ? 'rgba(239, 68, 68, 0.34)' : 'rgba(59, 130, 246, 0.34)';
    const grad = ctx.createRadialGradient(0, -4, 4, 0, -4, 64);
    grad.addColorStop(0, glowColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -4, 64, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, -w / 2 + 4, -h / 2 + 5, w, h, 8);
    ctx.fill();

    ctx.fillStyle = cop.isSwat ? '#0f172a' : '#111827';
    roundRect(ctx, -w / 2, -h / 2, w, h, 8);
    ctx.fill();

    ctx.fillStyle = cop.isSwat ? '#334155' : '#f8fafc';
    ctx.fillRect(-w / 2 + 2, -h * 0.16, w - 4, h * 0.34);

    ctx.fillStyle = '#020617';
    roundRect(ctx, -w * 0.38, -h * 0.27, w * 0.76, h * 0.18, 3);
    ctx.fill();

    ctx.fillStyle = cop.isSwat ? '#f8fafc' : '#0f172a';
    ctx.font = '900 9px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cop.isSwat ? 'SWAT' : 'POLICE', 0, 10);

    ctx.fillStyle = redOn ? '#ff2a2a' : '#7f1d1d';
    ctx.fillRect(-w * 0.36, -6, w * 0.34, 7);
    ctx.fillStyle = !redOn ? '#3b82f6' : '#1e3a8a';
    ctx.fillRect(w * 0.02, -6, w * 0.34, 7);

    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-w * 0.38, -h / 2 - 3, w * 0.76, 4);

    ctx.restore();
  }

  function drawOffscreenPoliceArrow(x, sirenPhase, distM) {
    const redOn = Math.sin(sirenPhase) > 0;
    const clampedX = Math.max(40, Math.min(W - 40, x));
    const y = H - 30;
    ctx.save();
    ctx.translate(clampedX, y);
    ctx.fillStyle = redOn ? '#ef4444' : '#3b82f6';
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(-14, -4);
    ctx.lineTo(14, -4);
    ctx.closePath();
    ctx.fill();

    ctx.font = '900 11px Inter, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(`🚓 ${distM}m`, 0, -10);
    ctx.restore();
  }

  function drawCrewPerson(x, y, m) {
    const bob = Math.sin(m.bobPhase) * 3;
    ctx.save();
    ctx.translate(x, y + bob);

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = m.bagColor;
    ctx.beginPath();
    ctx.arc(8, 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#052e16';
    ctx.font = '900 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('$', 8, 5);

    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.arc(0, 2, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, -6, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(-4, -8, 8, 2.5);

    ctx.font = '800 10px Inter, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(m.name, 0, -16);
    ctx.restore();
  }

  function drawChopperSpotlight() {
    const px = roadXToScreen(player.roadX, player.worldY);
    const py = worldYToScreen(player.worldY);
    const sx = px + Math.cos(chopperAngle) * 75;
    const sy = py + Math.sin(chopperAngle * 1.3) * 55;

    ctx.save();
    const grad = ctx.createRadialGradient(sx, sy, 12, sx, sy, 92);
    grad.addColorStop(0, 'rgba(248, 250, 252, 0.32)');
    grad.addColorStop(0.65, 'rgba(248, 250, 252, 0.12)');
    grad.addColorStop(1, 'rgba(248, 250, 252, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  // ================= BUTTON WIRING =================
  document.getElementById('btn-open-garage').addEventListener('click', () => {
    window.HeistAudio.init();
    openGarage('menu');
  });
  document.getElementById('btn-close-garage').addEventListener('click', () => {
    if (garageReturnTo === 'win') showOverlay('win');
    else if (garageReturnTo === 'lose') showOverlay('lose');
    else openMenu();
  });

  els.btnNextHeist.addEventListener('click', () => {
    const next = HEISTS.find((h) => h.id === currentHeist.id + 1);
    if (next) startHeist(next);
  });
  document.getElementById('btn-win-garage').addEventListener('click', () => openGarage('win'));
  document.getElementById('btn-win-replay').addEventListener('click', () => startHeist(currentHeist));
  document.getElementById('btn-win-menu').addEventListener('click', openMenu);

  document.getElementById('btn-retry-heist').addEventListener('click', () => startHeist(currentHeist));
  document.getElementById('btn-lose-garage').addEventListener('click', () => openGarage('lose'));
  document.getElementById('btn-lose-menu').addEventListener('click', openMenu);

  document.getElementById('btn-resume').addEventListener('click', togglePause);
  document.getElementById('btn-pause-restart').addEventListener('click', () => startHeist(currentHeist));
  document.getElementById('btn-pause-menu').addEventListener('click', openMenu);

  els.btnPause.addEventListener('click', togglePause);
  els.btnMute.addEventListener('click', handleToggleMute);
  els.btnMenuSound.addEventListener('click', handleToggleMute);
  els.btnMusic.addEventListener('click', handleToggleMusic);

  // ================= MAIN LOOP =================
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  updateSoundButtons();
  openMenu();
  requestAnimationFrame(loop);
})();
