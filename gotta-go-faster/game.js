// Gotta Go Faster 3D — Three.js 3D Open-City Heist, 90° Corners & Drift Getaway
(function () {
  'use strict';

  const STORAGE_KEY = 'gotta_go_faster_save_v1';

  // City Grid Geometry (world physics in px; 3D world scaled by 1/SCALE = 0.1 -> 10px = 1 meter)
  const ROAD_W = 196;
  const BLOCK_W = 304;
  const STRIDE = ROAD_W + BLOCK_W; // 500 px = 50 m between intersections
  const PIXELS_PER_METER = 10;
  const S = 1 / PIXELS_PER_METER; // px -> 3D world meters

  // ================= 8 SCALING ROBBERIES ACROSS 8 DISTINCT CITIES =================
  const HEISTS = [
    {
      id: 1,
      name: 'Corner Donut & Deli',
      emoji: '🍩',
      cityType: 'suburbs',
      cityName: 'Sunny Maple Suburbs',
      cityIcon: '🏘️',
      destination: 'Alley Garage',
      destIcon: '🏚️',
      difficulty: 1,
      diffLabel: 'EASY',
      diffClass: 'diff-easy',
      gridCols: 2,
      gridRows: 4,
      safehouseOffset: { col: 1, row: -3 },
      reward: 150,
      policeCount: 1,
      policeSpeed: 245,
      policeTurnRate: 2.2,
      trafficCount: 6,
      roadblockCount: 0,
      hasChopper: false,
      hasSwat: false,
      theme: {
        weather: 'clear',
        sky: 0x60a5fa,
        fog: 0x93c5fd,
        fogDensity: 0.0024,
        ground: '#2d5a36',
        sidewalk: '#cbd5e1',
        road: '#334155',
        buildingColor: '#d97706',
        buildingAccent: '#fef08a',
        stripe: '#facc15',
        sunColor: 0xfffbeb,
        sunIntensity: 1.5,
        hemiColor: 0xe0f2fe,
        hemiIntensity: 1.15,
        reflStrength: 0.14,
        lampColor: 0xfef3c7,
        lampConeOpacity: 0.03,
        minH: 6,
        maxH: 12,
        blockPalette: [0xe7e5e4, 0xfef3c7, 0xfecaca, 0xdbeafe, 0xd1fae5, 0xfde68a],
      },
    },
    {
      id: 2,
      name: 'Quick-Mart Gas Station',
      emoji: '⛽',
      cityType: 'sunset',
      cityName: 'Sunset Palm Strip',
      cityIcon: '🌴',
      destination: 'Rail Yard',
      destIcon: '🚂',
      difficulty: 2,
      diffLabel: 'EASY+',
      diffClass: 'diff-easy',
      gridCols: 3,
      gridRows: 5,
      safehouseOffset: { col: -2, row: -4 },
      reward: 250,
      policeCount: 2,
      policeSpeed: 285,
      policeTurnRate: 2.5,
      trafficCount: 9,
      roadblockCount: 2,
      hasChopper: false,
      hasSwat: false,
      theme: {
        weather: 'clear',
        sky: 0x9a3412,
        fog: 0x7c2d12,
        fogDensity: 0.0036,
        ground: '#451a03',
        sidewalk: '#d6b48c',
        road: '#27232c',
        buildingColor: '#ef4444',
        buildingAccent: '#f472b6',
        stripe: '#fb923c',
        sunColor: 0xfdba74,
        sunIntensity: 1.35,
        hemiColor: 0xfed7aa,
        hemiIntensity: 0.95,
        reflStrength: 0.28,
        lampColor: 0xf472b6,
        lampConeOpacity: 0.12,
        minH: 9,
        maxH: 19,
        blockPalette: [0xfed7aa, 0xfecdd3, 0xfde68a, 0xfdba74, 0xe9d5ff, 0xf5d0fe],
      },
    },
    {
      id: 3,
      name: 'Pawn & Gold Shop',
      emoji: '👑',
      cityType: 'industrial',
      cityName: 'Rustbelt Harbor',
      cityIcon: '🏭',
      destination: 'River Docks',
      destIcon: '⚓',
      difficulty: 3,
      diffLabel: 'MEDIUM',
      diffClass: 'diff-med',
      gridCols: 4,
      gridRows: 7,
      safehouseOffset: { col: 3, row: -6 },
      reward: 400,
      policeCount: 2,
      policeSpeed: 330,
      policeTurnRate: 2.85,
      trafficCount: 16,
      roadblockCount: 4,
      hasChopper: false,
      hasSwat: false,
      theme: {
        weather: 'drizzle',
        sky: 0x262220,
        fog: 0x211d1a,
        fogDensity: 0.0046,
        ground: '#1c1917',
        sidewalk: '#57534e',
        road: '#1c1917',
        buildingColor: '#ca8a04',
        buildingAccent: '#fde047',
        stripe: '#f59e0b',
        sunColor: 0xfcd34d,
        sunIntensity: 0.95,
        hemiColor: 0xd6d3d1,
        hemiIntensity: 0.78,
        reflStrength: 0.78,
        lampColor: 0xf59e0b,
        lampConeOpacity: 0.14,
        minH: 11,
        maxH: 26,
        blockPalette: [0x9a3412, 0x7c2d12, 0x78350f, 0x57534e, 0x44403c, 0x854d0e],
      },
    },
    {
      id: 4,
      name: 'Downtown Jewelry Vault',
      emoji: '💎',
      cityType: 'midtown',
      cityName: 'Rainy Glass Midtown',
      cityIcon: '🏙️',
      destination: 'Subway Tunnel',
      destIcon: '🚇',
      difficulty: 4,
      diffLabel: 'MEDIUM+',
      diffClass: 'diff-med',
      gridCols: 6,
      gridRows: 10,
      safehouseOffset: { col: -5, row: -9 },
      reward: 650,
      policeCount: 3,
      policeSpeed: 380,
      policeTurnRate: 3.25,
      trafficCount: 26,
      roadblockCount: 8,
      hasChopper: false,
      hasSwat: false,
      theme: {
        weather: 'rain',
        sky: 0x0f172a,
        fog: 0x0d1526,
        fogDensity: 0.0046,
        ground: '#111a2b',
        sidewalk: '#64748b',
        road: '#111827',
        buildingColor: '#0284c7',
        buildingAccent: '#7dd3fc',
        stripe: '#38bdf8',
        sunColor: 0xbae6fd,
        sunIntensity: 1.0,
        hemiColor: 0x93c5fd,
        hemiIntensity: 0.85,
        reflStrength: 1.0,
        lampColor: 0xfef08a,
        lampConeOpacity: 0.12,
        minH: 18,
        maxH: 44,
        blockPalette: [0x475569, 0x334155, 0x3b4d6b, 0x1e3a5f, 0x52525b, 0x374151],
      },
    },
    {
      id: 5,
      name: 'Neon Arcade & Casino',
      emoji: '🎰',
      cityType: 'cyber',
      cityName: 'Neo-Tokyo Cyber',
      cityIcon: '🌆',
      destination: 'Old Warehouse',
      destIcon: '🏭',
      difficulty: 5,
      diffLabel: 'HARD',
      diffClass: 'diff-hard',
      gridCols: 8,
      gridRows: 13,
      safehouseOffset: { col: 7, row: -12 },
      reward: 950,
      policeCount: 3,
      policeSpeed: 430,
      policeTurnRate: 3.6,
      trafficCount: 38,
      roadblockCount: 12,
      hasChopper: false,
      hasSwat: true,
      theme: {
        weather: 'rain',
        rainColor: 0xf0abfc,
        sky: 0x1a0830,
        fog: 0x160728,
        fogDensity: 0.0048,
        ground: '#1b0f2e',
        sidewalk: '#4c1d95',
        road: '#110c1c',
        buildingColor: '#c026d3',
        buildingAccent: '#f0abfc',
        stripe: '#22d3ee',
        sunColor: 0xf5d0fe,
        sunIntensity: 1.0,
        hemiColor: 0xd8b4fe,
        hemiIntensity: 0.9,
        reflStrength: 1.0,
        lampColor: 0x22d3ee,
        lampConeOpacity: 0.14,
        minH: 20,
        maxH: 48,
        blockPalette: [0x312e81, 0x4c1d95, 0x1e1b4b, 0x3b0764, 0x1e293b, 0x581c87],
      },
    },
    {
      id: 6,
      name: 'Grand Art Museum',
      emoji: '🖼️',
      cityType: 'europe',
      cityName: 'Old European Quarter',
      cityIcon: '🏛️',
      destination: 'Harbor Ferry',
      destIcon: '⛴️',
      difficulty: 6,
      diffLabel: 'HARD+',
      diffClass: 'diff-hard',
      gridCols: 10,
      gridRows: 16,
      safehouseOffset: { col: -9, row: -15 },
      reward: 1350,
      policeCount: 4,
      policeSpeed: 480,
      policeTurnRate: 3.95,
      trafficCount: 52,
      roadblockCount: 18,
      hasChopper: true,
      hasSwat: true,
      theme: {
        weather: 'drizzle',
        sky: 0x102238,
        fog: 0x0e1f33,
        fogDensity: 0.0042,
        ground: '#102432',
        sidewalk: '#a8a29e',
        road: '#1e2430',
        buildingColor: '#e2e8f0',
        buildingAccent: '#fbbf24',
        stripe: '#fde047',
        sunColor: 0xfef3c7,
        sunIntensity: 1.05,
        hemiColor: 0xe2e8f0,
        hemiIntensity: 0.92,
        reflStrength: 0.72,
        lampColor: 0xfde68a,
        lampConeOpacity: 0.13,
        minH: 13,
        maxH: 23,
        blockPalette: [0xfef3c7, 0xfde68a, 0xe7e5e4, 0xf5d0a9, 0xd6d3d1, 0xfef9c3],
      },
    },
    {
      id: 7,
      name: 'Central City Bank',
      emoji: '🏦',
      cityType: 'winter',
      cityName: 'Alpine Winter City',
      cityIcon: '❄️',
      destination: 'Airstrip Hangar',
      destIcon: '✈️',
      difficulty: 7,
      diffLabel: 'VERY HARD',
      diffClass: 'diff-extreme',
      gridCols: 12,
      gridRows: 20,
      safehouseOffset: { col: 11, row: -19 },
      reward: 1900,
      policeCount: 4,
      policeSpeed: 530,
      policeTurnRate: 4.25,
      trafficCount: 68,
      roadblockCount: 26,
      hasChopper: true,
      hasSwat: true,
      theme: {
        weather: 'snow',
        sky: 0x132640,
        fog: 0x183252,
        fogDensity: 0.0042,
        ground: '#cbd5e1',
        sidewalk: '#e2e8f0',
        road: '#1e293b',
        buildingColor: '#0ea5e9',
        buildingAccent: '#e0f2fe',
        stripe: '#38bdf8',
        sunColor: 0xe0f2fe,
        sunIntensity: 1.25,
        hemiColor: 0xbae6fd,
        hemiIntensity: 1.05,
        reflStrength: 0.65,
        lampColor: 0xe0f2fe,
        lampConeOpacity: 0.12,
        minH: 14,
        maxH: 36,
        blockPalette: [0xcbd5e1, 0x94a3b8, 0x64748b, 0xbfdbfe, 0xe2e8f0, 0x475569],
      },
    },
    {
      id: 8,
      name: 'Federal Gold Reserve',
      emoji: '🏛️',
      cityType: 'citadel',
      cityName: 'Capital Citadel',
      cityIcon: '🦅',
      destination: 'Secret Helipad',
      destIcon: '🚁',
      difficulty: 8,
      diffLabel: 'EXTREME',
      diffClass: 'diff-extreme',
      gridCols: 15,
      gridRows: 25,
      safehouseOffset: { col: -14, row: -24 },
      reward: 3000,
      policeCount: 5,
      policeSpeed: 580,
      policeTurnRate: 4.55,
      trafficCount: 88,
      roadblockCount: 36,
      hasChopper: true,
      hasSwat: true,
      theme: {
        weather: 'storm',
        rainColor: 0xfde68a,
        sky: 0x1d0710,
        fog: 0x1c0811,
        fogDensity: 0.0046,
        ground: '#1a0f14',
        sidewalk: '#44403c',
        road: '#0c0a0f',
        buildingColor: '#f59e0b',
        buildingAccent: '#fef08a',
        stripe: '#facc15',
        sunColor: 0xfecaca,
        sunIntensity: 1.05,
        hemiColor: 0xfca5a5,
        hemiIntensity: 0.85,
        reflStrength: 1.0,
        lampColor: 0xfacc15,
        lampConeOpacity: 0.14,
        minH: 22,
        maxH: 60,
        blockPalette: [0x27272a, 0x3f3f46, 0x18181b, 0x451a03, 0x292524, 0x3f1d28],
      },
    },
  ];

  // ================= GARAGE CARS & UPGRADES =================
  const CARS = [
    {
      id: 'coupe',
      model: 'prius',
      name: 'Toyota Prius',
      desc: 'Stealthy hybrid V4 hatchback getaway. Quiet, nimble & blends right in.',
      cost: 0,
      color: '#cbd5e1',
      stripe: '#38bdf8',
      emoji: '🚙',
      speedBonus: 0,
      nitroBonus: 0,
      handlingBonus: 0,
    },
    {
      id: 'muscle',
      model: 'mustang',
      name: 'V8 Mustang GT',
      desc: 'Classic crimson pony car with rumbling V8 & smoky 90° drifts.',
      cost: 450,
      color: '#dc2626',
      stripe: '#fef9c3',
      emoji: '🐎',
      speedBonus: 48,
      nitroBonus: 18,
      handlingBonus: 0.16,
    },
    {
      id: 'rally',
      model: 'rally',
      name: 'WRX Rally Turbo',
      desc: 'Widebody WRC street weapon with turbo whistle, BOV flutter & razor grip.',
      cost: 1100,
      color: '#0284c7',
      stripe: '#facc15',
      emoji: '⚡',
      speedBonus: 92,
      nitroBonus: 36,
      handlingBonus: 0.36,
    },
    {
      id: 'supercar',
      model: 'f1',
      name: 'Apex F1 Racer',
      desc: 'Open-wheel Formula 1 monster with screaming 18,000 RPM V12 engine.',
      cost: 2400,
      color: '#f59e0b',
      stripe: '#ef4444',
      emoji: '🏎️',
      speedBonus: 145,
      nitroBonus: 55,
      handlingBonus: 0.55,
    },
  ];

  const UPGRADES = [
    {
      id: 'engine',
      name: 'Twin-Turbo Engine',
      desc: 'Higher straightaway top speed & launch acceleration.',
      maxLevel: 5,
      baseCost: 140,
      costStep: 170,
    },
    {
      id: 'nitro',
      name: 'Nitrous Oxide Tank',
      desc: 'Bigger nitro tank, faster refill & stronger drift boosts.',
      maxLevel: 5,
      baseCost: 120,
      costStep: 155,
    },
    {
      id: 'tires',
      name: 'Street Drift Tires',
      desc: 'Snappier 90° steering & cleaner high-speed handbrake drifts.',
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
    'Hold SHIFT while turning to handbrake-drift 90° corners!',
    'Follow the green 3D arrow above your car & the glowing sky beam!',
    'Watch the bottom-left minimap for red roadblocks & cops!',
    'Press C anytime to switch 3D camera angles!',
    'Release a clean drift for a DRIFT BOOST + bonus coins!',
  ];

  // ================= CUSTOM PAINT PALETTES =================
  const PAINT_BODY_SWATCHES = [
    { name: 'Crimson Red', hex: '#dc2626' },
    { name: 'Sunset Orange', hex: '#f97316' },
    { name: 'Solar Yellow', hex: '#facc15' },
    { name: 'Emerald Green', hex: '#10b981' },
    { name: 'Electric Cyan', hex: '#06b6d4' },
    { name: 'Cobalt Blue', hex: '#2563eb' },
    { name: 'Hyper Purple', hex: '#9333ea' },
    { name: 'Hot Magenta', hex: '#ec4899' },
    { name: 'Pearl White', hex: '#f8fafc' },
    { name: 'Liquid Silver', hex: '#cbd5e1' },
    { name: 'Graphite Gray', hex: '#475569' },
    { name: 'Stealth Black', hex: '#111827' },
  ];

  const PAINT_STRIPE_SWATCHES = [
    { name: 'Racing White', hex: '#ffffff' },
    { name: 'Champagne Gold', hex: '#facc15' },
    { name: 'Neon Cyan', hex: '#38bdf8' },
    { name: 'Viper Red', hex: '#ef4444' },
    { name: 'Acid Lime', hex: '#84cc16' },
    { name: 'Blaze Orange', hex: '#fb923c' },
    { name: 'Ultra Pink', hex: '#f472b6' },
    { name: 'Carbon Black', hex: '#0f172a' },
  ];

  // ================= PERSISTENT SAVE STATE =================
  function loadSave() {
    const defaults = {
      coins: 0,
      cleared: [],
      ownedCars: ['coupe'],
      selectedCar: 'coupe',
      upgrades: { engine: 0, nitro: 0, tires: 0 },
      carPaints: {},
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
        carPaints: parsed.carPaints && typeof parsed.carPaints === 'object' ? parsed.carPaints : {},
      };
    } catch {
      return defaults;
    }
  }

  let save = loadSave();
  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {}
  }

  function getEquippedCar() {
    return CARS.find((c) => c.id === save.selectedCar) || CARS[0];
  }

  function getCarPaint(car) {
    const custom = save.carPaints && save.carPaints[car.id];
    return {
      color: (custom && custom.color) || car.color,
      stripe: (custom && custom.stripe) || car.stripe,
      finish: (custom && custom.finish) || 'gloss',
    };
  }

  function getPlayerStats() {
    const car = getEquippedCar();
    const eng = save.upgrades.engine || 0;
    const nit = save.upgrades.nitro || 0;
    const tir = save.upgrades.tires || 0;

    return {
      maxSpeed: 475 + car.speedBonus + eng * 28,
      nitroBonusSpeed: 185 + nit * 22,
      accel: 540 + eng * 38 + car.speedBonus * 1.1,
      brakeForce: 680,
      reverseSpeed: 195,
      turnRate: 3.15 + car.handlingBonus + tir * 0.14,
      driftTurnRate: 4.35 + car.handlingBonus + tir * 0.16,
      normalGrip: 7.4 + tir * 0.35,
      driftGrip: 1.85 + tir * 0.08,
      maxNitro: 100 + car.nitroBonus + nit * 16,
      nitroRecharge: 9 + nit * 2.0,
      nitroDrain: 34,
    };
  }

  // ================= DOM REFERENCES =================
  const canvas = document.getElementById('game-canvas');
  const minimapCanvas = document.getElementById('minimap-canvas');
  const mmCtx = minimapCanvas.getContext('2d');
  const calloutLayer = document.getElementById('callout-layer');
  const policeVignette = document.getElementById('police-vignette');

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
    garage3dCanvas: document.getElementById('garage-3d-canvas'),
    paintCarName: document.getElementById('paint-car-name'),
    paintBodySwatches: document.getElementById('paint-body-swatches'),
    paintStripeSwatches: document.getElementById('paint-stripe-swatches'),
    paintBodyCustom: document.getElementById('paint-body-custom'),
    paintStripeCustom: document.getElementById('paint-stripe-custom'),
    paintFinishRow: document.getElementById('paint-finish-row'),
    btnPaintReset: document.getElementById('btn-paint-reset'),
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

    btnGfx: document.getElementById('btn-gfx'),
    btnCam: document.getElementById('btn-cam'),
    btnMusic: document.getElementById('btn-music'),
    btnMute: document.getElementById('btn-mute'),
    btnMenuSound: document.getElementById('btn-menu-sound'),
    btnPause: document.getElementById('btn-pause'),
  };

  // ================= INPUT HANDLING =================
  const keys = { left: false, right: false, up: false, down: false, drift: false, nitro: false };
  let cameraMode = 0; // 0: 3D Chase, 1: Low Action, 2: High 3D Overhead

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) e.preventDefault();
    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;
    if (code === 'ArrowUp' || code === 'KeyW') keys.up = true;
    if (code === 'ArrowDown' || code === 'KeyS') keys.down = true;
    if (code === 'ShiftLeft' || code === 'ShiftRight') keys.drift = true;
    if (code === 'Space') {
      if (!e.repeat && !els.loseOverlay.classList.contains('hidden')) {
        startHeist(currentHeist);
        return;
      }
      keys.nitro = true;
    }

    if (code === 'KeyG') toggleGraphicsMode();
    if (code === 'KeyC') cycleCamera();
    if (code === 'KeyP' || code === 'Escape') {
      if (state === 'chase' || state === 'pickup' || state === 'paused') togglePause();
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

  document.querySelectorAll('.touch-btn').forEach((btn) => {
    const ctrl = btn.dataset.control;
    const setCtrl = (val) => {
      if (ctrl === 'left') keys.left = val;
      if (ctrl === 'right') keys.right = val;
      if (ctrl === 'up') keys.up = val;
      if (ctrl === 'drift') keys.drift = val;
      if (ctrl === 'nitro') keys.nitro = val;
      btn.classList.toggle('active', val);
    };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      window.HeistAudio.init();
      setCtrl(true);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, () => setCtrl(false)));
  });

  function cycleCamera() {
    cameraMode = (cameraMode + 1) % 3;
    const names = ['3D CHASE CAM', 'LOW ACTION CAM', 'HIGH 3D OVERHEAD'];
    if (state === 'chase') showBanner('CAMERA', names[cameraMode], 1300);
  }

  function toggleGraphicsMode() {
    const ultra = gfx.toggleUltraMode();
    if (els.btnGfx) {
      els.btnGfx.style.opacity = ultra ? '1' : '0.55';
      els.btnGfx.title = `Graphics Quality: ${ultra ? 'ULTRA (All 3D FX)' : 'HIGH (Fast)'} (G)`;
    }
    if (state === 'chase') showBanner('GRAPHICS', ultra ? 'ULTRA AAA FX ON' : 'HIGH PERFORMANCE MODE', 1400);
  }

  // ================= THREE.JS 3D RENDERER & AAA GRAPHICS ENGINE =================
  let W = window.innerWidth;
  let H = window.innerHeight;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H, false);
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x162033);
  scene.fog = new THREE.FogExp2(0x162033, 0.0045);

  const camera = new THREE.PerspectiveCamera(62, W / H, 0.5, 420);

  // Initialize AAA Graphics Pipeline (PBR, Instancing, Planar Reflections, Rain, Bloom, Volumetrics, Color Grading)
  const gfx = window.HeistGraphics.create(renderer, scene, camera);

  // Global lights
  const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x1e293b, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff5e0, 1.05);
  sunLight.position.set(80, 140, 60);
  scene.add(sunLight);

  // Dynamic gameplay point lights (headlights, closest police siren, robbery alarm)
  const playerHeadlight = new THREE.PointLight(0xfef9c3, 1.8, 38);
  scene.add(playerHeadlight);

  const policeSirenLight = new THREE.PointLight(0xef4444, 0, 42);
  scene.add(policeSirenLight);

  const robberyAlarmLight = new THREE.PointLight(0xef4444, 0, 44);
  scene.add(robberyAlarmLight);

  // Root group for disposable heist world meshes
  let worldGroup = new THREE.Group();
  scene.add(worldGroup);

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    gfx.onResize(W, H);
  }
  window.addEventListener('resize', resize);

  function build3DCompassArrow() {
    const g = new THREE.Group();
    const mat = gfx.pbrMat(0x4ade80, 0.2, 0.2, 0x22c55e, 2.4);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.28, 0.72), mat);
    shaft.position.set(-0.6, 0, 0);
    const head = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.9, 4), mat);
    head.rotation.z = -Math.PI / 2;
    head.position.set(1.1, 0, 0);
    g.add(shaft, head);
    return g;
  }

  // ================= 2D OPEN CITY MAP & FULL-STREET ROADBLOCKS =================
  let city = {
    minCol: -2,
    maxCol: 2,
    minRow: -4,
    maxRow: 2,
    totalRouteDist: 2000,
    startX: 0,
    startY: 0,
    safehouse: { col: 1, row: -3, x: 500, y: -1500 },
    robberyBlock: { bx: 0, by: 0 },
    blocks: new Map(),
    blockedEdges: new Set(),
    roadblocks: [],
  };

  function nodeX(col) { return col * STRIDE; }
  function nodeY(row) { return row * STRIDE; }

  function edgeKey(c1, r1, c2, r2) {
    if (c1 < c2 || (c1 === c2 && r1 < r2)) return `${c1},${r1}|${c2},${r2}`;
    return `${c2},${r2}|${c1},${r1}`;
  }

  function buildCityForHeist(heist) {
    let seed = heist.id * 7919 + 104729;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    const minCol = -heist.gridCols;
    const maxCol = heist.gridCols;
    const minRow = -heist.gridRows;
    const maxRow = 2;

    const safeCol = heist.safehouseOffset.col;
    const safeRow = heist.safehouseOffset.row;
    const safeX = nodeX(safeCol);
    const safeY = nodeY(safeRow);

    const blockPalette = heist.theme.blockPalette || [0x475569, 0x334155, 0x52525b, 0x3f3f46, 0x3b4d6b, 0x4c4a75, 0x374151];
    const minH = heist.theme.minH || 10;
    const maxH = heist.theme.maxH || 28;
    const cityType = heist.cityType || 'midtown';
    const archetypePools = {
      suburbs:    ['cluster', 'cluster', 'cluster', 'lshape', 'lshape', 'park', 'stepped', 'cluster'],
      sunset:     ['cluster', 'lshape', 'cylinder', 'stepped', 'twin', 'cluster', 'park', 'wedge'],
      industrial: ['cluster', 'lshape', 'cylinder', 'stepped', 'twin', 'cluster', 'lshape', 'octagon'],
      midtown:    ['stepped', 'cylinder', 'twin', 'wedge', 'octagon', 'lshape', 'cluster', 'park'],
      cyber:      ['twin', 'wedge', 'cylinder', 'stepped', 'octagon', 'lshape', 'twin', 'cluster'],
      europe:     ['lshape', 'cluster', 'cylinder', 'octagon', 'lshape', 'cluster', 'park', 'stepped'],
      winter:     ['cluster', 'lshape', 'stepped', 'octagon', 'twin', 'cluster', 'park', 'wedge'],
      citadel:    ['stepped', 'twin', 'octagon', 'cylinder', 'wedge', 'stepped', 'lshape', 'park'],
    };
    const archPool = archetypePools[cityType] || archetypePools.midtown;
    const blocks = new Map();
    for (let bx = minCol; bx < maxCol; bx++) {
      for (let by = minRow; by < maxRow; by++) {
        const isRobbery = bx === 0 && by === 0;
        const height = isRobbery ? 13 : minH + rand() * (maxH - minH);
        const archetype = isRobbery ? 'robbery' : archPool[Math.floor(rand() * archPool.length)];
        blocks.set(`${bx},${by}`, {
          bx,
          by,
          isRobbery,
          height,
          archetype,
          rot: Math.floor(rand() * 4),
          colorHex: blockPalette[Math.floor(rand() * blockPalette.length)],
          altColorHex: blockPalette[Math.floor(rand() * blockPalette.length)],
          pad: 2.0 + rand() * 1.4,
          subSeed: rand(),
        });
      }
    }

    // Full-street roadblocks breaking up straightaways & "L" corridors (zero dead ends, 100% reachable!)
    const blockedEdges = new Set();
    const roadblocks = [];
    const dirs4 = [[0, -1], [1, 0], [-1, 0], [0, 1]];

    function openDegree(c, r) {
      let deg = 0;
      for (let d = 0; d < 4; d++) {
        const nc = c + dirs4[d][0], nr = r + dirs4[d][1];
        if (nc < minCol || nc > maxCol || nr < minRow || nr > maxRow) continue;
        if (!blockedEdges.has(edgeKey(c, r, nc, nr))) deg++;
      }
      return deg;
    }

    function canReachSafehouse() {
      const q = [{ col: 0, row: 0 }];
      let qi = 0;
      const seen = new Set(['0,0']);
      while (qi < q.length) {
        const cur = q[qi++];
        if (cur.col === safeCol && cur.row === safeRow) return true;
        for (let d = 0; d < 4; d++) {
          const nc = cur.col + dirs4[d][0], nr = cur.row + dirs4[d][1];
          if (nc < minCol || nc > maxCol || nr < minRow || nr > maxRow) continue;
          if (blockedEdges.has(edgeKey(cur.col, cur.row, nc, nr))) continue;
          const k = `${nc},${nr}`;
          if (!seen.has(k)) {
            seen.add(k);
            q.push({ col: nc, row: nr });
          }
        }
      }
      return false;
    }

    function tryBlock(c1, r1, c2, r2) {
      if (c1 < minCol || c1 > maxCol || c2 < minCol || c2 > maxCol) return false;
      if (r1 < minRow || r1 > maxRow || r2 < minRow || r2 > maxRow) return false;
      if (c1 === 0 && c2 === 0 && Math.max(r1, r2) >= 1) return false;
      // Keep the north mouth of the safehouse clear for the 3D getaway tunnel / garage / ferry / hangar!
      if (c1 === safeCol && c2 === safeCol && Math.min(r1, r2) === safeRow - 1 && Math.max(r1, r2) === safeRow) return false;
      const key = edgeKey(c1, r1, c2, r2);
      if (blockedEdges.has(key)) return false;
      if (openDegree(c1, r1) <= 2 || openDegree(c2, r2) <= 2) return false;

      blockedEdges.add(key);
      if (!canReachSafehouse()) {
        blockedEdges.delete(key);
        return false;
      }

      const isVerticalStreet = c1 === c2;
      const cx = isVerticalStreet ? nodeX(c1) : (nodeX(c1) + nodeX(c2)) * 0.5;
      const cy = isVerticalStreet ? (nodeY(r1) + nodeY(r2)) * 0.5 : nodeY(r1);
      roadblocks.push({
        c1, r1, c2, r2,
        x: cx,
        y: cy,
        horizontalBar: isVerticalStreet,
        halfW: isVerticalStreet ? ROAD_W * 0.5 : 16,
        halfH: isVerticalStreet ? 16 : ROAD_W * 0.5,
      });
      return true;
    }

    // Break up "L" corridors
    for (let r = 0; r > minRow; r -= 2) tryBlock(0, r, 0, r - 1);
    const horizStep = safeCol >= 0 ? 1 : -1;
    for (let c = 0; Math.abs(c) < Math.abs(safeCol); c += horizStep * 2) tryBlock(c, 0, c + horizStep, 0);
    for (let r = 0; r > minRow + 1; r -= 2) {
      if (r !== safeRow && r - 1 !== safeRow) tryBlock(safeCol, r, safeCol, r - 1);
    }
    for (let c = minCol + 1; c < maxCol - 1; c += 2) {
      if (c !== safeCol && c + 1 !== safeCol) tryBlock(c, safeRow, c + 1, safeRow);
    }

    const targetBlocks = [0, 3, 6, 14, 28, 46, 70, 100, 145][heist.id] || 14;
    let attempts = 0;
    while (roadblocks.length < targetBlocks && attempts < targetBlocks * 10) {
      attempts++;
      const c = minCol + Math.floor(rand() * (maxCol - minCol + 1));
      const r = minRow + Math.floor(rand() * (maxRow - minRow));
      if (rand() < 0.5) tryBlock(c, r, c, r + 1);
      else tryBlock(c, r, c + 1, r);
    }

    const manhattanBlocks = Math.abs(safeCol) + Math.abs(safeRow - 1);
    city = {
      minCol,
      maxCol,
      minRow,
      maxRow,
      totalRouteDist: manhattanBlocks * STRIDE,
      startX: 46,
      startY: STRIDE * 0.5,
      safehouse: { col: safeCol, row: safeRow, x: safeX, y: safeY },
      robberyBlock: { bx: 0, by: 0 },
      blocks,
      blockedEdges,
      roadblocks,
    };
  }

  // ================= BUILD 3D CITY SCENE FOR CURRENT HEIST =================
  let safehouse3D = null;
  let compassArrow3D = null;
  let chopper3D = null;
  let roadblockStrobes = [];
  let coinMeshes = [];
  let boostMeshes = [];
  let skidPool = [];
  let skidPoolIdx = 0;
  let particlePool = [];
  let groundObjectsToHide = [];

  // Recover gracefully if the browser ever suspends WebGL GPU context
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  }, false);
  canvas.addEventListener('webglcontextrestored', () => {
    if (currentHeist && city) build3DWorld(currentHeist);
  }, false);

  let bustedTimeoutId = null;

  function clearWorldGroup() {
    // Properly dispose all non-shared WebGL geometries & materials so retries never leak GPU VRAM!
    const disposedGeos = new Set();
    const disposedMats = new Set();
    worldGroup.traverse((obj) => {
      if (obj.geometry && (!obj.geometry.userData || !obj.geometry.userData.shared) && !disposedGeos.has(obj.geometry)) {
        disposedGeos.add(obj.geometry);
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((mat) => {
          if (mat && (!mat.userData || !mat.userData.shared) && !disposedMats.has(mat)) {
            disposedMats.add(mat);
            mat.dispose();
          }
        });
      }
    });
    while (worldGroup.children.length > 0) {
      worldGroup.remove(worldGroup.children[0]);
    }
    roadblockStrobes = [];
    coinMeshes = [];
    boostMeshes = [];
    skidPool = [];
    skidPoolIdx = 0;
    particlePool = [];
    groundObjectsToHide = [];
    safehouse3D = null;
    compassArrow3D = null;
    chopper3D = null;
  }

  function build3DWorld(heist) {
    clearWorldGroup();

    const theme = heist.theme;
    const cityType = heist.cityType || 'midtown';
    scene.background = new THREE.Color(theme.sky);
    scene.fog = new THREE.FogExp2(theme.fog, theme.fogDensity);
    sunLight.color.setHex(theme.sunColor);
    sunLight.intensity = theme.sunIntensity || 1.05;
    hemiLight.color.setHex(theme.hemiColor || 0xcbd5e1);
    hemiLight.intensity = theme.hemiIntensity || 0.85;
    gfx.setWeather(theme.weather || 'rain', theme.rainColor);
    gfx.setColorGradeForHeist(heist);

    const tileCols = city.maxCol - city.minCol + 2;
    const tileRows = city.maxRow - city.minRow + 2;
    const tileSize = STRIDE * S; // 50m
    const centerX = (city.minCol + city.maxCol) * 0.5 * tileSize;
    const centerZ = (city.minRow + city.maxRow) * 0.5 * tileSize;

    // 1. PBR Road Plane (Albedo + Roughness Puddles/Dry/Snow + Bump) + Real-Time Planar Reflections!
    const roadPBR = gfx.createRoadPBRTextures(theme);
    roadPBR.map.repeat.set(tileCols, tileRows);
    roadPBR.roughnessMap.repeat.set(tileCols, tileRows);
    roadPBR.bumpMap.repeat.set(tileCols, tileRows);

    const groundGeo = new THREE.PlaneGeometry(tileCols * tileSize, tileRows * tileSize);
    const groundMat = new THREE.MeshStandardMaterial({
      map: roadPBR.map,
      roughnessMap: roadPBR.roughnessMap,
      bumpMap: roadPBR.bumpMap,
      bumpScale: 0.14,
      roughness: 0.92,
      metalness: 0.12,
      envMapIntensity: 1.1,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.set(centerX, 0, centerZ);
    worldGroup.add(groundMesh);

    // Real-time Planar Reflection Overlay Shader (scaled by city wetness: dry daytime vs mirror rainy night!)
    const reflPlane = gfx.createPlanarReflectionOverlay(
      tileCols * tileSize,
      tileRows * tileSize,
      centerX,
      centerZ,
      roadPBR.roughnessMap,
      tileCols,
      tileRows,
      theme.reflStrength !== undefined ? theme.reflStrength : 1.0
    );
    worldGroup.add(reflPlane);

    // 2. Instanced Weathering Decals (Manhole covers, oil slick stains, cracked asphalt at intersections!)
    const decalCoords = [];
    for (let col = city.minCol; col <= city.maxCol; col++) {
      for (let row = city.minRow; row <= city.maxRow; row++) {
        decalCoords.push({ x: nodeX(col) * S, z: nodeY(row) * S, rot: ((col * 17 + row * 31) % 6), scale: 6.4 });
      }
    }
    const decalGeo = new THREE.PlaneGeometry(1, 1);
    decalGeo.rotateX(-Math.PI / 2);
    const decalMat = new THREE.MeshStandardMaterial({
      map: gfx.decalTex,
      transparent: true,
      roughness: 0.4,
      metalness: 0.25,
      depthWrite: false,
    });
    const decalInst = new THREE.InstancedMesh(decalGeo, decalMat, decalCoords.length);
    const dummy = new THREE.Object3D();
    decalCoords.forEach((d, idx) => {
      dummy.position.set(d.x, 0.032, d.z);
      dummy.rotation.set(0, d.rot, 0);
      dummy.scale.set(d.scale, 1, d.scale);
      dummy.updateMatrix();
      decalInst.setMatrixAt(idx, dummy.matrix);
    });
    decalInst.instanceMatrix.needsUpdate = true;
    worldGroup.add(decalInst);
    groundObjectsToHide = [groundMesh, decalInst];

    // Outer perimeter PBR 3D barrier walls
    const minX = (city.minCol * STRIDE - ROAD_W / 2) * S;
    const maxX = (city.maxCol * STRIDE + ROAD_W / 2) * S;
    const minZ = (city.minRow * STRIDE - ROAD_W / 2) * S;
    const maxZ = (city.maxRow * STRIDE + ROAD_W / 2) * S;
    const wallMat = gfx.pbrMat(0x334155, 0.4, 0.65);
    const wallTopMat = gfx.pbrMat(0xef4444, 0.2, 0.2, 0xef4444, 2.2);
    [
      [(minX + maxX) / 2, minZ - 0.8, maxX - minX + 2, 1.6],
      [(minX + maxX) / 2, maxZ + 0.8, maxX - minX + 2, 1.6],
      [minX - 0.8, (minZ + maxZ) / 2, 1.6, maxZ - minZ + 2],
      [maxX + 0.8, (minZ + maxZ) / 2, 1.6, maxZ - minZ + 2],
    ].forEach(([wx, wz, ww, wd]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ww, 2.2, wd), wallMat);
      m.position.set(wx, 1.1, wz);
      worldGroup.add(m);
      const top = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.32, wd), wallTopMat);
      top.position.set(wx, 2.36, wz);
      worldGroup.add(top);
    });

    // 3. Multi-Architecture Procedural Instancing (8 Distinct Building Types per City: Clusters, Twin Skybridge Towers,
    //    Curved Glass Cylinders, Wedding-Cake Setbacks, L-Shaped Courtyards, Octagonal High-Rises, Slanted Wedges & City Parks!)
    const nonRobberyBlocks = [];
    city.blocks.forEach((b) => { if (!b.isRobbery) nonRobberyBlocks.push(b); });
    const count = nonRobberyBlocks.length;
    const tmpCol = new THREE.Color();

    const swGeo = new THREE.BoxGeometry(BLOCK_W * S, 0.38, BLOCK_W * S);
    const swMat = gfx.pbrMat(theme.sidewalk, 0.1, 0.84);
    const swInst = new THREE.InstancedMesh(swGeo, swMat, count);

    const cityBldPBR = gfx.createBuildingPBRTextures(cityType);
    const glassBldPBR = gfx.createBuildingPBRTextures(cityType === 'cyber' ? 'cyber' : cityType === 'citadel' ? 'citadel' : 'midtown');

    const bldMat = new THREE.MeshStandardMaterial({
      map: cityBldPBR.map,
      roughnessMap: cityBldPBR.roughnessMap,
      bumpMap: cityBldPBR.bumpMap,
      bumpScale: 0.25,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: cityBldPBR.emissiveMap,
      emissiveIntensity: cityType === 'suburbs' ? 0.45 : cityType === 'cyber' ? 2.15 : 1.55,
      roughness: cityType === 'midtown' || cityType === 'citadel' ? 0.45 : 0.72,
      metalness: cityType === 'midtown' || cityType === 'citadel' ? 0.55 : 0.22,
    });

    const glassTowerMat = new THREE.MeshStandardMaterial({
      map: glassBldPBR.map,
      roughnessMap: glassBldPBR.roughnessMap,
      bumpMap: glassBldPBR.bumpMap,
      bumpScale: 0.18,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: glassBldPBR.emissiveMap,
      emissiveIntensity: cityType === 'suburbs' ? 0.55 : 1.85,
      roughness: 0.22,
      metalness: 0.78,
    });

    const crownMat = gfx.pbrMat(theme.stripe, 0.2, 0.15, theme.stripe, cityType === 'cyber' ? 3.2 : 2.1);
    const billboardMat = gfx.pbrMat(0xf472b6, 0.2, 0.15, 0xec4899, 3.0);
    const spireMat = cityType === 'citadel'
      ? gfx.pbrMat(0xfacc15, 0.9, 0.18, 0xf59e0b, 1.4)
      : gfx.pbrMat(0xcbd5e1, 0.88, 0.22);
    const pitchMat = cityType === 'winter'
      ? gfx.pbrMat(0xf1f5f9, 0.08, 0.82)
      : cityType === 'europe'
        ? gfx.pbrMat(0x9a3412, 0.15, 0.82)
        : gfx.pbrMat(0x7c2d12, 0.12, 0.85);
    const domeMat = cityType === 'europe'
      ? gfx.pbrMat(0x2dd4bf, 0.58, 0.34)
      : cityType === 'citadel'
        ? gfx.pbrMat(0xfacc15, 0.88, 0.18)
        : gfx.pbrMat(0x38bdf8, 0.82, 0.16);
    const waterTankMat = gfx.pbrMat(0x78350f, 0.25, 0.8);
    const parkGroundMat = cityType === 'winter'
      ? gfx.pbrMat(0xe2e8f0, 0.1, 0.78)
      : cityType === 'sunset'
        ? gfx.pbrMat(0xd6b48c, 0.1, 0.85)
        : gfx.pbrMat(0x166534, 0.05, 0.9);
    const fountainMat = gfx.pbrMat(0x38bdf8, 0.4, 0.1, 0x0ea5e9, 2.2);
    const stoneTrimMat = gfx.pbrMat(0x94a3b8, 0.25, 0.72);

    // Reusable unit geometries for all 8 building archetypes
    const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const unitCylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
    const unitOctGeo = new THREE.CylinderGeometry(0.54, 0.54, 1, 8);
    const pitchRoofGeo = new THREE.ConeGeometry(0.76, 1, 4);
    pitchRoofGeo.rotateY(Math.PI / 4);
    const domeGeo = new THREE.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const spireGeo = new THREE.ConeGeometry(0.45, 9.5, 6);
    const waterTankGeo = new THREE.CylinderGeometry(2.1, 2.1, 3.6, 10);
    // Slanted modernist wedge roof prism (1x1x1 right-triangle wedge sloping from back +Y down to front!)
    const wedgeShape = new THREE.Shape();
    wedgeShape.moveTo(-0.5, -0.5);
    wedgeShape.lineTo(0.5, -0.5);
    wedgeShape.lineTo(-0.5, 0.5);
    wedgeShape.closePath();
    const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, { depth: 1, bevelEnabled: false });
    wedgeGeo.translate(0, 0, -0.5);

    const B = {
      boxPrimary: [],
      boxGlass: [],
      cylGlass: [],
      octTower: [],
      wedgeRoof: [],
      pitchRoof: [],
      domeRoof: [],
      crownNeon: [],
      billboard: [],
      spire: [],
      waterTank: [],
      parkPad: [],
      fountainBase: [],
      fountainWater: [],
      treeTrunk: [],
      treeTop: [],
      treeAccent: [],
    };
    const pushB = (key, x, y, z, sx, sy, sz, col = null, ry = 0) => {
      B[key].push({ x, y, z, sx, sy, sz, col, ry });
    };

    // Instanced Streetlamp Poles + Emissive Lamps + Volumetric Streetlamp Fog Cones!
    const propCount = count * 2;
    const lampHex = theme.lampColor || 0xfef08a;
    const poleGeo = new THREE.CylinderGeometry(0.16, 0.22, 8.2, 6);
    const poleMat = gfx.pbrMat(cityType === 'europe' ? 0x292524 : 0x1e293b, 0.85, 0.3);
    const lampBulbGeo = cityType === 'europe' ? new THREE.SphereGeometry(0.55, 8, 6) : new THREE.BoxGeometry(1.1, 0.28, 0.65);
    const lampBulbMat = gfx.pbrMat(lampHex, 0.1, 0.1, lampHex, cityType === 'suburbs' ? 0.6 : 3.4);
    const lampConeGeo = new THREE.ConeGeometry(4.4, 8.2, 10, 1, true);
    const lampConeMat = gfx.createVolumetricMaterial(lampHex, theme.lampConeOpacity !== undefined ? theme.lampConeOpacity : 0.11);

    const lampInst = new THREE.InstancedMesh(poleGeo, poleMat, propCount);
    const bulbInst = new THREE.InstancedMesh(lampBulbGeo, lampBulbMat, propCount);
    const coneInst = new THREE.InstancedMesh(lampConeGeo, lampConeMat, propCount);

    const addStreetFlora = (px, pz) => {
      if (cityType === 'suburbs' || cityType === 'europe' || cityType === 'midtown' || cityType === 'citadel') {
        pushB('treeTrunk', px, 2.3, pz, 1, 1, 1);
        pushB('treeTop', px, 5.5, pz, 1, 1, 1);
      } else if (cityType === 'sunset') {
        pushB('treeTrunk', px, 4.5, pz, 1, 1, 1);
        pushB('treeTop', px, 8.6, pz, 1, 1, 1);
        pushB('treeAccent', px, 9.6, pz, 1, 1, 1);
      } else if (cityType === 'winter') {
        pushB('treeTrunk', px, 1.5, pz, 1, 1, 1);
        pushB('treeTop', px, 5.2, pz, 1, 1, 1);
        pushB('treeAccent', px, 7.1, pz, 1, 1, 1);
      } else if (cityType === 'cyber') {
        pushB('treeTrunk', px, 2.9, pz, 1, 1, 1);
        pushB('treeTop', px, 5.2, pz, 1, 1, 1);
      } else if (cityType === 'industrial') {
        pushB('treeTrunk', px, 1.2, pz, 1, 1, 1);
        pushB('treeTop', px + 1.3, 1.2, pz, 1, 1, 1);
      }
    };

    nonRobberyBlocks.forEach((b, idx) => {
      const cx = (b.bx * STRIDE + ROAD_W / 2 + BLOCK_W / 2) * S;
      const cz = (b.by * STRIDE + ROAD_W / 2 + BLOCK_W / 2) * S;

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(cx, 0.19, cz);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      swInst.setMatrixAt(idx, dummy.matrix);

      const bw = BLOCK_W * S - b.pad * 2;
      const h = b.height;
      const baseY = 0.38;
      const arch = b.archetype || 'stepped';
      const rotY = (b.rot || 0) * (Math.PI / 2);
      const usePitched = cityType === 'suburbs' || cityType === 'winter';
      const useDomes = cityType === 'europe';

      if (arch === 'park') {
        // ===== OPEN CITY PARK / FOUNTAIN PLAZA BLOCK =====
        pushB('parkPad', cx, baseY + 0.12, cz, bw + 1.6, 0.24, bw + 1.6);
        pushB('fountainBase', cx, baseY + 0.9, cz, 7.8, 1.4, 7.8);
        pushB('fountainWater', cx, baseY + 2.0, cz, 5.6, 1.1, 5.6);
        pushB('fountainWater', cx, baseY + 3.4, cz, 2.2, 2.4, 2.2);
        const po = bw * 0.36;
        [[-po, -po], [po, -po], [-po, po], [po, po]].forEach(([dx, dz]) => addStreetFlora(cx + dx, cz + dz));
      } else if (arch === 'cluster') {
        // ===== MULTI-BUILDING CITY BLOCK (4 Distinct Smaller Buildings of Varied Heights & Colors!) =====
        const q = bw * 0.255;
        const subW = bw * 0.44;
        const specs = [
          [-q, -q, h * (0.72 + (b.subSeed * 0.28)), b.colorHex, 'boxPrimary'],
          [q, -q, h * (1.05 - (b.subSeed * 0.25)), b.altColorHex, b.subSeed > 0.5 ? 'boxGlass' : 'boxPrimary'],
          [-q, q, h * (0.85 + ((1 - b.subSeed) * 0.3)), b.altColorHex, 'boxPrimary'],
          [q, q, h * (0.64 + (b.subSeed * 0.32)), b.colorHex, b.subSeed < 0.4 ? 'boxGlass' : 'boxPrimary'],
        ];
        specs.forEach(([ox, oz, sh, col, bucket], si) => {
          const sx = subW * (si % 2 === 0 ? 1.0 : 0.9);
          const sz = subW * (si % 2 === 0 ? 0.92 : 1.02);
          pushB(bucket, cx + ox, baseY + sh * 0.5, cz + oz, sx, sh, sz, col);
          if (usePitched || (cityType === 'europe' && si % 2 === 0)) {
            const rh = Math.min(4.2, sx * 0.38);
            pushB('pitchRoof', cx + ox, baseY + sh + rh * 0.5, cz + oz, sx * 1.04, rh, sz * 1.04);
          } else if (useDomes && si === 1) {
            pushB('domeRoof', cx + ox, baseY + sh, cz + oz, sx * 0.78, sx * 0.48, sz * 0.78);
          } else if (cityType === 'industrial' && si === 0) {
            pushB('waterTank', cx + ox, baseY + sh + 1.8, cz + oz, 0.8, 0.8, 0.8);
          } else {
            pushB('crownNeon', cx + ox, baseY + sh + 0.18, cz + oz, sx + 0.25, 0.3, sz + 0.25);
          }
        });
      } else if (arch === 'twin') {
        // ===== TWIN TOWERS + ELEVATED GLASS SKYBRIDGE =====
        const podH = Math.max(3.6, h * 0.22);
        pushB('boxPrimary', cx, baseY + podH * 0.5, cz, bw, podH, bw, b.colorHex);
        const tw = bw * 0.38;
        const td = bw * 0.82;
        const off = bw * 0.28;
        const t1H = h * 0.95;
        const t2H = h * 0.82;
        const alongX = b.rot % 2 === 0;
        const t1x = cx + (alongX ? -off : 0), t1z = cz + (alongX ? 0 : -off);
        const t2x = cx + (alongX ? off : 0), t2z = cz + (alongX ? 0 : off);
        const sx = alongX ? tw : td, sz = alongX ? td : tw;
        pushB('boxGlass', t1x, baseY + podH + t1H * 0.5, t1z, sx, t1H, sz, b.colorHex);
        pushB('boxGlass', t2x, baseY + podH + t2H * 0.5, t2z, sx, t2H, sz, b.altColorHex);
        // Elevated Glass Skybridge connecting the twin towers!
        const brY = baseY + podH + t2H * 0.62;
        pushB('boxGlass', cx, brY, cz, alongX ? off * 2 : td * 0.36, 2.8, alongX ? td * 0.36 : off * 2, 0x38bdf8);
        pushB('crownNeon', cx, brY - 1.5, cz, alongX ? off * 2 : td * 0.38, 0.32, alongX ? td * 0.38 : off * 2);
        pushB('crownNeon', t1x, baseY + podH + t1H + 0.2, t1z, sx + 0.3, 0.36, sz + 0.3);
        pushB('crownNeon', t2x, baseY + podH + t2H + 0.2, t2z, sx + 0.3, 0.36, sz + 0.3);
        pushB('spire', t1x, baseY + podH + t1H + 4.8, t1z, 1, 1, 1);
      } else if (arch === 'cylinder') {
        // ===== CURVED CYLINDRICAL GLASS / ROTUNDA TOWER =====
        const podH = Math.max(3.4, h * 0.2);
        pushB('boxPrimary', cx, baseY + podH * 0.5, cz, bw * 0.94, podH, bw * 0.94, b.altColorHex);
        const diam = bw * 0.78;
        const cylH = h * 0.96;
        pushB('cylGlass', cx, baseY + podH + cylH * 0.5, cz, diam, cylH, diam, b.colorHex);
        if (useDomes || cityType === 'citadel' || cityType === 'sunset') {
          pushB('domeRoof', cx, baseY + podH + cylH, cz, diam * 0.88, diam * 0.48, diam * 0.88);
        } else if (cityType === 'industrial') {
          pushB('waterTank', cx, baseY + podH + cylH + 1.8, cz, 1.1, 1.1, 1.1);
        } else {
          pushB('cylGlass', cx, baseY + podH + cylH + 1.4, cz, diam * 0.62, 2.8, diam * 0.62, b.altColorHex);
          pushB('spire', cx, baseY + podH + cylH + 7.2, cz, 1, 1, 1);
        }
        pushB('crownNeon', cx, baseY + podH + 0.2, cz, bw * 0.96, 0.32, bw * 0.96);
      } else if (arch === 'lshape') {
        // ===== L-SHAPED COURTYARD BUILDING + CORNER PLAZA =====
        const sgnX = (b.rot === 0 || b.rot === 3) ? -1 : 1;
        const sgnZ = (b.rot === 0 || b.rot === 1) ? -1 : 1;
        const wingT = bw * 0.44;
        const h1 = h * 0.95;
        const h2 = h * 0.72;
        pushB('boxPrimary', cx + sgnX * (bw - wingT) * 0.5, baseY + h1 * 0.5, cz, wingT, h1, bw, b.colorHex);
        pushB('boxPrimary', cx - sgnX * wingT * 0.5, baseY + h2 * 0.5, cz + sgnZ * (bw - wingT) * 0.5, bw - wingT, h2, wingT, b.altColorHex);
        if (usePitched) {
          pushB('pitchRoof', cx + sgnX * (bw - wingT) * 0.5, baseY + h1 + 2.0, cz, wingT * 1.04, 4.0, bw * 1.02);
          pushB('pitchRoof', cx - sgnX * wingT * 0.5, baseY + h2 + 1.8, cz + sgnZ * (bw - wingT) * 0.5, (bw - wingT) * 1.04, 3.6, wingT * 1.04);
        } else {
          pushB('crownNeon', cx + sgnX * (bw - wingT) * 0.5, baseY + h1 + 0.2, cz, wingT + 0.25, 0.34, bw + 0.25);
        }
        // Open corner courtyard with fountain or plaza tree!
        const ctyX = cx - sgnX * bw * 0.24;
        const ctyZ = cz - sgnZ * bw * 0.24;
        pushB('parkPad', ctyX, baseY + 0.1, ctyZ, bw * 0.48, 0.2, bw * 0.48);
        if (b.subSeed > 0.45) {
          pushB('fountainBase', ctyX, baseY + 0.7, ctyZ, 4.6, 1.0, 4.6);
          pushB('fountainWater', ctyX, baseY + 1.6, ctyZ, 3.0, 1.2, 3.0);
        } else {
          addStreetFlora(ctyX, ctyZ);
        }
      } else if (arch === 'octagon') {
        // ===== 8-SIDED CHAMFERED OCTAGONAL HIGH-RISE =====
        const diam = bw * 0.88;
        const h1 = h * 0.78;
        const h2 = h * 0.32;
        pushB('octTower', cx, baseY + h1 * 0.5, cz, diam, h1, diam, b.colorHex);
        pushB('octTower', cx, baseY + h1 + h2 * 0.5, cz, diam * 0.68, h2, diam * 0.68, b.altColorHex);
        if (useDomes) {
          pushB('domeRoof', cx, baseY + h1 + h2, cz, diam * 0.64, diam * 0.4, diam * 0.64);
        } else {
          pushB('pitchRoof', cx, baseY + h1 + h2 + 2.8, cz, diam * 0.68, 5.6, diam * 0.68);
        }
        pushB('spire', cx, baseY + h1 + h2 + 8.5, cz, 0.85, 0.85, 0.85);
      } else if (arch === 'wedge') {
        // ===== MODERNIST SLANTED-ROOF WEDGE SKYSCRAPER =====
        const w1 = bw * 0.84;
        const mainH = h * 0.78;
        const slH = Math.max(5.5, h * 0.34);
        pushB('boxGlass', cx, baseY + mainH * 0.5, cz, w1, mainH, w1, b.colorHex);
        pushB('wedgeRoof', cx, baseY + mainH + slH * 0.5, cz, w1, slH, w1, b.altColorHex, rotY);
        pushB('crownNeon', cx, baseY + mainH + 0.16, cz, w1 + 0.35, 0.32, w1 + 0.35);
      } else {
        // ===== 3-TIER ART-DECO WEDDING-CAKE STEPPED SKYSCRAPER =====
        const h1 = h * 0.48;
        const h2 = h * 0.34;
        const h3 = h * 0.28;
        pushB('boxPrimary', cx, baseY + h1 * 0.5, cz, bw, h1, bw, b.colorHex);
        pushB('boxPrimary', cx, baseY + h1 + h2 * 0.5, cz, bw * 0.72, h2, bw * 0.72, b.altColorHex);
        pushB('boxGlass', cx, baseY + h1 + h2 + h3 * 0.5, cz, bw * 0.46, h3, bw * 0.46, b.colorHex);
        pushB('crownNeon', cx, baseY + h1 + 0.18, cz, bw * 0.74, 0.32, bw * 0.74);
        pushB('crownNeon', cx, baseY + h1 + h2 + h3 + 0.2, cz, bw * 0.48, 0.36, bw * 0.48);
        if (cityType === 'industrial') {
          pushB('waterTank', cx - bw * 0.22, baseY + h1 + 1.8, cz - bw * 0.22, 1, 1, 1);
          pushB('spire', cx + bw * 0.2, baseY + h1 + h2 + 4.5, cz, 1.3, 0.9, 1.3);
        } else if (useDomes) {
          pushB('domeRoof', cx, baseY + h1 + h2 + h3, cz, bw * 0.44, bw * 0.32, bw * 0.44);
        } else {
          pushB('spire', cx, baseY + h1 + h2 + h3 + 4.8, cz, 1, 1, 1);
        }
      }

      // Cyberpunk glowing vertical facade billboards on tall towers in Neo-Tokyo!
      if (cityType === 'cyber' && arch !== 'park') {
        pushB('billboard', cx - bw * 0.52, Math.min(h * 0.56, 16), cz, 0.7, 11.5, 3.4);
      }

      // Two corner streetlamps + two opposite-corner flora/props per city block!
      const halfBlock = BLOCK_W * S * 0.5 - 1.2;
      [
        [cx - halfBlock, cz - halfBlock],
        [cx + halfBlock, cz + halfBlock],
      ].forEach(([lx, lz], k) => {
        const li = idx * 2 + k;
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(lx, 4.1, lz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        lampInst.setMatrixAt(li, dummy.matrix);

        dummy.position.set(lx, 8.2, lz);
        dummy.updateMatrix();
        bulbInst.setMatrixAt(li, dummy.matrix);

        dummy.position.set(lx, 4.1, lz);
        dummy.updateMatrix();
        coneInst.setMatrixAt(li, dummy.matrix);
      });

      if (arch !== 'park' && cityType !== 'midtown' && cityType !== 'citadel') {
        addStreetFlora(cx + halfBlock, cz - halfBlock);
        addStreetFlora(cx - halfBlock, cz + halfBlock);
      }
    });

    // Helper to flush any non-empty bucket into a single GPU-instanced draw call!
    function flushBucket(arr, geo, mat, useColor) {
      if (!arr.length) return;
      const inst = new THREE.InstancedMesh(geo, mat, arr.length);
      arr.forEach((it, i) => {
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, it.ry || 0, 0);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        if (useColor && it.col != null) {
          tmpCol.setHex(it.col);
          inst.setColorAt(i, tmpCol);
        }
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      worldGroup.add(inst);
    }

    flushBucket(B.boxPrimary, unitBoxGeo, bldMat, true);
    flushBucket(B.boxGlass, unitBoxGeo, glassTowerMat, true);
    flushBucket(B.cylGlass, unitCylGeo, glassTowerMat, true);
    flushBucket(B.octTower, unitOctGeo, bldMat, true);
    flushBucket(B.wedgeRoof, wedgeGeo, glassTowerMat, true);
    flushBucket(B.pitchRoof, pitchRoofGeo, pitchMat, false);
    flushBucket(B.domeRoof, domeGeo, domeMat, false);
    flushBucket(B.crownNeon, unitBoxGeo, crownMat, false);
    flushBucket(B.billboard, unitBoxGeo, billboardMat, false);
    flushBucket(B.spire, spireGeo, spireMat, false);
    flushBucket(B.waterTank, waterTankGeo, waterTankMat, false);
    flushBucket(B.parkPad, unitBoxGeo, parkGroundMat, false);
    flushBucket(B.fountainBase, unitCylGeo, stoneTrimMat, false);
    flushBucket(B.fountainWater, unitCylGeo, fountainMat, false);

    // Flush city-specific street flora / prop buckets
    if (B.treeTrunk.length) {
      if (cityType === 'sunset') {
        flushBucket(B.treeTrunk, new THREE.CylinderGeometry(0.24, 0.42, 8.6, 7), gfx.pbrMat(0x92400e, 0.05, 0.9), false);
        flushBucket(B.treeTop, new THREE.ConeGeometry(3.6, 2.2, 7), gfx.pbrMat(0x16a34a, 0.08, 0.78), false);
        flushBucket(B.treeAccent, new THREE.ConeGeometry(2.6, 1.8, 7), gfx.pbrMat(0x22c55e, 0.08, 0.78), false);
      } else if (cityType === 'winter') {
        flushBucket(B.treeTrunk, new THREE.CylinderGeometry(0.28, 0.42, 2.6, 7), gfx.pbrMat(0x5c2d16, 0.05, 0.9), false);
        flushBucket(B.treeTop, new THREE.ConeGeometry(2.4, 6.2, 7), gfx.pbrMat(0x14532d, 0.08, 0.85), false);
        flushBucket(B.treeAccent, new THREE.ConeGeometry(1.75, 2.8, 7), gfx.pbrMat(0xf8fafc, 0.1, 0.75), false);
      } else if (cityType === 'cyber') {
        flushBucket(B.treeTrunk, new THREE.BoxGeometry(0.8, 5.4, 0.8), gfx.pbrMat(0x0f172a, 0.8, 0.25), false);
        flushBucket(B.treeTop, new THREE.BoxGeometry(1.2, 3.6, 0.35), gfx.pbrMat(0x22d3ee, 0.1, 0.1, 0x06b6d4, 3.4), false);
      } else if (cityType === 'industrial') {
        flushBucket(B.treeTrunk, new THREE.CylinderGeometry(0.75, 0.75, 1.9, 8), gfx.pbrMat(0xb91c1c, 0.45, 0.55), false);
        flushBucket(B.treeTop, new THREE.BoxGeometry(2.2, 1.8, 2.2), gfx.pbrMat(0x78350f, 0.2, 0.85), false);
      } else {
        flushBucket(B.treeTrunk, new THREE.CylinderGeometry(0.32, 0.45, 4.4, 7), gfx.pbrMat(0x713f12, 0.05, 0.9), false);
        flushBucket(B.treeTop, new THREE.DodecahedronGeometry(2.5, 1), gfx.pbrMat(cityType === 'suburbs' ? 0x16a34a : 0x15803d, 0.05, 0.82), false);
      }
    }

    [swInst, lampInst, bulbInst, coneInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      worldGroup.add(inst);
    });

    // 4. Custom PBR 3D ROBBERY BUILDING at block (0, 0)
    const robCx = (ROAD_W / 2 + BLOCK_W / 2) * S;
    const robCz = (ROAD_W / 2 + BLOCK_W / 2) * S;
    const robGroup = new THREE.Group();
    robGroup.position.set(robCx, 0, robCz);

    gfx.addPbrBox(robGroup, BLOCK_W * S, 0.4, BLOCK_W * S, gfx.pbrMat(theme.sidewalk, 0.1, 0.8), 0, 0.2, 0);
    gfx.addPbrBox(robGroup, 26, 13, 26, gfx.pbrMat(theme.buildingColor, 0.35, 0.55), 0, 6.9, 0);
    gfx.addPbrBox(robGroup, 26.8, 1.3, 26.8, gfx.pbrMat(theme.buildingAccent, 0.2, 0.2, theme.buildingAccent, 2.0), 0, 13.6, 0);
    gfx.addPbrBox(robGroup, 0.8, 5.0, 6.4, gfx.pbrMat(0x090d16, 0.2, 0.8), -13.1, 2.9, 0);

    const robSignTex = gfx.createSignTexture(heist.name.toUpperCase(), '🚨 ROBBERY LOCATION', '#090d16', theme.buildingAccent, '#fde047');
    const robSign = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 6.2),
      new THREE.MeshBasicMaterial({ map: robSignTex, side: THREE.DoubleSide })
    );
    robSign.rotation.y = -Math.PI / 2;
    robSign.position.set(-13.3, 9.6, 0);
    robGroup.add(robSign);
    worldGroup.add(robGroup);

    robberyAlarmLight.position.set(robCx - 15, 7, robCz);

    // 5. BESPOKE 3D GETAWAY DESTINATION (Subway Tunnel, Alley Garage, Rail Yard, River Docks, Warehouse, Ferry, Hangar, Helipad!)
    safehouse3D = gfx.build3DSafehouse(heist);
    safehouse3D.position.set(city.safehouse.x * S, 0, city.safehouse.y * S);
    worldGroup.add(safehouse3D);

    // 6. INSTANCED 3D PBR FULL-STREET POLICE ROADBLOCKS WITH EMISSIVE STROBES (4 draw calls total even with 145 roadblocks!)
    if (city.roadblocks.length > 0) {
      const rbCount = city.roadblocks.length;
      const rbBarGeo = new THREE.BoxGeometry(ROAD_W * S - 0.8, 1.85, 1.4);
      const rbBarMat = new THREE.MeshStandardMaterial({ map: gfx.roadblockTex, roughness: 0.45, metalness: 0.25 });
      const rbLegGeo = new THREE.BoxGeometry(0.8, 2.2, 1.8);
      const rbLegMat = gfx.pbrMat(0x0f172a, 0.7, 0.4);
      const strobeGeo = new THREE.SphereGeometry(0.55, 8, 6);
      const strobeMatA = gfx.pbrMat(0xff2a2a, 0.1, 0.1, 0xff2a2a, 3.8);
      const strobeMatB = gfx.pbrMat(0xfbbf24, 0.1, 0.1, 0xf59e0b, 3.8);
      roadblockStrobes.push({ mat: strobeMatA, phase: 0 }, { mat: strobeMatB, phase: Math.PI });

      const rbBarInst = new THREE.InstancedMesh(rbBarGeo, rbBarMat, rbCount);
      const rbLegInst = new THREE.InstancedMesh(rbLegGeo, rbLegMat, rbCount * 3);
      const stCountA = Math.ceil(rbCount / 2) * 3;
      const stCountB = Math.floor(rbCount / 2) * 3;
      const stInstA = new THREE.InstancedMesh(strobeGeo, strobeMatA, Math.max(1, stCountA));
      const stInstB = stCountB > 0 ? new THREE.InstancedMesh(strobeGeo, strobeMatB, stCountB) : null;

      let legIdx = 0, stAIdx = 0, stBIdx = 0;
      city.roadblocks.forEach((rb, idx) => {
        const rx = rb.x * S, rz = rb.y * S;
        const ry = rb.horizontalBar ? 0 : Math.PI / 2;
        const cosR = rb.horizontalBar ? 1 : 0;
        const sinR = rb.horizontalBar ? 0 : -1;

        dummy.rotation.set(0, ry, 0);
        dummy.scale.set(1, 1, 1);
        dummy.position.set(rx, 1.15, rz);
        dummy.updateMatrix();
        rbBarInst.setMatrixAt(idx, dummy.matrix);

        [-8.4, 0, 8.4].forEach((lx) => {
          dummy.position.set(rx + lx * cosR, 1.1, rz + lx * sinR);
          dummy.updateMatrix();
          rbLegInst.setMatrixAt(legIdx++, dummy.matrix);
        });

        [-7.2, 0, 7.2].forEach((lx) => {
          dummy.position.set(rx + lx * cosR, 2.45, rz + lx * sinR);
          dummy.updateMatrix();
          if (idx % 2 === 0) stInstA.setMatrixAt(stAIdx++, dummy.matrix);
          else if (stInstB) stInstB.setMatrixAt(stBIdx++, dummy.matrix);
        });
      });

      [rbBarInst, rbLegInst, stInstA, stInstB].forEach((inst) => {
        if (!inst) return;
        inst.instanceMatrix.needsUpdate = true;
        worldGroup.add(inst);
      });
    }

    // 7. 3D METALLIC EMISSIVE GOLD COINS & GLOWING TURBO PADS
    const coinGeo = new THREE.CylinderGeometry(1.1, 1.1, 0.34, 14);
    const coinMat = gfx.pbrMat(0xfbbf24, 0.9, 0.16, 0xf59e0b, 1.5);
    roadCoins.forEach((c) => {
      const m = new THREE.Mesh(coinGeo, coinMat);
      m.rotation.z = Math.PI / 2;
      m.position.set(c.x * S, 1.35, c.y * S);
      worldGroup.add(m);
      c.mesh = m;
      coinMeshes.push(m);
    });

    const padGeo = new THREE.PlaneGeometry(5.8, 3.8);
    padGeo.rotateX(-Math.PI / 2);
    const padMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    boostPads.forEach((b) => {
      const m = new THREE.Mesh(padGeo, padMat);
      m.rotation.y = -b.angle;
      m.position.set(b.x * S, 0.08, b.y * S);
      worldGroup.add(m);
      b.mesh = m;
      boostMeshes.push(m);
    });

    // 8. 3D HARD-SURFACE PBR CIVILIAN TRAFFIC
    traffic.forEach((t) => {
      const m = gfx.build3DCar('sedan', t.color, null, CREW_PROFILES);
      m.position.set(t.x * S, 0, t.y * S);
      m.rotation.y = -t.heading;
      worldGroup.add(m);
      t.mesh = m;
    });

    // 9. 3D HARD-SURFACE PBR POLICE CRUISERS & SWAT VANS
    policeCars.forEach((cop) => {
      const m = gfx.build3DPoliceCar(cop.isSwat);
      m.position.set(cop.x * S, 0, cop.y * S);
      m.rotation.y = -cop.heading;
      worldGroup.add(m);
      cop.mesh = m;
    });

    // 10. 3D SCULPTED ROUNDED PBR PLAYER CAR + FLOATING EMISSIVE COMPASS ARROW
    const pCar = gfx.build3DCar(player.model, player.color, player.stripe, CREW_PROFILES, player.finish || 'gloss');
    pCar.position.set(player.x * S, 0, player.y * S);
    pCar.rotation.y = -player.heading;
    worldGroup.add(pCar);
    player.mesh = pCar;

    compassArrow3D = build3DCompassArrow();
    compassArrow3D.position.set(player.x * S, 4.4, player.y * S);
    worldGroup.add(compassArrow3D);

    // 11. 3D CREW MEMBERS
    crewMembers.forEach((m) => {
      const cm = gfx.build3DCrewPerson(m);
      cm.position.set(m.x * S, 0, m.y * S);
      cm.visible = false;
      worldGroup.add(cm);
      m.mesh = cm;
    });

    // 12. 3D POLICE HELICOPTER WITH VOLUMETRIC SEARCHLIGHT (LEVELS 6-8)
    if (heist.hasChopper) {
      chopper3D = gfx.build3DChopper();
      chopper3D.position.set(player.x * S, 32, player.y * S);
      worldGroup.add(chopper3D);
    }

    // 13. PRE-ALLOCATED 3D SKID MARK POOL
    const skidGeo = new THREE.PlaneGeometry(1.35, 0.45);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({ color: 0x05080f, transparent: true, opacity: 0.65, depthWrite: false });
    for (let i = 0; i < 240; i++) {
      const sm = new THREE.Mesh(skidGeo, skidMat);
      sm.visible = false;
      worldGroup.add(sm);
      skidPool.push(sm);
    }

    // 14. PRE-ALLOCATED 3D PARTICLE POOL
    const partGeo = new THREE.BoxGeometry(0.65, 0.65, 0.65);
    for (let i = 0; i < 140; i++) {
      const pm = new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
      pm.visible = false;
      worldGroup.add(pm);
      particlePool.push({ mesh: pm, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, grow: false });
    }
  }

  function spawn3DSkid(wx, wy, heading) {
    if (!skidPool.length) return;
    const sm = skidPool[skidPoolIdx];
    skidPoolIdx = (skidPoolIdx + 1) % skidPool.length;
    sm.position.set(wx * S, 0.05, wy * S);
    sm.rotation.y = -heading;
    sm.visible = true;
  }

  let particlePoolCursor = 0;
  function spawnParticles(worldX, worldY, colorStr, count, speed = 130, size = 4, rise = 4) {
    if (!particlePool.length) return;
    const col = new THREE.Color(colorStr.startsWith('rgba') ? '#cbd5e1' : colorStr);
    for (let i = 0; i < count; i++) {
      const p = particlePool[particlePoolCursor];
      particlePoolCursor = (particlePoolCursor + 1) % particlePool.length;
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.8) * speed * S;
      p.mesh.position.set(worldX * S, 0.6 + Math.random() * 0.5, worldY * S);
      p.mesh.material.color.copy(col);
      p.mesh.material.opacity = 0.85;
      const sc = (size / 4) * (0.6 + Math.random() * 0.7);
      p.mesh.scale.set(sc, sc, sc);
      p.mesh.visible = true;
      p.vx = Math.cos(a) * spd;
      p.vz = Math.sin(a) * spd;
      p.vy = rise * (0.5 + Math.random() * 0.8);
      p.life = 0.34 + Math.random() * 0.38;
      p.maxLife = p.life;
      p.grow = colorStr.startsWith('rgba');
    }
  }

  // ================= FLOATING 3D->2D CALLOUTS =================
  let floatingTexts = [];
  function addFloatingText(worldX, worldY, text, color = '#fde047') {
    const el = document.createElement('div');
    el.className = 'floating-callout';
    el.textContent = text;
    el.style.color = color;
    calloutLayer.appendChild(el);
    floatingTexts.push({
      x: worldX * S,
      y: 3.4,
      z: worldY * S,
      el,
      life: 1.1,
      maxLife: 1.1,
    });
  }

  function clearFloatingTexts() {
    floatingTexts.forEach((ft) => ft.el.remove());
    floatingTexts = [];
  }

  // ================= BFS & COLLISIONS (EXACT PROVEN 2D LOGIC) =================
  function findGridPath(startCol, startRow, goalCol, goalRow) {
    const clampC = (c) => Math.max(city.minCol, Math.min(city.maxCol, c));
    const clampR = (r) => Math.max(city.minRow, Math.min(city.maxRow, r));
    const sc = clampC(startCol), sr = clampR(startRow);
    const gc = clampC(goalCol), gr = clampR(goalRow);
    if (sc === gc && sr === gr) return [{ col: gc, row: gr }];

    const queue = [{ col: sc, row: sr }];
    let head = 0;
    const visited = new Set([`${sc},${sr}`]);
    const parent = new Map();
    const dirs = [[0, -1], [1, 0], [-1, 0], [0, 1]];

    while (head < queue.length && head < 2400) {
      const cur = queue[head++];
      if (cur.col === gc && cur.row === gr) {
        const path = [];
        let k = `${gc},${gr}`;
        let node = cur;
        let guard = 0;
        while (node && guard++ < 500) {
          path.push(node);
          node = parent.get(k);
          if (node) k = `${node.col},${node.row}`;
        }
        path.reverse();
        return path;
      }
      for (let d = 0; d < 4; d++) {
        const nc = cur.col + dirs[d][0], nr = cur.row + dirs[d][1];
        if (nc < city.minCol || nc > city.maxCol || nr < city.minRow || nr > city.maxRow) continue;
        if (city.blockedEdges && city.blockedEdges.has(edgeKey(cur.col, cur.row, nc, nr))) continue;
        const nk = `${nc},${nr}`;
        if (!visited.has(nk)) {
          visited.add(nk);
          parent.set(nk, cur);
          queue.push({ col: nc, row: nr });
        }
      }
    }
    return [{ col: gc, row: gr }];
  }

  function resolveCityCollisions(ent, radius, playSound = false) {
    let hitWall = false;
    let hitRoadblock = false;
    let impactSpeed = 0;

    const minX = city.minCol * STRIDE - ROAD_W / 2 + radius;
    const maxX = city.maxCol * STRIDE + ROAD_W / 2 - radius;
    const minY = city.minRow * STRIDE - ROAD_W / 2 + radius;
    const maxY = city.maxRow * STRIDE + ROAD_W / 2 - radius;

    if (ent.x < minX) { ent.x = minX; impactSpeed = Math.max(impactSpeed, Math.abs(ent.vx)); ent.vx = Math.abs(ent.vx) * 0.25; hitWall = true; }
    if (ent.x > maxX) { ent.x = maxX; impactSpeed = Math.max(impactSpeed, Math.abs(ent.vx)); ent.vx = -Math.abs(ent.vx) * 0.25; hitWall = true; }
    if (ent.y < minY) { ent.y = minY; impactSpeed = Math.max(impactSpeed, Math.abs(ent.vy)); ent.vy = Math.abs(ent.vy) * 0.25; hitWall = true; }
    if (ent.y > maxY) { ent.y = maxY; impactSpeed = Math.max(impactSpeed, Math.abs(ent.vy)); ent.vy = -Math.abs(ent.vy) * 0.25; hitWall = true; }

    // City building blocks
    const baseBx = Math.floor(ent.x / STRIDE);
    const baseBy = Math.floor(ent.y / STRIDE);
    for (let bx = baseBx - 1; bx <= baseBx + 1; bx++) {
      if (bx < city.minCol || bx >= city.maxCol) continue;
      for (let by = baseBy - 1; by <= baseBy + 1; by++) {
        if (by < city.minRow || by >= city.maxRow) continue;
        const left = bx * STRIDE + ROAD_W / 2;
        const right = left + BLOCK_W;
        const top = by * STRIDE + ROAD_W / 2;
        const bottom = top + BLOCK_W;

        const closestX = Math.max(left, Math.min(ent.x, right));
        const closestY = Math.max(top, Math.min(ent.y, bottom));
        const dx = ent.x - closestX;
        const dy = ent.y - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq < radius * radius) {
          hitWall = true;
          let nx = 0, ny = 0, pen = 0;
          if (distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            nx = dx / dist; ny = dy / dist; pen = radius - dist;
          } else {
            const dL = ent.x - left, dR = right - ent.x, dT = ent.y - top, dB = bottom - ent.y;
            const m = Math.min(dL, dR, dT, dB);
            if (m === dL) { nx = -1; pen = dL + radius; }
            else if (m === dR) { nx = 1; pen = dR + radius; }
            else if (m === dT) { ny = -1; pen = dT + radius; }
            else { ny = 1; pen = dB + radius; }
          }
          ent.x += nx * pen;
          ent.y += ny * pen;
          const vn = ent.vx * nx + ent.vy * ny;
          if (vn < 0) {
            impactSpeed = Math.max(impactSpeed, -vn);
            ent.vx -= 1.32 * vn * nx;
            ent.vy -= 1.32 * vn * ny;
            ent.vx *= 0.82;
            ent.vy *= 0.82;
          }
        }
      }
    }

    // Solid full-street police roadblocks
    for (let i = 0; i < city.roadblocks.length; i++) {
      const rb = city.roadblocks[i];
      if (Math.abs(ent.x - rb.x) > rb.halfW + radius + 12) continue;
      if (Math.abs(ent.y - rb.y) > rb.halfH + radius + 12) continue;
      const left = rb.x - rb.halfW, right = rb.x + rb.halfW;
      const top = rb.y - rb.halfH, bottom = rb.y + rb.halfH;
      const closestX = Math.max(left, Math.min(ent.x, right));
      const closestY = Math.max(top, Math.min(ent.y, bottom));
      const dx = ent.x - closestX, dy = ent.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < radius * radius) {
        hitWall = true;
        hitRoadblock = true;
        let nx = 0, ny = 0, pen = 0;
        if (distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          nx = dx / dist; ny = dy / dist; pen = radius - dist;
        } else {
          if (rb.horizontalBar) { ny = ent.y < rb.y ? -1 : 1; pen = rb.halfH + radius; }
          else { nx = ent.x < rb.x ? -1 : 1; pen = rb.halfW + radius; }
        }
        ent.x += nx * pen;
        ent.y += ny * pen;
        const vn = ent.vx * nx + ent.vy * ny;
        if (vn < 0) {
          impactSpeed = Math.max(impactSpeed, -vn);
          ent.vx -= 1.38 * vn * nx;
          ent.vy -= 1.38 * vn * ny;
          ent.vx *= 0.72;
          ent.vy *= 0.72;
        }
      }
    }

    if (hitWall && playSound && impactSpeed > 135 && ent.hitCooldown <= 0) {
      ent.hitCooldown = 0.35;
      screenShake = Math.min(1.6, impactSpeed * 0.0036);
      window.HeistAudio.playHit();
      spawnParticles(ent.x, ent.y, hitRoadblock ? '#ef4444' : '#fbbf24', 12, 180, 4, 6);
      if (hitRoadblock) addFloatingText(ent.x, ent.y, '⛔ ROAD CLOSED! TURN!', '#f87171');
      else if (impactSpeed > 250) addFloatingText(ent.x, ent.y, 'WALL SLAM!', '#f87171');
    }
    return hitWall;
  }

  // ================= GAME STATE =================
  let state = 'menu';
  let stateBeforePause = 'chase';
  let currentHeist = HEISTS[0];
  let garageReturnTo = 'menu';

  let player = null;
  let policeCars = [];
  let traffic = [];
  let roadCoins = [];
  let boostPads = [];
  let crewMembers = [];
  let playerTrail = [];

  // Smooth 3D Chase Camera state
  let camPos = new THREE.Vector3(0, 12, 30);
  let camLook = new THREE.Vector3(0, 1, 0);
  let camHeading = -Math.PI / 2;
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
  let chopperAngle = 0;

  // ================= UI & GARAGE PREVIEWS =================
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
      const distM = Math.round((Math.hypot(h.safehouseOffset.col, h.safehouseOffset.row - 0.5) * STRIDE) / PIXELS_PER_METER);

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
          <div class="heist-city-tag">${h.cityIcon} ${h.cityName}</div>
          <div class="heist-route" style="margin-top:4px;">
            Escape to <strong>${h.destIcon} ${h.destination}</strong> (${distM}m away)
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

  // Crisp rounded 2D top-down previews inside Garage cards (click any car to rev its custom engine!)
  function drawGarageCarPreview(pCtx, c) {
    const paint = getCarPaint(c);
    pCtx.fillStyle = '#0f172a';
    pCtx.fillRect(0, 0, 96, 58);
    pCtx.save();
    pCtx.translate(48, 29);

    const fillRound = (x, y, w, h, r) => {
      pCtx.beginPath();
      if (pCtx.roundRect) pCtx.roundRect(x, y, w, h, r);
      else pCtx.rect(x, y, w, h);
      pCtx.fill();
    };

    if (c.model === 'f1') {
      pCtx.strokeStyle = '#334155'; pCtx.lineWidth = 3;
      pCtx.beginPath();
      pCtx.moveTo(16, -18); pCtx.lineTo(16, 18);
      pCtx.moveTo(-18, -18); pCtx.lineTo(-18, 18);
      pCtx.stroke();
      pCtx.fillStyle = '#090d16';
      [[16, -17, 14, 8], [16, 17, 14, 8], [-18, -17, 16, 10], [-18, 17, 16, 10]].forEach(([x, y, w, h]) => {
        fillRound(x - w / 2, y - h / 2, w, h, 3);
        pCtx.strokeStyle = '#facc15'; pCtx.lineWidth = 1.2; pCtx.strokeRect(x - w / 2 + 2, y - h / 2 + 1.5, w - 4, h - 3);
      });
      pCtx.fillStyle = paint.color;
      fillRound(26, -19, 8, 38, 3); // front wing
      fillRound(-35, -16, 9, 32, 3); // rear wing
      pCtx.beginPath();
      pCtx.moveTo(34, -3); pCtx.quadraticCurveTo(37, 0, 34, 3);
      pCtx.quadraticCurveTo(18, 12, 4, 12); pCtx.lineTo(-12, 11); pCtx.quadraticCurveTo(-24, 9, -28, 4);
      pCtx.lineTo(-28, -4); pCtx.quadraticCurveTo(-24, -9, -12, -11); pCtx.lineTo(4, -12);
      pCtx.quadraticCurveTo(18, -12, 34, -3); pCtx.closePath();
      pCtx.fill();
      pCtx.fillStyle = paint.stripe; fillRound(-24, -2.5, 52, 5, 2);
      pCtx.fillStyle = '#fff'; pCtx.beginPath(); pCtx.arc(0, 0, 4.5, 0, Math.PI * 2); pCtx.fill();
    } else if (c.model === 'mustang') {
      pCtx.fillStyle = paint.color; fillRound(-33, -17, 66, 34, 10);
      pCtx.fillStyle = paint.stripe; fillRound(-31, -6, 62, 4, 2); fillRound(-31, 2, 62, 4, 2);
      pCtx.fillStyle = '#090d16'; fillRound(10, -6, 13, 12, 4); fillRound(-32, -15, 5, 30, 2);
      pCtx.fillStyle = '#0f172a'; fillRound(-22, -13, 24, 26, 7);
      pCtx.fillStyle = '#ff2a2a'; fillRound(-34, -14, 3, 9, 1); fillRound(-34, 5, 3, 9, 1);
    } else if (c.model === 'rally') {
      pCtx.fillStyle = paint.color; fillRound(-32, -17, 64, 34, 10);
      pCtx.fillStyle = paint.stripe; fillRound(-18, -17, 34, 5, 2); fillRound(-18, 12, 34, 5, 2);
      pCtx.fillStyle = '#090d16'; fillRound(12, -6, 10, 12, 4); fillRound(-34, -18, 7, 36, 3);
      pCtx.fillStyle = '#0f172a'; fillRound(-18, -13, 24, 26, 7);
      pCtx.fillStyle = '#fef9c3'; [-10, -3.5, 3.5, 10].forEach((ly) => { pCtx.beginPath(); pCtx.arc(33, ly, 2.8, 0, Math.PI * 2); pCtx.fill(); });
    } else {
      // Prius
      pCtx.fillStyle = paint.color; fillRound(-30, -16, 60, 32, 12);
      pCtx.fillStyle = '#0f172a'; fillRound(-24, -12, 42, 24, 9);
      pCtx.fillStyle = paint.stripe; fillRound(-12, -4, 16, 8, 3);
      pCtx.fillStyle = '#020617'; fillRound(-21, -13, 4, 26, 2);
      pCtx.fillStyle = paint.stripe; pCtx.beginPath(); pCtx.arc(24, 0, 3, 0, Math.PI * 2); pCtx.fill();
    }
    pCtx.restore();
  }

  let garagePreview = null;
  function ensureGaragePreview() {
    if (!garagePreview && els.garage3dCanvas && gfx.createGaragePreview) {
      garagePreview = gfx.createGaragePreview(els.garage3dCanvas);
    }
    return garagePreview;
  }

  function applyPaintPatch(patch) {
    const car = getEquippedCar();
    if (!save.carPaints) save.carPaints = {};
    const prev = getCarPaint(car);
    save.carPaints[car.id] = {
      color: patch.color !== undefined ? patch.color : prev.color,
      stripe: patch.stripe !== undefined ? patch.stripe : prev.stripe,
      finish: patch.finish !== undefined ? patch.finish : prev.finish,
    };
    persistSave();
    renderPaintShop();
    // Refresh equipped car card thumbnail without rebuilding whole DOM
    const cards = els.carsList.querySelectorAll('.car-card');
    CARS.forEach((c, idx) => {
      if (c.id === car.id && cards[idx]) {
        const cv = cards[idx].querySelector('.car-preview-canvas');
        if (cv) drawGarageCarPreview(cv.getContext('2d'), c);
      }
    });
  }

  function renderPaintShop() {
    const car = getEquippedCar();
    const paint = getCarPaint(car);
    if (els.paintCarName) els.paintCarName.textContent = `${car.emoji} ${car.name}`;

    const prev = ensureGaragePreview();
    if (prev) prev.setCar(car.model, paint.color, paint.stripe, paint.finish);

    if (els.paintBodyCustom) els.paintBodyCustom.value = paint.color;
    if (els.paintStripeCustom) els.paintStripeCustom.value = paint.stripe;

    if (els.paintBodySwatches) {
      els.paintBodySwatches.innerHTML = '';
      PAINT_BODY_SWATCHES.forEach((sw) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `paint-swatch${paint.color.toLowerCase() === sw.hex.toLowerCase() ? ' active' : ''}`;
        b.style.background = sw.hex;
        b.title = sw.name;
        b.setAttribute('aria-label', `Body paint ${sw.name}`);
        b.addEventListener('click', () => applyPaintPatch({ color: sw.hex }));
        els.paintBodySwatches.appendChild(b);
      });
    }

    if (els.paintStripeSwatches) {
      els.paintStripeSwatches.innerHTML = '';
      PAINT_STRIPE_SWATCHES.forEach((sw) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `paint-swatch${paint.stripe.toLowerCase() === sw.hex.toLowerCase() ? ' active' : ''}`;
        b.style.background = sw.hex;
        b.title = sw.name;
        b.setAttribute('aria-label', `Stripe paint ${sw.name}`);
        b.addEventListener('click', () => applyPaintPatch({ stripe: sw.hex }));
        els.paintStripeSwatches.appendChild(b);
      });
    }

    if (els.paintFinishRow) {
      els.paintFinishRow.querySelectorAll('.finish-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.finish === paint.finish);
      });
    }
  }

  function renderGarage() {
    els.garageCoins.textContent = save.coins.toLocaleString();
    renderPaintShop();

    els.upgradesList.innerHTML = '';
    UPGRADES.forEach((u) => {
      const lvl = save.upgrades[u.id] || 0;
      const maxed = lvl >= u.maxLevel;
      const cost = u.baseCost + lvl * u.costStep;
      const canAfford = save.coins >= cost;
      const pips = Array.from({ length: u.maxLevel }, (_, i) => `<span class="pip${i < lvl ? ' filled' : ''}"></span>`).join('');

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
          <canvas class="car-preview-canvas" width="96" height="58" aria-label="${c.name} preview"></canvas>
          <div class="car-info">
            <h4>${c.name}</h4>
            <p>${c.desc}</p>
          </div>
        </div>
        <button class="btn ${equipped ? 'btn-primary' : owned ? 'btn-secondary' : 'btn-gold'}" type="button" ${!owned && !canAfford ? 'disabled' : ''}>
          ${equipped ? 'EQUIPPED' : owned ? 'SELECT' : `$${c.cost.toLocaleString()}`}
        </button>
      `;

      const pCanvas = card.querySelector('.car-preview-canvas');
      if (pCanvas) {
        pCanvas.title = `Click to hear ${c.name} engine!`;
        pCanvas.style.cursor = 'pointer';
        pCanvas.addEventListener('click', () => window.HeistAudio.playEngineRev(c.model));
        drawGarageCarPreview(pCanvas.getContext('2d'), c);
      }

      const btn = card.querySelector('button');
      btn.addEventListener('click', () => {
        if (equipped) return;
        if (owned) {
          save.selectedCar = c.id;
          persistSave();
          window.HeistAudio.playEngineRev(c.model);
        } else if (save.coins >= c.cost) {
          save.coins -= c.cost;
          save.ownedCars.push(c.id);
          save.selectedCar = c.id;
          persistSave();
          window.HeistAudio.playBuy();
          window.HeistAudio.playEngineRev(c.model);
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
    if (bustedTimeoutId) { clearTimeout(bustedTimeoutId); bustedTimeoutId = null; }
    state = 'menu';
    window.HeistAudio.stopChaseMusic();
    window.HeistAudio.stopContinuousLoops();
    clearFloatingTexts();
    policeVignette.style.opacity = '0';
    els.hud.classList.add('hidden');
    els.actionBanner.classList.add('hidden');
    els.turnWarning.classList.add('hidden');
    els.driftMeter.classList.add('hidden');
    els.touchControls.classList.add('hidden');
    minimapCanvas.classList.add('hidden');

    // Render scenic 3D city flyover behind the menu!
    buildCityForHeist(currentHeist);
    roadCoins = []; boostPads = []; traffic = []; policeCars = []; crewMembers = [];
    const car = getEquippedCar();
    const paint = getCarPaint(car);
    player = { x: 46, y: STRIDE * 0.5, heading: -Math.PI / 2, model: car.model, color: paint.color, stripe: paint.stripe, finish: paint.finish, crewInside: 0 };
    build3DWorld(currentHeist);
    renderMenu();
    showOverlay('menu');
  }

  function openGarage(returnTo) {
    garageReturnTo = returnTo;
    showOverlay('garage');
    renderGarage();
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
      window.HeistAudio.stopContinuousLoops();
      els.pauseHeistInfo.textContent = `Robbery #${currentHeist.id}: ${currentHeist.name} → ${currentHeist.destination}`;
      showOverlay('pause');
    }
  }

  // ================= STARTING A HEIST =================
  const TRAFFIC_COLORS = ['#94a3b8', '#e2e8f0', '#475569', '#10b981', '#eab308', '#f97316', '#8b5cf6'];

  function populateCityProps(heist) {
    roadCoins = [];
    boostPads = [];
    traffic = [];

    let seed = heist.id * 4127 + 881;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    const coinDensity = heist.gridRows >= 12 ? 0.22 : 0.38;
    const boostDensity = heist.gridRows >= 12 ? 0.11 : 0.16;
    for (let c = city.minCol; c <= city.maxCol; c++) {
      for (let r = city.minRow; r <= city.maxRow; r++) {
        if (c === 0 && r >= 0 && r <= 1) continue;
        if (c === city.safehouse.col && r === city.safehouse.row) continue;

        if (r < city.maxRow - 1 && !city.blockedEdges.has(edgeKey(c, r, c, r + 1)) && rand() < coinDensity) {
          for (let k = 1; k <= 3; k++) {
            roadCoins.push({ x: nodeX(c), y: nodeY(r) + (STRIDE * k) / 4, value: 6 + heist.difficulty * 2, collected: false, spin: k * 0.7 });
          }
        }
        if (c < city.maxCol && !city.blockedEdges.has(edgeKey(c, r, c + 1, r)) && rand() < coinDensity) {
          for (let k = 1; k <= 3; k++) {
            roadCoins.push({ x: nodeX(c) + (STRIDE * k) / 4, y: nodeY(r), value: 6 + heist.difficulty * 2, collected: false, spin: k * 0.7 });
          }
        }
        if (r < city.maxRow - 1 && !city.blockedEdges.has(edgeKey(c, r, c, r + 1)) && rand() < boostDensity) {
          boostPads.push({ x: nodeX(c), y: nodeY(r) + STRIDE * 0.5, angle: -Math.PI / 2, used: false });
        } else if (c < city.maxCol && !city.blockedEdges.has(edgeKey(c, r, c + 1, r)) && rand() < boostDensity) {
          boostPads.push({ x: nodeX(c) + STRIDE * 0.5, y: nodeY(r), angle: heist.safehouseOffset.col >= 0 ? 0 : Math.PI, used: false });
        }
      }
    }

    for (let t = 0; t < heist.trafficCount; t++) {
      const horiz = t % 2 === 0;
      const col = city.minCol + Math.floor(Math.random() * (city.maxCol - city.minCol + 1));
      const row = city.minRow + Math.floor(Math.random() * (city.maxRow - city.minRow + 1));
      if (col === 0 && row >= -1 && row <= 2) continue;
      if (col === city.safehouse.col && row === city.safehouse.row) continue;

      const dir = Math.random() < 0.5 ? 1 : -1;
      const laneOff = 38 * dir;
      traffic.push({
        horiz,
        dir,
        x: horiz ? nodeX(col) + (Math.random() - 0.5) * 200 : nodeX(col) + laneOff,
        y: horiz ? nodeY(row) - laneOff : nodeY(row) + (Math.random() - 0.5) * 200,
        heading: horiz ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2),
        speed: 125 + Math.random() * 55,
        color: TRAFFIC_COLORS[t % TRAFFIC_COLORS.length],
        hitCooldown: 0,
      });
    }
  }

  function startHeist(heist) {
    if (bustedTimeoutId) { clearTimeout(bustedTimeoutId); bustedTimeoutId = null; }
    currentHeist = heist;
    const stats = getPlayerStats();
    const car = getEquippedCar();

    clearFloatingTexts();
    buildCityForHeist(heist);
    populateCityProps(heist);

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

    const paint = getCarPaint(car);
    player = {
      x: city.startX,
      y: city.startY,
      vx: 0,
      vy: 0,
      heading: -Math.PI / 2,
      speed: 0,
      latSpeed: 0,
      driftAmount: 0,
      driftCharge: 0,
      isDrifting: false,
      skidTimer: 0,
      nitro: stats.maxNitro,
      maxNitro: stats.maxNitro,
      usingNitro: false,
      model: car.model,
      color: paint.color,
      stripe: paint.stripe,
      finish: paint.finish,
      bounce: 0,
      crewInside: 0,
      hitCooldown: 0,
      mesh: null,
    };

    crewMembers = CREW_PROFILES.map((profile, idx) => ({
      ...profile,
      idx,
      x: ROAD_W / 2 + 28,
      y: city.startY - 26 + idx * 24,
      delay: 0.4 + idx * 0.9,
      state: 'waiting',
      bobPhase: idx * 2.1,
      mesh: null,
    }));

    // ALL police spawn BEHIND you on the South avenue!
    policeCars = [];
    for (let i = 0; i < heist.policeCount; i++) {
      const isSwat = heist.hasSwat && i === heist.policeCount - 1;
      const laneOffset = i % 2 === 0 ? -36 : 36;
      policeCars.push({
        id: i,
        x: laneOffset,
        y: city.startY + 290 + i * 105,
        vx: 0,
        vy: 0,
        heading: -Math.PI / 2,
        maxSpeed: heist.policeSpeed * (isSwat ? 1.03 : 0.96 + (i % 3) * 0.025),
        turnRate: heist.policeTurnRate,
        sirenPhase: i * 1.8,
        isSwat,
        trailIdx: 0,
        path: [],
        pathTimer: 0,
        hitCooldown: 0,
        countedDodge: false,
        mesh: null,
      });
    }

    playerTrail = [{ x: player.x, y: player.y }];
    build3DWorld(heist);

    // Frame cinematic pickup angle looking at your 3D car & Robbery Building!
    camHeading = player.heading;
    camPos.set(player.x * S - 14, 11, player.y * S + 18);
    camLook.set(player.x * S + 5, 2.5, player.y * S);

    showOverlay(null);
    policeVignette.style.opacity = '0';
    els.hud.classList.remove('hidden');
    els.touchControls.classList.remove('hidden');
    minimapCanvas.classList.remove('hidden');
    els.turnWarning.classList.add('hidden');
    els.driftMeter.classList.add('hidden');
    els.hudHeistNum.textContent = `HEIST ${heist.id}/8 • ${heist.cityName.toUpperCase()}`;
    els.hudHeistName.textContent = heist.name;
    els.hudCrewCount.textContent = '0/3';
    els.hudCoins.textContent = '0';

    showBanner('GETAWAY PICKUP', `Crew sprinting out of ${heist.name}!`);
    window.HeistAudio.init();
    window.HeistAudio.playAlarmBeep();
  }

  function showBanner(badge, text, autoHideMs = 0) {
    if (bannerTimeoutId) { clearTimeout(bannerTimeoutId); bannerTimeoutId = null; }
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
    if (bannerTimeoutId) { clearTimeout(bannerTimeoutId); bannerTimeoutId = null; }
    els.actionBanner.classList.add('hidden');
  }

  function angleDiff(target, current) {
    const d = target - current;
    if (!Number.isFinite(d)) return 0;
    return Math.atan2(Math.sin(d), Math.cos(d));
  }

  // ================= MAIN UPDATE LOOP =================
  function update(dt) {
    globalTime += dt;
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 4.5);

    // Animate 3D roadblock strobes & safehouse volumetric sky beam
    roadblockStrobes.forEach((st) => {
      const red = Math.sin(globalTime * 11 + st.phase) > 0;
      st.mat.color.setHex(red ? 0xff2a2a : 0xfbbf24);
      if (st.mat.emissive) st.mat.emissive.setHex(red ? 0xff1e1e : 0xf59e0b);
    });
    if (safehouse3D) {
      gfx.animateSafehouse(safehouse3D, globalTime, dt);
    }

    // Update 3D Particle Rain around the active camera!
    const rainAnchorX = player && state !== 'menu' ? player.x * S : camLook.x;
    const rainAnchorZ = player && state !== 'menu' ? player.y * S : camLook.z;
    const rainVelX = player && state === 'chase' ? player.vx * S : 0;
    const rainVelZ = player && state === 'chase' ? player.vy * S : 0;
    gfx.updateRain(dt, rainAnchorX, rainAnchorZ, rainVelX, rainVelZ);

    // Update 3D particle pool
    for (let i = 0; i < particlePool.length; i++) {
      const p = particlePool[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 9 * dt;
      if (p.mesh.position.y < 0.25) p.mesh.position.y = 0.25;
      if (p.grow) {
        p.mesh.scale.multiplyScalar(1 + dt * 1.4);
      }
      p.mesh.material.opacity = Math.max(0, (p.life / p.maxLife) * 0.85);
    }

    if (state === 'menu') {
      const a = globalTime * 0.22;
      camPos.set(Math.cos(a) * 58, 34, -20 + Math.sin(a) * 58);
      camLook.set(0, 4, -20);
      camera.position.copy(camPos);
      camera.lookAt(camLook);
      window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });
      return;
    }

    if (state === 'paused') {
      window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });
      return;
    }

    if (state === 'pickup') updatePickupCutscene(dt);
    else if (state === 'chase') updateChase(dt);
    else if (state === 'arriving') updateArriving(dt);
    else if (state === 'busted') updateBusted(dt);
    else {
      window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });
    }

    updateFloatingCallouts(dt);
    drawCityMinimap();
  }

  function updatePickupCutscene(dt) {
    pickupPhaseTimer += dt;
    alarmTimer += dt;
    if (alarmTimer >= 0.65) {
      alarmTimer = 0;
      window.HeistAudio.playAlarmBeep();
    }

    robberyAlarmLight.intensity = Math.sin(globalTime * 15) > 0 ? 3.2 : 0.2;
    player.bounce = Math.max(0, player.bounce - dt * 5);

    let allBoarded = true;
    crewMembers.forEach((m) => {
      if (m.state === 'waiting') {
        allBoarded = false;
        if (pickupPhaseTimer >= m.delay) {
          m.state = 'running';
          if (m.mesh) m.mesh.visible = true;
          addFloatingText(m.x, m.y, `${m.name}: "${m.line}"`, '#fef08a');
        }
      } else if (m.state === 'running') {
        allBoarded = false;
        m.bobPhase += dt * 18;
        const targetX = player.x + 18;
        const targetY = player.y;
        const dx = targetX - m.x, dy = targetY - m.y;
        const dist = Math.hypot(dx, dy);

        if (Math.random() < 0.2) spawnParticles(m.x, m.y, '#4ade80', 1, 45, 3, 4);

        if (dist < 10) {
          m.state = 'boarded';
          if (m.mesh) m.mesh.visible = false;
          player.crewInside += 1;
          player.bounce = 1;
          if (player.mesh && player.mesh.userData.crewDots[m.idx]) {
            player.mesh.userData.crewDots[m.idx].visible = true;
          }
          els.hudCrewCount.textContent = `${player.crewInside}/3`;
          window.HeistAudio.playDoorSlam(m.idx);
          addFloatingText(player.x, player.y, `${m.name} IN! (${player.crewInside}/3)`, '#4ade80');
          showBanner(
            'CREW BOARDING',
            player.crewInside < 3
              ? `${m.name} jumped in! (${player.crewInside}/3 aboard)`
              : 'ALL 3 CREW IN — FLOOR IT!'
          );
        } else {
          m.x += (dx / dist) * 120 * dt;
          m.y += (dy / dist) * 120 * dt;
          if (m.mesh) {
            m.mesh.position.set(m.x * S, Math.abs(Math.sin(m.bobPhase)) * 0.4, m.y * S);
            m.mesh.rotation.y = -Math.atan2(dy, dx);
            m.mesh.userData.legL.rotation.z = Math.sin(m.bobPhase) * 0.6;
            m.mesh.userData.legR.rotation.z = -Math.sin(m.bobPhase) * 0.6;
          }
        }
      }
    });

    // Bring police rolling into view behind your car
    policeCars.forEach((cop, idx) => {
      cop.sirenPhase += dt * 10;
      if (pickupPhaseTimer > 1.0) {
        const stopY = city.startY + 215 + idx * 95;
        if (cop.y > stopY) cop.y -= 125 * dt;
      }
      syncPoliceMesh(cop, dt);
    });

    // Sync car suspension bounce & headlights
    if (player.mesh) {
      player.mesh.position.set(player.x * S, Math.sin(player.bounce * Math.PI) * 0.45, player.y * S);
    }
    updateHeadlightAndCompass(dt);

    // Smooth cinematic transition into behind-the-car 3D chase camera!
    const targetCam = new THREE.Vector3(player.x * S - 10 + pickupPhaseTimer * 3.2, 9.5, player.y * S + 17);
    const targetLook = new THREE.Vector3(player.x * S + 4 - pickupPhaseTimer * 1.2, 2.2, player.y * S - 6);
    camPos.lerp(targetCam, Math.min(1, dt * 4));
    camLook.lerp(targetLook, Math.min(1, dt * 4));
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    window.HeistAudio.updateChaseLoop(dt, {
      active: false,
      idling: true,
      speedRatio: 0,
      nitro: false,
      policeProximity: pickupPhaseTimer > 1.3 ? 0.45 : 0.12,
      driftIntensity: 0,
      carModel: player.model,
      throttle: false,
    });

    if (allBoarded && pickupPhaseTimer > 3.15) {
      state = 'chase';
      robberyAlarmLight.intensity = 0;
      player.vx = 0;
      player.vy = -270;
      window.HeistAudio.playTireScreech();
      window.HeistAudio.startChaseMusic();
      showBanner('FLOOR IT!', `Follow the green 3D arrow & sky beam to ${currentHeist.destination}!`, 3200);
    }

    updateHud();
  }

  function updateChase(dt) {
    chaseTime += dt;
    const stats = getPlayerStats();
    const heist = currentHeist;

    if (player.hitCooldown > 0) player.hitCooldown -= dt;
    if (boostTimer > 0) boostTimer -= dt;
    if (nitroSoundCooldown > 0) nitroSoundCooldown -= dt;

    // ===== 100% MANUAL 2D/3D CAR & HANDBRAKE DRIFT PHYSICS =====
    const fx = Math.cos(player.heading);
    const fy = Math.sin(player.heading);
    const rx = -fy;
    const ry = fx;

    let fwd = player.vx * fx + player.vy * fy;
    let lat = player.vx * rx + player.vy * ry;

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

    const steerInput = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const speedMag = Math.hypot(player.vx, player.vy);
    const handbrake = keys.drift || (keys.down && steerInput !== 0 && fwd > 220);

    const maxSpd = stats.maxSpeed + (player.usingNitro ? stats.nitroBonusSpeed : 0) + (boostTimer > 0 ? 155 : 0);
    if (keys.up || player.usingNitro || boostTimer > 0) {
      const accelBoost = player.usingNitro || boostTimer > 0 ? 1.8 : 1.0;
      fwd += stats.accel * accelBoost * dt;
      if (fwd > maxSpd) fwd += (maxSpd - fwd) * Math.min(1, dt * 6);
    } else if (keys.down && !handbrake) {
      if (fwd > 18) fwd = Math.max(0, fwd - stats.brakeForce * dt);
      else fwd = Math.max(-stats.reverseSpeed, fwd - stats.accel * 0.72 * dt);
    } else {
      fwd *= Math.pow(0.45, dt);
      if (Math.abs(fwd) < 4) fwd = 0;
    }

    if (handbrake && fwd > 180) fwd *= Math.pow(0.76, dt);

    if (steerInput !== 0 && speedMag > 12) {
      const steerFactor = Math.min(1, speedMag / 145);
      const revSign = fwd < -15 ? -1 : 1;
      const rate = handbrake ? stats.driftTurnRate : stats.turnRate;
      const dAng = steerInput * rate * steerFactor * revSign;
      player.heading += dAng * dt;
    }

    const nfx = Math.cos(player.heading);
    const nfy = Math.sin(player.heading);
    const nrx = -nfy;
    const nry = nfx;

    const prevVx = fx * fwd + rx * lat;
    const prevVy = fy * fwd + ry * lat;
    let newFwd = prevVx * nfx + prevVy * nfy;
    let newLat = prevVx * nrx + prevVy * nry;

    const grip = handbrake ? stats.driftGrip : stats.normalGrip;
    newLat *= Math.exp(-grip * dt);

    player.vx = nfx * newFwd + nrx * newLat;
    player.vy = nfy * newFwd + nry * newLat;
    player.speed = Math.hypot(player.vx, player.vy);
    player.latSpeed = Math.abs(newLat);

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    const hitWall = resolveCityCollisions(player, 20, true);
    if (hitWall) player.driftCharge = Math.max(0, player.driftCharge - 0.8);

    // Drift detection & Mini-Turbo
    const wasDrifting = player.isDrifting;
    const slipRatio = Math.min(1, Math.max(0, (player.latSpeed - 55) / 185));
    player.isDrifting = (slipRatio > 0.16 && player.speed > 135) || (handbrake && steerInput !== 0 && player.speed > 155);
    player.driftAmount += ((player.isDrifting ? Math.max(0.35, slipRatio) : 0) - player.driftAmount) * Math.min(1, dt * 10);

    if (player.isDrifting) {
      player.driftCharge = Math.min(2.6, player.driftCharge + dt * (0.95 + slipRatio * 0.95));
      player.nitro = Math.min(player.maxNitro, player.nitro + dt * 13);
    } else {
      if (wasDrifting && player.driftCharge >= 0.55) {
        const tier = player.driftCharge >= 2.0 ? 3 : player.driftCharge >= 1.2 ? 2 : 1;
        const boostDur = tier === 3 ? 1.3 : tier === 2 ? 0.9 : 0.58;
        const bonusCoins = tier * 5;
        boostTimer = Math.max(boostTimer, boostDur);
        player.nitro = Math.min(player.maxNitro, player.nitro + tier * 10);
        runCoins += bonusCoins;
        els.hudCoins.textContent = runCoins.toLocaleString();
        window.HeistAudio.playBoostPad();

        const label = tier === 3 ? `ULTRA DRIFT! +${bonusCoins}` : tier === 2 ? `SUPER DRIFT! +${bonusCoins}` : `DRIFT BOOST! +${bonusCoins}`;
        const col = tier === 3 ? '#e879f9' : tier === 2 ? '#fb923c' : '#38bdf8';
        addFloatingText(player.x, player.y, label, col);
        spawnParticles(player.x - nfx * 24, player.y - nfy * 24, col, 14, 180, 5, 6);
      }
      player.driftCharge = 0;
    }

    // 3D Tire Skid Marks & Smoke / Sparks
    const rearCX = player.x - nfx * 22;
    const rearCY = player.y - nfy * 22;
    player.skidTimer -= dt;
    if (player.driftAmount > 0.22 && player.skidTimer <= 0) {
      player.skidTimer = 0.03;
      spawn3DSkid(rearCX - nrx * 13, rearCY - nry * 13, player.heading);
      spawn3DSkid(rearCX + nrx * 13, rearCY + nry * 13, player.heading);
      spawnParticles(rearCX - nrx * 13, rearCY - nry * 13, 'rgba(226,232,240,0.6)', 1, 45, 5, 4);
      spawnParticles(rearCX + nrx * 13, rearCY + nry * 13, 'rgba(226,232,240,0.6)', 1, 45, 5, 4);
      if (player.driftCharge >= 0.55) {
        const sc = player.driftCharge >= 2.0 ? '#e879f9' : player.driftCharge >= 1.2 ? '#fb923c' : '#38bdf8';
        spawnParticles(rearCX, rearCY, sc, 2, 120, 3.5, 5);
      }
    }

    if (player.usingNitro || boostTimer > 0) {
      spawnParticles(rearCX, rearCY, Math.random() < 0.5 ? '#38bdf8' : '#f97316', 1, 80, 4.5, 3);
    }

    const currentMph = Math.round(player.speed * 0.19);
    if (currentMph > topSpeedMph) topSpeedMph = currentMph;

    // Sync 3D Player Car Mesh (with subtle body roll into turns & wheel spin!)
    if (player.mesh) {
      player.mesh.position.set(player.x * S, 0, player.y * S);
      player.mesh.rotation.y = -player.heading;
      player.mesh.rotation.x = Math.max(-0.14, Math.min(0.14, newLat * 0.00055)); // body roll!
      const ud = player.mesh.userData;
      ud.wheels.forEach((w) => { w.rotation.z -= player.speed * dt * 0.04; });
      if (ud.nitroMesh) {
        const on = player.usingNitro || boostTimer > 0;
        ud.nitroMesh.visible = on;
        if (on) ud.nitroMesh.scale.set(0.85 + Math.random() * 0.45, 1, 1);
      }
      if (ud.rainLight) {
        ud.rainLight.material.emissive.setHex(Math.sin(globalTime * 16) > 0 ? 0xef4444 : 0x330000);
      }
    }

    // ===== COINS & BOOST PADS =====
    for (let i = 0; i < roadCoins.length; i++) {
      const c = roadCoins[i];
      if (c.collected) continue;
      if (c.mesh) c.mesh.rotation.y += dt * 3.8;
      if (Math.hypot(player.x - c.x, player.y - c.y) < 34) {
        c.collected = true;
        if (c.mesh) c.mesh.visible = false;
        runCoins += c.value;
        els.hudCoins.textContent = runCoins.toLocaleString();
        window.HeistAudio.playCoin();
        spawnParticles(c.x, c.y, '#fde047', 6, 110, 3.5, 6);
        addFloatingText(c.x, c.y, `+${c.value}`, '#fde047');
      }
    }

    for (let i = 0; i < boostPads.length; i++) {
      const b = boostPads[i];
      if (b.used) continue;
      if (Math.hypot(player.x - b.x, player.y - b.y) < 42) {
        b.used = true;
        if (b.mesh) b.mesh.material.opacity = 0.2;
        boostTimer = Math.max(boostTimer, 1.15);
        player.nitro = Math.min(player.maxNitro, player.nitro + 22);
        window.HeistAudio.playBoostPad();
        addFloatingText(b.x, b.y, 'TURBO PAD!', '#4ade80');
      }
    }

    // ===== CIVILIAN TRAFFIC (WITH DISTANCE CULLING FOR 60 FPS ON LEVEL 8!) =====
    const minWorldX = city.minCol * STRIDE - ROAD_W * 0.4;
    const maxWorldX = city.maxCol * STRIDE + ROAD_W * 0.4;
    const minWorldY = city.minRow * STRIDE - ROAD_W * 0.4;
    const maxWorldY = city.maxRow * STRIDE + ROAD_W * 0.4;

    traffic.forEach((t) => {
      if (t.hitCooldown > 0) t.hitCooldown -= dt;
      const dxP = player.x - t.x;
      const dyP = player.y - t.y;
      const distSqP = dxP * dxP + dyP * dyP;
      const nearPlayer = distSqP < 2000 * 2000; // 200m visibility radius (beyond fog!)

      if (t.mesh) t.mesh.visible = nearPlayer;
      if (!nearPlayer) return;

      const prevX = t.x, prevY = t.y;
      if (t.horiz) {
        t.x += t.dir * t.speed * dt;
        if (t.x > maxWorldX) t.x = minWorldX;
        if (t.x < minWorldX) t.x = maxWorldX;
      } else {
        t.y += t.dir * t.speed * dt;
        if (t.y > maxWorldY) t.y = minWorldY;
        if (t.y < minWorldY) t.y = maxWorldY;
      }

      for (let r = 0; r < city.roadblocks.length; r++) {
        const rb = city.roadblocks[r];
        if (Math.abs(t.x - rb.x) < rb.halfW + 32 && Math.abs(t.y - rb.y) < rb.halfH + 32) {
          t.x = prevX; t.y = prevY; t.dir *= -1; t.heading += Math.PI;
          break;
        }
      }

      if (t.mesh) {
        t.mesh.position.set(t.x * S, 0, t.y * S);
        t.mesh.rotation.y = -t.heading;
      }

      if (t.hitCooldown <= 0 && distSqP < 42 * 42) {
        t.hitCooldown = 0.65;
        player.vx *= 0.56;
        player.vy *= 0.56;
        player.driftCharge = 0;
        screenShake = 1.2;
        window.HeistAudio.playHit();
        spawnParticles((player.x + t.x) * 0.5, (player.y + t.y) * 0.5, '#fb923c', 10, 170, 4, 6);
        addFloatingText(player.x, player.y, 'TRAFFIC CRASH!', '#f87171');
      }
    });

    // ===== BREADCRUMB TRAIL & REAR-PURSUIT POLICE AI =====
    const lastTrail = playerTrail[playerTrail.length - 1];
    if (!lastTrail || Math.hypot(player.x - lastTrail.x, player.y - lastTrail.y) > 72) {
      playerTrail.push({ x: player.x, y: player.y });
      if (playerTrail.length > 650) {
        playerTrail.shift();
        policeCars.forEach((c) => { c.trailIdx = Math.max(0, c.trailIdx - 1); });
      }
    }

    const pCol = Math.round(player.x / STRIDE);
    const pRow = Math.round(player.y / STRIDE);
    const pFwdX = Math.cos(player.heading);
    const pFwdY = Math.sin(player.heading);
    let closestCopDist = 99999;
    let closestCop = null;

    policeCars.forEach((cop) => {
      cop.sirenPhase += dt * 11;
      if (cop.hitCooldown > 0) cop.hitCooldown -= dt;
      cop.pathTimer -= dt;

      const distToPlayer = Math.hypot(player.x - cop.x, player.y - cop.y);
      if (distToPlayer < closestCopDist) {
        closestCopDist = distToPlayer;
        closestCop = cop;
      }

      while (cop.trailIdx < playerTrail.length - 1) {
        const wp = playerTrail[cop.trailIdx];
        if (Math.hypot(wp.x - cop.x, wp.y - cop.y) < 95) cop.trailIdx++;
        else break;
      }

      let targetX = player.x;
      let targetY = player.y;
      const trailPt = playerTrail[cop.trailIdx];
      const distToTrail = trailPt ? Math.hypot(trailPt.x - cop.x, trailPt.y - cop.y) : 9999;

      if (trailPt && cop.trailIdx < playerTrail.length - 1 && distToTrail < 440) {
        targetX = trailPt.x;
        targetY = trailPt.y;
      } else {
        if (cop.pathTimer <= 0) {
          cop.pathTimer = 0.36 + Math.random() * 0.14;
          cop.path = findGridPath(Math.round(cop.x / STRIDE), Math.round(cop.y / STRIDE), pCol, pRow);
        }
        const sameVert = Math.abs(cop.x - player.x) < ROAD_W * 0.5 && Math.abs(Math.round(cop.x / STRIDE) * STRIDE - cop.x) < ROAD_W * 0.45;
        const sameHoriz = Math.abs(cop.y - player.y) < ROAD_W * 0.5 && Math.abs(Math.round(cop.y / STRIDE) * STRIDE - cop.y) < ROAD_W * 0.45;
        if (!(distToPlayer < 420 && (sameVert || sameHoriz)) && cop.path && cop.path.length > 1) {
          targetX = nodeX(cop.path[1].col);
          targetY = nodeY(cop.path[1].row);
        } else {
          targetX = player.x - pFwdX * 36;
          targetY = player.y - pFwdY * 36;
        }
      }

      // Anti-head-on guard
      const toCopX = cop.x - player.x;
      const toCopY = cop.y - player.y;
      const aheadDot = (toCopX * pFwdX + toCopY * pFwdY) / Math.max(1, distToPlayer);
      const facingDot = Math.cos(cop.heading) * pFwdX + Math.sin(cop.heading) * pFwdY;
      const isHeadOn = distToPlayer < 360 && aheadDot > 0.45 && facingDot < -0.25 && player.speed > 100;

      if (isHeadOn) {
        const sideSign = (toCopX * -pFwdY + toCopY * pFwdX) >= 0 ? 1 : -1;
        targetX = cop.x + (-pFwdY * sideSign) * 180 - pFwdX * 80;
        targetY = cop.y + (pFwdX * sideSign) * 180 - pFwdY * 80;
      }

      const desiredHeading = Math.atan2(targetY - cop.y, targetX - cop.x);
      const diff = angleDiff(desiredHeading, cop.heading);
      cop.heading += Math.max(-cop.turnRate * dt, Math.min(cop.turnRate * dt, diff * 4.5 * dt));

      const cornerSlow = Math.abs(diff) > 0.7 ? 0.66 : 1.0;
      // Early heists (1-2) have zero unfair rubber-banding; higher heists scale up pursuit speed & acceleration!
      const diffScale = Math.max(0, (currentHeist.difficulty - 2) / 6);
      const farBoost = distToPlayer > 1150 ? (1.0 + 0.18 * diffScale) : distToPlayer > 720 ? (1.0 + 0.10 * diffScale) : 1.0;
      const desiredSpd = cop.maxSpeed * cornerSlow * farBoost * (isHeadOn ? 0.45 : 1.0);

      const cfx = Math.cos(cop.heading), cfy = Math.sin(cop.heading);
      const crx = -cfy, cry = cfx;
      let cFwd = cop.vx * cfx + cop.vy * cfy;
      let cLat = cop.vx * crx + cop.vy * cry;
      const copAccel = 2.0 + (currentHeist.difficulty - 1) * 0.34;
      cFwd += (desiredSpd - cFwd) * Math.min(1, dt * copAccel);
      cLat *= Math.exp(-4.2 * dt);

      cop.vx = cfx * cFwd + crx * cLat;
      cop.vy = cfy * cFwd + cry * cLat;
      cop.x += cop.vx * dt;
      cop.y += cop.vy * dt;

      resolveCityCollisions(cop, 20, false);
      syncPoliceMesh(cop, dt);

      if (Math.abs(cLat) > 75 && Math.random() < 0.35) {
        spawnParticles(cop.x - cfx * 20, cop.y - cfy * 20, 'rgba(203,213,225,0.5)', 1, 45, 4, 3);
      }

      if (distToPlayer < 115 && !cop.countedDodge) { cop.countedDodge = true; copsDodged += 1; }
      else if (distToPlayer > 240) cop.countedDodge = false;

      if (distToPlayer < 39) triggerBusted();
    });

    if (state !== 'chase') return;

    // Live 3D dynamic red/blue siren illumination from closest police cruiser!
    if (closestCop && closestCopDist < 550) {
      const redOn = Math.sin(closestCop.sirenPhase) > 0;
      policeSirenLight.position.set(closestCop.x * S, 4.5, closestCop.y * S);
      policeSirenLight.color.setHex(redOn ? 0xef4444 : 0x3b82f6);
      policeSirenLight.intensity = Math.max(0, (1 - closestCopDist / 550) * 3.6);
    } else {
      policeSirenLight.intensity = 0;
    }

    // 3D Police Helicopter circling overhead on Levels 6-8
    if (chopper3D) {
      chopperAngle += dt * 1.1;
      chopper3D.position.set(
        player.x * S + Math.cos(chopperAngle) * 18,
        30,
        player.y * S + Math.sin(chopperAngle) * 18
      );
      chopper3D.rotation.y = -chopperAngle - Math.PI / 2;
      chopper3D.userData.rotor.rotation.y += dt * 28;
    }

    // WIN CONDITION
    const distToSafehouse = Math.hypot(player.x - city.safehouse.x, player.y - city.safehouse.y);
    if (distToSafehouse < 92) {
      triggerArrival();
      return;
    }

    // Update 3D Chase Camera, Headlights, Floating Compass Arrow & Vignette
    updateHeadlightAndCompass(dt);
    update3DChaseCamera(dt);
    updatePoliceDangerVignette(closestCopDist);

    // Custom engine audio (V4 Prius, V8 Mustang, Turbo WRX, V12 F1) + siren + drift screech
    const speedRatio = player.speed / Math.max(1, stats.maxSpeed);
    const proximity = Math.max(0, Math.min(1, 1 - closestCopDist / 650));
    window.HeistAudio.updateChaseLoop(dt, {
      active: true,
      idling: false,
      speedRatio,
      nitro: player.usingNitro || boostTimer > 0,
      policeProximity: proximity,
      driftIntensity: player.driftAmount,
      carModel: player.model,
      throttle: keys.up && !player.isDrifting,
    });

    updateDriftHud();
    updateHud(closestCopDist, distToSafehouse);
  }

  function syncPoliceMesh(cop, dt) {
    if (!cop.mesh) return;
    cop.mesh.position.set(cop.x * S, 0, cop.y * S);
    cop.mesh.rotation.y = -cop.heading;
    const redOn = Math.sin(cop.sirenPhase) > 0;
    const ud = cop.mesh.userData;
    ud.redMat.color.setHex(redOn ? 0xff2a2a : 0x450a0a);
    ud.blueMat.color.setHex(!redOn ? 0x3b82f6 : 0x172554);
    if (ud.redMat.emissive) ud.redMat.emissiveIntensity = redOn ? 4.4 : 0.15;
    if (ud.blueMat.emissive) ud.blueMat.emissiveIntensity = !redOn ? 4.4 : 0.15;
    const spd = Math.hypot(cop.vx, cop.vy);
    ud.wheels.forEach((w) => { w.rotation.z -= spd * dt * 0.04; });
  }

  function updateHeadlightAndCompass(dt) {
    const fx = Math.cos(player.heading);
    const fy = Math.sin(player.heading);
    playerHeadlight.position.set((player.x + fx * 42) * S, 2.2, (player.y + fy * 42) * S);

    if (compassArrow3D) {
      const dx = city.safehouse.x - player.x;
      const dy = city.safehouse.y - player.y;
      const dist = Math.hypot(dx, dy);
      compassArrow3D.visible = dist > 120 && (state === 'chase' || state === 'pickup');
      compassArrow3D.position.set(player.x * S, 4.3 + Math.sin(globalTime * 6) * 0.35, player.y * S);
      compassArrow3D.rotation.y = -Math.atan2(dy, dx);
    }
  }

  function update3DChaseCamera(dt) {
    // Smoothly align chase camera behind the car's heading (with natural lag during 90° drifts!)
    const hDiff = angleDiff(player.heading, camHeading);
    camHeading += hDiff * Math.min(1, dt * (player.isDrifting ? 3.2 : 5.4));

    const fx = Math.cos(camHeading);
    const fz = Math.sin(camHeading);
    const px = player.x * S;
    const pz = player.y * S;

    const boosting = player.usingNitro || boostTimer > 0;
    const targetFov = cameraMode === 1 ? (boosting ? 78 : 68) : (boosting ? 72 : 62);
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();

    let desiredPos, desiredLook;
    if (cameraMode === 0) {
      // Classic 3D Action Chase Cam
      const distBack = boosting ? 20.5 : 18.2;
      const height = 10.6;
      desiredPos = new THREE.Vector3(px - fx * distBack, height, pz - fz * distBack);
      desiredLook = new THREE.Vector3(px + fx * 11, 2.1, pz + fz * 11);
    } else if (cameraMode === 1) {
      // Low Visceral Street Cam
      const distBack = boosting ? 13.5 : 11.8;
      desiredPos = new THREE.Vector3(px - fx * distBack, 5.2, pz - fz * distBack);
      desiredLook = new THREE.Vector3(px + fx * 16, 1.8, pz + fz * 16);
    } else {
      // High 3D Overhead Cam (huge city visibility)
      desiredPos = new THREE.Vector3(px - fx * 14, 38, pz - fz * 14);
      desiredLook = new THREE.Vector3(px + fx * 6, 0.5, pz + fz * 6);
    }

    camPos.lerp(desiredPos, Math.min(1, dt * 7.5));
    camLook.lerp(desiredLook, Math.min(1, dt * 9.0));

    let sx = 0, sy = 0;
    if (screenShake > 0.02) {
      sx = (Math.random() - 0.5) * screenShake;
      sy = (Math.random() - 0.5) * screenShake;
    }
    camera.position.set(camPos.x + sx, camPos.y + sy, camPos.z);
    camera.lookAt(camLook);
  }

  function updatePoliceDangerVignette(minDist) {
    if (minDist < 260 || state === 'busted') {
      const flashRed = Math.sin(globalTime * 16) > 0;
      const intensity = state === 'busted' ? 0.36 : (1 - minDist / 260) * 0.28;
      const col = flashRed ? `rgba(239, 68, 68, ${intensity})` : `rgba(59, 130, 246, ${intensity})`;
      policeVignette.style.background = `radial-gradient(circle at 50% 50%, transparent 45%, ${col} 100%)`;
      policeVignette.style.opacity = '1';
    } else {
      policeVignette.style.opacity = '0';
    }
  }

  function updateFloatingCallouts(dt) {
    const v = new THREE.Vector3();
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt;
      ft.y += 3.2 * dt;
      if (ft.life <= 0) {
        ft.el.remove();
        floatingTexts.splice(i, 1);
        continue;
      }
      v.set(ft.x, ft.y, ft.z).project(camera);
      if (v.z > 1) {
        ft.el.style.opacity = '0';
      } else {
        const sx = (v.x * 0.5 + 0.5) * W;
        const sy = (-v.y * 0.5 + 0.5) * H;
        ft.el.style.left = sx + 'px';
        ft.el.style.top = sy + 'px';
        ft.el.style.opacity = String(Math.max(0, ft.life / ft.maxLife));
      }
    }
  }

  function updateDriftHud() {
    els.turnWarning.classList.add('hidden');
    if (player.isDrifting && player.driftAmount > 0.2) {
      els.driftMeter.classList.remove('hidden');
      const pct = Math.min(100, Math.round((player.driftCharge / 2.2) * 100));
      els.driftBarFill.style.width = pct + '%';
      els.driftMeter.classList.remove('tier-orange', 'tier-purple');
      if (player.driftCharge >= 2.0) {
        els.driftMeter.classList.add('tier-purple');
        els.driftMeterLabel.textContent = '⚡ ULTRA DRIFT READY!';
      } else if (player.driftCharge >= 1.2) {
        els.driftMeter.classList.add('tier-orange');
        els.driftMeterLabel.textContent = '🔥 SUPER DRIFT!';
      } else if (player.driftCharge >= 0.55) {
        els.driftMeterLabel.textContent = '💨 DRIFT BOOST READY';
      } else {
        els.driftMeterLabel.textContent = '💨 DRIFTING...';
      }
    } else {
      els.driftMeter.classList.add('hidden');
    }
  }

  function triggerBusted() {
    if (state !== 'chase') return;
    state = 'busted';
    bustedTimer = 0;
    screenShake = 1.8;
    els.turnWarning.classList.add('hidden');
    els.driftMeter.classList.add('hidden');
    window.HeistAudio.playBusted();
    window.HeistAudio.stopContinuousLoops();

    spawnParticles(player.x, player.y, '#ef4444', 18, 220, 5, 7);
    spawnParticles(player.x, player.y, '#3b82f6', 18, 220, 5, 7);
    showBanner('BUSTED!', 'The police caught your getaway car!');

    if (runCoins > 0) { save.coins += runCoins; persistSave(); }

    if (bustedTimeoutId) clearTimeout(bustedTimeoutId);
    bustedTimeoutId = setTimeout(() => {
      bustedTimeoutId = null;
      if (state !== 'busted') return;
      hideBanner();
      const totalStraight = Math.hypot(city.safehouse.x - city.startX, city.safehouse.y - city.startY);
      const remDist = Math.hypot(city.safehouse.x - player.x, city.safehouse.y - player.y);
      const pct = Math.min(99, Math.max(0, Math.round((1 - remDist / Math.max(1, totalStraight)) * 100)));

      els.loseSubtitle.textContent = `Police intercepted your car before you reached ${currentHeist.destination}.`;
      els.loseHeistLabel.textContent = `Robbery #${currentHeist.id}: ${currentHeist.name}`;
      els.losePercentLabel.textContent = `${pct}% to ${currentHeist.destination}`;
      els.loseBarFill.style.width = pct + '%';
      els.loseRemainingText.textContent = `${Math.max(1, Math.round(remDist / PIXELS_PER_METER))}m away from ${currentHeist.destination}`;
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
    policeVignette.style.opacity = '0';
    policeSirenLight.intensity = 0;
    window.HeistAudio.playWin();
    window.HeistAudio.stopContinuousLoops();
    showBanner('SAFEHOUSE REACHED!', `Pulling into ${currentHeist.destination} — Crew safe!`);

    const driveInZ = (safehouse3D && safehouse3D.userData && safehouse3D.userData.driveInZ) || -11;
    const goalX = city.safehouse.x;
    const goalY = city.safehouse.y + driveInZ / S;

    crewMembers.forEach((m, idx) => {
      m.x = player.x;
      m.y = player.y;
      m.targetX = goalX + (idx - 1) * 34;
      m.targetY = city.safehouse.y - 25 + (idx % 2) * 16;
      m.state = 'celebrating';
      if (m.mesh) {
        m.mesh.position.set(m.x * S, 0, m.y * S);
        m.mesh.visible = true;
      }
    });

    ['#22c55e', '#fde047', '#38bdf8', '#f97316'].forEach((col) => {
      spawnParticles(city.safehouse.x, city.safehouse.y - 60, col, 12, 220, 5, 10);
    });
  }

  function updateArriving(dt) {
    arrivalTimer += dt;
    window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });
    const driveInZ = (safehouse3D && safehouse3D.userData && safehouse3D.userData.driveInZ) || -11;
    const targetX = city.safehouse.x;
    const targetY = city.safehouse.y + driveInZ / S;

    player.vx *= Math.pow(0.08, dt);
    player.vy *= Math.pow(0.08, dt);
    player.x += (targetX - player.x) * Math.min(1, dt * 2.6);
    player.y += (targetY - player.y) * Math.min(1, dt * 2.6);
    // Smoothly align car nose straight into the tunnel / garage / ferry / hangar (-PI/2 = North)!
    const dh = angleDiff(-Math.PI / 2, player.heading);
    player.heading += dh * Math.min(1, dt * 5.0);
    if (player.mesh) {
      player.mesh.position.set(player.x * S, 0, player.y * S);
      player.mesh.rotation.y = -player.heading;
      if (player.mesh.userData.nitroMesh) player.mesh.userData.nitroMesh.visible = false;
    }

    policeCars.forEach((cop) => {
      cop.sirenPhase += dt * 10;
      cop.vx *= Math.pow(0.1, dt); cop.vy *= Math.pow(0.1, dt);
      cop.x += cop.vx * dt; cop.y += cop.vy * dt;
      syncPoliceMesh(cop, dt);
    });

    if (arrivalTimer > 0.3) {
      crewMembers.forEach((m) => {
        m.bobPhase += dt * 16;
        m.x += (m.targetX - m.x) * Math.min(1, dt * 5);
        m.y += (m.targetY - m.y) * Math.min(1, dt * 5);
        if (m.mesh) {
          m.mesh.position.set(m.x * S, Math.abs(Math.sin(m.bobPhase)) * 1.1, m.y * S);
          m.mesh.rotation.y += dt * 4;
        }
      });
    }

    // Cinematic victory camera positioned in front of the 3D destination portal watching you drive straight inside!
    const sweep = Math.sin(arrivalTimer * 1.4) * 9.5;
    camPos.lerp(new THREE.Vector3(city.safehouse.x * S + sweep, 9.5, city.safehouse.y * S + 16.5), Math.min(1, dt * 4));
    camLook.lerp(new THREE.Vector3(city.safehouse.x * S, 3.6, city.safehouse.y * S + driveInZ * 0.65), Math.min(1, dt * 5));
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    if (Math.random() < 0.25) {
      spawnParticles(city.safehouse.x + (Math.random() - 0.5) * 140, city.safehouse.y - 40 + (Math.random() - 0.5) * 120, '#fde047', 4, 140, 4, 10);
    }

    if (arrivalTimer >= 1.55) openWinScreen();
  }

  function updateBusted(dt) {
    bustedTimer += dt;
    window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });
    player.vx *= Math.pow(0.05, dt); player.vy *= Math.pow(0.05, dt);
    player.x += player.vx * dt; player.y += player.vy * dt;
    if (player.mesh) player.mesh.position.set(player.x * S, 0, player.y * S);
    policeCars.forEach((cop) => {
      cop.sirenPhase += dt * 16;
      syncPoliceMesh(cop, dt);
    });
    updatePoliceDangerVignette(0);
  }

  function openWinScreen() {
    state = 'win';
    hideBanner();

    const heist = currentHeist;
    const heistPayout = heist.reward;
    const parTime = city.totalRouteDist / 310;
    const speedBonus = Math.max(30, Math.round(Math.max(0, (parTime - chaseTime + 8) * 12) + heist.difficulty * 25));
    const totalEarned = heistPayout + runCoins + speedBonus;

    save.coins += totalEarned;
    if (!save.cleared.includes(heist.id)) save.cleared.push(heist.id);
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
    function tickCoins(now) {
      const p = Math.min(1, (now - animStart) / 900);
      const eased = 1 - Math.pow(1 - p, 3);
      const shownEarned = Math.round(totalEarned * eased);
      els.winTotalEarned.textContent = `+${shownEarned.toLocaleString()} coins`;
      els.winNewBank.textContent = `${(startBank + shownEarned).toLocaleString()} coins`;
      if (p < 1 && state === 'win') requestAnimationFrame(tickCoins);
    }
    requestAnimationFrame(tickCoins);
  }

  function updateHud(closestCopDist = 300, distToSafehouse = 1500) {
    if (!player) return;
    const heist = currentHeist;
    const totalStraight = Math.max(1, Math.hypot(city.safehouse.x - city.startX, city.safehouse.y - city.startY));
    const remDist = state === 'pickup' ? totalStraight : distToSafehouse;
    const progressPct = Math.max(0, Math.min(100, (1 - remDist / totalStraight) * 100));

    const copMeters = Math.max(0, Math.round(closestCopDist / PIXELS_PER_METER));
    const destMeters = Math.max(0, Math.round(remDist / PIXELS_PER_METER));
    const copPct = Math.max(2, Math.min(progressPct - 2, progressPct - (copMeters / Math.max(40, totalStraight / PIXELS_PER_METER)) * 100));

    els.hudSpeed.textContent = Math.round(player.speed * 0.19);
    els.hudNitroFill.style.width = `${Math.round((player.nitro / player.maxNitro) * 100)}%`;
    els.hudDestName.textContent = `→ ${heist.destination.toUpperCase()} (${destMeters}m)`;

    els.trackerFill.style.width = `${progressPct}%`;
    els.trackerPlayer.style.left = `${Math.max(4, Math.min(97, progressPct))}%`;
    els.trackerPolice.style.left = `${Math.max(2, Math.min(94, copPct))}%`;

    if (state === 'pickup') {
      els.hudPoliceGap.textContent = 'POLICE INBOUND!';
      els.hudPoliceGap.classList.add('danger');
    } else if (copMeters <= 20) {
      els.hudPoliceGap.textContent = `⚠ POLICE RIGHT ON YOU: ${copMeters}m!`;
      els.hudPoliceGap.classList.add('danger');
    } else {
      els.hudPoliceGap.textContent = `POLICE: ${copMeters}m AWAY`;
      els.hudPoliceGap.classList.remove('danger');
    }
  }

  // ================= 2D CITY MINIMAP (BOTTOM-LEFT OVERLAY CANVAS) =================
  function drawCityMinimap() {
    if (minimapCanvas.classList.contains('hidden')) return;
    const sz = minimapCanvas.width;
    const c = mmCtx;
    c.clearRect(0, 0, sz, sz);

    const minX = city.minCol * STRIDE - ROAD_W / 2;
    const maxX = city.maxCol * STRIDE + ROAD_W / 2;
    const minY = city.minRow * STRIDE - ROAD_W / 2;
    const maxY = city.maxRow * STRIDE + ROAD_W / 2;
    const worldSpan = Math.max(maxX - minX, maxY - minY);
    const pad = 10;
    const scale = (sz - pad * 2) / worldSpan;

    const toMapX = (wx) => pad + (wx - minX) * scale + (sz - pad * 2 - (maxX - minX) * scale) * 0.5;
    const toMapY = (wy) => pad + (wy - minY) * scale + (sz - pad * 2 - (maxY - minY) * scale) * 0.5;

    c.fillStyle = 'rgba(9, 13, 22, 0.88)';
    c.fillRect(0, 0, sz, sz);
    c.strokeStyle = 'rgba(148, 163, 184, 0.38)';
    c.lineWidth = 2;
    c.strokeRect(1, 1, sz - 2, sz - 2);

    // City street grid
    c.strokeStyle = 'rgba(148, 163, 184, 0.32)';
    c.lineWidth = Math.max(1.2, ROAD_W * scale);
    for (let col = city.minCol; col <= city.maxCol; col++) {
      c.beginPath();
      c.moveTo(toMapX(nodeX(col)), toMapY(nodeY(city.minRow)));
      c.lineTo(toMapX(nodeX(col)), toMapY(nodeY(city.maxRow)));
      c.stroke();
    }
    for (let row = city.minRow; row <= city.maxRow; row++) {
      c.beginPath();
      c.moveTo(toMapX(nodeX(city.minCol)), toMapY(nodeY(row)));
      c.lineTo(toMapX(nodeX(city.maxCol)), toMapY(nodeY(row)));
      c.stroke();
    }

    // Bright red roadblock bars
    c.strokeStyle = '#ef4444';
    c.lineWidth = 2.6;
    city.roadblocks.forEach((rb) => {
      const rx = toMapX(rb.x), ry = toMapY(rb.y);
      const halfBar = Math.max(3, (ROAD_W * 0.55) * scale);
      c.beginPath();
      if (rb.horizontalBar) { c.moveTo(rx - halfBar, ry); c.lineTo(rx + halfBar, ry); }
      else { c.moveTo(rx, ry - halfBar); c.lineTo(rx, ry + halfBar); }
      c.stroke();
    });

    // Pulsing green Safehouse beacon
    const sx = toMapX(city.safehouse.x), sy = toMapY(city.safehouse.y);
    const ringR = 7 + Math.sin(globalTime * 6) * 2.5;
    c.strokeStyle = 'rgba(74, 222, 128, 0.8)';
    c.lineWidth = 2;
    c.beginPath(); c.arc(sx, sy, ringR, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#22c55e';
    c.beginPath(); c.arc(sx, sy, 5, 0, Math.PI * 2); c.fill();

    // Police flashing dots
    policeCars.forEach((cop) => {
      c.fillStyle = Math.sin(cop.sirenPhase) > 0 ? '#ef4444' : '#3b82f6';
      c.beginPath(); c.arc(toMapX(cop.x), toMapY(cop.y), 4, 0, Math.PI * 2); c.fill();
    });

    // Player arrow
    if (player) {
      c.save();
      c.translate(toMapX(player.x), toMapY(player.y));
      c.rotate(player.heading);
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(6.5, 0); c.lineTo(-4.5, -4.5); c.lineTo(-4.5, 4.5);
      c.closePath();
      c.fill();
      c.restore();
    }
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

  if (els.btnGfx) els.btnGfx.addEventListener('click', toggleGraphicsMode);
  els.btnCam.addEventListener('click', cycleCamera);
  els.btnPause.addEventListener('click', togglePause);
  els.btnMute.addEventListener('click', handleToggleMute);
  els.btnMenuSound.addEventListener('click', handleToggleMute);
  els.btnMusic.addEventListener('click', handleToggleMusic);

  if (els.paintBodyCustom) {
    els.paintBodyCustom.addEventListener('input', (e) => applyPaintPatch({ color: e.target.value }));
  }
  if (els.paintStripeCustom) {
    els.paintStripeCustom.addEventListener('input', (e) => applyPaintPatch({ stripe: e.target.value }));
  }
  if (els.paintFinishRow) {
    els.paintFinishRow.querySelectorAll('.finish-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyPaintPatch({ finish: btn.dataset.finish }));
    });
  }
  if (els.btnPaintReset) {
    els.btnPaintReset.addEventListener('click', () => {
      const car = getEquippedCar();
      if (save.carPaints) delete save.carPaints[car.id];
      persistSave();
      renderGarage();
    });
  }

  // ================= MAIN LOOP (RESILIENT rAF SCHEDULING) =================
  let lastTs = performance.now();
  function loop(ts) {
    requestAnimationFrame(loop);
    try {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      update(dt);

      if (garagePreview && els.garageOverlay && !els.garageOverlay.classList.contains('hidden')) {
        garagePreview.render(dt);
      }

      gfx.renderFrame({
        time: globalTime,
        camLookTarget: camLook,
        groundObjectsToHide,
      });
    } catch (err) {
      console.error('Gotta Go Faster loop error:', err);
    }
  }

  updateSoundButtons();
  openMenu();
  requestAnimationFrame(loop);
})();
