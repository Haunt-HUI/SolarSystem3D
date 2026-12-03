/* 太阳系 3D · 场景与交互 */

(function () {
  "use strict";

  const DATA = window.SOLAR_DATA;
  const ORDER = window.SOLAR_ORDER;
  const TX = window.SolarTextures;

  const TAU = Math.PI * 2;
  const DEG = Math.PI / 180;
  const SUN_RADIUS = 22;
  const ORIGIN = new THREE.Vector3(0, 0, 0);

  /* ---------------- 天体参数（观赏比例，非真实尺度） ---------------- */

  const PLANETS = [
    { id: "mercury", radius: 2.0, orbit: 34, period: 87.97, spinHours: 1407.6, tilt: 0.03, incl: 7.0, phase: 0.4, tex: "mercury", color: "#b7a894", bump: 0.35, roughness: 0.95 },
    { id: "venus", radius: 4.0, orbit: 48, period: 224.7, spinHours: -5832.5, tilt: 177.4, incl: 3.39, phase: 2.1, tex: "venus_atmosphere", color: "#e6c88d", roughness: 0.95, atmo: { color: 0xe8d7a2, power: 1.6, intensity: 0.5 } },
    { id: "earth", radius: 4.2, orbit: 64, period: 365.26, spinHours: 23.93, tilt: 23.44, incl: 0.0, phase: 4.4, tex: "earth_day", color: "#5f9fe6", roughness: 0.82, clouds: true, atmo: { color: 0x5fa8ff, power: 1.5, intensity: 0.8 } },
    { id: "mars", radius: 2.9, orbit: 84, period: 686.98, spinHours: 24.62, tilt: 25.19, incl: 1.85, phase: 1.2, tex: "mars", color: "#c9744c", bump: 0.4, roughness: 0.96, atmo: { color: 0xff9a70, power: 1.8, intensity: 0.28 } },
    { id: "jupiter", radius: 15.0, orbit: 128, period: 4332.6, spinHours: 9.93, tilt: 3.13, incl: 1.3, phase: 5.5, tex: "jupiter", color: "#d3ad84", roughness: 1, atmo: { color: 0xffd9a8, power: 1.6, intensity: 0.3 } },
    { id: "saturn", radius: 12.4, orbit: 174, period: 10759, spinHours: 10.66, tilt: 26.73, incl: 2.49, phase: 3.3, tex: "saturn", color: "#e0cba0", roughness: 1, ring: true },
    { id: "uranus", radius: 7.6, orbit: 222, period: 30687, spinHours: -17.24, tilt: 97.77, incl: 0.77, phase: 0.9, tex: "uranus", color: "#9adfe6", roughness: 0.9, ringThin: true, atmo: { color: 0x8fe6ee, power: 1.5, intensity: 0.5 } },
    { id: "neptune", radius: 7.1, orbit: 262, period: 60190, spinHours: 16.11, tilt: 28.32, incl: 1.77, phase: 2.7, tex: "neptune", color: "#5f86e8", roughness: 0.9, atmo: { color: 0x5f8cff, power: 1.5, intensity: 0.55 } }
  ];

  const MOONS = [
    { id: "moon", parent: "earth", radius: 1.15, dist: 9.2, speed: 0.30, phase: 1.0, incl: 5.1, tex: "moon" },
    { id: "phobos", parent: "mars", radius: 0.40, dist: 4.6, speed: 1.25, phase: 0.4, incl: 1.1, texKey: "phobos", squash: [1.28, 0.86, 1.12] },
    { id: "deimos", parent: "mars", radius: 0.32, dist: 6.0, speed: 0.70, phase: 3.0, incl: 1.8, texKey: "deimos", squash: [1.12, 0.92, 1.18] },
    { id: "io", parent: "jupiter", radius: 1.0, dist: 21, speed: 0.95, phase: 0.2, incl: 0.5, texKey: "io" },
    { id: "europa", parent: "jupiter", radius: 0.95, dist: 26, speed: 0.65, phase: 2.2, incl: 0.8, texKey: "europa" },
    { id: "ganymede", parent: "jupiter", radius: 1.3, dist: 31.5, speed: 0.45, phase: 4.0, incl: 0.4, texKey: "ganymede" },
    { id: "callisto", parent: "jupiter", radius: 1.25, dist: 37, speed: 0.30, phase: 5.4, incl: 0.9, texKey: "callisto" },
    { id: "enceladus", parent: "saturn", radius: 0.55, dist: 31.5, speed: 1.05, phase: 1.4, incl: 0.2, texKey: "enceladus" },
    { id: "titan", parent: "saturn", radius: 1.25, dist: 40, speed: 0.42, phase: 3.6, incl: 0.6, texKey: "titan", atmo: { color: 0xffb066, power: 1.8, intensity: 0.35 } },
    { id: "titania", parent: "uranus", radius: 0.8, dist: 15.5, speed: 0.55, phase: 2.0, incl: 0.9, texKey: "titania" },
    { id: "triton", parent: "neptune", radius: 0.88, dist: 16.5, speed: -0.45, phase: 1.7, incl: 23, texKey: "triton" }
  ];

  // 纹理以内嵌 data URI 形式提供，保证 file:// 直接打开时也能正常上传到 WebGL
  const TEX_FILES = window.SOLAR_TEXTURES || {};

  /* ---------------- 全局状态 ---------------- */

  const canvas = document.getElementById("scene");
  const panel = document.getElementById("panel");
  const chipsEl = document.getElementById("chips");
  const tooltip = document.getElementById("tooltip");
  const hint = document.getElementById("hint");
  const loader = document.getElementById("loader");
  const loaderFill = document.getElementById("loaderFill");
  const loaderPct = document.getElementById("loaderPct");
  const speedBtn = document.getElementById("speedBtn");
  const resetBtn = document.getElementById("resetBtn");

  let renderer = null;
  let scene = null;
  let camera = null;
  let raycaster = null;
  let sunLight = null;
  let sunGlow = null;
  let belt = null;

  const textures = {};
  const bodies = [];
  const bodyById = {};
  const interactive = [];
  const chips = [];

  const view = {
    target: new THREE.Vector3(),
    radius: 1150,
    targetRadius: 1150,
    theta: 0.88,
    phi: 0.86,
    thetaGoal: 0.88,
    phiGoal: 0.86,
    minRadius: 24,
    maxRadius: 1600,
    transition: null
  };

  let selected = null;
  let hovered = null;
  let hoverSprite = null;
  let pendingHover = null;
  let dragging = false;
  let introStart = 0;
  let introFrom = 1150;
  let defaultRadius = 680;
  let lastTime = 0;
  let timeScale = 1;
  let speedIndex = 1;
  const SPEEDS = [0.5, 1, 2, 4];

  let pointerDown = null;
  const pointers = new Map();
  let pinchDistance = 0;
  let panelShift = 0;

  const tmpVec = new THREE.Vector3();
  const tmpVec2 = new THREE.Vector3();

  /* ---------------- 工具 ---------------- */

  function clamp(v, a, b) {
    return Math.min(b, Math.max(a, v));
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function orbitSpeed(periodDays) {
    return TAU / (Math.pow(periodDays, 0.42) * 4.2);
  }

  function spinSpeed(hours) {
    const sign = hours < 0 ? -1 : 1;
    return sign * TAU / (Math.pow(Math.abs(hours), 0.5) * 4.6);
  }

  function setProgress(p) {
    const pct = Math.round(p * 100);
    loaderFill.style.width = pct + "%";
    loaderPct.textContent = pct + "%";
  }

  /* ---------------- 初始化 ---------------- */

  function initThree() {
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance"
      });
    } catch (err) {
      fail("当前浏览器无法创建 WebGL 场景，请换用最新版 Chrome / Edge / Safari。");
      return false;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setClearColor(0x02030a, 1);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x02030a);

    const aspect = window.innerWidth / window.innerHeight;
    camera = new THREE.PerspectiveCamera(aspect < 0.9 ? 64 : 46, aspect, 0.2, 20000);
    camera.position.set(0, 380, 900);
    if (aspect < 0.8) {
      view.phi = 0.46;
      view.phiGoal = 0.46;
    }

    raycaster = new THREE.Raycaster();

    const ambient = new THREE.AmbientLight(0x6d7a96, 0.42);
    scene.add(ambient);

    sunLight = new THREE.PointLight(0xfff1da, 1.7, 0, 1);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    hoverSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: TX.hover(),
      color: 0xffe3b5,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    }));
    hoverSprite.visible = false;
    hoverSprite.renderOrder = 6;
    scene.add(hoverSprite);

    window.addEventListener("resize", onResize);
    return true;
  }

  function onResize() {
    if (!renderer) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    camera.fov = aspect < 0.9 ? 64 : 46;
    camera.updateProjectionMatrix();
    defaultRadius = computeDefaultRadius();
  }

  function computeDefaultRadius() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;
    const phi = aspect < 0.8 ? 0.46 : 0.86;
    const tanV = Math.tan((camera.fov * DEG) / 2);
    const halfW = 272;
    const halfH = Math.abs(Math.cos(phi)) * 272 + 14;
    const rByWidth = halfW / (tanV * aspect);
    const rByHeight = halfH / tanV;
    return Math.max(rByWidth, rByHeight) * 1.1;
  }

  /* ---------------- 背景 ---------------- */

  function addBackdrop() {
    const geo = new THREE.SphereGeometry(7200, 48, 24);
    const mat = new THREE.MeshBasicMaterial({
      map: TX.nebula(),
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false
    });
    const dome = new THREE.Mesh(geo, mat);
    dome.renderOrder = -10;
    scene.add(dome);
  }

  function addStarLayer(count, near, far, size, opacity, band) {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const color = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const u = band ? (Math.random() + Math.random() + Math.random() - 1.5) * 0.22 : Math.random() * 2 - 1;
      const theta = Math.random() * TAU;
      const r = near + Math.random() * (far - near);
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      positions[i * 3] = r * s * Math.cos(theta);
      positions[i * 3 + 1] = r * u;
      positions[i * 3 + 2] = r * s * Math.sin(theta);

      const pick = Math.random();
      let tint = 0xffffff;
      if (pick > 0.86) tint = 0x9fc4ff;
      else if (pick > 0.72) tint = 0xffe0b0;
      else if (pick > 0.62) tint = 0xd6e2ff;
      color.setHex(tint);
      const b = band ? 0.5 + Math.random() * 0.3 : 0.6 + Math.random() * 0.4;
      colors[i * 3] = color.r * b;
      colors[i * 3 + 1] = color.g * b;
      colors[i * 3 + 2] = color.b * b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: size,
      map: TX.star(),
      transparent: true,
      opacity: opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      sizeAttenuation: false,
      toneMapped: false,
      alphaTest: 0.01
    });

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    if (band) points.rotation.z = 0.62;
    scene.add(points);
  }

  function addStars() {
    const density = window.innerWidth < 720 ? 0.7 : 1;
    addStarLayer(Math.round(3600 * density), 3400, 6400, 2.0, 0.95, false);
    addStarLayer(Math.round(460 * density), 3000, 6200, 3.8, 1.0, false);
    addStarLayer(Math.round(2600 * density), 3200, 6000, 1.6, 0.6, true);
  }

  /* ---------------- 纹理 ---------------- */

  function loadImage(url) {
    return new Promise(function (resolve) {
      const img = new Image();
      let settled = false;
      const finish = function (ok) {
        if (settled) return;
        settled = true;
        resolve(ok ? img : null);
      };
      img.onload = function () { finish(true); };
      img.onerror = function () { finish(false); };
      setTimeout(function () { finish(false); }, 20000);
      img.src = url;
    });
  }

  async function loadTextures() {
    const keys = Object.keys(TEX_FILES);
    const total = keys.length;
    let done = 0;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    await Promise.all(keys.map(async function (key) {
      const img = await loadImage(TEX_FILES[key]);
      if (img) {
        const tex = new THREE.Texture(img);
        tex.needsUpdate = true;
        tex.encoding = THREE.sRGBEncoding;
        tex.anisotropy = Math.min(8, maxAniso);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        textures[key] = tex;
      }
      done++;
      setProgress((done / total) * 0.9);
    }));

    setProgress(0.94);
  }

  /* ---------------- 太阳 ---------------- */

  function buildSun() {
    const group = new THREE.Group();
    scene.add(group);

    const geo = new THREE.SphereGeometry(SUN_RADIUS, 96, 64);
    const mat = new THREE.MeshBasicMaterial({
      map: textures.sun || TX.fallback("#ffb254"),
      color: 0xffffff
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.body = null;
    group.add(mesh);

    const body = {
      id: "sun",
      info: DATA.sun,
      radius: SUN_RADIUS,
      isMoon: false,
      mesh: mesh,
      group: group,
      spinSpeed: 0.035,
      spin: 0,
      worldPos: new THREE.Vector3(),
      moons: []
    };
    bodyById.sun = body;
    mesh.userData.body = body;
    interactive.push(mesh);
    bodies.push(body);

    // 光晕：三层叠加的加法精灵
    sunGlow = new THREE.Group();
    const glowSpecs = [
      { scale: SUN_RADIUS * 3.6, opacity: 0.95 }
    ];
    glowSpecs.forEach(function (spec) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: TX.glow(),
        color: 0xffc982,
        transparent: true,
        opacity: spec.opacity,
        depthWrite: false,
        depthTest: true,
        blending: THREE.AdditiveBlending,
        toneMapped: false
      }));
      sprite.scale.set(spec.scale, spec.scale, 1);
      sprite.renderOrder = 4;
      sunGlow.add(sprite);
    });
    group.add(sunGlow);

    sunLight.position.set(0, 0, 0);
  }

  /* ---------------- 行星与卫星 ---------------- */

  function circleGeometry(radius, segments) {
    const pts = [];
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * TAU;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }

  // 大气辉光：中心亮度最高、向外柔和衰减的广告牌，被行星本体遮住中心后只剩贴边光晕
  function makeHalo(radius, spec) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: TX.halo(),
      color: new THREE.Color(spec.color),
      transparent: true,
      opacity: (spec.intensity === undefined ? 0.6 : spec.intensity) * 0.5,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    }));
    const s = radius * 2.55;
    sprite.scale.set(s, s, 1);
    sprite.renderOrder = 2;
    return sprite;
  }

  function makeRing(inner, outer, opacity) {
    const geo = new THREE.RingGeometry(inner, outer, 200, 4);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const r = Math.sqrt(v.x * v.x + v.y * v.y);
      uv.setXY(i, clamp((r - inner) / (outer - inner), 0, 1), 0.5);
    }
    uv.needsUpdate = true;

    const mat = new THREE.MeshBasicMaterial({
      map: TX.ring(),
      color: 0xe9d6b4,
      transparent: true,
      opacity: opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      alphaTest: 0.01
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  function buildPlanets() {
    PLANETS.forEach(function (def) {
      const info = DATA[def.id];
      const orbitGroup = new THREE.Group();
      orbitGroup.rotation.x = def.incl * DEG;
      scene.add(orbitGroup);

      const orbitMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(info.accent),
        transparent: true,
        opacity: 0.16,
        depthWrite: false
      });
      const orbitLine = new THREE.Line(circleGeometry(def.orbit, 320), orbitMat);
      orbitGroup.add(orbitLine);

      const pivot = new THREE.Group();
      orbitGroup.add(pivot);

      const holder = new THREE.Group();
      holder.position.x = def.orbit;
      pivot.add(holder);

      const tiltGroup = new THREE.Group();
      tiltGroup.rotation.z = def.tilt * DEG;
      holder.add(tiltGroup);

      const map = textures[def.tex] || TX.fallback(def.color);
      const mat = new THREE.MeshStandardMaterial({
        map: map,
        color: 0xffffff,
        roughness: def.roughness === undefined ? 1 : def.roughness,
        metalness: 0
      });
      if (def.bump) {
        mat.bumpMap = map;
        mat.bumpScale = def.bump;
      }
      // 天王星纹理本身接近纯白，压一点亮度避免受光面完全过曝
      if (def.id === "uranus") mat.color.setHex(0x8ec3cb);

      const mesh = new THREE.Mesh(new THREE.SphereGeometry(def.radius, 72, 48), mat);
      mesh.rotation.y = Math.random() * TAU;
      tiltGroup.add(mesh);

      const body = {
        id: def.id,
        info: info,
        radius: def.radius,
        isMoon: false,
        mesh: mesh,
        holder: holder,
        tiltGroup: tiltGroup,
        pivot: pivot,
        orbitLine: orbitLine,
        orbitColor: info.accent,
        angle: 0,
        spin: 0,
        orbitSpeed: orbitSpeed(def.period),
        spinSpeed: spinSpeed(def.spinHours),
        phase: def.phase,
        worldPos: new THREE.Vector3(),
        moons: [],
        ring: !!def.ring
      };

      if (def.clouds && textures.earth_clouds) {
        const cloudMat = new THREE.MeshStandardMaterial({
          alphaMap: textures.earth_clouds || null,
          color: 0xffffff,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          roughness: 1,
          metalness: 0
        });
        const clouds = new THREE.Mesh(new THREE.SphereGeometry(def.radius * 1.012, 64, 44), cloudMat);
        tiltGroup.add(clouds);
        body.clouds = clouds;
      }

      if (def.atmo) {
        tiltGroup.add(makeHalo(def.radius, def.atmo));
      }

      if (def.ring) {
        const ring = makeRing(def.radius * 1.22, def.radius * 2.32, 0.85);
        tiltGroup.add(ring);
        body.ringMesh = ring;
      }

      if (def.ringThin) {
        const thin = makeRing(def.radius * 1.62, def.radius * 1.92, 0.14);
        thin.material.color = new THREE.Color(0x9fdde8);
        tiltGroup.add(thin);
        body.ringMesh = thin;
      }

      // 点击代理：稍大的不可见球，方便点中小天体
      const proxy = new THREE.Mesh(
        new THREE.SphereGeometry(def.radius * 1.28, 16, 12),
        new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 })
      );
      proxy.userData.body = body;
      holder.add(proxy);
      interactive.push(proxy);

      mesh.userData.body = body;
      interactive.push(mesh);

      bodyById[def.id] = body;
      bodies.push(body);

      // 卫星
      MOONS.filter(function (m) { return m.parent === def.id; }).forEach(function (moonDef) {
        buildMoon(moonDef, body, holder);
      });
    });
  }

  function buildMoon(def, parentBody, parentHolder) {
    const info = DATA[def.id];
    const pivot = new THREE.Group();
    pivot.rotation.x = def.incl * DEG;
    parentHolder.add(pivot);

    const orbitLine = new THREE.Line(
      circleGeometry(def.dist, 96),
      new THREE.LineBasicMaterial({
        color: new THREE.Color(info.accent),
        transparent: true,
        opacity: 0.12,
        depthWrite: false
      })
    );
    pivot.add(orbitLine);

    const holder = new THREE.Group();
    holder.position.x = def.dist;
    pivot.add(holder);

    const map = def.tex ? (textures[def.tex] || TX.fallback(info.accent)) : TX.moonSpec(def.texKey);
    const mat = new THREE.MeshStandardMaterial({
      map: map,
      color: 0xffffff,
      roughness: 0.96,
      metalness: 0
    });
    if (def.texKey === "phobos" || def.texKey === "deimos") {
      mat.bumpMap = map;
      mat.bumpScale = 0.35;
    }

    const mesh = new THREE.Mesh(new THREE.SphereGeometry(def.radius, 40, 28), mat);
    if (def.squash) mesh.scale.set(def.squash[0], def.squash[1], def.squash[2]);
    mesh.rotation.y = Math.random() * TAU;
    holder.add(mesh);

    if (def.atmo) holder.add(makeHalo(def.radius, def.atmo));

    const proxy = new THREE.Mesh(
      new THREE.SphereGeometry(Math.max(def.radius * 1.7, 0.55), 12, 10),
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 })
    );
    proxy.userData.body = null;
    holder.add(proxy);

    const body = {
      id: def.id,
      info: info,
      radius: def.radius,
      isMoon: true,
      parent: parentBody,
      mesh: mesh,
      holder: holder,
      pivot: pivot,
      orbitLine: orbitLine,
      orbitColor: info.accent,
      angle: 0,
      spin: Math.random() * TAU,
      orbitSpeed: def.speed,
      spinSpeed: 0.12,
      phase: def.phase,
      worldPos: new THREE.Vector3(),
      moons: [],
      ring: false
    };

    proxy.userData.body = body;
    mesh.userData.body = body;
    interactive.push(proxy);
    interactive.push(mesh);

    bodyById[def.id] = body;
    bodies.push(body);
    parentBody.moons.push(body);
    return body;
  }

  /* ---------------- 小行星带 ---------------- */

  function buildBelt() {
    belt = new THREE.Group();
    scene.add(belt);

    const count = 950;
    const geo = new THREE.IcosahedronGeometry(1, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x9b8f7d,
      roughness: 1,
      metalness: 0,
      emissive: 0x0b0a08
    });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.frustumCulled = false;
    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const r = 97 + Math.pow(Math.random(), 0.75) * 21;
      dummy.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 3.4, Math.sin(a) * r);
      dummy.rotation.set(Math.random() * TAU, Math.random() * TAU, Math.random() * TAU);
      const s = 0.06 + Math.pow(Math.random(), 2) * 0.2;
      dummy.scale.set(s, s * (0.7 + Math.random() * 0.6), s * (0.8 + Math.random() * 0.5));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    belt.add(mesh);
  }

  /* ---------------- 相机与交互 ---------------- */

  function focusDistance(body) {
    let d;
    if (body.id === "sun") d = body.radius * 3.6;
    else if (body.id === "saturn") d = body.radius * 7.2;
    else if (body.isMoon) d = Math.max(body.radius * 5.2, 2.0);
    else d = body.radius * 3.4;

    // 竖屏视野更窄，拉远一些才装得下整个天体
    const aspect = window.innerWidth / window.innerHeight;
    if (aspect < 1) d *= 1 + (1 - aspect) * 0.9;
    return d;
  }

  function minRadiusFor(body) {
    if (body.ring) return body.radius * 2.6;
    return Math.max(body.radius * 1.5, 0.55);
  }

  function selectBody(body) {
    if (!body) return;
    if (selected && selected !== body && selected.orbitLine) {
      selected.orbitLine.material.opacity = 0.16;
    }
    selected = body;
    introStart = 0;
    if (body.orbitLine) body.orbitLine.material.opacity = 0.5;

    // 把镜头转到被太阳照亮的一侧，避免只看到暗面
    if (body.id !== "sun") {
      tmpVec.copy(ORIGIN).sub(body.worldPos);
      tmpVec.y = 0;
      if (tmpVec.lengthSq() > 0.0001) {
        view.thetaGoal = Math.atan2(tmpVec.x, tmpVec.z) + 0.5;
        view.phiGoal = 0.98;
      }
    }

    view.minRadius = minRadiusFor(body);
    view.maxRadius = 1600;
    view.targetRadius = focusDistance(body);
    view.transition = {
      from: view.target.clone(),
      fromRadius: view.radius,
      start: performance.now(),
      duration: 1150
    };

    openPanel(body);
    syncChips();
    hideTooltip();
  }

  function resetView() {
    if (selected && selected.orbitLine) selected.orbitLine.material.opacity = 0.16;
    selected = null;
    view.minRadius = 24;
    view.maxRadius = 1600;
    view.targetRadius = defaultRadius || computeDefaultRadius();
    view.transition = {
      from: view.target.clone(),
      fromRadius: view.radius,
      start: performance.now(),
      duration: 1250
    };
    closePanel();
    syncChips();
    hideTooltip();
  }

  function stepBody(dir) {
    if (!selected || selected.isMoon) return;
    const idx = ORDER.indexOf(selected.id);
    if (idx === -1) return;
    const next = ORDER[(idx + dir + ORDER.length) % ORDER.length];
    selectBody(bodyById[next]);
  }

  function updateCamera(dt, now) {
    if (introStart) {
      const t = clamp((now - introStart) / 2800, 0, 1);
      view.radius = introFrom + (view.targetRadius - introFrom) * easeOutCubic(t);
      if (t >= 1) introStart = 0;
    } else if (view.transition) {
      const t = clamp((now - view.transition.start) / view.transition.duration, 0, 1);
      const k = easeInOutCubic(t);
      const to = selected ? selected.worldPos : ORIGIN;
      view.target.copy(view.transition.from).lerp(to, k);
      view.radius = view.transition.fromRadius + (view.targetRadius - view.transition.fromRadius) * k;
      if (t >= 1) view.transition = null;
    } else {
      if (selected) {
        view.target.copy(selected.worldPos);
      } else {
        view.target.lerp(ORIGIN, 1 - Math.exp(-6 * dt));
      }
      view.radius += (view.targetRadius - view.radius) * (1 - Math.exp(-9 * dt));
    }

    view.theta += (view.thetaGoal - view.theta) * (1 - Math.exp(-(view.transition ? 5 : 16) * dt));
    view.phi += (view.phiGoal - view.phi) * (1 - Math.exp(-(view.transition ? 5 : 16) * dt));

    view.radius = clamp(view.radius, view.minRadius, view.maxRadius);

    const sinPhi = Math.sin(view.phi);
    camera.position.set(
      view.target.x + view.radius * sinPhi * Math.sin(view.theta),
      view.target.y + view.radius * Math.cos(view.phi),
      view.target.z + view.radius * sinPhi * Math.cos(view.theta)
    );
    camera.lookAt(view.target);

    // 有档案面板时，把画面主体让到面板之外的可视区域
    const panelOpen = document.body.classList.contains("panel-open");
    panelShift += ((panelOpen ? 1 : 0) - panelShift) * (1 - Math.exp(-4.5 * dt));
    if (panelShift > 0.001) {
      const rect = panel.getBoundingClientRect();
      const halfH = window.innerHeight / 2;
      const tanHalf = Math.tan((camera.fov * DEG) / 2);
      if (window.innerWidth > 820 && rect.width > 0) {
        const px = (rect.width + 30) / 2;
        const world = (px / halfH) * view.radius * tanHalf;
        camera.translateX(world * panelShift);
      } else if (rect.height > 0) {
        const px = rect.height * 0.38;
        const world = (px / halfH) * view.radius * tanHalf;
        camera.translateY(-world * panelShift);
      }
    }

    camera.updateMatrixWorld();
  }

  function updateBodies(dt) {
    const scaled = dt * timeScale;
    bodies.forEach(function (body) {
      if (body.id === "sun") {
        body.mesh.rotation.y += body.spinSpeed * scaled;
        body.group.getWorldPosition(body.worldPos);
        return;
      }
      body.angle += body.orbitSpeed * scaled;
      body.pivot.rotation.y = body.phase + body.angle;
      body.spin += body.spinSpeed * scaled;
      body.mesh.rotation.y = body.spin;
      if (body.clouds) {
        body.clouds.rotation.y += body.spinSpeed * 1.18 * scaled;
      }
      body.holder.getWorldPosition(body.worldPos);
    });

    if (belt) belt.rotation.y += 0.008 * scaled;
    if (sunGlow) {
      const s = 1 + Math.sin(performance.now() * 0.0006) * 0.012;
      sunGlow.scale.setScalar(s);
    }
  }

  /* ---------------- 拾取与悬停 ---------------- */

  function pickBody(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(interactive, false);
    for (let i = 0; i < hits.length; i++) {
      if (hits[i].object.userData.body) return hits[i].object.userData.body;
    }
    return null;
  }

  function updateHover() {
    if (dragging) {
      pendingHover = null;
      clearHover();
      return;
    }
    if (!pendingHover) return;
    const body = pickBody(pendingHover.x, pendingHover.y);
    pendingHover = null;
    if (body !== hovered) {
      hovered = body;
      if (hovered) {
        tooltip.innerHTML = hovered.info.name + "<small>点击查看档案</small>";
        tooltip.classList.add("is-on");
        canvas.classList.add("pointing");
        hoverSprite.visible = true;
        hoverSprite.material.opacity = 0.85;
      } else {
        clearHover();
      }
    }
  }

  function clearHover() {
    if (!hovered && !tooltip.classList.contains("is-on")) return;
    hovered = null;
    tooltip.classList.remove("is-on");
    canvas.classList.remove("pointing");
    hoverSprite.visible = false;
  }

  function positionOverlay() {
    if (!hovered) return;
    hovered.mesh.getWorldPosition(tmpVec);
    hoverSprite.position.copy(tmpVec);
    const scale = Math.max(hovered.radius * 2.35, 1.5);
    hoverSprite.scale.set(scale, scale, 1);
    // 已打开档案时不显示高亮圆环，避免和目标天体本身的轮廓打架
    hoverSprite.visible = selected === null;

    tmpVec2.copy(tmpVec).project(camera);
    if (tmpVec2.z > 1) {
      tooltip.classList.remove("is-on");
      return;
    }
    tooltip.classList.add("is-on");
    tooltip.style.left = ((tmpVec2.x * 0.5 + 0.5) * window.innerWidth) + "px";
    tooltip.style.top = ((-tmpVec2.y * 0.5 + 0.5) * window.innerHeight) + "px";
  }

  function hideTooltip() {
    tooltip.classList.remove("is-on");
    clearHover();
  }

  /* ---------------- 输入 ---------------- */

  function pointerDistance() {
    const list = Array.from(pointers.values());
    if (list.length < 2) return 0;
    const dx = list[0].x - list[1].x;
    const dy = list[0].y - list[1].y;
    return Math.hypot(dx, dy);
  }

  function setupInput() {
    canvas.addEventListener("pointerdown", function (e) {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      introStart = 0;
      hideTooltip();
      hint.classList.add("fade");

      if (pointers.size === 1) {
        pointerDown = {
          x: e.clientX,
          y: e.clientY,
          startX: e.clientX,
          startY: e.clientY,
          moved: 0,
          time: performance.now()
        };
        dragging = false;
      } else if (pointers.size === 2) {
        pointerDown = null;
        pinchDistance = pointerDistance();
      }
    });

    canvas.addEventListener("pointermove", function (e) {
      if (!pointers.has(e.pointerId)) {
        if (e.pointerType === "mouse") {
          pendingHover = { x: e.clientX, y: e.clientY };
        }
        return;
      }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 1 && pointerDown) {
        const dx = e.clientX - pointerDown.x;
        const dy = e.clientY - pointerDown.y;
        pointerDown.x = e.clientX;
        pointerDown.y = e.clientY;
        pointerDown.moved += Math.abs(dx) + Math.abs(dy);

        if (pointerDown.moved > 8) {
          dragging = true;
          canvas.classList.add("dragging");
          clearHover();
        }

        view.thetaGoal -= dx * 0.0052;
        view.phiGoal = clamp(view.phiGoal - dy * 0.0046, 0.12, Math.PI - 0.12);
      } else if (pointers.size === 2) {
        const d = pointerDistance();
        if (pinchDistance > 0 && d > 0) {
          view.targetRadius = clamp(view.targetRadius * (pinchDistance / d), view.minRadius, view.maxRadius);
        }
        pinchDistance = d;
        dragging = true;
      }
    });

    function endPointer(e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);

      if (pointers.size === 0) {
        canvas.classList.remove("dragging");
        if (pointerDown && !pointerDown.moved && performance.now() - pointerDown.time < 520) {
          const body = pickBody(e.clientX, e.clientY);
          if (body) selectBody(body);
        }
        pointerDown = null;
        dragging = false;
      } else if (pointers.size < 2) {
        pinchDistance = 0;
      }
    }

    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", endPointer);
    canvas.addEventListener("pointerleave", function (e) {
      if (!pointers.has(e.pointerId)) hideTooltip();
    });

    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      introStart = 0;
      hint.classList.add("fade");
      const factor = Math.exp(e.deltaY * 0.00125);
      view.targetRadius = clamp(view.targetRadius * factor, view.minRadius, view.maxRadius);
    }, { passive: false });

    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (selected) resetView();
      } else if (selected && !selected.isMoon && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        stepBody(e.key === "ArrowRight" ? 1 : -1);
      }
    });

    speedBtn.addEventListener("click", function () {
      speedIndex = (speedIndex + 1) % SPEEDS.length;
      timeScale = SPEEDS[speedIndex];
      speedBtn.textContent = (timeScale === 0.5 ? "0.5" : timeScale) + "× 速度";
    });

    resetBtn.addEventListener("click", function () {
      resetView();
    });
  }

  /* ---------------- 面板与天体条 ---------------- */

  function buildChips() {
    ORDER.forEach(function (id) {
      const body = bodyById[id];
      if (!body) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.dataset.id = id;
      btn.style.setProperty("--c", body.info.accent);
      btn.innerHTML = '<span class="dot"></span>' + body.info.name;
      btn.addEventListener("click", function () {
        selectBody(body);
      });
      chipsEl.appendChild(btn);
      chips.push(btn);
    });
  }

  function syncChips() {
    chips.forEach(function (chip) {
      chip.classList.toggle("is-active", !!selected && chip.dataset.id === selected.id);
    });
  }

  function openPanel(body) {
    const d = body.info;
    const isMoon = !!d.parent;
    const parentInfo = isMoon ? DATA[d.parent] : null;
    const idx = ORDER.indexOf(body.id);

    let foot;
    if (isMoon) {
      foot = '<div class="panel-foot">' +
        '<button class="nav-btn" type="button" data-goto="' + d.parent + '">← 返回' + parentInfo.name + "</button>" +
        '<span class="panel-kicker" style="padding-right:0"><span class="dot"></span>' + parentInfo.name + "的卫星</span>" +
        "</div>";
    } else {
      foot = '<div class="panel-foot">' +
        '<button class="nav-btn" type="button" data-step="-1">← 上一颗</button>' +
        '<span class="panel-kicker" style="padding-right:0">' + (idx + 1) + " / " + ORDER.length + "</span>" +
        '<button class="nav-btn" type="button" data-step="1">下一颗 →</button>' +
        "</div>";
    }

    panel.style.setProperty("--accent", d.accent);
    panel.innerHTML =
      '<button class="panel-close" type="button" aria-label="关闭档案并回到全景">✕</button>' +
      '<div class="panel-scroll">' +
        '<div class="panel-kicker"><span class="dot"></span>' + d.kicker + "</div>" +
        '<h2 class="panel-title">' + d.name + '<span class="en">' + d.en + "</span></h2>" +
        '<p class="panel-tagline">' + d.tagline + "</p>" +
        '<dl class="stats">' + d.stats.map(function (s) {
          return '<div class="stat"><dt>' + s[0] + "</dt><dd>" + s[1] + "</dd></div>";
        }).join("") + "</dl>" +
        '<div class="panel-body">' + d.desc.map(function (p) { return "<p>" + p + "</p>"; }).join("") + "</div>" +
        (d.note ? '<div class="panel-note">' + d.note + "</div>" : "") +
        foot +
      "</div>";

    panel.classList.add("is-open");
    panel.setAttribute("aria-hidden", "false");
    document.body.classList.add("panel-open");

    const scroll = panel.querySelector(".panel-scroll");
    if (scroll) scroll.scrollTop = 0;

    panel.querySelector(".panel-close").addEventListener("click", resetView);
    panel.querySelectorAll("[data-step]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        stepBody(parseInt(btn.dataset.step, 10));
      });
    });
    panel.querySelectorAll("[data-goto]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectBody(bodyById[btn.dataset.goto]);
      });
    });
  }

  function closePanel() {
    panel.classList.remove("is-open");
    panel.setAttribute("aria-hidden", "true");
    document.body.classList.remove("panel-open");
  }

  /* ---------------- 主循环 ---------------- */

  function animate(now) {
    requestAnimationFrame(animate);
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    updateBodies(dt);
    updateCamera(dt, now);
    updateHover();
    positionOverlay();

    renderer.render(scene, camera);
  }

  /* ---------------- 载入 ---------------- */

  function fail(message) {
    loader.classList.remove("is-done");
    loader.innerHTML = '<div class="loader-inner"><p class="loader-title">' + message + "</p></div>";
  }

  async function boot() {
    if (!initThree()) return;
    addBackdrop();
    addStars();
    await loadTextures();

    buildSun();
    buildPlanets();
    buildBelt();
    buildChips();
    setupInput();

    setProgress(1);
    defaultRadius = computeDefaultRadius();
    introFrom = 1150;
    view.radius = introFrom;
    view.targetRadius = defaultRadius;
    view.target.set(0, 0, 0);
    introStart = performance.now() + 250;

    lastTime = 0;
    animate(performance.now());

    // 调试入口：便于自动化检查相机与天体状态
    window.__solar = {
      view: view,
      camera: camera,
      bodies: bodies,
      bodyById: bodyById,
      get panelShift() { return panelShift; },
      get selected() { return selected; },
      selectBody: selectBody,
      resetView: resetView
    };

    setTimeout(function () {
      loader.classList.add("is-done");
    }, 320);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
