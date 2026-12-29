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
      gridCols: 2,
      gridRows: 4,
      safehouseOffset: { col: 1, row: -3 },
      reward: 150,
      policeCount: 1,
      policeSpeed: 365,
      policeTurnRate: 3.1,
      trafficCount: 6,
      roadblockCount: 0,
      hasChopper: false,
      hasSwat: false,
      theme: {
        sky: 0x1e293b,
        fog: 0x192334,
        fogDensity: 0.0042,
        ground: '#16241f',
        sidewalk: '#64748b',
        road: '#1f2937',
        buildingColor: '#d97706',
        buildingAccent: '#fef08a',
        stripe: '#facc15',
        sunColor: 0xffedd5,
        maxH: 22,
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
      gridCols: 3,
      gridRows: 5,
      safehouseOffset: { col: -2, row: -4 },
      reward: 250,
      policeCount: 2,
      policeSpeed: 392,
      policeTurnRate: 3.3,
      trafficCount: 9,
      roadblockCount: 2,
      hasChopper: false,
      hasSwat: false,
      theme: {
        sky: 0x172554,
        fog: 0x131e3d,
        fogDensity: 0.0044,
        ground: '#182230',
        sidewalk: '#64748b',
        road: '#1e2430',
        buildingColor: '#ef4444',
        buildingAccent: '#fca5a5',
        stripe: '#fbbf24',
        sunColor: 0xfef3c7,
        maxH: 26,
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
      gridCols: 4,
      gridRows: 7,
      safehouseOffset: { col: 3, row: -6 },
      reward: 400,
      policeCount: 2,
      policeSpeed: 420,
      policeTurnRate: 3.5,
      trafficCount: 16,
      roadblockCount: 4,
      hasChopper: false,
      hasSwat: false,
      theme: {
        sky: 0x1e1b4b,
        fog: 0x171638,
        fogDensity: 0.0046,
        ground: '#1a2232',
        sidewalk: '#52525b',
        road: '#18181b',
        buildingColor: '#ca8a04',
        buildingAccent: '#fde047',
        stripe: '#f59e0b',
        sunColor: 0xfde68a,
        maxH: 32,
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
      gridCols: 6,
      gridRows: 10,
      safehouseOffset: { col: -5, row: -9 },
      reward: 650,
      policeCount: 3,
      policeSpeed: 448,
      policeTurnRate: 3.7,
      trafficCount: 26,
      roadblockCount: 8,
      hasChopper: false,
      hasSwat: false,
      theme: {
        sky: 0x0f172a,
        fog: 0x0d1526,
        fogDensity: 0.0048,
        ground: '#111a2b',
        sidewalk: '#64748b',
        road: '#111827',
        buildingColor: '#0284c7',
        buildingAccent: '#7dd3fc',
        stripe: '#38bdf8',
        sunColor: 0xbae6fd,
        maxH: 40,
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
      gridCols: 8,
      gridRows: 13,
      safehouseOffset: { col: 7, row: -12 },
      reward: 950,
      policeCount: 3,
      policeSpeed: 476,
      policeTurnRate: 3.9,
      trafficCount: 38,
      roadblockCount: 12,
      hasChopper: false,
      hasSwat: true,
      theme: {
        sky: 0x1a0b2e,
        fog: 0x170a28,
        fogDensity: 0.005,
        ground: '#1b0f2e',
        sidewalk: '#4c1d95',
        road: '#120f1d',
        buildingColor: '#c026d3',
        buildingAccent: '#f0abfc',
        stripe: '#e879f9',
        sunColor: 0xf5d0fe,
        maxH: 46,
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
      gridCols: 10,
      gridRows: 16,
      safehouseOffset: { col: -9, row: -15 },
      reward: 1350,
      policeCount: 4,
      policeSpeed: 504,
      policeTurnRate: 4.1,
      trafficCount: 52,
      roadblockCount: 18,
      hasChopper: true,
      hasSwat: true,
      theme: {
        sky: 0x0c1627,
        fog: 0x0b1726,
        fogDensity: 0.0048,
        ground: '#102432',
        sidewalk: '#64748b',
        road: '#111827',
        buildingColor: '#e2e8f0',
        buildingAccent: '#fbbf24',
        stripe: '#facc15',
        sunColor: 0xe2e8f0,
        maxH: 50,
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
      gridCols: 12,
      gridRows: 20,
      safehouseOffset: { col: 11, row: -19 },
      reward: 1900,
      policeCount: 4,
      policeSpeed: 534,
      policeTurnRate: 4.25,
      trafficCount: 68,
      roadblockCount: 26,
      hasChopper: true,
      hasSwat: true,
      theme: {
        sky: 0x090d16,
        fog: 0x0a101c,
        fogDensity: 0.0048,
        ground: '#121824',
        sidewalk: '#475569',
        road: '#0f141e',
        buildingColor: '#10b981',
        buildingAccent: '#a7f3d0',
        stripe: '#fbbf24',
        sunColor: 0xd1fae5,
        maxH: 56,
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
      gridCols: 15,
      gridRows: 25,
      safehouseOffset: { col: -14, row: -24 },
      reward: 3000,
      policeCount: 5,
      policeSpeed: 562,
      policeTurnRate: 4.4,
      trafficCount: 88,
      roadblockCount: 36,
      hasChopper: true,
      hasSwat: true,
      theme: {
        sky: 0x16080f,
        fog: 0x170a10,
        fogDensity: 0.0048,
        ground: '#1a0f14',
        sidewalk: '#57534e',
        road: '#0d0d12',
        buildingColor: '#f59e0b',
        buildingAccent: '#fef08a',
        stripe: '#fde047',
        sunColor: 0xfecaca,
        maxH: 62,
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
    } catch {}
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
    if (code === 'Space') keys.nitro = true;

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

  // ================= THREE.JS 3D RENDERER SETUP =================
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

  // Global lights
  const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x1e293b, 0.92);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff5e0, 0.95);
  sunLight.position.set(80, 140, 60);
  scene.add(sunLight);

  // Dynamic gameplay point lights (headlights, closest police siren, robbery alarm)
  const playerHeadlight = new THREE.PointLight(0xfef9c3, 1.4, 34);
  scene.add(playerHeadlight);

  const policeSirenLight = new THREE.PointLight(0xef4444, 0, 38);
  scene.add(policeSirenLight);

  const robberyAlarmLight = new THREE.PointLight(0xef4444, 0, 42);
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
  }
  window.addEventListener('resize', resize);

  // ================= PROCEDURAL 3D TEXTURES =================
  function createRoadTileTexture(theme) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');

    // Asphalt base
    g.fillStyle = theme.road;
    g.fillRect(0, 0, 512, 512);

    // Subtle asphalt noise grain
    g.fillStyle = 'rgba(255,255,255,0.025)';
    for (let i = 0; i < 650; i++) {
      g.fillRect((i * 73) % 512, (i * 137) % 512, 3, 3);
    }

    // Center dashed yellow lines along tile borders (u=0, u=512, v=0, v=512)
    g.fillStyle = theme.stripe;
    const pad = 100; // 0.196 * 512 = 100.35 px (curb line!)
    for (let p = pad + 18; p < 512 - pad - 18; p += 38) {
      g.fillRect(0, p, 4, 20);
      g.fillRect(508, p, 4, 20);
      g.fillRect(p, 0, 20, 4);
      g.fillRect(p, 508, 20, 4);
    }

    // Zebra crosswalk stripes at all 4 intersection edges
    g.fillStyle = 'rgba(248, 250, 252, 0.34)';
    for (let s = 14; s < pad - 10; s += 16) {
      // Near top-left, top-right, bottom-left, bottom-right corners
      g.fillRect(s, pad - 6, 9, 14);
      g.fillRect(512 - pad + s - 4, pad - 6, 9, 14);
      g.fillRect(s, 512 - pad - 8, 9, 14);
      g.fillRect(512 - pad + s - 4, 512 - pad - 8, 9, 14);

      g.fillRect(pad - 6, s, 14, 9);
      g.fillRect(pad - 6, 512 - pad + s - 4, 14, 9);
      g.fillRect(512 - pad - 8, s, 14, 9);
      g.fillRect(512 - pad - 8, 512 - pad + s - 4, 14, 9);
    }

    // Center concrete sidewalk plaza (u,v in [100..412])
    g.fillStyle = theme.sidewalk;
    g.fillRect(pad, pad, 512 - pad * 2, 512 - pad * 2);
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 4;
    g.strokeRect(pad + 2, pad + 2, 512 - pad * 2 - 4, 512 - pad * 2 - 4);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createBuildingFacadeTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const g = c.getContext('2d');

    g.fillStyle = '#334155';
    g.fillRect(0, 0, 256, 512);

    // Subtle vertical concrete ribs
    g.fillStyle = 'rgba(15, 23, 42, 0.32)';
    for (let x = 0; x < 256; x += 32) {
      g.fillRect(x, 0, 4, 512);
    }

    // Lit & dark skyscraper windows
    let s = 1337;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    for (let y = 18; y < 492; y += 30) {
      for (let x = 10; x < 246; x += 32) {
        const roll = rnd();
        if (roll < 0.36) g.fillStyle = '#fef08a';
        else if (roll < 0.52) g.fillStyle = '#7dd3fc';
        else g.fillStyle = '#0f172a';
        g.fillRect(x, y, 18, 18);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createRoadblockTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 512, 96);
    for (let x = -48; x < 560; x += 48) {
      g.fillStyle = '#ef4444';
      g.beginPath();
      g.moveTo(x, 0); g.lineTo(x + 24, 0); g.lineTo(x + 48, 96); g.lineTo(x + 24, 96);
      g.closePath();
      g.fill();
      g.fillStyle = '#f8fafc';
      g.beginPath();
      g.moveTo(x + 24, 0); g.lineTo(x + 48, 0); g.lineTo(x + 72, 96); g.lineTo(x + 48, 96);
      g.closePath();
      g.fill();
    }
    g.fillStyle = '#090d16';
    g.fillRect(146, 18, 220, 60);
    g.strokeStyle = '#ef4444';
    g.lineWidth = 5;
    g.strokeRect(146, 18, 220, 60);
    g.fillStyle = '#fecaca';
    g.font = '900 28px Inter, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('ROAD CLOSED', 256, 50);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createSignTexture(title, subtitle, bg, border, fg) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 160);
    g.strokeStyle = border;
    g.lineWidth = 10;
    g.strokeRect(5, 5, 502, 150);
    g.fillStyle = fg;
    g.font = '900 42px Inter, sans-serif';
    g.textAlign = 'center';
    g.fillText(title, 256, 74, 470);
    g.fillStyle = '#ffffff';
    g.font = '800 26px Inter, sans-serif';
    g.fillText(subtitle, 256, 124, 470);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  const sharedBuildingTex = createBuildingFacadeTexture();
  const sharedRoadblockTex = createRoadblockTexture();

  // ================= 3D VEHICLE MODEL BUILDERS =================
  // All 3D vehicles point along +X (front nose = +X, tail = -X, up = +Y)
  function createWheelMesh(radius, thickness, yellowRing = false) {
    const group = new THREE.Group();
    const tireGeo = new THREE.CylinderGeometry(radius, radius, thickness, 14);
    const tireMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.x = Math.PI / 2;
    group.add(tire);

    const rimGeo = new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, thickness + 0.04, 10);
    const rimMat = new THREE.MeshLambertMaterial({ color: yellowRing ? 0xfacc15 : 0x94a3b8 });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.x = Math.PI / 2;
    group.add(rim);

    return group;
  }

  function addBox(parent, w, h, d, color, x, y, z, emissive = 0x000000) {
    const mat = new THREE.MeshLambertMaterial({ color, emissive });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function build3DCar(model, colorHex, stripeHex) {
    const root = new THREE.Group();
    const col = new THREE.Color(colorHex);
    const str = stripeHex ? new THREE.Color(stripeHex) : new THREE.Color(0xffffff);
    const wheels = [];
    let nitroMesh = null;
    let rainLight = null;
    const crewDots = [];

    // Ground contact shadow blob
    const shGeo = new THREE.PlaneGeometry(7.2, 4.2);
    const shMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false });
    const shadow = new THREE.Mesh(shGeo, shMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    root.add(shadow);

    if (model === 'f1') {
      // ===== 3D OPEN-WHEEL FORMULA 1 RACER =====
      // Carbon suspension wishbones
      addBox(root, 0.25, 0.14, 3.8, 0x1e293b, 1.75, 0.45, 0);
      addBox(root, 0.25, 0.14, 3.9, 0x1e293b, -1.85, 0.48, 0);

      // 4 EXPOSED WIDE F1 SLICK TIRES (yellow Pirelli rings!)
      [
        [1.75, 0.48, -1.75, 0.48, 0.72],
        [1.75, 0.48, 1.75, 0.48, 0.72],
        [-1.85, 0.56, -1.82, 0.56, 0.94],
        [-1.85, 0.56, 1.82, 0.56, 0.94],
      ].forEach(([wx, wy, wz, rad, th]) => {
        const wh = createWheelMesh(rad, th, true);
        wh.position.set(wx, wy, wz);
        root.add(wh);
        wheels.push(wh);
      });

      // Wide multi-element Front Wing
      addBox(root, 0.9, 0.16, 4.1, 0x0f172a, 3.25, 0.26, 0);
      addBox(root, 0.45, 0.14, 3.8, col, 3.15, 0.36, 0);
      addBox(root, 1.05, 0.46, 0.18, str, 3.2, 0.38, -2.05);
      addBox(root, 1.05, 0.46, 0.18, str, 3.2, 0.38, 2.05);

      // Narrow pointed Nosecone + Main Chassis + Sculpted Sidepods
      addBox(root, 2.4, 0.52, 1.05, col, 2.25, 0.56, 0);
      addBox(root, 3.8, 0.72, 1.5, col, -0.35, 0.66, 0);
      // Center racing stripe
      addBox(root, 5.4, 0.08, 0.42, str, 0.6, 1.04, 0);
      // Sculpted Aero Sidepods
      addBox(root, 2.4, 0.62, 0.75, col, -0.25, 0.58, -1.05);
      addBox(root, 2.4, 0.62, 0.75, col, -0.25, 0.58, 1.05);
      addBox(root, 0.2, 0.46, 0.62, 0x090d16, 0.96, 0.58, -1.05);
      addBox(root, 0.2, 0.46, 0.62, 0x090d16, 0.96, 0.58, 1.05);
      // Carbon floor & dorsal shark fin
      addBox(root, 4.0, 0.12, 2.7, 0x0f172a, -0.3, 0.2, 0);
      addBox(root, 2.0, 0.65, 0.14, col, -1.5, 1.32, 0);

      // Open Cockpit + Driver Helmet + Halo
      addBox(root, 1.35, 0.36, 0.92, 0x020617, 0.05, 0.94, 0);
      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 12, 10),
        new THREE.MeshLambertMaterial({ color: 0xffffff })
      );
      helmet.position.set(0.05, 1.24, 0);
      root.add(helmet);
      addBox(root, 0.22, 0.22, 0.44, 0x0ea5e9, 0.32, 1.26, 0, 0x0369a1);
      // Halo
      addBox(root, 0.9, 0.1, 0.12, 0x1e293b, 0.45, 1.46, -0.38);
      addBox(root, 0.9, 0.1, 0.12, 0x1e293b, 0.45, 1.46, 0.38);
      addBox(root, 0.14, 0.48, 0.14, 0x1e293b, 0.85, 1.24, 0);

      // Tall Wide DRS Rear Wing
      addBox(root, 0.18, 0.95, 0.16, 0x0f172a, -3.15, 1.05, -0.45);
      addBox(root, 0.18, 0.95, 0.16, 0x0f172a, -3.15, 1.05, 0.45);
      addBox(root, 0.9, 0.18, 3.6, 0x0f172a, -3.25, 1.54, 0);
      addBox(root, 0.52, 0.14, 3.4, col, -3.18, 1.66, 0);
      addBox(root, 1.05, 0.82, 0.16, str, -3.25, 1.38, -1.82);
      addBox(root, 1.05, 0.82, 0.16, str, -3.25, 1.38, 1.82);

      // Blinking F1 Rain Light
      rainLight = addBox(root, 0.2, 0.34, 0.28, 0xff2a2a, -3.45, 0.55, 0, 0xef4444);

      // Central Nitro Jet Cone
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 2.8, 10),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 })
      );
      flame.rotation.z = Math.PI / 2;
      flame.position.set(-4.7, 0.55, 0);
      flame.visible = false;
      root.add(flame);
      nitroMesh = flame;
    } else if (model === 'mustang') {
      // ===== 3D FORD MUSTANG GT V8 =====
      [
        [1.85, 0.48, -1.78],
        [1.85, 0.48, 1.78],
        [-1.85, 0.52, -1.82],
        [-1.85, 0.52, 1.82],
      ].forEach(([wx, wy, wz]) => {
        const wh = createWheelMesh(0.48, 0.52, false);
        wh.position.set(wx, wy, wz);
        root.add(wh);
        wheels.push(wh);
      });

      // Low muscular fastback body
      addBox(root, 6.7, 0.92, 3.55, col, 0, 0.74, 0);
      // Dual Shelby white racing stripes!
      addBox(root, 6.74, 0.08, 0.46, str, 0, 1.22, -0.44);
      addBox(root, 6.74, 0.08, 0.46, str, 0, 1.22, 0.44);
      // Raised black V8 hood scoop!
      addBox(root, 1.45, 0.28, 1.2, 0x0f172a, 1.6, 1.32, 0);
      addBox(root, 0.14, 0.2, 0.95, 0x475569, 2.34, 1.32, 0);
      // Pushed-back fastback cabin + roof stripes
      addBox(root, 2.85, 0.78, 2.9, col, -0.65, 1.54, 0);
      addBox(root, 2.88, 0.06, 0.46, str, -0.65, 1.94, -0.44);
      addBox(root, 2.88, 0.06, 0.46, str, -0.65, 1.94, 0.44);
      // Dark windshield & fastback rear glass
      addBox(root, 0.18, 0.66, 2.66, 0x0f172a, 0.76, 1.52, 0);
      addBox(root, 0.18, 0.66, 2.66, 0x0f172a, -2.06, 1.52, 0);
      addBox(root, 2.2, 0.56, 2.96, 0x0f172a, -0.65, 1.54, 0);
      // Black ducktail spoiler
      addBox(root, 0.48, 0.26, 3.35, 0x090d16, -3.1, 1.3, 0);
      // Aggressive recessed front grille + glowing headlights
      addBox(root, 0.16, 0.5, 2.1, 0x090d16, 3.36, 0.72, 0);
      addBox(root, 0.18, 0.34, 0.62, 0xfef08a, 3.36, 0.78, -1.35, 0xfef08a);
      addBox(root, 0.18, 0.34, 0.62, 0xfef08a, 3.36, 0.78, 1.35, 0xfef08a);
      // Iconic Mustang TRI-BAR glowing red taillights!
      [-1.42, -1.16, -0.9, 0.9, 1.16, 1.42].forEach((tz) => {
        addBox(root, 0.14, 0.42, 0.16, 0xff2a2a, -3.36, 0.8, tz, 0xef4444);
      });

      nitroMesh = buildTwinNitroGroup(-3.5, 0.95);
      root.add(nitroMesh);
    } else if (model === 'rally') {
      // ===== 3D WRX RALLY TURBO =====
      [
        [1.82, 0.48, -1.8],
        [1.82, 0.48, 1.8],
        [-1.82, 0.48, -1.8],
        [-1.82, 0.48, 1.8],
      ].forEach(([wx, wy, wz]) => {
        const wh = createWheelMesh(0.48, 0.52, true);
        wh.position.set(wx, wy, wz);
        root.add(wh);
        wheels.push(wh);
      });

      // Widebody rally sedan shell
      addBox(root, 6.5, 0.96, 3.65, col, 0, 0.76, 0);
      // Gold WRC side flashes
      addBox(root, 4.4, 0.42, 3.7, str, -0.1, 0.72, 0);
      // Big WRX hood intercooler scoop
      addBox(root, 1.1, 0.3, 1.35, 0x090d16, 1.75, 1.35, 0);
      addBox(root, 1.14, 0.08, 1.4, str, 1.75, 1.5, 0);
      // Cabin + roof air intake scoop
      addBox(root, 3.2, 0.86, 3.05, col, -0.25, 1.62, 0);
      addBox(root, 2.7, 0.62, 3.12, 0x0f172a, -0.25, 1.62, 0);
      addBox(root, 3.26, 0.62, 2.75, 0x0f172a, -0.25, 1.62, 0);
      addBox(root, 0.7, 0.22, 0.75, 0x090d16, 0.2, 2.12, 0);
      // 4 Glowing Round Rally Pod Lights on front bumper!
      [-1.05, -0.35, 0.35, 1.05].forEach((ly) => {
        const pod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.24, 0.26, 12),
          new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
        );
        pod.rotation.z = Math.PI / 2;
        pod.position.set(3.32, 0.82, ly);
        root.add(pod);
      });
      // Tall Twin-Strut WRC Rear Wing!
      addBox(root, 0.3, 0.9, 0.16, 0x090d16, -2.95, 1.55, -1.2);
      addBox(root, 0.3, 0.9, 0.16, 0x090d16, -2.95, 1.55, 1.2);
      addBox(root, 0.75, 0.18, 3.55, 0x090d16, -3.05, 2.02, 0);
      addBox(root, 0.82, 0.44, 0.16, str, -3.05, 1.94, -1.78);
      addBox(root, 0.82, 0.44, 0.16, str, -3.05, 1.94, 1.78);
      // Taillights
      addBox(root, 0.14, 0.36, 0.85, 0xef4444, -3.26, 0.84, -1.15, 0xdc2626);
      addBox(root, 0.14, 0.36, 0.85, 0xef4444, -3.26, 0.84, 1.15, 0xdc2626);

      nitroMesh = buildTwinNitroGroup(-3.4, 0.78);
      root.add(nitroMesh);
    } else if (model === 'prius') {
      // ===== 3D TOYOTA PRIUS HYBRID HATCHBACK =====
      [
        [1.72, 0.44, -1.62],
        [1.72, 0.44, 1.62],
        [-1.72, 0.44, -1.62],
        [-1.72, 0.44, 1.62],
      ].forEach(([wx, wy, wz]) => {
        const wh = createWheelMesh(0.44, 0.4, false);
        wh.position.set(wx, wy, wz);
        root.add(wh);
        wheels.push(wh);
      });

      // Aerodynamic silver hatchback wedge body
      addBox(root, 6.2, 0.88, 3.35, col, 0, 0.72, 0);
      // Sloping aerodynamic hood
      addBox(root, 1.6, 0.32, 3.1, col, 2.1, 1.14, 0);
      // Long sweeping hatchback cabin + roof
      addBox(root, 3.9, 0.84, 2.95, 0xe2e8f0, -0.55, 1.56, 0);
      addBox(root, 3.3, 0.58, 3.02, 0x0f172a, -0.55, 1.56, 0);
      addBox(root, 3.96, 0.58, 2.66, 0x0f172a, -0.55, 1.56, 0);
      // Signature Prius black horizontal mid-glass rear spoiler bar!
      addBox(root, 0.42, 0.16, 2.9, 0x020617, -2.55, 1.44, 0);
      // Hybrid blue nose badge + headlights
      addBox(root, 0.16, 0.24, 0.38, 0x38bdf8, 3.12, 0.84, 0, 0x0284c7);
      addBox(root, 0.16, 0.32, 0.55, 0xfef9c3, 3.12, 0.82, -1.25, 0xfef08a);
      addBox(root, 0.16, 0.32, 0.55, 0xfef9c3, 3.12, 0.82, 1.25, 0xfef08a);
      // Vertical Prius LED taillights
      addBox(root, 0.14, 0.65, 0.32, 0xef4444, -3.12, 0.92, -1.35, 0xdc2626);
      addBox(root, 0.14, 0.65, 0.32, 0xef4444, -3.12, 0.92, 1.35, 0xdc2626);

      nitroMesh = buildTwinNitroGroup(-3.25, 0.6);
      root.add(nitroMesh);
    } else {
      // ===== 3D CIVILIAN TRAFFIC SEDAN =====
      [
        [1.65, 0.44, -1.56],
        [1.65, 0.44, 1.56],
        [-1.65, 0.44, -1.56],
        [-1.65, 0.44, 1.56],
      ].forEach(([wx, wy, wz]) => {
        const wh = createWheelMesh(0.44, 0.4, false);
        wh.position.set(wx, wy, wz);
        root.add(wh);
        wheels.push(wh);
      });
      addBox(root, 5.8, 0.88, 3.15, col, 0, 0.72, 0);
      addBox(root, 2.8, 0.78, 2.75, col, -0.2, 1.52, 0);
      addBox(root, 2.3, 0.54, 2.82, 0x0f172a, -0.2, 1.52, 0);
      addBox(root, 2.86, 0.54, 2.45, 0x0f172a, -0.2, 1.52, 0);
      addBox(root, 0.14, 0.3, 0.52, 0xfef9c3, 2.92, 0.78, -1.1, 0xfef08a);
      addBox(root, 0.14, 0.3, 0.52, 0xfef9c3, 2.92, 0.78, 1.1, 0xfef08a);
      addBox(root, 0.14, 0.3, 0.58, 0xef4444, -2.92, 0.78, -1.1, 0xdc2626);
      addBox(root, 0.14, 0.3, 0.58, 0xef4444, -2.92, 0.78, 1.1, 0xdc2626);
    }

    // 3 tiny roof crew badges for the player car (hidden until each crew member climbs in!)
    if (model !== 'sedan') {
      const yPos = model === 'f1' ? 1.18 : 2.04;
      const xPos = model === 'f1' ? -1.45 : -0.45;
      CREW_PROFILES.forEach((cp, idx) => {
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 10, 8),
          new THREE.MeshBasicMaterial({ color: cp.color })
        );
        dot.position.set(xPos, yPos, -0.65 + idx * 0.65);
        dot.visible = false;
        root.add(dot);
        crewDots.push(dot);
      });
    }

    root.userData = { wheels, nitroMesh, rainLight, crewDots };
    return root;
  }

  function buildTwinNitroGroup(rearX, spread) {
    const g = new THREE.Group();
    [-spread, spread].forEach((z) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 2.3, 8),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 })
      );
      cone.rotation.z = Math.PI / 2;
      cone.position.set(rearX - 1.1, 0.5, z);
      g.add(cone);
    });
    g.visible = false;
    return g;
  }

  function build3DPoliceCar(isSwat) {
    const root = new THREE.Group();
    const len = isSwat ? 7.4 : 6.4;
    const w = isSwat ? 3.85 : 3.45;
    const wheels = [];

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(len + 0.8, w + 0.8),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    root.add(shadow);

    [
      [len * 0.3, 0.48, -w * 0.5],
      [len * 0.3, 0.48, w * 0.5],
      [-len * 0.3, 0.48, -w * 0.5],
      [-len * 0.3, 0.48, w * 0.5],
    ].forEach(([wx, wy, wz]) => {
      const wh = createWheelMesh(0.48, 0.46, false);
      wh.position.set(wx, wy, wz);
      root.add(wh);
      wheels.push(wh);
    });

    if (isSwat) {
      // Heavy Armored SWAT Van
      addBox(root, len, 1.85, w, 0x0f172a, 0, 1.25, 0);
      addBox(root, len * 0.72, 0.55, w + 0.08, 0x334155, -0.4, 1.55, 0);
      addBox(root, 0.16, 0.68, w * 0.84, 0x020617, len / 2 + 0.02, 1.65, 0);
    } else {
      // Classic Black & White Police Interceptor
      addBox(root, len, 0.92, w, 0x111827, 0, 0.76, 0);
      addBox(root, 2.7, 0.94, w + 0.04, 0xf8fafc, -0.1, 0.76, 0);
      addBox(root, 3.0, 0.84, w * 0.86, 0xf8fafc, -0.2, 1.58, 0);
      addBox(root, 2.5, 0.58, w * 0.9, 0x020617, -0.2, 1.58, 0);
      addBox(root, 3.06, 0.58, w * 0.76, 0x020617, -0.2, 1.58, 0);
    }

    // Steel push bumper
    addBox(root, 0.35, 0.55, w * 0.85, 0x94a3b8, len / 2 + 0.16, 0.65, 0);
    // Headlights & Taillights
    addBox(root, 0.14, 0.3, 0.58, 0xfef9c3, len / 2 + 0.02, 0.82, -w * 0.34, 0xfef08a);
    addBox(root, 0.14, 0.3, 0.58, 0xfef9c3, len / 2 + 0.02, 0.82, w * 0.34, 0xfef08a);
    addBox(root, 0.14, 0.3, 0.65, 0xef4444, -len / 2 - 0.02, 0.82, -w * 0.34, 0xdc2626);
    addBox(root, 0.14, 0.3, 0.65, 0xef4444, -len / 2 - 0.02, 0.82, w * 0.34, 0xdc2626);

    // Glowing Alternating Red & Blue Roof Lightbar!
    const barY = isSwat ? 2.3 : 2.12;
    const redMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
    const blueMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
    const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, w * 0.36), redMat);
    redBar.position.set(0.1, barY, -w * 0.2);
    const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, w * 0.36), blueMat);
    blueBar.position.set(0.1, barY, w * 0.2);
    root.add(redBar, blueBar);

    root.userData = { wheels, redMat, blueMat };
    return root;
  }

  function build3DCrewPerson(profile) {
    const g = new THREE.Group();
    // Legs
    const legL = addBox(g, 0.34, 0.9, 0.34, 0x1e293b, 0, 0.45, -0.22);
    const legR = addBox(g, 0.34, 0.9, 0.34, 0x1e293b, 0, 0.45, 0.22);
    // Colored Jacket Torso
    addBox(g, 0.65, 0.95, 0.95, profile.color, 0, 1.32, 0);
    // Masked Head + Eye Slit
    addBox(g, 0.56, 0.56, 0.56, 0x0f172a, 0, 2.08, 0);
    addBox(g, 0.6, 0.16, 0.42, 0xfde68a, 0, 2.12, 0);
    // Bulging Loot Bag
    const bag = new THREE.Mesh(
      new THREE.SphereGeometry(0.54, 10, 8),
      new THREE.MeshLambertMaterial({ color: profile.bagColor })
    );
    bag.position.set(-0.55, 1.35, 0.45);
    g.add(bag);

    g.userData = { legL, legR };
    return g;
  }

  function build3DChopper() {
    const g = new THREE.Group();
    addBox(g, 5.4, 2.2, 2.4, 0x0f172a, 0, 0, 0);
    addBox(g, 2.0, 1.4, 2.2, 0x38bdf8, 1.8, 0.2, 0, 0x0284c7);
    addBox(g, 6.2, 0.65, 0.65, 0x1e293b, -5.2, 0.3, 0);
    addBox(g, 0.8, 2.0, 0.3, 0xef4444, -8.1, 0.8, 0);
    // Spinning main rotor
    const rotor = new THREE.Group();
    rotor.position.set(0, 1.5, 0);
    addBox(rotor, 14.5, 0.1, 0.5, 0xe2e8f0, 0, 0, 0);
    addBox(rotor, 0.5, 0.1, 14.5, 0xe2e8f0, 0, 0, 0);
    g.add(rotor);
    // Translucent searchlight beam cone pointing down to the street!
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(8.5, 34, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.set(2, -17, 0);
    g.add(beam);
    g.userData = { rotor };
    return g;
  }

  function build3DCompassArrow() {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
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

    const blockPalette = [0x475569, 0x334155, 0x52525b, 0x3f3f46, 0x3b4d6b, 0x4c4a75, 0x374151];
    const blocks = new Map();
    for (let bx = minCol; bx < maxCol; bx++) {
      for (let by = minRow; by < maxRow; by++) {
        const isRobbery = bx === 0 && by === 0;
        const height = isRobbery ? 13 : 10 + rand() * (heist.theme.maxH - 10);
        blocks.set(`${bx},${by}`, {
          bx,
          by,
          isRobbery,
          height,
          colorHex: blockPalette[Math.floor(rand() * blockPalette.length)],
          pad: 2.2 + rand() * 1.4,
          hasAc: rand() < 0.72,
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
      const seen = new Set(['0,0']);
      while (q.length) {
        const cur = q.shift();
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
  let safehouseBeacon = null;
  let safehouseSignMesh = null;
  let compassArrow3D = null;
  let chopper3D = null;
  let roadblockStrobes = [];
  let coinMeshes = [];
  let boostMeshes = [];
  let skidPool = [];
  let skidPoolIdx = 0;
  let particlePool = [];

  function clearWorldGroup() {
    while (worldGroup.children.length > 0) {
      const child = worldGroup.children[0];
      worldGroup.remove(child);
    }
    roadblockStrobes = [];
    coinMeshes = [];
    boostMeshes = [];
    skidPool = [];
    skidPoolIdx = 0;
    particlePool = [];
    safehouseBeacon = null;
    safehouseSignMesh = null;
    compassArrow3D = null;
    chopper3D = null;
  }

  function build3DWorld(heist) {
    clearWorldGroup();

    const theme = heist.theme;
    scene.background = new THREE.Color(theme.sky);
    scene.fog = new THREE.FogExp2(theme.fog, theme.fogDensity);
    sunLight.color.setHex(theme.sunColor);

    const tileCols = city.maxCol - city.minCol + 2;
    const tileRows = city.maxRow - city.minRow + 2;
    const tileSize = STRIDE * S; // 50m

    // 1. Tiled 3D City Road & Crosswalk Ground Plane (1 draw call!)
    const roadTex = createRoadTileTexture(theme);
    roadTex.repeat.set(tileCols, tileRows);
    const groundGeo = new THREE.PlaneGeometry(tileCols * tileSize, tileRows * tileSize);
    const groundMat = new THREE.MeshLambertMaterial({ map: roadTex });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.set(
      (city.minCol + city.maxCol) * 0.5 * tileSize,
      0,
      (city.minRow + city.maxRow) * 0.5 * tileSize
    );
    worldGroup.add(groundMesh);

    // Outer perimeter red/white 3D barrier walls enclosing the city
    const minX = (city.minCol * STRIDE - ROAD_W / 2) * S;
    const maxX = (city.maxCol * STRIDE + ROAD_W / 2) * S;
    const minZ = (city.minRow * STRIDE - ROAD_W / 2) * S;
    const maxZ = (city.maxRow * STRIDE + ROAD_W / 2) * S;
    const wallMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const wallTopMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    [
      [(minX + maxX) / 2, minZ - 0.8, maxX - minX + 2, 1.6],
      [(minX + maxX) / 2, maxZ + 0.8, maxX - minX + 2, 1.6],
      [minX - 0.8, (minZ + maxZ) / 2, 1.6, maxZ - minZ + 2],
      [maxX + 0.8, (minZ + maxZ) / 2, 1.6, maxZ - minZ + 2],
    ].forEach(([wx, wz, ww, wd]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ww, 2.2, wd), wallMat);
      m.position.set(wx, 1.1, wz);
      worldGroup.add(m);
      const top = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.3, wd), wallTopMat);
      top.position.set(wx, 2.35, wz);
      worldGroup.add(top);
    });

    // 2. Instanced 3D Skyscrapers & Sidewalk Curbs (all 800+ blocks in 2 draw calls!)
    const nonRobberyBlocks = [];
    city.blocks.forEach((b) => {
      if (!b.isRobbery) nonRobberyBlocks.push(b);
    });

    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();

    // Raised concrete sidewalk slabs
    const swGeo = new THREE.BoxGeometry(BLOCK_W * S, 0.36, BLOCK_W * S);
    const swMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(theme.sidewalk) });
    const swInst = new THREE.InstancedMesh(swGeo, swMat, nonRobberyBlocks.length);

    // Towering 3D skyscrapers with glowing window facades
    const bldGeo = new THREE.BoxGeometry(1, 1, 1);
    const bldMat = new THREE.MeshLambertMaterial({ map: sharedBuildingTex });
    const bldInst = new THREE.InstancedMesh(bldGeo, bldMat, nonRobberyBlocks.length);

    nonRobberyBlocks.forEach((b, idx) => {
      const cx = (b.bx * STRIDE + ROAD_W / 2 + BLOCK_W / 2) * S;
      const cz = (b.by * STRIDE + ROAD_W / 2 + BLOCK_W / 2) * S;

      dummy.position.set(cx, 0.18, cz);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      swInst.setMatrixAt(idx, dummy.matrix);

      const bw = BLOCK_W * S - b.pad * 2;
      dummy.position.set(cx, b.height * 0.5 + 0.36, cz);
      dummy.scale.set(bw, b.height, bw);
      dummy.updateMatrix();
      bldInst.setMatrixAt(idx, dummy.matrix);
      tmpCol.setHex(b.colorHex);
      bldInst.setColorAt(idx, tmpCol);
    });
    swInst.instanceMatrix.needsUpdate = true;
    bldInst.instanceMatrix.needsUpdate = true;
    if (bldInst.instanceColor) bldInst.instanceColor.needsUpdate = true;
    worldGroup.add(swInst, bldInst);

    // 3. Custom 3D ROBBERY BUILDING at block (0, 0)
    const robCx = (ROAD_W / 2 + BLOCK_W / 2) * S;
    const robCz = (ROAD_W / 2 + BLOCK_W / 2) * S;
    const robGroup = new THREE.Group();
    robGroup.position.set(robCx, 0, robCz);

    addBox(robGroup, BLOCK_W * S, 0.4, BLOCK_W * S, theme.sidewalk, 0, 0.2, 0);
    addBox(robGroup, 26, 13, 26, theme.buildingColor, 0, 6.9, 0);
    addBox(robGroup, 26.6, 1.2, 26.6, theme.buildingAccent, 0, 13.6, 0);
    // West entrance doorway facing player getaway car!
    addBox(robGroup, 0.8, 5.0, 6.4, 0x090d16, -13.1, 2.9, 0);
    // Glowing heist billboard sign facing the street
    const robSignTex = createSignTexture(heist.name.toUpperCase(), '🚨 ROBBERY LOCATION', '#090d16', theme.buildingAccent, '#fde047');
    const robSign = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 6.2),
      new THREE.MeshBasicMaterial({ map: robSignTex, side: THREE.DoubleSide })
    );
    robSign.rotation.y = -Math.PI / 2;
    robSign.position.set(-13.3, 9.6, 0);
    robGroup.add(robSign);
    worldGroup.add(robGroup);

    robberyAlarmLight.position.set(robCx - 15, 7, robCz);

    // 4. Custom 3D SAFEHOUSE PLAZA + TOWERING EMERALD SKY BEAM!
    const shGroup = new THREE.Group();
    shGroup.position.set(city.safehouse.x * S, 0, city.safehouse.y * S);

    // Glowing emerald target pad
    const padMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(8.6, 8.6, 0.25, 24),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.72 })
    );
    padMesh.position.y = 0.14;
    shGroup.add(padMesh);

    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(8.8, 10.2, 28),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide })
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.18;
    shGroup.add(ringMesh);

    // Towering translucent green sky-beam so you can spot the Safehouse above all skyscrapers!
    const beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 7.2, 110, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    beamMesh.position.y = 55;
    shGroup.add(beamMesh);
    safehouseBeacon = beamMesh;

    // Elevated rotating 3D Safehouse Banner
    const shSignTex = createSignTexture(heist.destination.toUpperCase(), 'SAFEHOUSE — DRIVE IN!', '#052e16', '#4ade80', '#4ade80');
    const shSign = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 5.6),
      new THREE.MeshBasicMaterial({ map: shSignTex, side: THREE.DoubleSide })
    );
    shSign.position.y = 14;
    shGroup.add(shSign);
    safehouseSignMesh = shSign;
    worldGroup.add(shGroup);

    // 5. 3D FULL-STREET POLICE ROADBLOCKS
    const rbBarGeo = new THREE.BoxGeometry(ROAD_W * S - 0.8, 1.85, 1.4);
    const rbBarMat = new THREE.MeshLambertMaterial({ map: sharedRoadblockTex });
    const rbLegGeo = new THREE.BoxGeometry(0.8, 2.2, 1.8);
    const rbLegMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const strobeGeo = new THREE.SphereGeometry(0.55, 8, 6);

    city.roadblocks.forEach((rb, idx) => {
      const g = new THREE.Group();
      g.position.set(rb.x * S, 0, rb.y * S);
      if (!rb.horizontalBar) g.rotation.y = Math.PI / 2;

      const bar = new THREE.Mesh(rbBarGeo, rbBarMat);
      bar.position.y = 1.15;
      g.add(bar);

      [-8.4, 0, 8.4].forEach((lx) => {
        const leg = new THREE.Mesh(rbLegGeo, rbLegMat);
        leg.position.set(lx, 1.1, 0);
        g.add(leg);
      });

      const strobeMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
      [-7.2, 0, 7.2].forEach((lx) => {
        const st = new THREE.Mesh(strobeGeo, strobeMat);
        st.position.set(lx, 2.45, 0);
        g.add(st);
      });
      roadblockStrobes.push({ mat: strobeMat, phase: idx * 1.3 });
      worldGroup.add(g);
    });

    // 6. 3D SPINNING GOLD COINS & GLOWING TURBO PADS
    const coinGeo = new THREE.CylinderGeometry(1.1, 1.1, 0.32, 12);
    const coinMat = new THREE.MeshLambertMaterial({ color: 0xfbbf24, emissive: 0x92400e });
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
    const padMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
    boostPads.forEach((b) => {
      const m = new THREE.Mesh(padGeo, padMat);
      m.rotation.y = -b.angle;
      m.position.set(b.x * S, 0.08, b.y * S);
      worldGroup.add(m);
      b.mesh = m;
      boostMeshes.push(m);
    });

    // 7. 3D CIVILIAN TRAFFIC CARS
    traffic.forEach((t) => {
      const m = build3DCar('sedan', t.color, null);
      m.position.set(t.x * S, 0, t.y * S);
      m.rotation.y = -t.heading;
      worldGroup.add(m);
      t.mesh = m;
    });

    // 8. 3D POLICE CRUISERS & SWAT VANS
    policeCars.forEach((cop) => {
      const m = build3DPoliceCar(cop.isSwat);
      m.position.set(cop.x * S, 0, cop.y * S);
      m.rotation.y = -cop.heading;
      worldGroup.add(m);
      cop.mesh = m;
    });

    // 9. 3D PLAYER GETAWAY CAR + OVERHEAD FLOATING DIRECTIONAL ARROW
    const pCar = build3DCar(player.model, player.color, player.stripe);
    pCar.position.set(player.x * S, 0, player.y * S);
    pCar.rotation.y = -player.heading;
    worldGroup.add(pCar);
    player.mesh = pCar;

    compassArrow3D = build3DCompassArrow();
    compassArrow3D.position.set(player.x * S, 4.4, player.y * S);
    worldGroup.add(compassArrow3D);

    // 10. 3D CREW MEMBERS (for pickup & celebration!)
    crewMembers.forEach((m) => {
      const cm = build3DCrewPerson(m);
      cm.position.set(m.x * S, 0, m.y * S);
      cm.visible = false;
      worldGroup.add(cm);
      m.mesh = cm;
    });

    // 11. 3D POLICE HELICOPTER ON LEVELS 6-8
    if (heist.hasChopper) {
      chopper3D = build3DChopper();
      chopper3D.position.set(player.x * S, 32, player.y * S);
      worldGroup.add(chopper3D);
    }

    // 12. PRE-ALLOCATED 3D SKID MARK POOL (zero per-frame GC!)
    const skidGeo = new THREE.PlaneGeometry(1.35, 0.45);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({ color: 0x05080f, transparent: true, opacity: 0.65, depthWrite: false });
    for (let i = 0; i < 240; i++) {
      const sm = new THREE.Mesh(skidGeo, skidMat);
      sm.visible = false;
      worldGroup.add(sm);
      skidPool.push(sm);
    }

    // 13. PRE-ALLOCATED 3D PARTICLE POOL (smoke, drift sparks, wall sparks, nitro!)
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
    const visited = new Set([`${sc},${sr}`]);
    const parent = new Map();
    const dirs = [[0, -1], [1, 0], [-1, 0], [0, 1]];

    while (queue.length) {
      const cur = queue.shift();
      if (cur.col === gc && cur.row === gr) {
        const path = [];
        let k = `${gc},${gr}`;
        let node = cur;
        while (node) {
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
          <div class="heist-route" style="margin-top:6px;">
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

  // Crisp 2D top-down previews inside Garage cards (click any car to rev its custom engine!)
  function drawGarageCarPreview(pCtx, c) {
    pCtx.fillStyle = '#0f172a';
    pCtx.fillRect(0, 0, 96, 58);
    pCtx.save();
    pCtx.translate(48, 29);

    if (c.model === 'f1') {
      pCtx.strokeStyle = '#334155'; pCtx.lineWidth = 3;
      pCtx.beginPath();
      pCtx.moveTo(16, -18); pCtx.lineTo(16, 18);
      pCtx.moveTo(-18, -18); pCtx.lineTo(-18, 18);
      pCtx.stroke();
      pCtx.fillStyle = '#090d16';
      [[16, -17, 14, 8], [16, 17, 14, 8], [-18, -17, 16, 10], [-18, 17, 16, 10]].forEach(([x, y, w, h]) => {
        pCtx.fillRect(x - w / 2, y - h / 2, w, h);
        pCtx.strokeStyle = '#facc15'; pCtx.lineWidth = 1.2; pCtx.strokeRect(x - w / 2 + 2, y - h / 2 + 1.5, w - 4, h - 3);
      });
      pCtx.fillStyle = c.color;
      pCtx.fillRect(26, -19, 8, 38); // front wing
      pCtx.fillRect(-35, -16, 9, 32); // rear wing
      pCtx.beginPath();
      pCtx.moveTo(34, -3); pCtx.lineTo(34, 3); pCtx.lineTo(4, 12); pCtx.lineTo(-12, 11); pCtx.lineTo(-28, 5);
      pCtx.lineTo(-28, -5); pCtx.lineTo(-12, -11); pCtx.lineTo(4, -12); pCtx.closePath();
      pCtx.fill();
      pCtx.fillStyle = c.stripe; pCtx.fillRect(-24, -2.5, 52, 5);
      pCtx.fillStyle = '#fff'; pCtx.beginPath(); pCtx.arc(0, 0, 4.5, 0, Math.PI * 2); pCtx.fill();
    } else if (c.model === 'mustang') {
      pCtx.fillStyle = c.color; pCtx.fillRect(-33, -17, 66, 34);
      pCtx.fillStyle = c.stripe; pCtx.fillRect(-33, -6, 66, 4); pCtx.fillRect(-33, 2, 66, 4);
      pCtx.fillStyle = '#090d16'; pCtx.fillRect(10, -6, 13, 12); pCtx.fillRect(-32, -15, 5, 30);
      pCtx.fillStyle = '#0f172a'; pCtx.fillRect(-22, -13, 24, 26);
      pCtx.fillStyle = '#ff2a2a'; pCtx.fillRect(-34, -14, 3, 9); pCtx.fillRect(-34, 5, 3, 9);
    } else if (c.model === 'rally') {
      pCtx.fillStyle = c.color; pCtx.fillRect(-32, -17, 64, 34);
      pCtx.fillStyle = c.stripe; pCtx.fillRect(-18, -17, 34, 6); pCtx.fillRect(-18, 11, 34, 6);
      pCtx.fillStyle = '#090d16'; pCtx.fillRect(12, -6, 10, 12); pCtx.fillRect(-34, -18, 7, 36);
      pCtx.fillStyle = '#0f172a'; pCtx.fillRect(-18, -13, 24, 26);
      pCtx.fillStyle = '#fef9c3'; [-10, -3.5, 3.5, 10].forEach((ly) => { pCtx.beginPath(); pCtx.arc(33, ly, 2.8, 0, Math.PI * 2); pCtx.fill(); });
    } else {
      // Prius
      pCtx.fillStyle = c.color;
      pCtx.beginPath();
      pCtx.roundRect ? pCtx.roundRect(-30, -16, 60, 32, 10) : pCtx.rect(-30, -16, 60, 32);
      pCtx.fill();
      pCtx.fillStyle = '#0f172a'; pCtx.fillRect(-24, -12, 42, 24);
      pCtx.fillStyle = '#e2e8f0'; pCtx.fillRect(-11, -11, 14, 22);
      pCtx.fillStyle = '#020617'; pCtx.fillRect(-21, -13, 4, 26); // split glass spoiler
      pCtx.fillStyle = c.stripe; pCtx.beginPath(); pCtx.arc(24, 0, 3, 0, Math.PI * 2); pCtx.fill();
    }
    pCtx.restore();
  }

  function renderGarage() {
    els.garageCoins.textContent = save.coins.toLocaleString();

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
    player = { x: 46, y: STRIDE * 0.5, heading: -Math.PI / 2, model: car.model, color: car.color, stripe: car.stripe, crewInside: 0 };
    build3DWorld(currentHeist);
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
      color: car.color,
      stripe: car.stripe,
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
    els.hudHeistNum.textContent = `HEIST ${heist.id}/8`;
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
    let d = target - current;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  // ================= MAIN UPDATE LOOP =================
  function update(dt) {
    globalTime += dt;
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 4.5);

    // Animate 3D roadblock strobes & coins & safehouse sky beam
    roadblockStrobes.forEach((st) => {
      st.mat.color.setHex(Math.sin(globalTime * 11 + st.phase) > 0 ? 0xff2a2a : 0xfbbf24);
    });
    if (safehouseBeacon) {
      safehouseBeacon.material.opacity = 0.18 + Math.sin(globalTime * 5) * 0.08;
    }
    if (safehouseSignMesh) {
      safehouseSignMesh.lookAt(camera.position.x, safehouseSignMesh.position.y, camera.position.z);
    }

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
      player.heading += steerInput * rate * steerFactor * revSign * dt;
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

    // ===== CIVILIAN TRAFFIC =====
    const minWorldX = city.minCol * STRIDE - ROAD_W * 0.4;
    const maxWorldX = city.maxCol * STRIDE + ROAD_W * 0.4;
    const minWorldY = city.minRow * STRIDE - ROAD_W * 0.4;
    const maxWorldY = city.maxRow * STRIDE + ROAD_W * 0.4;

    traffic.forEach((t) => {
      if (t.hitCooldown > 0) t.hitCooldown -= dt;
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

      if (t.hitCooldown <= 0 && Math.hypot(player.x - t.x, player.y - t.y) < 42) {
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
          cop.pathTimer = 0.25 + Math.random() * 0.1;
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

      const cornerSlow = Math.abs(diff) > 0.7 ? 0.68 : 1.0;
      const farBoost = distToPlayer > 1150 ? 1.24 : distToPlayer > 720 ? 1.14 : 1.0;
      const desiredSpd = cop.maxSpeed * cornerSlow * farBoost * (isHeadOn ? 0.45 : 1.0);

      const cfx = Math.cos(cop.heading), cfy = Math.sin(cop.heading);
      const crx = -cfy, cry = cfx;
      let cFwd = cop.vx * cfx + cop.vy * cfy;
      let cLat = cop.vx * crx + cop.vy * cry;
      cFwd += (desiredSpd - cFwd) * Math.min(1, dt * 3.8);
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

    setTimeout(() => {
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

    crewMembers.forEach((m, idx) => {
      m.x = player.x;
      m.y = player.y;
      m.targetX = city.safehouse.x + (idx - 1) * 44;
      m.targetY = city.safehouse.y - 45 + (idx % 2) * 18;
      m.state = 'celebrating';
      if (m.mesh) {
        m.mesh.position.set(m.x * S, 0, m.y * S);
        m.mesh.visible = true;
      }
    });

    ['#22c55e', '#fde047', '#38bdf8', '#f97316'].forEach((col) => {
      spawnParticles(city.safehouse.x, city.safehouse.y, col, 12, 220, 5, 10);
    });
  }

  function updateArriving(dt) {
    arrivalTimer += dt;
    window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });
    player.vx *= Math.pow(0.08, dt);
    player.vy *= Math.pow(0.08, dt);
    player.x += (city.safehouse.x - player.x) * Math.min(1, dt * 3.5);
    player.y += (city.safehouse.y - player.y) * Math.min(1, dt * 3.5);
    if (player.mesh) {
      player.mesh.position.set(player.x * S, 0, player.y * S);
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

    // Orbit victory camera around safehouse!
    const va = globalTime * 1.2;
    camPos.lerp(new THREE.Vector3(city.safehouse.x * S + Math.cos(va) * 20, 11, city.safehouse.y * S + Math.sin(va) * 20), Math.min(1, dt * 4));
    camLook.lerp(new THREE.Vector3(city.safehouse.x * S, 2, city.safehouse.y * S), Math.min(1, dt * 5));
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    if (Math.random() < 0.25) {
      spawnParticles(city.safehouse.x + (Math.random() - 0.5) * 140, city.safehouse.y + (Math.random() - 0.5) * 140, '#fde047', 4, 140, 4, 10);
    }

    if (arrivalTimer >= 1.4) openWinScreen();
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

  els.btnCam.addEventListener('click', cycleCamera);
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
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  updateSoundButtons();
  openMenu();
  requestAnimationFrame(loop);
})();
