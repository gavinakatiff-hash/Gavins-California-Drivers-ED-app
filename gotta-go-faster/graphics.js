// Gotta Go Faster 3D — AAA Graphics Engine (Three.js r147)
// Features: Procedural Instancing, Hard-Surface Modeling, PBR Textures + PMREM Env,
// Weathering Decals, Real-Time Planar Reflections, 3D Particle Rain, Volumetric Light,
// Multi-Pass Emissive Bloom and Filmic Color Grading.
(function () {
  'use strict';

  function createGraphicsEngine(renderer, scene, camera) {
    let W = window.innerWidth;
    let H = window.innerHeight;
    let ultraMode = true; // true = all AAA effects, false = lighter high-FPS fallback

    // ================= 1. PER-CITY PROCEDURAL PMREM ENVIRONMENT MAPS (PBR Reflections) =================
    const cityEnvCache = {};
    function buildCityEnvMap(cityType = 'midtown') {
      if (cityEnvCache[cityType]) return cityEnvCache[cityType];
      const envScene = new THREE.Scene();
      const skyGeo = new THREE.SphereGeometry(50, 24, 16);
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const g = c.getContext('2d');

      const palettes = {
        suburbs:    ['#2563eb', '#60a5fa', '#bae6fd', '#fef3c7', '#64748b', '#334155'],
        sunset:     ['#311042', '#9d174d', '#ea580c', '#fde047', '#451a03', '#1c1917'],
        industrial: ['#1c1917', '#44403c', '#78350f', '#f59e0b', '#292524', '#0c0a09'],
        midtown:    ['#070b18', '#172554', '#1e3a8a', '#38bdf8', '#1e293b', '#090d16'],
        cyber:      ['#120524', '#4c1d95', '#a21caf', '#22d3ee', '#1e1b4b', '#090514'],
        europe:     ['#0c1a2e', '#1e3a5f', '#334155', '#fde68a', '#1e293b', '#0b1120'],
        winter:     ['#0c192c', '#1e3a5f', '#38bdf8', '#e0f2fe', '#475569', '#1e293b'],
        citadel:    ['#1c050a', '#450a0a', '#991b1b', '#facc15', '#1c1917', '#09090b'],
      };
      const p = palettes[cityType] || palettes.midtown;
      const grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0.0, p[0]);
      grad.addColorStop(0.36, p[1]);
      grad.addColorStop(0.52, p[2]);
      grad.addColorStop(0.60, p[3]);
      grad.addColorStop(0.72, p[4]);
      grad.addColorStop(1.0, p[5]);
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 256);

      // Skyline / sun reflection strips for metallic car clearcoat highlights
      for (let i = 0; i < 64; i++) {
        const x = (i * 19) % 512;
        const h = 14 + ((i * 37) % 34);
        g.fillStyle = cityType === 'suburbs' ? 'rgba(255,255,255,0.65)' :
                      cityType === 'sunset'  ? (i % 2 ? 'rgba(253,224,71,0.75)' : 'rgba(244,114,182,0.7)') :
                      cityType === 'winter'  ? 'rgba(224,242,254,0.75)' :
                      cityType === 'cyber'   ? (i % 2 ? 'rgba(232,121,249,0.8)' : 'rgba(34,211,238,0.8)') :
                      i % 3 === 0 ? 'rgba(253, 224, 71, 0.7)' : i % 3 === 1 ? 'rgba(56, 189, 248, 0.7)' : 'rgba(244, 114, 182, 0.6)';
        g.fillRect(x, 128 - h * 0.5, 6, h);
      }

      const envTex = new THREE.CanvasTexture(c);
      envTex.encoding = THREE.sRGBEncoding;
      const skyMat = new THREE.MeshBasicMaterial({ map: envTex, side: THREE.BackSide });
      envScene.add(new THREE.Mesh(skyGeo, skyMat));

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(envScene, 0.04);
      pmrem.dispose();
      envTex.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      cityEnvCache[cityType] = envRT.texture;
      return envRT.texture;
    }

    const envMap = buildCityEnvMap('midtown');
    scene.environment = envMap;

    function setCityEnvironment(cityType) {
      scene.environment = buildCityEnvMap(cityType || 'midtown');
    }

    // ================= 2. PROCEDURAL PBR TEXTURES & WEATHERING DECALS (CACHED PER CITY) =================
    const roadPBRCache = {};
    function createRoadPBRTextures(theme) {
      const cacheKey = `${theme.road}|${theme.sidewalk}|${theme.stripe}|${theme.weather || 'rain'}`;
      if (roadPBRCache[cacheKey]) return roadPBRCache[cacheKey];
      const sz = 512;
      const pad = 100; // exact sidewalk curb coordinate matching ROAD_W / STRIDE

      // Albedo + Weathering (cracks, tar patches, oil grime, crosswalks, yellow lane dashes)
      const albC = document.createElement('canvas');
      albC.width = sz; albC.height = sz;
      const ag = albC.getContext('2d');

      // Roughness Map (dark = mirror wet puddle, light = rough damp asphalt/concrete)
      const rghC = document.createElement('canvas');
      rghC.width = sz; rghC.height = sz;
      const rg = rghC.getContext('2d');

      // Bump / Surface Relief Map
      const bmpC = document.createElement('canvas');
      bmpC.width = sz; bmpC.height = sz;
      const bg = bmpC.getContext('2d');

      // Base asphalt
      ag.fillStyle = theme.road;
      ag.fillRect(0, 0, sz, sz);
      rg.fillStyle = '#a8a8a8'; // damp asphalt roughness (~0.66)
      rg.fillRect(0, 0, sz, sz);
      bg.fillStyle = '#808080';
      bg.fillRect(0, 0, sz, sz);

      // Asphalt aggregate grain + weathering speckle
      let s = 4242;
      const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
      for (let i = 0; i < 2400; i++) {
        const x = rnd() * sz, y = rnd() * sz, szP = 1 + rnd() * 2.5;
        ag.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
        ag.fillRect(x, y, szP, szP);
        const bv = Math.floor(105 + rnd() * 50);
        bg.fillStyle = `rgb(${bv},${bv},${bv})`;
        bg.fillRect(x, y, szP, szP);
      }

      // Weathering: tar cracks & patched asphalt seams along streets
      ag.strokeStyle = 'rgba(8, 10, 16, 0.55)';
      ag.lineWidth = 2;
      bg.strokeStyle = '#383838';
      bg.lineWidth = 2.5;
      for (let k = 0; k < 14; k++) {
        let cx = rnd() < 0.5 ? rnd() * pad : sz - rnd() * pad;
        let cy = rnd() * sz;
        ag.beginPath(); bg.beginPath();
        ag.moveTo(cx, cy); bg.moveTo(cx, cy);
        for (let seg = 0; seg < 4; seg++) {
          cx += (rnd() - 0.5) * 24;
          cy += (rnd() - 0.5) * 24;
          ag.lineTo(cx, cy); bg.lineTo(cx, cy);
        }
        ag.stroke(); bg.stroke();
      }

      // Weathering puddles (wet/rainy/stormy cities) OR snow-dusted icy edges (Alpine Winter) OR dry sunlit asphalt (Suburbs/Sunset)
      const isDry = theme.weather === 'clear';
      const isSnow = theme.weather === 'snow';
      if (!isDry) {
        const puddleCount = isSnow ? 12 : 16;
        for (let p = 0; p < puddleCount; p++) {
          const onVert = p % 2 === 0;
          const px = onVert ? (rnd() < 0.5 ? 25 + rnd() * 55 : sz - 25 - rnd() * 55) : rnd() * sz;
          const py = onVert ? rnd() * sz : (rnd() < 0.5 ? 25 + rnd() * 55 : sz - 25 - rnd() * 55);
          const rx = 24 + rnd() * 34;
          const ry = 18 + rnd() * 28;
          const grad = rg.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
          grad.addColorStop(0, isSnow ? '#1e1e1e' : '#0a0a0a');
          grad.addColorStop(0.65, '#2c2c2c');
          grad.addColorStop(1, 'rgba(168,168,168,0)');
          rg.fillStyle = grad;
          rg.beginPath();
          rg.ellipse(px, py, rx, ry, rnd() * Math.PI, 0, Math.PI * 2);
          rg.fill();

          ag.fillStyle = isSnow ? 'rgba(224, 242, 254, 0.22)' : 'rgba(5, 10, 18, 0.24)';
          ag.beginPath();
          ag.ellipse(px, py, rx * 0.85, ry * 0.85, 0, 0, Math.PI * 2);
          ag.fill();
        }
      } else {
        rg.fillStyle = '#dcdcdc'; // dry matte sunlit asphalt
        rg.fillRect(0, 0, sz, sz);
      }

      // Snow drifts along curb edges in Alpine Winter City!
      if (isSnow) {
        ag.fillStyle = 'rgba(241, 245, 249, 0.72)';
        ag.fillRect(pad - 12, pad - 12, sz - (pad - 12) * 2, 14);
        ag.fillRect(pad - 12, sz - pad - 2, sz - (pad - 12) * 2, 14);
        ag.fillRect(pad - 12, pad - 12, 14, sz - (pad - 12) * 2);
        ag.fillRect(sz - pad - 2, pad - 12, 14, sz - (pad - 12) * 2);
      }

      // Dashed yellow street centerlines
      ag.fillStyle = theme.stripe;
      for (let p = pad + 18; p < sz - pad - 18; p += 38) {
        ag.fillRect(0, p, 4, 20);
        ag.fillRect(sz - 4, p, 4, 20);
        ag.fillRect(p, 0, 20, 4);
        ag.fillRect(p, sz - 4, 20, 4);
      }

      // Weathered zebra crosswalks at all 4 intersection entries
      ag.fillStyle = 'rgba(248, 250, 252, 0.36)';
      for (let st = 14; st < pad - 10; st += 16) {
        ag.fillRect(st, pad - 6, 9, 14);
        ag.fillRect(sz - pad + st - 4, pad - 6, 9, 14);
        ag.fillRect(st, sz - pad - 8, 9, 14);
        ag.fillRect(sz - pad + st - 4, sz - pad - 8, 9, 14);

        ag.fillRect(pad - 6, st, 14, 9);
        ag.fillRect(pad - 6, sz - pad + st - 4, 14, 9);
        ag.fillRect(sz - pad - 8, st, 14, 9);
        ag.fillRect(sz - pad - 8, sz - pad + st - 4, 14, 9);
      }

      // Concrete sidewalk block + expansion joint grid + curb weathering grime
      ag.fillStyle = theme.sidewalk;
      ag.fillRect(pad, pad, sz - pad * 2, sz - pad * 2);
      rg.fillStyle = '#cfcfcf';
      rg.fillRect(pad, pad, sz - pad * 2, sz - pad * 2);
      bg.strokeStyle = '#555555';
      bg.lineWidth = 2;
      ag.strokeStyle = 'rgba(15, 23, 42, 0.22)';
      ag.lineWidth = 2;
      for (let j = pad; j <= sz - pad; j += 39) {
        ag.beginPath(); ag.moveTo(j, pad); ag.lineTo(j, sz - pad); ag.stroke();
        ag.beginPath(); ag.moveTo(pad, j); ag.lineTo(sz - pad, j); ag.stroke();
        bg.beginPath(); bg.moveTo(j, pad); bg.lineTo(j, sz - pad); bg.stroke();
        bg.beginPath(); bg.moveTo(pad, j); bg.lineTo(sz - pad, j); bg.stroke();
      }

      const setupTex = (canvas, isColor) => {
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        if (isColor) tex.encoding = THREE.sRGBEncoding;
        return tex;
      };

      const res = {
        map: setupTex(albC, true),
        roughnessMap: setupTex(rghC, false),
        bumpMap: setupTex(bmpC, false),
      };
      roadPBRCache[cacheKey] = res;
      return res;
    }

    const cityBuildingPBRCache = {};
    function createBuildingPBRTextures(cityType = 'midtown') {
      if (cityBuildingPBRCache[cityType]) return cityBuildingPBRCache[cityType];
      const w = 256, h = 512;
      const alb = document.createElement('canvas'); alb.width = w; alb.height = h;
      const ag = alb.getContext('2d');
      const rgh = document.createElement('canvas'); rgh.width = w; rgh.height = h;
      const rg = rgh.getContext('2d');
      const bmp = document.createElement('canvas'); bmp.width = w; bmp.height = h;
      const bg = bmp.getContext('2d');
      const emi = document.createElement('canvas'); emi.width = w; emi.height = h;
      const eg = emi.getContext('2d');

      const styleWalls = {
        suburbs:    ['#e7e5e4', '#d6d3d1', '#78716c'], // warm stucco / suburban brick base
        sunset:     ['#fed7aa', '#fdba74', '#9a3412'], // terracotta & desert stucco
        industrial: ['#7c2d12', '#572211', '#1c1917'], // weathered rustbelt red brick
        midtown:    ['#475569', '#334155', '#141922'], // sleek glass/steel skyscrapers
        cyber:      ['#1e1b4b', '#0f172a', '#090514'], // obsidian cyberpunk megatowers
        europe:     ['#fef3c7', '#e7e5e4', '#78716c'], // baroque cream limestone
        winter:     ['#cbd5e1', '#64748b', '#1e293b'], // frosted alpine granite
        citadel:    ['#27272a', '#18181b', '#09090b'], // obsidian & gold monoliths
      };
      const sw = styleWalls[cityType] || styleWalls.midtown;

      const wallGrad = ag.createLinearGradient(0, 0, 0, h);
      wallGrad.addColorStop(0, sw[0]);
      wallGrad.addColorStop(0.72, sw[1]);
      wallGrad.addColorStop(1, sw[2]);
      ag.fillStyle = wallGrad;
      ag.fillRect(0, 0, w, h);

      rg.fillStyle = cityType === 'midtown' || cityType === 'citadel' ? '#707070' : '#c8c8c8';
      rg.fillRect(0, 0, w, h);
      bg.fillStyle = '#9a9a9a';
      bg.fillRect(0, 0, w, h);
      eg.fillStyle = '#000000';
      eg.fillRect(0, 0, w, h);

      // Architectural texture details unique to each city type!
      if (cityType === 'industrial' || cityType === 'suburbs') {
        // Brick mortar horizontal courses
        ag.fillStyle = 'rgba(0,0,0,0.16)';
        bg.fillStyle = '#686868';
        for (let y = 0; y < h; y += 12) {
          ag.fillRect(0, y, w, 2);
          bg.fillRect(0, y, w, 2);
        }
      } else if (cityType === 'sunset') {
        // Art-Deco horizontal pastel bands
        for (let y = 40; y < h; y += 84) {
          ag.fillStyle = 'rgba(244, 114, 182, 0.35)';
          ag.fillRect(0, y, w, 8);
          eg.fillStyle = 'rgba(244, 114, 182, 0.35)';
          eg.fillRect(0, y, w, 6);
        }
      } else if (cityType === 'europe') {
        // Carved limestone block courses & classical pilasters
        ag.strokeStyle = 'rgba(120, 113, 108, 0.35)';
        ag.lineWidth = 2;
        for (let y = 0; y < h; y += 32) {
          ag.beginPath(); ag.moveTo(0, y); ag.lineTo(w, y); ag.stroke();
        }
      } else if (cityType === 'citadel') {
        // Brushed gold vertical monolithic ribs
        for (let x = 0; x < w; x += 32) {
          ag.fillStyle = '#ca8a04';
          ag.fillRect(x, 0, 5, h);
          rg.fillStyle = '#303030';
          rg.fillRect(x, 0, 5, h);
          eg.fillStyle = 'rgba(250, 204, 21, 0.35)';
          eg.fillRect(x + 1, 0, 3, h);
        }
      }

      // Vertical mullions
      for (let x = 0; x < w; x += 32) {
        ag.fillStyle = 'rgba(15, 23, 42, 0.25)';
        ag.fillRect(x, 0, 4, h);
        bg.fillStyle = '#d8d8d8';
        bg.fillRect(x, 0, 4, h);
      }

      // Weathering streaks (rainy/industrial cities) OR snow ledges (winter)
      if (cityType === 'winter') {
        ag.fillStyle = 'rgba(248, 250, 252, 0.85)';
        for (let y = 14; y < h - 30; y += 28) ag.fillRect(0, y - 5, w, 4);
      } else if (cityType !== 'suburbs' && cityType !== 'sunset') {
        ag.fillStyle = 'rgba(8, 12, 20, 0.14)';
        for (let i = 0; i < 24; i++) ag.fillRect((i * 29) % w, 0, 3 + (i % 4), h);
      }

      // Windows & city-specific emissive lighting
      let s = 7771 + cityType.length * 131;
      const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
      for (let y = 18; y < h - 36; y += 28) {
        bg.fillStyle = '#e5e5e5';
        bg.fillRect(0, y - 5, w, 3);
        for (let x = 8; x < w - 10; x += 32) {
          rg.fillStyle = '#181818';
          rg.fillRect(x, y, 20, 17);
          bg.fillStyle = '#404040';
          bg.fillRect(x, y, 20, 17);

          const roll = rnd();
          if (cityType === 'suburbs') {
            // Crisp bright daytime reflective sky-blue glass + cozy interior hints
            ag.fillStyle = roll < 0.25 ? '#fef9c3' : '#38bdf8';
            ag.fillRect(x, y, 20, 17);
            if (roll < 0.15) { eg.fillStyle = '#fde68a'; eg.fillRect(x + 2, y + 2, 16, 13); }
          } else if (cityType === 'sunset') {
            // Golden-hour orange-reflecting glass & warm resort lights
            ag.fillStyle = roll < 0.35 ? '#fde047' : '#fb923c';
            ag.fillRect(x, y, 20, 17);
            if (roll < 0.3) { eg.fillStyle = '#fbbf24'; eg.fillRect(x + 2, y + 2, 16, 13); }
          } else if (cityType === 'cyber') {
            // Blazing magenta/cyan/gold cyberpunk neon panes
            if (roll < 0.26) { ag.fillStyle = '#f0abfc'; eg.fillStyle = '#e879f9'; ag.fillRect(x, y, 20, 17); eg.fillRect(x + 1, y + 1, 18, 15); }
            else if (roll < 0.52) { ag.fillStyle = '#67e8f9'; eg.fillStyle = '#06b6d4'; ag.fillRect(x, y, 20, 17); eg.fillRect(x + 1, y + 1, 18, 15); }
            else if (roll < 0.62) { ag.fillStyle = '#fde047'; eg.fillStyle = '#facc15'; ag.fillRect(x, y, 20, 17); eg.fillRect(x + 1, y + 1, 18, 15); }
            else { ag.fillStyle = '#090514'; ag.fillRect(x, y, 20, 17); }
          } else if (cityType === 'europe') {
            // Classical arched windows with warm golden lantern glow
            ag.fillStyle = roll < 0.42 ? '#fef08a' : '#1e293b';
            ag.beginPath(); ag.arc(x + 10, y + 7, 9, Math.PI, 0); ag.lineTo(x + 19, y + 18); ag.lineTo(x + 1, y + 18); ag.closePath(); ag.fill();
            if (roll < 0.42) {
              eg.fillStyle = '#fbbf24';
              eg.beginPath(); eg.arc(x + 10, y + 7, 8, Math.PI, 0); eg.lineTo(x + 18, y + 17); eg.lineTo(x + 2, y + 17); eg.closePath(); eg.fill();
            }
          } else if (cityType === 'citadel') {
            // Dramatic gold & crimson illuminated slits
            if (roll < 0.34) { ag.fillStyle = '#fde047'; eg.fillStyle = '#f59e0b'; ag.fillRect(x, y, 20, 17); eg.fillRect(x + 1, y + 1, 18, 15); }
            else if (roll < 0.44) { ag.fillStyle = '#fca5a5'; eg.fillStyle = '#ef4444'; ag.fillRect(x, y, 20, 17); eg.fillRect(x + 1, y + 1, 18, 15); }
            else { ag.fillStyle = '#09090b'; ag.fillRect(x, y, 20, 17); }
          } else {
            // Midtown / Industrial / Winter lit office & warm apartment windows
            if (roll < 0.30) {
              ag.fillStyle = '#fef08a'; eg.fillStyle = '#fde047';
              ag.fillRect(x, y, 20, 17); eg.fillRect(x + 1, y + 1, 18, 15);
            } else if (roll < 0.44 && cityType !== 'industrial') {
              ag.fillStyle = '#7dd3fc'; eg.fillStyle = '#38bdf8';
              ag.fillRect(x, y, 20, 17); eg.fillRect(x + 1, y + 1, 18, 15);
            } else {
              ag.fillStyle = '#0c1322'; ag.fillRect(x, y, 20, 17);
            }
          }
        }
      }

      // Cyberpunk glowing neon billboard bands across the facade!
      if (cityType === 'cyber') {
        ag.fillStyle = '#ec4899'; eg.fillStyle = '#f472b6';
        ag.fillRect(16, h - 130, 100, 26); eg.fillRect(18, h - 128, 96, 22);
        ag.fillStyle = '#06b6d4'; eg.fillStyle = '#22d3ee';
        ag.fillRect(132, h - 220, 106, 26); eg.fillRect(134, h - 218, 102, 22);
      }

      const mk = (c, isColor) => {
        const t = new THREE.CanvasTexture(c);
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        if (isColor) t.encoding = THREE.sRGBEncoding;
        return t;
      };
      const out = {
        map: mk(alb, true),
        roughnessMap: mk(rgh, false),
        bumpMap: mk(bmp, false),
        emissiveMap: mk(emi, true),
      };
      cityBuildingPBRCache[cityType] = out;
      return out;
    }

    function createWeatheringDecalTexture() {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const g = c.getContext('2d');
      g.clearRect(0, 0, 256, 256);

      // Grimy oil stain + cracked asphalt ring + rusted cast-iron manhole cover!
      const oil = g.createRadialGradient(128, 128, 14, 128, 128, 118);
      oil.addColorStop(0, 'rgba(6, 9, 15, 0.72)');
      oil.addColorStop(0.5, 'rgba(18, 16, 28, 0.42)');
      oil.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = oil;
      g.beginPath();
      g.arc(128, 128, 118, 0, Math.PI * 2);
      g.fill();

      // Cast-iron manhole rim & cross-hatch
      g.fillStyle = '#272c35';
      g.beginPath();
      g.arc(128, 128, 34, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#525b6a';
      g.lineWidth = 4;
      g.stroke();
      g.strokeStyle = '#111827';
      g.lineWidth = 2;
      for (let i = -24; i <= 24; i += 12) {
        g.beginPath(); g.moveTo(128 + i, 102); g.lineTo(128 + i, 154); g.stroke();
        g.beginPath(); g.moveTo(102, 128 + i); g.lineTo(154, 128 + i); g.stroke();
      }

      // Radiating asphalt fracture cracks
      g.strokeStyle = 'rgba(5, 8, 14, 0.78)';
      g.lineWidth = 2.5;
      for (let a = 0; a < 6; a++) {
        const ang = a * 1.05 + 0.3;
        g.beginPath();
        g.moveTo(128 + Math.cos(ang) * 36, 128 + Math.sin(ang) * 36);
        g.lineTo(128 + Math.cos(ang + 0.14) * 76, 128 + Math.sin(ang + 0.14) * 76);
        g.lineTo(128 + Math.cos(ang - 0.1) * 112, 128 + Math.sin(ang - 0.1) * 112);
        g.stroke();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function createRoadblockTexture() {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 96;
      const g = c.getContext('2d');
      g.fillStyle = '#0f172a';
      g.fillRect(0, 0, 512, 96);
      for (let x = -48; x < 560; x += 48) {
        g.fillStyle = '#ef4444';
        g.beginPath();
        g.moveTo(x, 0); g.lineTo(x + 24, 0); g.lineTo(x + 48, 96); g.lineTo(x + 24, 96);
        g.closePath(); g.fill();
        g.fillStyle = '#f8fafc';
        g.beginPath();
        g.moveTo(x + 24, 0); g.lineTo(x + 48, 0); g.lineTo(x + 72, 96); g.lineTo(x + 48, 96);
        g.closePath(); g.fill();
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
      c.width = 512; c.height = 160;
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

    const buildingPBR = createBuildingPBRTextures();
    const decalTex = createWeatheringDecalTexture();
    const roadblockTex = createRoadblockTexture();

    // ================= 3. VOLUMETRIC LIGHT CONE SHADER =================
    function createVolumetricMaterial(colorHex, opacity = 0.24) {
      return new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(colorHex) },
          uOpacity: { value: opacity },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewPos;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec4 localPos = vec4(position, 1.0);
            vec3 localNorm = normal;
            #ifdef USE_INSTANCING
              localPos = instanceMatrix * localPos;
              localNorm = mat3(instanceMatrix) * localNorm;
            #endif
            vNormal = normalize(normalMatrix * localNorm);
            vec4 mvPos = modelViewMatrix * localPos;
            vViewPos = -mvPos.xyz;
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          varying vec2 vUv;
          void main() {
            vec3 viewDir = normalize(vViewPos);
            // Soft Fresnel edge dissolve so light shafts have zero hard polygon edges!
            float fresnel = pow(abs(dot(normalize(vNormal), viewDir)), 1.65);
            // Smooth attenuation along cone length (bright near emitter, fading cleanly outward)
            float lengthwise = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
            float alpha = fresnel * lengthwise * uOpacity;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
    }

    function createHeadlightVolumetricCones(xFront, spreadZ) {
      const group = new THREE.Group();
      const coneGeo = new THREE.ConeGeometry(2.6, 17, 16, 1, true);
      coneGeo.translate(0, -8.5, 0);
      coneGeo.rotateZ(Math.PI / 2); // apex at x=0, opening extends toward +X!
      const mat = createVolumetricMaterial(0xfef3c7, 0.22);

      [-spreadZ, spreadZ].forEach((z) => {
        const cone = new THREE.Mesh(coneGeo, mat);
        cone.position.set(xFront, 0.78, z);
        group.add(cone);
      });
      return group;
    }

    // ================= 4. SCULPTED ROUNDED PBR 3D VEHICLE BUILDERS =================
    function pbrMat(color, metalness = 0.68, roughness = 0.22, emissive = 0x000000, emissiveIntensity = 1.0) {
      return new THREE.MeshStandardMaterial({
        color,
        metalness,
        roughness,
        emissive,
        emissiveIntensity,
        envMapIntensity: 1.35,
      });
    }

    // Procedural Automotive PBR Textures (metallic paint flake, carbon weave, honeycomb grille, alloy wheel spokes)
    function createCarDetailTextures() {
      // 1. Metallic Flake & Clearcoat Micro-Grain Bump/Roughness Map
      const fc = document.createElement('canvas');
      fc.width = 128; fc.height = 128;
      const fg = fc.getContext('2d');
      fg.fillStyle = '#808080';
      fg.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 1600; i++) {
        const v = 96 + Math.floor(Math.random() * 72);
        fg.fillStyle = `rgb(${v},${v},${v})`;
        fg.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
      }
      const flakeTex = new THREE.CanvasTexture(fc);
      flakeTex.wrapS = flakeTex.wrapT = THREE.RepeatWrapping;
      flakeTex.repeat.set(3, 3);

      // 2. Diagonal Carbon Fiber Twill Weave Texture
      const cc = document.createElement('canvas');
      cc.width = 64; cc.height = 64;
      const cg = cc.getContext('2d');
      cg.fillStyle = '#141923';
      cg.fillRect(0, 0, 64, 64);
      for (let y = 0; y < 64; y += 8) {
        for (let x = 0; x < 64; x += 8) {
          const shift = ((x + y) / 8) % 2 === 0;
          cg.fillStyle = shift ? '#273142' : '#0b0f17';
          cg.fillRect(x, y, 7, 4);
          cg.fillStyle = shift ? '#1a2230' : '#313d52';
          cg.fillRect(x, y + 4, 7, 4);
        }
      }
      const carbonTex = new THREE.CanvasTexture(cc);
      carbonTex.wrapS = carbonTex.wrapT = THREE.RepeatWrapping;
      carbonTex.repeat.set(4, 4);
      carbonTex.encoding = THREE.sRGBEncoding;

      // 3. Hexagonal Honeycomb Front Grille Mesh Texture
      const gc = document.createElement('canvas');
      gc.width = 128; gc.height = 128;
      const gg = gc.getContext('2d');
      gg.fillStyle = '#070a10';
      gg.fillRect(0, 0, 128, 128);
      gg.strokeStyle = '#334155';
      gg.lineWidth = 2.2;
      for (let row = 0; row < 12; row++) {
        for (let col = 0; col < 10; col++) {
          const cx = col * 14 + (row % 2 ? 7 : 0);
          const cy = row * 12;
          gg.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3;
            const px = cx + Math.cos(a) * 6;
            const py = cy + Math.sin(a) * 6;
            if (k === 0) gg.moveTo(px, py); else gg.lineTo(px, py);
          }
          gg.closePath();
          gg.stroke();
        }
      }
      const grilleTex = new THREE.CanvasTexture(gc);
      grilleTex.wrapS = grilleTex.wrapT = THREE.RepeatWrapping;
      grilleTex.repeat.set(2, 1);
      grilleTex.encoding = THREE.sRGBEncoding;

      // 4. Machined 5-Twin-Spoke Alloy Rim Texture
      const rc = document.createElement('canvas');
      rc.width = 128; rc.height = 128;
      const rg = rc.getContext('2d');
      rg.fillStyle = '#0f172a';
      rg.fillRect(0, 0, 128, 128);
      rg.save();
      rg.translate(64, 64);
      // Outer metallic lip
      rg.strokeStyle = '#e2e8f0';
      rg.lineWidth = 10;
      rg.beginPath();
      rg.arc(0, 0, 56, 0, Math.PI * 2);
      rg.stroke();
      // 5 twin alloy spokes
      rg.fillStyle = '#cbd5e1';
      for (let i = 0; i < 5; i++) {
        rg.save();
        rg.rotate((i * Math.PI * 2) / 5);
        rg.fillRect(-10, -52, 6, 42);
        rg.fillRect(4, -52, 6, 42);
        rg.restore();
      }
      // Center hubcap + lug nuts
      rg.fillStyle = '#94a3b8';
      rg.beginPath();
      rg.arc(0, 0, 16, 0, Math.PI * 2);
      rg.fill();
      rg.fillStyle = '#1e293b';
      rg.beginPath();
      rg.arc(0, 0, 7, 0, Math.PI * 2);
      rg.fill();
      rg.restore();
      const rimTex = new THREE.CanvasTexture(rc);
      rimTex.encoding = THREE.sRGBEncoding;

      return { flakeTex, carbonTex, grilleTex, rimTex };
    }

    const carTextures = createCarDetailTextures();

    function createPaintMaterial(colorHex, finish = 'gloss') {
      const cfg =
        finish === 'metallic' ? { metalness: 0.84, roughness: 0.22, bumpScale: 0.018 } :
        finish === 'matte'    ? { metalness: 0.14, roughness: 0.68, bumpScale: 0.012 } :
        finish === 'chrome'   ? { metalness: 0.98, roughness: 0.06, bumpScale: 0.004 } :
                                { metalness: 0.52, roughness: 0.14, bumpScale: 0.010 };
      return new THREE.MeshStandardMaterial({
        color: colorHex,
        metalness: cfg.metalness,
        roughness: cfg.roughness,
        bumpMap: carTextures.flakeTex,
        bumpScale: cfg.bumpScale,
        envMapIntensity: 1.45,
      });
    }

    function createCarbonMaterial() {
      return new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: carTextures.carbonTex,
        bumpMap: carTextures.carbonTex,
        bumpScale: 0.025,
        metalness: 0.45,
        roughness: 0.36,
        envMapIntensity: 1.25,
      });
    }

    function createGrilleMaterial() {
      return new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: carTextures.grilleTex,
        bumpMap: carTextures.grilleTex,
        bumpScale: 0.04,
        metalness: 0.62,
        roughness: 0.42,
        envMapIntensity: 1.1,
      });
    }

    function addPart(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (rx) m.rotation.x = rx;
      if (ry) m.rotation.y = ry;
      if (rz) m.rotation.z = rz;
      parent.add(m);
      return m;
    }

    function addPbrBox(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
      return addPart(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
    }

    // Smoothly rounded box (extruded rounded-rect in XY with smooth 3D bevels along Z)
    function createRoundedBoxGeo(w, h, d, radius = 0.16, bevel = 0.12) {
      const b = Math.min(bevel, w * 0.28, h * 0.28, d * 0.34);
      const iw = Math.max(0.05, w - b * 2);
      const ih = Math.max(0.05, h - b * 2);
      const depth = Math.max(0.04, d - b * 2);
      const r = Math.min(radius, iw * 0.48, ih * 0.48);
      const hw = iw / 2;
      const hh = ih / 2;
      const sh = new THREE.Shape();
      sh.moveTo(-hw + r, -hh);
      sh.lineTo(hw - r, -hh);
      sh.quadraticCurveTo(hw, -hh, hw, -hh + r);
      sh.lineTo(hw, hh - r);
      sh.quadraticCurveTo(hw, hh, hw - r, hh);
      sh.lineTo(-hw + r, hh);
      sh.quadraticCurveTo(-hw, hh, -hw, hh - r);
      sh.lineTo(-hw, -hh + r);
      sh.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
      const geo = new THREE.ExtrudeGeometry(sh, {
        depth,
        bevelEnabled: true,
        bevelThickness: b,
        bevelSize: b,
        bevelSegments: 2,
        curveSegments: 4,
      });
      geo.translate(0, 0, -depth / 2);
      return geo;
    }

    function addRoundedBox(parent, w, h, d, mat, x, y, z, radius = 0.18, bevel = 0.12, rx = 0, ry = 0, rz = 0) {
      return addPart(parent, createRoundedBoxGeo(w, h, d, radius, bevel), mat, x, y, z, rx, ry, rz);
    }

    // Extrude a smooth 2D side-profile THREE.Shape symmetrically along Z with automotive edge bevels
    function extrudeCarProfile(shape, totalWidth, bevelSize = 0.12, bevelThickness = 0.28, bevelSegments = 3, curveSegments = 8) {
      const depth = Math.max(0.06, totalWidth - bevelThickness * 2);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness,
        bevelSize,
        bevelSegments: Math.min(bevelSegments, 4),
        curveSegments,
      });
      geo.translate(0, 0, -depth / 2);
      geo.computeVertexNormals();
      return geo;
    }

    // Smooth rounded wheel arch blister over each wheel
    function addWheelArch(parent, mat, x, y, zSign, width, radius = 0.68) {
      const sh = new THREE.Shape();
      sh.absarc(0, 0, radius, 0, Math.PI, false);
      sh.lineTo(-radius, -0.05);
      sh.lineTo(radius, -0.05);
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, {
        depth: 0.26,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.08,
        bevelSegments: 2,
        curveSegments: 8,
      });
      geo.translate(0, 0, -0.13);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, zSign * (width * 0.5 - 0.12));
      parent.add(m);
      return m;
    }

    // Hard-surface wheel with rounded tire torus, 5-twin-spoke alloy rim texture & accent brake caliper!
    function createHardSurfaceWheel(radius, thickness, goldRim = false, yellowRing = false, caliperColor = null) {
      const g = new THREE.Group();
      const tireMat = pbrMat(0x11151d, 0.08, 0.86);
      const rimFaceMat = new THREE.MeshStandardMaterial({
        color: goldRim ? 0xfacc15 : 0xf1f5f9,
        map: carTextures.rimTex,
        metalness: 0.86,
        roughness: 0.18,
        envMapIntensity: 1.4,
      });
      const rimBarrelMat = pbrMat(goldRim ? 0xeab308 : 0x94a3b8, 0.85, 0.22);

      addPart(g, new THREE.CylinderGeometry(radius, radius, thickness * 0.82, 16), tireMat, 0, 0, 0, Math.PI / 2);
      addPart(g, new THREE.TorusGeometry(radius * 0.82, thickness * 0.18, 5, 16), tireMat, 0, 0, thickness * 0.32);
      addPart(g, new THREE.TorusGeometry(radius * 0.82, thickness * 0.18, 5, 16), tireMat, 0, 0, -thickness * 0.32);
      // Alloy barrel + textured twin-spoke wheel faces on both sides
      addPart(g, new THREE.CylinderGeometry(radius * 0.66, radius * 0.66, thickness + 0.02, 14), rimBarrelMat, 0, 0, 0, Math.PI / 2);
      addPart(g, new THREE.CircleGeometry(radius * 0.65, 16), rimFaceMat, 0, 0, thickness * 0.52);
      addPart(g, new THREE.CircleGeometry(radius * 0.65, 16), rimFaceMat, 0, 0, -thickness * 0.52, 0, Math.PI, 0);

      // Visible painted performance brake caliper peeking behind rim
      if (caliperColor) {
        const calMat = pbrMat(caliperColor, 0.35, 0.25, caliperColor, 0.35);
        addPart(g, new THREE.BoxGeometry(radius * 0.42, radius * 0.32, thickness * 0.96), calMat, radius * 0.32, radius * 0.18, 0);
      }

      if (yellowRing) {
        const ringMat = pbrMat(0xfacc15, 0.2, 0.4, 0xfacc15, 0.45);
        addPart(g, new THREE.TorusGeometry(radius * 0.78, 0.045, 6, 16), ringMat, 0, 0, thickness * 0.53);
        addPart(g, new THREE.TorusGeometry(radius * 0.78, 0.045, 6, 16), ringMat, 0, 0, -thickness * 0.53);
      }
      return g;
    }

    // Shared cached rounded geometries & materials for civilian traffic sedans (cuts 88 traffic cars from ~2,900 draw calls & 600k verts down to ultra-fast shared GPU buffers!)
    let sedanShared = null;
    function getSedanShared() {
      if (!sedanShared) {
        const sLow = new THREE.Shape();
        sLow.moveTo(-2.78, 0.36);
        sLow.lineTo(2.78, 0.36);
        sLow.quadraticCurveTo(3.04, 0.48, 2.98, 0.88);
        sLow.quadraticCurveTo(2.78, 1.14, 1.85, 1.18);
        sLow.lineTo(-1.95, 1.18);
        sLow.quadraticCurveTo(-2.72, 1.16, -2.98, 0.96);
        sLow.quadraticCurveTo(-3.04, 0.54, -2.78, 0.36);
        const lower = extrudeCarProfile(sLow, 3.16, 0.1, 0.26, 2, 5);
        lower.userData = { shared: true };

        const sCab = new THREE.Shape();
        sCab.moveTo(-1.82, 1.2);
        sCab.lineTo(1.22, 1.2);
        sCab.quadraticCurveTo(0.84, 1.72, 0.38, 1.84);
        sCab.quadraticCurveTo(-0.3, 1.9, -1.04, 1.82);
        sCab.quadraticCurveTo(-1.52, 1.64, -1.82, 1.2);
        const cabin = extrudeCarProfile(sCab, 2.66, 0.06, 0.14, 2, 5);
        cabin.userData = { shared: true };

        const sRoof = new THREE.Shape();
        sRoof.moveTo(-1.12, 1.82);
        sRoof.lineTo(0.44, 1.84);
        sRoof.quadraticCurveTo(-0.3, 1.94, -1.12, 1.82);
        const roof = extrudeCarProfile(sRoof, 2.52, 0.05, 0.12, 2, 5);
        roof.userData = { shared: true };

        const wheelGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.42, 10);
        wheelGeo.rotateX(Math.PI / 2);
        wheelGeo.userData = { shared: true };

        const grilleGeo = new THREE.BoxGeometry(0.16, 0.26, 1.48);
        grilleGeo.userData = { shared: true };
        const headGeo = new THREE.BoxGeometry(0.16, 0.22, 0.54);
        headGeo.userData = { shared: true };
        const tailGeo = new THREE.BoxGeometry(0.16, 0.24, 0.58);
        tailGeo.userData = { shared: true };
        const shadowGeo = new THREE.CircleGeometry(3.4, 14);
        shadowGeo.scale(1.06, 0.62, 1);
        shadowGeo.rotateX(-Math.PI / 2);
        shadowGeo.userData = { shared: true };

        const tireMat = pbrMat(0x11151d, 0.15, 0.85); tireMat.userData = { shared: true };
        const glassMat = pbrMat(0x0a1729, 0.9, 0.08); glassMat.userData = { shared: true };
        const grilleMat = createGrilleMaterial(); grilleMat.userData = { shared: true };
        const headMat = pbrMat(0xfef9c3, 0.1, 0.1, 0xfef08a, 2.4); headMat.userData = { shared: true };
        const tailMat = pbrMat(0xff2a2a, 0.1, 0.1, 0xef4444, 2.6); tailMat.userData = { shared: true };
        const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false });
        shadowMat.userData = { shared: true };

        sedanShared = { lower, cabin, roof, wheelGeo, grilleGeo, headGeo, tailGeo, shadowGeo, tireMat, glassMat, grilleMat, headMat, tailMat, shadowMat };
      }
      return sedanShared;
    }

    function buildTwinNitroGroup(rearX, spread) {
      const g = new THREE.Group();
      const outerMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 });
      [-spread, spread].forEach((z) => {
        addPart(g, new THREE.ConeGeometry(0.36, 2.7, 12), outerMat, rearX - 1.3, 0.52, z, 0, 0, Math.PI / 2);
        addPart(g, new THREE.ConeGeometry(0.18, 1.5, 10), coreMat, rearX - 0.8, 0.52, z, 0, 0, Math.PI / 2);
      });
      g.visible = false;
      return g;
    }

    function build3DCar(model, colorHex, stripeHex, crewProfiles, paintFinish = 'gloss') {
      const root = new THREE.Group();
      const paintMat = createPaintMaterial(colorHex, paintFinish);
      const accentHex = stripeHex || '#ffffff';
      const stripeMat = createPaintMaterial(accentHex, paintFinish === 'matte' ? 'matte' : 'gloss');
      const carbonMat = createCarbonMaterial();
      const grilleMat = createGrilleMaterial();
      const trimDarkMat = pbrMat(0x0b1019, 0.35, 0.48);
      const chromeMat = pbrMat(0xe2e8f0, 0.96, 0.1);
      const glassMat = pbrMat(0x0a1729, 0.92, 0.06, 0x0b1d36, 0.25);
      const headLedMat = pbrMat(0xfef9c3, 0.1, 0.08, 0xfef08a, 3.0);
      const tailLedMat = pbrMat(0xff2a2a, 0.1, 0.08, 0xef4444, 3.2);

      const wheels = [];
      let nitroMesh = null;
      let rainLight = null;
      const crewDots = [];

      // Soft oval contact shadow under chassis
      const shadowGeo = new THREE.CircleGeometry(3.8, 24);
      shadowGeo.scale(1.06, 0.62, 1);
      const shadow = new THREE.Mesh(
        shadowGeo,
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.46, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.03;
      root.add(shadow);

      if (model === 'f1') {
        // ===== SCULPTED AERODYNAMIC OPEN-WHEEL FORMULA 1 RACER =====
        addPart(root, new THREE.CylinderGeometry(0.055, 0.055, 3.7, 10), carbonMat, 1.85, 0.54, 0, Math.PI / 2);
        addPart(root, new THREE.CylinderGeometry(0.055, 0.055, 3.7, 10), carbonMat, 1.55, 0.34, 0, Math.PI / 2);
        addPart(root, new THREE.CylinderGeometry(0.06, 0.06, 3.8, 10), carbonMat, -1.85, 0.58, 0, Math.PI / 2);
        addPart(root, new THREE.CylinderGeometry(0.06, 0.06, 3.8, 10), carbonMat, -2.15, 0.34, 0, Math.PI / 2);

        [
          [1.75, 0.5, -1.78, 0.5, 0.74],
          [1.75, 0.5, 1.78, 0.5, 0.74],
          [-1.92, 0.58, -1.85, 0.58, 0.98],
          [-1.92, 0.58, 1.85, 0.58, 0.98],
        ].forEach(([wx, wy, wz, rad, th]) => {
          const wh = createHardSurfaceWheel(rad, th, false, true, accentHex);
          wh.position.set(wx, wy, wz);
          root.add(wh);
          wheels.push(wh);
        });

        // Curved Multi-Element Front Wing + Rounded Accent Endplates
        addRoundedBox(root, 0.95, 0.14, 4.2, carbonMat, 3.3, 0.22, 0, 0.06, 0.04);
        addRoundedBox(root, 0.5, 0.14, 3.9, paintMat, 3.12, 0.34, 0, 0.06, 0.04, 0, 0, 0.14);
        addRoundedBox(root, 1.15, 0.52, 0.18, stripeMat, 3.25, 0.4, -2.1, 0.16, 0.04);
        addRoundedBox(root, 1.15, 0.52, 0.18, stripeMat, 3.25, 0.4, 2.1, 0.16, 0.04);

        // Smooth Tapered Aerodynamic Nosecone + Monocoque + Engine Cover (exact bevelSize = 0.10!)
        const f1Body = new THREE.Shape();
        f1Body.moveTo(-3.15, 0.3);
        f1Body.lineTo(3.48, 0.3);
        f1Body.quadraticCurveTo(3.68, 0.42, 3.36, 0.56);
        f1Body.quadraticCurveTo(2.15, 0.88, 1.1, 0.96);
        f1Body.lineTo(-0.3, 1.02);
        f1Body.quadraticCurveTo(-0.55, 1.56, -0.95, 1.56);
        f1Body.quadraticCurveTo(-1.85, 1.48, -3.05, 0.88);
        f1Body.quadraticCurveTo(-3.3, 0.62, -3.15, 0.3);
        root.add(new THREE.Mesh(extrudeCarProfile(f1Body, 1.42, 0.10, 0.26, 3, 8), paintMat));

        // Guaranteed Proud Center Accent Stripe (same exact contour +0.025 larger bevelSize!)
        root.add(new THREE.Mesh(extrudeCarProfile(f1Body, 0.44, 0.125, 0.06, 2, 8), stripeMat));

        // Curvy Coke-Bottle Undercut Sidepods + Honeycomb Intakes
        const podShape = new THREE.Shape();
        podShape.moveTo(-2.15, 0.28);
        podShape.lineTo(1.0, 0.28);
        podShape.quadraticCurveTo(1.18, 0.58, 0.85, 0.88);
        podShape.quadraticCurveTo(-0.4, 0.98, -1.65, 0.72);
        podShape.quadraticCurveTo(-2.25, 0.52, -2.15, 0.28);
        const podGeo = extrudeCarProfile(podShape, 0.94, 0.10, 0.20, 3, 7);
        addPart(root, podGeo, paintMat, 0, 0, -0.98);
        addPart(root, podGeo, paintMat, 0, 0, 0.98);
        addRoundedBox(root, 0.22, 0.44, 0.64, grilleMat, 1.12, 0.58, -0.98, 0.12, 0.04);
        addRoundedBox(root, 0.22, 0.44, 0.64, grilleMat, 1.12, 0.58, 0.98, 0.12, 0.04);
        // Sidepod accent aero stripes
        addRoundedBox(root, 2.2, 0.12, 0.1, stripeMat, -0.45, 0.58, -1.48, 0.04, 0.03);
        addRoundedBox(root, 2.2, 0.12, 0.1, stripeMat, -0.45, 0.58, 1.48, 0.04, 0.03);
        addRoundedBox(root, 4.4, 0.12, 2.85, carbonMat, -0.4, 0.2, 0, 0.1, 0.04);
        addRoundedBox(root, 0.24, 0.34, 0.44, grilleMat, -0.46, 1.46, 0, 0.1, 0.04);
        addRoundedBox(root, 1.75, 0.54, 0.12, stripeMat, -1.9, 1.38, 0, 0.18, 0.04);

        // Open Cockpit + Smooth Rounded Driver Helmet + Curved Carbon Halo Arc
        addPart(root, new THREE.CylinderGeometry(0.46, 0.52, 0.32, 16), carbonMat, 0.08, 1.06, 0);
        addPart(root, new THREE.SphereGeometry(0.36, 16, 12), chromeMat, 0.08, 1.36, 0);
        addPart(root, new THREE.SphereGeometry(0.37, 14, 10, -0.7, 1.4, 0.9, 0.7), pbrMat(0x0ea5e9, 0.92, 0.08, 0x0284c7, 1.2), 0.1, 1.37, 0);
        const haloArc = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.065, 8, 18, Math.PI * 1.15), carbonMat);
        haloArc.rotation.x = Math.PI / 2;
        haloArc.rotation.z = -Math.PI * 0.575;
        haloArc.position.set(0.38, 1.54, 0);
        root.add(haloArc);
        addPart(root, new THREE.CylinderGeometry(0.06, 0.07, 0.48, 10), carbonMat, 0.92, 1.32, 0, 0, 0, -0.18);

        // Multi-Element DRS Rear Wing + Swan-Neck Mounts + Diffuser
        addRoundedBox(root, 0.18, 0.98, 0.14, carbonMat, -3.12, 1.12, -0.46, 0.05, 0.04);
        addRoundedBox(root, 0.18, 0.98, 0.14, carbonMat, -3.12, 1.12, 0.46, 0.05, 0.04);
        addRoundedBox(root, 0.88, 0.16, 3.65, carbonMat, -3.28, 1.6, 0, 0.07, 0.04);
        addRoundedBox(root, 0.48, 0.14, 3.45, paintMat, -3.18, 1.76, 0, 0.06, 0.04, 0, 0, 0.18);
        addRoundedBox(root, 1.12, 0.9, 0.16, stripeMat, -3.28, 1.46, -1.84, 0.2, 0.04);
        addRoundedBox(root, 1.12, 0.9, 0.16, stripeMat, -3.28, 1.46, 1.84, 0.2, 0.04);
        [-0.7, -0.25, 0.25, 0.7].forEach((dz) => addRoundedBox(root, 0.5, 0.34, 0.08, carbonMat, -3.35, 0.3, dz, 0.04, 0.03));

        rainLight = addRoundedBox(root, 0.22, 0.36, 0.28, tailLedMat.clone(), -3.48, 0.58, 0, 0.08, 0.04);

        const flame = new THREE.Group();
        addPart(flame, new THREE.ConeGeometry(0.48, 3.2, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 }), -4.9, 0.58, 0, 0, 0, Math.PI / 2);
        addPart(flame, new THREE.ConeGeometry(0.24, 1.8, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 }), -4.2, 0.58, 0, 0, 0, Math.PI / 2);
        flame.visible = false;
        root.add(flame);
        nitroMesh = flame;
      } else if (model === 'mustang') {
        // ===== SCULPTED TWO-TIER ROUNDED FORD MUSTANG GT V8 FASTBACK =====
        [
          [1.88, 0.48, -1.78],
          [1.88, 0.48, 1.78],
          [-1.88, 0.52, -1.82],
          [-1.88, 0.52, 1.82],
        ].forEach(([wx, wy, wz]) => {
          const wh = createHardSurfaceWheel(0.48, 0.54, false, false, accentHex);
          wh.position.set(wx, wy, wz);
          root.add(wh);
          wheels.push(wh);
        });

        // TIER 1: Sculpted Rounded Lower Muscle Chassis (bevelSize = 0.10 -> exact outer hood y=1.34, front x=3.52, rear x=-3.46!)
        const mLower = new THREE.Shape();
        mLower.moveTo(-3.26, 0.38);
        mLower.lineTo(3.24, 0.36);
        mLower.quadraticCurveTo(3.46, 0.48, 3.42, 0.88);  // aggressive sculpted Mustang nose
        mLower.quadraticCurveTo(3.28, 1.16, 2.65, 1.22);  // curved front hood slope
        mLower.quadraticCurveTo(1.75, 1.26, 0.88, 1.24);  // long muscular V8 hood
        mLower.lineTo(-2.55, 1.24);                       // beltline with rear haunch kick
        mLower.quadraticCurveTo(-3.24, 1.22, -3.36, 0.98);// rounded trunk & tail
        mLower.quadraticCurveTo(-3.38, 0.52, -3.26, 0.38);
        root.add(new THREE.Mesh(extrudeCarProfile(mLower, 3.58, 0.10, 0.28, 3, 8), paintMat));

        // Muscular Rear Haunches & Rounded Wheel Arches
        [-1, 1].forEach((zs) => {
          addWheelArch(root, paintMat, 1.88, 0.52, zs, 3.68, 0.66);
          addWheelArch(root, paintMat, -1.88, 0.56, zs, 3.76, 0.72);
          // Crisp dark door seam lines & sculpted lower side air intake!
          addRoundedBox(root, 0.04, 0.66, 0.06, trimDarkMat, 0.78, 0.84, zs * 1.80, 0.02, 0.01);
          addRoundedBox(root, 0.04, 0.66, 0.06, trimDarkMat, -0.96, 0.84, zs * 1.80, 0.02, 0.01);
          addRoundedBox(root, 1.78, 0.05, 0.08, trimDarkMat, -0.09, 1.06, zs * 1.80, 0.02, 0.01); // beltline crease
          addRoundedBox(root, 0.32, 0.1, 0.1, chromeMat, -0.45, 1.12, zs * 1.82, 0.04, 0.02); // chrome door handle
          addRoundedBox(root, 0.56, 0.34, 0.12, grilleMat, -1.16, 0.84, zs * 1.81, 0.08, 0.03); // side quarter scoop!
          // Bold Lower Rocker "GT" Accent Side Stripe!
          addRoundedBox(root, 2.52, 0.17, 0.1, stripeMat, 0.0, 0.54, zs * 1.81, 0.05, 0.02);
        });

        // TIER 2: Sculpted Tapered Fastback Glass Greenhouse (100% visible tinted windshield, side windows & fastback glass!)
        const mGlass = new THREE.Shape();
        mGlass.moveTo(-2.55, 1.26);
        mGlass.lineTo(0.95, 1.26);
        mGlass.quadraticCurveTo(0.46, 1.76, -0.04, 1.92); // raked windshield
        mGlass.quadraticCurveTo(-0.78, 1.99, -1.44, 1.84); // fastback arch
        mGlass.quadraticCurveTo(-2.08, 1.58, -2.55, 1.26); // sweeping fastback rear glass
        root.add(new THREE.Mesh(extrudeCarProfile(mGlass, 2.94, 0.07, 0.16, 3, 8), glassMat));

        // Painted Fastback Roof Cap + Swept A-Pillars & Fastback C-Pillars framing the glass cleanly!
        const mRoof = new THREE.Shape();
        mRoof.moveTo(-1.58, 1.80);
        mRoof.lineTo(0.08, 1.90);
        mRoof.quadraticCurveTo(-0.78, 2.04, -1.58, 1.80);
        root.add(new THREE.Mesh(extrudeCarProfile(mRoof, 2.74, 0.06, 0.14, 3, 6), paintMat));
        // Painted fastback C-pillar quarter sails & A-pillars (left & right)
        [-1, 1].forEach((zs) => {
          addRoundedBox(root, 0.85, 0.12, 0.14, paintMat, 0.44, 1.62, zs * 1.38, 0.04, 0.02, 0, 0, 0.62); // A-pillar
          addRoundedBox(root, 1.18, 0.22, 0.2, paintMat, -1.86, 1.58, zs * 1.38, 0.06, 0.04, 0, 0, -0.44); // C-pillar fastback sail
          addRoundedBox(root, 0.12, 0.56, 0.14, trimDarkMat, -0.68, 1.62, zs * 1.44, 0.03, 0.02); // black B-pillar divider
        });

        // DUAL FULL-LENGTH SHELBY RACING STRIPES (exact body & roof contours +0.025 proud — 100% VISIBLE & PAINTABLE!)
        const mLowStripeGeo = extrudeCarProfile(mLower, 0.44, 0.125, 0.05, 2, 8);
        const mRoofStripeGeo = extrudeCarProfile(mRoof, 0.44, 0.085, 0.04, 2, 6);
        [-0.44, 0.44].forEach((sz) => {
          addPart(root, mLowStripeGeo, stripeMat, 0, 0, sz);
          addPart(root, mRoofStripeGeo, stripeMat, 0, 0, sz);
        });

        // Carbon-Weave Front Chin Splitter + Accent Pinstripe + Side Skirts + Rear Diffuser + Quad Chrome Exhausts
        addRoundedBox(root, 0.78, 0.14, 3.58, carbonMat, 3.24, 0.28, 0, 0.06, 0.04);
        addRoundedBox(root, 0.14, 0.07, 3.48, stripeMat, 3.60, 0.28, 0, 0.03, 0.02); // front splitter accent edge!
        addRoundedBox(root, 4.15, 0.16, 3.68, carbonMat, 0, 0.3, 0, 0.06, 0.04);
        addRoundedBox(root, 0.58, 0.34, 3.28, carbonMat, -3.26, 0.36, 0, 0.1, 0.05);
        [-1.15, -0.82, 0.82, 1.15].forEach((ez) => {
          addPart(root, new THREE.CylinderGeometry(0.11, 0.11, 0.48, 12), chromeMat, -3.56, 0.38, ez, 0, 0, Math.PI / 2);
        });

        // Bold Proud V8 Carbon-Weave Vented Power-Dome Hood Scoop (sitting cleanly ABOVE hood y=1.34!)
        addRoundedBox(root, 1.62, 0.24, 1.28, carbonMat, 1.82, 1.42, 0, 0.1, 0.07);
        addRoundedBox(root, 0.16, 0.16, 0.98, grilleMat, 2.60, 1.42, 0, 0.05, 0.03); // front hood vent mesh
        addRoundedBox(root, 0.08, 0.06, 1.06, chromeMat, 2.66, 1.49, 0, 0.02, 0.01); // chrome lip on scoop
        // Sleek Sculpted Side Mirrors
        [-1, 1].forEach((zs) => {
          addRoundedBox(root, 0.36, 0.2, 0.42, paintMat, 0.72, 1.38, zs * 1.84, 0.08, 0.05);
        });
        // Carbon Ducktail Spoiler with Painted Accent Lip!
        addRoundedBox(root, 0.56, 0.26, 3.36, carbonMat, -3.18, 1.42, 0, 0.08, 0.05, 0, 0, -0.22);
        addRoundedBox(root, 0.16, 0.08, 3.24, stripeMat, -3.44, 1.50, 0, 0.03, 0.02);

        // Front Honeycomb Grille + Chrome Mustang Pony Bar + Angry Recessed Headlights!
        addRoundedBox(root, 0.22, 0.48, 1.92, grilleMat, 3.48, 0.78, 0, 0.1, 0.04);
        addRoundedBox(root, 0.08, 0.07, 1.84, chromeMat, 3.58, 0.78, 0, 0.02, 0.01); // chrome grille bar
        addRoundedBox(root, 0.1, 0.16, 0.34, chromeMat, 3.60, 0.78, 0, 0.04, 0.02); // Mustang center pony emblem
        // Lower front bumper air dam grille
        addRoundedBox(root, 0.2, 0.24, 2.3, grilleMat, 3.44, 0.44, 0, 0.06, 0.03);
        // Dark Headlight Housings + Glowing Projectors & DRL Strips (clearly proud at x=3.52!)
        [-1.28, 1.28].forEach((hz) => {
          addRoundedBox(root, 0.22, 0.34, 0.76, trimDarkMat, 3.46, 0.86, hz, 0.08, 0.04);
          addRoundedBox(root, 0.12, 0.2, 0.62, headLedMat, 3.56, 0.86, hz, 0.05, 0.02);
        });

        // Black Rear Taillight Decklid Panel + Chrome GT Badge + Iconic Glowing Mustang TRI-BAR Taillights!
        addRoundedBox(root, 0.18, 0.56, 3.24, trimDarkMat, -3.42, 0.90, 0, 0.08, 0.04);
        addPart(root, new THREE.CylinderGeometry(0.18, 0.18, 0.1, 14), chromeMat, -3.52, 0.90, 0, 0, 0, Math.PI / 2);
        [-1.38, -1.12, -0.86, 0.86, 1.12, 1.38].forEach((tz) => {
          addRoundedBox(root, 0.14, 0.42, 0.16, tailLedMat, -3.50, 0.90, tz, 0.04, 0.02);
        });

        nitroMesh = buildTwinNitroGroup(-3.62, 0.98);
        root.add(nitroMesh);
      } else if (model === 'rally') {
        // ===== SCULPTED TWO-TIER ROUNDED WRX RALLY TURBO WIDEBODY =====
        [
          [1.82, 0.48, -1.84],
          [1.82, 0.48, 1.84],
          [-1.82, 0.48, -1.84],
          [-1.82, 0.48, 1.84],
        ].forEach(([wx, wy, wz]) => {
          const wh = createHardSurfaceWheel(0.48, 0.54, true, false, accentHex);
          wh.position.set(wx, wy, wz);
          root.add(wh);
          wheels.push(wh);
        });

        // TIER 1: Sculpted Lower Rally Body (bevelSize = 0.10 -> hood y=1.34, front x=3.42, rear x=-3.40)
        const rLower = new THREE.Shape();
        rLower.moveTo(-3.16, 0.38);
        rLower.lineTo(3.12, 0.38);
        rLower.quadraticCurveTo(3.36, 0.5, 3.32, 0.92);
        rLower.quadraticCurveTo(3.16, 1.2, 2.38, 1.24);
        rLower.lineTo(-2.98, 1.24);
        rLower.quadraticCurveTo(-3.3, 1.18, -3.3, 0.86);
        rLower.quadraticCurveTo(-3.3, 0.48, -3.16, 0.38);
        root.add(new THREE.Mesh(extrudeCarProfile(rLower, 3.66, 0.10, 0.28, 3, 8), paintMat));

        // Widebody Fender Flares + Door Seams + Bold WRC Side Livery Accent
        [-1, 1].forEach((zs) => {
          addWheelArch(root, paintMat, 1.82, 0.52, zs, 3.92, 0.72);
          addWheelArch(root, paintMat, -1.82, 0.52, zs, 3.92, 0.72);
          addRoundedBox(root, 4.15, 0.34, 0.16, stripeMat, -0.08, 0.74, zs * 1.86, 0.1, 0.04);
          addRoundedBox(root, 0.04, 0.68, 0.06, trimDarkMat, 0.85, 0.88, zs * 1.85, 0.02, 0.01);
          addRoundedBox(root, 0.04, 0.68, 0.06, trimDarkMat, -0.18, 0.88, zs * 1.85, 0.02, 0.01);
          addRoundedBox(root, 0.04, 0.68, 0.06, trimDarkMat, -1.16, 0.88, zs * 1.85, 0.02, 0.01);
          addRoundedBox(root, 0.28, 0.09, 0.09, chromeMat, 0.08, 1.1, zs * 1.87, 0.03, 0.02);
        });

        // TIER 2: Distinct Curved Rally Glass Greenhouse + Painted Roof Cap & Pillars
        const rGlass = new THREE.Shape();
        rGlass.moveTo(-2.02, 1.26);
        rGlass.lineTo(1.22, 1.26);
        rGlass.quadraticCurveTo(0.84, 1.82, 0.38, 1.96);
        rGlass.quadraticCurveTo(-0.32, 2.04, -1.16, 1.94);
        rGlass.quadraticCurveTo(-1.66, 1.74, -2.02, 1.26);
        root.add(new THREE.Mesh(extrudeCarProfile(rGlass, 3.06, 0.07, 0.16, 3, 7), glassMat));
        const rRoof = new THREE.Shape();
        rRoof.moveTo(-1.26, 1.92);
        rRoof.lineTo(0.46, 1.94);
        rRoof.quadraticCurveTo(-0.32, 2.08, -1.26, 1.92);
        root.add(new THREE.Mesh(extrudeCarProfile(rRoof, 2.9, 0.06, 0.14, 3, 6), paintMat));
        [-1, 1].forEach((zs) => {
          addRoundedBox(root, 0.78, 0.12, 0.14, paintMat, 0.78, 1.64, zs * 1.44, 0.04, 0.02, 0, 0, 0.72);
          addRoundedBox(root, 0.12, 0.62, 0.14, trimDarkMat, -0.22, 1.64, zs * 1.50, 0.03, 0.02);
          addRoundedBox(root, 0.78, 0.16, 0.16, paintMat, -1.56, 1.62, zs * 1.44, 0.05, 0.02, 0, 0, -0.68);
        });

        // Carbon Front Chin Splitter + Honeycomb Grille + Proud WRX Hood Scoop + Roof Air Scoop + Mirrors
        addRoundedBox(root, 0.68, 0.14, 3.58, carbonMat, 3.10, 0.28, 0, 0.06, 0.04);
        addRoundedBox(root, 0.2, 0.38, 1.96, grilleMat, 3.38, 0.84, 0, 0.08, 0.04);
        addRoundedBox(root, 1.2, 0.28, 1.36, carbonMat, 1.88, 1.44, 0, 0.12, 0.07);
        addRoundedBox(root, 0.16, 0.16, 1.06, grilleMat, 2.46, 1.44, 0, 0.05, 0.02);
        addRoundedBox(root, 1.12, 0.08, 1.32, stripeMat, 1.88, 1.58, 0, 0.05, 0.02);
        addRoundedBox(root, 0.78, 0.22, 0.8, carbonMat, 0.12, 2.12, 0, 0.1, 0.06);
        [-1, 1].forEach((zs) => {
          addRoundedBox(root, 0.34, 0.2, 0.4, paintMat, 0.96, 1.40, zs * 1.88, 0.08, 0.05);
        });

        // 4 Emissive Round Rally Light Pods on Tubular Bull Bar + Side Headlights!
        addPart(root, new THREE.CylinderGeometry(0.08, 0.08, 2.55, 10), carbonMat, 3.44, 0.82, 0, Math.PI / 2);
        [-1.02, -0.34, 0.34, 1.02].forEach((ly) => {
          addPart(root, new THREE.CylinderGeometry(0.26, 0.28, 0.3, 14), carbonMat, 3.45, 0.84, ly, 0, 0, Math.PI / 2);
          addPart(root, new THREE.SphereGeometry(0.24, 12, 10), headLedMat, 3.56, 0.84, ly);
        });

        // Tall Twin-Strut WRC Carbon Rear Wing + Rounded Accent Endplates
        addRoundedBox(root, 0.32, 0.96, 0.14, carbonMat, -2.9, 1.62, -1.22, 0.06, 0.04);
        addRoundedBox(root, 0.32, 0.96, 0.14, carbonMat, -2.9, 1.62, 1.22, 0.06, 0.04);
        addRoundedBox(root, 0.78, 0.16, 3.62, carbonMat, -3.02, 2.10, 0, 0.07, 0.04, 0, 0, 0.12);
        addRoundedBox(root, 0.88, 0.54, 0.16, stripeMat, -3.02, 2.02, -1.82, 0.16, 0.04);
        addRoundedBox(root, 0.88, 0.54, 0.16, stripeMat, -3.02, 2.02, 1.82, 0.16, 0.04);

        // Emissive Taillights + Large Titanium Rally Exhaust
        addRoundedBox(root, 0.18, 0.36, 0.92, tailLedMat, -3.38, 0.88, -1.14, 0.08, 0.04);
        addRoundedBox(root, 0.18, 0.36, 0.92, tailLedMat, -3.38, 0.88, 1.14, 0.08, 0.04);
        addPart(root, new THREE.CylinderGeometry(0.18, 0.18, 0.5, 14), chromeMat, -3.52, 0.38, 1.05, 0, 0, Math.PI / 2);

        nitroMesh = buildTwinNitroGroup(-3.55, 0.82);
        root.add(nitroMesh);
      } else if (model === 'prius') {
        // ===== SCULPTED TWO-TIER ROUNDED TOYOTA PRIUS HYBRID =====
        [
          [1.72, 0.44, -1.62],
          [1.72, 0.44, 1.62],
          [-1.72, 0.44, -1.62],
          [-1.72, 0.44, 1.62],
        ].forEach(([wx, wy, wz]) => {
          const wh = createHardSurfaceWheel(0.44, 0.42, false, false, accentHex);
          wh.position.set(wx, wy, wz);
          root.add(wh);
          wheels.push(wh);
        });

        // TIER 1: Sculpted Aerodynamic Lower Wedge Body (bevelSize = 0.10 -> exact front x=3.34, rear x=-3.28, beltline y=1.34!)
        const pLower = new THREE.Shape();
        pLower.moveTo(-2.98, 0.38);
        pLower.lineTo(2.96, 0.38);
        pLower.quadraticCurveTo(3.26, 0.5, 3.22, 0.88);   // sleek rounded Prius bumper
        pLower.quadraticCurveTo(2.88, 1.16, 1.88, 1.28);  // sloping wedge hybrid hood
        pLower.lineTo(-2.45, 1.30);                       // rising wedge beltline
        pLower.quadraticCurveTo(-3.1, 1.28, -3.18, 1.04); // signature Kammback rear
        pLower.quadraticCurveTo(-3.2, 0.58, -2.98, 0.38);
        root.add(new THREE.Mesh(extrudeCarProfile(pLower, 3.38, 0.10, 0.28, 3, 8), paintMat));

        // Rounded Wheel Arch Lips, Crisp Door Panel Seams, Chrome Handles, Black Aero Skirts & Accent Side Blades!
        [-1, 1].forEach((zs) => {
          addWheelArch(root, paintMat, 1.72, 0.48, zs, 3.44, 0.6);
          addWheelArch(root, paintMat, -1.72, 0.48, zs, 3.44, 0.6);
          // Crisp dark door seams & sculpted character crease along body sides
          addRoundedBox(root, 0.04, 0.68, 0.06, trimDarkMat, 0.92, 0.88, zs * 1.70, 0.02, 0.01);
          addRoundedBox(root, 0.04, 0.68, 0.06, trimDarkMat, -0.14, 0.88, zs * 1.70, 0.02, 0.01);
          addRoundedBox(root, 0.04, 0.68, 0.06, trimDarkMat, -1.16, 0.88, zs * 1.70, 0.02, 0.01);
          addRoundedBox(root, 2.55, 0.05, 0.08, trimDarkMat, -0.12, 1.06, zs * 1.70, 0.02, 0.01); // side character line
          addRoundedBox(root, 0.28, 0.09, 0.09, chromeMat, 0.12, 1.12, zs * 1.72, 0.03, 0.02); // front chrome door handle
          addRoundedBox(root, 0.28, 0.09, 0.09, chromeMat, -0.92, 1.14, zs * 1.72, 0.03, 0.02); // rear chrome door handle
          // Sleek Accent Lower Aero Blade along doors!
          addRoundedBox(root, 2.65, 0.16, 0.11, stripeMat, -0.05, 0.54, zs * 1.71, 0.05, 0.02);
        });
        // Black aero lower side skirts & rear diffuser
        addRoundedBox(root, 3.85, 0.14, 3.44, carbonMat, 0, 0.30, 0, 0.05, 0.03);
        addRoundedBox(root, 0.48, 0.26, 3.06, carbonMat, -3.08, 0.36, 0, 0.08, 0.04);

        // TIER 2: Iconic Prius Teardrop Panoramic Glass Canopy (100% exposed glossy dark glass!)
        const pGlass = new THREE.Shape();
        pGlass.moveTo(-2.82, 1.32);
        pGlass.lineTo(1.88, 1.30);
        pGlass.quadraticCurveTo(0.86, 1.88, -0.05, 2.02);  // iconic sweeping teardrop windshield & roof arch
        pGlass.quadraticCurveTo(-1.12, 2.02, -2.06, 1.64); // aerodynamic fastback hatch slope
        pGlass.quadraticCurveTo(-2.54, 1.46, -2.82, 1.32);
        root.add(new THREE.Mesh(extrudeCarProfile(pGlass, 2.86, 0.07, 0.16, 3, 8), glassMat));

        // Sculpted Painted Roof Arch Panel + Sleek Accent Twin Roof Rails + Shark-Fin Antenna!
        const pRoof = new THREE.Shape();
        pRoof.moveTo(-1.68, 1.78);
        pRoof.quadraticCurveTo(-0.85, 2.06, -0.05, 2.06);
        pRoof.quadraticCurveTo(0.45, 2.02, 0.82, 1.86);
        pRoof.lineTo(0.70, 1.82);
        pRoof.quadraticCurveTo(-0.05, 2.0, -1.62, 1.74);
        pRoof.closePath();
        root.add(new THREE.Mesh(extrudeCarProfile(pRoof, 2.52, 0.05, 0.12, 3, 7), paintMat));
        // Paintable Accent Roof Rails (left & right) + Center Hood-to-Roof Hybrid Accent Stripe!
        const pRoofRailGeo = extrudeCarProfile(pRoof, 0.22, 0.065, 0.04, 2, 7);
        addPart(root, pRoofRailGeo, stripeMat, 0, 0.01, -1.16);
        addPart(root, pRoofRailGeo, stripeMat, 0, 0.01, 1.16);
        // Painted A-pillars, Glossy Black B/C Pillars framing the side windows cleanly
        [-1, 1].forEach((zs) => {
          addRoundedBox(root, 1.15, 0.11, 0.14, paintMat, 1.24, 1.60, zs * 1.34, 0.04, 0.02, 0, 0, 0.48); // sloped A-pillar
          addRoundedBox(root, 0.12, 0.62, 0.14, trimDarkMat, -0.14, 1.66, zs * 1.40, 0.03, 0.02); // black B-pillar
          addRoundedBox(root, 0.14, 0.44, 0.14, trimDarkMat, -1.26, 1.60, zs * 1.38, 0.03, 0.02); // black C-pillar
          // Accent-painted aerodynamic side mirror caps!
          addRoundedBox(root, 0.34, 0.18, 0.38, stripeMat, 1.12, 1.36, zs * 1.76, 0.08, 0.05);
        });
        // Shark-fin roof antenna
        addRoundedBox(root, 0.42, 0.18, 0.10, carbonMat, -1.12, 2.02, 0, 0.05, 0.03, 0, 0, -0.22);

        // Signature Prius Curved Black Mid-Glass Aero Spoiler Bar (sitting cleanly proud on rear hatch!)
        addRoundedBox(root, 0.46, 0.15, 2.92, carbonMat, -2.92, 1.40, 0, 0.06, 0.04);
        addRoundedBox(root, 0.14, 0.06, 2.74, stripeMat, -3.12, 1.44, 0, 0.02, 0.01); // accent spoiler lip

        // Lower Honeycomb Aero Grille + Upper Chrome-Trimmed Hybrid Grille + Accent Front Lip + Glowing Nose Emblem!
        addRoundedBox(root, 0.22, 0.34, 2.24, grilleMat, 3.24, 0.56, 0, 0.08, 0.04);
        addRoundedBox(root, 0.14, 0.07, 2.48, stripeMat, 3.30, 0.36, 0, 0.03, 0.01); // front bumper accent lip
        addRoundedBox(root, 0.20, 0.16, 1.56, trimDarkMat, 3.26, 0.94, 0, 0.05, 0.03);
        addRoundedBox(root, 0.10, 0.05, 1.62, chromeMat, 3.34, 1.00, 0, 0.02, 0.01); // chrome upper grille brow
        // Glowing Hybrid Nose Emblem in the user's chosen Accent color!
        const emblemMat = pbrMat(accentHex, 0.4, 0.15, accentHex, 2.4);
        addPart(root, new THREE.CylinderGeometry(0.22, 0.22, 0.14, 16), emblemMat, 3.32, 0.94, 0, 0, 0, Math.PI / 2);

        // Sleek Boomerang LED Headlights (dark housing + bright LEDs, cleanly proud at x=3.26!)
        [-1.18, 1.18].forEach((hz) => {
          addRoundedBox(root, 0.26, 0.32, 0.70, trimDarkMat, 3.18, 0.94, hz, 0.09, 0.04);
          addRoundedBox(root, 0.14, 0.18, 0.58, headLedMat, 3.28, 0.94, hz, 0.05, 0.02);
        });
        // Signature Prius Vertical Boomerang LED Taillights + Rear Chrome Accent Bar!
        addRoundedBox(root, 0.14, 0.1, 2.44, chromeMat, -3.26, 1.16, 0, 0.03, 0.02);
        [-1.24, 1.24].forEach((tz) => {
          addRoundedBox(root, 0.2, 0.72, 0.36, trimDarkMat, -3.22, 0.94, tz, 0.09, 0.04);
          addRoundedBox(root, 0.12, 0.62, 0.24, tailLedMat, -3.30, 0.94, tz, 0.05, 0.02);
        });

        nitroMesh = buildTwinNitroGroup(-3.38, 0.62);
        root.add(nitroMesh);
      } else {
        // ===== ULTRA-FAST SHARED-BUFFER ROUNDED CIVILIAN SEDAN (100% shared geometries, zero GC churn!) =====
        const sd = getSedanShared();
        // Replace generic shadow with shared sedan shadow
        root.remove(shadow);
        const sShad = new THREE.Mesh(sd.shadowGeo, sd.shadowMat);
        sShad.position.y = 0.03;
        root.add(sShad);

        [
          [1.65, 0.44, -1.54],
          [1.65, 0.44, 1.54],
          [-1.65, 0.44, -1.54],
          [-1.65, 0.44, 1.54],
        ].forEach(([wx, wy, wz]) => {
          const wh = new THREE.Mesh(sd.wheelGeo, sd.tireMat);
          wh.position.set(wx, wy, wz);
          root.add(wh);
          wheels.push(wh);
        });
        root.add(new THREE.Mesh(sd.lower, paintMat));
        root.add(new THREE.Mesh(sd.cabin, sd.glassMat));
        root.add(new THREE.Mesh(sd.roof, paintMat));
        addPart(root, sd.grilleGeo, sd.grilleMat, 3.04, 0.72, 0);
        addPart(root, sd.headGeo, sd.headMat, 3.06, 0.84, -1.04);
        addPart(root, sd.headGeo, sd.headMat, 3.06, 0.84, 1.04);
        addPart(root, sd.tailGeo, sd.tailMat, -3.06, 0.86, -1.04);
        addPart(root, sd.tailGeo, sd.tailMat, -3.06, 0.86, 1.04);
      }

      // Add Volumetric Headlight Light Shafts to player vehicles!
      let headlightCones = null;
      if (model !== 'sedan') {
        headlightCones = createHeadlightVolumetricCones(model === 'f1' ? 3.2 : 3.38, model === 'f1' ? 1.1 : 1.25);
        root.add(headlightCones);

        // 3 Crew Badges on roof
        const yPos = model === 'f1' ? 1.30 : 2.18;
        const xPos = model === 'f1' ? -1.45 : -0.45;
        (crewProfiles || []).forEach((cp, idx) => {
          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.24, 12, 10),
            new THREE.MeshBasicMaterial({ color: cp.color })
          );
          dot.position.set(xPos, yPos, -0.65 + idx * 0.65);
          dot.visible = false;
          root.add(dot);
          crewDots.push(dot);
        });
      }

      root.userData = { wheels, nitroMesh, rainLight, crewDots, headlightCones };
      return root;
    }

    function build3DPoliceCar(isSwat) {
      const root = new THREE.Group();
      const len = isSwat ? 7.4 : 6.45;
      const w = isSwat ? 3.85 : 3.48;
      const blackMat = createPaintMaterial(0x0b101b, 'gloss');
      const whiteMat = createPaintMaterial(0xf8fafc, 'gloss');
      const grilleMat = createGrilleMaterial();
      const steelMat = pbrMat(0x94a3b8, 0.85, 0.25);
      const glassMat = pbrMat(0x071222, 0.92, 0.07);
      const headLedMat = pbrMat(0xfef9c3, 0.1, 0.08, 0xfef08a, 2.8);
      const tailLedMat = pbrMat(0xff2a2a, 0.1, 0.08, 0xef4444, 2.8);
      const wheels = [];

      const shadowGeo = new THREE.CircleGeometry((len + 0.9) * 0.52, 24);
      shadowGeo.scale(1.04, (w + 0.9) / (len + 0.9), 1);
      const shadow = new THREE.Mesh(
        shadowGeo,
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.46, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.03;
      root.add(shadow);

      [
        [len * 0.3, 0.48, -w * 0.49],
        [len * 0.3, 0.48, w * 0.49],
        [-len * 0.3, 0.48, -w * 0.49],
        [-len * 0.3, 0.48, w * 0.49],
      ].forEach(([wx, wy, wz]) => {
        const wh = createHardSurfaceWheel(0.48, 0.48, false, false);
        wh.position.set(wx, wy, wz);
        root.add(wh);
        wheels.push(wh);
      });

      if (isSwat) {
        const swBody = new THREE.Shape();
        swBody.moveTo(-3.45, 0.4);
        swBody.lineTo(3.45, 0.4);
        swBody.quadraticCurveTo(3.75, 0.55, 3.68, 1.24);
        swBody.quadraticCurveTo(3.45, 1.56, 2.55, 1.62);
        swBody.quadraticCurveTo(2.1, 2.15, 1.5, 2.26);
        swBody.lineTo(-3.15, 2.26);
        swBody.quadraticCurveTo(-3.68, 2.2, -3.68, 1.6);
        swBody.lineTo(-3.65, 0.72);
        swBody.quadraticCurveTo(-3.62, 0.44, -3.45, 0.4);
        root.add(new THREE.Mesh(extrudeCarProfile(swBody, w, 0.12, 0.24, 3, 6), blackMat));
        addRoundedBox(root, len * 0.66, 0.52, w + 0.08, pbrMat(0x334155, 0.6, 0.35), -0.45, 1.54, 0, 0.14, 0.05);
        addRoundedBox(root, 0.24, 0.64, w * 0.84, glassMat, 2.54, 1.92, 0, 0.1, 0.04, 0, 0, 0.34);
      } else {
        // Two-Tier Rounded Police Interceptor Cruiser (crisp white doors, black nose/trunk, visible tinted windows!)
        const cLower = new THREE.Shape();
        cLower.moveTo(-3.08, 0.38);
        cLower.lineTo(3.08, 0.38);
        cLower.quadraticCurveTo(3.36, 0.5, 3.3, 0.9);
        cLower.quadraticCurveTo(3.1, 1.18, 2.2, 1.24);
        cLower.lineTo(-2.96, 1.24);
        cLower.quadraticCurveTo(-3.3, 1.16, -3.3, 0.82);
        cLower.quadraticCurveTo(-3.28, 0.46, -3.08, 0.38);
        root.add(new THREE.Mesh(extrudeCarProfile(cLower, w, 0.10, 0.26, 3, 7), blackMat));

        // Crisp white police cruiser center doors (proud by +0.02!)
        addRoundedBox(root, 2.55, 0.84, w + 0.06, whiteMat, -0.08, 0.82, 0, 0.12, 0.06);

        // Distinct dark tinted glass cabin + white cruiser roof cap!
        const cGlass = new THREE.Shape();
        cGlass.moveTo(-1.96, 1.26);
        cGlass.lineTo(1.18, 1.26);
        cGlass.quadraticCurveTo(0.8, 1.8, 0.36, 1.94);
        cGlass.quadraticCurveTo(-0.3, 2.0, -1.1, 1.92);
        cGlass.quadraticCurveTo(-1.58, 1.72, -1.96, 1.26);
        root.add(new THREE.Mesh(extrudeCarProfile(cGlass, w * 0.86, 0.06, 0.14, 3, 6), glassMat));

        const cRoof = new THREE.Shape();
        cRoof.moveTo(-1.2, 1.92);
        cRoof.lineTo(0.42, 1.94);
        cRoof.quadraticCurveTo(-0.3, 2.04, -1.2, 1.92);
        root.add(new THREE.Mesh(extrudeCarProfile(cRoof, w * 0.8, 0.05, 0.12, 2, 5), whiteMat));
      }

      // Honeycomb Front Grille + Heavy Tubular Steel Ram Push-Bar + Proud LED Lights!
      addRoundedBox(root, 0.2, 0.42, w * 0.56, grilleMat, len / 2 + 0.14, 0.82, 0, 0.08, 0.03);
      addPart(root, new THREE.CylinderGeometry(0.11, 0.11, w * 0.78, 12), steelMat, len / 2 + 0.34, 0.68, 0, Math.PI / 2);
      addRoundedBox(root, 0.3, 0.56, 0.18, steelMat, len / 2 + 0.28, 0.66, -w * 0.26, 0.07, 0.04);
      addRoundedBox(root, 0.3, 0.56, 0.18, steelMat, len / 2 + 0.28, 0.66, w * 0.26, 0.07, 0.04);
      addRoundedBox(root, 0.16, 0.28, 0.58, headLedMat, len / 2 + 0.14, 0.84, -w * 0.32, 0.08, 0.04);
      addRoundedBox(root, 0.16, 0.28, 0.58, headLedMat, len / 2 + 0.14, 0.84, w * 0.32, 0.08, 0.04);
      addRoundedBox(root, 0.16, 0.28, 0.64, tailLedMat, -len / 2 - 0.14, 0.84, -w * 0.32, 0.08, 0.04);
      addRoundedBox(root, 0.16, 0.28, 0.64, tailLedMat, -len / 2 - 0.14, 0.84, w * 0.32, 0.08, 0.04);

      // Rounded Aero Emissive Red/Blue Lightbar (triggers bloom!)
      const barY = isSwat ? 2.46 : 2.16;
      const redMat = pbrMat(0xff2a2a, 0.1, 0.1, 0xff1e1e, 4.0);
      const blueMat = pbrMat(0x3b82f6, 0.1, 0.1, 0x2563eb, 4.0);
      addRoundedBox(root, 0.5, 0.26, w * 0.35, redMat, 0.1, barY, -w * 0.2, 0.1, 0.05);
      addRoundedBox(root, 0.5, 0.26, w * 0.35, blueMat, 0.1, barY, w * 0.2, 0.1, 0.05);

      const cones = createHeadlightVolumetricCones(len / 2 + 0.15, w * 0.34);
      root.add(cones);

      root.userData = { wheels, redMat, blueMat };
      return root;
    }

    function build3DCrewPerson(profile) {
      const g = new THREE.Group();
      const legMat = pbrMat(0x1e293b, 0.1, 0.8);
      const jacketMat = pbrMat(profile.color, 0.15, 0.65);
      const maskMat = pbrMat(0x0f172a, 0.1, 0.8);
      const legL = addPbrBox(g, 0.34, 0.9, 0.34, legMat, 0, 0.45, -0.22);
      const legR = addPbrBox(g, 0.34, 0.9, 0.34, legMat, 0, 0.45, 0.22);
      addPbrBox(g, 0.65, 0.95, 0.95, jacketMat, 0, 1.32, 0);
      addPbrBox(g, 0.56, 0.56, 0.56, maskMat, 0, 2.08, 0);
      addPbrBox(g, 0.6, 0.16, 0.42, pbrMat(0xfde68a, 0.1, 0.5), 0, 2.12, 0);
      addPart(g, new THREE.SphereGeometry(0.54, 10, 8), pbrMat(profile.bagColor, 0.2, 0.6, profile.bagColor, 0.35), -0.55, 1.35, 0.45);
      g.userData = { legL, legR };
      return g;
    }

    function build3DChopper() {
      const g = new THREE.Group();
      const hullMat = pbrMat(0x0f172a, 0.6, 0.3);
      addPbrBox(g, 5.4, 2.2, 2.4, hullMat, 0, 0, 0);
      addPbrBox(g, 2.0, 1.4, 2.2, pbrMat(0x38bdf8, 0.9, 0.1, 0x0284c7, 1.2), 1.8, 0.2, 0);
      addPbrBox(g, 6.2, 0.65, 0.65, hullMat, -5.2, 0.3, 0);
      addPbrBox(g, 0.8, 2.0, 0.3, pbrMat(0xef4444, 0.3, 0.3, 0xef4444, 1.2), -8.1, 0.8, 0);
      const rotor = new THREE.Group();
      rotor.position.set(0, 1.5, 0);
      addPbrBox(rotor, 14.5, 0.1, 0.5, pbrMat(0xe2e8f0, 0.8, 0.2), 0, 0, 0);
      addPbrBox(rotor, 0.5, 0.1, 14.5, pbrMat(0xe2e8f0, 0.8, 0.2), 0, 0, 0);
      g.add(rotor);

      // True Fresnel-softened Volumetric Helicopter Searchlight Shaft!
      const beamGeo = new THREE.ConeGeometry(9.5, 34, 24, 1, true);
      const beamMat = createVolumetricMaterial(0xf8fafc, 0.26);
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(2, -17, 0);
      g.add(beam);

      g.userData = { rotor };
      return g;
    }

    // ================= 4B. 8 BESPOKE 3D GETAWAY DESTINATIONS =================
    function createHazardStripeTexture() {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 64;
      const g = c.getContext('2d');
      g.fillStyle = '#facc15';
      g.fillRect(0, 0, 256, 64);
      g.fillStyle = '#0f172a';
      for (let x = -64; x < 320; x += 32) {
        g.beginPath();
        g.moveTo(x, 0); g.lineTo(x + 16, 0); g.lineTo(x - 16, 64); g.lineTo(x - 32, 64);
        g.closePath();
        g.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function createCorrugatedTexture(baseHex, ribHex) {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const g = c.getContext('2d');
      g.fillStyle = baseHex;
      g.fillRect(0, 0, 128, 128);
      for (let x = 0; x < 128; x += 8) {
        g.fillStyle = ribHex;
        g.fillRect(x, 0, 3, 128);
        g.fillStyle = 'rgba(255,255,255,0.08)';
        g.fillRect(x + 3, 0, 2, 128);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 2);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function createHelipadTexture() {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      const g = c.getContext('2d');
      g.fillStyle = '#1e293b';
      g.fillRect(0, 0, 512, 512);
      // Asphalt speckles
      for (let i = 0; i < 900; i++) {
        g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
        g.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
      }
      g.strokeStyle = '#facc15';
      g.lineWidth = 22;
      g.beginPath();
      g.arc(256, 256, 206, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = '#4ade80';
      g.lineWidth = 8;
      g.setLineDash([28, 18]);
      g.beginPath();
      g.arc(256, 256, 232, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      // Bold H
      g.fillStyle = '#facc15';
      g.fillRect(164, 134, 42, 244);
      g.fillRect(306, 134, 42, 244);
      g.fillRect(164, 234, 184, 44);
      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    const hazardTex = createHazardStripeTexture();
    const corrugatedMetalTex = createCorrugatedTexture('#475569', '#1e293b');
    const corrugatedDoorTex = createCorrugatedTexture('#94a3b8', '#475569');
    const helipadTex = createHelipadTexture();

    function createChevronGeo() {
      const sh = new THREE.Shape();
      sh.moveTo(0, 1.35);
      sh.lineTo(2.4, -0.55);
      sh.lineTo(1.65, -1.15);
      sh.lineTo(0, 0.2);
      sh.lineTo(-1.65, -1.15);
      sh.lineTo(-2.4, -0.55);
      sh.closePath();
      const g = new THREE.ShapeGeometry(sh);
      g.rotateX(-Math.PI / 2);
      return g;
    }

    function build3DSafehouse(heist) {
      const group = new THREE.Group();
      const concreteMat = pbrMat(0x475569, 0.12, 0.84);
      const darkConcreteMat = pbrMat(0x1e293b, 0.15, 0.85);
      const pitchBlackMat = new THREE.MeshBasicMaterial({ color: 0x020408 });
      const steelMat = pbrMat(0x64748b, 0.82, 0.3);
      const brickMat = pbrMat(0x7c2d12, 0.1, 0.88);
      const woodMat = pbrMat(0x78350f, 0.08, 0.88);
      const waterMat = pbrMat(0x0c4a6e, 0.72, 0.12, 0x0369a1, 0.35);
      const greenGlowMat = pbrMat(0x4ade80, 0.15, 0.15, 0x22c55e, 3.0);
      const amberGlowMat = pbrMat(0xfde047, 0.15, 0.15, 0xf59e0b, 2.8);
      const redGlowMat = pbrMat(0xff2a2a, 0.15, 0.15, 0xef4444, 3.2);
      const whiteGlowMat = pbrMat(0xf8fafc, 0.1, 0.1, 0xfef9c3, 2.6);
      const hazardMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.45, metalness: 0.2 });
      const corrMetalMat = new THREE.MeshStandardMaterial({ map: corrugatedMetalTex, roughness: 0.45, metalness: 0.65 });
      const corrDoorMat = new THREE.MeshStandardMaterial({ map: corrugatedDoorTex, roughness: 0.4, metalness: 0.72 });

      // Animated glowing emerald drive-in chevrons on the wet asphalt leading into the destination (replaces plain green circle!)
      const chevGeo = createChevronGeo();
      const chevrons = [];
      for (let i = 0; i < 3; i++) {
        const cm = new THREE.Mesh(chevGeo, pbrMat(0x4ade80, 0.1, 0.1, 0x22c55e, 2.6));
        cm.position.set(0, 0.12, 4.6 - i * 3.1);
        group.add(cm);
        chevrons.push(cm);
      }

      // Tall translucent emerald sky-beam high above the destination so it's visible from across the city
      const beamMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 5.8, 115, 18, 1, true),
        createVolumetricMaterial(0x4ade80, 0.30)
      );
      beamMesh.position.set(0, 62, -10);
      group.add(beamMesh);

      const anim = {
        chevrons,
        beacon: beamMesh,
        rotors: [],
        radar: null,
        railLights: [],
        bobbing: [],
        strobes: [],
        driveInZ: -11,
      };

      const id = heist.id;
      let signY = 12.5;
      let signZ = -6.5;

      if (id === 4) {
        // ===== HEIST 4: HIDDEN SUBWAY TUNNEL PORTAL =====
        anim.driveInZ = -14.5;
        signY = 11.4;
        signZ = -6.2;

        // Concrete arched portal face (thick extruded arch framing a wide 12m drive-in tunnel mouth!)
        const archShape = new THREE.Shape();
        archShape.moveTo(-9.6, 0);
        archShape.lineTo(9.6, 0);
        archShape.lineTo(9.6, 9.6);
        archShape.lineTo(-9.6, 9.6);
        archShape.closePath();
        const tunnelHole = new THREE.Path();
        tunnelHole.moveTo(-6.2, 0);
        tunnelHole.lineTo(-6.2, 3.8);
        tunnelHole.absarc(0, 3.8, 6.2, Math.PI, 0, true);
        tunnelHole.lineTo(6.2, 0);
        tunnelHole.closePath();
        archShape.holes.push(tunnelHole);

        const portalGeo = new THREE.ExtrudeGeometry(archShape, {
          depth: 2.2,
          bevelEnabled: true,
          bevelThickness: 0.22,
          bevelSize: 0.18,
          bevelSegments: 3,
          curveSegments: 18,
        });
        const portalMesh = new THREE.Mesh(portalGeo, concreteMat);
        portalMesh.position.set(0, 0, -8.8);
        group.add(portalMesh);

        // Deep HOLLOW underground arched tunnel vault + flanking retaining walls + overhead roof slab (100% drive-through!)
        const innerShellGeo = new THREE.CylinderGeometry(6.35, 6.35, 20.5, 20, 1, true, 0, Math.PI);
        innerShellGeo.rotateZ(Math.PI / 2);
        innerShellGeo.rotateY(Math.PI / 2);
        const innerShell = new THREE.Mesh(innerShellGeo, new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9, side: THREE.BackSide }));
        innerShell.position.set(0, 3.8, -19.0);
        group.add(innerShell);

        // Left & right hollow tunnel enclosure walls + top concrete deck above the arch (center x in [-6.2, 6.2] is 100% OPEN!)
        addPbrBox(group, 3.4, 10.2, 20.5, darkConcreteMat, -7.9, 5.1, -19.0);
        addPbrBox(group, 3.4, 10.2, 20.5, darkConcreteMat, 7.9, 5.1, -19.0);
        addPbrBox(group, 19.2, 1.4, 20.5, darkConcreteMat, 0, 10.6, -19.0);
        // Pitch-black back void wall far at the rear of the tunnel shaft (z = -29)
        addPbrBox(group, 13.5, 10.2, 0.8, pitchBlackMat, 0, 5.1, -29.2);
        // Dark underground tunnel roadway floor
        addPbrBox(group, 12.6, 0.25, 22, pbrMat(0x090d16, 0.3, 0.6), 0, 0.08, -18.5);

        // Curved concrete arch ribs & glowing emerald/amber tunnel ceiling strip lights marching deep inside!
        const ribGeo = new THREE.TorusGeometry(6.05, 0.32, 8, 20, Math.PI);
        for (let i = 0; i < 6; i++) {
          const tz = -9.6 - i * 3.4;
          const rib = new THREE.Mesh(ribGeo, concreteMat);
          rib.position.set(0, 3.8, tz);
          group.add(rib);
          // Overhead glowing tunnel lamp + side guide strips receding into darkness
          addPbrBox(group, 3.4, 0.26, 0.5, i % 2 === 0 ? greenGlowMat : amberGlowMat, 0, 9.3, tz);
          addPbrBox(group, 0.22, 0.26, 1.8, greenGlowMat, -5.85, 2.2, tz);
          addPbrBox(group, 0.22, 0.26, 1.8, greenGlowMat, 5.85, 2.2, tz);
        }

        // Weathered concrete angled wing walls + yellow/black hazard portal bumpers + overhead steel safety railing
        [-1, 1].forEach((s) => {
          addPbrBox(group, 1.6, 5.8, 5.2, concreteMat, s * 8.6, 2.9, -4.4);
          addPbrBox(group, 1.5, 2.8, 1.4, hazardMat, s * 6.9, 1.4, -6.5);
          addPbrBox(group, 0.35, 1.3, 0.35, steelMat, s * 8.4, 10.2, -7.0);
        });
        addPbrBox(group, 18.8, 0.25, 0.25, steelMat, 0, 10.7, -7.0);
        addPbrBox(group, 18.8, 0.25, 0.25, steelMat, 0, 10.1, -7.0);
        // Classic glowing green subway globe lanterns flanking the portal!
        [-7.6, 7.6].forEach((lx) => {
          addPart(group, new THREE.CylinderGeometry(0.14, 0.16, 4.4, 8), steelMat, lx, 2.2, -5.2);
          const globe = addPart(group, new THREE.SphereGeometry(0.55, 12, 10), greenGlowMat.clone(), lx, 4.6, -5.2);
          anim.strobes.push(globe);
        });
      } else if (id === 1) {
        // ===== HEIST 1: ALLEY GARAGE (OPEN ROLL-UP BAY DOOR + WORKSHOP) =====
        anim.driveInZ = -12;
        signY = 11.2;
        signZ = -6.8;

        // HOLLOW 3D Brick & Concrete Garage Bay (left wall, right wall, back wall, upper front header, roof — 100% drive-in!)
        addPbrBox(group, 3.8, 9.2, 16.5, brickMat, -7.6, 4.6, -15.5);
        addPbrBox(group, 3.8, 9.2, 16.5, brickMat, 7.6, 4.6, -15.5);
        addPbrBox(group, 19.0, 9.2, 1.0, brickMat, 0, 4.6, -23.5);
        addPbrBox(group, 11.6, 2.8, 1.0, brickMat, 0, 7.8, -7.5);
        addPbrBox(group, 19.6, 0.85, 17.2, darkConcreteMat, 0, 9.5, -15.5);
        addPbrBox(group, 11.6, 0.2, 16.0, darkConcreteMat, 0, 0.1, -15.5); // dark concrete garage interior floor
        // Half-raised corrugated steel roll-up garage door at top of bay!
        addPbrBox(group, 11.6, 1.6, 0.45, corrDoorMat, 0, 5.7, -7.1);
        addPbrBox(group, 12.2, 0.42, 0.65, greenGlowMat, 0, 6.75, -7.0); // neon green bay header!
        // Warm overhead garage work lamps inside the hollow bay
        [-3.2, 0, 3.2].forEach((lx) => {
          addPbrBox(group, 1.8, 0.24, 0.6, amberGlowMat, lx, 8.6, -12.5);
          addPbrBox(group, 1.8, 0.24, 0.6, amberGlowMat, lx, 8.6, -18.5);
        });
        // Hazard stripes threshold + stacked tires, red tool cabinet & oil drums flanking the bay!
        addPbrBox(group, 12.2, 0.14, 1.1, hazardMat, 0, 0.08, -7.0);
        [-7.6, 7.6].forEach((sx) => {
          addPbrBox(group, 2.6, 6.4, 0.8, concreteMat, sx, 3.2, -7.1);
          addPart(group, new THREE.CylinderGeometry(0.65, 0.65, 1.6, 12), pbrMat(0x2563eb, 0.4, 0.5), sx, 0.8, -5.8);
          addPart(group, new THREE.TorusGeometry(0.55, 0.22, 8, 14), pbrMat(0x11151d, 0.1, 0.88), sx * 0.82, 0.28, -5.2, Math.PI / 2);
          addPart(group, new THREE.TorusGeometry(0.55, 0.22, 8, 14), pbrMat(0x11151d, 0.1, 0.88), sx * 0.82, 0.72, -5.2, Math.PI / 2);
        });
        addPbrBox(group, 1.8, 2.2, 1.1, pbrMat(0xdc2626, 0.6, 0.3), -7.4, 1.1, -6.2); // red mechanic toolbox
      } else if (id === 2) {
        // ===== HEIST 2: RAIL YARD (TRAIN TRACKS, CROSSING GATES & FREIGHT LOCOMOTIVE + CAR RAMP) =====
        anim.driveInZ = -9.5;
        signY = 12.2;
        signZ = -9.5;

        // Gravel ballast bed + wooden sleepers + twin steel rails crossing east-west at z = -14
        addPbrBox(group, 26, 0.28, 7.5, pbrMat(0x3f3f46, 0.05, 0.95), 0, 0.14, -14.5);
        for (let tx = -12; tx <= 12; tx += 1.4) {
          addPbrBox(group, 0.42, 0.18, 4.6, woodMat, tx, 0.3, -14.5);
        }
        addPbrBox(group, 26, 0.24, 0.24, steelMat, 0, 0.46, -12.9);
        addPbrBox(group, 26, 0.24, 0.24, steelMat, 0, 0.46, -16.1);

        // 3D Diesel Freight Locomotive parked on the left side of the siding (x = -8.5)
        const loco = new THREE.Group();
        loco.position.set(-9.2, 0.6, -14.5);
        addPbrBox(loco, 11.5, 3.6, 3.9, pbrMat(0xb91c1c, 0.55, 0.35), 0, 2.3, 0);
        addPbrBox(loco, 11.6, 0.65, 4.0, pbrMat(0xfacc15, 0.4, 0.3), 0, 1.3, 0); // yellow rail stripe
        addPbrBox(loco, 3.6, 1.8, 3.8, pbrMat(0x1e293b, 0.6, 0.3), 3.4, 4.6, 0); // engineer cab
        addPbrBox(loco, 0.3, 1.1, 3.2, pbrMat(0x38bdf8, 0.9, 0.1, 0x0ea5e9, 1.2), 5.2, 4.7, 0); // cab windshield
        addPart(loco, new THREE.CylinderGeometry(0.45, 0.45, 0.3, 14), whiteGlowMat, 5.85, 3.2, 0, 0, 0, Math.PI / 2); // headlamp
        addPart(loco, new THREE.CylinderGeometry(0.28, 0.32, 1.2, 10), darkConcreteMat, -1.5, 4.6, 0); // exhaust stack
        group.add(loco);

        // Open Steel Car-Carrier Flatcar right in the center (x = 2.8) + Lowered Steel Loading Ramp!
        addPbrBox(group, 12.2, 0.75, 4.2, darkConcreteMat, 3.2, 1.2, -14.5);
        addPbrBox(group, 12.2, 2.2, 0.28, steelMat, 3.2, 2.5, -16.5); // back safety rail
        addPbrBox(group, 6.2, 0.28, 5.2, steelMat, 0, 0.68, -9.8, 0.24, 0, 0); // lowered drive-on vehicle ramp!
        addPbrBox(group, 6.4, 0.14, 0.85, hazardMat, 0, 0.12, -7.2);

        // Railroad Crossing Poles + Striped Gates + Alternating Flashing Red Warning Lights!
        [-7.2, 7.2].forEach((gx, idx) => {
          addPart(group, new THREE.CylinderGeometry(0.18, 0.22, 6.2, 8), steelMat, gx, 3.1, -6.5);
          addPbrBox(group, 2.6, 0.35, 0.2, pbrMat(0xf8fafc, 0.2, 0.4), gx, 5.4, -6.3, 0, 0, 0.55);
          addPbrBox(group, 2.6, 0.35, 0.2, pbrMat(0xf8fafc, 0.2, 0.4), gx, 5.4, -6.3, 0, 0, -0.55);
          const l1 = addPart(group, new THREE.SphereGeometry(0.42, 10, 8), redGlowMat.clone(), gx - 0.65, 4.4, -6.1);
          const l2 = addPart(group, new THREE.SphereGeometry(0.42, 10, 8), redGlowMat.clone(), gx + 0.65, 4.4, -6.1);
          anim.railLights.push({ l1, l2, offset: idx * Math.PI });
          // Raised crossing gate arm (open so you can drive through!)
          addPbrBox(group, 0.22, 4.8, 0.22, hazardMat, gx + (idx === 0 ? 0.5 : -0.5), 4.6, -6.4, 0, 0, idx === 0 ? -0.35 : 0.35);
        });
      } else if (id === 3) {
        // ===== HEIST 3: RIVER DOCKS (WATER BASIN, TIMBER PIER, CRANE, CONTAINERS & ESCAPE SPEEDBOAT) =====
        anim.driveInZ = -7.5;
        signY = 12.6;
        signZ = -9.5;

        // Shimmering dark-blue river water basin at north edge
        addPbrBox(group, 28, 0.16, 22, waterMat, 0, 0.08, -22.5);
        // Timber pier boardwalk & wooden pilings extending into water
        addPbrBox(group, 18.8, 0.6, 7.6, woodMat, 0, 0.34, -8.5);
        addPbrBox(group, 7.2, 0.55, 8.2, woodMat, 0, 0.32, -15.5); // central boat jetty
        [-8.2, -3.8, 3.8, 8.2].forEach((px) => {
          addPart(group, new THREE.CylinderGeometry(0.35, 0.38, 2.4, 10), woodMat, px, 0.9, -12.2);
          addPart(group, new THREE.CylinderGeometry(0.28, 0.32, 0.9, 10), steelMat, px, 0.95, -6.2); // mooring bollards
        });
        // Stacked Corrugated Shipping Containers (crimson, cobalt, gold)
        addPbrBox(group, 5.2, 3.2, 8.6, pbrMat(0xb91c1c, 0.5, 0.5), -8.2, 1.9, -11.2);
        addPbrBox(group, 5.2, 3.2, 8.6, pbrMat(0x1d4ed8, 0.5, 0.5), -8.2, 5.1, -11.2);
        addPbrBox(group, 5.2, 3.2, 8.6, pbrMat(0xd97706, 0.5, 0.5), 8.2, 1.9, -11.2);
        // Towering Yellow Harbor Cargo Crane
        addPbrBox(group, 1.1, 13.5, 1.1, pbrMat(0xfacc15, 0.5, 0.4), 8.4, 7.0, -15.5);
        addPbrBox(group, 13.5, 1.0, 1.0, pbrMat(0xfacc15, 0.5, 0.4), 2.5, 13.2, -15.5);
        addPart(group, new THREE.SphereGeometry(0.45, 10, 8), amberGlowMat, 8.4, 14.2, -15.5);

        // Sleek 3D Escape Speedboat bobbing in the river right alongside the pier!
        const boat = new THREE.Group();
        boat.position.set(0, 0.65, -22.5);
        addPbrBox(boat, 12.2, 1.35, 4.0, pbrMat(0xf8fafc, 0.6, 0.2), 0, 0.65, 0);
        addPbrBox(boat, 12.4, 0.42, 4.1, pbrMat(0x0284c7, 0.6, 0.2), 0, 0.95, 0);
        addPbrBox(boat, 4.2, 1.15, 3.1, pbrMat(0x081120, 0.9, 0.08), 0.8, 1.75, 0); // tinted speedboat windshield
        addPbrBox(boat, 2.8, 0.24, 3.4, greenGlowMat, -2.2, 1.4, 0); // glowing deck light
        addPart(boat, new THREE.ConeGeometry(2.0, 3.8, 4), pbrMat(0xf8fafc, 0.6, 0.2), 7.9, 0.65, 0, Math.PI / 4, 0, -Math.PI / 2);
        group.add(boat);
        anim.bobbing.push({ obj: boat, baseY: 0.65, speed: 2.2, amp: 0.22 });
      } else if (id === 5) {
        // ===== HEIST 5: OLD WAREHOUSE (SAWTOOTH FACTORY + OPEN LOADING BAY) =====
        anim.driveInZ = -12.5;
        signY = 13.4;
        signZ = -6.8;

        // HOLLOW 3D Corrugated Metal Warehouse (left/right/back walls, upper front fascia, roof — wide-open 12.4m bay!)
        addPbrBox(group, 3.6, 11.2, 18.5, corrMetalMat, -8.0, 5.6, -16.5);
        addPbrBox(group, 3.6, 11.2, 18.5, corrMetalMat, 8.0, 5.6, -16.5);
        addPbrBox(group, 19.6, 11.2, 1.0, corrMetalMat, 0, 5.6, -25.4);
        addPbrBox(group, 12.6, 3.8, 1.0, corrMetalMat, 0, 9.3, -7.5);
        addPbrBox(group, 19.6, 0.7, 18.5, darkConcreteMat, 0, 11.2, -16.5);
        addPbrBox(group, 12.6, 0.2, 18.0, darkConcreteMat, 0, 0.1, -16.5);
        // Sawtooth factory skylights along the roof + warm interior ceiling lights
        for (let i = 0; i < 3; i++) {
          addPbrBox(group, 19.4, 2.2, 4.2, corrMetalMat, 0, 12.4, -10.5 - i * 5.6, 0.35, 0, 0);
          addPbrBox(group, 17.8, 1.4, 0.25, amberGlowMat, 0, 12.5, -8.5 - i * 5.6);
          addPbrBox(group, 4.2, 0.24, 0.6, amberGlowMat, 0, 10.4, -11.5 - i * 4.8);
        }
        // Raised steel roll-up shutter at top of open bay
        addPbrBox(group, 12.6, 1.4, 0.45, corrDoorMat, 0, 6.7, -7.1);
        addPbrBox(group, 13.2, 0.42, 0.6, greenGlowMat, 0, 7.6, -7.0);
        // Steel I-beam pillars, wooden cargo crates & pallets flanking entrance
        [-7.8, 7.8].forEach((sx) => {
          addPbrBox(group, 1.0, 11.2, 1.0, steelMat, sx, 5.6, -7.2);
          addPbrBox(group, 2.2, 2.0, 2.2, woodMat, sx * 0.92, 1.0, -5.6);
          addPbrBox(group, 1.8, 1.6, 1.8, woodMat, sx * 0.92, 2.8, -5.7, 0, 0.25, 0);
          addPart(group, new THREE.CylinderGeometry(0.22, 0.22, 1.4, 8), hazardMat, sx * 0.78, 0.7, -4.6);
        });
        addPbrBox(group, 12.8, 0.14, 1.2, hazardMat, 0, 0.08, -7.0);
      } else if (id === 6) {
        // ===== HEIST 6: HARBOR FERRY (DRIVE-ON VEHICLE RAMP + MASSIVE DOUBLE-DECK FERRY) =====
        anim.driveInZ = -13.5;
        signY = 14.5;
        signZ = -9.5;

        // Shimmering harbor water basin
        addPbrBox(group, 30, 0.16, 24, waterMat, 0, 0.08, -22.5);
        // Lowered checkered steel vehicle boarding ramp bridging road to ferry car deck!
        addPbrBox(group, 10.6, 0.36, 7.4, steelMat, 0, 0.55, -8.5, 0.1, 0, 0);
        addPbrBox(group, 10.8, 0.15, 0.9, hazardMat, 0, 0.14, -4.9);
        [-5.1, 5.1].forEach((rx) => {
          addPbrBox(group, 0.24, 1.2, 7.4, greenGlowMat, rx, 1.15, -8.5);
        });

        // Massive 3D Double-Deck Harbor Ferry bobbing gently in the harbor!
        const ferry = new THREE.Group();
        ferry.position.set(0, 0.4, -21.5);
        // HOLLOW Open Drive-On Car Deck on the Double-Deck Harbor Ferry!
        addPbrBox(ferry, 16.5, 0.85, 18.0, pbrMat(0x0369a1, 0.55, 0.3), 0, 0.25, 0); // lower hull & steel car deck floor
        addPbrBox(ferry, 3.1, 4.9, 18.0, pbrMat(0x0369a1, 0.55, 0.3), -6.7, 3.1, 0); // left hull side wall
        addPbrBox(ferry, 3.1, 4.9, 18.0, pbrMat(0x0369a1, 0.55, 0.3), 6.7, 3.1, 0);  // right hull side wall
        addPbrBox(ferry, 16.5, 4.9, 1.0, pbrMat(0x0369a1, 0.55, 0.3), 0, 3.1, -8.6); // rear hull bulkhead
        addPbrBox(ferry, 16.8, 0.75, 18.2, pbrMat(0xf8fafc, 0.5, 0.25), 0, 5.5, 0);  // upper deck ceiling slab
        addPbrBox(ferry, 10.6, 0.35, 0.5, greenGlowMat, 0, 5.7, 9.1);
        // Interior ceiling lights inside the open ferry car deck
        [-4, 0, 4].forEach((fz) => {
          addPbrBox(ferry, 4.4, 0.22, 0.5, whiteGlowMat, 0, 5.0, fz);
        });
        // Upper white passenger cabin deck + glowing cabin window bands
        addPbrBox(ferry, 15.8, 3.4, 16.2, pbrMat(0xf8fafc, 0.45, 0.25), 0, 7.3, -0.5);
        addPbrBox(ferry, 16.0, 1.1, 14.2, amberGlowMat, 0, 7.5, -0.5);
        // Elevated Glass Wheelhouse Bridge + Twin Red/White Smokestacks!
        addPbrBox(ferry, 9.2, 2.6, 5.4, pbrMat(0xf8fafc, 0.5, 0.25), 0, 10.2, 2.2);
        addPbrBox(ferry, 8.6, 1.3, 5.6, pbrMat(0x0ea5e9, 0.9, 0.08, 0x38bdf8, 1.2), 0, 10.4, 2.2);
        [-3.4, 3.4].forEach((fx) => {
          addPart(ferry, new THREE.CylinderGeometry(0.95, 1.1, 3.6, 12), pbrMat(0xdc2626, 0.45, 0.35), fx, 10.6, -4.5);
          addPart(ferry, new THREE.CylinderGeometry(1.0, 1.0, 0.65, 12), pbrMat(0x0f172a, 0.4, 0.4), fx, 12.2, -4.5);
        });
        group.add(ferry);
        anim.bobbing.push({ obj: ferry, baseY: 0.4, speed: 1.4, amp: 0.16 });
      } else if (id === 7) {
        // ===== HEIST 7: AIRSTRIP HANGAR (CURVED QUONSET HANGAR + GETAWAY PRIVATE JET!) =====
        anim.driveInZ = -10.5;
        signY = 13.6;
        signZ = -7.2;

        // Curved Quonset-Arch Steel Aircraft Hangar!
        const hangarRoofGeo = new THREE.CylinderGeometry(9.6, 9.6, 22.5, 20, 1, false, 0, Math.PI);
        hangarRoofGeo.rotateZ(Math.PI / 2);
        hangarRoofGeo.rotateY(Math.PI / 2);
        const hangarRoof = new THREE.Mesh(hangarRoofGeo, corrMetalMat);
        hangarRoof.position.set(0, 2.2, -19.0);
        group.add(hangarRoof);
        // Side walls + back wall + dark hangar interior floor
        addPbrBox(group, 1.0, 2.4, 22.5, concreteMat, -9.2, 1.2, -19.0);
        addPbrBox(group, 1.0, 2.4, 22.5, concreteMat, 9.2, 1.2, -19.0);
        addPbrBox(group, 18.6, 11.4, 1.0, darkConcreteMat, 0, 5.7, -30.0);
        // Parted giant sliding steel hangar doors on left & right!
        addPbrBox(group, 4.2, 8.8, 0.65, corrDoorMat, -7.8, 4.4, -7.7);
        addPbrBox(group, 4.2, 8.8, 0.65, corrDoorMat, 7.8, 4.4, -7.7);
        addPbrBox(group, 12.2, 0.42, 0.55, greenGlowMat, 0, 9.8, -7.6);
        // Glowing blue/green runway taxiway edge lights leading into the hangar!
        for (let i = 0; i < 4; i++) {
          const lz = -1.2 - i * 2.4;
          [-5.6, 5.6].forEach((lx) => {
            const rl = addPart(group, new THREE.SphereGeometry(0.35, 8, 8), pbrMat(0x38bdf8, 0.1, 0.1, 0x0ea5e9, 3.0), lx, 0.35, lz);
            anim.strobes.push(rl);
          });
        }
        // Sleek 3D Twin-Engine Getaway Private Jet parked inside the open hangar ready for boarding!
        const jet = new THREE.Group();
        jet.position.set(2.4, 2.1, -21.8);
        jet.rotation.y = -0.22;
        addPart(jet, new THREE.CylinderGeometry(1.15, 1.05, 13.5, 16), pbrMat(0xf8fafc, 0.72, 0.18), 0, 0.4, 0, Math.PI / 2); // fuselage
        addPart(jet, new THREE.ConeGeometry(1.15, 3.2, 16), pbrMat(0xf8fafc, 0.72, 0.18), 0, 0.4, 8.3, Math.PI / 2); // pointed nose
        addPbrBox(jet, 14.5, 0.22, 3.2, pbrMat(0xe2e8f0, 0.75, 0.2), 0, -0.1, -0.5); // swept wings
        addPbrBox(jet, 0.28, 3.6, 2.6, pbrMat(0xdc2626, 0.6, 0.25), 0, 2.4, -5.8); // vertical T-tail fin
        addPbrBox(jet, 5.2, 0.22, 1.4, pbrMat(0xf8fafc, 0.7, 0.2), 0, 4.1, -6.2); // horizontal tailplane
        [-2.2, 2.2].forEach((ex) => {
          addPart(jet, new THREE.CylinderGeometry(0.55, 0.52, 2.6, 12), steelMat, ex, 0.5, -4.2, Math.PI / 2); // twin jet engines
        });
        addPbrBox(jet, 1.5, 0.55, 1.4, pbrMat(0x0ea5e9, 0.9, 0.08, 0x38bdf8, 1.6), 0, 0.85, 6.4); // cockpit glass
        group.add(jet);
      } else {
        // ===== HEIST 8: SECRET HELIPAD (OCTAGONAL H-PAD + SPINNING ESCAPE HELICOPTER + RADAR) =====
        anim.driveInZ = -6.5;
        signY = 12.6;
        signZ = -10.5;

        // Elevated octagonal tactical extraction pad with crisp "H" texture!
        const padMat = new THREE.MeshStandardMaterial({ map: helipadTex, roughness: 0.55, metalness: 0.25 });
        const padCyl = new THREE.Mesh(
          new THREE.CylinderGeometry(9.2, 9.8, 0.55, 8),
          [darkConcreteMat, padMat, darkConcreteMat]
        );
        padCyl.position.set(0, 0.28, -11.5);
        group.add(padCyl);
        // Sloped concrete vehicle ramp up onto the helipad
        addPbrBox(group, 8.2, 0.3, 3.6, concreteMat, 0, 0.2, -1.8, 0.14, 0, 0);

        // 8 Pulsing Emerald Perimeter Strobe Beacons around the pad!
        for (let i = 0; i < 8; i++) {
          const ang = (i * Math.PI * 2) / 8;
          const bx = Math.cos(ang) * 9.0;
          const bz = -11.5 + Math.sin(ang) * 9.0;
          const st = addPart(group, new THREE.SphereGeometry(0.42, 10, 8), greenGlowMat.clone(), bx, 0.85, bz);
          anim.strobes.push(st);
        }

        // Fortified tactical blast barriers + spinning radar dish tower on back edge
        [-6.5, 6.5].forEach((bx) => {
          addPbrBox(group, 4.2, 1.6, 1.2, concreteMat, bx, 0.8, -20.8);
          addPbrBox(group, 4.0, 0.26, 1.24, hazardMat, bx, 1.45, -20.8);
        });
        addPart(group, new THREE.CylinderGeometry(0.32, 0.45, 7.2, 10), steelMat, 8.4, 3.6, -18.5);
        const radarGroup = new THREE.Group();
        radarGroup.position.set(8.4, 7.5, -18.5);
        addPbrBox(radarGroup, 3.8, 1.1, 0.32, pbrMat(0xe2e8f0, 0.8, 0.25), 0, 0, 0);
        addPart(radarGroup, new THREE.SphereGeometry(0.28, 8, 8), redGlowMat, 0, 0.8, 0);
        group.add(radarGroup);
        anim.radar = radarGroup;

        // 3D Tactical Extraction Helicopter idling right on the pad with spinning main & tail rotors!
        const heli = new THREE.Group();
        heli.position.set(0, 1.45, -13.5);
        heli.rotation.y = 0.45;
        addRoundedBox(heli, 6.8, 2.3, 2.8, pbrMat(0x0f172a, 0.65, 0.26), 0, 0.9, 0, 0.45, 0.22); // rounded fuselage
        addRoundedBox(heli, 2.4, 1.4, 2.4, pbrMat(0x38bdf8, 0.92, 0.08, 0x0ea5e9, 1.5), 2.3, 1.1, 0, 0.3, 0.14); // cockpit canopy
        addPbrBox(heli, 6.8, 0.72, 0.68, pbrMat(0x1e293b, 0.65, 0.3), -6.2, 1.15, 0); // tail boom
        addPbrBox(heli, 0.9, 2.3, 0.32, pbrMat(0x4ade80, 0.3, 0.3, 0x22c55e, 1.4), -9.3, 1.75, 0); // green extraction tail fin
        // Landing skids
        [-1.35, 1.35].forEach((sz) => {
          addPart(heli, new THREE.CylinderGeometry(0.12, 0.12, 6.6, 8), steelMat, 0.2, -0.7, sz, 0, 0, Math.PI / 2);
          addPart(heli, new THREE.CylinderGeometry(0.1, 0.1, 1.2, 8), steelMat, 1.6, -0.1, sz);
          addPart(heli, new THREE.CylinderGeometry(0.1, 0.1, 1.2, 8), steelMat, -1.4, -0.1, sz);
        });
        // Spinning Main Rotor + Tail Rotor!
        const mainRotor = new THREE.Group();
        mainRotor.position.set(0, 2.45, 0);
        addPbrBox(mainRotor, 14.5, 0.1, 0.45, pbrMat(0xe2e8f0, 0.8, 0.2), 0, 0, 0);
        addPbrBox(mainRotor, 0.45, 0.1, 14.5, pbrMat(0xe2e8f0, 0.8, 0.2), 0, 0, 0);
        heli.add(mainRotor);
        anim.rotors.push({ obj: mainRotor, axis: 'y', speed: 15 });

        const tailRotor = new THREE.Group();
        tailRotor.position.set(-9.3, 1.9, 0.38);
        addPbrBox(tailRotor, 0.16, 2.2, 0.1, pbrMat(0xfacc15, 0.6, 0.3), 0, 0, 0);
        addPbrBox(tailRotor, 2.2, 0.16, 0.1, pbrMat(0xfacc15, 0.6, 0.3), 0, 0, 0);
        heli.add(tailRotor);
        anim.rotors.push({ obj: tailRotor, axis: 'z', speed: 22 });
        group.add(heli);
      }

      // Crisp illuminated destination marquee sign mounted right above the entrance!
      const shSignTex = createSignTexture(heist.destination.toUpperCase(), 'ESCAPE POINT — DRIVE IN!', '#052e16', '#4ade80', '#4ade80');
      const shSign = new THREE.Mesh(
        new THREE.PlaneGeometry(14.5, 4.4),
        new THREE.MeshBasicMaterial({ map: shSignTex, side: THREE.DoubleSide })
      );
      shSign.position.set(0, signY, signZ);
      group.add(shSign);
      anim.sign = shSign;

      group.userData = anim;
      return group;
    }

    function animateSafehouse(shGroup, time, dt) {
      if (!shGroup || !shGroup.userData) return;
      const d = shGroup.userData;
      // Sequential emerald wave on the 3 drive-in asphalt chevrons!
      if (d.chevrons) {
        d.chevrons.forEach((cm, i) => {
          const pulse = 0.5 + 0.5 * Math.sin(time * 7.5 - i * 1.4);
          cm.material.emissiveIntensity = 1.2 + pulse * 2.8;
        });
      }
      if (d.beacon && d.beacon.material && d.beacon.material.uniforms) {
        d.beacon.material.uniforms.uOpacity.value = 0.24 + Math.sin(time * 4.5) * 0.08;
      }
      if (d.rotors) {
        d.rotors.forEach((r) => { r.obj.rotation[r.axis] += dt * r.speed; });
      }
      if (d.radar) {
        d.radar.rotation.y += dt * 2.4;
      }
      if (d.railLights) {
        d.railLights.forEach((rl) => {
          const flash = Math.sin(time * 9 + rl.offset) > 0;
          rl.l1.material.emissiveIntensity = flash ? 4.2 : 0.2;
          rl.l2.material.emissiveIntensity = flash ? 0.2 : 4.2;
        });
      }
      if (d.bobbing) {
        d.bobbing.forEach((b) => {
          b.obj.position.y = b.baseY + Math.sin(time * b.speed) * b.amp;
          b.obj.rotation.z = Math.sin(time * b.speed * 0.7) * 0.025;
        });
      }
      if (d.strobes) {
        d.strobes.forEach((st, i) => {
          st.material.emissiveIntensity = 1.4 + 2.4 * (0.5 + 0.5 * Math.sin(time * 6 + i * 0.9));
        });
      }
    }

    // ================= 5. REAL-TIME PLANAR REFLECTION SYSTEM =================
    const reflectCamera = new THREE.PerspectiveCamera(62, W / H, 0.5, 380);
    const reflectMatrix = new THREE.Matrix4();
    let reflectionRT = new THREE.WebGLRenderTarget(Math.max(200, Math.floor(W * 0.38)), Math.max(200, Math.floor(H * 0.38)), {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });

    let planarReflectMesh = null;
    let planarReflectMat = null;

    function createPlanarReflectionOverlay(width, depth, centerX, centerZ, puddleRoughnessTex, tileCols, tileRows, strength = 1.0) {
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uReflectTex: { value: reflectionRT.texture },
          uReflectMatrix: { value: reflectMatrix },
          uRoughnessTex: { value: puddleRoughnessTex },
          uRepeat: { value: new THREE.Vector2(tileCols, tileRows) },
          uTime: { value: 0 },
          uCamPos: { value: new THREE.Vector3() },
          uStrength: { value: strength },
        },
        vertexShader: `
          uniform mat4 uReflectMatrix;
          varying vec4 vReflCoord;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vReflCoord = uReflectMatrix * wp;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform sampler2D uReflectTex;
          uniform sampler2D uRoughnessTex;
          uniform vec2 uRepeat;
          uniform float uTime;
          uniform vec3 uCamPos;
          uniform float uStrength;
          varying vec4 vReflCoord;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            if (uStrength <= 0.01) discard;
            vec2 uv = (vReflCoord.xy / max(0.0001, vReflCoord.w)) * 0.5 + 0.5;
            if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;

            float rough = texture2D(uRoughnessTex, vUv * uRepeat).r;
            float wetness = clamp(1.0 - rough * 1.15, 0.0, 1.0);
            float puddleBoost = smoothstep(0.15, 0.85, wetness);

            float rippleX = sin(vWorldPos.x * 1.4 + uTime * 5.2) * cos(vWorldPos.z * 1.1 - uTime * 3.8);
            float rippleY = cos(vWorldPos.z * 1.5 + uTime * 4.7) * sin(vWorldPos.x * 1.2 + uTime * 3.2);
            vec2 distUV = clamp(uv + vec2(rippleX, rippleY) * 0.0045 * uStrength, 0.002, 0.998);

            vec3 refl = texture2D(uReflectTex, distUV).rgb;

            vec3 viewDir = normalize(uCamPos - vWorldPos);
            float fresnel = pow(1.0 - clamp(viewDir.y, 0.0, 1.0), 2.6);
            float alpha = clamp((0.12 + puddleBoost * 0.44) * (0.45 + fresnel * 0.85) * uStrength, 0.0, 0.62);

            gl_FragColor = vec4(refl, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
      });

      const geo = new THREE.PlaneGeometry(width, depth);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(centerX, 0.024, centerZ);
      planarReflectMesh = mesh;
      planarReflectMat = mat;
      return mesh;
    }

    // ================= 6. MULTI-WEATHER 3D PARTICLE SYSTEM (RAIN / DRIZZLE / STORM / SNOW / CLEAR) =================
    const RAIN_COUNT = 1600;
    const rainPositions = new Float32Array(RAIN_COUNT * 6);
    const rainSpeeds = new Float32Array(RAIN_COUNT);
    const snowPositions = new Float32Array(RAIN_COUNT * 3);
    const snowPhases = new Float32Array(RAIN_COUNT);
    for (let i = 0; i < RAIN_COUNT; i++) {
      const rx = (Math.random() - 0.5) * 95;
      const ry = Math.random() * 44;
      const rz = (Math.random() - 0.5) * 95;
      rainSpeeds[i] = 44 + Math.random() * 24;
      const idx = i * 6;
      rainPositions[idx] = rx; rainPositions[idx + 1] = ry; rainPositions[idx + 2] = rz;
      rainPositions[idx + 3] = rx - 0.25; rainPositions[idx + 4] = ry + 1.8; rainPositions[idx + 5] = rz - 0.25;
      snowPositions[i * 3] = rx; snowPositions[i * 3 + 1] = ry; snowPositions[i * 3 + 2] = rz;
      snowPhases[i] = Math.random() * Math.PI * 2;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xcbe4ff,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.frustumCulled = false;
    scene.add(rainLines);

    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0xf8fafc,
      size: 0.45,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    snowPoints.frustumCulled = false;
    snowPoints.visible = false;
    scene.add(snowPoints);

    let weatherMode = 'rain';
    function setWeather(mode, colorHex) {
      weatherMode = mode || 'rain';
      if (colorHex) rainMat.color.setHex(colorHex);
      else rainMat.color.setHex(0xcbe4ff);
      rainMat.opacity = weatherMode === 'storm' ? 0.5 : weatherMode === 'drizzle' ? 0.22 : 0.36;
      rainLines.visible = weatherMode === 'rain' || weatherMode === 'drizzle' || weatherMode === 'storm';
      snowPoints.visible = weatherMode === 'snow';
    }

    function updateRain(dt, anchorX, anchorZ, velX, velZ) {
      if (weatherMode === 'clear') {
        rainLines.visible = false;
        snowPoints.visible = false;
        return;
      }
      const halfSpan = 48;
      if (weatherMode === 'snow') {
        rainLines.visible = false;
        snowPoints.visible = true;
        const arr = snowGeo.attributes.position.array;
        for (let i = 0; i < RAIN_COUNT; i++) {
          const idx = i * 3;
          snowPhases[i] += dt * 2.2;
          let x = arr[idx] + Math.sin(snowPhases[i]) * dt * 2.8 - velX * 0.008 * dt;
          let y = arr[idx + 1] - (7.5 + (i % 5) * 1.1) * dt;
          let z = arr[idx + 2] + Math.cos(snowPhases[i] * 0.8) * dt * 2.4 - velZ * 0.008 * dt;
          if (y < 0) {
            y = 38 + Math.random() * 10;
            x = anchorX + (Math.random() - 0.5) * halfSpan * 2;
            z = anchorZ + (Math.random() - 0.5) * halfSpan * 2;
          }
          if (x - anchorX > halfSpan) x -= halfSpan * 2;
          if (x - anchorX < -halfSpan) x += halfSpan * 2;
          if (z - anchorZ > halfSpan) z -= halfSpan * 2;
          if (z - anchorZ < -halfSpan) z += halfSpan * 2;
          arr[idx] = x; arr[idx + 1] = y; arr[idx + 2] = z;
        }
        snowGeo.attributes.position.needsUpdate = true;
        return;
      }

      snowPoints.visible = false;
      rainLines.visible = true;
      const arr = rainGeo.attributes.position.array;
      const spdMult = weatherMode === 'storm' ? 1.35 : weatherMode === 'drizzle' ? 0.72 : 1.0;
      const windX = -velX * 0.015 - (weatherMode === 'storm' ? 1.1 : 0.35);
      const windZ = -velZ * 0.015 - 0.35;

      for (let i = 0; i < RAIN_COUNT; i++) {
        const idx = i * 6;
        let x = arr[idx] + windX * dt * 5;
        let y = arr[idx + 1] - rainSpeeds[i] * spdMult * dt;
        let z = arr[idx + 2] + windZ * dt * 5;

        if (y < 0) {
          y = 38 + Math.random() * 10;
          x = anchorX + (Math.random() - 0.5) * halfSpan * 2;
          z = anchorZ + (Math.random() - 0.5) * halfSpan * 2;
        }
        if (x - anchorX > halfSpan) x -= halfSpan * 2;
        if (x - anchorX < -halfSpan) x += halfSpan * 2;
        if (z - anchorZ > halfSpan) z -= halfSpan * 2;
        if (z - anchorZ < -halfSpan) z += halfSpan * 2;

        arr[idx] = x;
        arr[idx + 1] = y;
        arr[idx + 2] = z;
        arr[idx + 3] = x - windX * 0.45;
        arr[idx + 4] = y + (weatherMode === 'storm' ? 2.6 : 2.0);
        arr[idx + 5] = z - windZ * 0.45;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // ================= 7. MULTI-PASS POST-PROCESSING: EMISSIVE BLOOM + COLOR GRADING =================
    const initDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let sceneRT = new THREE.WebGLRenderTarget(Math.max(256, Math.floor(W * initDpr)), Math.max(256, Math.floor(H * initDpr)), {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
    let bloomRT1 = new THREE.WebGLRenderTarget(Math.max(128, Math.floor(W / 3)), Math.max(128, Math.floor(H / 3)), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    let bloomRT2 = new THREE.WebGLRenderTarget(Math.max(128, Math.floor(W / 3)), Math.max(128, Math.floor(H / 3)), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

    const postScene = new THREE.Scene();
    const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);

    const commonVS = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `;

    // Pass A: Bright-Pass Emissive Bloom Extraction
    const brightMat = new THREE.ShaderMaterial({
      uniforms: {
        uTex: { value: null },
        uThreshold: { value: 0.66 },
      },
      vertexShader: commonVS,
      fragmentShader: `
        uniform sampler2D uTex;
        uniform float uThreshold;
        varying vec2 vUv;
        void main() {
          vec3 c = texture2D(uTex, vUv).rgb;
          float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
          float soft = smoothstep(uThreshold - 0.12, uThreshold + 0.22, lum);
          gl_FragColor = vec4(c * soft * 1.45, 1.0);
        }
      `,
    });

    // Pass B/C: Separable 9-tap Gaussian Bloom Blur
    const blurMat = new THREE.ShaderMaterial({
      uniforms: {
        uTex: { value: null },
        uDir: { value: new THREE.Vector2(1 / 400, 0) },
      },
      vertexShader: commonVS,
      fragmentShader: `
        uniform sampler2D uTex;
        uniform vec2 uDir;
        varying vec2 vUv;
        void main() {
          vec3 sum = texture2D(uTex, vUv).rgb * 0.227027;
          sum += texture2D(uTex, vUv + uDir * 1.384615).rgb * 0.316216;
          sum += texture2D(uTex, vUv - uDir * 1.384615).rgb * 0.316216;
          sum += texture2D(uTex, vUv + uDir * 3.230769).rgb * 0.070270;
          sum += texture2D(uTex, vUv - uDir * 3.230769).rgb * 0.070270;
          gl_FragColor = vec4(sum, 1.0);
        }
      `,
    });

    // Pass D: Final Composite — Additive Emissive Bloom + ACES Filmic Tone Mapping + Color Grading!
    const compositeMat = new THREE.ShaderMaterial({
      uniforms: {
        uSceneTex: { value: null },
        uBloomTex: { value: null },
        uBloomIntensity: { value: 0.85 },
        uShadowTint: { value: new THREE.Color(0x0b1a36) },
        uHighlightTint: { value: new THREE.Color(0xffe6b8) },
        uSaturation: { value: 1.18 },
        uContrast: { value: 1.08 },
      },
      vertexShader: commonVS,
      fragmentShader: `
        uniform sampler2D uSceneTex;
        uniform sampler2D uBloomTex;
        uniform float uBloomIntensity;
        uniform vec3 uShadowTint;
        uniform vec3 uHighlightTint;
        uniform float uSaturation;
        uniform float uContrast;
        varying vec2 vUv;

        // ACES Filmic Tone Mapping curve
        vec3 acesFilm(vec3 x) {
          float a = 2.51;
          float b = 0.03;
          float c = 2.43;
          float d = 0.59;
          float e = 0.14;
          return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
        }

        void main() {
          vec2 center = vec2(0.5, 0.54);
          float edgeDist = length(vUv - center);

          // 1. Sharp scene sample + Emissive Bloom composite
          vec3 col = texture2D(uSceneTex, vUv).rgb;
          vec3 bloom = texture2D(uBloomTex, vUv).rgb;
          col += bloom * uBloomIntensity;

          // 2. ACES Filmic Tone Mapping
          col = acesFilm(col * 1.12);

          // 3. Cinematic Split-Tone Color Grading (cool midnight shadows, warm golden highlights)
          float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
          col = mix(col, col * (uShadowTint * 2.1 + 0.55), (1.0 - smoothstep(0.0, 0.45, luma)) * 0.26);
          col = mix(col, col * (uHighlightTint * 0.45 + 0.72), smoothstep(0.45, 1.0, luma) * 0.24);

          // Vibrance / Saturation & S-Curve Contrast
          vec3 gray = vec3(dot(col, vec3(0.299, 0.587, 0.114)));
          col = mix(gray, col, uSaturation);
          col = (col - 0.5) * uContrast + 0.5;

          // Subtle cinematic lens vignette
          float vig = 1.0 - smoothstep(0.55, 1.15, edgeDist * 1.25) * 0.28;
          col *= vig;

          gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        }
      `,
    });

    const postQuad = new THREE.Mesh(quadGeo, compositeMat);
    postScene.add(postQuad);

    function setColorGradeForHeist(heist) {
      const ct = heist.cityType || 'midtown';
      setCityEnvironment(ct);
      if (ct === 'suburbs') {
        // Crisp bright sunny daylight!
        brightMat.uniforms.uThreshold.value = 0.84;
        compositeMat.uniforms.uBloomIntensity.value = 0.38;
        compositeMat.uniforms.uShadowTint.value.setHex(0x3b82f6);
        compositeMat.uniforms.uHighlightTint.value.setHex(0xfff7ed);
        compositeMat.uniforms.uSaturation.value = 1.14;
      } else if (ct === 'sunset') {
        // Warm golden-hour desert resort sunset!
        brightMat.uniforms.uThreshold.value = 0.72;
        compositeMat.uniforms.uBloomIntensity.value = 0.65;
        compositeMat.uniforms.uShadowTint.value.setHex(0x581c87);
        compositeMat.uniforms.uHighlightTint.value.setHex(0xfdba74);
        compositeMat.uniforms.uSaturation.value = 1.24;
      } else if (ct === 'industrial') {
        // Gritty amber Rustbelt industrial twilight
        brightMat.uniforms.uThreshold.value = 0.68;
        compositeMat.uniforms.uBloomIntensity.value = 0.72;
        compositeMat.uniforms.uShadowTint.value.setHex(0x292524);
        compositeMat.uniforms.uHighlightTint.value.setHex(0xfcd34d);
        compositeMat.uniforms.uSaturation.value = 1.08;
      } else if (ct === 'cyber') {
        // Electric Neo-Tokyo neon magenta/cyan overdrive!
        brightMat.uniforms.uThreshold.value = 0.58;
        compositeMat.uniforms.uBloomIntensity.value = 0.98;
        compositeMat.uniforms.uShadowTint.value.setHex(0x2e1065);
        compositeMat.uniforms.uHighlightTint.value.setHex(0xf0abfc);
        compositeMat.uniforms.uSaturation.value = 1.3;
      } else if (ct === 'europe') {
        // Romantic moonlit European coastal marble & amber
        brightMat.uniforms.uThreshold.value = 0.68;
        compositeMat.uniforms.uBloomIntensity.value = 0.72;
        compositeMat.uniforms.uShadowTint.value.setHex(0x164e63);
        compositeMat.uniforms.uHighlightTint.value.setHex(0xfef08a);
        compositeMat.uniforms.uSaturation.value = 1.15;
      } else if (ct === 'winter') {
        // Crisp frosty Alpine ice-blue & snow highlight grade!
        brightMat.uniforms.uThreshold.value = 0.74;
        compositeMat.uniforms.uBloomIntensity.value = 0.68;
        compositeMat.uniforms.uShadowTint.value.setHex(0x0c4a6e);
        compositeMat.uniforms.uHighlightTint.value.setHex(0xe0f2fe);
        compositeMat.uniforms.uSaturation.value = 1.12;
      } else if (ct === 'citadel') {
        // Dramatic high-stakes crimson & gold federal storm!
        brightMat.uniforms.uThreshold.value = 0.62;
        compositeMat.uniforms.uBloomIntensity.value = 0.92;
        compositeMat.uniforms.uShadowTint.value.setHex(0x2b0a18);
        compositeMat.uniforms.uHighlightTint.value.setHex(0xfde047);
        compositeMat.uniforms.uSaturation.value = 1.24;
      } else {
        // Moody wet-asphalt neo-noir teal & amber Midtown
        brightMat.uniforms.uThreshold.value = 0.66;
        compositeMat.uniforms.uBloomIntensity.value = 0.84;
        compositeMat.uniforms.uShadowTint.value.setHex(0x0c2240);
        compositeMat.uniforms.uHighlightTint.value.setHex(0xffdfa6);
        compositeMat.uniforms.uSaturation.value = 1.16;
      }
    }

    function onResize(newW, newH) {
      W = newW; H = newH;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rw = Math.max(256, Math.floor(W * dpr));
      const rh = Math.max(256, Math.floor(H * dpr));
      sceneRT.setSize(rw, rh);
      bloomRT1.setSize(Math.max(128, Math.floor(W * 0.32)), Math.max(128, Math.floor(H * 0.32)));
      bloomRT2.setSize(Math.max(128, Math.floor(W * 0.32)), Math.max(128, Math.floor(H * 0.32)));
      reflectionRT.setSize(Math.max(200, Math.floor(W * 0.38)), Math.max(200, Math.floor(H * 0.38)));
    }

    // ================= 8. FULL RENDER PIPELINE (PLANAR REFLECTION -> SCENE -> BLOOM -> COLOR GRADE) =================
    function renderFrame({ time, camLookTarget, groundObjectsToHide }) {
      if (!ultraMode) {
        if (planarReflectMesh) planarReflectMesh.visible = false;
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
        return;
      }

      // STEP 1: Real-Time Planar Reflection Pass (skip completely on dry daytime roads for instant 2x FPS!)
      const reflStrength = planarReflectMat ? planarReflectMat.uniforms.uStrength.value : 0;
      if (planarReflectMesh && planarReflectMat && reflStrength > 0.16) {
        planarReflectMesh.visible = false;
        if (groundObjectsToHide) groundObjectsToHide.forEach((o) => { if (o) o.visible = false; });
        const prevRainVis = rainLines.visible;
        const prevSnowVis = snowPoints.visible;
        rainLines.visible = false;
        snowPoints.visible = false;

        reflectCamera.fov = camera.fov;
        reflectCamera.aspect = camera.aspect;
        reflectCamera.near = camera.near;
        reflectCamera.far = Math.min(camera.far, 220);
        reflectCamera.updateProjectionMatrix();
        reflectCamera.position.set(camera.position.x, -camera.position.y, camera.position.z);
        reflectCamera.up.set(0, 1, 0);
        reflectCamera.lookAt(camLookTarget.x, -camLookTarget.y, camLookTarget.z);
        reflectCamera.updateMatrixWorld();

        reflectMatrix.multiplyMatrices(reflectCamera.projectionMatrix, reflectCamera.matrixWorldInverse);

        renderer.setRenderTarget(reflectionRT);
        renderer.clear();
        renderer.render(scene, reflectCamera);

        if (groundObjectsToHide) groundObjectsToHide.forEach((o) => { if (o) o.visible = true; });
        rainLines.visible = prevRainVis;
        snowPoints.visible = prevSnowVis;
        planarReflectMesh.visible = true;

        planarReflectMat.uniforms.uTime.value = time;
        planarReflectMat.uniforms.uCamPos.value.copy(camera.position);
      } else if (planarReflectMesh) {
        planarReflectMesh.visible = false;
      }

      // STEP 2: Main 3D Scene Pass -> sceneRT
      renderer.setRenderTarget(sceneRT);
      renderer.clear();
      renderer.render(scene, camera);

      // STEP 3: Emissive Bloom Bright-Pass -> bloomRT1
      brightMat.uniforms.uTex.value = sceneRT.texture;
      postQuad.material = brightMat;
      renderer.setRenderTarget(bloomRT1);
      renderer.render(postScene, postCamera);

      // STEP 4: Separable Gaussian Blur H & V (2 iterations for silky wide bloom!)
      const bx = 1.6 / bloomRT1.width;
      const by = 1.6 / bloomRT1.height;
      for (let pass = 0; pass < 2; pass++) {
        blurMat.uniforms.uTex.value = bloomRT1.texture;
        blurMat.uniforms.uDir.value.set(bx * (pass + 1), 0);
        postQuad.material = blurMat;
        renderer.setRenderTarget(bloomRT2);
        renderer.render(postScene, postCamera);

        blurMat.uniforms.uTex.value = bloomRT2.texture;
        blurMat.uniforms.uDir.value.set(0, by * (pass + 1));
        renderer.setRenderTarget(bloomRT1);
        renderer.render(postScene, postCamera);
      }

      // STEP 5: Final Screen Composite (Bloom + ACES Tone Mapping + Color Grading)
      compositeMat.uniforms.uSceneTex.value = sceneRT.texture;
      compositeMat.uniforms.uBloomTex.value = bloomRT1.texture;
      postQuad.material = compositeMat;

      renderer.setRenderTarget(null);
      renderer.render(postScene, postCamera);
    }

    function toggleUltraMode() {
      ultraMode = !ultraMode;
      return ultraMode;
    }

    // ================= 9. LIVE 3D GARAGE PAINT BOOTH TURNTABLE =================
    function createGaragePreview(canvasEl) {
      let prevRenderer = null;
      try {
        prevRenderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true, powerPreference: 'high-performance' });
      } catch {
        return null;
      }
      prevRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      prevRenderer.setSize(canvasEl.clientWidth || 380, canvasEl.clientHeight || 180, false);
      prevRenderer.outputEncoding = THREE.sRGBEncoding;
      prevRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      prevRenderer.toneMappingExposure = 1.15;

      const prevScene = new THREE.Scene();
      const prevCam = new THREE.PerspectiveCamera(36, (canvasEl.clientWidth || 380) / (canvasEl.clientHeight || 180), 0.2, 60);
      prevCam.position.set(6.8, 3.1, 6.2);
      prevCam.lookAt(0, 0.9, 0);

      // Dedicated studio PMREM environment so Metallic & Chrome paint shines in the Paint Booth
      try {
        const pmrem = new THREE.PMREMGenerator(prevRenderer);
        const envSc = new THREE.Scene();
        const c = document.createElement('canvas');
        c.width = 256; c.height = 128;
        const g = c.getContext('2d');
        const gr = g.createLinearGradient(0, 0, 0, 128);
        gr.addColorStop(0.0, '#1e293b');
        gr.addColorStop(0.45, '#334155');
        gr.addColorStop(0.55, '#0f172a');
        gr.addColorStop(1.0, '#020617');
        g.fillStyle = gr;
        g.fillRect(0, 0, 256, 128);
        // Bright overhead studio softbox reflection strips!
        g.fillStyle = '#ffffff';
        g.fillRect(20, 18, 85, 14);
        g.fillRect(140, 22, 90, 12);
        g.fillStyle = '#38bdf8';
        g.fillRect(10, 56, 110, 8);
        g.fillStyle = '#fbbf24';
        g.fillRect(145, 56, 95, 8);
        const tex = new THREE.CanvasTexture(c);
        tex.mapping = THREE.EquirectangularReflectionMapping;
        tex.encoding = THREE.sRGBEncoding;
        envSc.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide })));
        prevScene.environment = pmrem.fromScene(envSc, 0.03).texture;
        pmrem.dispose();
      } catch {}

      prevScene.add(new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 1.0));
      const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
      keyLight.position.set(8, 12, 8);
      prevScene.add(keyLight);
      const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
      rimLight.position.set(-9, 6, -7);
      prevScene.add(rimLight);

      // Glossy Showroom Turntable Pedestal + Glowing Cyan Ring
      const turntable = new THREE.Group();
      const baseDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(4.5, 4.75, 0.28, 40),
        pbrMat(0x0f172a, 0.65, 0.22)
      );
      baseDisc.position.y = -0.14;
      turntable.add(baseDisc);
      const ringMesh = new THREE.Mesh(
        new THREE.TorusGeometry(4.52, 0.055, 8, 48),
        pbrMat(0x38bdf8, 0.2, 0.2, 0x38bdf8, 1.8)
      );
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = 0.01;
      turntable.add(ringMesh);
      prevScene.add(turntable);

      let carMesh = null;
      let yaw = 0.55;
      let dragging = false;
      let lastX = 0;

      const onDown = (e) => {
        dragging = true;
        lastX = e.touches ? e.touches[0].clientX : e.clientX;
      };
      const onMove = (e) => {
        if (!dragging) return;
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        yaw += (cx - lastX) * 0.013;
        lastX = cx;
      };
      const onUp = () => { dragging = false; };
      canvasEl.addEventListener('mousedown', onDown);
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      canvasEl.addEventListener('touchstart', onDown, { passive: true });
      window.addEventListener('touchmove', onMove, { passive: true });
      window.addEventListener('touchend', onUp);

      function setCar(model, colorHex, stripeHex, finish) {
        if (carMesh) turntable.remove(carMesh);
        carMesh = build3DCar(model, colorHex, stripeHex, [], finish || 'gloss');
        if (carMesh.userData.headlightCones) carMesh.userData.headlightCones.visible = false;
        turntable.add(carMesh);
      }

      function render(dt) {
        const w = canvasEl.clientWidth || 380;
        const h = canvasEl.clientHeight || 180;
        if (w > 20 && h > 20) {
          if (Math.abs(prevCam.aspect - w / h) > 0.01) {
            prevCam.aspect = w / h;
            prevCam.updateProjectionMatrix();
            prevRenderer.setSize(w, h, false);
          }
        }
        if (!dragging) yaw += dt * 0.55;
        turntable.rotation.y = yaw;
        prevRenderer.render(prevScene, prevCam);
      }

      return { setCar, render };
    }

    return {
      envMap,
      buildingPBR,
      decalTex,
      roadblockTex,
      createRoadPBRTextures,
      createBuildingPBRTextures,
      createSignTexture,
      createVolumetricMaterial,
      createPlanarReflectionOverlay,
      createGaragePreview,
      pbrMat,
      addPbrBox,
      build3DCar,
      build3DPoliceCar,
      build3DCrewPerson,
      build3DChopper,
      build3DSafehouse,
      animateSafehouse,
      setWeather,
      setCityEnvironment,
      updateRain,
      setColorGradeForHeist,
      onResize,
      renderFrame,
      toggleUltraMode,
      isUltra: () => ultraMode,
    };
  }

  window.HeistGraphics = { create: createGraphicsEngine };
})();
