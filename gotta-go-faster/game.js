// Gotta Go Faster — 2D Top-Down City Heist, 90° Corners & Drift Getaway
(function () {
  'use strict';

  const STORAGE_KEY = 'gotta_go_faster_save_v1';

  // City Grid Geometry (true 90° intersections & solid building blocks)
  const ROAD_W = 196;
  const BLOCK_W = 304;
  const STRIDE = ROAD_W + BLOCK_W; // 500 px center-to-center between intersections
  const PIXELS_PER_METER = 10;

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
        ground: '#16241f',
        sidewalk: '#526071',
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
        ground: '#182230',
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
        ground: '#1a2232',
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
        ground: '#111a2b',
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
        ground: '#1b0f2e',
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
        ground: '#102432',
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
        ground: '#121824',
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
        ground: '#1a0f14',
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
      model: 'prius',
      name: 'Toyota Prius',
      desc: 'Stealthy hybrid hatchback getaway. Quiet, nimble & blends right in.',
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
      desc: 'Classic crimson pony car with twin stripes & smoky 90° V8 drifts.',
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
      desc: 'Widebody WRC street weapon with hood scoop, rally pods & razor drift grip.',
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
      desc: 'Open-wheel Formula 1 monster built to shred downtown 90° corners.',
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
    'Follow the green compass arrow & pick your own city streets!',
    'Watch the city minimap in the bottom-right for the safehouse & cops!',
    'Tap ↓/S to brake slightly before a tight 90° intersection!',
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
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => {
      btn.addEventListener(ev, () => setCtrl(false));
    });
  });

  // ================= CANVAS RESIZE =================
  let W = window.innerWidth;
  let H = window.innerHeight;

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

  // ================= 2D OPEN CITY MAP GENERATOR =================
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
    blocks: new Map(), // key "bx,by" -> visual details
    blockedEdges: new Set(), // canonical "c1,r1|c2,r2" keys for full-street roadblocks
    roadblocks: [], // solid curb-to-curb barricades forcing 90° turns!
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

    // Open city grid scaled by robbery difficulty
    const minCol = -heist.gridCols;
    const maxCol = heist.gridCols;
    const minRow = -heist.gridRows;
    const maxRow = 2; // Extra room South so all pursuing police spawn behind you!

    const safeCol = heist.safehouseOffset.col;
    const safeRow = heist.safehouseOffset.row;
    const safeX = nodeX(safeCol);
    const safeY = nodeY(safeRow);

    const blockColors = ['#334155', '#1e293b', '#3f3f46', '#27272a', '#2e3440', '#312e81', '#283548'];
    const blocks = new Map();
    for (let bx = minCol; bx < maxCol; bx++) {
      for (let by = minRow; by < maxRow; by++) {
        const isRobbery = bx === 0 && by === 0;
        blocks.set(`${bx},${by}`, {
          bx,
          by,
          isRobbery,
          color: isRobbery ? heist.theme.buildingColor : blockColors[Math.floor(rand() * blockColors.length)],
          roofPad: 18 + Math.floor(rand() * 14),
          hasAc: rand() < 0.7,
          hasTrees: !isRobbery && rand() < 0.25,
          windowColor: rand() < 0.65 ? 'rgba(253, 224, 71, 0.28)' : 'rgba(56, 189, 248, 0.22)',
        });
      }
    }

    // ===== FULL-STREET ROADBLOCK GENERATOR (FORCES 90° TURNS, PREVENTS GIANT "L" RUNS!) =====
    const blockedEdges = new Set();
    const roadblocks = [];
    const dirs4 = [[0, -1], [1, 0], [-1, 0], [0, 1]];

    function openDegree(c, r) {
      let deg = 0;
      for (let d = 0; d < 4; d++) {
        const nc = c + dirs4[d][0];
        const nr = r + dirs4[d][1];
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
          const nc = cur.col + dirs4[d][0];
          const nr = cur.row + dirs4[d][1];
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
      // Never block pickup launch avenue or police entry behind you!
      if (c1 === 0 && c2 === 0 && Math.max(r1, r2) >= 1) return false;
      const key = edgeKey(c1, r1, c2, r2);
      if (blockedEdges.has(key)) return false;
      // Keep every intersection at degree >= 2 so there are ZERO dead-end traps!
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
        horizontalBar: isVerticalStreet, // bar spans horizontally across a vertical street!
        halfW: isVerticalStreet ? ROAD_W * 0.5 : 16,
        halfH: isVerticalStreet ? 16 : ROAD_W * 0.5,
      });
      return true;
    }

    // PASS 1: Explicitly break up the obvious straight "L" corridors!
    // Block col 0 going North every 2 blocks so you can't just rocket straight North
    for (let r = 0; r > minRow; r -= 2) {
      tryBlock(0, r, 0, r - 1);
    }
    // Block row 0 going East/West so you can't just rocket straight sideways along the bottom
    const horizStep = safeCol >= 0 ? 1 : -1;
    for (let c = 0; Math.abs(c) < Math.abs(safeCol); c += horizStep * 2) {
      tryBlock(c, 0, c + horizStep, 0);
    }
    // Block the safehouse's column & row periodically so you must weave in!
    for (let r = 0; r > minRow + 1; r -= 2) {
      if (r !== safeRow && r - 1 !== safeRow) tryBlock(safeCol, r, safeCol, r - 1);
    }
    for (let c = minCol + 1; c < maxCol - 1; c += 2) {
      if (c !== safeCol && c + 1 !== safeCol) tryBlock(c, safeRow, c + 1, safeRow);
    }

    // PASS 2: Sprinkle additional full-street roadblocks across the city grid to force creative 90° turns!
    const targetBlocks = [0, 3, 6, 14, 28, 46, 70, 100, 145][heist.id] || 14;
    let attempts = 0;
    while (roadblocks.length < targetBlocks && attempts < targetBlocks * 10) {
      attempts++;
      const c = minCol + Math.floor(rand() * (maxCol - minCol + 1));
      const r = minRow + Math.floor(rand() * (maxRow - minRow));
      if (rand() < 0.5) {
        tryBlock(c, r, c, r + 1);
      } else {
        tryBlock(c, r, c + 1, r);
      }
    }

    const manhattanBlocks = Math.abs(safeCol) + Math.abs(safeRow - 1);
    city = {
      minCol,
      maxCol,
      minRow,
      maxRow,
      totalRouteDist: manhattanBlocks * STRIDE,
      startX: 46,
      startY: STRIDE * 0.5, // parked curbside beside Robbery Building block (0,0)
      safehouse: {
        col: safeCol,
        row: safeRow,
        x: safeX,
        y: safeY,
      },
      robberyBlock: { bx: 0, by: 0 },
      blocks,
      blockedEdges,
      roadblocks,
    };
  }

  // BFS shortest path over open city intersections (respects full-street roadblocks!)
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
        const nc = cur.col + dirs[d][0];
        const nr = cur.row + dirs[d][1];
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

  // ================= CIRCLE-VS-BUILDING COLLISION =================
  function resolveCityCollisions(ent, radius, playSound = false) {
    let hitWall = false;
    let impactSpeed = 0;

    // 1. Outer city perimeter bounds
    const minX = city.minCol * STRIDE - ROAD_W / 2 + radius;
    const maxX = city.maxCol * STRIDE + ROAD_W / 2 - radius;
    const minY = city.minRow * STRIDE - ROAD_W / 2 + radius;
    const maxY = city.maxRow * STRIDE + ROAD_W / 2 - radius;

    if (ent.x < minX) { ent.x = minX; impactSpeed = Math.max(impactSpeed, Math.abs(ent.vx)); ent.vx = Math.abs(ent.vx) * 0.25; hitWall = true; }
    if (ent.x > maxX) { ent.x = maxX; impactSpeed = Math.max(impactSpeed, Math.abs(ent.vx)); ent.vx = -Math.abs(ent.vx) * 0.25; hitWall = true; }
    if (ent.y < minY) { ent.y = minY; impactSpeed = Math.max(impactSpeed, Math.abs(ent.vy)); ent.vy = Math.abs(ent.vy) * 0.25; hitWall = true; }
    if (ent.y > maxY) { ent.y = maxY; impactSpeed = Math.max(impactSpeed, Math.abs(ent.vy)); ent.vy = -Math.abs(ent.vy) * 0.25; hitWall = true; }

    // 2. Check the 4 city blocks surrounding this position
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
            nx = dx / dist;
            ny = dy / dist;
            pen = radius - dist;
          } else {
            // Center somehow inside block: push out nearest edge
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
            // Bounce off wall & bleed tangential speed slightly
            ent.vx -= 1.32 * vn * nx;
            ent.vy -= 1.32 * vn * ny;
            ent.vx *= 0.82;
            ent.vy *= 0.82;
          }
        }
      }
    }

    // 3. Check solid full-street Police Roadblocks (impassable — forces 90° turns!)
    let hitRoadblock = false;
    if (city.roadblocks && city.roadblocks.length) {
      for (let i = 0; i < city.roadblocks.length; i++) {
        const rb = city.roadblocks[i];
        if (Math.abs(ent.x - rb.x) > rb.halfW + radius + 12) continue;
        if (Math.abs(ent.y - rb.y) > rb.halfH + radius + 12) continue;

        const left = rb.x - rb.halfW;
        const right = rb.x + rb.halfW;
        const top = rb.y - rb.halfH;
        const bottom = rb.y + rb.halfH;

        const closestX = Math.max(left, Math.min(ent.x, right));
        const closestY = Math.max(top, Math.min(ent.y, bottom));
        const dx = ent.x - closestX;
        const dy = ent.y - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq < radius * radius) {
          hitWall = true;
          hitRoadblock = true;
          let nx = 0, ny = 0, pen = 0;
          if (distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            nx = dx / dist;
            ny = dy / dist;
            pen = radius - dist;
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
    }

    if (hitWall && playSound && impactSpeed > 135 && ent.hitCooldown <= 0) {
      ent.hitCooldown = 0.35;
      screenShake = Math.min(14, impactSpeed * 0.032);
      window.HeistAudio.playHit();
      spawnParticles(ent.x, ent.y, hitRoadblock ? '#ef4444' : '#fbbf24', 14, 180, 4);
      if (hitRoadblock) {
        addFloatingText(ent.x, ent.y - 26, 'ROAD CLOSED! TURN!', '#f87171');
      } else if (impactSpeed > 250) {
        addFloatingText(ent.x, ent.y - 26, 'WALL SLAM!', '#f87171');
      }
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
  let obstacles = [];
  let roadCoins = [];
  let boostPads = [];
  let skidMarks = []; // { x1, y1, x2, y2, alpha } in world coordinates
  let particles = []; // world coordinates!
  let floatingTexts = []; // world coordinates!
  let crewMembers = [];
  let playerTrail = []; // breadcrumb trail so police strictly pursue from behind!

  let camX = 0;
  let camY = 0;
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
  let menuCamAngle = 0;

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
            Escape to <strong>${h.destIcon} ${h.destination}</strong> (${Math.round((Math.hypot(h.safehouseOffset.col, h.safehouseOffset.row - 0.5) * STRIDE) / PIXELS_PER_METER)}m away)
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

      // Render crisp live top-down preview of this exact car model (click to rev engine!)
      const pCanvas = card.querySelector('.car-preview-canvas');
      if (pCanvas) {
        pCanvas.title = `Click to hear ${c.name} engine!`;
        pCanvas.style.cursor = 'pointer';
        pCanvas.addEventListener('click', () => window.HeistAudio.playEngineRev(c.model));
        const pCtx = pCanvas.getContext('2d');
        pCtx.fillStyle = '#0f172a';
        pCtx.fillRect(0, 0, 96, 58);
        drawVehicleModel(pCtx, 48, 29, {
          model: c.model,
          length: c.model === 'f1' ? 74 : 66,
          width: c.model === 'f1' ? 38 : 36,
          color: c.color,
          stripe: c.stripe,
          heading: 0,
          headlights: false,
          isPlayer: false,
          doorOpen: 0,
          nitro: false,
          crewCount: 0,
        });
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
    els.hud.classList.add('hidden');
    els.actionBanner.classList.add('hidden');
    els.turnWarning.classList.add('hidden');
    els.driftMeter.classList.add('hidden');
    els.touchControls.classList.add('hidden');
    buildCityForHeist(currentHeist);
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
    obstacles = [];
    traffic = [];

    let seed = heist.id * 4127 + 881;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    // Scatter collectible gold coins & boost pads across the entire open city grid!
    const coinDensity = heist.gridRows >= 12 ? 0.24 : 0.4;
    const boostDensity = heist.gridRows >= 12 ? 0.11 : 0.16;
    for (let c = city.minCol; c <= city.maxCol; c++) {
      for (let r = city.minRow; r <= city.maxRow; r++) {
        // Keep start pickup street & safehouse plaza clear of clutter
        if (c === 0 && r >= 0 && r <= 1) continue;
        if (c === city.safehouse.col && r === city.safehouse.row) continue;

        // Vertical street coins between (c, r) and (c, r+1) — skip blocked streets!
        if (r < city.maxRow - 1 && !city.blockedEdges.has(edgeKey(c, r, c, r + 1)) && rand() < coinDensity) {
          for (let k = 1; k <= 3; k++) {
            roadCoins.push({
              x: nodeX(c),
              y: nodeY(r) + (STRIDE * k) / 4,
              value: 6 + heist.difficulty * 2,
              collected: false,
              spin: k * 0.7,
            });
          }
        }
        // Horizontal street coins between (c, r) and (c+1, r) — skip blocked streets!
        if (c < city.maxCol && !city.blockedEdges.has(edgeKey(c, r, c + 1, r)) && rand() < coinDensity) {
          for (let k = 1; k <= 3; k++) {
            roadCoins.push({
              x: nodeX(c) + (STRIDE * k) / 4,
              y: nodeY(r),
              value: 6 + heist.difficulty * 2,
              collected: false,
              spin: k * 0.7,
            });
          }
        }
        // Occasional green turbo pad on open mid-blocks
        if (r < city.maxRow - 1 && !city.blockedEdges.has(edgeKey(c, r, c, r + 1)) && rand() < boostDensity) {
          boostPads.push({
            x: nodeX(c),
            y: nodeY(r) + STRIDE * 0.5,
            angle: -Math.PI / 2,
            used: false,
          });
        } else if (c < city.maxCol && !city.blockedEdges.has(edgeKey(c, r, c + 1, r)) && rand() < boostDensity) {
          boostPads.push({
            x: nodeX(c) + STRIDE * 0.5,
            y: nodeY(r),
            angle: heist.safehouseOffset.col >= 0 ? 0 : Math.PI,
            used: false,
          });
        }
      }
    }

    // Spawn roaming city civilian traffic driving along open grid streets (kept clear of pickup zone)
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

    // Player car idles at the right curb outside the Robbery Building facing North!
    player = {
      x: city.startX,
      y: city.startY,
      vx: 0,
      vy: 0,
      heading: -Math.PI / 2, // Facing North (-y)
      speed: 0,
      latSpeed: 0,
      driftAmount: 0,
      driftCharge: 0,
      isDrifting: false,
      lastRearL: null,
      lastRearR: null,
      nitro: stats.maxNitro,
      maxNitro: stats.maxNitro,
      usingNitro: false,
      model: car.model,
      color: car.color,
      stripe: car.stripe,
      bounce: 0,
      doorOpen: 0,
      crewInside: 0,
      hitCooldown: 0,
      routeIndex: 0,
    };

    camX = player.x + 25;
    camY = player.y - 20;

    // 3 Crew members start at the Robbery Building doorway (east curb, x = ROAD_W/2 + 24) and sprint to the car!
    crewMembers = CREW_PROFILES.map((profile, idx) => ({
      ...profile,
      idx,
      x: ROAD_W / 2 + 28,
      y: city.startY - 26 + idx * 24,
      delay: 0.4 + idx * 0.9,
      state: 'waiting',
      bobPhase: idx * 2.1,
    }));

    // ALL police cruisers spawn BEHIND you on the South avenue — never ahead coming towards you!
    policeCars = [];
    for (let i = 0; i < heist.policeCount; i++) {
      const isSwat = heist.hasSwat && i === heist.policeCount - 1;
      const laneOffset = i % 2 === 0 ? -36 : 36;
      const sx = laneOffset;
      const sy = city.startY + 290 + i * 105;
      policeCars.push({
        id: i,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        heading: -Math.PI / 2, // Facing North, chasing behind your bumper!
        maxSpeed: heist.policeSpeed * (isSwat ? 1.03 : 0.96 + (i % 3) * 0.025),
        turnRate: heist.policeTurnRate,
        sirenPhase: i * 1.8,
        isSwat,
        trailIdx: 0,
        path: [],
        pathTimer: 0,
        hitCooldown: 0,
        countedDodge: false,
      });
    }

    playerTrail = [{ x: player.x, y: player.y }];
    skidMarks = [];
    particles = [];
    floatingTexts = [];

    showOverlay(null);
    els.hud.classList.remove('hidden');
    els.touchControls.classList.remove('hidden');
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

  // ================= WORLD PARTICLES & FLOATING TEXT =================
  function spawnParticles(worldX, worldY, color, count, speed = 130, size = 4) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.8) * speed;
      particles.push({
        x: worldX,
        y: worldY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.32 + Math.random() * 0.42,
        maxLife: 0.74,
        color,
        size: size * (0.6 + Math.random() * 0.8),
      });
    }
  }

  function addFloatingText(worldX, worldY, text, color = '#fde047') {
    floatingTexts.push({
      x: worldX,
      y: worldY,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  function angleDiff(target, current) {
    let d = target - current;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  // ================= UPDATE LOOP =================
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
      ft.y -= 36 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    if (state === 'menu') {
      menuCamAngle += dt * 0.25;
      camX = Math.cos(menuCamAngle) * 320;
      camY = -STRIDE + Math.sin(menuCamAngle) * 320;
      window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });
      return;
    }

    if (state === 'paused') {
      window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });
      return;
    }

    if (state === 'pickup') { updatePickupCutscene(dt); return; }
    if (state === 'chase') { updateChase(dt); return; }
    if (state === 'arriving') { updateArriving(dt); return; }
    if (state === 'busted') { updateBusted(dt); return; }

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
          addFloatingText(m.x, m.y - 24, `${m.name}: "${m.line}"`, '#fef08a');
        }
      } else if (m.state === 'running') {
        allBoarded = false;
        m.bobPhase += dt * 18;
        const targetX = player.x + 18;
        const targetY = player.y;
        const dx = targetX - m.x;
        const dy = targetY - m.y;
        const dist = Math.hypot(dx, dy);

        if (Math.random() < 0.22) {
          spawnParticles(m.x, m.y, '#4ade80', 1, 45, 3);
        }

        if (dist < 10) {
          m.state = 'boarded';
          player.crewInside += 1;
          player.bounce = 1;
          player.doorOpen = 1;
          els.hudCrewCount.textContent = `${player.crewInside}/3`;
          window.HeistAudio.playDoorSlam(m.idx);
          addFloatingText(player.x, player.y - 38, `${m.name} IN! (${player.crewInside}/3)`, '#4ade80');
          showBanner(
            'CREW BOARDING',
            player.crewInside < 3
              ? `${m.name} jumped in! (${player.crewInside}/3 aboard)`
              : 'ALL 3 CREW IN — HOLD W / ↑ TO DRIVE!'
          );
        } else {
          const runSpd = 120;
          m.x += (dx / dist) * runSpd * dt;
          m.y += (dy / dist) * runSpd * dt;
        }
      }
    });

    // Bring pursuing police cruisers rolling up behind you from the South street
    policeCars.forEach((cop, idx) => {
      cop.sirenPhase += dt * 10;
      if (pickupPhaseTimer > 1.0) {
        const stopY = city.startY + 215 + idx * 95;
        if (cop.y > stopY) cop.y -= 125 * dt;
      }
    });

    camX += (player.x + 20 - camX) * Math.min(1, dt * 5);
    camY += (player.y - 30 - camY) * Math.min(1, dt * 5);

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
      // Give a snappy initial launch North so you peel out right away!
      player.vx = 0;
      player.vy = -270;
      window.HeistAudio.playTireScreech();
      window.HeistAudio.startChaseMusic();
      showBanner('FLOOR IT!', `Follow the green arrow to ${currentHeist.destination} — pick your own route!`, 3200);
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

    // ===== 100% MANUAL 2D CAR & HANDBRAKE DRIFT PHYSICS =====
    const fx = Math.cos(player.heading);
    const fy = Math.sin(player.heading);
    const rx = -fy;
    const ry = fx;

    let fwd = player.vx * fx + player.vy * fy;
    let lat = player.vx * rx + player.vy * ry;

    // Nitro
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

    // Steering input (-1 left, +1 right)
    const steerInput = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const speedMag = Math.hypot(player.vx, player.vy);

    // Handbrake drift when holding SHIFT while moving & steering (or tapping brake while steering fast)
    const handbrake = keys.drift || (keys.down && steerInput !== 0 && fwd > 220);

    // Throttle / Brake / Reverse
    const maxSpd = stats.maxSpeed + (player.usingNitro ? stats.nitroBonusSpeed : 0) + (boostTimer > 0 ? 155 : 0);
    if (keys.up || player.usingNitro || boostTimer > 0) {
      const accelBoost = player.usingNitro || boostTimer > 0 ? 1.8 : 1.0;
      fwd += stats.accel * accelBoost * dt;
      if (fwd > maxSpd) fwd += (maxSpd - fwd) * Math.min(1, dt * 6);
    } else if (keys.down && !handbrake) {
      if (fwd > 18) {
        fwd = Math.max(0, fwd - stats.brakeForce * dt);
      } else {
        fwd = Math.max(-stats.reverseSpeed, fwd - stats.accel * 0.72 * dt);
      }
    } else {
      // Natural rolling coasting friction
      fwd *= Math.pow(0.45, dt);
      if (Math.abs(fwd) < 4) fwd = 0;
    }

    // Slight speed bleed while handbraking so you control your entry into 90° corners
    if (handbrake && fwd > 180) {
      fwd *= Math.pow(0.76, dt);
    }

    // Manual Steering Rotation — ZERO auto-cornering!
    if (steerInput !== 0 && speedMag > 12) {
      const steerFactor = Math.min(1, speedMag / 145);
      const revSign = fwd < -15 ? -1 : 1;
      const rate = handbrake ? stats.driftTurnRate : stats.turnRate;
      player.heading += steerInput * rate * steerFactor * revSign * dt;
    }

    // Recompute basis after heading rotation so rotating heading naturally creates real lateral slip!
    const nfx = Math.cos(player.heading);
    const nfy = Math.sin(player.heading);
    const nrx = -nfy;
    const nry = nfx;

    // Project old velocity onto new car axes (this is where REAL 2D drift physics comes from!)
    const prevSpeedVx = fx * fwd + rx * lat;
    const prevSpeedVy = fy * fwd + ry * lat;
    let newFwd = prevSpeedVx * nfx + prevSpeedVy * nfy;
    let newLat = prevSpeedVx * nrx + prevSpeedVy * nry;

    // Lateral tire grip: strong grip normally, slippery controlled power-slide when handbraking!
    const grip = handbrake ? stats.driftGrip : stats.normalGrip;
    newLat *= Math.exp(-grip * dt);

    player.vx = nfx * newFwd + nrx * newLat;
    player.vy = nfy * newFwd + nry * newLat;
    player.speed = Math.hypot(player.vx, player.vy);
    player.latSpeed = Math.abs(newLat);

    // Move car in 2D world
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Solid building block collisions!
    const hitWall = resolveCityCollisions(player, 20, true);
    if (hitWall) {
      player.driftCharge = Math.max(0, player.driftCharge - 0.8);
    }

    // Measure actual physical drift slip!
    const wasDrifting = player.isDrifting;
    const slipRatio = Math.min(1, Math.max(0, (player.latSpeed - 55) / 185));
    player.isDrifting = (slipRatio > 0.16 && player.speed > 135) || (handbrake && steerInput !== 0 && player.speed > 155);
    player.driftAmount += ((player.isDrifting ? Math.max(0.35, slipRatio) : 0) - player.driftAmount) * Math.min(1, dt * 10);

    if (player.isDrifting) {
      player.driftCharge = Math.min(2.6, player.driftCharge + dt * (0.95 + slipRatio * 0.95));
      player.nitro = Math.min(player.maxNitro, player.nitro + dt * 13);
    } else {
      // Release clean drift -> DRIFT MINI-TURBO!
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
        addFloatingText(player.x, player.y - 34, label, col);
        spawnParticles(player.x - nfx * 24, player.y - nfy * 24, col, 14 + tier * 5, 190, 5);
      }
      player.driftCharge = 0;
    }

    // Paint twin rear-wheel skid marks directly onto the 2D city asphalt!
    const rearCenterX = player.x - nfx * 22;
    const rearCenterY = player.y - nfy * 22;
    const rearLX = rearCenterX - nrx * 13;
    const rearLY = rearCenterY - nry * 13;
    const rearRX = rearCenterX + nrx * 13;
    const rearRY = rearCenterY + nry * 13;

    if (player.driftAmount > 0.22) {
      if (player.lastRearL && Math.hypot(rearLX - player.lastRearL.x, rearLY - player.lastRearL.y) < 60) {
        skidMarks.push({ x1: player.lastRearL.x, y1: player.lastRearL.y, x2: rearLX, y2: rearLY, alpha: 0.52 * player.driftAmount });
        skidMarks.push({ x1: player.lastRearR.x, y1: player.lastRearR.y, x2: rearRX, y2: rearRY, alpha: 0.52 * player.driftAmount });
        if (skidMarks.length > 520) skidMarks.splice(0, 2);
      }
      player.lastRearL = { x: rearLX, y: rearLY };
      player.lastRearR = { x: rearRX, y: rearRY };

      // Tire smoke & colored drift sparks
      if (Math.random() < 0.75) {
        spawnParticles(rearLX, rearLY, 'rgba(226, 232, 240, 0.62)', 1, 55, 5.5);
        spawnParticles(rearRX, rearRY, 'rgba(226, 232, 240, 0.62)', 1, 55, 5.5);
      }
      if (player.driftCharge >= 0.55 && Math.random() < 0.65) {
        const sparkCol = player.driftCharge >= 2.0 ? '#e879f9' : player.driftCharge >= 1.2 ? '#fb923c' : '#38bdf8';
        spawnParticles(rearCenterX, rearCenterY, sparkCol, 2, 130, 3.2);
      }
    } else {
      player.lastRearL = null;
      player.lastRearR = null;
    }

    // Nitro exhaust flames
    if (player.usingNitro || boostTimer > 0) {
      spawnParticles(rearCenterX, rearCenterY, Math.random() < 0.5 ? '#38bdf8' : '#f97316', 2, 95, 5);
    }

    const currentMph = Math.round(player.speed * 0.19);
    if (currentMph > topSpeedMph) topSpeedMph = currentMph;

    // Smooth camera follow with velocity look-ahead so you clearly see upcoming 90° intersections!
    const lookX = player.x + player.vx * 0.24;
    const lookY = player.y + player.vy * 0.24;
    camX += (lookX - camX) * Math.min(1, dt * 6.5);
    camY += (lookY - camY) * Math.min(1, dt * 6.5);

    // ===== ROAD COINS =====
    for (let i = 0; i < roadCoins.length; i++) {
      const c = roadCoins[i];
      if (c.collected) continue;
      c.spin += dt * 6;
      if (Math.hypot(player.x - c.x, player.y - c.y) < 34) {
        c.collected = true;
        runCoins += c.value;
        els.hudCoins.textContent = runCoins.toLocaleString();
        window.HeistAudio.playCoin();
        spawnParticles(c.x, c.y, '#fde047', 7, 110, 3);
        addFloatingText(c.x, c.y - 18, `+${c.value}`, '#fde047');
      }
    }

    // ===== BOOST PADS =====
    for (let i = 0; i < boostPads.length; i++) {
      const b = boostPads[i];
      if (b.used) continue;
      if (Math.hypot(player.x - b.x, player.y - b.y) < 42) {
        b.used = true;
        boostTimer = Math.max(boostTimer, 1.15);
        player.nitro = Math.min(player.maxNitro, player.nitro + 22);
        window.HeistAudio.playBoostPad();
        addFloatingText(b.x, b.y - 24, 'TURBO PAD!', '#4ade80');
      }
    }

    // ===== BARRICADES =====
    for (let i = 0; i < obstacles.length; i++) {
      const ob = obstacles[i];
      if (ob.hit) continue;
      if (Math.hypot(player.x - ob.x, player.y - ob.y) < 38) {
        ob.hit = true;
        player.vx *= 0.48;
        player.vy *= 0.48;
        player.driftCharge = 0;
        screenShake = 13;
        window.HeistAudio.playHit();
        spawnParticles(ob.x, ob.y, '#ef4444', 18, 220, 5);
        addFloatingText(ob.x, ob.y - 24, 'ROADBLOCK!', '#ef4444');
      }
    }

    // ===== ROAMING CIVILIAN TRAFFIC =====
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

      // Civilian cars turn around cleanly if they reach a full-street roadblock
      for (let r = 0; r < city.roadblocks.length; r++) {
        const rb = city.roadblocks[r];
        if (Math.abs(t.x - rb.x) < rb.halfW + 32 && Math.abs(t.y - rb.y) < rb.halfH + 32) {
          t.x = prevX;
          t.y = prevY;
          t.dir *= -1;
          t.heading += Math.PI;
          break;
        }
      }

      if (t.hitCooldown <= 0 && Math.hypot(player.x - t.x, player.y - t.y) < 42) {
        t.hitCooldown = 0.65;
        player.vx *= 0.56;
        player.vy *= 0.56;
        player.driftCharge = 0;
        screenShake = 10;
        window.HeistAudio.playHit();
        spawnParticles((player.x + t.x) * 0.5, (player.y + t.y) * 0.5, '#fb923c', 12, 180, 4);
        addFloatingText(player.x, player.y - 28, 'TRAFFIC CRASH!', '#f87171');
      }
    });

    // Record breadcrumb trail behind player so police ALWAYS chase from behind along your route!
    const lastTrail = playerTrail[playerTrail.length - 1];
    if (!lastTrail || Math.hypot(player.x - lastTrail.x, player.y - lastTrail.y) > 72) {
      playerTrail.push({ x: player.x, y: player.y });
      if (playerTrail.length > 650) {
        playerTrail.shift();
        policeCars.forEach((c) => { c.trailIdx = Math.max(0, c.trailIdx - 1); });
      }
    }

    // ===== REAR-PURSUIT 2D POLICE CHASE AI (NEVER AMBUSHES HEAD-ON!) =====
    const pCol = Math.round(player.x / STRIDE);
    const pRow = Math.round(player.y / STRIDE);
    const pFwdX = Math.cos(player.heading);
    const pFwdY = Math.sin(player.heading);
    let closestCopDist = 99999;

    policeCars.forEach((cop) => {
      cop.sirenPhase += dt * 11;
      if (cop.hitCooldown > 0) cop.hitCooldown -= dt;
      cop.pathTimer -= dt;

      const distToPlayer = Math.hypot(player.x - cop.x, player.y - cop.y);
      if (distToPlayer < closestCopDist) closestCopDist = distToPlayer;

      // Advance along the player's breadcrumb trail so police chase BEHIND you through the corners you took!
      while (cop.trailIdx < playerTrail.length - 1) {
        const wp = playerTrail[cop.trailIdx];
        if (Math.hypot(wp.x - cop.x, wp.y - cop.y) < 95) {
          cop.trailIdx++;
        } else {
          break;
        }
      }

      let targetX = player.x;
      let targetY = player.y;

      const trailPt = playerTrail[cop.trailIdx];
      const distToTrail = trailPt ? Math.hypot(trailPt.x - cop.x, trailPt.y - cop.y) : 9999;

      if (trailPt && cop.trailIdx < playerTrail.length - 1 && distToTrail < 440) {
        // Follow player's exact escape trail from behind!
        targetX = trailPt.x;
        targetY = trailPt.y;
      } else {
        // Fallback: BFS grid path toward player's rear bumper
        if (cop.pathTimer <= 0) {
          cop.pathTimer = 0.25 + Math.random() * 0.1;
          const cCol = Math.round(cop.x / STRIDE);
          const cRow = Math.round(cop.y / STRIDE);
          cop.path = findGridPath(cCol, cRow, pCol, pRow);
        }
        const sameVert = Math.abs(cop.x - player.x) < ROAD_W * 0.5 && Math.abs(Math.round(cop.x / STRIDE) * STRIDE - cop.x) < ROAD_W * 0.45;
        const sameHoriz = Math.abs(cop.y - player.y) < ROAD_W * 0.5 && Math.abs(Math.round(cop.y / STRIDE) * STRIDE - cop.y) < ROAD_W * 0.45;
        if (!(distToPlayer < 420 && (sameVert || sameHoriz)) && cop.path && cop.path.length > 1) {
          const wp = cop.path[1];
          targetX = nodeX(wp.col);
          targetY = nodeY(wp.row);
        } else {
          // Aim slightly behind the player's rear bumper rather than head-on!
          targetX = player.x - pFwdX * 36;
          targetY = player.y - pFwdY * 36;
        }
      }

      // Anti-head-on guard: if a police car somehow ended up directly in front of the player moving towards them,
      // make it peel aside & yield so police only chase from behind rather than insta-busting head-on!
      const toCopX = cop.x - player.x;
      const toCopY = cop.y - player.y;
      const aheadDot = (toCopX * pFwdX + toCopY * pFwdY) / Math.max(1, distToPlayer);
      const facingDot = Math.cos(cop.heading) * pFwdX + Math.sin(cop.heading) * pFwdY;
      const isHeadOn = distToPlayer < 360 && aheadDot > 0.45 && facingDot < -0.25 && player.speed > 100;

      if (isHeadOn) {
        // Veer cleanly to the side and slow to loop behind the player!
        const sideSign = (toCopX * -pFwdY + toCopY * pFwdX) >= 0 ? 1 : -1;
        targetX = cop.x + (-pFwdY * sideSign) * 180 - pFwdX * 80;
        targetY = cop.y + (pFwdX * sideSign) * 180 - pFwdY * 80;
      }

      const desiredHeading = Math.atan2(targetY - cop.y, targetX - cop.x);
      const diff = angleDiff(desiredHeading, cop.heading);
      const turnStep = Math.max(-cop.turnRate * dt, Math.min(cop.turnRate * dt, diff * 4.5 * dt));
      cop.heading += turnStep;

      const cornerSlow = Math.abs(diff) > 0.7 ? 0.68 : 1.0;
      const farBoost = distToPlayer > 1150 ? 1.24 : distToPlayer > 720 ? 1.14 : 1.0;
      const desiredSpd = cop.maxSpeed * cornerSlow * farBoost * (isHeadOn ? 0.45 : 1.0);

      const cfx = Math.cos(cop.heading);
      const cfy = Math.sin(cop.heading);
      const crx = -cfy;
      const cry = cfx;
      let cFwd = cop.vx * cfx + cop.vy * cfy;
      let cLat = cop.vx * crx + cop.vy * cry;

      cFwd += (desiredSpd - cFwd) * Math.min(1, dt * 3.8);
      cLat *= Math.exp(-4.2 * dt);

      cop.vx = cfx * cFwd + crx * cLat;
      cop.vy = cfy * cFwd + cry * cLat;
      cop.x += cop.vx * dt;
      cop.y += cop.vy * dt;

      resolveCityCollisions(cop, 20, false);

      if (Math.abs(cLat) > 75 && Math.random() < 0.4) {
        spawnParticles(cop.x - cfx * 20, cop.y - cfy * 20, 'rgba(203, 213, 225, 0.5)', 1, 50, 4);
      }

      if (distToPlayer < 115 && !cop.countedDodge) {
        cop.countedDodge = true;
        copsDodged += 1;
      } else if (distToPlayer > 240) {
        cop.countedDodge = false;
      }

      // BUSTED CHECK: Did the pursuing police car reach your car?!
      if (distToPlayer < 39) {
        triggerBusted();
      }
    });

    // Stop immediately if busted this frame so chase audio does NOT restart!
    if (state !== 'chase') return;

    if (heist.hasChopper) chopperAngle += dt * 1.7;

    // WIN CONDITION: Reached the specific Safehouse destination!
    const distToSafehouse = Math.hypot(player.x - city.safehouse.x, player.y - city.safehouse.y);
    if (distToSafehouse < 92) {
      triggerArrival();
      return;
    }

    // Continuous custom engine (V4 Prius, V8 Mustang, Turbo WRX, V12 F1) + siren + drift screech!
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

    updateCornerAndDriftHud();
    updateHud(closestCopDist, distToSafehouse);
  }

  function updateCornerAndDriftHud() {
    els.turnWarning.classList.add('hidden');

    // Live drift charge meter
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
    screenShake = 18;
    els.turnWarning.classList.add('hidden');
    els.driftMeter.classList.add('hidden');
    window.HeistAudio.playBusted();
    window.HeistAudio.stopContinuousLoops();

    spawnParticles(player.x, player.y, '#ef4444', 24, 240, 5);
    spawnParticles(player.x, player.y, '#3b82f6', 24, 240, 5);
    showBanner('BUSTED!', 'The police caught your getaway car!');

    if (runCoins > 0) {
      save.coins += runCoins;
      persistSave();
    }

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
    window.HeistAudio.playWin();
    window.HeistAudio.stopContinuousLoops();
    showBanner('SAFEHOUSE REACHED!', `Pulling into ${currentHeist.destination} — Crew safe!`);

    crewMembers = CREW_PROFILES.map((profile, idx) => ({
      ...profile,
      idx,
      x: player.x,
      y: player.y,
      targetX: city.safehouse.x + (idx - 1) * 44,
      targetY: city.safehouse.y - 45 + (idx % 2) * 18,
      bobPhase: idx * 2,
      state: 'celebrating',
    }));

    ['#22c55e', '#fde047', '#38bdf8', '#f97316'].forEach((col) => {
      spawnParticles(city.safehouse.x, city.safehouse.y, col, 16, 260, 5);
    });
  }

  function updateArriving(dt) {
    arrivalTimer += dt;
    window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });
    player.vx *= Math.pow(0.08, dt);
    player.vy *= Math.pow(0.08, dt);
    player.x += (city.safehouse.x - player.x) * Math.min(1, dt * 3.5);
    player.y += (city.safehouse.y - player.y) * Math.min(1, dt * 3.5);
    camX += (city.safehouse.x - camX) * Math.min(1, dt * 4);
    camY += (city.safehouse.y - camY) * Math.min(1, dt * 4);

    policeCars.forEach((cop) => {
      cop.sirenPhase += dt * 10;
      cop.vx *= Math.pow(0.1, dt);
      cop.vy *= Math.pow(0.1, dt);
      cop.x += cop.vx * dt;
      cop.y += cop.vy * dt;
    });

    if (arrivalTimer > 0.35) {
      crewMembers.forEach((m) => {
        m.bobPhase += dt * 14;
        m.x += (m.targetX - m.x) * Math.min(1, dt * 5);
        m.y += (m.targetY - m.y) * Math.min(1, dt * 5);
      });
    }

    if (Math.random() < 0.25) {
      spawnParticles(city.safehouse.x + (Math.random() - 0.5) * 180, city.safehouse.y + (Math.random() - 0.5) * 180, '#fde047', 6, 150, 4);
    }

    if (arrivalTimer >= 1.35) {
      openWinScreen();
    }
  }

  function updateBusted(dt) {
    bustedTimer += dt;
    window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });
    player.vx *= Math.pow(0.05, dt);
    player.vy *= Math.pow(0.05, dt);
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    policeCars.forEach((cop) => { cop.sirenPhase += dt * 16; });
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

  // ================= 2D CITY RENDERING =================
  function draw() {
    const theme = currentHeist.theme;
    ctx.save();

    // Base city asphalt background
    ctx.fillStyle = theme.road;
    ctx.fillRect(0, 0, W, H);

    // Camera transform (World -> Screen)
    ctx.save();
    let shakeX = 0, shakeY = 0;
    if (screenShake > 0.2) {
      shakeX = (Math.random() - 0.5) * screenShake;
      shakeY = (Math.random() - 0.5) * screenShake;
    }
    ctx.translate(W / 2 - camX + shakeX, H / 2 - camY + shakeY);

    drawCityStreetsAndMarkings(theme);
    drawSkidMarks();
    drawSafehousePlaza(currentHeist);

    // Boost pads
    boostPads.forEach((b) => {
      if (!isVisible(b.x, b.y, 90)) return;
      drawBoostPad(b.x, b.y, b.used, b.angle);
    });

    // Full-Street Police Lockdown Roadblocks (curb-to-curb barriers!)
    city.roadblocks.forEach((rb) => {
      if (!isVisible(rb.x, rb.y, 140)) return;
      drawFullRoadblock(rb);
    });

    // Collectible gold coins
    roadCoins.forEach((c) => {
      if (c.collected || !isVisible(c.x, c.y, 50)) return;
      drawCoin(c.x, c.y, c.spin);
    });

    // City building blocks (with sidewalks, rooftops, trees & Robbery Location building!)
    drawCityBlocks(theme);

    if (state !== 'menu') {
      // Civilian Traffic
      traffic.forEach((t) => {
        if (!isVisible(t.x, t.y, 90)) return;
        drawCar(t.x, t.y, {
          length: 58,
          width: 32,
          color: t.color,
          stripe: null,
          heading: t.heading,
          headlights: true,
        });
      });

      // Police Cruisers
      policeCars.forEach((cop) => {
        if (!isVisible(cop.x, cop.y, 120)) return;
        drawPoliceCar(cop);
      });

      // Player Getaway Car
      if (player) {
        const bounceScale = 1 + Math.sin(player.bounce * Math.PI) * 0.08;
        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.scale(bounceScale, bounceScale);
        drawCar(0, 0, {
          model: player.model,
          length: player.model === 'f1' ? 74 : 66,
          width: player.model === 'f1' ? 38 : 36,
          color: player.color,
          stripe: player.stripe,
          heading: player.heading,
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
        drawCrewPerson(m.x, m.y, m);
      });

      // Helicopter spotlight on Heists 6-8
      if (currentHeist.hasChopper && (state === 'chase' || state === 'busted')) {
        drawChopperSpotlight();
      }

      // World particles
      particles.forEach((p) => {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // World floating texts
      floatingTexts.forEach((ft) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.font = '900 15px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(0,0,0,0.88)';
        ctx.lineWidth = 4;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      });
    }

    ctx.restore(); // end world camera transform

    // Screen-space ambient tint
    ctx.fillStyle = theme.ambient;
    ctx.fillRect(0, 0, W, H);

    // Screen-space HUD overlays (Minimap, Offscreen Safehouse Arrow, Close-Police Siren Vignette)
    if (state === 'chase' || state === 'pickup' || state === 'busted' || state === 'arriving') {
      drawDirectionIndicator();
      drawCityMinimap();
      drawPoliceDangerVignette();
    }

    ctx.restore();
  }

  function isVisible(wx, wy, pad = 80) {
    return (
      wx > camX - W / 2 - pad &&
      wx < camX + W / 2 + pad &&
      wy > camY - H / 2 - pad &&
      wy < camY + H / 2 + pad
    );
  }

  function drawCityStreetsAndMarkings(theme) {
    const minX = city.minCol * STRIDE - ROAD_W / 2;
    const maxX = city.maxCol * STRIDE + ROAD_W / 2;
    const minY = city.minRow * STRIDE - ROAD_W / 2;
    const maxY = city.maxRow * STRIDE + ROAD_W / 2;

    // Outer perimeter grass/city border
    ctx.fillStyle = theme.ground;
    ctx.fillRect(minX - 900, minY - 900, maxX - minX + 1800, 900);
    ctx.fillRect(minX - 900, maxY, maxX - minX + 1800, 900);
    ctx.fillRect(minX - 900, minY, 900, maxY - minY);
    ctx.fillRect(maxX, minY, 900, maxY - minY);

    // Outer perimeter red/white barrier border
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 8;
    ctx.strokeRect(minX, minY, maxX - minX, maxY - minY);

    // Street center dashed yellow lines & crosswalks at every 90° intersection!
    ctx.strokeStyle = theme.stripe;
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 16]);

    // Vertical streets
    for (let c = city.minCol; c <= city.maxCol; c++) {
      const sx = nodeX(c);
      if (sx < camX - W / 2 - ROAD_W || sx > camX + W / 2 + ROAD_W) continue;
      for (let r = city.minRow; r < city.maxRow; r++) {
        const yTop = nodeY(r) + ROAD_W / 2;
        const yBot = nodeY(r + 1) - ROAD_W / 2;
        if (yBot < camY - H / 2 - 40 || yTop > camY + H / 2 + 40) continue;
        ctx.beginPath();
        ctx.moveTo(sx, yTop + 18);
        ctx.lineTo(sx, yBot - 18);
        ctx.stroke();
      }
    }

    // Horizontal streets
    for (let r = city.minRow; r <= city.maxRow; r++) {
      const sy = nodeY(r);
      if (sy < camY - H / 2 - ROAD_W || sy > camY + H / 2 + ROAD_W) continue;
      for (let c = city.minCol; c < city.maxCol; c++) {
        const xL = nodeX(c) + ROAD_W / 2;
        const xR = nodeX(c + 1) - ROAD_W / 2;
        if (xR < camX - W / 2 - 40 || xL > camX + W / 2 + 40) continue;
        ctx.beginPath();
        ctx.moveTo(xL + 18, sy);
        ctx.lineTo(xR - 18, sy);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);

    // Crosswalk zebra stripes at visible 90° intersections
    ctx.fillStyle = 'rgba(248, 250, 252, 0.25)';
    for (let c = city.minCol; c <= city.maxCol; c++) {
      const ix = nodeX(c);
      if (ix < camX - W / 2 - ROAD_W || ix > camX + W / 2 + ROAD_W) continue;
      for (let r = city.minRow; r <= city.maxRow; r++) {
        const iy = nodeY(r);
        if (iy < camY - H / 2 - ROAD_W || iy > camY + H / 2 + ROAD_W) continue;

        for (let s = -ROAD_W / 2 + 18; s < ROAD_W / 2 - 18; s += 20) {
          // North & South crosswalks
          ctx.fillRect(ix + s, iy - ROAD_W / 2 - 10, 10, 14);
          ctx.fillRect(ix + s, iy + ROAD_W / 2 - 4, 10, 14);
          // West & East crosswalks
          ctx.fillRect(ix - ROAD_W / 2 - 10, iy + s, 14, 10);
          ctx.fillRect(ix + ROAD_W / 2 - 4, iy + s, 14, 10);
        }
      }
    }
  }

  function drawSkidMarks() {
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < skidMarks.length; i++) {
      const s = skidMarks[i];
      if (!isVisible(s.x1, s.y1, 80)) continue;
      ctx.strokeStyle = `rgba(8, 12, 20, ${s.alpha})`;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    }
  }

  function drawCityBlocks(theme) {
    // Only visit visible city blocks around the camera so massive Level 7-8 maps stay silky 60fps!
    const minBx = Math.max(city.minCol, Math.floor((camX - W / 2 - BLOCK_W) / STRIDE));
    const maxBx = Math.min(city.maxCol - 1, Math.ceil((camX + W / 2 + BLOCK_W) / STRIDE));
    const minBy = Math.max(city.minRow, Math.floor((camY - H / 2 - BLOCK_W) / STRIDE));
    const maxBy = Math.min(city.maxRow - 1, Math.ceil((camY + H / 2 + BLOCK_W) / STRIDE));

    for (let bx = minBx; bx <= maxBx; bx++) {
      for (let by = minBy; by <= maxBy; by++) {
        const b = city.blocks.get(`${bx},${by}`);
        if (!b) continue;
        const left = b.bx * STRIDE + ROAD_W / 2;
        const top = b.by * STRIDE + ROAD_W / 2;

        // Sidewalk curb around entire city block
        ctx.fillStyle = theme.sidewalk;
        roundRect(ctx, left, top, BLOCK_W, BLOCK_W, 14);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 3;
        ctx.stroke();

        if (b.isRobbery) {
          drawRobberyBlock(left, top, currentHeist);
          continue;
        }

        // Building footprint inset from sidewalk
        const pad = b.roofPad;
        const bw = BLOCK_W - pad * 2;
        const bh = BLOCK_W - pad * 2;

        // Building drop shadow
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        roundRect(ctx, left + pad + 8, top + pad + 8, bw, bh, 8);
        ctx.fill();

        // Main roof
        ctx.fillStyle = b.color;
        roundRect(ctx, left + pad, top + pad, bw, bh, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Inner rooftop parapet / skylights
        ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.fillRect(left + pad + 18, top + pad + 18, bw - 36, bh - 36);

        ctx.fillStyle = b.windowColor;
        ctx.fillRect(left + pad + 32, top + pad + 32, bw - 64, 16);
        ctx.fillRect(left + pad + 32, top + pad + bh - 48, bw - 64, 16);

        if (b.hasAc) {
          ctx.fillStyle = '#475569';
          ctx.fillRect(left + pad + 44, top + pad + 70, 34, 26);
          ctx.fillRect(left + pad + bw - 82, top + pad + 76, 28, 22);
        }

        // Corner streetlamps on block sidewalks
        drawStreetLamp(left + 10, top + 10);
        drawStreetLamp(left + BLOCK_W - 10, top + BLOCK_W - 10);
      }
    }
  }

  function drawRobberyBlock(left, top, heist) {
    const pad = 16;
    const bw = BLOCK_W - pad * 2;
    const bh = BLOCK_W - pad * 2;
    const cx = left + BLOCK_W / 2;
    const cy = top + BLOCK_W / 2;

    ctx.fillStyle = heist.theme.buildingColor;
    roundRect(ctx, left + pad, top + pad, bw, bh, 10);
    ctx.fill();
    ctx.strokeStyle = heist.theme.buildingAccent;
    ctx.lineWidth = 4;
    ctx.stroke();

    // West entrance doorway facing player getaway car
    ctx.fillStyle = '#090d16';
    ctx.fillRect(left + pad - 6, cy - 30, 18, 60);

    // Flashing red heist alarm glow
    const pulse = Math.sin(globalTime * 15) * 0.5 + 0.5;
    const grad = ctx.createRadialGradient(left + pad, cy, 8, left + pad, cy, 110);
    grad.addColorStop(0, `rgba(239, 68, 68, ${0.48 * pulse})`);
    grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(left + pad, cy, 110, 0, Math.PI * 2);
    ctx.fill();

    // Rooftop sign
    ctx.fillStyle = '#090d16';
    roundRect(ctx, left + 40, cy - 56, BLOCK_W - 80, 112, 10);
    ctx.fill();
    ctx.font = '38px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(heist.emoji, cx, cy - 8);
    ctx.font = '900 14px Inter, sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(heist.name.toUpperCase(), cx, cy + 18, BLOCK_W - 96);
    ctx.fillStyle = pulse > 0.5 ? '#ef4444' : '#fca5a5';
    ctx.fillText('🚨 ROBBERY LOCATION', cx, cy + 38, BLOCK_W - 96);
  }

  function drawSafehousePlaza(heist) {
    const sx = city.safehouse.x;
    const sy = city.safehouse.y;
    if (!isVisible(sx, sy, 220)) return;

    ctx.save();
    const pulse = 0.8 + Math.sin(globalTime * 6) * 0.2;

    // Pulsing green escape beacon
    const grad = ctx.createRadialGradient(sx, sy, 18, sx, sy, 125 * pulse);
    grad.addColorStop(0, 'rgba(34, 197, 94, 0.55)');
    grad.addColorStop(1, 'rgba(34, 197, 94, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, 125 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Checkered target box
    const size = 148;
    const sq = 18.5;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (r === 0 || r === 7 || c === 0 || c === 7) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#16a34a';
          ctx.fillRect(sx - size / 2 + c * sq, sy - size / 2 + r * sq, sq, sq);
        }
      }
    }

    ctx.fillStyle = 'rgba(5, 46, 22, 0.86)';
    ctx.fillRect(sx - size / 2 + sq, sy - size / 2 + sq, size - sq * 2, size - sq * 2);

    ctx.font = '32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(heist.destIcon, sx, sy - 6);
    ctx.font = '900 13px Inter, sans-serif';
    ctx.fillStyle = '#4ade80';
    ctx.fillText(heist.destination.toUpperCase(), sx, sy + 18);
    ctx.font = '800 10px Inter, sans-serif';
    ctx.fillStyle = '#bbf7d0';
    ctx.fillText('SAFEHOUSE', sx, sy + 34);
    ctx.restore();
  }

  function drawDirectionIndicator() {
    if (!player) return;
    const dx = city.safehouse.x - player.x;
    const dy = city.safehouse.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 150) return;

    // Bold glowing green directional pointer orbiting your car & pointing straight at the Safehouse endpoint!
    const angle = Math.atan2(dy, dx);
    const px = W / 2 + (player.x - camX);
    const py = H / 2 + (player.y - camY);
    const pulse = 1 + Math.sin(globalTime * 7) * 0.08;
    const r = 78;
    const ax = px + Math.cos(angle) * r;
    const ay = py + Math.sin(angle) * r;

    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(angle);
    ctx.scale(pulse, pulse);

    // Glow behind pointer
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    glow.addColorStop(0, 'rgba(74, 222, 128, 0.55)');
    glow.addColorStop(1, 'rgba(74, 222, 128, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    // Crisp arrow chevron
    ctx.fillStyle = '#4ade80';
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-9, -10);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-9, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Distance pill right next to the pointer
    const lx = px + Math.cos(angle) * (r + 26);
    const ly = py + Math.sin(angle) * (r + 26);
    const meters = Math.max(1, Math.round(dist / PIXELS_PER_METER));
    ctx.save();
    ctx.font = '900 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = `${currentHeist.destIcon} ${meters}m`;
    const tw = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(5, 46, 22, 0.88)';
    roundRect(ctx, lx - tw / 2, ly - 10, tw, 20, 10);
    ctx.fill();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#bbf7d0';
    ctx.fillText(label, lx, ly + 0.5);
    ctx.restore();
  }

  function drawCityMinimap() {
    const mapSize = W < 680 ? 124 : 164;
    const margin = 18;
    const mx = margin;
    const my = H - mapSize - margin;

    const minX = city.minCol * STRIDE - ROAD_W / 2;
    const maxX = city.maxCol * STRIDE + ROAD_W / 2;
    const minY = city.minRow * STRIDE - ROAD_W / 2;
    const maxY = city.maxRow * STRIDE + ROAD_W / 2;
    const worldSpan = Math.max(maxX - minX, maxY - minY);
    const pad = 10;
    const scale = (mapSize - pad * 2) / worldSpan;

    const toMapX = (wx) => mx + pad + (wx - minX) * scale + (mapSize - pad * 2 - (maxX - minX) * scale) * 0.5;
    const toMapY = (wy) => my + pad + (wy - minY) * scale + (mapSize - pad * 2 - (maxY - minY) * scale) * 0.5;

    ctx.save();
    ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
    roundRect(ctx, mx, my, mapSize, mapSize, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Open city grid streets (scales cleanly even on giant Level 7-8 metropolises!)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = Math.max(1.2, ROAD_W * scale);
    for (let c = city.minCol; c <= city.maxCol; c++) {
      ctx.beginPath();
      ctx.moveTo(toMapX(nodeX(c)), toMapY(nodeY(city.minRow)));
      ctx.lineTo(toMapX(nodeX(c)), toMapY(nodeY(city.maxRow)));
      ctx.stroke();
    }
    for (let r = city.minRow; r <= city.maxRow; r++) {
      ctx.beginPath();
      ctx.moveTo(toMapX(nodeX(city.minCol)), toMapY(nodeY(r)));
      ctx.lineTo(toMapX(nodeX(city.maxCol)), toMapY(nodeY(r)));
      ctx.stroke();
    }

    // Draw full-street Police Roadblocks as bright red hazard bars on the minimap!
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.6;
    city.roadblocks.forEach((rb) => {
      const rx = toMapX(rb.x);
      const ry = toMapY(rb.y);
      const halfBar = Math.max(3, (ROAD_W * 0.55) * scale);
      ctx.beginPath();
      if (rb.horizontalBar) {
        ctx.moveTo(rx - halfBar, ry);
        ctx.lineTo(rx + halfBar, ry);
      } else {
        ctx.moveTo(rx, ry - halfBar);
        ctx.lineTo(rx, ry + halfBar);
      }
      ctx.stroke();
    });

    // Pulsing green Safehouse endpoint beacon
    const sx = toMapX(city.safehouse.x);
    const sy = toMapY(city.safehouse.y);
    const ringR = 7 + Math.sin(globalTime * 6) * 2.5;
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fill();

    // Police flashing dots
    policeCars.forEach((cop) => {
      const red = Math.sin(cop.sirenPhase) > 0;
      ctx.fillStyle = red ? '#ef4444' : '#3b82f6';
      ctx.beginPath();
      ctx.arc(toMapX(cop.x), toMapY(cop.y), 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Player directional arrow
    if (player) {
      const px = toMapX(player.x);
      const py = toMapY(player.y);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(player.heading);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(6.5, 0);
      ctx.lineTo(-4.5, -4.5);
      ctx.lineTo(-4.5, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawPoliceDangerVignette() {
    if (!player) return;
    let minDist = 9999;
    policeCars.forEach((c) => {
      const d = Math.hypot(player.x - c.x, player.y - c.y);
      if (d < minDist) minDist = d;
    });
    if (minDist < 260 || state === 'busted') {
      const flashRed = Math.sin(globalTime * 16) > 0;
      const intensity = state === 'busted' ? 0.3 : (1 - minDist / 260) * 0.24;
      const grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.78);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, flashRed ? `rgba(239, 68, 68, ${intensity})` : `rgba(59, 130, 246, ${intensity})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ================= ENTITY DRAWING HELPERS =================
  function drawStreetLamp(x, y) {
    const grad = ctx.createRadialGradient(x, y, 2, x, y, 28);
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
    grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBoostPad(x, y, used, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = used ? 0.3 : 0.95;
    for (let i = -1; i <= 1; i++) {
      const ox = i * 14;
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ox - 7, -15);
      ctx.lineTo(ox + 6, 0);
      ctx.lineTo(ox - 7, 15);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFullRoadblock(rb) {
    ctx.save();
    ctx.translate(rb.x, rb.y);
    if (!rb.horizontalBar) ctx.rotate(Math.PI / 2);

    const span = ROAD_W - 8;
    const redOn = Math.sin(globalTime * 11) > 0;

    // Red warning ground glow across the closed street
    const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 110);
    glow.addColorStop(0, redOn ? 'rgba(239, 68, 68, 0.34)' : 'rgba(245, 158, 11, 0.24)');
    glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 110, 0, Math.PI * 2);
    ctx.fill();

    // Heavy concrete/steel base spanning curb-to-curb
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, -span / 2, -15, span, 30, 6);
    ctx.fill();

    // High-contrast red & white diagonal hazard stripes
    for (let sx = -span / 2 + 6; sx < span / 2 - 12; sx += 24) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sx, -11, 12, 22);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(sx + 12, -11, 12, 22);
    }

    // Center "ROAD CLOSED" sign plate
    ctx.fillStyle = '#090d16';
    roundRect(ctx, -56, -12, 112, 24, 5);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fecaca';
    ctx.font = '900 10.5px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⛔ ROAD CLOSED', 0, 0.5);

    // Flashing beacons on left, center, and right
    [-span / 2 + 12, 0, span / 2 - 12].forEach((bx, idx) => {
      const lit = idx % 2 === 0 ? redOn : !redOn;
      ctx.fillStyle = lit ? '#ff2a2a' : '#fbbf24';
      ctx.beginPath();
      ctx.arc(bx, idx === 1 ? -16 : 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });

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

  // Draws car oriented along +X (heading = 0 points East/right)
  function drawCar(x, y, opts) {
    drawVehicleModel(ctx, x, y, opts);
  }

  function drawVehicleModel(c, x, y, opts) {
    const {
      model = 'sedan',
      length = 64,
      width = 36,
      color = '#94a3b8',
      stripe = null,
      heading = 0,
      headlights = false,
      isPlayer = false,
      doorOpen = 0,
      nitro = false,
      crewCount = 0,
    } = opts;

    c.save();
    c.translate(x, y);
    c.rotate(heading || 0);

    // Headlight cone pointing along +X
    if (headlights) {
      const beam = c.createLinearGradient(length / 2, 0, length / 2 + 108, 0);
      beam.addColorStop(0, model === 'rally' ? 'rgba(254, 249, 195, 0.44)' : 'rgba(254, 249, 195, 0.34)');
      beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
      c.fillStyle = beam;
      c.beginPath();
      c.moveTo(length / 2 - 2, -width * 0.42);
      c.lineTo(length / 2 + 108, -width * 0.98);
      c.lineTo(length / 2 + 108, width * 0.98);
      c.lineTo(length / 2 - 2, width * 0.42);
      c.closePath();
      c.fill();
    }

    if (model === 'f1') {
      drawF1Model(c, length, width, color, stripe, isPlayer, nitro, crewCount);
    } else if (model === 'mustang') {
      drawMustangModel(c, length, width, color, stripe, isPlayer, doorOpen, nitro, crewCount);
    } else if (model === 'rally') {
      drawRallyModel(c, length, width, color, stripe, isPlayer, doorOpen, nitro, crewCount);
    } else if (model === 'prius') {
      drawPriusModel(c, length, width, color, stripe, isPlayer, doorOpen, nitro, crewCount);
    } else {
      drawSedanModel(c, length, width, color, stripe);
    }

    c.restore();
  }

  function drawCrewPips(c, cx, crewCount) {
    if (crewCount <= 0) return;
    for (let i = 0; i < crewCount; i++) {
      c.fillStyle = CREW_PROFILES[i].color;
      c.beginPath();
      c.arc(cx, -8 + i * 8, 3.1, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.6)';
      c.lineWidth = 1;
      c.stroke();
    }
  }

  function drawTwinNitro(c, rearX, spread, fl) {
    c.fillStyle = '#38bdf8';
    c.beginPath();
    c.moveTo(rearX, -spread - 3.5);
    c.lineTo(rearX - fl, -spread);
    c.lineTo(rearX, -spread + 3.5);
    c.moveTo(rearX, spread - 3.5);
    c.lineTo(rearX - fl, spread);
    c.lineTo(rearX, spread + 3.5);
    c.fill();
    c.fillStyle = '#fef08a';
    c.beginPath();
    c.moveTo(rearX, -spread - 1.5);
    c.lineTo(rearX - fl * 0.55, -spread);
    c.lineTo(rearX, -spread + 1.5);
    c.moveTo(rearX, spread - 1.5);
    c.lineTo(rearX - fl * 0.55, spread);
    c.lineTo(rearX, spread + 1.5);
    c.fill();
  }

  // ===== MODEL 1: TOYOTA PRIUS (Aerodynamic Hybrid Hatchback) =====
  function drawPriusModel(c, len, w, color, accent, isPlayer, doorOpen, nitro, crewCount) {
    // Soft shadow
    c.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(c, -len / 2 + 4, -w / 2 + 4, len - 2, w - 2, 12);
    c.fill();

    // Open passenger door during crew boarding
    if (doorOpen > 0.05) {
      c.save();
      c.translate(4, w / 2 - 1);
      c.rotate(0.85 * doorOpen);
      c.fillStyle = color;
      c.fillRect(-20, 0, 20, 5);
      c.restore();
    }

    // Compact eco tires (tucked cleanly)
    c.fillStyle = '#090d16';
    c.fillRect(len * 0.16, -w / 2 - 2, 12, 3.5);
    c.fillRect(len * 0.16, w / 2 - 1.5, 12, 3.5);
    c.fillRect(-len * 0.34, -w / 2 - 2, 12, 3.5);
    c.fillRect(-len * 0.34, w / 2 - 1.5, 12, 3.5);

    // Wedge hatchback body (rounded front nose, curved roofline, blunt Kammback tail)
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-len / 2 + 4, -w * 0.44);
    c.lineTo(len * 0.22, -w * 0.48);
    c.quadraticCurveTo(len / 2 + 2, -w * 0.42, len / 2 + 2, 0);
    c.quadraticCurveTo(len / 2 + 2, w * 0.42, len * 0.22, w * 0.48);
    c.lineTo(-len / 2 + 4, w * 0.44);
    c.quadraticCurveTo(-len / 2, w * 0.42, -len / 2, 0);
    c.quadraticCurveTo(-len / 2, -w * 0.42, -len / 2 + 4, -w * 0.44);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    c.lineWidth = 1.5;
    c.stroke();

    // Huge sweeping panoramic Prius windshield
    c.fillStyle = '#0f172a';
    c.beginPath();
    c.moveTo(len * 0.02, -w * 0.38);
    c.lineTo(len * 0.29, -w * 0.32);
    c.lineTo(len * 0.29, w * 0.32);
    c.lineTo(len * 0.02, w * 0.38);
    c.closePath();
    c.fill();

    // Rounded fastback roof
    c.fillStyle = '#e2e8f0';
    roundRect(c, -len * 0.16, -w * 0.34, len * 0.19, w * 0.68, 5);
    c.fill();

    // Signature Prius split rear hatchback glass + black aero spoiler bar across the tail!
    c.fillStyle = '#0f172a';
    roundRect(c, -len * 0.43, -w * 0.34, len * 0.26, w * 0.68, 4);
    c.fill();
    c.fillStyle = '#020617';
    c.fillRect(-len * 0.34, -w * 0.36, 4.5, w * 0.72); // iconic Prius mid-glass spoiler bar!

    // Side mirrors
    c.fillStyle = color;
    c.fillRect(len * 0.14, -w * 0.54, 4, 5);
    c.fillRect(len * 0.14, w * 0.54 - 5, 4, 5);

    // Hybrid blue emblem on nose + boomerang LED headlights
    c.fillStyle = accent || '#38bdf8';
    c.beginPath();
    c.arc(len * 0.41, 0, 2.8, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#fef9c3';
    c.fillRect(len * 0.39, -w * 0.36, 6, 4.5);
    c.fillRect(len * 0.39, w * 0.36 - 4.5, 6, 4.5);

    // Vertical red Prius tail lights
    c.fillStyle = '#ef4444';
    c.fillRect(-len / 2 + 1, -w * 0.4, 3.5, 9);
    c.fillRect(-len / 2 + 1, w * 0.4 - 9, 3.5, 9);

    if (isPlayer) drawCrewPips(c, -len * 0.06, crewCount);
    if (nitro) drawTwinNitro(c, -len / 2, 5, 16 + Math.random() * 12);
  }

  // ===== MODEL 2: FORD MUSTANG GT V8 (Classic Fastback Pony Car) =====
  function drawMustangModel(c, len, w, color, stripe, isPlayer, doorOpen, nitro, crewCount) {
    // Shadow
    c.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(c, -len / 2 + 4, -w / 2 + 4, len, w, 6);
    c.fill();

    if (doorOpen > 0.05) {
      c.save();
      c.translate(2, w / 2);
      c.rotate(0.85 * doorOpen);
      c.fillStyle = color;
      c.fillRect(-20, 0, 20, 5);
      c.restore();
    }

    // Wide muscle tires
    c.fillStyle = '#090d16';
    c.fillRect(len * 0.16, -w / 2 - 3.5, 15, 4.5);
    c.fillRect(len * 0.16, w / 2 - 1, 15, 4.5);
    c.fillRect(-len * 0.38, -w / 2 - 4, 16, 5);
    c.fillRect(-len * 0.38, w / 2 - 1, 16, 5);

    // Muscular chiseled body (flat front grille, wide flared rear haunches)
    c.fillStyle = color;
    roundRect(c, -len / 2, -w / 2, len, w, 6);
    c.fill();

    // Dual Shelby racing stripes running nose-to-tail!
    c.fillStyle = stripe || '#fef9c3';
    c.fillRect(-len / 2 + 1, -6.5, len - 2, 4.5);
    c.fillRect(-len / 2 + 1, 2, len - 2, 4.5);

    // Long sculpted hood with raised black V8 power-dome hood scoop!
    c.fillStyle = '#0f172a';
    roundRect(c, len * 0.14, -6, 13, 12, 3);
    c.fill();
    c.fillStyle = '#475569';
    c.fillRect(len * 0.28, -4.5, 3, 9);

    // Recessed aggressive front grille + headlights
    c.fillStyle = '#090d16';
    c.fillRect(len / 2 - 3, -w * 0.32, 3.5, w * 0.64);
    c.fillStyle = '#fef08a';
    c.fillRect(len / 2 - 4, -w * 0.44, 4, 6);
    c.fillRect(len / 2 - 4, w * 0.44 - 6, 4, 6);

    // Pushed-back Mustang cabin + fastback rear louver window
    c.fillStyle = '#0f172a';
    roundRect(c, -len * 0.02, -w * 0.37, len * 0.18, w * 0.74, 3);
    c.fill();
    c.fillStyle = color;
    roundRect(c, -len * 0.22, -w * 0.35, len * 0.21, w * 0.7, 3);
    c.fill();
    // Re-apply stripes on roof
    c.fillStyle = stripe || '#fef9c3';
    c.fillRect(-len * 0.22, -6.5, len * 0.21, 4.5);
    c.fillRect(-len * 0.22, 2, len * 0.21, 4.5);

    // Sloped fastback rear window with dark louvers
    c.fillStyle = '#0f172a';
    roundRect(c, -len * 0.39, -w * 0.34, len * 0.16, w * 0.68, 3);
    c.fill();
    c.fillStyle = 'rgba(148,163,184,0.22)';
    c.fillRect(-len * 0.35, -w * 0.3, 2, w * 0.6);
    c.fillRect(-len * 0.30, -w * 0.3, 2, w * 0.6);

    // Black rear ducktail spoiler
    c.fillStyle = '#090d16';
    c.fillRect(-len / 2 + 1, -w * 0.45, 5, w * 0.9);

    // Iconic Mustang TRI-BAR taillights (3 red bars each side!)
    c.fillStyle = '#ff2a2a';
    for (let i = 0; i < 3; i++) {
      c.fillRect(-len / 2 - 0.5, -w * 0.42 + i * 3.5, 3, 2.3);
      c.fillRect(-len / 2 - 0.5, w * 0.42 - 9.5 + i * 3.5, 3, 2.3);
    }

    if (isPlayer) drawCrewPips(c, -len * 0.11, crewCount);
    if (nitro) drawTwinNitro(c, -len / 2 - 1, 9, 20 + Math.random() * 14);
  }

  // ===== MODEL 3: WRX RALLY TURBO (Widebody WRC Rally Sedan) =====
  function drawRallyModel(c, len, w, color, stripe, isPlayer, doorOpen, nitro, crewCount) {
    // Shadow
    c.fillStyle = 'rgba(0,0,0,0.48)';
    roundRect(c, -len / 2 + 4, -w / 2 + 4, len, w, 7);
    c.fill();

    if (doorOpen > 0.05) {
      c.save();
      c.translate(3, w / 2);
      c.rotate(0.85 * doorOpen);
      c.fillStyle = color;
      c.fillRect(-19, 0, 19, 5);
      c.restore();
    }

    // Chunky rally tires with gold rim highlights
    c.fillStyle = '#090d16';
    c.fillRect(len * 0.15, -w / 2 - 3.5, 15, 4.5);
    c.fillRect(len * 0.15, w / 2 - 1, 15, 4.5);
    c.fillRect(-len * 0.37, -w / 2 - 3.5, 15, 4.5);
    c.fillRect(-len * 0.37, w / 2 - 1, 15, 4.5);

    // Widebody rally shell with flared wheel arches
    c.fillStyle = color;
    roundRect(c, -len / 2, -w / 2, len, w, 7);
    c.fill();

    // Bold WRC gold livery flashes along sides & hood!
    c.fillStyle = stripe || '#facc15';
    c.beginPath();
    c.moveTo(-len * 0.35, -w * 0.48);
    c.lineTo(len * 0.25, -w * 0.48);
    c.lineTo(len * 0.05, -w * 0.28);
    c.lineTo(-len * 0.25, -w * 0.28);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(-len * 0.35, w * 0.48);
    c.lineTo(len * 0.25, w * 0.48);
    c.lineTo(len * 0.05, w * 0.28);
    c.lineTo(-len * 0.25, w * 0.28);
    c.closePath();
    c.fill();

    // Big WRX intercooler hood scoop
    c.fillStyle = '#090d16';
    roundRect(c, len * 0.18, -7, 11, 14, 3);
    c.fill();
    c.strokeStyle = stripe || '#facc15';
    c.lineWidth = 1.5;
    c.stroke();

    // 4 Round Rally Light Pods mounted across front bumper!
    c.fillStyle = '#fef9c3';
    [-11, -4, 4, 11].forEach((ly) => {
      c.beginPath();
      c.arc(len / 2 + 1, ly, 3.1, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#0f172a';
      c.lineWidth = 1;
      c.stroke();
    });

    // Front & rear windshields + roof air scoop
    c.fillStyle = '#0f172a';
    roundRect(c, len * 0.01, -w * 0.38, len * 0.18, w * 0.76, 3);
    c.fill();
    roundRect(c, -len * 0.32, -w * 0.35, len * 0.14, w * 0.7, 3);
    c.fill();

    // Roof vent scoop
    c.fillStyle = '#090d16';
    roundRect(c, -len * 0.08, -4, 7, 8, 2);
    c.fill();

    // Huge WRC twin-strut rear wing!
    c.fillStyle = '#090d16';
    c.fillRect(-len / 2 - 2, -w * 0.49, 8, w * 0.98);
    c.fillStyle = stripe || '#facc15';
    c.fillRect(-len / 2 - 2, -w * 0.49, 8, 3.5);
    c.fillRect(-len / 2 - 2, w * 0.49 - 3.5, 8, 3.5);

    if (isPlayer) drawCrewPips(c, -len * 0.15, crewCount);
    if (nitro) drawTwinNitro(c, -len / 2 - 2, 7, 20 + Math.random() * 14);
  }

  // ===== MODEL 4: APEX F1 RACER (True Open-Wheel Formula 1 Car!) =====
  function drawF1Model(c, len, w, color, stripe, isPlayer, nitro, crewCount) {
    // Ground shadow
    c.fillStyle = 'rgba(0,0,0,0.46)';
    c.beginPath();
    c.ellipse(2, 4, len * 0.48, w * 0.38, 0, 0, Math.PI * 2);
    c.fill();

    // Carbon suspension wishbone arms connecting monocoque to all 4 exposed wheels!
    c.strokeStyle = '#1e293b';
    c.lineWidth = 3;
    c.beginPath();
    // Front wishbones
    c.moveTo(len * 0.24, 0); c.lineTo(len * 0.22, -w * 0.48);
    c.moveTo(len * 0.12, 0); c.lineTo(len * 0.22, -w * 0.48);
    c.moveTo(len * 0.24, 0); c.lineTo(len * 0.22, w * 0.48);
    c.moveTo(len * 0.12, 0); c.lineTo(len * 0.22, w * 0.48);
    // Rear wishbones
    c.moveTo(-len * 0.24, 0); c.lineTo(-len * 0.26, -w * 0.48);
    c.moveTo(-len * 0.34, 0); c.lineTo(-len * 0.26, -w * 0.48);
    c.moveTo(-len * 0.24, 0); c.lineTo(-len * 0.26, w * 0.48);
    c.moveTo(-len * 0.34, 0); c.lineTo(-len * 0.26, w * 0.48);
    c.stroke();

    // 4 EXPOSED WIDE F1 SLICK TIRES (wider rears + Pirelli-style yellow sidewall rings!)
    const drawSlick = (tx, ty, tw, th) => {
      c.fillStyle = '#090d16';
      roundRect(c, tx - tw / 2, ty - th / 2, tw, th, 3.5);
      c.fill();
      c.strokeStyle = '#facc15';
      c.lineWidth = 1.2;
      c.strokeRect(tx - tw / 2 + 2.5, ty - th / 2 + 1.5, tw - 5, th - 3);
    };
    drawSlick(len * 0.22, -w * 0.44, 15, 8.5);
    drawSlick(len * 0.22, w * 0.44, 15, 8.5);
    drawSlick(-len * 0.26, -w * 0.45, 17, 10.5);
    drawSlick(-len * 0.26, w * 0.45, 17, 10.5);

    // Wide Multi-Element Front Wing (+X nose)
    c.fillStyle = '#0f172a';
    roundRect(c, len * 0.37, -w * 0.5, 9, w, 2);
    c.fill();
    c.fillStyle = color;
    c.fillRect(len * 0.39, -w * 0.46, 5, w * 0.92);
    // Crimson front wing endplates
    c.fillStyle = stripe || '#ef4444';
    c.fillRect(len * 0.36, -w * 0.52, 11, 3.5);
    c.fillRect(len * 0.36, w * 0.52 - 3.5, 11, 3.5);

    // Sculpted F1 Monocoque + Sidepods + Narrow Pointed Nosecone
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(len * 0.46, -2.8); // pointed nosecone tip
    c.lineTo(len * 0.46, 2.8);
    c.lineTo(len * 0.14, 6.5);
    c.lineTo(len * 0.06, w * 0.34); // flared sidepods
    c.lineTo(-len * 0.14, w * 0.32);
    c.lineTo(-len * 0.34, 6); // Coke-bottle rear taper!
    c.lineTo(-len * 0.34, -6);
    c.lineTo(-len * 0.14, -w * 0.32);
    c.lineTo(len * 0.06, -w * 0.34);
    c.lineTo(len * 0.14, -6.5);
    c.closePath();
    c.fill();

    // Carbon fiber floor & sidepod vents
    c.fillStyle = '#0f172a';
    c.fillRect(-len * 0.12, -w * 0.31, 14, 3.5);
    c.fillRect(-len * 0.12, w * 0.31 - 3.5, 14, 3.5);

    // Center championship stripe along nosecone & engine cover
    c.fillStyle = stripe || '#ef4444';
    c.fillRect(-len * 0.3, -2.5, len * 0.72, 5);

    // Open Cockpit + Carbon Halo + Racing Driver Helmet!
    c.fillStyle = '#020617';
    roundRect(c, -6, -5.5, 15, 11, 5);
    c.fill();
    // Driver Helmet
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(1, 0, 4.4, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#0ea5e9'; // helmet visor
    c.fillRect(2.8, -3, 2.5, 6);
    // Halo safety bar
    c.strokeStyle = '#1e293b';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(9, 0);
    c.quadraticCurveTo(3, -6, -4, -4.5);
    c.moveTo(9, 0);
    c.quadraticCurveTo(3, 6, -4, 4.5);
    c.stroke();

    // Wide Carbon DRS Rear Wing
    c.fillStyle = '#0f172a';
    roundRect(c, -len * 0.5, -w * 0.44, 10, w * 0.88, 2);
    c.fill();
    c.fillStyle = color;
    c.fillRect(-len * 0.48, -w * 0.4, 5, w * 0.8);
    c.fillStyle = stripe || '#ef4444';
    c.fillRect(-len * 0.51, -w * 0.46, 12, 3.5);
    c.fillRect(-len * 0.51, w * 0.46 - 3.5, 12, 3.5);

    // Blinking F1 Rear Rain Light
    c.fillStyle = Math.sin(globalTime * 16) > 0 ? '#ff2a2a' : '#7f1d1d';
    c.fillRect(-len * 0.51, -2.2, 3, 4.4);

    // Crew indicator pips neatly behind the airbox
    if (isPlayer) drawCrewPips(c, -len * 0.2, crewCount);

    // Central F1 Turbo Jet Flame on Nitro!
    if (nitro) {
      const fl = 24 + Math.random() * 18;
      c.fillStyle = '#38bdf8';
      c.beginPath();
      c.moveTo(-len * 0.5, -5.5);
      c.lineTo(-len * 0.5 - fl, 0);
      c.lineTo(-len * 0.5, 5.5);
      c.closePath();
      c.fill();
      c.fillStyle = '#fef08a';
      c.beginPath();
      c.moveTo(-len * 0.5, -2.5);
      c.lineTo(-len * 0.5 - fl * 0.6, 0);
      c.lineTo(-len * 0.5, 2.5);
      c.closePath();
      c.fill();
    }
  }

  // ===== CIVILIAN TRAFFIC SEDAN =====
  function drawSedanModel(c, len, w, color, stripe) {
    c.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(c, -len / 2 + 4, -w / 2 + 4, len, w, 8);
    c.fill();

    c.fillStyle = '#090d16';
    c.fillRect(len * 0.16, -w / 2 - 2.5, 13, 3.5);
    c.fillRect(len * 0.16, w / 2 - 1, 13, 3.5);
    c.fillRect(-len * 0.35, -w / 2 - 2.5, 13, 3.5);
    c.fillRect(-len * 0.35, w / 2 - 1, 13, 3.5);

    c.fillStyle = color;
    roundRect(c, -len / 2, -w / 2, len, w, 8);
    c.fill();

    if (stripe) {
      c.fillStyle = stripe;
      c.fillRect(-len / 2 + 2, -3.5, len - 4, 7);
    }

    c.fillStyle = '#0f172a';
    roundRect(c, len * 0.04, -w * 0.38, len * 0.22, w * 0.76, 4);
    c.fill();
    roundRect(c, -len * 0.28, -w * 0.34, len * 0.16, w * 0.68, 4);
    c.fill();

    c.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(c, -len * 0.12, -w * 0.34, len * 0.16, w * 0.68, 3);
    c.fill();

    c.fillStyle = '#ef4444';
    c.fillRect(-len / 2, -w * 0.4, 4, 8);
    c.fillRect(-len / 2, w * 0.4 - 8, 4, 8);
  }

  function drawPoliceCar(cop) {
    const len = cop.isSwat ? 74 : 64;
    const w = cop.isSwat ? 42 : 36;
    const redOn = Math.sin(cop.sirenPhase) > 0;

    ctx.save();
    ctx.translate(cop.x, cop.y);
    ctx.rotate(cop.heading);

    // Flashing red/blue siren bloom
    const glowCol = redOn ? 'rgba(239, 68, 68, 0.34)' : 'rgba(59, 130, 246, 0.34)';
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 68);
    grad.addColorStop(0, glowCol);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fill();

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    roundRect(ctx, -len / 2 + 4, -w / 2 + 4, len, w, 8);
    ctx.fill();

    // Body
    ctx.fillStyle = cop.isSwat ? '#0f172a' : '#111827';
    roundRect(ctx, -len / 2, -w / 2, len, w, 8);
    ctx.fill();

    // White roof/doors
    ctx.fillStyle = cop.isSwat ? '#334155' : '#f8fafc';
    ctx.fillRect(-len * 0.18, -w / 2 + 2, len * 0.36, w - 4);

    // Windshield
    ctx.fillStyle = '#020617';
    roundRect(ctx, len * 0.1, -w * 0.38, len * 0.18, w * 0.76, 3);
    ctx.fill();

    // Lightbar (red left, blue right)
    ctx.fillStyle = redOn ? '#ff2a2a' : '#7f1d1d';
    ctx.fillRect(0, -w * 0.38, 7, w * 0.36);
    ctx.fillStyle = !redOn ? '#3b82f6' : '#1e3a8a';
    ctx.fillRect(0, 1, 7, w * 0.36);

    // Push bumper
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(len / 2 - 1, -w * 0.38, 4, w * 0.76);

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
    const sx = player.x + Math.cos(chopperAngle) * 90;
    const sy = player.y + Math.sin(chopperAngle * 1.3) * 70;
    ctx.save();
    const grad = ctx.createRadialGradient(sx, sy, 14, sx, sy, 105);
    grad.addColorStop(0, 'rgba(248, 250, 252, 0.32)');
    grad.addColorStop(0.65, 'rgba(248, 250, 252, 0.12)');
    grad.addColorStop(1, 'rgba(248, 250, 252, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, 105, 0, Math.PI * 2);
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
