/* 程序化生成的卫星纹理、土星环、光晕与星云背景 */

window.SolarTextures = (function () {
  "use strict";

  const TAU = Math.PI * 2;
  const cache = {};

  /* ---------------- 噪声 ---------------- */

  function hash2(x, y, seed) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1013904223);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967295;
  }

  function smooth(t) {
    return t * t * (3 - 2 * t);
  }

  function valueNoise(x, y, seed, periodX) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const tx = smooth(x - xi);
    const ty = smooth(y - yi);
    const x0 = ((xi % periodX) + periodX) % periodX;
    const x1 = (((xi + 1) % periodX) + periodX) % periodX;
    const a = hash2(x0, yi, seed);
    const b = hash2(x1, yi, seed);
    const c = hash2(x0, yi + 1, seed);
    const d = hash2(x1, yi + 1, seed);
    const top = a + (b - a) * tx;
    const bottom = c + (d - c) * tx;
    return top + (bottom - top) * ty;
  }

  function fbm(x, y, seed, octaves, periodX) {
    let value = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      value += amp * valueNoise(x * freq, y * freq, seed + i * 131, periodX * freq);
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return value / norm;
  }

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a += 0x6d2b79f5;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function canvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function buildRamp(stops) {
    const lut = new Uint8Array(256 * 3);
    const parsed = stops.map(function (s) {
      return { t: s[0], c: hexToRgb(s[1]) };
    });
    for (let i = 0; i < 256; i++) {
      const t = i / 255;
      let a = parsed[0];
      let b = parsed[parsed.length - 1];
      for (let j = 0; j < parsed.length - 1; j++) {
        if (t >= parsed[j].t && t <= parsed[j + 1].t) {
          a = parsed[j];
          b = parsed[j + 1];
          break;
        }
      }
      const span = Math.max(0.0001, b.t - a.t);
      const k = Math.min(1, Math.max(0, (t - a.t) / span));
      lut[i * 3] = Math.round(a.c[0] + (b.c[0] - a.c[0]) * k);
      lut[i * 3 + 1] = Math.round(a.c[1] + (b.c[1] - a.c[1]) * k);
      lut[i * 3 + 2] = Math.round(a.c[2] + (b.c[2] - a.c[2]) * k);
    }
    return lut;
  }

  /* ---------------- 表面细节 ---------------- */

  function addCraters(ctx, w, h, count, seed, scale, brightness) {
    const random = rng(seed);
    for (let i = 0; i < count; i++) {
      const cx = random() * w;
      const cy = h * (0.04 + random() * 0.92);
      const r = (1.2 + Math.pow(random(), 2.4) * w * 0.035) * scale;
      for (let k = -1; k <= 1; k++) {
        const x = cx + k * w;
        const g = ctx.createRadialGradient(
          x - r * 0.35, cy - r * 0.35, r * 0.05,
          x, cy, r
        );
        g.addColorStop(0, "rgba(0,0,0," + 0.22 * brightness + ")");
        g.addColorStop(0.55, "rgba(0,0,0," + 0.1 * brightness + ")");
        g.addColorStop(0.82, "rgba(255,255,255," + 0.12 * brightness + ")");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, cy, r, 0, TAU);
        ctx.fill();
      }
    }
  }

  function addMaria(ctx, w, h, count, seed, color, sizeFactor) {
    const random = rng(seed);
    for (let i = 0; i < count; i++) {
      const cx = random() * w;
      const cy = h * (0.1 + random() * 0.8);
      const r = w * (0.05 + random() * sizeFactor);
      for (let k = -1; k <= 1; k++) {
        const g = ctx.createRadialGradient(cx + k * w, cy, 0, cx + k * w, cy, r);
        g.addColorStop(0, color);
        g.addColorStop(0.6, color.replace(/[\d.]+\)$/, "0.35)"));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx + k * w, cy, r, 0, TAU);
        ctx.fill();
      }
    }
  }

  function addCracks(ctx, w, h, count, seed, color) {
    const random = rng(seed);
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    for (let i = 0; i < count; i++) {
      let x = random() * w;
      let y = h * (0.08 + random() * 0.84);
      let angle = random() * TAU;
      ctx.lineWidth = 0.6 + random() * 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const steps = 3 + Math.floor(random() * 5);
      for (let s = 0; s < steps; s++) {
        angle += (random() - 0.5) * 1.6;
        const len = 8 + random() * 55;
        x += Math.cos(angle) * len;
        y += Math.sin(angle) * len * 0.55;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function addSpots(ctx, w, h, count, seed, colors, sizeFactor) {
    const random = rng(seed);
    for (let i = 0; i < count; i++) {
      const cx = random() * w;
      const cy = h * (0.08 + random() * 0.84);
      const r = w * (0.004 + Math.pow(random(), 2) * sizeFactor);
      const color = colors[Math.floor(random() * colors.length)];
      for (let k = -1; k <= 1; k++) {
        const g = ctx.createRadialGradient(cx + k * w, cy, 0, cx + k * w, cy, r * 3);
        g.addColorStop(0, color);
        g.addColorStop(0.45, color.replace(/[\d.]+\)$/, "0.5)"));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx + k * w, cy, r * 3, 0, TAU);
        ctx.fill();
      }
    }
  }

  /* ---------------- 卫星纹理 ---------------- */

  const MOON_SPECS = {
    phobos: {
      w: 512, h: 256, seed: 21, scaleX: 7, scaleY: 4, octaves: 5, contrast: 1.35,
      stops: [[0, "#4d443c"], [0.4, "#6d6055"], [0.72, "#8a7c6c"], [1, "#a89a87"]],
      craters: { count: 90, scale: 0.8, brightness: 0.8 }
    },
    deimos: {
      w: 512, h: 256, seed: 33, scaleX: 6, scaleY: 4, octaves: 4, contrast: 1.1,
      stops: [[0, "#5a5148"], [0.45, "#7b6f60"], [0.8, "#9a8c79"], [1, "#b3a48e"]],
      craters: { count: 40, scale: 1.3, brightness: 0.55 }
    },
    io: {
      w: 512, h: 256, seed: 47, scaleX: 8, scaleY: 5, octaves: 5, contrast: 1.5,
      stops: [[0, "#7a3f16"], [0.32, "#b5711f"], [0.55, "#d9a02f"], [0.78, "#efd06a"], [1, "#f6ecb8"]],
      spots: { count: 55, colors: ["rgba(120,42,15,0.55)", "rgba(60,26,10,0.5)", "rgba(245,238,180,0.65)"], size: 0.03 },
      craters: { count: 8, scale: 0.7, brightness: 0.4 }
    },
    europa: {
      w: 512, h: 256, seed: 59, scaleX: 5, scaleY: 3, octaves: 4, contrast: 0.8,
      stops: [[0, "#b8ad9a"], [0.35, "#d8cfba"], [0.62, "#eae3d1"], [0.85, "#f4efe3"], [1, "#fbf8f0"]],
      cracks: { count: 90, color: "rgba(150,96,62,0.32)" },
      craters: { count: 12, scale: 0.45, brightness: 0.35 }
    },
    ganymede: {
      w: 512, h: 256, seed: 67, scaleX: 6, scaleY: 4, octaves: 5, contrast: 1.25,
      stops: [[0, "#5d554b"], [0.32, "#7f7566"], [0.55, "#9b9080"], [0.78, "#bcb2a1"], [1, "#d6cebd"]],
      maria: { count: 6, color: "rgba(40,38,36,0.32)", size: 0.12 },
      craters: { count: 60, scale: 0.7, brightness: 0.8 }
    },
    callisto: {
      w: 512, h: 256, seed: 71, scaleX: 7, scaleY: 4, octaves: 4, contrast: 1.15,
      stops: [[0, "#3b342d"], [0.4, "#554b40"], [0.7, "#6f6354"], [0.9, "#8b7f6d"], [1, "#a29684"]],
      craters: { count: 130, scale: 1.0, brightness: 1.0 }
    },
    titan: {
      w: 512, h: 256, seed: 83, scaleX: 4, scaleY: 3, octaves: 4, contrast: 0.55,
      stops: [[0, "#a9691f"], [0.4, "#c98a36"], [0.7, "#dfa954"], [1, "#f0c778"]],
      haze: true,
      craters: { count: 0 }
    },
    enceladus: {
      w: 512, h: 256, seed: 89, scaleX: 5, scaleY: 3, octaves: 4, contrast: 0.6,
      stops: [[0, "#c9d8e2"], [0.4, "#e6eef3"], [0.7, "#f4f9fb"], [1, "#ffffff"]],
      cracks: { count: 45, color: "rgba(120,160,190,0.28)" },
      craters: { count: 20, scale: 0.4, brightness: 0.25 }
    },
    titania: {
      w: 512, h: 256, seed: 97, scaleX: 6, scaleY: 4, octaves: 4, contrast: 1.05,
      stops: [[0, "#6b6158"], [0.4, "#8c8177"], [0.7, "#aca199"], [1, "#c8bfb6"]],
      cracks: { count: 25, color: "rgba(40,38,38,0.4)" },
      craters: { count: 55, scale: 0.7, brightness: 0.7 }
    },
    triton: {
      w: 512, h: 256, seed: 103, scaleX: 7, scaleY: 4, octaves: 5, contrast: 0.9,
      stops: [[0, "#b6a8a3"], [0.35, "#d6c9c2"], [0.6, "#e8dcd6"], [0.82, "#f3eae5"], [1, "#fdf7f3"]],
      cracks: { count: 30, color: "rgba(90,74,80,0.22)" },
      craters: { count: 25, scale: 0.5, brightness: 0.35 }
    }
  };

  function bakeMoon(key) {
    if (cache[key]) return cache[key];
    const spec = MOON_SPECS[key];
    const w = spec.w;
    const h = spec.h;
    const c = canvas(w, h);
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(w, h);
    const data = img.data;
    const lut = buildRamp(spec.stops);
    const contrast = spec.contrast || 1;
    const octaves = spec.octaves || 4;
    const px = Math.round(spec.scaleX);
    const random = rng(spec.seed * 7 + 3);

    for (let y = 0; y < h; y++) {
      const v = (y + 0.5) / h;
      for (let x = 0; x < w; x++) {
        const u = (x + 0.5) / w;
        let n = fbm(u * spec.scaleX, v * spec.scaleY, spec.seed, octaves, px);
        n = Math.min(1, Math.max(0, (n - 0.5) * contrast + 0.5));
        const idx = Math.min(255, Math.max(0, Math.round(n * 255)));
        const o = (y * w + x) * 4;
        data[o] = lut[idx * 3];
        data[o + 1] = lut[idx * 3 + 1];
        data[o + 2] = lut[idx * 3 + 2];
        data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    if (spec.maria) {
      addMaria(ctx, w, h, spec.maria.count, spec.seed + 5, spec.maria.color, spec.maria.size);
    }
    if (spec.craters && spec.craters.count) {
      addCraters(ctx, w, h, spec.craters.count, spec.seed + 11, spec.craters.scale || 1, spec.craters.brightness || 0.7);
    }
    if (spec.cracks) {
      addCracks(ctx, w, h, spec.cracks.count, spec.seed + 17, spec.cracks.color);
    }
    if (spec.spots) {
      addSpots(ctx, w, h, spec.spots.count, spec.seed + 23, spec.spots.colors, spec.spots.size);
    }
    if (spec.haze) {
      ctx.fillStyle = "rgba(226,168,86,0.16)";
      ctx.fillRect(0, 0, w, h);
    }
    // 顶部与底部的极区略作压暗，增加球体体积感
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, "rgba(0,0,0,0.18)");
    shade.addColorStop(0.18, "rgba(0,0,0,0)");
    shade.addColorStop(0.82, "rgba(0,0,0,0)");
    shade.addColorStop(1, "rgba(0,0,0,0.2)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 4;
    cache[key] = tex;
    return tex;
  }

  function moonSpec(key) {
    return MOON_SPECS[key] ? bakeMoon(key) : null;
  }

  /* ---------------- 土星环 ---------------- */

  function ringTexture() {
    if (cache.ring) return cache.ring;
    const w = 2048;
    const h = 16;
    const c = canvas(w, h);
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(w, h);
    const data = img.data;
    const random = rng(918);
    for (let x = 0; x < w; x++) {
      const t = x / (w - 1);
      const n1 = fbm(t * 7, 1.7, 77, 3, 7);
      const n2 = fbm(t * 33, 4.1, 91, 3, 33);
      const n3 = fbm(t * 140, 2.2, 103, 2, 140);
      const dens = 0.5 * n1 + 0.33 * n2 + 0.17 * n3;
      let alpha = 0.2 + dens * 0.55;
      // 卡西尼缝与恩克缝
      if (t > 0.615 && t < 0.665) alpha *= 0.05;
      if (t > 0.852 && t < 0.866) alpha *= 0.28;
      if (t < 0.03) alpha *= t / 0.03;
      if (t > 0.97) alpha *= (1 - t) / 0.03;
      alpha = Math.min(0.8, Math.max(0, alpha));
      const shade = 0.62 + dens * 0.34;
      const r = Math.min(255, Math.round(212 * shade + 22));
      const g = Math.min(255, Math.round(196 * shade + 20));
      const b = Math.min(255, Math.round(170 * shade + 18));
      for (let y = 0; y < h; y++) {
        const o = (y * w + x) * 4;
        data[o] = Math.min(255, r);
        data[o + 1] = Math.min(255, g);
        data[o + 2] = Math.min(255, b);
        data[o + 3] = Math.round(alpha * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    // 细微颗粒
    ctx.globalAlpha = 0.12;
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = random() > 0.5 ? "#fff6e2" : "#6d5f4d";
      ctx.fillRect(random() * w, random() * h, 1 + random() * 2, 1);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 4;
    cache.ring = tex;
    return tex;
  }

  /* ---------------- 精灵与背景 ---------------- */

  function glowTexture() {
    if (cache.glow) return cache.glow;
    const s = 256;
    const c = canvas(s, s);
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, "rgba(255,252,238,1)");
    g.addColorStop(0.42, "rgba(255,240,196,0.9)");
    g.addColorStop(0.56, "rgba(255,206,128,0.5)");
    g.addColorStop(0.7, "rgba(255,168,80,0.18)");
    g.addColorStop(0.85, "rgba(255,132,48,0.04)");
    g.addColorStop(1, "rgba(255,120,30,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    cache.glow = tex;
    return tex;
  }

  function haloTexture() {
    if (cache.halo) return cache.halo;
    const s = 256;
    const c = canvas(s, s);
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, "rgba(255,255,255,0.85)");
    g.addColorStop(0.34, "rgba(255,255,255,0.5)");
    g.addColorStop(0.55, "rgba(255,255,255,0.22)");
    g.addColorStop(0.78, "rgba(255,255,255,0.06)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    cache.halo = tex;
    return tex;
  }

  function starSprite() {
    if (cache.star) return cache.star;
    const s = 64;
    const c = canvas(s, s);
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.28, "rgba(255,255,255,0.55)");
    g.addColorStop(0.6, "rgba(190,210,255,0.12)");
    g.addColorStop(1, "rgba(150,180,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    cache.star = tex;
    return tex;
  }

  function hoverRing() {
    if (cache.hover) return cache.hover;
    const s = 256;
    const c = canvas(s, s);
    const ctx = c.getContext("2d");
    ctx.strokeStyle = "rgba(255,226,180,0.95)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s / 2 - 12, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,226,180,0.18)";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s / 2 - 12, 0, TAU);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    cache.hover = tex;
    return tex;
  }

  function nebulaTexture() {
    if (cache.nebula) return cache.nebula;
    const w = 1024;
    const h = 512;
    const c = canvas(w, h);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#02030a";
    ctx.fillRect(0, 0, w, h);

    const blobs = [
      { x: 0.18, y: 0.3, r: 0.42, c: "rgba(26,48,96,0.16)" },
      { x: 0.52, y: 0.62, r: 0.5, c: "rgba(44,30,84,0.14)" },
      { x: 0.82, y: 0.34, r: 0.38, c: "rgba(16,58,72,0.13)" },
      { x: 0.34, y: 0.78, r: 0.3, c: "rgba(60,34,66,0.12)" },
      { x: 0.66, y: 0.16, r: 0.26, c: "rgba(20,42,78,0.12)" }
    ];
    ctx.globalCompositeOperation = "lighter";
    blobs.forEach(function (b) {
      const g = ctx.createRadialGradient(b.x * w, b.y * h, 0, b.x * w, b.y * h, b.r * w);
      g.addColorStop(0, b.c);
      g.addColorStop(0.55, b.c.replace(/[\d.]+\)$/, "0.04)"));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });

    // 斜向的银河带
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.32);
    const band = ctx.createLinearGradient(0, -h * 0.2, 0, h * 0.2);
    band.addColorStop(0, "rgba(90,110,150,0)");
    band.addColorStop(0.5, "rgba(120,140,180,0.055)");
    band.addColorStop(1, "rgba(90,110,150,0)");
    ctx.fillStyle = band;
    ctx.fillRect(-w, -h * 0.2, w * 2, h * 0.4);
    ctx.restore();
    ctx.globalCompositeOperation = "source-over";

    // 细腻噪声，避免纯色断层
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * 5;
      d[i] = Math.max(0, d[i] + n);
      d[i + 1] = Math.max(0, d[i + 1] + n);
      d[i + 2] = Math.max(0, d[i + 2] + n * 1.2);
    }
    ctx.putImageData(img, 0, 0);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    cache.nebula = tex;
    return tex;
  }

  function fallbackTexture(hex) {
    const key = "fb_" + hex;
    if (cache[key]) return cache[key];
    const w = 256;
    const h = 128;
    const c = canvas(w, h);
    const ctx = c.getContext("2d");
    const rgb = hexToRgb(hex);
    const img = ctx.createImageData(w, h);
    const data = img.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const n = fbm(x / w * 6, y / h * 4, 17, 4, 6);
        const k = 0.72 + n * 0.55;
        const o = (y * w + x) * 4;
        data[o] = Math.min(255, rgb[0] * k);
        data[o + 1] = Math.min(255, rgb[1] * k);
        data[o + 2] = Math.min(255, rgb[2] * k);
        data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    cache[key] = tex;
    return tex;
  }

  return {
    moonSpec: moonSpec,
    ring: ringTexture,
    glow: glowTexture,
    halo: haloTexture,
    star: starSprite,
    hover: hoverRing,
    nebula: nebulaTexture,
    fallback: fallbackTexture
  };
})();
