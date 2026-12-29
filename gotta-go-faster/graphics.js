// Gotta Go Faster 3D — AAA Graphics Engine (Three.js r147)
// Features: Procedural Instancing, Hard-Surface Modeling, PBR Textures + PMREM Env,
// Weathering Decals, Real-Time Planar Reflections, 3D Particle Rain, Volumetric Light,
// Multi-Pass Emissive Bloom, Velocity Motion Blur, and Filmic Color Grading.
(function () {
  'use strict';

  function createGraphicsEngine(renderer, scene, camera) {
    let W = window.innerWidth;
    let H = window.innerHeight;
    let ultraMode = true; // true = all 10 AAA effects, false = lighter high-FPS fallback

    // ================= 1. PROCEDURAL PMREM ENVIRONMENT MAP (PBR Reflections) =================
    function buildCityEnvMap() {
      const envScene = new THREE.Scene();
      const skyGeo = new THREE.SphereGeometry(50, 24, 16);
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const g = c.getContext('2d');

      const grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0.0, '#070b18');
      grad.addColorStop(0.38, '#172554');
      grad.addColorStop(0.52, '#3b1d5a');
      grad.addColorStop(0.6, '#f97316');
      grad.addColorStop(0.7, '#1e293b');
      grad.addColorStop(1.0, '#090d16');
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 256);

      // Bright city skyline reflection bands for metallic clearcoat highlights!
      for (let i = 0; i < 64; i++) {
        const x = (i * 19) % 512;
        const h = 14 + ((i * 37) % 34);
        g.fillStyle = i % 3 === 0 ? 'rgba(253, 224, 71, 0.7)' : i % 3 === 1 ? 'rgba(56, 189, 248, 0.7)' : 'rgba(244, 114, 182, 0.6)';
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
      return envRT.texture;
    }

    const envMap = buildCityEnvMap();
    scene.environment = envMap;

    // ================= 2. PROCEDURAL PBR TEXTURES & WEATHERING DECALS =================
    function createRoadPBRTextures(theme) {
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

      // Rain puddles baked into Roughness map (glossy smooth dark patches on road!)
      for (let p = 0; p < 16; p++) {
        const onVert = p % 2 === 0;
        const px = onVert ? (rnd() < 0.5 ? 25 + rnd() * 55 : sz - 25 - rnd() * 55) : rnd() * sz;
        const py = onVert ? rnd() * sz : (rnd() < 0.5 ? 25 + rnd() * 55 : sz - 25 - rnd() * 55);
        const rx = 24 + rnd() * 34;
        const ry = 18 + rnd() * 28;
        const grad = rg.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
        grad.addColorStop(0, '#0a0a0a'); // mirror wet puddle!
        grad.addColorStop(0.65, '#262626');
        grad.addColorStop(1, 'rgba(168,168,168,0)');
        rg.fillStyle = grad;
        rg.beginPath();
        rg.ellipse(px, py, rx, ry, rnd() * Math.PI, 0, Math.PI * 2);
        rg.fill();

        // Darken wet puddle slightly in albedo
        ag.fillStyle = 'rgba(5, 10, 18, 0.24)';
        ag.beginPath();
        ag.ellipse(px, py, rx * 0.85, ry * 0.85, 0, 0, Math.PI * 2);
        ag.fill();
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

      return {
        map: setupTex(albC, true),
        roughnessMap: setupTex(rghC, false),
        bumpMap: setupTex(bmpC, false),
      };
    }

    function createBuildingPBRTextures() {
      const w = 256, h = 512;
      const alb = document.createElement('canvas'); alb.width = w; alb.height = h;
      const ag = alb.getContext('2d');
      const rgh = document.createElement('canvas'); rgh.width = w; rgh.height = h;
      const rg = rgh.getContext('2d');
      const bmp = document.createElement('canvas'); bmp.width = w; bmp.height = h;
      const bg = bmp.getContext('2d');
      const emi = document.createElement('canvas'); emi.width = w; emi.height = h;
      const eg = emi.getContext('2d');

      // Architectural concrete/steel curtain wall + street-level grime weathering gradient!
      const wallGrad = ag.createLinearGradient(0, 0, 0, h);
      wallGrad.addColorStop(0, '#475569');
      wallGrad.addColorStop(0.72, '#334155');
      wallGrad.addColorStop(1, '#141922'); // weathered grime near street base!
      ag.fillStyle = wallGrad;
      ag.fillRect(0, 0, w, h);

      rg.fillStyle = '#c8c8c8'; // matte concrete pillars
      rg.fillRect(0, 0, w, h);
      bg.fillStyle = '#9a9a9a';
      bg.fillRect(0, 0, w, h);
      eg.fillStyle = '#000000';
      eg.fillRect(0, 0, w, h);

      // Vertical hard-surface mullions & spandrel ledges
      for (let x = 0; x < w; x += 32) {
        ag.fillStyle = 'rgba(15, 23, 42, 0.35)';
        ag.fillRect(x, 0, 4, h);
        bg.fillStyle = '#d8d8d8';
        bg.fillRect(x, 0, 4, h);
      }

      // Weathering vertical rain water streaks on facade
      ag.fillStyle = 'rgba(8, 12, 20, 0.14)';
      for (let i = 0; i < 24; i++) {
        ag.fillRect((i * 29) % w, 0, 3 + (i % 4), h);
      }

      // Glass windows: glossy low roughness + selective glowing emissive map for bloom!
      let s = 7771;
      const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
      for (let y = 18; y < h - 36; y += 28) {
        // Floor ledge bump
        bg.fillStyle = '#e5e5e5';
        bg.fillRect(0, y - 5, w, 3);
        for (let x = 8; x < w - 10; x += 32) {
          // Glossy recessed glass pane
          rg.fillStyle = '#181818';
          rg.fillRect(x, y, 20, 17);
          bg.fillStyle = '#404040';
          bg.fillRect(x, y, 20, 17);

          const roll = rnd();
          if (roll < 0.28) {
            ag.fillStyle = '#fef08a';
            eg.fillStyle = '#fde047';
            ag.fillRect(x, y, 20, 17);
            eg.fillRect(x + 1, y + 1, 18, 15);
          } else if (roll < 0.42) {
            ag.fillStyle = '#7dd3fc';
            eg.fillStyle = '#38bdf8';
            ag.fillRect(x, y, 20, 17);
            eg.fillRect(x + 1, y + 1, 18, 15);
          } else if (roll < 0.47) {
            ag.fillStyle = '#f0abfc';
            eg.fillStyle = '#e879f9';
            ag.fillRect(x, y, 20, 17);
            eg.fillRect(x + 1, y + 1, 18, 15);
          } else {
            ag.fillStyle = '#0c1322';
            ag.fillRect(x, y, 20, 17);
          }
        }
      }

      const mk = (c, isColor) => {
        const t = new THREE.CanvasTexture(c);
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        if (isColor) t.encoding = THREE.sRGBEncoding;
        return t;
      };
      return {
        map: mk(alb, true),
        roughnessMap: mk(rgh, false),
        bumpMap: mk(bmp, false),
        emissiveMap: mk(emi, true),
      };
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

    // ================= 4. HARD-SURFACE PBR 3D VEHICLE BUILDERS =================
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

    // Hard-surface wheel with rubber sidewall, metallic multi-spoke rim & glowing brake caliper!
    function createHardSurfaceWheel(radius, thickness, goldRim = false, yellowRing = false) {
      const g = new THREE.Group();
      const tireMat = pbrMat(0x11151d, 0.08, 0.85);
      const rimMat = pbrMat(goldRim ? 0xfacc15 : 0xcbd5e1, 0.88, 0.2);
      const discMat = pbrMat(0x64748b, 0.9, 0.3);

      addPart(g, new THREE.CylinderGeometry(radius, radius, thickness, 16), tireMat, 0, 0, 0, Math.PI / 2);
      addPart(g, new THREE.CylinderGeometry(radius * 0.6, radius * 0.6, thickness + 0.03, 12), rimMat, 0, 0, 0, Math.PI / 2);
      addPart(g, new THREE.CylinderGeometry(radius * 0.38, radius * 0.38, thickness + 0.05, 8), discMat, 0, 0, 0, Math.PI / 2);

      if (yellowRing) {
        const ringMat = pbrMat(0xfacc15, 0.2, 0.4, 0xfacc15, 0.4);
        addPart(g, new THREE.TorusGeometry(radius * 0.78, 0.045, 6, 16), ringMat, 0, 0, thickness * 0.51);
        addPart(g, new THREE.TorusGeometry(radius * 0.78, 0.045, 6, 16), ringMat, 0, 0, -thickness * 0.51);
      }
      return g;
    }

    function buildTwinNitroGroup(rearX, spread) {
      const g = new THREE.Group();
      const outerMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 });
      [-spread, spread].forEach((z) => {
        addPart(g, new THREE.ConeGeometry(0.36, 2.7, 10), outerMat, rearX - 1.3, 0.52, z, 0, 0, Math.PI / 2);
        addPart(g, new THREE.ConeGeometry(0.18, 1.5, 8), coreMat, rearX - 0.8, 0.52, z, 0, 0, Math.PI / 2);
      });
      g.visible = false;
      return g;
    }

    function build3DCar(model, colorHex, stripeHex, crewProfiles) {
      const root = new THREE.Group();
      const paintMat = pbrMat(colorHex, 0.72, 0.2);
      const stripeMat = pbrMat(stripeHex || '#ffffff', 0.45, 0.28);
      const carbonMat = pbrMat(0x0f141e, 0.42, 0.42);
      const chromeMat = pbrMat(0xe2e8f0, 0.95, 0.12);
      const glassMat = pbrMat(0x081120, 0.92, 0.08);
      const headLedMat = pbrMat(0xfef9c3, 0.1, 0.1, 0xfef08a, 2.8);
      const tailLedMat = pbrMat(0xff2a2a, 0.1, 0.1, 0xef4444, 3.0);

      const wheels = [];
      let nitroMesh = null;
      let rainLight = null;
      const crewDots = [];

      // Soft contact shadow under chassis
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(7.6, 4.5),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.46, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.03;
      root.add(shadow);

      if (model === 'f1') {
        // ===== HARD-SURFACE PBR OPEN-WHEEL FORMULA 1 RACER =====
        // Double carbon suspension wishbones (upper + lower A-arms)
        addPbrBox(root, 0.24, 0.1, 3.7, carbonMat, 1.85, 0.52, 0);
        addPbrBox(root, 0.24, 0.1, 3.7, carbonMat, 1.55, 0.34, 0);
        addPbrBox(root, 0.26, 0.1, 3.8, carbonMat, -1.85, 0.56, 0);
        addPbrBox(root, 0.26, 0.1, 3.8, carbonMat, -2.15, 0.34, 0);

        // 4 Exposed F1 Slicks with Pirelli yellow rings
        [
          [1.75, 0.5, -1.78, 0.5, 0.74],
          [1.75, 0.5, 1.78, 0.5, 0.74],
          [-1.92, 0.58, -1.85, 0.58, 0.98],
          [-1.92, 0.58, 1.85, 0.58, 0.98],
        ].forEach(([wx, wy, wz, rad, th]) => {
          const wh = createHardSurfaceWheel(rad, th, false, true);
          wh.position.set(wx, wy, wz);
          root.add(wh);
          wheels.push(wh);
        });

        // Multi-element Front Wing + Endplate Strakes + Nose Pillars
        addPbrBox(root, 0.95, 0.12, 4.2, carbonMat, 3.3, 0.22, 0);
        addPbrBox(root, 0.48, 0.12, 3.9, paintMat, 3.12, 0.34, 0, 0, 0, 0.12);
        addPbrBox(root, 1.15, 0.52, 0.16, stripeMat, 3.25, 0.4, -2.1);
        addPbrBox(root, 1.15, 0.52, 0.16, stripeMat, 3.25, 0.4, 2.1);

        // Sculpted Tapered Nosecone + Monocoque + Undercut Sidepods
        addPbrBox(root, 2.5, 0.46, 0.95, paintMat, 2.25, 0.54, 0, 0, 0, -0.07);
        addPbrBox(root, 3.9, 0.72, 1.45, paintMat, -0.35, 0.68, 0);
        addPbrBox(root, 5.5, 0.09, 0.42, stripeMat, 0.55, 1.05, 0);
        // Sidepods + Bargeboards + Carbon Diffuser Floor
        addPbrBox(root, 2.45, 0.64, 0.82, paintMat, -0.25, 0.6, -1.08);
        addPbrBox(root, 2.45, 0.64, 0.82, paintMat, -0.25, 0.6, 1.08);
        addPbrBox(root, 0.22, 0.46, 0.68, carbonMat, 0.98, 0.6, -1.08);
        addPbrBox(root, 0.22, 0.46, 0.68, carbonMat, 0.98, 0.6, 1.08);
        addPbrBox(root, 4.4, 0.12, 2.85, carbonMat, -0.4, 0.2, 0);
        // Airbox Roll Hoop + Dorsal Shark Fin
        addPbrBox(root, 1.15, 0.58, 0.56, paintMat, -0.85, 1.24, 0);
        addPbrBox(root, 0.2, 0.34, 0.4, carbonMat, -0.25, 1.32, 0);
        addPbrBox(root, 1.9, 0.62, 0.12, paintMat, -1.8, 1.3, 0);

        // Open Cockpit + Helmet + Metallic Visor + Carbon Halo
        addPbrBox(root, 1.35, 0.36, 0.92, carbonMat, 0.08, 0.96, 0);
        addPart(root, new THREE.SphereGeometry(0.36, 14, 12), chromeMat, 0.08, 1.26, 0);
        addPbrBox(root, 0.24, 0.22, 0.46, pbrMat(0x0ea5e9, 0.9, 0.08, 0x0284c7, 1.2), 0.36, 1.28, 0);
        addPbrBox(root, 0.95, 0.1, 0.12, carbonMat, 0.48, 1.48, -0.38);
        addPbrBox(root, 0.95, 0.1, 0.12, carbonMat, 0.48, 1.48, 0.38);
        addPbrBox(root, 0.14, 0.48, 0.14, carbonMat, 0.9, 1.24, 0);

        // Multi-Element DRS Rear Wing + Swan-Neck Mounts + Rear Diffuser Strakes
        addPbrBox(root, 0.18, 0.98, 0.14, carbonMat, -3.12, 1.08, -0.46);
        addPbrBox(root, 0.18, 0.98, 0.14, carbonMat, -3.12, 1.08, 0.46);
        addPbrBox(root, 0.88, 0.16, 3.65, carbonMat, -3.28, 1.56, 0);
        addPbrBox(root, 0.48, 0.14, 3.45, paintMat, -3.18, 1.72, 0, 0, 0, 0.18);
        addPbrBox(root, 1.12, 0.9, 0.16, stripeMat, -3.28, 1.42, -1.84);
        addPbrBox(root, 1.12, 0.9, 0.16, stripeMat, -3.28, 1.42, 1.84);
        [-0.7, -0.25, 0.25, 0.7].forEach((dz) => addPbrBox(root, 0.5, 0.34, 0.08, carbonMat, -3.35, 0.3, dz));

        // Blinking Emissive F1 Rain Light
        rainLight = addPbrBox(root, 0.22, 0.36, 0.28, tailLedMat.clone(), -3.48, 0.56, 0);

        // Central Nitro Jet Cone
        const flame = new THREE.Group();
        addPart(flame, new THREE.ConeGeometry(0.48, 3.2, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 }), -4.9, 0.56, 0, 0, 0, Math.PI / 2);
        addPart(flame, new THREE.ConeGeometry(0.24, 1.8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 }), -4.2, 0.56, 0, 0, 0, Math.PI / 2);
        flame.visible = false;
        root.add(flame);
        nitroMesh = flame;
      } else if (model === 'mustang') {
        // ===== HARD-SURFACE PBR FORD MUSTANG GT V8 =====
        [
          [1.88, 0.48, -1.8],
          [1.88, 0.48, 1.8],
          [-1.88, 0.52, -1.84],
          [-1.88, 0.52, 1.84],
        ].forEach(([wx, wy, wz]) => {
          const wh = createHardSurfaceWheel(0.48, 0.54, false, false);
          wh.position.set(wx, wy, wz);
          root.add(wh);
          wheels.push(wh);
        });

        // Sculpted lower body + Carbon front chin splitter + Side skirts + Rear diffuser
        addPbrBox(root, 6.75, 0.88, 3.58, paintMat, 0, 0.76, 0);
        addPbrBox(root, 0.65, 0.14, 3.68, carbonMat, 3.25, 0.28, 0); // front splitter
        addPbrBox(root, 4.1, 0.16, 3.72, carbonMat, 0, 0.3, 0); // side skirts
        addPbrBox(root, 0.55, 0.34, 3.4, carbonMat, -3.22, 0.36, 0); // rear diffuser
        // Quad Chrome Exhaust Tips
        [-1.15, -0.82, 0.82, 1.15].forEach((ez) => {
          addPart(root, new THREE.CylinderGeometry(0.11, 0.11, 0.4, 8), chromeMat, -3.45, 0.36, ez, 0, 0, Math.PI / 2);
        });

        // Dual Shelby white racing stripes nose-to-tail!
        addPbrBox(root, 6.78, 0.06, 0.46, stripeMat, 0, 1.22, -0.44);
        addPbrBox(root, 6.78, 0.06, 0.46, stripeMat, 0, 1.22, 0.44);
        // Sculpted V8 Power-Dome Hood Scoop + Side Mirrors
        addPbrBox(root, 1.55, 0.28, 1.24, carbonMat, 1.62, 1.32, 0);
        addPbrBox(root, 0.14, 0.2, 0.96, chromeMat, 2.4, 1.32, 0);
        addPbrBox(root, 0.36, 0.22, 0.42, paintMat, 0.75, 1.32, -1.96);
        addPbrBox(root, 0.36, 0.22, 0.42, paintMat, 0.75, 1.32, 1.96);

        // Fastback Cabin + Roof Stripes + Sloped Glass
        addPbrBox(root, 2.85, 0.78, 2.92, paintMat, -0.65, 1.54, 0);
        addPbrBox(root, 2.88, 0.05, 0.46, stripeMat, -0.65, 1.94, -0.44);
        addPbrBox(root, 2.88, 0.05, 0.46, stripeMat, -0.65, 1.94, 0.44);
        addPbrBox(root, 0.2, 0.66, 2.68, glassMat, 0.76, 1.52, 0);
        addPbrBox(root, 0.2, 0.66, 2.68, glassMat, -2.06, 1.52, 0);
        addPbrBox(root, 2.2, 0.56, 2.98, glassMat, -0.65, 1.54, 0);
        // Black Ducktail Spoiler
        addPbrBox(root, 0.5, 0.28, 3.4, carbonMat, -3.12, 1.32, 0, 0, 0, -0.2);

        // Recessed Front Grille + Emissive Headlights + Iconic Mustang TRI-BAR Emissive Taillights!
        addPbrBox(root, 0.18, 0.48, 2.1, carbonMat, 3.38, 0.72, 0);
        addPbrBox(root, 0.18, 0.34, 0.66, headLedMat, 3.38, 0.78, -1.36);
        addPbrBox(root, 0.18, 0.34, 0.66, headLedMat, 3.38, 0.78, 1.36);
        [-1.44, -1.16, -0.88, 0.88, 1.16, 1.44].forEach((tz) => {
          addPbrBox(root, 0.16, 0.44, 0.17, tailLedMat, -3.38, 0.82, tz);
        });

        nitroMesh = buildTwinNitroGroup(-3.55, 0.98);
        root.add(nitroMesh);
      } else if (model === 'rally') {
        // ===== HARD-SURFACE PBR WRX RALLY TURBO =====
        [
          [1.82, 0.48, -1.84],
          [1.82, 0.48, 1.84],
          [-1.82, 0.48, -1.84],
          [-1.82, 0.48, 1.84],
        ].forEach(([wx, wy, wz]) => {
          const wh = createHardSurfaceWheel(0.48, 0.54, true, false);
          wh.position.set(wx, wy, wz);
          root.add(wh);
          wheels.push(wh);
        });

        // Widebody Rally Chassis + Flared Fender Arches + Carbon Mudflaps
        addPbrBox(root, 6.55, 0.92, 3.68, paintMat, 0, 0.76, 0);
        addPbrBox(root, 1.85, 0.64, 3.92, paintMat, 1.82, 0.72, 0); // front wide fenders
        addPbrBox(root, 1.85, 0.64, 3.92, paintMat, -1.82, 0.72, 0); // rear wide fenders
        addPbrBox(root, 4.4, 0.38, 3.74, stripeMat, -0.1, 0.72, 0); // gold WRC side livery
        addPbrBox(root, 0.55, 0.14, 3.74, carbonMat, 3.12, 0.28, 0);
        // Big WRX Hood Intercooler Scoop + Roof Air Scoop
        addPbrBox(root, 1.15, 0.32, 1.38, carbonMat, 1.75, 1.36, 0);
        addPbrBox(root, 1.2, 0.08, 1.44, stripeMat, 1.75, 1.52, 0);
        addPbrBox(root, 3.25, 0.84, 3.06, paintMat, -0.25, 1.6, 0);
        addPbrBox(root, 2.72, 0.6, 3.14, glassMat, -0.25, 1.6, 0);
        addPbrBox(root, 3.3, 0.6, 2.76, glassMat, -0.25, 1.6, 0);
        addPbrBox(root, 0.75, 0.24, 0.78, carbonMat, 0.22, 2.12, 0);
        // 4 Emissive Round Rally Light Pods on Front Bull Bar!
        addPbrBox(root, 0.24, 0.16, 2.6, carbonMat, 3.32, 0.82, 0);
        [-1.06, -0.36, 0.36, 1.06].forEach((ly) => {
          addPart(root, new THREE.CylinderGeometry(0.26, 0.26, 0.28, 12), headLedMat, 3.4, 0.84, ly, 0, 0, Math.PI / 2);
        });
        // Tall Twin-Strut WRC Carbon Rear Wing + Gold Endplates
        addPbrBox(root, 0.32, 0.94, 0.14, carbonMat, -2.95, 1.58, -1.24);
        addPbrBox(root, 0.32, 0.94, 0.14, carbonMat, -2.95, 1.58, 1.24);
        addPbrBox(root, 0.78, 0.16, 3.65, carbonMat, -3.08, 2.06, 0, 0, 0, 0.12);
        addPbrBox(root, 0.88, 0.5, 0.16, stripeMat, -3.08, 1.98, -1.84);
        addPbrBox(root, 0.88, 0.5, 0.16, stripeMat, -3.08, 1.98, 1.84);
        // Emissive Taillights + Large Titanium Rally Exhaust
        addPbrBox(root, 0.16, 0.38, 0.9, tailLedMat, -3.28, 0.84, -1.16);
        addPbrBox(root, 0.16, 0.38, 0.9, tailLedMat, -3.28, 0.84, 1.16);
        addPart(root, new THREE.CylinderGeometry(0.18, 0.18, 0.45, 10), chromeMat, -3.42, 0.38, 1.05, 0, 0, Math.PI / 2);

        nitroMesh = buildTwinNitroGroup(-3.45, 0.82);
        root.add(nitroMesh);
      } else if (model === 'prius') {
        // ===== HARD-SURFACE PBR TOYOTA PRIUS HYBRID =====
        [
          [1.72, 0.44, -1.64],
          [1.72, 0.44, 1.64],
          [-1.72, 0.44, -1.64],
          [-1.72, 0.44, 1.64],
        ].forEach(([wx, wy, wz]) => {
          const wh = createHardSurfaceWheel(0.44, 0.42, false, false);
          wh.position.set(wx, wy, wz);
          root.add(wh);
          wheels.push(wh);
        });

        addPbrBox(root, 6.25, 0.86, 3.38, paintMat, 0, 0.72, 0);
        addPbrBox(root, 1.65, 0.34, 3.12, paintMat, 2.08, 1.12, 0, 0, 0, -0.14);
        addPbrBox(root, 3.92, 0.84, 2.96, pbrMat(0xe2e8f0, 0.6, 0.22), -0.55, 1.56, 0);
        addPbrBox(root, 3.32, 0.58, 3.04, glassMat, -0.55, 1.56, 0);
        addPbrBox(root, 3.98, 0.58, 2.68, glassMat, -0.55, 1.56, 0);
        // Signature Prius Black Horizontal Mid-Glass Aero Spoiler Bar + Side Mirrors
        addPbrBox(root, 0.46, 0.16, 2.92, carbonMat, -2.56, 1.44, 0);
        addPbrBox(root, 0.32, 0.2, 0.36, paintMat, 1.1, 1.28, -1.82);
        addPbrBox(root, 0.32, 0.2, 0.36, paintMat, 1.1, 1.28, 1.82);
        // Emissive Hybrid Blue Nose Badge + Boomerang Headlights + Vertical LED Taillights
        addPbrBox(root, 0.16, 0.26, 0.42, pbrMat(0x38bdf8, 0.4, 0.2, 0x0284c7, 2.2), 3.14, 0.84, 0);
        addPbrBox(root, 0.16, 0.32, 0.58, headLedMat, 3.14, 0.82, -1.26);
        addPbrBox(root, 0.16, 0.32, 0.58, headLedMat, 3.14, 0.82, 1.26);
        addPbrBox(root, 0.16, 0.68, 0.34, tailLedMat, -3.14, 0.92, -1.36);
        addPbrBox(root, 0.16, 0.68, 0.34, tailLedMat, -3.14, 0.92, 1.36);

        nitroMesh = buildTwinNitroGroup(-3.28, 0.62);
        root.add(nitroMesh);
      } else {
        // ===== HARD-SURFACE PBR CIVILIAN SEDAN =====
        [
          [1.65, 0.44, -1.56],
          [1.65, 0.44, 1.56],
          [-1.65, 0.44, -1.56],
          [-1.65, 0.44, 1.56],
        ].forEach(([wx, wy, wz]) => {
          const wh = createHardSurfaceWheel(0.44, 0.4, false, false);
          wh.position.set(wx, wy, wz);
          root.add(wh);
          wheels.push(wh);
        });
        addPbrBox(root, 5.8, 0.86, 3.16, paintMat, 0, 0.72, 0);
        addPbrBox(root, 2.8, 0.78, 2.76, paintMat, -0.2, 1.52, 0);
        addPbrBox(root, 2.3, 0.54, 2.84, glassMat, -0.2, 1.52, 0);
        addPbrBox(root, 2.86, 0.54, 2.46, glassMat, -0.2, 1.52, 0);
        addPbrBox(root, 0.14, 0.3, 0.52, headLedMat, 2.92, 0.78, -1.1);
        addPbrBox(root, 0.14, 0.3, 0.52, headLedMat, 2.92, 0.78, 1.1);
        addPbrBox(root, 0.14, 0.3, 0.58, tailLedMat, -2.92, 0.78, -1.1);
        addPbrBox(root, 0.14, 0.3, 0.58, tailLedMat, -2.92, 0.78, 1.1);
      }

      // Add Volumetric Headlight Light Shafts to player vehicles!
      let headlightCones = null;
      if (model !== 'sedan') {
        headlightCones = createHeadlightVolumetricCones(model === 'f1' ? 3.2 : 3.25, model === 'f1' ? 1.1 : 1.25);
        root.add(headlightCones);

        // 3 Crew Badges on roof
        const yPos = model === 'f1' ? 1.24 : 2.08;
        const xPos = model === 'f1' ? -1.45 : -0.45;
        (crewProfiles || []).forEach((cp, idx) => {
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

      root.userData = { wheels, nitroMesh, rainLight, crewDots, headlightCones };
      return root;
    }

    function build3DPoliceCar(isSwat) {
      const root = new THREE.Group();
      const len = isSwat ? 7.4 : 6.45;
      const w = isSwat ? 3.85 : 3.48;
      const blackMat = pbrMat(0x0b101b, 0.68, 0.24);
      const whiteMat = pbrMat(0xf8fafc, 0.55, 0.25);
      const steelMat = pbrMat(0x94a3b8, 0.85, 0.25);
      const glassMat = pbrMat(0x050a14, 0.9, 0.1);
      const headLedMat = pbrMat(0xfef9c3, 0.1, 0.1, 0xfef08a, 2.6);
      const tailLedMat = pbrMat(0xff2a2a, 0.1, 0.1, 0xef4444, 2.6);
      const wheels = [];

      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(len + 0.9, w + 0.9),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.46, depthWrite: false })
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
        const wh = createHardSurfaceWheel(0.48, 0.48, false, false);
        wh.position.set(wx, wy, wz);
        root.add(wh);
        wheels.push(wh);
      });

      if (isSwat) {
        addPbrBox(root, len, 1.9, w, blackMat, 0, 1.28, 0);
        addPbrBox(root, len * 0.72, 0.55, w + 0.08, pbrMat(0x334155, 0.6, 0.35), -0.4, 1.56, 0);
        addPbrBox(root, 0.18, 0.68, w * 0.84, glassMat, len / 2 + 0.02, 1.66, 0);
      } else {
        addPbrBox(root, len, 0.92, w, blackMat, 0, 0.76, 0);
        addPbrBox(root, 2.75, 0.94, w + 0.04, whiteMat, -0.1, 0.76, 0);
        addPbrBox(root, 3.0, 0.84, w * 0.86, whiteMat, -0.2, 1.58, 0);
        addPbrBox(root, 2.5, 0.58, w * 0.9, glassMat, -0.2, 1.58, 0);
        addPbrBox(root, 3.06, 0.58, w * 0.76, glassMat, -0.2, 1.58, 0);
      }

      // Heavy Steel Ram Push-Bar
      addPbrBox(root, 0.38, 0.62, w * 0.85, steelMat, len / 2 + 0.18, 0.68, 0);
      addPbrBox(root, 0.14, 0.3, 0.58, headLedMat, len / 2 + 0.02, 0.82, -w * 0.34);
      addPbrBox(root, 0.14, 0.3, 0.58, headLedMat, len / 2 + 0.02, 0.82, w * 0.34);
      addPbrBox(root, 0.14, 0.3, 0.65, tailLedMat, -len / 2 - 0.02, 0.82, -w * 0.34);
      addPbrBox(root, 0.14, 0.3, 0.65, tailLedMat, -len / 2 - 0.02, 0.82, w * 0.34);

      // High-intensity Emissive Red/Blue Lightbar (triggers bloom!) + Volumetric Siren Halos!
      const barY = isSwat ? 2.34 : 2.14;
      const redMat = pbrMat(0xff2a2a, 0.1, 0.1, 0xff1e1e, 4.0);
      const blueMat = pbrMat(0x3b82f6, 0.1, 0.1, 0x2563eb, 4.0);
      addPbrBox(root, 0.52, 0.3, w * 0.36, redMat, 0.1, barY, -w * 0.22);
      addPbrBox(root, 0.52, 0.3, w * 0.36, blueMat, 0.1, barY, w * 0.22);

      // Volumetric headlight cones on police cruisers too!
      const cones = createHeadlightVolumetricCones(len / 2, w * 0.34);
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

    // ================= 5. REAL-TIME PLANAR REFLECTION SYSTEM =================
    const reflectCamera = new THREE.PerspectiveCamera(62, W / H, 0.5, 380);
    const reflectMatrix = new THREE.Matrix4();
    let reflectionRT = new THREE.WebGLRenderTarget(Math.max(256, Math.floor(W * 0.5)), Math.max(256, Math.floor(H * 0.5)), {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });

    let planarReflectMesh = null;
    let planarReflectMat = null;

    function createPlanarReflectionOverlay(width, depth, centerX, centerZ, puddleRoughnessTex, tileCols, tileRows) {
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uReflectTex: { value: reflectionRT.texture },
          uReflectMatrix: { value: reflectMatrix },
          uRoughnessTex: { value: puddleRoughnessTex },
          uRepeat: { value: new THREE.Vector2(tileCols, tileRows) },
          uTime: { value: 0 },
          uCamPos: { value: new THREE.Vector3() },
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
          varying vec4 vReflCoord;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            vec2 uv = (vReflCoord.xy / max(0.0001, vReflCoord.w)) * 0.5 + 0.5;
            if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;

            // Sample wet puddle mask from our PBR roughness map (dark = wet mirror puddle!)
            float rough = texture2D(uRoughnessTex, vUv * uRepeat).r;
            float wetness = clamp(1.0 - rough * 1.15, 0.0, 1.0);
            // Always keep subtle wet sheen on rain-slicked road + strong mirror puddles!
            float puddleBoost = smoothstep(0.15, 0.85, wetness);

            // Subtle animated rain-ripple distortion on planar reflection UVs
            float rippleX = sin(vWorldPos.x * 1.4 + uTime * 5.2) * cos(vWorldPos.z * 1.1 - uTime * 3.8);
            float rippleY = cos(vWorldPos.z * 1.5 + uTime * 4.7) * sin(vWorldPos.x * 1.2 + uTime * 3.2);
            vec2 distUV = clamp(uv + vec2(rippleX, rippleY) * 0.0045, 0.002, 0.998);

            vec3 refl = texture2D(uReflectTex, distUV).rgb;

            // Schlick Fresnel grazing-angle boost for authentic wet asphalt optics!
            vec3 viewDir = normalize(uCamPos - vWorldPos);
            float fresnel = pow(1.0 - clamp(viewDir.y, 0.0, 1.0), 2.6);
            float alpha = clamp((0.12 + puddleBoost * 0.44) * (0.45 + fresnel * 0.85), 0.0, 0.62);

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

    // ================= 6. 3D PARTICLE RAIN SYSTEM (1,600+ GPU STREAKS) =================
    const RAIN_COUNT = 1600;
    const rainPositions = new Float32Array(RAIN_COUNT * 6); // 2 vertices per streak line
    const rainSpeeds = new Float32Array(RAIN_COUNT);
    for (let i = 0; i < RAIN_COUNT; i++) {
      const rx = (Math.random() - 0.5) * 95;
      const ry = Math.random() * 44;
      const rz = (Math.random() - 0.5) * 95;
      rainSpeeds[i] = 44 + Math.random() * 24;
      const idx = i * 6;
      rainPositions[idx] = rx; rainPositions[idx + 1] = ry; rainPositions[idx + 2] = rz;
      rainPositions[idx + 3] = rx - 0.25; rainPositions[idx + 4] = ry + 1.8; rainPositions[idx + 5] = rz - 0.25;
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

    function updateRain(dt, anchorX, anchorZ, velX, velZ) {
      rainLines.visible = true;
      const arr = rainGeo.attributes.position.array;
      const windX = -velX * 0.015 - 0.35;
      const windZ = -velZ * 0.015 - 0.35;
      const halfSpan = 48;

      for (let i = 0; i < RAIN_COUNT; i++) {
        const idx = i * 6;
        let x = arr[idx] + windX * dt * 5;
        let y = arr[idx + 1] - rainSpeeds[i] * dt;
        let z = arr[idx + 2] + windZ * dt * 5;

        if (y < 0) {
          y = 38 + Math.random() * 10;
          x = anchorX + (Math.random() - 0.5) * halfSpan * 2;
          z = anchorZ + (Math.random() - 0.5) * halfSpan * 2;
        }
        // Wrap around moving camera volume
        if (x - anchorX > halfSpan) x -= halfSpan * 2;
        if (x - anchorX < -halfSpan) x += halfSpan * 2;
        if (z - anchorZ > halfSpan) z -= halfSpan * 2;
        if (z - anchorZ < -halfSpan) z += halfSpan * 2;

        arr[idx] = x;
        arr[idx + 1] = y;
        arr[idx + 2] = z;
        arr[idx + 3] = x - windX * 0.45;
        arr[idx + 4] = y + 2.1;
        arr[idx + 5] = z - windZ * 0.45;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // ================= 7. MULTI-PASS POST-PROCESSING: EMISSIVE BLOOM + MOTION BLUR + COLOR GRADING =================
    const initDpr = Math.min(window.devicePixelRatio || 1, 2);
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

    // Pass D: Final Composite — Velocity Motion Blur + Additive Emissive Bloom + ACES Filmic Tone Mapping + Color Grading!
    const compositeMat = new THREE.ShaderMaterial({
      uniforms: {
        uSceneTex: { value: null },
        uBloomTex: { value: null },
        uMotionStrength: { value: 0.0 },
        uTurnBlur: { value: 0.0 },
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
        uniform float uMotionStrength;
        uniform float uTurnBlur;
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
          vec2 toEdge = vUv - center;
          float edgeDist = length(toEdge);

          // 1. Velocity-Driven Radial + Directional Turn Motion Blur (keeps center car sharp!)
          vec3 col = texture2D(uSceneTex, vUv).rgb;
          float blurAmt = uMotionStrength * smoothstep(0.14, 0.72, edgeDist);
          if (blurAmt > 0.001 || abs(uTurnBlur) > 0.001) {
            vec2 dir = toEdge * blurAmt * 0.036 + vec2(uTurnBlur * 0.016, 0.0);
            vec3 acc = col * 0.34;
            acc += texture2D(uSceneTex, clamp(vUv - dir * 0.35, 0.002, 0.998)).rgb * 0.24;
            acc += texture2D(uSceneTex, clamp(vUv - dir * 0.70, 0.002, 0.998)).rgb * 0.20;
            acc += texture2D(uSceneTex, clamp(vUv - dir * 1.10, 0.002, 0.998)).rgb * 0.13;
            acc += texture2D(uSceneTex, clamp(vUv - dir * 1.55, 0.002, 0.998)).rgb * 0.09;
            col = acc;
          }

          // 2. Emissive Bloom composite
          vec3 bloom = texture2D(uBloomTex, vUv).rgb;
          col += bloom * uBloomIntensity;

          // 3. ACES Filmic Tone Mapping
          col = acesFilm(col * 1.12);

          // 4. Cinematic Split-Tone Color Grading (cool midnight shadows, warm golden highlights)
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
      const id = heist.id;
      if (id === 5) {
        // Cyberpunk neon magenta/cyan grade
        compositeMat.uniforms.uShadowTint.value.setHex(0x2e1065);
        compositeMat.uniforms.uHighlightTint.value.setHex(0xf0abfc);
        compositeMat.uniforms.uSaturation.value = 1.28;
      } else if (id >= 7) {
        // High-stakes federal crimson/gold thriller grade
        compositeMat.uniforms.uShadowTint.value.setHex(0x1e1b2e);
        compositeMat.uniforms.uHighlightTint.value.setHex(0xfde047);
        compositeMat.uniforms.uSaturation.value = 1.22;
      } else {
        // Moody wet-asphalt neo-noir teal & amber grade
        compositeMat.uniforms.uShadowTint.value.setHex(0x0c2240);
        compositeMat.uniforms.uHighlightTint.value.setHex(0xffdfa6);
        compositeMat.uniforms.uSaturation.value = 1.16;
      }
    }

    function onResize(newW, newH) {
      W = newW; H = newH;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rw = Math.max(256, Math.floor(W * dpr));
      const rh = Math.max(256, Math.floor(H * dpr));
      sceneRT.setSize(rw, rh);
      bloomRT1.setSize(Math.max(128, Math.floor(W * 0.35)), Math.max(128, Math.floor(H * 0.35)));
      bloomRT2.setSize(Math.max(128, Math.floor(W * 0.35)), Math.max(128, Math.floor(H * 0.35)));
      reflectionRT.setSize(Math.max(256, Math.floor(W * 0.5)), Math.max(256, Math.floor(H * 0.5)));
    }

    // ================= 8. FULL RENDER PIPELINE (PLANAR REFLECTION -> SCENE -> BLOOM -> MOTION BLUR & COLOR GRADE) =================
    function renderFrame({ time, camLookTarget, speedRatio, boosting, turnVelocity, groundObjectsToHide }) {
      if (!ultraMode) {
        if (planarReflectMesh) planarReflectMesh.visible = false;
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
        return;
      }

      // STEP 1: Real-Time Planar Reflection Pass (mirror camera across y=0 wet street!)
      if (planarReflectMesh && planarReflectMat) {
        planarReflectMesh.visible = false;
        if (groundObjectsToHide) groundObjectsToHide.forEach((o) => { if (o) o.visible = false; });
        const prevRainVis = rainLines.visible;
        rainLines.visible = false;

        reflectCamera.fov = camera.fov;
        reflectCamera.aspect = camera.aspect;
        reflectCamera.near = camera.near;
        reflectCamera.far = camera.far;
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
        planarReflectMesh.visible = true;

        planarReflectMat.uniforms.uTime.value = time;
        planarReflectMat.uniforms.uCamPos.value.copy(camera.position);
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

      // STEP 5: Final Screen Composite (Velocity Motion Blur + Bloom + ACES Tone Mapping + Color Grading)
      const motion = Math.max(0, (speedRatio - 0.52) * 0.9) + (boosting ? 0.65 : 0);
      compositeMat.uniforms.uSceneTex.value = sceneRT.texture;
      compositeMat.uniforms.uBloomTex.value = bloomRT1.texture;
      compositeMat.uniforms.uMotionStrength.value = Math.min(1.4, motion);
      compositeMat.uniforms.uTurnBlur.value = Math.max(-1, Math.min(1, turnVelocity * 0.35));
      postQuad.material = compositeMat;

      renderer.setRenderTarget(null);
      renderer.render(postScene, postCamera);
    }

    function toggleUltraMode() {
      ultraMode = !ultraMode;
      return ultraMode;
    }

    return {
      envMap,
      buildingPBR,
      decalTex,
      roadblockTex,
      createRoadPBRTextures,
      createSignTexture,
      createVolumetricMaterial,
      createPlanarReflectionOverlay,
      pbrMat,
      addPbrBox,
      build3DCar,
      build3DPoliceCar,
      build3DCrewPerson,
      build3DChopper,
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
