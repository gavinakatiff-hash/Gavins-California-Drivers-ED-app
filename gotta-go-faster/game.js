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
      turns: 4,
      reward: 150,
      policeCount: 1,
      policeSpeed: 375,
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
      turns: 5,
      reward: 250,
      policeCount: 2,
      policeSpeed: 405,
      policeTurnRate: 3.35,
      trafficCount: 9,
      roadblockCount: 1,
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
      turns: 6,
      reward: 400,
      policeCount: 2,
      policeSpeed: 435,
      policeTurnRate: 3.55,
      trafficCount: 12,
      roadblockCount: 2,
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
      turns: 7,
      reward: 600,
      policeCount: 3,
      policeSpeed: 465,
      policeTurnRate: 3.75,
      trafficCount: 15,
      roadblockCount: 3,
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
      turns: 8,
      reward: 850,
      policeCount: 3,
      policeSpeed: 495,
      policeTurnRate: 3.95,
      trafficCount: 18,
      roadblockCount: 4,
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
      turns: 9,
      reward: 1150,
      policeCount: 4,
      policeSpeed: 525,
      policeTurnRate: 4.15,
      trafficCount: 21,
      roadblockCount: 5,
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
      turns: 10,
      reward: 1550,
      policeCount: 4,
      policeSpeed: 555,
      policeTurnRate: 4.35,
      trafficCount: 24,
      roadblockCount: 6,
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
      turns: 12,
      reward: 2500,
      policeCount: 5,
      policeSpeed: 585,
      policeTurnRate: 4.55,
      trafficCount: 28,
      roadblockCount: 7,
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
      name: 'Street Coupe',
      desc: 'Nimble city getaway car. Crisp 90° cornering.',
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
      desc: 'Heavy torque with wide, smoky 90° handbrake slides.',
      cost: 450,
      color: '#dc2626',
      stripe: '#fef08a',
      emoji: '🏎️',
      speedBonus: 48,
      nitroBonus: 18,
      handlingBonus: 0.16,
    },
    {
      id: 'rally',
      name: 'Cyber Rally Turbo',
      desc: 'Lightning turn-in and super fast drift boost charge.',
      cost: 1100,
      color: '#06b6d4',
      stripe: '#f0abfc',
      emoji: '⚡',
      speedBonus: 92,
      nitroBonus: 36,
      handlingBonus: 0.36,
    },
    {
      id: 'supercar',
      name: 'Apex Gold Hypercar',
      desc: 'Built to shred downtown 90° corners and outrun SWAT.',
      cost: 2400,
      color: '#f59e0b',
      stripe: '#ffffff',
      emoji: '🔥',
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
    'Follow the glowing yellow GPS arrows painted on the streets!',
    'Watch the city minimap in the bottom-right for turns & cops!',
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

  // ================= 2D CITY MAP & ROUTE GENERATOR =================
  let city = {
    minCol: -3,
    maxCol: 3,
    minRow: -6,
    maxRow: 2,
    routeNodes: [], // [{col, row}] connected by 90° orthogonal street segments
    routeTurns: [], // [{col, row, inDir, outDir, turnType: 'LEFT'|'RIGHT', x, y}]
    totalRouteDist: 2000,
    startX: 0,
    startY: 0,
    safehouse: { col: 0, row: -4, x: 0, y: -2000 },
    robberyBlock: { bx: 0, by: 0 },
    blocks: new Map(), // key "bx,by" -> visual details
  };

  function nodeX(col) { return col * STRIDE; }
  function nodeY(row) { return row * STRIDE; }

  function buildCityForHeist(heist) {
    // Deterministic RNG per heist
    let seed = heist.id * 7919 + 104729;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    // Build a true 90° city street route starting at (0, 1) -> (0, 0) going North,
    // alternating horizontal (East/West) and vertical (North) segments for crisp 90° corners!
    const nodes = [{ col: 0, row: 1 }, { col: 0, row: 0 }];
    let curCol = 0;
    let curRow = 0;
    let nextAxis = 'H'; // first turn at (0, 0) goes East or West!
    let horizDir = heist.id % 2 === 0 ? 1 : -1;

    const maxHorizBound = Math.min(4, 2 + Math.floor(heist.difficulty / 3));

    for (let t = 0; t < heist.turns; t++) {
      if (nextAxis === 'H') {
        // Choose East or West so we stay inside city bounds and zigzag cleanly
        if (curCol >= maxHorizBound) horizDir = -1;
        else if (curCol <= -maxHorizBound) horizDir = 1;
        else if (t > 0 && rand() < 0.75) horizDir *= -1;

        const maxStep = horizDir > 0 ? maxHorizBound - curCol : curCol - (-maxHorizBound);
        const steps = Math.max(1, Math.min(maxStep, rand() < 0.55 ? 1 : 2));
        for (let s = 0; s < steps; s++) {
          curCol += horizDir;
          nodes.push({ col: curCol, row: curRow });
        }
        nextAxis = 'V';
      } else {
        // Go North 1 or 2 city blocks
        const steps = rand() < 0.6 ? 1 : 2;
        for (let s = 0; s < steps; s++) {
          curRow -= 1;
          nodes.push({ col: curCol, row: curRow });
        }
        nextAxis = 'H';
      }
    }

    // Add 1 final straight block to the safehouse so arrival feels dramatic
    if (nextAxis === 'V') {
      curRow -= 1;
      nodes.push({ col: curCol, row: curRow });
    } else {
      const dir = curCol >= 0 ? -1 : 1;
      curCol += dir;
      nodes.push({ col: curCol, row: curRow });
    }

    // Compute city bounds with 1 extra city street margin all around so players can freely loop blocks!
    let minCol = 0, maxCol = 0, minRow = 0, maxRow = 1;
    nodes.forEach((n) => {
      if (n.col < minCol) minCol = n.col;
      if (n.col > maxCol) maxCol = n.col;
      if (n.row < minRow) minRow = n.row;
      if (n.row > maxRow) maxRow = n.row;
    });
    minCol -= 1;
    maxCol += 1;
    minRow -= 1;
    maxRow += 1;

    // Identify every 90° corner turn along the route
    const turns = [];
    for (let i = 1; i < nodes.length - 1; i++) {
      const prev = nodes[i - 1];
      const curr = nodes[i];
      const next = nodes[i + 1];
      const dx1 = curr.col - prev.col;
      const dy1 = curr.row - prev.row;
      const dx2 = next.col - curr.col;
      const dy2 = next.row - curr.row;
      // 2D cross product tells us whether this 90° turn is LEFT or RIGHT in canvas coordinates (+y down)!
      const cross = dx1 * dy2 - dy1 * dx2;
      if (cross !== 0) {
        turns.push({
          idx: i,
          col: curr.col,
          row: curr.row,
          x: nodeX(curr.col),
          y: nodeY(curr.row),
          dx1, dy1, dx2, dy2,
          outHeading: Math.atan2(dy2, dx2),
          turnType: cross > 0 ? 'RIGHT' : 'LEFT',
        });
      }
    }

    const endNode = nodes[nodes.length - 1];

    // Generate visual building details for every city block (bx in [minCol..maxCol-1], by in [minRow..maxRow-1])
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

    city = {
      minCol,
      maxCol,
      minRow,
      maxRow,
      routeNodes: nodes,
      routeTurns: turns,
      totalRouteDist: (nodes.length - 1) * STRIDE,
      startX: 46,
      startY: STRIDE * 0.5, // halfway along street beside Robbery Building block (0,0)
      safehouse: {
        col: endNode.col,
        row: endNode.row,
        x: nodeX(endNode.col),
        y: nodeY(endNode.row),
      },
      robberyBlock: { bx: 0, by: 0 },
      blocks,
    };
  }

  // BFS shortest path over city intersections (used by Police AI & dynamic route progress!)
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

    if (hitWall && playSound && impactSpeed > 135 && ent.hitCooldown <= 0) {
      ent.hitCooldown = 0.35;
      screenShake = Math.min(14, impactSpeed * 0.032);
      window.HeistAudio.playHit();
      spawnParticles(ent.x, ent.y, '#fbbf24', 12, 180, 4);
      if (impactSpeed > 250) {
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
            Escape to <strong>${h.destIcon} ${h.destination}</strong> (${h.turns} city 90° turns)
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

    const nodes = city.routeNodes;

    // Place coin trails & boost pads along the city route (including corner apex coins!)
    for (let i = 1; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const ax = nodeX(a.col), ay = nodeY(a.row);
      const bx = nodeX(b.col), by = nodeY(b.row);

      // 3 coins along each street block
      for (let k = 1; k <= 3; k++) {
        const t = k / 4;
        roadCoins.push({
          x: ax + (bx - ax) * t,
          y: ay + (by - ay) * t,
          value: 6 + heist.difficulty * 2,
          collected: false,
          spin: k * 0.7,
        });
      }

      // Boost pad every 2 blocks on straightaways
      if (i % 2 === 1 && i < nodes.length - 2) {
        boostPads.push({
          x: (ax + bx) * 0.5,
          y: (ay + by) * 0.5,
          angle: Math.atan2(by - ay, bx - ax),
          used: false,
        });
      }
    }

    // Place police roadblocks on selected non-corner street midpoints (leaves half the street open to squeeze by!)
    let rbPlaced = 0;
    for (let i = 2; i < nodes.length - 2 && rbPlaced < heist.roadblockCount; i += 2) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const horizontal = a.row === b.row;
      const mx = (nodeX(a.col) + nodeX(b.col)) * 0.5;
      const my = (nodeY(a.row) + nodeY(b.row)) * 0.5;
      const sideSign = rbPlaced % 2 === 0 ? -1 : 1;
      obstacles.push({
        type: 'barricade',
        x: horizontal ? mx : mx + sideSign * 42,
        y: horizontal ? my + sideSign * 42 : my,
        angle: horizontal ? Math.PI / 2 : 0,
        hit: false,
      });
      rbPlaced++;
    }

    // Spawn roaming city civilian traffic driving along the grid streets!
    for (let t = 0; t < heist.trafficCount; t++) {
      const horiz = t % 2 === 0;
      const col = city.minCol + Math.floor(Math.random() * (city.maxCol - city.minCol + 1));
      const row = city.minRow + Math.floor(Math.random() * (city.maxRow - city.minRow + 1));
      // Keep start pickup zone & safehouse clear
      if (Math.abs(col) <= 0 && Math.abs(row - 0.5) <= 1) continue;
      if (col === city.safehouse.col && row === city.safehouse.row) continue;

      const dir = Math.random() < 0.5 ? 1 : -1;
      const laneOff = 38 * dir;
      traffic.push({
        horiz,
        dir,
        x: horiz ? nodeX(col) + (Math.random() - 0.5) * 200 : nodeX(col) + laneOff,
        y: horiz ? nodeY(row) - laneOff : nodeY(row) + (Math.random() - 0.5) * 200,
        heading: horiz ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2),
        speed: 135 + Math.random() * 65,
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

    // Police cruisers roll up from the South street (0, 1) and side streets!
    policeCars = [];
    for (let i = 0; i < heist.policeCount; i++) {
      const isSwat = heist.hasSwat && i === heist.policeCount - 1;
      // First 2 start south of pickup; extra cruisers patrol nearby intersections to join the chase!
      let sx, sy, sh;
      if (i < 2) {
        sx = i === 0 ? -36 : 36;
        sy = city.startY + 285 + i * 110;
        sh = -Math.PI / 2;
      } else {
        const routeIdx = Math.min(city.routeNodes.length - 3, 2 + (i - 2) * 2);
        const rn = city.routeNodes[routeIdx];
        sx = nodeX(rn.col);
        sy = nodeY(rn.row) + 90;
        sh = Math.PI / 2;
      }
      policeCars.push({
        id: i,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        heading: sh,
        maxSpeed: heist.policeSpeed * (isSwat ? 1.04 : 0.96 + (i % 3) * 0.03),
        turnRate: heist.policeTurnRate,
        sirenPhase: i * 1.8,
        isSwat,
        path: [],
        pathTimer: 0,
        hitCooldown: 0,
        countedDodge: false,
        lastRearL: null,
        lastRearR: null,
      });
    }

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

    // Bring first 2 police cruisers rolling into view from the South street
    policeCars.forEach((cop, idx) => {
      cop.sirenPhase += dt * 10;
      if (idx < 2 && pickupPhaseTimer > 1.0) {
        const stopY = city.startY + 195 + idx * 95;
        if (cop.y > stopY) cop.y -= 130 * dt;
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
    });

    if (allBoarded && pickupPhaseTimer > 3.15) {
      state = 'chase';
      // Give a snappy initial launch North so you peel out right away!
      player.vx = 0;
      player.vy = -270;
      window.HeistAudio.playTireScreech();
      window.HeistAudio.startChaseMusic();
      showBanner('FLOOR IT!', 'Hold W/↑ for Gas • A/D or ←/→ to Steer 90° Turns • SHIFT to Drift!', 3400);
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
      if (t.horiz) {
        t.x += t.dir * t.speed * dt;
        if (t.x > maxWorldX) t.x = minWorldX;
        if (t.x < minWorldX) t.x = maxWorldX;
      } else {
        t.y += t.dir * t.speed * dt;
        if (t.y > maxWorldY) t.y = minWorldY;
        if (t.y < minWorldY) t.y = maxWorldY;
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

    // ===== GRID-NAVIGATING 2D POLICE CHASE AI =====
    const pCol = Math.round(player.x / STRIDE);
    const pRow = Math.round(player.y / STRIDE);
    let closestCopDist = 99999;

    policeCars.forEach((cop) => {
      cop.sirenPhase += dt * 11;
      if (cop.hitCooldown > 0) cop.hitCooldown -= dt;
      cop.pathTimer -= dt;

      const distToPlayer = Math.hypot(player.x - cop.x, player.y - cop.y);
      if (distToPlayer < closestCopDist) closestCopDist = distToPlayer;

      // Recompute BFS city path every 0.25s
      if (cop.pathTimer <= 0) {
        cop.pathTimer = 0.22 + Math.random() * 0.1;
        const cCol = Math.round(cop.x / STRIDE);
        const cRow = Math.round(cop.y / STRIDE);
        cop.path = findGridPath(cCol, cRow, pCol, pRow);
      }

      // Pick steering target: direct intercept if in same street corridor, otherwise follow BFS intersection!
      const sameVertStreet = Math.abs(cop.x - player.x) < ROAD_W * 0.52 && Math.abs(Math.round(cop.x / STRIDE) * STRIDE - cop.x) < ROAD_W * 0.45;
      const sameHorizStreet = Math.abs(cop.y - player.y) < ROAD_W * 0.52 && Math.abs(Math.round(cop.y / STRIDE) * STRIDE - cop.y) < ROAD_W * 0.45;

      let targetX = player.x;
      let targetY = player.y;

      if (!(distToPlayer < 460 && (sameVertStreet || sameHorizStreet))) {
        if (cop.path && cop.path.length > 1) {
          const wp = cop.path[1];
          targetX = nodeX(wp.col);
          targetY = nodeY(wp.row);
        } else if (cop.path && cop.path.length === 1) {
          const wp = cop.path[0];
          const wpDist = Math.hypot(nodeX(wp.col) - cop.x, nodeY(wp.row) - cop.y);
          if (wpDist > 85) {
            targetX = nodeX(wp.col);
            targetY = nodeY(wp.row);
          }
        }
      }

      const desiredHeading = Math.atan2(targetY - cop.y, targetX - cop.x);
      const diff = angleDiff(desiredHeading, cop.heading);
      const turnStep = Math.max(-cop.turnRate * dt, Math.min(cop.turnRate * dt, diff * 4.5 * dt));
      cop.heading += turnStep;

      // Slow slightly for sharp 90° corners, accelerate hard on straights (fair catch-up if far behind)
      const cornerSlow = Math.abs(diff) > 0.7 ? 0.68 : 1.0;
      const farBoost = distToPlayer > 680 ? 1.18 : 1.0;
      const desiredSpd = cop.maxSpeed * cornerSlow * farBoost;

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

      // Police drift smoke & skid marks when sliding around 90° corners!
      if (Math.abs(cLat) > 75 && Math.random() < 0.4) {
        spawnParticles(cop.x - cfx * 20, cop.y - cfy * 20, 'rgba(203, 213, 225, 0.5)', 1, 50, 4);
      }

      // Near-miss dodge count
      if (distToPlayer < 115 && !cop.countedDodge) {
        cop.countedDodge = true;
        copsDodged += 1;
      } else if (distToPlayer > 240) {
        cop.countedDodge = false;
      }

      // BUSTED CHECK: Did the police reach your car?!
      if (distToPlayer < 40) {
        triggerBusted();
      }
    });

    if (heist.hasChopper) chopperAngle += dt * 1.7;

    // Continuous engine + siren + drift tire screech audio
    const speedRatio = player.speed / Math.max(1, stats.maxSpeed);
    const proximity = Math.max(0, Math.min(1, 1 - closestCopDist / 650));
    window.HeistAudio.updateChaseLoop(dt, {
      active: true,
      idling: false,
      speedRatio,
      nitro: player.usingNitro || boostTimer > 0,
      policeProximity: proximity,
      driftIntensity: player.driftAmount,
    });

    updateCornerAndDriftHud();

    // WIN CONDITION: Reached the specific Safehouse destination!
    const distToSafehouse = Math.hypot(player.x - city.safehouse.x, player.y - city.safehouse.y);
    if (distToSafehouse < 92) {
      triggerArrival();
    }

    updateHud(closestCopDist, distToSafehouse);
  }

  function updateCornerAndDriftHud() {
    // Find nearest upcoming 90° turn along the route within 340px ahead of player
    const bannerVisible = !els.actionBanner.classList.contains('hidden');
    let nextTurn = null;
    let bestDist = 360;

    for (let i = 0; i < city.routeTurns.length; i++) {
      const t = city.routeTurns[i];
      const d = Math.hypot(t.x - player.x, t.y - player.y);
      if (d < bestDist && d > 55) {
        // Check if turn is roughly in front of the player's current heading
        const toTurnAngle = Math.atan2(t.y - player.y, t.x - player.x);
        if (Math.abs(angleDiff(toTurnAngle, player.heading)) < 1.15) {
          bestDist = d;
          nextTurn = t;
        }
      }
    }

    if (nextTurn && !bannerVisible) {
      els.turnWarning.classList.remove('hidden');
      els.turnWarning.classList.add('sharp');
      els.turnArrow.textContent = nextTurn.turnType === 'RIGHT' ? '↱' : '↰';
      els.turnLabel.textContent = `90° ${nextTurn.turnType} TURN (${Math.round(bestDist / PIXELS_PER_METER)}m)`;
    } else {
      els.turnWarning.classList.add('hidden');
    }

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
    window.HeistAudio.updateChaseLoop(0.016, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });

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
    window.HeistAudio.updateChaseLoop(0.016, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0, driftIntensity: 0 });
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
    drawGpsRouteOnRoad();
    drawSkidMarks();
    drawSafehousePlaza(currentHeist);

    // Boost pads
    boostPads.forEach((b) => {
      if (!isVisible(b.x, b.y, 90)) return;
      drawBoostPad(b.x, b.y, b.used, b.angle);
    });

    // Barricades
    obstacles.forEach((ob) => {
      if (!isVisible(ob.x, ob.y, 90)) return;
      drawBarricade(ob.x, ob.y, ob.angle, ob.hit);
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
          length: 64,
          width: 36,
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

  function drawGpsRouteOnRoad() {
    const nodes = city.routeNodes;
    if (nodes.length < 2) return;

    ctx.save();
    // Glowing animated GPS ribbon painted onto the city streets!
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.34)';
    ctx.lineWidth = 14;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash([28, 24]);
    ctx.lineDashOffset = -globalTime * 85;
    ctx.beginPath();
    ctx.moveTo(nodeX(nodes[0].col), nodeY(nodes[0].row));
    for (let i = 1; i < nodes.length; i++) {
      ctx.lineTo(nodeX(nodes[i].col), nodeY(nodes[i].row));
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw bold pulsing 90° TURN CHEVRONS right inside every corner intersection!
    const pulse = 0.72 + Math.sin(globalTime * 7) * 0.28;
    city.routeTurns.forEach((t) => {
      if (!isVisible(t.x, t.y, 120)) return;
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.outHeading);
      ctx.globalAlpha = pulse;

      // Glowing circular turn pad
      ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.fill();

      // Big directional arrows pointing down the new 90° street
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let k = -1; k <= 1; k++) {
        const ox = k * 20;
        ctx.beginPath();
        ctx.moveTo(ox - 10, -18);
        ctx.lineTo(ox + 8, 0);
        ctx.lineTo(ox - 10, 18);
        ctx.stroke();
      }
      ctx.restore();
    });

    ctx.restore();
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
    city.blocks.forEach((b) => {
      const left = b.bx * STRIDE + ROAD_W / 2;
      const top = b.by * STRIDE + ROAD_W / 2;
      if (left + BLOCK_W < camX - W / 2 - 40 || left > camX + W / 2 + 40) return;
      if (top + BLOCK_W < camY - H / 2 - 40 || top > camY + H / 2 + 40) return;

      // Sidewalk curb around entire city block
      ctx.fillStyle = theme.sidewalk;
      roundRect(ctx, left, top, BLOCK_W, BLOCK_W, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 3;
      ctx.stroke();

      if (b.isRobbery) {
        drawRobberyBlock(left, top, currentHeist);
        return;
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
    });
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
    if (dist < 260) return;

    // Draw a crisp floating compass arrow around the car pointing toward the Safehouse!
    const angle = Math.atan2(dy, dx);
    const px = W / 2 + (player.x - camX);
    const py = H / 2 + (player.y - camY);
    const r = 68;
    const ax = px + Math.cos(angle) * r;
    const ay = py + Math.sin(angle) * r;

    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(angle);
    ctx.fillStyle = '#4ade80';
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-7, -7);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawCityMinimap() {
    const mapSize = W < 680 ? 118 : 156;
    const margin = 16;
    const mx = W - mapSize - margin;
    const my = H - mapSize - (W < 680 ? 84 : 20);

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
    // Minimap background
    ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
    roundRect(ctx, mx, my, mapSize, mapSize, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Draw city streets
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = Math.max(3, ROAD_W * scale);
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

    // Draw golden 90° GPS route
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    city.routeNodes.forEach((n, i) => {
      const rx = toMapX(nodeX(n.col));
      const ry = toMapY(nodeY(n.row));
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    });
    ctx.stroke();

    // Safehouse dot
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(toMapX(city.safehouse.x), toMapY(city.safehouse.y), 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Police flashing dots
    policeCars.forEach((cop) => {
      const red = Math.sin(cop.sirenPhase) > 0;
      ctx.fillStyle = red ? '#ef4444' : '#3b82f6';
      ctx.beginPath();
      ctx.arc(toMapX(cop.x), toMapY(cop.y), 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Player arrow
    if (player) {
      const px = toMapX(player.x);
      const py = toMapY(player.y);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(player.heading);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(-4, -4);
      ctx.lineTo(-4, 4);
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

  function drawBarricade(x, y, angle, hit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = hit ? 0.35 : 1;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-38, -10, 76, 20);
    for (let i = -32; i < 32; i += 16) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(i, -8, 8, 16);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(i + 8, -8, 8, 16);
    }
    const blink = Math.sin(globalTime * 12) > 0;
    ctx.fillStyle = blink ? '#fbbf24' : '#78350f';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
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
    const { length, width, color, stripe, heading, headlights, isPlayer, doorOpen, nitro, crewCount } = opts;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading || 0);

    // Headlight cone pointing along +X
    if (headlights) {
      const beam = ctx.createLinearGradient(length / 2, 0, length / 2 + 105, 0);
      beam.addColorStop(0, 'rgba(254, 249, 195, 0.34)');
      beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(length / 2, -width * 0.42);
      ctx.lineTo(length / 2 + 105, -width * 0.95);
      ctx.lineTo(length / 2 + 105, width * 0.95);
      ctx.lineTo(length / 2, width * 0.42);
      ctx.closePath();
      ctx.fill();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    roundRect(ctx, -length / 2 + 4, -width / 2 + 4, length, width, 9);
    ctx.fill();

    // Open passenger door animation during pickup
    if (doorOpen > 0.05) {
      ctx.save();
      ctx.translate(4, width / 2);
      ctx.rotate(0.85 * doorOpen);
      ctx.fillStyle = color;
      ctx.fillRect(-20, 0, 20, 5);
      ctx.restore();
    }

    // Tires
    ctx.fillStyle = '#090d16';
    ctx.fillRect(length * 0.16, -width / 2 - 3, 14, 4);
    ctx.fillRect(length * 0.16, width / 2 - 1, 14, 4);
    ctx.fillRect(-length * 0.36, -width / 2 - 3, 14, 4);
    ctx.fillRect(-length * 0.36, width / 2 - 1, 14, 4);

    // Body
    ctx.fillStyle = color;
    roundRect(ctx, -length / 2, -width / 2, length, width, 9);
    ctx.fill();

    // Racing stripe
    if (stripe) {
      ctx.fillStyle = stripe;
      ctx.fillRect(-length / 2 + 2, -4, length - 4, 8);
    }

    // Front & rear windshields
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, length * 0.04, -width * 0.38, length * 0.22, width * 0.76, 4);
    ctx.fill();
    roundRect(ctx, -length * 0.28, -width * 0.34, length * 0.16, width * 0.68, 4);
    ctx.fill();

    // Roof
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    roundRect(ctx, -length * 0.12, -width * 0.34, length * 0.16, width * 0.68, 3);
    ctx.fill();

    // 3 Crew dots visible on getaway car roof
    if (isPlayer && crewCount > 0) {
      for (let i = 0; i < crewCount; i++) {
        ctx.fillStyle = CREW_PROFILES[i].color;
        ctx.beginPath();
        ctx.arc(-3, -8 + i * 8, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Taillights
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-length / 2, -width * 0.4, 4, 8);
    ctx.fillRect(-length / 2, width * 0.4 - 8, 4, 8);

    // Nitro exhaust flames
    if (nitro) {
      const fl = 16 + Math.random() * 14;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(-length / 2, -10);
      ctx.lineTo(-length / 2 - fl, -6);
      ctx.lineTo(-length / 2, -2);
      ctx.moveTo(-length / 2, 2);
      ctx.lineTo(-length / 2 - fl, 6);
      ctx.lineTo(-length / 2, 10);
      ctx.fill();
    }

    ctx.restore();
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
