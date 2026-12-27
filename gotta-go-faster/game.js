// Gotta Go Faster — 8-Heist Police Chase Getaway Game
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
      distance: 650,
      reward: 150,
      policeCount: 1,
      policeSpeed: 28.5,
      policeAggro: 0.55,
      trafficRate: 1.55,
      roadblockRate: 0,
      oilRate: 0,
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
      distance: 820,
      reward: 250,
      policeCount: 2,
      policeSpeed: 30.8,
      policeAggro: 0.65,
      trafficRate: 1.35,
      roadblockRate: 0.12,
      oilRate: 0,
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
      distance: 1000,
      reward: 400,
      policeCount: 2,
      policeSpeed: 33.2,
      policeAggro: 0.76,
      trafficRate: 1.18,
      roadblockRate: 0.24,
      oilRate: 0.12,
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
      distance: 1200,
      reward: 600,
      policeCount: 3,
      policeSpeed: 35.5,
      policeAggro: 0.85,
      trafficRate: 1.05,
      roadblockRate: 0.34,
      oilRate: 0.2,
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
      distance: 1420,
      reward: 850,
      policeCount: 3,
      policeSpeed: 38.0,
      policeAggro: 0.94,
      trafficRate: 0.92,
      roadblockRate: 0.42,
      oilRate: 0.28,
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
      distance: 1650,
      reward: 1150,
      policeCount: 4,
      policeSpeed: 40.4,
      policeAggro: 1.02,
      trafficRate: 0.84,
      roadblockRate: 0.5,
      oilRate: 0.32,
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
      distance: 1920,
      reward: 1550,
      policeCount: 4,
      policeSpeed: 42.8,
      policeAggro: 1.12,
      trafficRate: 0.76,
      roadblockRate: 0.58,
      oilRate: 0.36,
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
      distance: 2250,
      reward: 2500,
      policeCount: 5,
      policeSpeed: 45.2,
      policeAggro: 1.22,
      trafficRate: 0.68,
      roadblockRate: 0.66,
      oilRate: 0.42,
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
      desc: 'Reliable getaway hatchback. Balanced handling.',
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
      desc: 'Heavy horsepower with scorching straight-line speed.',
      cost: 450,
      color: '#dc2626',
      stripe: '#fef08a',
      emoji: '🏎️',
      speedBonus: 4.5,
      nitroBonus: 18,
      handlingBonus: 0.08,
    },
    {
      id: 'rally',
      name: 'Cyber Rally Turbo',
      desc: 'Razor-sharp steering and rapid nitro recharge.',
      cost: 1100,
      color: '#06b6d4',
      stripe: '#f0abfc',
      emoji: '⚡',
      speedBonus: 8.5,
      nitroBonus: 36,
      handlingBonus: 0.24,
    },
    {
      id: 'supercar',
      name: 'Apex Gold Hypercar',
      desc: 'Built to outrun the Federal Reserve SWAT fleet.',
      cost: 2400,
      color: '#f59e0b',
      stripe: '#ffffff',
      emoji: '🔥',
      speedBonus: 13.5,
      nitroBonus: 55,
      handlingBonus: 0.35,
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
      desc: 'Larger nitro capacity, faster recharge & stronger burst.',
      maxLevel: 5,
      baseCost: 120,
      costStep: 155,
    },
    {
      id: 'tires',
      name: 'Apex Grip Tires',
      desc: 'Sharper lane-weaving and faster recovery from bumps.',
      maxLevel: 5,
      baseCost: 110,
      costStep: 140,
    },
  ];

  // The 3 crew members who rob the location and jump in your car
  const CREW_PROFILES = [
    { name: 'Vinnie', color: '#ef4444', bagColor: '#22c55e', line: 'GOT THE LOOT!' },
    { name: 'Roxy', color: '#a855f7', bagColor: '#fbbf24', line: 'COPS COMING!' },
    { name: 'Tank', color: '#f59e0b', bagColor: '#38bdf8', line: 'FLOOR IT!!' },
  ];

  const TIPS = [
    'Hold SPACE for Nitro!',
    'Hit green boost chevrons!',
    'Upgrade your engine in Garage!',
    'Avoid traffic & barricades!',
    'Brake briefly to thread gaps!',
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
      // Ignore storage quota errors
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
      maxSpeed: 33.5 + car.speedBonus + eng * 2.4, // m/s
      nitroBoostSpeed: 15.5 + nit * 1.8, // extra m/s during nitro
      accel: 22 + eng * 2.0 + car.speedBonus * 0.4,
      steerSpeed: 1.95 + car.handlingBonus + tir * 0.14,
      maxNitro: 100 + car.nitroBonus + nit * 16,
      nitroRecharge: 11 + nit * 2.2,
      nitroDrain: 34,
      bumpPenalty: Math.max(0.42, 0.65 - tir * 0.045), // speed retention on hit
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
    if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') keys.nitro = true;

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
    if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') keys.nitro = false;
  });

  // On-screen touch/pointer controls
  document.querySelectorAll('.touch-btn').forEach((btn) => {
    const ctrl = btn.dataset.control;
    const setCtrl = (val) => {
      if (ctrl === 'left') keys.left = val;
      if (ctrl === 'right') keys.right = val;
      if (ctrl === 'brake') keys.down = val;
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

  function getRoadMetrics() {
    const roadWidth = Math.min(460, Math.max(280, W * 0.52));
    const roadLeft = (W - roadWidth) / 2;
    const roadRight = roadLeft + roadWidth;
    const laneWidth = roadWidth / 4;
    return { roadWidth, roadLeft, roadRight, laneWidth, centerX: W / 2 };
  }

  function roadXToScreen(roadX) {
    const { centerX, roadWidth } = getRoadMetrics();
    return centerX + roadX * (roadWidth * 0.5);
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

  // ================= GAME STATE =================
  // States: 'menu', 'pickup', 'chase', 'arriving', 'busted', 'win', 'paused'
  let state = 'menu';
  let stateBeforePause = 'chase';
  let currentHeist = HEISTS[0];
  let garageReturnTo = 'menu'; // 'menu' | 'win' | 'lose'

  let player = null;
  let policeCars = [];
  let traffic = [];
  let obstacles = []; // cones, roadblocks, oil
  let roadCoins = [];
  let boostPads = [];
  let particles = [];
  let floatingTexts = [];
  let crewMembers = []; // animated people during pickup & arrival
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

  // Demo background camera scroll on menu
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
            Escape to <strong>${h.destIcon} ${h.destination}</strong> (${h.distance}m)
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

    // Upgrades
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

    // Cars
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
    const totalMeters = heist.distance + 260;
    const colors = ['#334155', '#1e293b', '#3f3f46', '#27272a', '#2e3440', '#312e81'];
    for (let y = -120; y < totalMeters; y += 26) {
      // Leave space on right side near y=0 for the robbed location building, and near distance for safehouse
      const skipRight = Math.abs(y) < 35 || Math.abs(y - heist.distance) < 42;
      const skipLeft = Math.abs(y - heist.distance) < 42;
      if (!skipLeft) {
        sceneryBuildings.push({
          side: -1,
          worldY: y,
          heightM: 14 + ((y * 7) % 9),
          depthPx: 75 + ((y * 13) % 45),
          color: colors[Math.abs(y) % colors.length],
          litWindows: (y * 17) % 5 !== 0,
        });
      }
      if (!skipRight) {
        sceneryBuildings.push({
          side: 1,
          worldY: y + 4,
          heightM: 14 + ((y * 11) % 9),
          depthPx: 75 + ((y * 19) % 45),
          color: colors[Math.abs(y + 3) % colors.length],
          litWindows: (y * 23) % 4 !== 0,
        });
      }
    }
  }

  function startHeist(heist) {
    currentHeist = heist;
    const stats = getPlayerStats();
    const car = getEquippedCar();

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

    // Player car waits curbside on the right lane outside the robbed location
    player = {
      roadX: 0.72,
      worldY: 0,
      speed: 0,
      vx: 0,
      angle: 0,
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

    // Spawn the 3 robbers who just robbed the building on the right sidewalk
    crewMembers = CREW_PROFILES.map((profile, idx) => ({
      ...profile,
      idx,
      // Starts inside the robbed building doorway on the right (roadX ~ 1.48)
      roadX: 1.52,
      worldY: 3.5 - idx * 1.4,
      delay: 0.45 + idx * 0.95,
      state: 'waiting', // waiting -> running -> boarded
      bobPhase: idx * 2.1,
      shoutTimer: 0,
    }));

    // Police cars start off-screen behind and roll in as crew boards
    policeCars = [];
    for (let i = 0; i < heist.policeCount; i++) {
      const laneChoices = [-0.72, -0.24, 0.24, 0.72];
      const isSwat = heist.hasSwat && i === heist.policeCount - 1;
      policeCars.push({
        id: i,
        roadX: laneChoices[i % laneChoices.length],
        worldY: -30 - i * 11, // start behind the player and roll into view
        speed: heist.policeSpeed * (0.94 + i * 0.025),
        baseSpeed: heist.policeSpeed * (isSwat ? 1.03 : 0.96 + (i % 3) * 0.03),
        angle: 0,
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
    particles = [];
    floatingTexts = [];

    nextTrafficSpawnY = 55;
    nextObstacleSpawnY = 95;
    nextCoinSpawnY = 38;
    nextBoostSpawnY = 120;

    generateScenery(heist);

    // Pre-seed initial stretch so road looks rich immediately
    for (let i = 0; i < 6; i++) {
      spawnAheadEntities(heist, 150);
    }

    // Update UI
    showOverlay(null);
    els.hud.classList.remove('hidden');
    els.touchControls.classList.remove('hidden');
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
    const stopSpawningY = heist.distance - 48; // keep final approach clean for the safehouse!

    // Civilian traffic
    while (nextTrafficSpawnY < horizonY && nextTrafficSpawnY < stopSpawningY) {
      const lane = LANES[Math.floor(Math.random() * LANES.length)];
      const oncoming = lane < 0 && Math.random() < 0.35;
      traffic.push({
        roadX: lane,
        worldY: nextTrafficSpawnY,
        speed: oncoming ? -(10 + Math.random() * 6) : 11 + Math.random() * 9,
        color: TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)],
        width: 34,
        height: 60 + (Math.random() < 0.22 ? 16 : 0),
        hit: false,
      });
      const spacing = (24 + Math.random() * 26) * heist.trafficRate;
      nextTrafficSpawnY += Math.max(18, spacing);
    }

    // Roadblocks, traffic cones, & oil slicks
    while (nextObstacleSpawnY < horizonY && nextObstacleSpawnY < stopSpawningY) {
      const roll = Math.random();
      if (roll < heist.roadblockRate) {
        // Police roadblock spanning 2 lanes (always leaves 2 open lanes to weave through!)
        const startLaneIdx = Math.floor(Math.random() * 3); // 0, 1, or 2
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
        // Traffic cone cluster
        obstacles.push({
          type: 'cone',
          roadX: LANES[Math.floor(Math.random() * LANES.length)],
          worldY: nextObstacleSpawnY,
          hit: false,
        });
      }
      nextObstacleSpawnY += Math.max(38, 76 - heist.difficulty * 4.5 + Math.random() * 28);
    }

    // Collectible gold coin lines
    while (nextCoinSpawnY < horizonY && nextCoinSpawnY < stopSpawningY) {
      const lane = LANES[Math.floor(Math.random() * LANES.length)];
      const count = 3 + Math.floor(Math.random() * 3);
      for (let c = 0; c < count; c++) {
        roadCoins.push({
          roadX: lane,
          worldY: nextCoinSpawnY + c * 6.5,
          value: 5 + heist.difficulty * 2,
          collected: false,
          spin: c * 0.6,
        });
      }
      nextCoinSpawnY += 54 + Math.random() * 36;
    }

    // Speed boost chevrons
    while (nextBoostSpawnY < horizonY && nextBoostSpawnY < stopSpawningY) {
      boostPads.push({
        roadX: LANES[Math.floor(Math.random() * LANES.length)],
        worldY: nextBoostSpawnY,
        used: false,
      });
      nextBoostSpawnY += 115 + Math.random() * 65;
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
        life: 0.35 + Math.random() * 0.45,
        maxLife: 0.8,
        color,
        size: size * (0.6 + Math.random() * 0.8),
      });
    }
  }

  function addFloatingText(worldX, worldY, text, color = '#fde047') {
    floatingTexts.push({
      roadX: worldX,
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

    // Update particles & floating texts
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
      menuScrollY += 16 * dt;
      window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0 });
      return;
    }

    if (state === 'paused') {
      window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0 });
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

    // win state: slow idle
    window.HeistAudio.updateChaseLoop(dt, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0 });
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

    // Animate 3 crew members running out of the robbed building into the car!
    let allBoarded = true;
    crewMembers.forEach((m) => {
      if (m.state === 'waiting') {
        allBoarded = false;
        if (pickupPhaseTimer >= m.delay) {
          m.state = 'running';
          m.shoutTimer = 1.1;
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

        // Drop celebratory dollar bill particles as they sprint with loot!
        if (Math.random() < 0.22) {
          const sx = roadXToScreen(m.roadX);
          const sy = worldYToScreen(m.worldY);
          spawnParticles(sx, sy, '#4ade80', 1, 45, 3);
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
              : 'ALL 3 CREW IN — HIT THE GAS!'
          );
        } else {
          const runSpeed = 1.55;
          m.roadX += (dx / dist) * runSpeed * dt;
          m.worldY += (dy / dist) * (runSpeed * 5) * dt;
        }
      }
    });

    // Bring police rolling onto the scene right behind you as crew finishes boarding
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
    });

    // Launch into full chase shortly after 3rd crew member hops in!
    if (allBoarded && pickupPhaseTimer > 3.25) {
      state = 'chase';
      player.speed = 20;
      window.HeistAudio.playTireScreech();
      window.HeistAudio.startChaseMusic();
      showBanner('POLICE CHASE!', `Reach ${currentHeist.destination} before the police catch you!`, 2600);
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

    // Target speed (auto-accelerates smoothly; Up/W gives extra urgency, Down/S brakes)
    let targetSpeed = stats.maxSpeed;
    if (keys.up) targetSpeed *= 1.04;
    if (keys.down) targetSpeed *= 0.48;
    if (player.usingNitro) targetSpeed += stats.nitroBoostSpeed;
    if (boostTimer > 0) targetSpeed += 14;

    // Accelerate or brake toward target speed
    if (player.speed < targetSpeed) {
      const rate = player.usingNitro || boostTimer > 0 ? stats.accel * 1.9 : stats.accel;
      player.speed = Math.min(targetSpeed, player.speed + rate * dt);
    } else {
      const decel = keys.down ? 36 : 16;
      player.speed = Math.max(targetSpeed, player.speed - decel * dt);
    }

    // Steering
    let steerInput = 0;
    if (keys.left) steerInput -= 1;
    if (keys.right) steerInput += 1;
    if (player.slipTimer > 0) {
      steerInput += Math.sin(globalTime * 24) * 0.85;
    }

    const steerRate = stats.steerSpeed * (keys.down ? 1.18 : 1.0);
    player.vx += (steerInput * steerRate - player.vx) * Math.min(1, dt * 11);
    player.roadX += player.vx * dt;

    // Keep car inside curbs (slight scrape slowdown if rubbing edges)
    if (player.roadX < -0.9) {
      player.roadX = -0.9;
      player.vx = Math.max(0, player.vx);
      player.speed = Math.max(14, player.speed - 6 * dt);
    } else if (player.roadX > 0.9) {
      player.roadX = 0.9;
      player.vx = Math.min(0, player.vx);
      player.speed = Math.max(14, player.speed - 6 * dt);
    }

    player.angle = player.vx * 0.14;
    player.worldY += player.speed * dt;
    cameraWorldY = player.worldY;

    const currentMph = Math.round(player.speed * 2.55);
    if (currentMph > topSpeedMph) topSpeedMph = currentMph;

    // Exhaust flames when nitro/boost active
    if (player.usingNitro || boostTimer > 0) {
      const px = roadXToScreen(player.roadX);
      const py = worldYToScreen(player.worldY) + 34;
      spawnParticles(px + (Math.random() - 0.5) * 12, py, Math.random() < 0.5 ? '#38bdf8' : '#f97316', 2, 95, 5);
    } else if (Math.abs(steerInput) > 0.5 && Math.random() < 0.35) {
      const px = roadXToScreen(player.roadX);
      const py = worldYToScreen(player.worldY) + 28;
      spawnParticles(px, py, 'rgba(226, 232, 240, 0.55)', 1, 35, 4);
    }

    // Spawn upcoming road entities
    spawnAheadEntities(heist, 150);

    // Update civilian traffic & check player collisions
    for (let i = traffic.length - 1; i >= 0; i--) {
      const t = traffic[i];
      t.worldY += t.speed * dt;

      if (t.worldY < player.worldY - 70) {
        traffic.splice(i, 1);
        continue;
      }

      if (!t.hit && player.hitCooldown <= 0 && checkCarOverlap(player.roadX, player.worldY, t.roadX, t.worldY, 0.24, 3.3)) {
        t.hit = true;
        player.hitCooldown = 0.55;
        player.speed = Math.max(11, player.speed * stats.bumpPenalty);
        screenShake = 11;
        window.HeistAudio.playHit();
        const sx = roadXToScreen(player.roadX);
        const sy = worldYToScreen(player.worldY);
        spawnParticles(sx, sy, '#fb923c', 14, 180, 4);
        addFloatingText(player.roadX, player.worldY + 3, 'CRASH! SLOWED!', '#f87171');
        // Knock traffic car aside slightly
        t.roadX += player.roadX < t.roadX ? 0.3 : -0.3;
      }
    }

    // Update obstacles (barricades, cones, oil slicks)
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const ob = obstacles[i];
      if (ob.worldY < player.worldY - 65) {
        obstacles.splice(i, 1);
        continue;
      }

      if (!ob.hit && checkCarOverlap(player.roadX, player.worldY, ob.roadX, ob.worldY, 0.23, 2.2)) {
        ob.hit = true;
        const sx = roadXToScreen(ob.roadX);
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
            screenShake = 13;
            window.HeistAudio.playHit();
            spawnParticles(sx, sy, '#ef4444', 18, 220, 5);
            addFloatingText(player.roadX, player.worldY + 3, 'ROADBLOCK HIT!', '#ef4444');
          }
        } else {
          // Cone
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
      if (!c.collected && checkCarOverlap(player.roadX, player.worldY, c.roadX, c.worldY, 0.24, 2.5)) {
        c.collected = true;
        runCoins += c.value;
        els.hudCoins.textContent = runCoins.toLocaleString();
        window.HeistAudio.playCoin();
        const sx = roadXToScreen(c.roadX);
        const sy = worldYToScreen(c.worldY);
        spawnParticles(sx, sy, '#fde047', 7, 110, 3);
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
        boostTimer = 1.15;
        player.nitro = Math.min(player.maxNitro, player.nitro + 22);
        window.HeistAudio.playBoostPad();
        addFloatingText(player.roadX, player.worldY + 4, 'TURBO PAD!', '#4ade80');
      }
    }

    // Update pursuing police cruisers!
    let closestGap = 999;
    policeCars.forEach((cop, idx) => {
      cop.sirenPhase += dt * 11;
      if (cop.stunTimer > 0) cop.stunTimer -= dt;

      const gap = player.worldY - cop.worldY; // positive = police behind player

      // Catch-up pursuit AI: police accelerate hard if far behind, press relentlessly if close
      let desiredSpeed = cop.baseSpeed;
      if (gap > 58) {
        // Keep tension alive: distant cops floor it so the chase never disappears
        desiredSpeed = Math.max(desiredSpeed, player.speed * 1.07 + 4);
      } else if (gap > 26) {
        desiredSpeed = cop.baseSpeed + heist.policeAggro * 2.2;
      } else if (gap > 0) {
        // Closing in for the bust!
        desiredSpeed = cop.baseSpeed + heist.policeAggro * 3.1;
      } else {
        // Slightly ahead — try to cut across & box player in
        desiredSpeed = player.speed * 0.96;
      }

      if (cop.stunTimer > 0) desiredSpeed *= 0.65;

      cop.speed += (desiredSpeed - cop.speed) * Math.min(1, dt * 4.5);
      cop.worldY += cop.speed * dt;

      // Police steering: pursue player's lane while trying to weave around traffic
      let targetX = player.roadX + Math.sin(globalTime * 1.4 + cop.weaveSeed) * (gap > 16 ? 0.36 : 0.08);

      // Avoid hitting civilian cars directly in front of the police car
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
      cop.angle = (moveX / Math.max(0.001, dt)) * 0.14;

      // Count near-miss dodges
      if (Math.abs(gap) < 8 && !cop.countedDodge) {
        cop.countedDodge = true;
        copsDodged += 1;
      } else if (gap > 22) {
        cop.countedDodge = false;
      }

      const absGap = Math.abs(gap);
      if (absGap < closestGap) closestGap = gap;

      // BUSTED CHECK: Did a police car reach your car?!
      if (checkCarOverlap(player.roadX, player.worldY, cop.roadX, cop.worldY, 0.25, 3.2)) {
        triggerBusted(cop);
      }
    });

    // Overhead chopper spotlight on Heists 6-8
    if (heist.hasChopper) {
      chopperAngle += dt * 1.7;
    }

    // Update continuous engine + siren audio
    const speedRatio = player.speed / Math.max(1, stats.maxSpeed);
    const proximity = Math.max(0, Math.min(1, 1 - Math.max(0, closestGap) / 65));
    window.HeistAudio.updateChaseLoop(dt, {
      active: true,
      idling: false,
      speedRatio,
      nitro: player.usingNitro || boostTimer > 0,
      policeProximity: proximity,
    });

    // Approaching destination alert
    const distLeft = heist.distance - player.worldY;
    if (distLeft <= 170 && distLeft > 12) {
      showBanner('ALMOST THERE!', `${heist.destination} straight ahead — ${Math.ceil(distLeft)}m!`);
    }

    // WIN CONDITION: Reached the specific safehouse location!
    if (player.worldY >= heist.distance) {
      triggerArrival();
    }

    updateHud(closestGap);
  }

  function checkCarOverlap(ax, ay, bx, by, xThresh, yThresh) {
    return Math.abs(ax - bx) < xThresh && Math.abs(ay - by) < yThresh;
  }

  function triggerBusted(catchingCop) {
    if (state !== 'chase') return;
    state = 'busted';
    bustedTimer = 0;
    screenShake = 18;
    window.HeistAudio.playBusted();
    window.HeistAudio.updateChaseLoop(0.016, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0 });

    const sx = roadXToScreen(player.roadX);
    const sy = worldYToScreen(player.worldY);
    spawnParticles(sx, sy, '#ef4444', 24, 240, 5);
    spawnParticles(sx, sy, '#3b82f6', 24, 240, 5);
    showBanner('BUSTED!', 'The police caught your getaway car!');

    // Keep any road coins collected during the chase
    if (runCoins > 0) {
      save.coins += runCoins;
      persistSave();
    }

    // Brief dramatic freeze before showing the Lose overlay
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
    window.HeistAudio.playWin();
    window.HeistAudio.updateChaseLoop(0.016, { active: false, idling: false, speedRatio: 0, nitro: false, policeProximity: 0 });
    showBanner('SAFEHOUSE REACHED!', `Pulling into ${currentHeist.destination} — Crew safe!`);

    // Spawn celebratory crew hopping out at destination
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

    // Confetti burst!
    const px = roadXToScreen(player.roadX);
    const py = worldYToScreen(player.worldY);
    ['#22c55e', '#fde047', '#38bdf8', '#f97316'].forEach((col) => {
      spawnParticles(px, py, col, 16, 260, 5);
    });
  }

  function updateArriving(dt) {
    arrivalTimer += dt;
    // Decelerate car smoothly into safehouse bay
    player.speed = Math.max(0, player.speed - 28 * dt);
    player.worldY += player.speed * dt;
    player.roadX += (0 - player.roadX) * Math.min(1, dt * 3.5);
    player.angle *= 0.85;
    cameraWorldY += (currentHeist.distance + 4 - cameraWorldY) * Math.min(1, dt * 4);

    // Police skid to a halt outside the safehouse perimeter
    policeCars.forEach((cop) => {
      cop.sirenPhase += dt * 10;
      const stopLine = currentHeist.distance - 14;
      if (cop.worldY < stopLine) {
        cop.speed = Math.max(0, cop.speed - 25 * dt);
        cop.worldY = Math.min(stopLine, cop.worldY + cop.speed * dt);
      }
    });

    // Crew hops out celebrating
    if (arrivalTimer > 0.35) {
      crewMembers.forEach((m) => {
        m.bobPhase += dt * 14;
        m.roadX += (m.targetX - m.roadX) * Math.min(1, dt * 5);
        m.worldY += (m.targetY - m.worldY) * Math.min(1, dt * 5);
      });
    }

    // Extra gold fireworks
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
    // Speed bonus rewards fast clean escapes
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

    // Next robbery button visibility
    const nextHeist = HEISTS.find((h) => h.id === heist.id + 1);
    if (nextHeist) {
      els.btnNextHeist.classList.remove('hidden');
      els.btnNextHeist.textContent = `Next: #${nextHeist.id} ${nextHeist.name} →`;
    } else {
      els.btnNextHeist.classList.add('hidden');
    }

    showOverlay('win');

    // Animate coin counter rolling up on the Win Screen!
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

  function updateHud(closestGap = 40) {
    if (!player) return;
    const heist = currentHeist;
    const distLeft = Math.max(0, Math.ceil(heist.distance - player.worldY));
    const playerPct = Math.max(0, Math.min(100, (player.worldY / heist.distance) * 100));

    // Closest police worldY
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
    const playerScreenY = H * 0.60;
    return playerScreenY - (worldY - cameraWorldY) * PIXELS_PER_METER;
  }

  function draw() {
    const theme = currentHeist.theme;
    const { roadWidth, roadLeft, roadRight, laneWidth, centerX } = getRoadMetrics();

    ctx.save();
    if (screenShake > 0.2) {
      ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
    }

    // Background ground
    ctx.fillStyle = theme.ground;
    ctx.fillRect(0, 0, W, H);

    // Sidewalks
    const swWidth = 44;
    ctx.fillStyle = theme.sidewalk;
    ctx.fillRect(roadLeft - swWidth, 0, swWidth, H);
    ctx.fillRect(roadRight, 0, swWidth, H);

    // Road asphalt
    ctx.fillStyle = theme.road;
    ctx.fillRect(roadLeft, 0, roadWidth, H);

    // Curbs
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(roadLeft - 5, 0, 5, H);
    ctx.fillRect(roadRight, 0, 5, H);

    const activeCamY = state === 'menu' ? menuScrollY : cameraWorldY;

    // Scrolling road markings
    const dashStep = 56;
    const scrollOffset = ((activeCamY * PIXELS_PER_METER) % dashStep + dashStep) % dashStep;

    // Double center stripe
    ctx.fillStyle = theme.stripe;
    ctx.fillRect(centerX - 4, 0, 2.5, H);
    ctx.fillRect(centerX + 1.5, 0, 2.5, H);

    // Dashed lane dividers
    ctx.fillStyle = 'rgba(248, 250, 252, 0.35)';
    for (let lane = 1; lane <= 3; lane++) {
      if (lane === 2) continue;
      const lx = roadLeft + lane * laneWidth;
      for (let y = -dashStep + scrollOffset; y < H + dashStep; y += dashStep) {
        ctx.fillRect(lx - 2, y, 4, 28);
      }
    }

    // Sidewalk tiles & streetlights
    const lightStep = 140;
    const lightOffset = ((activeCamY * PIXELS_PER_METER) % lightStep + lightStep) % lightStep;
    for (let y = -lightStep + lightOffset; y < H + lightStep; y += lightStep) {
      // Streetlamp glow on both curbs
      drawStreetLamp(roadLeft - 14, y);
      drawStreetLamp(roadRight + 14, y);
    }

    if (state === 'menu') {
      // Decorative ambient chase lines on menu background
      ctx.fillStyle = theme.ambient;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
      return;
    }

    // Draw city buildings along sidewalks
    sceneryBuildings.forEach((b) => {
      const sy = worldYToScreen(b.worldY);
      const bh = b.heightM * PIXELS_PER_METER;
      if (sy + bh < -80 || sy - bh > H + 80) return;

      const bx = b.side < 0 ? roadLeft - swWidth - b.depthPx : roadRight + swWidth;
      ctx.fillStyle = b.color;
      ctx.fillRect(bx, sy - bh / 2, b.depthPx, bh);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, sy - bh / 2, b.depthPx, bh);

      // Rooftop AC/windows detail
      if (b.litWindows) {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
        ctx.fillRect(bx + 12, sy - bh / 2 + 16, b.depthPx - 24, 10);
        ctx.fillRect(bx + 12, sy - bh / 2 + 40, b.depthPx - 24, 10);
      }
    });

    // Draw the ROBBED LOCATION BUILDING at worldY = 0 (right side)
    drawRobberyBuilding(roadRight + swWidth, worldYToScreen(2), currentHeist);

    // Draw the SPECIFIC SAFEHOUSE DESTINATION at worldY = heist.distance
    drawSafehouseZone(roadLeft, roadWidth, worldYToScreen(currentHeist.distance), currentHeist);

    // Draw boost pads
    boostPads.forEach((b) => {
      const sy = worldYToScreen(b.worldY);
      if (sy < -80 || sy > H + 80) return;
      drawBoostPad(roadXToScreen(b.roadX), sy, b.used);
    });

    // Draw obstacles (oil, cones, barricades)
    obstacles.forEach((ob) => {
      const sy = worldYToScreen(ob.worldY);
      if (sy < -80 || sy > H + 80) return;
      drawObstacle(roadXToScreen(ob.roadX), sy, ob);
    });

    // Draw collectible road coins
    roadCoins.forEach((c) => {
      if (c.collected) return;
      const sy = worldYToScreen(c.worldY);
      if (sy < -50 || sy > H + 50) return;
      drawCoin(roadXToScreen(c.roadX), sy, c.spin);
    });

    // Draw civilian traffic
    traffic.forEach((t) => {
      const sy = worldYToScreen(t.worldY);
      if (sy < -100 || sy > H + 100) return;
      drawCar(roadXToScreen(t.roadX), sy, {
        width: t.width,
        height: t.height,
        color: t.color,
        stripe: null,
        angle: t.speed < 0 ? Math.PI : 0,
        headlights: true,
      });
    });

    // Draw Police Cruisers (with dynamic red/blue light blooms!)
    policeCars.forEach((cop) => {
      const sx = roadXToScreen(cop.roadX);
      const sy = worldYToScreen(cop.worldY);

      if (sy > H + 30) {
        // Offscreen behind indicator arrow along bottom of screen
        drawOffscreenPoliceArrow(sx, cop.sirenPhase, Math.round(player.worldY - cop.worldY));
        return;
      }
      if (sy < -120) return;
      drawPoliceCar(sx, sy, cop);
    });

    // Draw Player Getaway Car
    if (player) {
      const px = roadXToScreen(player.roadX);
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

    // Draw animated 3 Crew Members (during pickup & arrival!)
    crewMembers.forEach((m) => {
      if (m.state === 'boarded' || m.state === 'waiting') return;
      const sx = roadXToScreen(m.roadX);
      const sy = worldYToScreen(m.worldY);
      drawCrewPerson(sx, sy, m);
    });

    // Overhead Police Helicopter Searchlight on Heists 6-8
    if (currentHeist.hasChopper && (state === 'chase' || state === 'busted')) {
      drawChopperSpotlight();
    }

    // Draw particles
    particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Draw floating texts
    floatingTexts.forEach((ft) => {
      const sx = roadXToScreen(ft.roadX);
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

    // Ambient tint & danger vignette when police are right on your tail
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
    const grad = ctx.createRadialGradient(x, y, 2, x, y, 36);
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.26)');
    grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, 36, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRobberyBuilding(x, y, heist) {
    if (y < -260 || y > H + 260) return;
    const bw = 170;
    const bh = 160;

    ctx.save();
    // Building footprint
    ctx.fillStyle = heist.theme.buildingColor;
    ctx.fillRect(x, y - bh / 2, bw, bh);
    ctx.strokeStyle = heist.theme.buildingAccent;
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y - bh / 2, bw, bh);

    // Doorway facing street
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 4, y - 22, 16, 44);

    // Flashing red heist alarm lights
    const alarmPulse = Math.sin(globalTime * 15) * 0.5 + 0.5;
    const alarmGrad = ctx.createRadialGradient(x + 8, y, 4, x + 8, y, 75);
    alarmGrad.addColorStop(0, `rgba(239, 68, 68, ${0.45 * alarmPulse})`);
    alarmGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = alarmGrad;
    ctx.beginPath();
    ctx.arc(x + 8, y, 75, 0, Math.PI * 2);
    ctx.fill();

    // Label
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
    // Glowing green checkered escape zone across the road
    const zoneH = 110;
    const glow = ctx.createLinearGradient(0, y - zoneH, 0, y + 40);
    glow.addColorStop(0, 'rgba(34, 197, 94, 0.42)');
    glow.addColorStop(1, 'rgba(34, 197, 94, 0.05)');
    ctx.fillStyle = glow;
    ctx.fillRect(roadLeft, y - zoneH, roadWidth, zoneH + 40);

    // Checkered finish strip
    const sq = 18;
    const cols = Math.ceil(roadWidth / sq);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#16a34a';
        ctx.fillRect(roadLeft + c * sq, y - r * sq, Math.min(sq, roadWidth - c * sq), sq);
      }
    }

    // Overhead glowing Safehouse Archway / Banner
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

  function drawBoostPad(x, y, used) {
    ctx.save();
    ctx.translate(x, y);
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

  function drawObstacle(x, y, ob) {
    ctx.save();
    ctx.translate(x, y);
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
      // Striped police roadblock barrier
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-36, -10, 72, 20);
      for (let i = -30; i < 30; i += 16) {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(i, -8, 8, 16);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(i + 8, -8, 8, 16);
      }
      // Flashing warning light on top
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
    // Glow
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

    // Headlight beams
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

    // Drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    roundRect(ctx, -width / 2 + 4, -height / 2 + 5, width, height, 9);
    ctx.fill();

    // Open car door animation when crew jumps in
    if (doorOpen > 0.05) {
      ctx.save();
      ctx.translate(width / 2, -4);
      ctx.rotate(-0.85 * doorOpen);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 5, 22);
      ctx.restore();
    }

    // Wheels
    ctx.fillStyle = '#090d16';
    ctx.fillRect(-width / 2 - 3, -height * 0.34, 4, 14);
    ctx.fillRect(width / 2 - 1, -height * 0.34, 4, 14);
    ctx.fillRect(-width / 2 - 3, height * 0.16, 4, 14);
    ctx.fillRect(width / 2 - 1, height * 0.16, 4, 14);

    // Car body
    ctx.fillStyle = color;
    roundRect(ctx, -width / 2, -height / 2, width, height, 9);
    ctx.fill();

    // Racing stripe
    if (stripe) {
      ctx.fillStyle = stripe;
      ctx.fillRect(-4, -height / 2 + 2, 8, height - 4);
    }

    // Windshield & rear glass
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, -width * 0.38, -height * 0.24, width * 0.76, height * 0.22, 4);
    ctx.fill();
    roundRect(ctx, -width * 0.35, height * 0.12, width * 0.7, height * 0.16, 4);
    ctx.fill();

    // Roof
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, -width * 0.34, -height * 0.02, width * 0.68, height * 0.16, 3);
    ctx.fill();

    // Show tiny colored dots for the crew inside the getaway car roof!
    if (isPlayer && crewCount > 0) {
      for (let i = 0; i < crewCount; i++) {
        ctx.fillStyle = CREW_PROFILES[i].color;
        ctx.beginPath();
        ctx.arc(-8 + i * 8, 3, 3.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Taillights
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-width * 0.4, height / 2 - 4, 9, 4);
    ctx.fillRect(width * 0.4 - 9, height / 2 - 4, 9, 4);

    // Nitro flames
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

    // Flashing red/blue siren ground bloom
    const glowColor = redOn ? 'rgba(239, 68, 68, 0.34)' : 'rgba(59, 130, 246, 0.34)';
    const grad = ctx.createRadialGradient(0, -4, 4, 0, -4, 64);
    grad.addColorStop(0, glowColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -4, 64, 0, Math.PI * 2);
    ctx.fill();

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, -w / 2 + 4, -h / 2 + 5, w, h, 8);
    ctx.fill();

    // Black & white cruiser (or dark navy SWAT van)
    ctx.fillStyle = cop.isSwat ? '#0f172a' : '#111827';
    roundRect(ctx, -w / 2, -h / 2, w, h, 8);
    ctx.fill();

    // White doors/roof panel
    ctx.fillStyle = cop.isSwat ? '#334155' : '#f8fafc';
    ctx.fillRect(-w / 2 + 2, -h * 0.16, w - 4, h * 0.34);

    // Windshield
    ctx.fillStyle = '#020617';
    roundRect(ctx, -w * 0.38, -h * 0.27, w * 0.76, h * 0.18, 3);
    ctx.fill();

    // Roof label
    ctx.fillStyle = cop.isSwat ? '#f8fafc' : '#0f172a';
    ctx.font = '900 9px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cop.isSwat ? 'SWAT' : 'POLICE', 0, 10);

    // Lightbar
    ctx.fillStyle = redOn ? '#ff2a2a' : '#7f1d1d';
    ctx.fillRect(-w * 0.36, -6, w * 0.34, 7);
    ctx.fillStyle = !redOn ? '#3b82f6' : '#1e3a8a';
    ctx.fillRect(w * 0.02, -6, w * 0.34, 7);

    // Push bumper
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

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Loot bag slung over shoulder
    ctx.fillStyle = m.bagColor;
    ctx.beginPath();
    ctx.arc(8, 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#052e16';
    ctx.font = '900 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('$', 8, 5);

    // Torso / jacket
    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.arc(0, 2, 8, 0, Math.PI * 2);
    ctx.fill();

    // Masked head
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, -6, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // Eye mask slit
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(-4, -8, 8, 2.5);

    // Name tag
    ctx.font = '800 10px Inter, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(m.name, 0, -16);
    ctx.restore();
  }

  function drawChopperSpotlight() {
    const px = roadXToScreen(player.roadX);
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

  // Boot into Heist Select
  updateSoundButtons();
  openMenu();
  requestAnimationFrame(loop);
})();
