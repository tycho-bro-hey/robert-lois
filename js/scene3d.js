/* The board as a lit 3D scene (three.js). Same layout and coordinates as the SVG in scene.js,
   which stays as the fallback when WebGL or module scripts are unavailable.
   Geometry is written in the SVG's 1600 x 900 units: x right, y down, z out of the panel. */
import * as THREE from "./vendor/three.module.min.js";
import { createPost } from "./post.js";
import { GLTFLoader } from "./vendor/GLTFLoader.js";

const CV = window.CV;
const ENG = "#e4e1d4", INK = "#1b1917", AMBER = "#ffb23e";
const LABEL = '"Barlow Semi Condensed", "Arial Narrow", sans-serif';
const TYPE = '"Courier Prime", "Courier New", monospace';
const STAMP = '"Special Elite", "Courier Prime", monospace';
const GLOW = { amber: 0xff9a1c, red: 0xff2a14, green: 0x22d862, white: 0xffe2a0 };
const D2R = Math.PI / 180, TAU = Math.PI * 2, TILT = 0.85;

function build() {
  const frameEl = document.querySelector(".frame"), svg = document.getElementById("scene");
  const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); }
  catch (e) { return null; }

  /* quality: 0 full, 1 phones and tablets, 2 after a slow machine has been detected */
  const weak = window.matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  let quality = weak ? 1 : 0;
  function ratio() { return Math.min(window.devicePixelRatio || 1, [2, 1.5, 1][quality]); }
  renderer.setPixelRatio(ratio());
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  const post = createPost(renderer);
  if (post) frameEl.classList.add("gl");
  const canvas = renderer.domElement;
  canvas.id = "scene3d";
  canvas.setAttribute("aria-hidden", "true");
  frameEl.insertBefore(canvas, svg);
  svg.style.display = "none";
  const overlay = document.createElement("div");
  overlay.className = "hots";
  overlay.setAttribute("role", "group");
  overlay.setAttribute("aria-label", svg.getAttribute("aria-label"));
  frameEl.appendChild(overlay);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050605);
  const root = new THREE.Group();
  root.scale.setScalar(0.01);
  scene.add(root);
  const camera = new THREE.PerspectiveCamera(34.8, 16 / 9, 1, 120);
  /* where the camera rests, and the wide view of the room it starts from */
  const CAM = new THREE.Vector3(0, 1.5, 17.0), AIM = new THREE.Vector3(0, -0.32, 0);
  const WIDE = new THREE.Vector3(0, 2.7, 27), WIDE_AIM = new THREE.Vector3(0, -1.2, 0);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  /* ---------- textures drawn on canvas; redrawn once the web fonts arrive ---------- */
  const redraws = [];
  const FONTS = ['600 12px "Barlow Semi Condensed"', '500 12px "Barlow Semi Condensed"', '12px "Courier Prime"', '700 12px "Courier Prime"', '12px "Special Elite"'];
  const fontsReady = !!(document.fonts && document.fonts.check) && FONTS.every(function (f) { return document.fonts.check(f); });
  function canvasTex(w, h, draw, once) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d"), t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    t.userData.g = g;
    t.userData.run = function () { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; };
    t.userData.run();
    if (!once) redraws.push(t.userData.run);
    return t;
  }
  function txt(g, s, x, y, font, color, align, ls) {
    g.font = font; g.fillStyle = color; g.textAlign = align || "center"; g.textBaseline = "alphabetic";
    if ("letterSpacing" in g) g.letterSpacing = (ls || 0) + "px";
    g.fillText(s, x, y);
  }
  function rnd(n) { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); }
  function polar(r, deg) { const a = deg * D2R; return [r * Math.sin(a), -r * Math.cos(a)]; }

  const haloTex = canvasTex(128, 128, function (g) {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(0.25, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }, true);
  const noiseTex = canvasTex(256, 256, function (g) {
    const d = g.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = 96 + Math.random() * 64; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
  }, true);
  noiseTex.colorSpace = THREE.NoColorSpace;
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  function noise(rep) { const t = noiseTex.clone(); t.repeat.set(rep, rep); t.needsUpdate = true; return t; }

  /* fine scratches and blotches: makes metal and plastic unevenly shiny */
  const scratchTex = canvasTex(512, 512, function (g) {
    g.fillStyle = "rgb(0,170,0)"; g.fillRect(0, 0, 512, 512);
    let i;
    for (i = 0; i < 60; i++) {
      const x = rnd(i) * 512, y = rnd(i + 0.3) * 512, r = 20 + rnd(i + 0.6) * 70, gr = g.createRadialGradient(x, y, 0, x, y, r), v = rnd(i + 0.8) > 0.5 ? 240 : 105;
      gr.addColorStop(0, "rgba(0," + v + ",0,.4)"); gr.addColorStop(1, "rgba(0," + v + ",0,0)");
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (i = 0; i < 420; i++) {
      const x = rnd(i * 1.7) * 512, y = rnd(i * 2.3) * 512, a = rnd(i * 3.1) * TAU, l = 6 + rnd(i * 4.3) * 60;
      g.strokeStyle = "rgba(0,255,0," + (0.15 + rnd(i * 5.9) * 0.4) + ")"; g.lineWidth = 0.6 + rnd(i * 6.1);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  }, true);
  scratchTex.colorSpace = THREE.NoColorSpace;
  scratchTex.wrapS = scratchTex.wrapT = THREE.RepeatWrapping;
  function scratch(rx, ry) { const t = scratchTex.clone(); t.repeat.set(rx, ry == null ? rx : ry); t.needsUpdate = true; return t; }
  /* dust, smears and fingerprints on glass */
  const dustTex = canvasTex(512, 512, function (g) {
    g.fillStyle = "#000"; g.fillRect(0, 0, 512, 512);
    let i, k;
    for (i = 0; i < 9; i++) {
      const x = rnd(i * 2.1) * 512, y = rnd(i * 3.3) * 512, r = 40 + rnd(i * 4.7) * 110, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(255,250,235,.09)"); gr.addColorStop(1, "rgba(255,250,235,0)");
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    g.lineCap = "round";
    for (i = 0; i < 5; i++) {
      g.strokeStyle = "rgba(255,250,235,.035)"; g.lineWidth = 10 + rnd(i * 7.7) * 22;
      g.beginPath(); g.arc(256 + (rnd(i * 1.3) - 0.5) * 300, 700 + rnd(i * 5.1) * 300, 500 + rnd(i * 2.9) * 400, -2.2, -0.9); g.stroke();
    }
    for (i = 0; i < 3; i++) {
      const x = 90 + rnd(i * 9.1) * 330, y = 90 + rnd(i * 8.3) * 330;
      g.strokeStyle = "rgba(255,250,235,.07)"; g.lineWidth = 1.1;
      for (k = 2; k < 11; k++) { g.beginPath(); g.ellipse(x, y, k * 2.6, k * 3.4, rnd(i) * 3, 0.4 + rnd(i * k) * 2, 3.6 + rnd(i * k + 1) * 2.4); g.stroke(); }
    }
    for (i = 0; i < 700; i++) { g.fillStyle = "rgba(255,250,235," + (0.06 + rnd(i * 1.9) * 0.3) + ")"; g.fillRect(rnd(i * 3.7) * 512, rnd(i * 5.9) * 512, 1 + rnd(i * 7.3) * 1.4, 1 + rnd(i * 8.9) * 1.4); }
  }, true);
  /* room surfaces */
  const floorTex = canvasTex(512, 512, function (g) {
    let i, j, k;
    for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) {
      const dark = (i + j) % 2 === 0;
      g.fillStyle = dark ? "#414d45" : "#8d9382"; g.fillRect(i * 256, j * 256, 256, 256);
      for (k = 0; k < 90; k++) {
        const x = i * 256 + rnd(k + i * 7 + j * 13) * 256, y = j * 256 + rnd(k * 1.7 + i + j * 3) * 256;
        g.strokeStyle = dark ? "rgba(150,165,150,.10)" : "rgba(60,70,60,.12)"; g.lineWidth = 1 + rnd(k * 2.9) * 3;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y + rnd(k) * 30 - 15, x + 30 + rnd(k * 3.3) * 40, y + rnd(k * 4.1) * 24 - 12); g.stroke();
      }
      g.strokeStyle = "rgba(10,14,11,.7)"; g.lineWidth = 2; g.strokeRect(i * 256, j * 256, 256, 256);
    }
  }, true);
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(15, 10);
  const ceilTex = canvasTex(256, 256, function (g) {
    g.fillStyle = "#b4b8aa"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = "rgba(40,44,38,.45)"; g.fillRect(rnd(i * 1.3) * 256, rnd(i * 2.9) * 256, 1.6, 1.6); }
    g.strokeStyle = "#6c7067"; g.lineWidth = 5; g.strokeRect(0, 0, 256, 256);
  }, true);
  ceilTex.wrapS = ceilTex.wrapT = THREE.RepeatWrapping; ceilTex.repeat.set(15, 10);
  const wallTex = canvasTex(64, 512, function (g) {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "#7f8c82"); gr.addColorStop(0.6, "#8a978c"); gr.addColorStop(0.615, "#1f2823"); gr.addColorStop(0.63, "#34413a"); gr.addColorStop(0.93, "#2e3a33"); gr.addColorStop(1, "#1a211c");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  }, true);
  const louvreTex = canvasTex(256, 128, function (g) {
    g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 128);
    g.fillStyle = "#3a3d38";
    for (let i = 0; i <= 16; i++) g.fillRect(i * 16 - 2, 0, 4, 128);
    for (let i = 0; i <= 8; i++) g.fillRect(0, i * 16 - 2, 256, 4);
  }, true);


  /* ---------- materials ---------- */
  const Std = THREE.MeshStandardMaterial, Phys = THREE.MeshPhysicalMaterial;
  const M = {
    chrome: new Std({ color: 0xd3d1c8, metalness: 1, roughness: 0.3, roughnessMap: scratch(1 / 150) }),
    chromeR: new Std({ color: 0xd3d1c8, metalness: 1, roughness: 0.3, roughnessMap: scratch(3, 0.6) }),
    steel: new Std({ color: 0x9aa39d, metalness: 1, roughness: 0.62, roughnessMap: scratch(1 / 150) }),
    paint: new Std({ color: 0x55615a, roughness: 0.62, metalness: 0.3, bumpMap: noise(6), bumpScale: 0.8 }),
    soffit: new Std({ color: 0x232b27, roughness: 0.75, metalness: 0.2 }),
    lever: new Std({ color: 0xd8d8d0, metalness: 0.35, roughness: 0.3 }),
    phone: new Std({ color: 0x100f0d, roughness: 0.42, envMapIntensity: 0.14 }),
    safe: new Std({ color: 0x59625d, metalness: 0.55, roughness: 0.5, bumpMap: noise(0.02), bumpScale: 0.7 }),
    bakelite: new Phys({ color: 0x15130f, roughness: 0.5, roughnessMap: scratch(1 / 120), clearcoat: 0.6, clearcoatRoughness: 0.28 }),
    black: new Std({ color: 0x0b0b0a, roughness: 0.8 }),
    dark: new Std({ color: 0x161a18, roughness: 0.75, metalness: 0.2 }),
    pa: new Std({ color: 0x2b3033, roughness: 0.55, metalness: 0.35, bumpMap: noise(0.03), bumpScale: 0.6 }),
    ink: new Std({ color: 0x151310, roughness: 0.6 }),
    redHand: new Std({ color: 0x9e2b1f, roughness: 0.5 }),
    red: new Phys({ color: 0xb3261a, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }),
    cream: new Std({ color: 0xd9d2bb, roughness: 0.6 }),
    ceramic: new Phys({ color: 0xdcd7c7, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.1 }),
    green: new Std({ color: 0x32503f, roughness: 0.4 }),
    coffee: new Phys({ color: 0x1a0f08, roughness: 0.05, clearcoat: 1 }),
    leather: new Std({ color: 0x1b2820, roughness: 0.7, bumpMap: noise(0.05), bumpScale: 0.8 }),
    desk: new Std({ color: 0x29302c, roughness: 0.46, metalness: 0.1, bumpMap: noise(0.012), bumpScale: 0.35 }),
    /* glass adds only its reflections */
    glass: new Phys({ color: 0x8a8a84, map: dustTex, roughness: 0.04, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 2.2, specularIntensity: 1 }),
    guard: new Phys({ color: 0xdfeee8, roughness: 0.06, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 })
  };

  /* ---------- geometry helpers ---------- */
  function mesh(geo, mat, shadow) {
    const m = new THREE.Mesh(geo, mat);
    if (shadow !== false) { m.castShadow = true; m.receiveShadow = true; }
    return m;
  }
  /* into: the group being built in. R: its painted region, which remembers what is mounted on it. */
  let into = root, R = null;
  const regions = [];
  function add(o, x, y, z, parent) { o.position.set(x - 800, 450 - y, z || 0); (parent || into).add(o); return o; }
  function region(parent, x0, y0, x1, y1, K, seed) {
    const r = { parent: parent, x0: x0, y0: y0, x1: x1, y1: y1, K: K, seed: seed, fps: [], plates: [], screws: [], tags: [], extra: null,
      mat: new Std({ roughness: 1, metalness: 1, bumpMap: noise(1 / 70), bumpScale: 0.9 }) };
    regions.push(r);
    return r;
  }
  function use(r) { R = r; into = r ? r.parent : root; }
  function fpc(x, y, r, hand) { if (R) R.fps.push({ c: 1, x: x, y: y, r: r, hand: hand }); }
  function fpr(x, y, w, h) { if (R) R.fps.push({ x: x, y: y, w: w, h: h }); }
  function panelPlate(x0, y0, x1, y1) {
    const p = extrude(rr(x1 - x0 - 3, y1 - y0 - 2.4, 3, (x0 + x1) / 2 - 800, 450 - (y0 + y1) / 2), 8, R.mat, 1);
    p.position.z = -8; into.add(p);
    R.plates.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  }
  function put(o, x, y, z, parent) { o.position.set(x, y, z || 0); parent.add(o); return o; }
  function rr(w, h, r, cx, cy) {
    const s = new THREE.Shape(), x = (cx || 0) - w / 2, y = (cy || 0) - h / 2;
    r = Math.min(r, w / 2, h / 2);
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function extrude(shape, d, mat, b) {
    b = b == null ? Math.min(1.2, d / 3) : b;
    const g = new THREE.ExtrudeGeometry(shape, { depth: d - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 10 });
    g.translate(0, 0, b);
    return mesh(g, mat);
  }
  function slab(w, h, d, r, mat, hole) { const s = rr(w, h, r); if (hole) s.holes.push(hole); return extrude(s, d, mat); }
  function box(w, h, d, mat) { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, 0, d / 2); return mesh(g, mat); }
  function faceBox(w, h, d, front, side) {
    const g = new THREE.BoxGeometry(w, h, d); g.translate(0, 0, d / 2);
    return mesh(g, [side, side, side, side, front, side]);
  }
  function lathe(pts, mat, seg) {
    if (mat === M.chrome) mat = M.chromeR;
    const g = new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), seg || 56);
    g.rotateX(Math.PI / 2);
    return mesh(g, mat);
  }
  function cylZ(r1, r0, h, mat, seg) {
    const g = new THREE.CylinderGeometry(r1, r0, h, seg || 32); g.rotateX(Math.PI / 2); g.translate(0, 0, h / 2);
    return mesh(g, mat);
  }
  function disc(r, mat, shadow) { return mesh(new THREE.CircleGeometry(r, 64), mat, shadow); }
  function plane(w, h, mat, shadow) { return mesh(new THREE.PlaneGeometry(w, h), mat, shadow); }
  /* shallow dome of radius r rising b, with flat (planar) texture coordinates */
  function cap(r, b, mat, shadow) {
    const R = (r * r + b * b) / (2 * b), g = new THREE.SphereGeometry(R, 48, 10, 0, TAU, 0, Math.asin(r / R));
    g.translate(0, -(R - b), 0); g.rotateX(Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * r) + 0.5, p.getY(i) / (2 * r) + 0.5);
    return mesh(g, mat, shadow);
  }
  let glassN = 0;
  function glass() {
    const m = M.glass.clone(), t = dustTex.clone();
    t.center.set(0.5, 0.5); t.rotation = (glassN++) * 2.4; t.needsUpdate = true;
    m.map = t;
    return m;
  }
  /* yellowing, stains and fly-specks on a dial face of radius r, drawn about its centre */
  function age(c, r, seed) {
    let i;
    const gr = c.createRadialGradient(0, 0, r * 0.5, 0, 0, r);
    gr.addColorStop(0, "rgba(150,105,35,0)"); gr.addColorStop(1, "rgba(150,105,35,.24)");
    c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    for (i = 0; i < 7; i++) {
      const a = rnd(seed + i) * TAU, d = rnd(seed + i * 2.3) * r * 0.8, x = Math.cos(a) * d, y = Math.sin(a) * d, rad = r * (0.12 + rnd(seed + i * 3.1) * 0.3), b = c.createRadialGradient(x, y, 0, x, y, rad);
      b.addColorStop(0, "rgba(135,95,40,.09)"); b.addColorStop(1, "rgba(135,95,40,0)");
      c.fillStyle = b; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    c.fillStyle = "rgba(70,50,25,.3)";
    for (i = 0; i < 50; i++) { const a = rnd(seed + i * 5.3) * TAU, d = Math.sqrt(rnd(seed + i * 7.1)) * r; c.fillRect(Math.cos(a) * d, Math.sin(a) * d, r * 0.012, r * 0.012); }
  }
  function faceMat(tex, extra) { return new Std(Object.assign({ map: tex, roughness: 0.62 }, extra || {})); }

  function screw(x, y, z, r, rot, parent) {
    const g = add(new THREE.Group(), x, y, z, parent);
    if (!z && R) R.screws.push({ x: x, y: y });
    g.add(lathe([[0, 0], [r, 0], [r, r * 0.25], [r * 0.7, r * 0.5], [0, r * 0.55]], M.steel, 16));
    const slot = put(box(r * 1.5, r * 0.3, 0.3, M.black), 0, 0, r * 0.5, g);
    slot.rotation.z = (rot || 0) * D2R; slot.castShadow = false;
    return g;
  }

  /* engraved laminate nameplate; x, y is its top-left corner as in the SVG */
  function plate(x, y, w, h, str, fs, z) {
    const K = 4, st = { hot: false };
    if (!z) fpr(x, y, w, h);
    const tex = canvasTex(w * K, h * K, function (g) {
      g.scale(K, K);
      g.fillStyle = "#0c0c0b"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#33332f"; g.lineWidth = 1; g.strokeRect(0.5, 0.5, w - 1, h - 1);
      g.fillStyle = "rgba(120,120,112,.55)"; g.fillRect(1, 1, w - 2, 0.8);
      txt(g, str, w / 2 + fs * 0.05, h / 2 + fs * 0.36, "600 " + fs + "px " + LABEL, st.hot ? AMBER : ENG, "center", fs * 0.1);
    });
    const m = add(faceBox(w, h, 2.4, faceMat(tex, { roughness: 0.45 }), M.black), x + w / 2, y + h / 2, z || 0);
    if (w >= 200) { screw(x + 9, y + h / 2, (z || 0) + 2.4, 2.6, 30); screw(x + w - 9, y + h / 2, (z || 0) + 2.4, 2.6, -50); }
    m.userData.setHot = function (on) { if (st.hot !== on) { st.hot = on; tex.userData.run(); } };
    return m;
  }
  /* lettering engraved straight onto a surface */
  function label(x, y, str, fs, z, align) {
    const K = 5, w = Math.ceil(str.length * fs * 0.78 + 12), h = Math.ceil(fs * 1.5);
    const tex = canvasTex(w * K, h * K, function (g) {
      g.scale(K, K);
      txt(g, str, align === "left" ? 2 : w / 2, h * 0.72, "600 " + fs + "px " + LABEL, ENG, align === "left" ? "left" : "center", fs * 0.12);
    });
    const m = plane(w, h, new Std({ map: tex, transparent: true, roughness: 0.6, depthWrite: false }), false);
    return add(m, align === "left" ? x + w / 2 - 2 : x, y - h * 0.22, (z || 0) + 0.4);
  }

  /* ---------- things that move ---------- */
  const needles = [], lamps = [], toggles = [], counters = [], plates = {}, centers = {};
  let T = 0;

  function gauge(x, y, r, o) {
    const g = add(new THREE.Group(), x, y, 0);
    fpc(x, y, r + 11);
    g.add(lathe([[r + 11, 0], [r + 11, 9], [r + 8, 13.5], [r + 3, 14], [r, 11], [r, 1]], M.chrome));
    const tex = canvasTex(512, 512, function (c) {
      const k = 256 / r; let i, a, p1, p2;
      c.translate(256, 256); c.scale(k, k);
      const gr = c.createRadialGradient(0, -r * 0.2, 0, 0, 0, r);
      gr.addColorStop(0, "#efe9d4"); gr.addColorStop(0.75, "#dcd5bb"); gr.addColorStop(1, "#bdb69c");
      c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
      age(c, r, x * 0.37 + y);
      if (o.red != null) {
        a = -120 + 240 * (o.red - o.min) / (o.max - o.min);
        c.beginPath(); c.arc(0, 0, r * 0.9, (a - 90) * D2R, 30 * D2R);
        c.strokeStyle = "rgba(158,43,31,.85)"; c.lineWidth = r * 0.07; c.stroke();
      }
      c.strokeStyle = INK;
      for (i = 0; i <= o.major * 5; i++) {
        a = -120 + 240 * i / (o.major * 5);
        p1 = polar(r * 0.88, a); p2 = polar(r * (i % 5 ? 0.81 : 0.74), a);
        c.lineWidth = (i % 5 ? 1 : 2.2) * Math.max(1, r / 100);
        c.beginPath(); c.moveTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.stroke();
      }
      for (i = 0; i <= o.major; i++) {
        p1 = polar(r * 0.6, -120 + 240 * i / o.major);
        txt(c, String(Math.round((o.min + (o.max - o.min) * i / o.major) * 10) / 10), p1[0], p1[1] + r * 0.06, "600 " + r * 0.17 + "px " + LABEL, INK);
      }
      txt(c, o.label, 0, r * 0.42, "600 " + r * 0.125 + "px " + LABEL, INK, "center", r * 0.01);
      txt(c, o.unit, 0, r * 0.6, "500 " + r * 0.1 + "px " + LABEL, "#4a463d", "center", r * 0.01);
    });
    put(disc(r, faceMat(tex)), 0, 0, 1.5, g);
    const nd = put(new THREE.Group(), 0, 0, 6, g), s = new THREE.Shape(), w = Math.max(1.3, r * 0.02);
    s.moveTo(-w, -r * 0.16); s.lineTo(-w * 0.35, r * 0.8); s.lineTo(w * 0.35, r * 0.8); s.lineTo(w, -r * 0.16); s.closePath();
    nd.add(extrude(s, 1, M.ink, 0));
    put(cylZ(r * 0.07, r * 0.09, 4, M.bakelite), 0, 0, 5, g);
    put(cap(r, r * 0.09, glass(), false), 0, 0, 9, g);
    const base = -120 + 240 * (o.value - o.min) / (o.max - o.min);
    const n = { g: nd, base: base, a: -120, v: 0, jit: o.jit == null ? 1 : o.jit, dur: o.dur || 6, start: 1.1 + needles.length * 0.22 };
    if (calm) n.a = base;
    needles.push(n);
    return n;
  }

  function lamp(x, y, r, color, on, opt) {
    opt = opt || {};
    const z = opt.z || 0, c = new THREE.Color(GLOW[color]);
    if (!z) fpc(x, y, r + 3.5);
    add(lathe([[r + 3.5, 0], [r + 3.5, 2.5], [r + 2, 4.5], [r, 4.5], [r, 0]], M.chrome, 32), x, y, z);
    const mat = new Phys({ color: c.clone().multiplyScalar(0.22).addScalar(0.05), emissive: c, emissiveIntensity: 0, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 });
    add(cap(r, r * 0.62, mat), x, y, z + 2);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    halo.scale.set(r * 8, r * 8, 1);
    add(halo, x, y, z + r * 0.7 + 2);
    const l = { mat: mat, halo: halo, on: on, blink: !!opt.blink, level: 0, gain: 1.05, glow: 0.3, start: opt.start || 1.2, force: false };
    lamps.push(l);
    return l;
  }

  function toggle(x, y, up) {
    fpc(x, y, 10, true);
    add(cylZ(10, 10, 3, M.chrome, 6), x, y, 0);
    add(cylZ(5.5, 6.5, 6, M.dark, 20), x, y, 0);
    const lever = add(new THREE.Group(), x, y, 4);
    lever.add(cylZ(2.6, 3.4, 23, M.lever, 14));
    const tip = mesh(new THREE.SphereGeometry(3.9, 16, 12), M.lever);
    tip.position.z = 23; lever.add(tip);
    const t = { g: lever, up: up, a: up ? -TILT : TILT, v: 0 };
    lever.rotation.x = t.a;
    toggles.push(t);
    return function (isUp) { t.up = isUp; };
  }

  function knob(x, y, r, deg, z) {
    const g = add(new THREE.Group(), x, y, z || 0);
    if (!z) fpc(x, y, r, true);
    g.add(lathe([[0, 0], [r, 0], [r, r * 0.3], [r * 0.84, r * 0.45], [r * 0.78, r * 0.95], [r * 0.6, r * 1.05], [0, r * 1.05]], M.bakelite, 32));
    const p = put(box(2, r * 0.5, 0.4, M.cream), 0, r * 0.5, r * 1.05, g);
    p.castShadow = false;
    g.rotation.z = -deg * D2R;
    return g;
  }

  /* drum counter: the digits are painted round each wheel, which turns */
  const wheelTex = canvasTex(1024, 82, function (g) {
    const gr = g.createLinearGradient(0, 0, 0, 82);
    gr.addColorStop(0, "#161614"); gr.addColorStop(0.5, "#2b2b28"); gr.addColorStop(1, "#161614");
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 82);
    for (let k = 0; k < 10; k++) {
      g.save(); g.translate((k + 0.5) * 102.4, 41); g.rotate(-Math.PI / 2);
      txt(g, String(k), 0, 31, "600 88px " + LABEL, "#eceadf");
      g.restore();
      g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(k * 102.4 - 1.5, 0, 3, 82);
    }
  });
  function counter(x, y, str, z) {
    z = z || 0;
    const n = str.length, w = 26, WR = 46, cx = x + n * w / 2, cy = y + 17;
    if (!z) fpr(x - 5, y - 5, n * w + 10, 44);
    add(slab(n * w + 10, 44, 13, 2, M.chrome, rr(n * w - 2, 31, 1)), cx, cy, z);
    add(plane(n * w, 34, M.black, false), cx, cy, z + 0.5);
    const wy = (450 - cy) / 100, mat = new Std({
      map: wheelTex, roughness: 0.8,
      clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, 1, 0), -(wy - 0.2)), new THREE.Plane(new THREE.Vector3(0, -1, 0), wy + 0.2)]
    });
    const c = { wheels: [] };
    for (let i = 0; i < n; i++) {
      const geo = new THREE.CylinderGeometry(WR, WR, w - 3, 48, 1, true);
      geo.rotateZ(-Math.PI / 2);
      const m = add(mesh(geo, mat), x + i * w + w / 2, cy, z + 10.5 - WR);
      m.castShadow = false;
      c.wheels.push({ m: m, a: -TAU * 0.05, target: -TAU * 0.05 });
    }
    c.set = function (s) {
      for (let i = 0; i < n; i++) c.wheels[i].target = -TAU * ((+s[i] || 0) + 0.5) / 10;
      if (calm) c.wheels.forEach(function (wl) { wl.a = wl.target; });
    };
    counters.push(c);
    return c;
  }

  /* ---------- the board ---------- */
  const tubeMat = new Std({ color: 0x20241f, emissive: 0xeaf2e4, emissiveIntensity: 0 });
  const fixMat = new Std({ map: louvreTex, emissive: 0xf2f6ea, emissiveMap: louvreTex, emissiveIntensity: 0, roughness: 0.6 });
  const boardR = region(root, 30, 40, 1570, 704, 2, 1);
  use(boardR);
  (function shell() {
    const seams = [30, 335, 645, 955, 1265, 1570], rows = [40, 412, 704];
    let i, j;
    add(box(1560, 690, 20, M.black), 800, 372, -30);
    for (i = 0; i < 5; i++) for (j = 0; j < 2; j++) panelPlate(seams[i], rows[j], seams[i + 1], rows[j + 1]);
    for (i = 0; i < 5; i++) {
      screw(seams[i] + 16, 56, 0, 4.5, i * 40); screw(seams[i + 1] - 16, 56, 0, 4.5, i * 70 + 20);
      screw(seams[i] + 16, 690, 0, 4.5, i * 25 + 60); screw(seams[i + 1] - 16, 690, 0, 4.5, i * 55);
      boardR.tags.push({ x: seams[i] + 30, y: 62, text: "1C-0" + (i + 1) });
    }
    /* soffit above the board, with the fluorescent tube under its lip */
    add(box(1560, 344, 70, M.soffit), 800, -132, -8);
    const tube = mesh(new THREE.CylinderGeometry(5, 5, 1300, 12), tubeMat, false);
    tube.rotation.z = Math.PI / 2;
    add(tube, 800, 46, 44);
    add(box(1340, 6, 30, M.soffit), 800, 38, 30);
  })();

  function section(id, x, y, w, h) { centers[id] = new THREE.Vector3((x + w / 2 - 800) / 100, (450 - y - h / 2) / 100, 0); }

  /* ABOUT: operator card holder */
  section("about", 668, 66, 264, 116);
  fpr(688, 72, 224, 80);
  add(slab(224, 80, 7, 3, M.chrome, rr(206, 62, 1)), 800, 112, 0);
  const cardTex = canvasTex(1248, 384, function (g) {
    g.scale(6, 6);
    const gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, "#e6dfc6"); gr.addColorStop(1, "#d2c9ab");
    g.fillStyle = gr; g.fillRect(0, 0, 208, 64);
    const st = g.createLinearGradient(0, 0, 208, 0);
    st.addColorStop(0, "rgba(140,100,45,.22)"); st.addColorStop(0.12, "rgba(140,100,45,0)"); st.addColorStop(0.9, "rgba(140,100,45,0)"); st.addColorStop(1, "rgba(140,100,45,.18)");
    g.fillStyle = st; g.fillRect(0, 0, 208, 64);
    g.strokeStyle = "rgba(120,80,35,.16)"; g.lineWidth = 1.4; g.beginPath(); g.arc(176, 52, 17, 0, TAU); g.stroke();
    txt(g, "SENIOR CYBERSECURITY R&D ENGINEER", 104, 21, "700 9.3px " + TYPE, "#15120e", "center", 0);
    txt(g, "R. S. LOIS II, Ph.D.", 104, 50, "22px " + STAMP, "#15120e");
  });
  const card = add(plane(208, 64, faceMat(cardTex, { roughness: 0.8 })), 800, 112, 1.5);
  plates.about = plate(700, 158, 200, 20, "ABOUT THE OPERATOR", 11);

  /* INDUSTRY: service gauge */
  section("industry", 48, 66, 274, 336);
  const board = CV.board || {};
  const service = gauge(185, 200, 100, { label: "PLANT SERVICE", unit: "YEARS IN INDUSTRY", min: 0, max: 10, major: 5, value: board.serviceYears == null ? 4.3 : board.serviceYears, jit: 0.25, dur: 9 });
  plates.industry = plate(75, 350, 220, 34, "INDUSTRY EXPERIENCE", 14);

  /* EDUCATION: qualification lamps */
  section("education", 48, 424, 274, 250);
  plate(120, 440, 130, 20, "QUALIFICATION", 10);
  const quals = [];
  ["B.A.", "B.S.", "M.S.", "Ph.D."].forEach(function (d, i) {
    quals.push(lamp(92 + i * 62, 505, 17, i === 3 ? "amber" : "white", true, { start: 1.3 + i * 0.28 }));
    quals[i].qual = true;
    plate(68 + i * 62, 538, 48, 18, d, 10);
  });
  plates.education = plate(75, 620, 220, 34, "EDUCATION", 14);

  /* RESEARCH: oscilloscope */
  section("research", 350, 66, 280, 336);
  fpr(378, 76, 224, 250);
  add(slab(224, 250, 34, 14, M.bakelite), 490, 201, 0);
  add(lathe([[106, 0], [106, 5], [102, 9], [97, 9], [94, 4], [94, 0]], M.chrome), 490, 190, 34);
  const gratTex = canvasTex(256, 256, function (g) {
    const gr = g.createRadialGradient(128, 115, 0, 128, 128, 150);
    gr.addColorStop(0, "#1d3a2c"); gr.addColorStop(0.7, "#0a1711"); gr.addColorStop(1, "#030604");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(63,138,98,.5)"; g.lineWidth = 1;
    for (let i = -4; i <= 4; i++) {
      const p = 128 + i * 22 * 256 / 188;
      g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 256); g.moveTo(0, p); g.lineTo(256, p); g.stroke();
    }
  }, true);
  const crtTex = canvasTex(384, 384, function (g) { g.fillStyle = "#000"; g.fillRect(0, 0, 384, 384); }, true);
  const crtMat = new Phys({ map: gratTex, emissive: 0xffffff, emissiveMap: crtTex, emissiveIntensity: 1.5, roughness: 0.25, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  add(cap(94, 11, crtMat), 490, 190, 31);
  knob(402, 304, 12, -40, 34); const scopeKnob = knob(578, 304, 12, 65, 34);
  plates.research = plate(380, 350, 220, 34, "RESEARCH EXPERIENCE", 14);
  const scope = { warm: calm ? 1 : 0, boost: 0, ph: 4.2 };
  function drawScope(dt) {
    const g = crtTex.userData.g, w = scope.warm;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(0, 0, 384, 384);
    g.fillStyle = "rgba(44,255,132," + 0.012 * w + ")"; g.fillRect(0, 0, 384, 384);
    if (w > 0.02) {
      const t = scope.ph, amp = (1 + scope.boost * 0.5) * w * w;
      g.translate(192, 192); g.scale(384 / 188 * Math.min(1, w * 1.6), 384 / 188);
      g.beginPath();
      for (let i = 0; i <= 64; i++) {
        const x = -90 + i * 2.8125, env = Math.exp(-Math.pow((x + 22 * Math.sin(t * 0.37)) / 55, 2));
        const y = (Math.sin(x * 0.085 + t * 2.6) * 30 * env + Math.sin(x * 0.33 - t * 4.1) * 4) * amp;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.lineJoin = g.lineCap = "round";
      g.globalCompositeOperation = "lighter";
      g.shadowColor = "#4dff9a"; g.shadowBlur = 9;
      g.strokeStyle = "rgba(190,255,220," + Math.min(1, w * 1.2) + ")"; g.lineWidth = 1.2; g.stroke();
      g.shadowBlur = 0;
    }
    crtTex.needsUpdate = true;
  }

  /* PUBLICATIONS: strip-chart recorder with a total counter */
  section("publications", 350, 424, 280, 250);
  fpr(372, 434, 236, 172);
  add(slab(236, 172, 14, 5, M.chrome, rr(222, 158, 3)), 490, 520, 0);
  add(plane(222, 158, new Std({ color: 0x202422, roughness: 0.7 })), 490, 520, 1.5);
  const chartTex = canvasTex(612, 300, function () {}, true);
  add(plane(204, 100, faceMat(chartTex, { roughness: 0.85 })), 490, 500, 3);
  add(box(2, 100, 2, M.steel), 560, 500, 6.5);
  const pen = add(box(7, 5, 4, M.redHand), 560, 500, 5);
  add(plane(204, 100, glass(), false), 490, 500, 11);
  label(392, 584, "TOTAL RECORDS", 11, 1.5, "left");
  const pubs = ("0000" + CV.publications.length).slice(-4), pubCounter = counter(492, 560, pubs, 1.5);
  plates.publications = plate(380, 620, 220, 34, "PUBLICATIONS", 14);
  const chart = { i: 60, speed: 1 };
  function chartY(i) { return 54 + 15 * Math.sin(i * 0.42) + 7 * Math.sin(i * 1.3 + 1) + 3 * Math.sin(i * 2.9) - 13 * Math.sin(i * 0.047); }
  function drawChart() {
    const g = chartTex.userData.g, K = 3, off = (chart.i * 3) % 20.4;
    let k, x;
    g.setTransform(K, 0, 0, K, 0, 0);
    const gr = g.createLinearGradient(0, 0, 0, 100);
    gr.addColorStop(0, "#d5cdb3"); gr.addColorStop(0.15, "#e9e2cb"); gr.addColorStop(1, "#d6cdb0");
    g.fillStyle = gr; g.fillRect(0, 0, 204, 100);
    g.strokeStyle = "#a89f82"; g.lineWidth = 0.6;
    g.beginPath();
    for (x = -off; x < 204; x += 20.4) { g.moveTo(x, 0); g.lineTo(x, 100); }
    for (k = 1; k < 5; k++) { g.moveTo(0, k * 20); g.lineTo(204, k * 20); }
    g.stroke();
    g.beginPath();
    for (x = 172; x >= 0; x -= 2) { const y = chartY(chart.i - (172 - x) / 3); if (x === 172) g.moveTo(x, y); else g.lineTo(x, y); }
    g.strokeStyle = "rgba(154,42,28,.9)"; g.lineWidth = 1.4; g.lineJoin = "round"; g.stroke();
    chartTex.needsUpdate = true;
    pen.position.y = 450 - (450 + chartY(chart.i));
  }
  drawChart();

  /* AWARDS: annunciator windows */
  section("awards", 970, 66, 280, 336);
  fpr(984, 72, 252, 252);
  add(slab(252, 252, 10, 4, M.chrome, rr(240, 240, 1)), 1110, 198, 0);
  add(plane(240, 240, M.black), 1110, 198, 0.5);
  const lit = board.annunciator || {}, tiles = [], legendTex = {};
  function legend(str) {
    if (!legendTex[str]) legendTex[str] = canvasTex(220, 220, function (g) {
      g.scale(4, 4);
      const gr = g.createLinearGradient(0, 0, 0, 55);
      gr.addColorStop(0, "#fff5d6"); gr.addColorStop(1, "#efc572");
      g.fillStyle = gr; g.fillRect(0, 0, 55, 55);
      const lines = str.split("|");
      for (let k = 0; k < lines.length; k++) txt(g, lines[k], 27.5, 30.5 + (k - (lines.length - 1) / 2) * 10, "600 8.5px " + LABEL, "#2a1c06");
    });
    return legendTex[str];
  }
  function annTile(tx, ty, size, str, on, start) {
    const tex = legend(str), mat = new Std({ map: tex, color: 0x4b4a46, emissive: 0xffc56e, emissiveMap: tex, emissiveIntensity: 0, roughness: 0.35 });
    add(faceBox(size, size, 7, mat, M.black), tx, ty, 0.5);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xffd27a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    halo.scale.set(size * 2.2, size * 2.2, 1);
    add(halo, tx, ty, 14);
    const l = { mat: mat, halo: halo, on: on, blink: false, level: 0, gain: 1.25, glow: 0.12, start: start, force: false, tile: true, dip: 0 };
    lamps.push(l);
    return l;
  }
  for (let i = 0; i < 16; i++) tiles.push(annTile(994 + (i % 4) * 59 + 27.5, 82 + Math.floor(i / 4) * 59 + 27.5, 55, lit[i] || "SPARE", !!lit[i], 1.3 + rnd(i * 3.7) * 1.1));
  plates.awards = plate(1000, 350, 220, 34, "AWARDS & ACTIVITIES", 14);

  /* PRESENTATIONS: public address unit */
  section("presentations", 970, 424, 280, 250);
  fpr(990, 434, 240, 172);
  add(slab(240, 172, 16, 6, M.pa), 1110, 520, 0);
  add(lathe([[74, 0], [74, 4], [71, 7], [67, 7], [66, 3], [66, 0]], M.chrome), 1076, 520, 16);
  const perfTex = canvasTex(512, 512, function (g) {
    g.fillStyle = "#3a3a35"; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#050505";
    for (let a = 0; a < 30; a++) for (let b = 0; b < 30; b++) { g.beginPath(); g.arc(a * 17.5 + (b % 2 ? 8.75 : 0), b * 17.5, 5.2, 0, TAU); g.fill(); }
  }, true);
  add(disc(66, new Std({ map: perfTex, bumpMap: perfTex, bumpScale: 1.5, roughness: 0.5, metalness: 0.6 })), 1076, 520, 17);
  const volume = knob(1188, 492, 17, 20, 16);
  label(1188, 462, "VOLUME", 9.5, 16);
  const onAir = lamp(1188, 556, 9, "red", false, { z: 16 });
  label(1188, 588, "ON AIR", 9.5, 16);
  plates.presentations = plate(1000, 620, 220, 34, "PRESENTATIONS", 14);

  /* SOFTWARE & PATENTS: flush safe */
  section("software", 1280, 66, 274, 336);
  fpr(1304, 72, 226, 252);
  add(slab(226, 252, 6, 4, M.dark), 1417, 198, 0);
  add(slab(214, 240, 16, 3, M.safe), 1417, 198, 0);
  add(slab(190, 216, 18.5, 2, M.safe), 1417, 198, 0);
  [121, 275].forEach(function (y) {
    const h = mesh(new THREE.CylinderGeometry(7, 7, 34, 20), M.chrome);
    add(h, 1307, y, 10);
  });
  add(lathe([[51, 0], [51, 3], [48, 5.5], [44, 5.5], [43.5, 2], [43.5, 0]], M.chrome), 1392, 206, 18.5);
  const safeDial = add(new THREE.Group(), 1392, 206, 18.5);
  safeDial.add(cylZ(42, 43, 8, M.bakelite, 64));
  const dialTex = canvasTex(512, 512, function (g) {
    g.translate(256, 256); g.scale(256 / 43, 256 / 43);
    g.strokeStyle = ENG;
    for (let i = 0; i < 50; i++) {
      const q1 = polar(41, i * 7.2), q2 = polar(i % 5 ? 36 : 32, i * 7.2);
      g.lineWidth = i % 5 ? 0.7 : 1.4;
      g.beginPath(); g.moveTo(q1[0], q1[1]); g.lineTo(q2[0], q2[1]); g.stroke();
    }
    for (let i = 0; i < 10; i++) { const q = polar(26, i * 36); txt(g, String(i * 10), q[0], q[1] + 2.3, "600 6.5px " + LABEL, ENG); }
  });
  put(disc(43, new Std({ map: dialTex, transparent: true, roughness: 0.4, depthWrite: false }), false), 0, 0, 8.3, safeDial);
  safeDial.add(lathe([[0, 8], [17, 8], [17, 17], [15, 20], [0, 20]], M.chrome, 40));
  const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(-5, 9); tri.lineTo(5, 9); tri.closePath();
  add(extrude(tri, 2, M.redHand, 0), 1392, 150, 18.5);
  add(cylZ(15, 17, 10, M.chrome), 1478, 206, 18.5);
  const safeHandle = add(new THREE.Group(), 1478, 206, 26);
  safeHandle.add(put(slab(14, 70, 8, 7, M.chrome), 0, -28, 0, safeHandle));
  plate(1352, 100, 130, 18, "CIPHER MATERIAL", 9.5, 18.5);
  plates.software = plate(1307, 350, 220, 34, "SOFTWARE & PATENTS", 14);
  const safe = { a: 0, target: 0, h: 0, ht: 0 };

  /* centre bay: clock, incident counter, SCRAM, switches */
  fpc(800, 262, 68);
  const ck = add(new THREE.Group(), 800, 262, 0);
  ck.add(lathe([[68, 0], [68, 8], [65, 12], [61, 12], [59, 9], [59, 1]], M.chrome));
  const clockTex = canvasTex(512, 512, function (g) {
    g.translate(256, 256); g.scale(256 / 59, 256 / 59);
    const gr = g.createRadialGradient(0, -12, 0, 0, 0, 59);
    gr.addColorStop(0, "#efe9d4"); gr.addColorStop(0.75, "#dcd5bb"); gr.addColorStop(1, "#bdb69c");
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 59, 0, TAU); g.fill();
    age(g, 59, 4.4);
    g.strokeStyle = INK;
    for (let i = 0; i < 60; i++) {
      const c1 = polar(55, i * 6), c2 = polar(i % 5 ? 51 : 45, i * 6);
      g.lineWidth = i % 5 ? 0.8 : 2.4;
      g.beginPath(); g.moveTo(c1[0], c1[1]); g.lineTo(c2[0], c2[1]); g.stroke();
    }
    txt(g, "SYNCHRONOUS", 0, 26, "500 7px " + LABEL, "#4a463d", "center", 1.5);
  });
  put(disc(59, faceMat(clockTex)), 0, 0, 1.5, ck);
  function hand(w, back, len, mat, z) {
    const g = put(new THREE.Group(), 0, 0, z, ck);
    put(box(w, back + len, 0.8, mat), 0, (len - back) / 2, 0, g);
    return g;
  }
  const hands = { h: hand(4.5, 6, 30, M.ink, 4), m: hand(3, 8, 44, M.ink, 5.5), s: hand(1.2, 12, 48, M.redHand, 7) };
  put(cylZ(3.5, 4, 5, M.bakelite, 20), 0, 0, 4, ck);
  put(cap(59, 6, glass(), false), 0, 0, 8, ck);

  plate(700, 346, 200, 18, "DAYS WITHOUT INCIDENT", 10);
  const days = counter(748, 374, "1337");

  const hazTex = canvasTex(336, 336, function (g) {
    g.fillStyle = "#a8902f"; g.fillRect(0, 0, 336, 336);
    g.translate(168, 168); g.rotate(Math.PI / 4);
    g.fillStyle = "#171715";
    for (let i = -10; i < 10; i++) g.fillRect(i * 60, -400, 30, 800);
  }, true);
  fpr(716, 436, 168, 168);
  add(faceBox(168, 168, 6, new Std({ map: hazTex, roughness: 0.6, bumpMap: noise(4), bumpScale: 0.6 }), M.black), 800, 520, 0);
  add(lathe([[67, 0], [67, 8], [64, 10], [52, 10], [52, 0]], M.black), 800, 520, 6);
  const scramCollar = add(lathe([[53, 0], [53, 12], [51, 15], [47, 15], [46, 11], [46, 0]], M.chrome), 800, 520, 6);
  const scramBtn = add(lathe([[0, 0], [43.5, 0], [43.5, 12], [41, 18], [34, 22.5], [20, 25.5], [0, 26.5]], M.red), 800, 520, 14);
  const guard = add(new THREE.Group(), 800, 452, 7);
  const gb = new THREE.BoxGeometry(124, 136, 46);
  put(mesh(gb, M.guard, false), 0, -68, 23, guard);
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xc9d4ce, transparent: true, opacity: 0.55 });
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(gb), edgeMat);
  put(edges, 0, -68, 23, guard);
  const hinge = mesh(new THREE.CylinderGeometry(4.5, 4.5, 64, 16), M.chrome);
  hinge.rotation.z = Math.PI / 2;
  add(hinge, 800, 451, 8);
  plate(722, 614, 156, 22, "REACTOR SCRAM", 12);
  const scramSt = { guard: 0, guardV: 0, open: false, down: false, z: 14 };

  const setLtg = toggle(690, 664, true);
  label(741, 668, "PANEL LTG", 9.5);
  const setTest = toggle(822, 664, false);
  label(874, 668, "LAMP TEST", 9.5);

  /* right lower bay: loop instruments (decor) */
  plate(1352, 436, 130, 20, "PRIMARY LOOP", 10);
  gauge(1348, 526, 50, { label: "CORE TEMP", unit: "°F × 100", min: 0, max: 12, major: 6, value: 5.7, red: 10, jit: 1.6, dur: 5 });
  gauge(1486, 526, 50, { label: "COOLANT", unit: "GPM × 1000", min: 0, max: 8, major: 4, value: 5.1, red: 7, jit: 2.4, dur: 3.7 });
  ["green", "green", "amber", "red", "red"].forEach(function (c, i) {
    lamp(1322 + i * 48, 626, 9, c, i < 3, { blink: i === 2, start: 1.5 + i * 0.12 });
    toggle(1322 + i * 48, 664, i !== 3);
  });

  /* ---------- benchboard: a sloped section of controls, then a flat ledge ---------- */
  const LEDGE = 772, SLOPE_Z = 210, LEDGE_Z = 545, SLOPE_LEN = Math.hypot(LEDGE - 708, SLOPE_Z - 4);
  const slopeG = add(new THREE.Group(), 800, 708, 4, root);
  slopeG.rotation.x = -(Math.PI / 2 - Math.atan2(LEDGE - 708, SLOPE_Z - 4));
  const slopeIn = put(new THREE.Group(), 0, -450, 0, slopeG);
  const slopeR = region(slopeIn, -40, 0, 1640, SLOPE_LEN, 2, 7);
  use(slopeR);
  [-40, 335, 645, 955, 1265, 1640].forEach(function (x, i, a) { if (i < 5) panelPlate(x, 0, a[i + 1], SLOPE_LEN); });
  /* a row of pistol-grip control switches, each with its red and green lamp; two to a panel, centred on it */
  const selectors = [];
  ["RCP 1A", "RCP 1B", "FW PUMP A", "FW PUMP B", "ROD GRP 1", "ROD GRP 2", "GEN BKR", "AUX FEED", "PZR HTR", "LETDOWN"].forEach(function (name, i) {
    const x = [182, 490, 800, 1110, 1417][i >> 1] + (i % 2 ? 67 : -67), on = rnd(i * 3.3 + 1) > 0.35;
    const red = lamp(x - 15, 36, 6, "red", on, { start: 1.6 + i * 0.07 }), green = lamp(x + 15, 36, 6, "green", !on, { start: 1.6 + i * 0.07 });
    fpc(x, 104, 27, true);
    add(lathe([[0, 0], [27, 0], [27, 3], [24, 5], [0, 5]], M.bakelite, 32), x, 104, 0);
    const h = add(new THREE.Group(), x, 104, 5);
    h.add(cylZ(9, 11, 9, M.bakelite, 20));
    put(slab(15, 50, 15, 6, M.bakelite), 0, 5, 8, h);
    h.rotation.z = on ? -0.6 : 0.6;
    plate(x - 46, 152, 92, 18, name, 9.5);
    selectors.push({ g: h, on: on, red: red, green: green, a: h.rotation.z, v: 0, name: name });
  });
  use(null);
  const ledgeMat = new Std({ color: 0x29302c, roughness: 0.46, metalness: 0.1, bumpMap: noise(0.012), bumpScale: 0.35 });
  (function () {
    const s = new THREE.Shape(), W38 = Math.cos(38 * D2R) / Math.sin(38 * D2R);
    s.moveTo(30 - SLOPE_Z * W38 - 800, SLOPE_Z - 6); s.lineTo(1570 + SLOPE_Z * W38 - 800, SLOPE_Z - 6);
    s.lineTo(1570 + 394 * W38 - 800, 394); s.lineTo(1570 + 394 * W38 - 60 - 800, LEDGE_Z); s.lineTo(30 - 394 * W38 + 60 - 800, LEDGE_Z); s.lineTo(30 - 394 * W38 - 800, 394);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 26, bevelEnabled: false });
    g.rotateX(Math.PI / 2);
    const m = mesh(g, [ledgeMat, M.dark]);
    add(m, 800, LEDGE, 0);
    add(box(2300, 28, 5, M.steel), 800, LEDGE + 14, LEDGE_Z - 1);
    const body = mesh(new THREE.BoxGeometry(2300, 750, LEDGE_Z - 60), M.paint);
    add(body, 800, LEDGE + 26 + 375, (LEDGE_Z - 60) / 2 - 20);
  })();

  /* ---------- side wings: more of the plant, angled toward the operator ---------- */
  function wing(side, seed) {
    const hx = side < 0 ? 30 : 1570, W = 640, x0 = side < 0 ? hx - W : hx, x1 = x0 + W, xs = [x0, x0 + W / 2, x1];
    const pivot = add(new THREE.Group(), hx, 450, 0, root);
    pivot.rotation.y = -side * 38 * D2R;
    const inner = put(new THREE.Group(), -(hx - 800), 0, 0, pivot), r = region(inner, x0, 40, x1, 1540, 1.5, seed);
    use(r);
    for (let i = 0; i < 2; i++) {
      panelPlate(xs[i], 40, xs[i + 1], 412); panelPlate(xs[i], 412, xs[i + 1], 704); panelPlate(xs[i], 704, xs[i + 1], 1540);
      screw(xs[i] + 16, 56, 0, 4.5, i * 40 + seed * 9); screw(xs[i + 1] - 16, 56, 0, 4.5, i * 70); screw(xs[i] + 16, 690, 0, 4.5, 25 + seed); screw(xs[i + 1] - 16, 690, 0, 4.5, i * 55);
      add(box(8, 70, 14, M.chrome), xs[i + 1] - 28, 1080, 0);
      r.tags.push({ x: xs[i] + 30, y: 62, text: (side < 0 ? "1A-0" : "1E-0") + (i + 1) });
    }
    add(box(W, 1500, 300, M.black), (x0 + x1) / 2, 790, -312);
    add(box(W, 344, 70, M.soffit), (x0 + x1) / 2, -132, -8);
    return r;
  }
  const wingL = wing(-1, 3), wingR = wing(1, 5);
  function miniRec(cx, cy, w, h, seed) {
    fpr(cx - w / 2, cy - h / 2, w, h);
    add(slab(w, h, 10, 4, M.chrome, rr(w - 14, h - 14, 2)), cx, cy, 0);
    add(plane(w - 14, h - 14, new Std({ color: 0x202422, roughness: 0.7 })), cx, cy, 1.2);
    const pw = w - 34, ph = h - 34, tex = canvasTex(pw * 3, ph * 3, function (g) {
      g.scale(3, 3);
      g.fillStyle = "#e2dac1"; g.fillRect(0, 0, pw, ph);
      g.strokeStyle = "#a89f82"; g.lineWidth = 0.5; g.beginPath();
      for (let x = 0; x < pw; x += 14) { g.moveTo(x, 0); g.lineTo(x, ph); }
      for (let y = 0; y < ph; y += 14) { g.moveTo(0, y); g.lineTo(pw, y); }
      g.stroke();
      ["rgba(154,42,28,.9)", "rgba(36,70,120,.85)"].forEach(function (c, k) {
        g.strokeStyle = c; g.lineWidth = 1.1; g.beginPath();
        for (let x = 0; x <= pw * 0.86; x += 2) { const y = ph * (0.35 + k * 0.3) + Math.sin(x * 0.11 + seed + k) * ph * 0.1 + Math.sin(x * 0.37 + seed * 2) * ph * 0.05; if (x) g.lineTo(x, y); else g.moveTo(x, y); }
        g.stroke();
      });
    }, true);
    add(plane(pw, ph, faceMat(tex, { roughness: 0.85 })), cx, cy, 2.5);
    add(box(2, ph, 2, M.steel), cx + pw * 0.36, cy, 5);
    add(plane(pw, ph, glass(), false), cx, cy, 8);
  }
  /* left wing: a mimic of the primary system painted on the panel, then feedwater */
  use(wingL);
  wingL.extra = function (g) {
    function line(c, pts) { g.strokeStyle = c; g.lineWidth = 6; g.lineJoin = "round"; g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke(); }
    function vessel(x, y, w, h, name) {
      g.fillStyle = "#39443e"; g.strokeStyle = "#d8d3bd"; g.lineWidth = 2.5;
      g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, Math.min(w, h) / 2.2); g.fill(); g.stroke();
      txt(g, name, x, y + 5, "600 13px " + LABEL, "#d8d3bd", "center", 1);
    }
    line("#a8372a", [[-290, 200], [-130, 200], [-130, 170]]); line("#a8372a", [[-290, 200], [-450, 200], [-450, 170]]);
    line("#2f5f8a", [[-130, 130], [-130, 96], [-70, 96], [-70, 300], [-290, 300], [-290, 262]]);
    line("#2f5f8a", [[-450, 130], [-450, 96], [-510, 96], [-510, 300], [-290, 300]]);
    line("#c9c2a0", [[-250, 150], [-250, 200]]);
    vessel(-290, 222, 70, 120, "RX"); vessel(-130, 150, 56, 86, "SG-B"); vessel(-450, 150, 56, 86, "SG-A"); vessel(-250, 128, 34, 56, "");
    txt(g, "PZR", -250, 92, "600 10px " + LABEL, "#d8d3bd", "center", 1);
    txt(g, "RCP 1B", -70, 252, "600 10px " + LABEL, "#d8d3bd", "left", 1); txt(g, "RCP 1A", -574, 252, "600 10px " + LABEL, "#d8d3bd", "left", 1);
  };
  [[-70, 220, "green"], [-510, 220, "green"], [-130, 150 - 58, "amber"], [-450, 150 - 58, "amber"], [-290, 150, "white"], [-250, 228, "red"]].forEach(function (l, i) {
    lamp(l[0] + (i > 3 ? 46 : 0), l[1], 5.5, l[2], i !== 5, { start: 1.8 + i * 0.1 });
  });
  plate(-400, 350, 220, 34, "PRIMARY SYSTEM", 14);
  gauge(-205, 508, 46, { label: "SG-A LEVEL", unit: "PERCENT", min: 0, max: 100, major: 5, value: 62, jit: 1.2, dur: 6.3 });
  gauge(-80, 508, 46, { label: "SG-B LEVEL", unit: "PERCENT", min: 0, max: 100, major: 5, value: 58, jit: 1.5, dur: 4.9 });
  ["green", "green", "amber", "red"].forEach(function (c, i) { lamp(-212 + i * 46, 588, 7, c, i < 2, { start: 1.7 + i * 0.1 }); });
  plate(-250, 620, 220, 34, "STEAM GENERATORS", 13);
  gauge(-525, 508, 46, { label: "FEED FLOW", unit: "LB/HR × 10⁶", min: 0, max: 5, major: 5, value: 3.1, red: 4.4, jit: 2, dur: 4.1 });
  gauge(-400, 508, 46, { label: "STEAM FLOW", unit: "LB/HR × 10⁶", min: 0, max: 5, major: 5, value: 3.0, red: 4.4, jit: 2.2, dur: 5.6 });
  for (let i = 0; i < 4; i++) toggle(-532 + i * 46, 590, i !== 1);
  plate(-570, 620, 220, 34, "FEEDWATER", 14);
  /* right wing: nuclear instruments, alarms, the turbine and the buses */
  use(wingR);
  miniRec(1730, 136, 220, 116, 1); miniRec(1730, 268, 220, 116, 4);
  plate(1620, 350, 220, 34, "NUCLEAR INSTRUMENTS", 12.5);
  fpr(1617, 437, 226, 172);
  add(slab(226, 172, 10, 4, M.chrome, rr(214, 160, 1)), 1730, 523, 0);
  add(plane(214, 160, M.black), 1730, 523, 0.5);
  ["HI FLUX", "LO FLOW", "SG LVL|HI", "CONT|PRESS", "ROD|DROP", "TURB|TRIP", "FW PUMP|TRIP", "DG|START", "PZR LVL|LO", "RCP|VIB", "BUS A|UV", "SPARE"].forEach(function (str, i) {
    annTile(1626 + (i % 4) * 53 + 24.5, 446 + Math.floor(i / 4) * 53 + 24.5, 49, str, i === 9, 2.2);
  });
  plate(1620, 620, 220, 34, "PLANT ALARMS", 14);
  [["TURB SPEED", "RPM × 100", 18, 20], ["COND VAC", "IN. HG", 27, 30], ["GEN LOAD", "MW", 148, 200], ["GEN MVAR", "MVAR", 22, 100]].forEach(function (d, i) {
    gauge(1985 + (i % 2) * 128, 138 + Math.floor(i / 2) * 124, 42, { label: d[0], unit: d[1], min: 0, max: d[3], major: 5, value: d[2], jit: 1 + i * 0.4, dur: 4 + i });
  });
  plate(1940, 350, 220, 34, "TURBINE GENERATOR", 13);
  gauge(1985, 508, 46, { label: "BUS A", unit: "KV", min: 0, max: 5, major: 5, value: 4.16, jit: 0.4, dur: 7 });
  gauge(2113, 508, 46, { label: "BUS B", unit: "KV", min: 0, max: 5, major: 5, value: 4.1, jit: 0.5, dur: 8 });
  for (let i = 0; i < 4; i++) toggle(1980 + i * 46, 590, i !== 2);
  plate(1940, 620, 220, 34, "ELECTRICAL", 14);
  use(null);
  plate(640, 2, 320, 30, "UNIT 1  ·  REACTOR CONTROL", 15, 62);

  /* ---------- the room ---------- */
  (function room() {
    function surf(w, h, mat, x, y, z, rx, ry) {
      const m = plane(w, h, mat, false);
      m.receiveShadow = true; m.rotation.set(rx, ry, 0);
      return add(m, x, y, z, root);
    }
    const wallMat = new Std({ map: wallTex, roughness: 0.8 });
    surf(9000, 6000, new Std({ map: floorTex, roughness: 0.34 }), 800, 1540, 2600, -Math.PI / 2, 0);
    surf(9000, 6000, new Std({ map: ceilTex, roughness: 0.95 }), 800, -304, 2600, Math.PI / 2, 0);
    surf(9000, 1844, wallMat, 800, 618, -330, 0, 0);
    surf(9000, 1844, wallMat, 800, 618, 5600, 0, Math.PI);
    surf(6000, 1844, wallMat, -2400, 618, 2600, 0, Math.PI / 2);
    surf(6000, 1844, wallMat, 4000, 618, 2600, 0, -Math.PI / 2);
    [750, 2100, 3450].forEach(function (z) { [-500, 800, 2100].forEach(function (x) {
      const f = mesh(new THREE.BoxGeometry(1200, 14, 600), [M.dark, M.dark, M.dark, fixMat, M.dark, M.dark], false);
      add(f, x, -296, z, root);
    }); });
  })();

  /* ---------- on the ledge ---------- */
  const DESK = LEDGE;
  function deskGroup(x, z, ry) { const g = add(new THREE.Group(), x, DESK, z, root); g.rotation.y = ry || 0; return g; }

  /* telephone */
  const phone = deskGroup(250, 405, 0.22);
  phone.scale.setScalar(0.82);
  /* simple stand-ins, replaced by the modelled parts once those have loaded */
  const standIn = { phone: [], cup: [] };
  (function () {
    const s = new THREE.Shape();
    s.moveTo(-82, 0); s.lineTo(84, 0); s.lineTo(84, 22); s.lineTo(-12, 90); s.lineTo(-64, 90); s.lineTo(-82, 60); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 196, bevelEnabled: true, bevelThickness: 9, bevelSize: 8, bevelOffset: -8, bevelSegments: 5, curveSegments: 4 });
    g.rotateY(-Math.PI / 2);
    g.computeBoundingBox();
    g.translate(-(g.boundingBox.min.x + g.boundingBox.max.x) / 2, 0, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - 0.24 * Math.min(1, Math.max(0, p.getY(i) / 90))));
    g.computeVertexNormals();
    standIn.phone.push(mesh(g, M.phone));
    phone.add(standIn.phone[0]);
  })();
  const dial = put(new THREE.Group(), 0, 57.2, 36.9, phone);
  dial.rotation.x = -0.955;
  dial.add(lathe([[0, 0], [47, 0], [47, 2.5], [45, 4], [0, 4]], M.chrome));
  const digitTex = canvasTex(512, 512, function (g) {
    g.translate(256, 256); g.scale(256 / 44, 256 / 44);
    g.fillStyle = "#d8d1ba"; g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.fill();
    const digits = "1234567890";
    for (let i = 0; i < 10; i++) { const a = (-55 - 30 * i) * D2R; txt(g, digits[i], 32 * Math.cos(a), 32 * Math.sin(a) + 3.6, "600 10px " + LABEL, "#1d1b17"); }
  });
  put(disc(44, faceMat(digitTex)), 0, 0, 4.2, dial);
  const wheel = put(new THREE.Group(), 0, 0, 5, dial);
  (function () {
    const s = new THREE.Shape(); s.absarc(0, 0, 43, 0, TAU, false);
    const c = new THREE.Path(); c.absarc(0, 0, 17, 0, TAU, true); s.holes.push(c);
    for (let i = 0; i < 10; i++) { const a = (55 + 30 * i) * D2R, h = new THREE.Path(); h.absarc(32 * Math.cos(a), 32 * Math.sin(a), 6.8, 0, TAU, true); s.holes.push(h); }
    wheel.add(extrude(s, 3, M.bakelite, 0.6));
  })();
  put(cylZ(16.5, 16.5, 4.5, M.cream, 32), 0, 0, 4.2, dial);
  put(box(4, 14, 5, M.chrome), 34, -30, 6, dial).rotation.z = 0.85;
  /* cradle and handset */
  [-46, 46].forEach(function (x) { [-58, -12].forEach(function (z) { const h = mesh(new THREE.BoxGeometry(26, 22, 9), M.bakelite); put(h, x, 96, z, phone); standIn.phone.push(h); }); });
  const handset = put(new THREE.Group(), 0, 104, -35, phone);
  (function () {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-98, 4, 0), new THREE.Vector3(0, 40, 0), new THREE.Vector3(98, 4, 0));
    const grip = mesh(new THREE.TubeGeometry(curve, 24, 12, 14), M.bakelite);
    grip.scale.z = 1.25; handset.add(grip);
    [-1, 1].forEach(function (sgn) {
      const c = mesh(new THREE.CylinderGeometry(30, 27, 24, 32), M.bakelite); put(c, sgn * 104, -4, 0, handset);
      const d = mesh(new THREE.SphereGeometry(30, 32, 12, 0, TAU, 0, Math.PI / 2), M.bakelite); d.scale.y = 0.55; put(d, sgn * 104, 8, 0, handset);
    });
  })();
  (function cord() {
    const path = new THREE.CubicBezierCurve3(new THREE.Vector3(-104, 88, -35), new THREE.Vector3(-150, 20, -40), new THREE.Vector3(-150, 4, 60), new THREE.Vector3(-215, 6, 120));
    class Coil extends THREE.Curve {
      getPoint(t, target) {
        const p = path.getPoint(t), tan = path.getTangent(t), n = new THREE.Vector3(0, 1, 0).cross(tan).normalize(), b = tan.clone().cross(n);
        const a = t * TAU * 30, r = 5.5 * Math.min(1, t * 12, (1 - t) * 12 + 0.2);
        return (target || new THREE.Vector3()).copy(p).addScaledVector(n, Math.cos(a) * r).addScaledVector(b, Math.sin(a) * r);
      }
    }
    const coil = mesh(new THREE.TubeGeometry(new Coil(), 520, 1.9, 6), new Std({ color: 0x181614, roughness: 0.5 }));
    coil.userData.skip = true;
    phone.add(coil);
  })();
  const phoneSt = { ring: 0, dial: 0, wind: 0, phase: 0 };

  /* log book */
  const book = deskGroup(760, 392, -0.04);
  put(mesh(new THREE.BoxGeometry(356, 5, 240), M.leather), 0, 2.5, 0, book);
  function pageH(s) { return 5 + 9 * Math.sin(Math.min(1, s * 4) * Math.PI / 2) * (1 - 0.5 * s); }
  function pageGeo(sign) {
    const g = new THREE.PlaneGeometry(162, 218, 14, 1);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const s = (p.getX(i) + 81) / 162; p.setX(i, sign * s * 162); p.setY(i, pageH(s)); }
    if (sign < 0) { const idx = g.index.array; for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } }
    g.computeVertexNormals();
    return g;
  }
  function pageTex(left, seed, rows) {
    const st = { seed: seed, rows: rows };
    const t = canvasTex(405, 545, function (g, w, h) {
      const gr = g.createLinearGradient(0, 0, w, 0), a = left ? 1 : 0;
      gr.addColorStop(a, "#a59d82"); gr.addColorStop(Math.abs(a - 0.1), "#d9d1b6"); gr.addColorStop(Math.abs(a - 0.5), "#e8e1ca"); gr.addColorStop(1 - a, "#c9c1a5");
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const mx = left ? 70 : 58;
      g.strokeStyle = "rgba(163,53,42,.6)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(mx, 0); g.lineTo(mx, h); g.stroke();
      for (let r = 0; r < 11; r++) {
        const y = 62 + r * 44;
        g.strokeStyle = "rgba(111,143,160,.6)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(14, y); g.lineTo(w - 14, y); g.stroke();
        if (r >= st.rows) continue;
        g.strokeStyle = "rgba(27,37,64,.85)"; g.lineWidth = 1.9; g.beginPath();
        let x = 20, n = 0;
        const end = w - 30 - rnd(st.seed + r * 9.1) * 150;
        while (x < end) {
          if (n === 1) x = mx + 12;
          const wl = n === 0 ? 38 : 22 + rnd(st.seed + r * 7 + n * 3.1) * 60;
          g.moveTo(x, y - 3);
          for (let q = x; q < x + wl; q += 4.2) g.lineTo(q, y - 3 - Math.abs(Math.sin(q * 0.7 + st.seed + r)) * (3 + 9 * rnd(st.seed + q + r)));
          x += wl + 12; n++;
        }
        g.stroke();
      }
    }, true);
    t.userData.st = st;
    return t;
  }
  const pg = { left: pageTex(true, 1, 10), right: pageTex(false, 2, 3), front: pageTex(false, 2, 3), back: pageTex(true, 3, 10), n: 3, t: -1 };
  put(mesh(pageGeo(-1), faceMat(pg.left, { roughness: 0.9, color: 0xb9b9b9 })), 0, 0, 0, book).material.map.repeat.x = -1;
  pg.left.wrapS = THREE.RepeatWrapping;
  put(mesh(pageGeo(1), faceMat(pg.right, { roughness: 0.9, color: 0xb9b9b9 })), 0, 0, 0, book);
  [-1, 1].forEach(function (sgn) { put(mesh(new THREE.BoxGeometry(160, 5, 216), M.cream), sgn * 82, 6.5, 0, book); });
  const flipper = put(new THREE.Group(), 0, 9, 0, book);
  (function () {
    const g = new THREE.PlaneGeometry(162, 218, 1, 1); g.rotateX(-Math.PI / 2); g.translate(81, 0, 0);
    flipper.add(mesh(g, faceMat(pg.front, { roughness: 0.9, color: 0xb9b9b9 })));
    const g2 = g.clone(); g2.rotateZ(Math.PI); g2.rotateY(Math.PI); g2.translate(0, -0.3, 0);
    const uv = g2.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getX(i), 1 - uv.getY(i));
    flipper.add(mesh(g2, faceMat(pg.back, { roughness: 0.9, color: 0xb9b9b9 })));
    flipper.visible = false;
  })();
  const ribbon = mesh(new THREE.BoxGeometry(5, 0.6, 250), new Std({ color: 0x7a1f18, roughness: 0.7 }));
  put(ribbon, 9, 10.5, 12, book); ribbon.rotation.y = 0.03;
  const penG = deskGroup(1000, 450, 0.5);
  (function () {
    const b = mesh(new THREE.CylinderGeometry(4.6, 4.6, 98, 16), new Phys({ color: 0x0d0d0c, roughness: 0.25, clearcoat: 1 })); b.rotation.z = Math.PI / 2; put(b, 0, 4.6, 0, penG);
    const t = mesh(new THREE.ConeGeometry(4.2, 16, 16), M.chrome); t.rotation.z = Math.PI / 2; put(t, -57, 4.6, 0, penG);
    const r = mesh(new THREE.CylinderGeometry(4.8, 4.8, 4, 16), M.chrome); r.rotation.z = Math.PI / 2; put(r, 14, 4.6, 0, penG);
    put(mesh(new THREE.BoxGeometry(32, 1.6, 2.6), M.chrome), 32, 9.8, 0, penG);
  })();

  /* coffee */
  const cup = deskGroup(1170, 385, -0.5);
  cup.add((function () { const m = lathe([[0, 0], [40, 0], [84, 10], [85, 12], [82, 13], [40, 4.5], [0, 4.5]], M.ceramic); m.geometry.rotateX(-Math.PI / 2); standIn.cup.push(m); return m; })());
  const cupBody = put(new THREE.Group(), 0, 4.5, 0, cup);
  (function () {
    const pts = [[0, 0], [30, 0], [37, 4], [46, 58], [47, 60], [45.5, 60.5], [44, 59], [35.5, 8], [0, 6]];
    const m = lathe(pts, M.ceramic); m.geometry.rotateX(-Math.PI / 2); cupBody.add(m); standIn.cup.push(m);
    const band = lathe([[42.4, 36], [44.3, 47]], M.green); band.geometry.rotateX(-Math.PI / 2); band.castShadow = false; cupBody.add(band);
    const c = mesh(new THREE.CircleGeometry(43, 40), M.coffee); c.rotation.x = -Math.PI / 2; put(c, 0, 52, 0, cupBody);
    const h = mesh(new THREE.TorusGeometry(17, 5, 12, 24, Math.PI), M.ceramic); h.rotation.z = -Math.PI / 2; put(h, 43, 31, 0, cupBody); standIn.cup.push(h);
  })();
  const cupSt = { rattle: 0 };

  /* ---------- modelled parts: built and baked in Blender by tools/build_hero.py ---------- */
  if (!weak) (function () {
    const dir = new URL("../assets/", import.meta.url).href;
    new GLTFLoader().load(dir + "hero.glb", function (gltf) {
      new THREE.TextureLoader().load(dir + "hero_bake.jpg", function (bake) {
        /* red: baked occlusion. green: roughness, with the smudges and polished edges of use. */
        bake.flipY = false; bake.colorSpace = THREE.NoColorSpace; bake.anisotropy = 4;
        function baked(m) { m.aoMap = bake; m.aoMapIntensity = 1; m.roughnessMap = bake; m.roughness = 1; return m; }
        const mats = {
          phone: baked(new Phys({ color: 0x0f0e0d, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.7 })),
          ceramic: baked(new Phys({ color: 0xdcd7c7, clearcoat: 0.8, clearcoatRoughness: 0.1 })),
          red: baked(new Phys({ color: 0xb3261a, clearcoat: 1, clearcoatRoughness: 0.14 })),
          metal: baked(new Std({ color: 0xd3d1c8, metalness: 1 })),
          contact: new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: bake, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
        };
        function part(name, mat, parent) {
          const src = gltf.scene.getObjectByName(name);
          if (!src) return null;
          const m = new THREE.Mesh(src.geometry, mats[mat]);
          m.castShadow = m.receiveShadow = mat !== "contact";
          parent.add(m);
          return m;
        }
        function clear(list) { list.forEach(function (m) { m.parent.remove(m); m.geometry.dispose(); }); }
        clear(standIn.phone); clear(standIn.cup); clear(handset.children.slice()); clear(wheel.children.slice());
        part("phone_body", "phone", phone); part("phone_handset", "phone", handset); part("phone_wheel", "phone", wheel);
        part("phone_contact", "contact", phone);
        part("cup_saucer", "ceramic", cup); part("cup_body", "ceramic", cupBody); part("cup_spoon", "metal", cup);
        part("cup_contact", "contact", cup);
        const btn = gltf.scene.getObjectByName("scram_button"), collar = gltf.scene.getObjectByName("scram_collar");
        if (btn) { scramBtn.geometry.dispose(); scramBtn.geometry = btn.geometry; scramBtn.material = mats.red; }
        if (collar) { scramCollar.geometry.dispose(); scramCollar.geometry = collar.geometry; scramCollar.material = mats.metal; }
      });
    }, undefined, function () { /* the stand-ins stay */ });
  })();

  /* ---------- the ledge top: worn linoleum with the marks of long shifts ---------- */
  (function () {
    const X0 = -500, X1 = 2100, Z0 = 200, Z1 = 550, W = X1 - X0, H = Z1 - Z0;
    function draw(g, k, rm) {
      let q = 9.1, i;
      const rn = function () { q += 1.618; return rnd(q); };
      g.scale(k, -k); g.translate(-X0, -Z1);
      g.fillStyle = rm ? "rgb(0,128,14)" : "#2b332e"; g.fillRect(X0, Z0, W, H);
      for (i = 0; i < 2600; i++) {
        const x = X0 + rn() * W, z = Z0 + rn() * H, l = 6 + rn() * 26, pale = rn() > 0.45;
        g.strokeStyle = rm ? "rgba(0,150,14,.3)" : (pale ? "rgba(120,135,120,.10)" : "rgba(8,12,9,.16)"); g.lineWidth = 0.8 + rn() * 2.2;
        g.beginPath(); g.moveTo(x, z); g.quadraticCurveTo(x + l * 0.5, z + rn() * 8 - 4, x + l, z + rn() * 6 - 3); g.stroke();
      }
      /* worn pale along the front edge, where forearms rest */
      for (i = 0; i < 26; i++) {
        const x = 150 + rn() * 1300, z = 480 + rn() * 70, r = 50 + rn() * 110, gr = g.createRadialGradient(x, z, 0, x, z, r), c = rm ? "0,200,14" : "130,145,130";
        gr.addColorStop(0, "rgba(" + c + ",.13)"); gr.addColorStop(1, "rgba(" + c + ",0)");
        g.fillStyle = gr; g.fillRect(x - r, z - r, 2 * r, 2 * r);
      }
      for (i = 0; i < 260; i++) {
        const x = X0 + rn() * W, z = Z0 + rn() * H, a = rn() * TAU, l = 5 + rn() * rn() * 110;
        g.strokeStyle = rm ? "rgba(0,205,14,.5)" : "rgba(160,172,160," + (0.08 + rn() * 0.2) + ")"; g.lineWidth = 0.4 + rn() * 0.6;
        g.beginPath(); g.moveTo(x, z); g.lineTo(x + Math.cos(a) * l, z + Math.sin(a) * l); g.stroke();
      }
      /* rings left by the cup, a cigarette burn, pencil marks */
      [[1222, 428, 40, 0.42], [1092, 470, 40, 0.26], [1130, 318, 39, 0.2], [880, 300, 40, 0.14]].forEach(function (c) {
        g.strokeStyle = rm ? "rgba(0,60,14," + (c[3] * 1.6) + ")" : "rgba(64,40,20," + c[3] + ")"; g.lineWidth = 2.6;
        g.beginPath(); g.arc(c[0], c[1], c[2], rn() * TAU, rn() * TAU + 4.6); g.stroke();
        g.lineWidth = 0.8; g.beginPath(); g.arc(c[0] + 1, c[1] + 1, c[2] - 3, 0, TAU); g.stroke();
      });
      if (!rm) {
        const b = g.createRadialGradient(1392, 420, 0, 1392, 420, 11);
        b.addColorStop(0, "rgba(10,6,3,.9)"); b.addColorStop(0.5, "rgba(70,40,15,.5)"); b.addColorStop(1, "rgba(70,40,15,0)");
        g.fillStyle = b; g.fillRect(1380, 408, 24, 24);
        g.strokeStyle = "rgba(170,175,165,.22)"; g.lineWidth = 0.7;
        for (i = 0; i < 5; i++) { g.beginPath(); g.moveTo(560 + i * 9, 300 + rn() * 5); g.lineTo(566 + i * 9, 326 + rn() * 5); g.stroke(); }
      }
    }
    const tex = canvasTex(Math.round(W * 1.2), Math.round(H * 1.2), function (g) { draw(g, 1.2, false); }, true);
    const rm = canvasTex(Math.round(W * 0.6), Math.round(H * 0.6), function (g) { draw(g, 0.6, true); }, true);
    rm.colorSpace = THREE.NoColorSpace;
    [tex, rm].forEach(function (t) { t.repeat.set(1 / W, 1 / H); t.offset.set(-(X0 - 800) / W, -Z0 / H); });
    ledgeMat.color.set(0xffffff); ledgeMat.map = tex; ledgeMat.roughnessMap = rm; ledgeMat.metalnessMap = rm; ledgeMat.roughness = 1; ledgeMat.metalness = 1;
  })();

  /* ---------- traces of the people who work here ---------- */
  /* embossed label tape */
  function dymo(x, y, str, color, z, rot) {
    const w = Math.ceil(str.length * 5.6 + 12), h = 10, K = 6;
    const tex = canvasTex(w * K, h * K, function (g) {
      g.scale(K, K);
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, color[1]); gr.addColorStop(0.5, color[0]); gr.addColorStop(1, color[1]);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.shadowColor = "rgba(255,255,255,.5)"; g.shadowBlur = 2;
      txt(g, str, w / 2, 7.6, "600 7.5px " + LABEL, "#f3f1e8", "center", 1);
    });
    const m = add(plane(w, h, faceMat(tex, { roughness: 0.3 }), false), x, y, (z || 0) + 0.5);
    m.rotation.z = (rot || 0) * D2R;
    return m;
  }
  /* a note on masking tape */
  function tapeNote(x, y, w, h, lines, rot, z) {
    const K = 5, tex = canvasTex(w * K, h * K, function (g) {
      g.scale(K, K);
      g.beginPath(); g.moveTo(1.5, 0);
      g.lineTo(w - 2, 0);
      for (let i = 0; i <= 8; i++) g.lineTo(w - (i % 2 ? 0.2 : 2.2), h * i / 8);
      g.lineTo(1.5, h);
      for (let i = 8; i >= 0; i--) g.lineTo(i % 2 ? 0.2 : 2.4, h * i / 8);
      g.closePath();
      g.fillStyle = "rgba(214,196,150,.95)"; g.fill();
      g.strokeStyle = "rgba(120,100,60,.25)"; g.lineWidth = 0.4;
      for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(rnd(i + w) * w, 0); g.lineTo(rnd(i * 2 + w) * w, h); g.stroke(); }
      lines.forEach(function (l, i) { txt(g, l, w / 2, h / 2 + 3 + (i - (lines.length - 1) / 2) * 9.5, "8.5px " + STAMP, "#2a2319"); });
    });
    const m = add(plane(w, h, new Std({ map: tex, transparent: true, roughness: 0.85, depthWrite: false }), false), x, y, (z || 0) + 0.5);
    m.rotation.z = (rot || 0) * D2R;
    return m;
  }
  dymo(490, 318, "CH 2  CAL 3-64", ["#8d1a14", "#5d0f0b"], 34);
  dymo(1076, 600, "PAGE ALL  DIAL 7", ["#1a1a18", "#0a0a09"], 16);
  dymo(551, 588, "1 IN / HR", ["#1d3f73", "#122848"], 1.5, -1.5);
  tapeNote(1417, 594, 132, 24, ["CORE TEMP READS HI", "W.O. 4471"], -2.5);
  tapeNote(262, 92, 96, 15, ["TAP GLASS - STICKS"], 3);
  (function () {
    /* procedures binder, spine toward the operator */
    const b = deskGroup(462, 322, 0.09);
    b.scale.set(0.84, 0.7, 0.84);
    put(mesh(new THREE.BoxGeometry(250, 54, 270), new Std({ color: 0x18202a, roughness: 0.7, roughnessMap: scratch(2), bumpMap: noise(3), bumpScale: 1.2 })), 0, 27, 0, b);
    put(mesh(new THREE.BoxGeometry(238, 44, 262), M.cream), 0, 27, -8, b).scale.set(1.035, 1, 1);
    const tex = canvasTex(520, 130, function (g) {
      g.fillStyle = "#e3dcc5"; g.fillRect(0, 0, 520, 130);
      g.fillStyle = "#8d2a1c"; g.fillRect(0, 0, 520, 20);
      txt(g, "EMERGENCY OPERATING", 260, 62, "30px " + STAMP, "#211e19"); txt(g, "PROCEDURES  -  UNIT 1", 260, 104, "30px " + STAMP, "#211e19");
    });
    const l = plane(150, 37, faceMat(tex, { roughness: 0.8 }), false); put(l, 14, 27, 135.4, b);
    [-98, -84].forEach(function (x) { const r = mesh(new THREE.CylinderGeometry(4, 4, 2, 12), M.chrome); r.rotation.x = Math.PI / 2; put(r, x, 27, 135.6, b); });
    /* clipboard with the shift checklist */
    const c = deskGroup(1470, 405, -0.22);
    put(mesh(new THREE.BoxGeometry(222, 5, 300), new Std({ color: 0x64452b, roughness: 0.75, bumpMap: noise(0.03), bumpScale: 0.5 })), 0, 2.5, 0, c);
    const sheet = canvasTex(400, 540, function (g) {
      g.fillStyle = "#e6e0cc"; g.fillRect(0, 0, 400, 540);
      txt(g, "SHIFT TURNOVER CHECKLIST", 200, 64, "22px " + STAMP, "#211e19");
      g.fillStyle = "#211e19"; g.fillRect(40, 78, 320, 2);
      ["ROD POSITION LOGGED", "CHART PAPER CHECKED", "ANNUNCIATORS TESTED", "LOG BOOK SIGNED", "KEYS TRANSFERRED", "COFFEE"].forEach(function (t, i) {
        const y = 128 + i * 52;
        g.strokeStyle = "#211e19"; g.lineWidth = 2; g.strokeRect(44, y - 18, 20, 20);
        if (i < 4) { g.beginPath(); g.moveTo(47, y - 8); g.lineTo(53, y - 1); g.lineTo(68, y - 24); g.stroke(); }
        txt(g, t, 80, y, "19px " + TYPE, "#211e19", "left");
      });
    });
    const sh = plane(200, 270, faceMat(sheet, { roughness: 0.9, color: 0xc4c4c4 }), false);
    sh.rotation.x = -Math.PI / 2; sh.receiveShadow = true; put(sh, 0, 5.6, 8, c);
    put(mesh(new THREE.BoxGeometry(96, 9, 26), M.chrome), 0, 9, -134, c);
    /* pencil */
    const pn = deskGroup(640, 512, 0.12);
    const body = mesh(new THREE.CylinderGeometry(3.5, 3.5, 140, 6), new Std({ color: 0xc9981d, roughness: 0.45 })); body.rotation.z = Math.PI / 2; put(body, 0, 3.5, 0, pn);
    const tip = mesh(new THREE.ConeGeometry(3.5, 13, 6), new Std({ color: 0xc8a878, roughness: 0.8 })); tip.rotation.z = Math.PI / 2; put(tip, -76.5, 3.5, 0, pn);
    const fer = mesh(new THREE.CylinderGeometry(3.7, 3.7, 9, 10), M.chrome); fer.rotation.z = Math.PI / 2; put(fer, 74, 3.5, 0, pn);
    const er = mesh(new THREE.CylinderGeometry(3.5, 3.5, 8, 10), new Std({ color: 0xb46a62, roughness: 0.9 })); er.rotation.z = Math.PI / 2; put(er, 82, 3.5, 0, pn);
    /* ashtray */
    const a = deskGroup(1345, 322, 0);
    const dish = lathe([[0, 0], [40, 0], [47, 6], [47, 17], [43, 17], [38, 7], [0, 6]], new Phys({ color: 0x5c3210, roughness: 0.08, transparent: true, opacity: 0.86, clearcoat: 1 }), 40);
    dish.geometry.rotateX(-Math.PI / 2); a.add(dish);
    const ash = mesh(new THREE.CircleGeometry(36, 24), new Std({ color: 0x6e6b64, roughness: 1, bumpMap: noise(6), bumpScale: 2 }), false); ash.rotation.x = -Math.PI / 2; put(ash, 0, 7.5, 0, a);
    [[8, 12, 0.5, 0.25], [-12, 9.5, -1.1, 0]].forEach(function (d) {
      const g = put(new THREE.Group(), d[0], d[1], d[0] * 0.5, a); g.rotation.set(0, d[2], d[3]);
      const p = mesh(new THREE.CylinderGeometry(3.4, 3.4, 22, 10), new Std({ color: 0xe6e2d6, roughness: 0.9 })); p.rotation.z = Math.PI / 2; g.add(p);
      const f = mesh(new THREE.CylinderGeometry(3.5, 3.5, 13, 10), new Std({ color: 0xb98a4e, roughness: 0.9 })); f.rotation.z = Math.PI / 2; f.position.x = 17; g.add(f);
    });
  })();

  /* ---------- paint: each region is aged from what is mounted on it ---------- */
  function paint(r) {
    const W = r.x1 - r.x0, H = r.y1 - r.y0;
    function layers(g, k, rm) {
      let q = r.seed * 71.3, i, j;
      const rn = function () { q += 1.618; return rnd(q); };
      function streak(x, y, w, len, a) {
        const s = g.createLinearGradient(0, y, 0, y + len), c = rm ? "0,228,70" : "12,18,14";
        s.addColorStop(0, "rgba(" + c + ",0)"); s.addColorStop(0.25, "rgba(" + c + "," + a + ")"); s.addColorStop(1, "rgba(" + c + ",0)");
        g.fillStyle = s; g.fillRect(x, y, w, len);
      }
      function chip(x, y, sz) {
        const n = 5 + Math.floor(rn() * 4), a0 = rn() * TAU, primer = rn() > 0.78;
        g.beginPath();
        for (let m = 0; m < n; m++) {
          const a = a0 + m / n * TAU, rad = sz * (0.45 + rn() * 0.75), px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad * 0.8;
          if (m) g.lineTo(px, py); else g.moveTo(px, py);
        }
        g.closePath();
        g.fillStyle = rm ? (primer ? "rgb(0,215,40)" : "rgb(0,95,255)") : (primer ? "#6e4433" : "#98a199");
        g.fill();
        if (!rm) { g.strokeStyle = "rgba(18,24,20,.55)"; g.lineWidth = 0.35; g.stroke(); }
      }
      g.scale(k, k); g.translate(-r.x0, -r.y0);
      if (rm) g.fillStyle = "rgb(0,158,78)";
      else {
        const gr = g.createLinearGradient(0, r.y0, 0, Math.min(r.y1, r.y0 + 700));
        gr.addColorStop(0, "#6f7b72"); gr.addColorStop(0.35, "#5e6b62"); gr.addColorStop(1, "#4a554f");
        g.fillStyle = gr;
      }
      g.fillRect(r.x0, r.y0, W, H);
      /* uneven fading */
      for (i = 0; i < W * H / 9000; i++) {
        const x = r.x0 + rn() * W, y = r.y0 + rn() * H, rad = 40 + rn() * 130, pale = rn() > 0.5, gr = g.createRadialGradient(x, y, 0, x, y, rad);
        const c = rm ? (pale ? "0,120,78" : "0,205,78") : (pale ? "150,165,150" : "20,28,22");
        gr.addColorStop(0, "rgba(" + c + ",.09)"); gr.addColorStop(1, "rgba(" + c + ",0)");
        g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      /* grime and shadow gathered round each instrument */
      g.save();
      g.shadowColor = rm ? "rgba(0,228,60,.6)" : "rgba(6,10,7,.8)"; g.shadowBlur = 18 * k; g.shadowOffsetY = 4 * k;
      g.fillStyle = rm ? "rgb(0,228,60)" : "#1a211c";
      r.fps.forEach(function (f) { g.beginPath(); if (f.c) g.arc(f.x, f.y, f.r, 0, TAU); else g.rect(f.x, f.y, f.w, f.h); g.fill(); });
      g.restore();
      /* runs of dirt below them, and at random */
      r.fps.forEach(function (f) {
        const fx = f.c ? f.x - f.r * 0.8 : f.x, fw = f.c ? f.r * 1.6 : f.w, fy = f.c ? f.y + f.r * 0.6 : f.y + f.h - 2, n = 1 + Math.floor(rn() * Math.min(5, fw / 36));
        for (j = 0; j < n; j++) streak(fx + rn() * fw, fy, 3 + rn() * 12, 30 + rn() * 190, 0.05 + rn() * 0.09);
      });
      for (i = 0; i < W / 14; i++) streak(r.x0 + rn() * W, r.y0 + rn() * H * 0.7, 5 + rn() * 40, 80 + rn() * 420, 0.02 + rn() * 0.05);
      /* paint polished by hands round the switches */
      r.fps.forEach(function (f) {
        if (!f.hand) return;
        const rad = f.r + 34, gr = g.createRadialGradient(f.x, f.y + 6, f.r, f.x, f.y + 6, rad), c = rm ? "0,95,90" : "170,184,170";
        gr.addColorStop(0, "rgba(" + c + ",.2)"); gr.addColorStop(1, "rgba(" + c + ",0)");
        g.fillStyle = gr; g.fillRect(f.x - rad, f.y - rad, rad * 2, rad * 2 + 12);
      });
      /* scratches */
      for (i = 0; i < W * H / 5200; i++) {
        const x = r.x0 + rn() * W, y = r.y0 + rn() * H, a = rn() * TAU, l = 4 + rn() * rn() * 70, al = 0.1 + rn() * 0.25;
        g.strokeStyle = rm ? "rgba(0,110,220,.5)" : "rgba(185,196,186," + al + ")"; g.lineWidth = 0.3 + rn() * 0.5;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
      /* paint chipped to bare metal along plate edges, rust round the screws */
      r.plates.forEach(function (p) {
        const per = 2 * (p.w + p.h);
        for (i = 0; i < per / 22; i++) {
          const t = rn() * per, inset = 1.5 + rn() * rn() * 5;
          let x, y;
          if (t < p.w) { x = p.x + t; y = p.y + inset; }
          else if (t < p.w + p.h) { x = p.x + p.w - inset; y = p.y + t - p.w; }
          else if (t < 2 * p.w + p.h) { x = p.x + t - p.w - p.h; y = p.y + p.h - inset; }
          else { x = p.x + inset; y = p.y + t - 2 * p.w - p.h; }
          chip(x, y, 0.8 + rn() * rn() * 4.5);
        }
      });
      r.screws.forEach(function (s) {
        const rad = 15 + rn() * 11, gr = g.createRadialGradient(s.x, s.y + 3, 3, s.x, s.y + 3, rad), c = rm ? "0,236,60" : "96,58,32";
        gr.addColorStop(0, "rgba(" + c + ",.36)"); gr.addColorStop(1, "rgba(" + c + ",0)");
        g.fillStyle = gr; g.fillRect(s.x - rad, s.y - rad, 2 * rad, 2 * rad + 6);
        const n = 2 + Math.floor(rn() * 4);
        for (j = 0; j < n; j++) { const a = rn() * TAU; chip(s.x + Math.cos(a) * (6 + rn() * 4), s.y + Math.sin(a) * (6 + rn() * 4), 0.8 + rn() * 2); }
      });
      if (rm) return;
      if (r.extra) r.extra(g);
      r.tags.forEach(function (t) { txt(g, t.text, t.x, t.y, "600 13px " + LABEL, "rgba(222,226,212,.5)", "left", 2); });
      for (i = 0; i < W * H / 45; i++) {
        g.fillStyle = rn() > 0.5 ? "rgba(0,0,0,.10)" : "rgba(255,255,255,.05)";
        g.fillRect(r.x0 + rn() * W, r.y0 + rn() * H, 0.9, 0.9);
      }
    }
    const K = r.K * (weak ? 0.6 : 1);
    const tex = canvasTex(Math.round(W * K), Math.round(H * K), function (g) { layers(g, K, false); });
    const rm = canvasTex(Math.round(W), Math.round(H), function (g) { layers(g, 1, true); }, true);
    rm.colorSpace = THREE.NoColorSpace;
    [tex, rm].forEach(function (t) { t.repeat.set(1 / W, 1 / H); t.offset.set(-(r.x0 - 800) / W, -(450 - r.y1) / H); });
    r.mat.map = tex; r.mat.roughnessMap = rm; r.mat.metalnessMap = rm; r.mat.needsUpdate = true;
  }
  regions.forEach(paint);

  /* dust in the light */
  const dust = (function () {
    const n = 110, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (rnd(i) - 0.5) * 15; pos[i * 3 + 1] = (rnd(i + 0.4) - 0.3) * 7; pos[i * 3 + 2] = 1 + rnd(i + 0.8) * 9; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ map: haloTex, size: 0.05, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xdfe8da }));
    scene.add(p);
    return p;
  })();

  /* ---------- light ---------- */
  const hemi = new THREE.HemisphereLight(0xd6e4da, 0x2a3029, 0);
  scene.add(hemi);
  /* the nearest ceiling fixture casts the shadows; the room itself, captured below, fills in the rest */
  const key = new THREE.SpotLight(0xf1f6ea, 0, 40, 0.93, 0.75, 2);
  /* it sits just above the ceiling plane, so it cannot burn a hot spot into the fixture below it */
  add(key, 800, -400, 760, root); add(key.target, 800, 420, 40, root);
  key.castShadow = true;
  key.shadow.mapSize.set(weak ? 1024 : 2048, weak ? 1024 : 2048);
  key.shadow.camera.near = 2; key.shadow.camera.far = 30;
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.012;
  function spill(color, x, y, z, reach) { const l = new THREE.PointLight(color, 0, reach || 7, 2); add(l, x, y, z); return l; }
  const spillAmber = spill(0xffc56e, 1110, 198, 130), spillGreen = spill(0x4dff9a, 490, 190, 150), spillWarm = spill(0xffe9b0, 185, 505, 110);
  const beacon = spill(0xff2a10, 800, 120, 420, 16);
  const tubes = [320, 800, 1280].map(function (x) { return spill(0xeef5e6, x, 52, 74, 9); });
  /* reflections and soft fill come from the room as it really is */
  (function captureRoom() {
    hemi.intensity = 1.2; key.intensity = 260; tubeMat.emissiveIntensity = 4; fixMat.emissiveIntensity = 4;
    const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(0.1, 100, rt);
    cc.position.set(0, 0.6, 6.5);
    const pm = new THREE.PMREMGenerator(renderer);
    /* a blank stand-in of the same size, so the shaders compiled for this capture are the ones kept */
    const blank = pm.fromScene(new THREE.Scene(), 0, 0.1, 10);
    scene.environment = blank.texture; scene.environmentIntensity = 0;
    scene.updateMatrixWorld(true);
    cc.update(renderer, scene);
    scene.environment = pm.fromCubemap(rt.texture).texture;
    blank.dispose();
    pm.dispose(); rt.dispose();
    hemi.intensity = 0; key.intensity = 0; tubeMat.emissiveIntensity = 0; fixMat.emissiveIntensity = 0;
    renderer.setRenderTarget(null);
  })();
  let light = 0;

  /* ---------- hotspots: plain elements laid over the canvas, kept in step with the camera ---------- */
  const tracked = [];
  let hover = null, focus = null;
  function hot(cls, id, text, pts, section) {
    const d = document.createElement("div");
    d.className = cls;
    if (section) d.setAttribute("data-section", id); else d.id = id;
    d.setAttribute("role", "button"); d.tabIndex = 0; d.setAttribute("aria-label", text);
    overlay.appendChild(d);
    function on() { if (hover !== id) { hover = id; react(id); } }
    function off() { if (hover === id) hover = null; }
    d.addEventListener("pointerenter", on); d.addEventListener("pointerleave", off);
    d.addEventListener("focus", on); d.addEventListener("blur", off);
    tracked.push({ el: d, pts: pts, css: "" });
    return d;
  }
  function rect(x, y, w, h) { return [[x, y, 0], [x + w, y, 0], [x, y + h, 0], [x + w, y + h, 0]].map(function (p) { return new THREE.Vector3(p[0] - 800, 450 - p[1], p[2]); }); }
  /* a sample of an object's own vertices, so its hotspot hugs its outline from any camera position */
  function ptsOf(obj) {
    obj.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), out = [];
    obj.traverse(function (o) {
      if (!o.isMesh || o.userData.skip) return;
      const p = o.geometry.attributes.position, n = Math.max(1, Math.floor(p.count / 40));
      for (let i = 0; i < p.count; i += n) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv));
    });
    return out;
  }
  root.updateWorldMatrix(true, true);
  hot("hot", "about", "About the operator: card holder", rect(668, 66, 264, 116), true);
  hot("hot", "industry", "Industry experience: plant service gauge", rect(48, 66, 274, 336), true);
  hot("hot", "education", "Education: four qualification lamps", rect(48, 424, 274, 250), true);
  hot("hot", "research", "Research experience: oscilloscope", rect(350, 66, 280, 336), true);
  hot("hot", "publications", "Publications: strip-chart recorder", rect(350, 424, 280, 250), true);
  hot("hot", "awards", "Awards and activities: annunciator panel", rect(970, 66, 280, 336), true);
  hot("hot", "presentations", "Presentations: public address unit", rect(970, 424, 280, 250), true);
  hot("hot", "software", "Software and patents: panel safe", rect(1280, 66, 274, 336), true);
  hot("egg", "egg-scram", "Reactor scram button under a guard. Do not operate.", rect(716, 436, 168, 204));
  hot("egg", "egg-ltg", "Panel lighting switch", rect(670, 644, 116, 40));
  hot("egg", "egg-test", "Lamp test switch", rect(802, 644, 120, 40));
  const phoneEl = hot("egg", "egg-phone", "Rotary telephone", ptsOf(phone));
  const logEl = hot("egg", "egg-log", "Operator log book", ptsOf(book));
  const cupEl = hot("egg", "egg-coffee", "Cup of coffee", ptsOf(cup));

  selectors.forEach(function (sw, i) {
    const el = hot("egg sw", "sw-" + i, "Control switch, " + sw.name, ptsOf(sw.g));
    el.addEventListener("click", function () {
      sw.on = !sw.on; sw.red.on = sw.on; sw.green.on = !sw.on;
      if (window.SFX) window.SFX.clunk();
    });
  });

  /* each instrument answers the pointer in its own way */
  function react(id) {
    if (calm) return;
    if (id === "industry") service.v += 90;
    else if (id === "research") scope.boost = 1;
    else if (id === "software") { safe.target += (rnd(T) > 0.5 ? 1 : -1) * (200 + rnd(T + 1) * 260); safe.ht = 0.35; }
    else if (id === "awards") tiles.forEach(function (l, i) { l.dip = 0.12 + ((i % 4) + Math.floor(i / 4)) * 0.07; });
    else if (id === "education") quals.forEach(function (l, i) { l.level = 0; l.start = T + i * 0.14; });
    else if (id === "egg-coffee") cupSt.rattle = 0.25;
  }
  phoneEl.addEventListener("click", function () { phoneSt.ring = 1.5; if (phoneSt.phase === 0) { phoneSt.phase = 1; phoneSt.wind = -(90 + Math.floor(rnd(T) * 8) * 30) * D2R; } });
  cupEl.addEventListener("click", function () { cupSt.rattle = 0.5; });
  logEl.addEventListener("click", function () {
    if (calm || pg.t >= 0) return;
    pg.n += 2;
    const f = pg.front.userData.st, r = pg.right.userData.st, b = pg.back.userData.st;
    f.seed = r.seed; f.rows = r.rows; pg.front.userData.run();
    r.seed = pg.n; r.rows = 1 + Math.floor(rnd(pg.n) * 4); pg.right.userData.run();
    b.seed = pg.n + 1; b.rows = 10; pg.back.userData.run();
    flipper.visible = true; pg.t = 0;
  });

  /* ---------- pointer parallax ---------- */
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  if (!calm) window.addEventListener("pointermove", function (e) {
    ptr.x = (e.clientX / window.innerWidth) * 2 - 1;
    ptr.y = (e.clientY / window.innerHeight) * 2 - 1;
  });

  function resize() {
    const w = frameEl.clientWidth;
    if (!w) return;
    renderer.setSize(w, Math.round(w * 9 / 16), false);
    if (post) post.setSize(canvas.width, canvas.height, renderer.getPixelRatio());
  }
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(frameEl); else window.addEventListener("resize", resize);

  if (document.fonts && document.fonts.load) {
    if (!fontsReady) Promise.all(FONTS.map(function (f) { return document.fonts.load(f); }))
      .then(function () { redraws.forEach(function (f) { f(); }); }, function () {});
  }

  /* ---------- the loop ---------- */
  const cl = document.body.classList, v3 = new THREE.Vector3(), aim = AIM.clone(), lean = new THREE.Vector3();
  const leanS = new THREE.Vector3();
  let slowN = 0, slowT = 0;
  let last = performance.now(), powered = calm, shake = 0, wasScram = false, intro = calm ? 1 : 0;
  function ease(cur, target, rate, dt) { return cur + (target - cur) * (1 - Math.exp(-rate * dt)); }

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    step(dt);
    /* if frames stay slow once the opening move is over, give up sharpness before smoothness */
    if (T > 5 && quality < 2) {
      slowN++; slowT += dt;
      if (slowN === 90) {
        if (slowT / slowN > 0.034) { quality++; renderer.setPixelRatio(ratio()); resize(); }
        slowN = 0; slowT = 0;
      }
    }
    if (post) post.render(scene, camera, { time: T, light: light, dof: calm || quality ? 0 : 0.7, focus: camera.position.z, exposure: 0.92, bloom: 0.1, grain: 0.05 });
    else renderer.render(scene, camera);
  }
  function step(dt) {
    T += dt;
    const off = cl.contains("lights-off"), scram = cl.contains("scram"), test = cl.contains("lamptest");
    let i;

    /* room light */
    light = ease(light, off ? 0.03 : scram ? 0.22 : cl.contains("flick") ? 0.45 : 1, 45, dt);
    /* with the lights off only the room's faint glow remains; the fixtures themselves are fully out */
    const lit = Math.max(0, light - 0.03) / 0.97;
    edgeMat.opacity = 0.05 + 0.5 * lit;
    key.intensity = 340 * lit; hemi.intensity = 0;
    for (i = 0; i < tubes.length; i++) tubes[i].intensity = 0.9 * lit;
    scene.environmentIntensity = 0.02 + 0.4 * light;
    tubeMat.emissiveIntensity = 5 * light * light; fixMat.emissiveIntensity = 3.2 * light * light;
    dust.material.opacity = 0.22 * light;
    if (!powered && T > 1) { powered = true; days.set("1337"); pubCounter.set(pubs); }
    if (calm && T < 0.1) { days.set("1337"); pubCounter.set(pubs); }

    /* lamps and annunciator windows warm up and cool down like filaments */
    let amber = 0, warm = 0;
    onAir.force = focus === "presentations" || hover === "presentations";
    for (i = 0; i < lamps.length; i++) {
      const l = lamps[i];
      let on = (l.on && (calm || T > l.start)) || test || l.force;
      if (l.blink && on && !test) on = (T % 2.2) < 1.1;
      if (l.tile && scram) on = (T % 0.5) < 0.25;
      if (l.dip > 0) { l.dip -= dt; if (l.dip < 0.07 && l.dip > 0) on = false; }
      l.level = ease(l.level, on ? 1 : 0, on ? 16 : 9, dt);
      l.mat.emissiveIntensity = l.level * l.level * l.gain;
      l.halo.material.opacity = l.level * l.glow;
      if (l.tile) amber += l.level; else if (l.qual) warm += l.level;
    }
    spillAmber.intensity = amber * 0.16;
    spillWarm.intensity = warm * 0.22;
    spillGreen.intensity = scope.warm * 0.7;
    beacon.intensity = scram ? 60 * Math.pow(Math.abs(Math.sin(T * Math.PI)), 2) + 6 : 0;
    if (scram) beacon.position.x = Math.sin(T * 3.1) * 500;

    /* needles are sprung and a little under-damped */
    for (i = 0; i < needles.length; i++) {
      const n = needles[i];
      let target = n.base + n.jit * (Math.sin(T * TAU / n.dur) * 0.6 + Math.sin(T * TAU / (n.dur * 0.37) + i) * 0.4);
      if (calm) target = n.base;
      if (scram || (!calm && T < n.start)) target = -120;
      const k = scram ? 26 : 55;
      n.v += (k * (target - n.a) - 6.5 * n.v) * dt;
      n.a += n.v * dt;
      if (n.a < -123) { n.a = -123; n.v = Math.abs(n.v) * 0.35; }
      n.g.rotation.z = -n.a * D2R;
    }

    for (i = 0; i < toggles.length; i++) {
      const t = toggles[i], target = t.up ? -TILT : TILT;
      t.v += (420 * (target - t.a) - 22 * t.v) * dt;
      t.a += t.v * dt;
      t.g.rotation.x = t.a;
    }
    for (i = 0; i < selectors.length; i++) {
      const sw = selectors[i];
      sw.v += (300 * ((sw.on ? -0.6 : 0.6) - sw.a) - 20 * sw.v) * dt;
      sw.a += sw.v * dt;
      sw.g.rotation.z = sw.a;
    }
    for (i = 0; i < counters.length; i++) {
      const w = counters[i].wheels;
      for (let j = 0; j < w.length; j++) { w[j].a = ease(w[j].a, w[j].target, 1.6 + j * 1.1, dt); w[j].m.rotation.x = w[j].a; }
    }

    /* clock: a synchronous motor sweeps rather than ticks */
    const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
    hands.s.rotation.z = -(calm ? Math.floor(s) : s) * 6 * D2R; hands.m.rotation.z = -m * 6 * D2R; hands.h.rotation.z = -h * 30 * D2R;

    /* oscilloscope and recorder */
    if (!calm) {
      scope.warm = ease(scope.warm, off && T < 1.2 ? 0 : 1, T < 4 ? 0.9 : 4, dt);
      scope.boost = ease(scope.boost, hover === "research" ? 1 : 0, 3, dt);
      scope.ph += dt * (1 + scope.boost * 1.6);
      scopeKnob.rotation.z = -(65 + scope.boost * 70) * D2R;
      drawScope(dt);
      chart.speed = ease(chart.speed, scram ? 0 : hover === "publications" ? 7 : 1, 3, dt);
      chart.i += dt * 1.1 * chart.speed;
      drawChart();
    } else if (T < 0.5) { drawScope(dt); }

    volume.rotation.z = ease(volume.rotation.z, -(onAir.force ? 95 : 20) * D2R, 6, dt);
    safe.a = ease(safe.a, safe.target, 2.2, dt);
    safeDial.rotation.z = safe.a * D2R;
    safe.ht = ease(safe.ht, hover === "software" ? 0.3 : 0, 5, dt);
    safeHandle.rotation.z = ease(safeHandle.rotation.z, -safe.ht, 8, dt);
    card.position.y = ease(card.position.y, 450 - 112 + (hover === "about" ? 9 : 0), 9, dt);

    /* scram guard and button */
    scramSt.guardV += (120 * ((scramSt.open ? 1 : 0) - scramSt.guard) - 13 * scramSt.guardV) * dt;
    scramSt.guard += scramSt.guardV * dt;
    guard.rotation.x = -1.85 * scramSt.guard;
    scramSt.z = ease(scramSt.z, scramSt.down ? 6 : 14, 30, dt);
    scramBtn.position.z = scramSt.z;
    if (scram && !wasScram && !calm) shake = 1;
    wasScram = scram;
    shake = ease(shake, 0, 4, dt);

    /* desk */
    if (phoneSt.ring > 0) {
      phoneSt.ring -= dt;
      const burst = (phoneSt.ring % 0.75) > 0.3 ? 1 : 0;
      handset.rotation.z = calm ? 0 : burst * Math.sin(T * 95) * 0.022;
      handset.position.y = 104 + (calm ? 0 : burst * Math.abs(Math.sin(T * 95)) * 1.2);
    } else { handset.rotation.z = 0; handset.position.y = 104; }
    if (phoneSt.phase === 1) { phoneSt.dial = Math.max(phoneSt.wind, phoneSt.dial - dt * 9); if (phoneSt.dial <= phoneSt.wind) phoneSt.phase = 2; }
    else if (phoneSt.phase === 2) { phoneSt.dial = Math.min(0, phoneSt.dial + dt * 3.6); if (phoneSt.dial >= 0) phoneSt.phase = 0; }
    wheel.rotation.z = phoneSt.dial;
    if (cupSt.rattle > 0) { cupSt.rattle -= dt; cupBody.rotation.z = calm ? 0 : Math.sin(T * 70) * 0.02 * Math.max(0, cupSt.rattle) * 2; }
    if (pg.t >= 0) {
      pg.t += dt / 0.75;
      const e = pg.t < 1 ? pg.t * pg.t * (3 - 2 * pg.t) : 1;
      flipper.rotation.z = e * Math.PI;
      flipper.position.y = 9 + Math.sin(e * Math.PI) * 4;
      if (pg.t >= 1) {
        const l = pg.left.userData.st, b = pg.back.userData.st;
        l.seed = b.seed; l.rows = b.rows; pg.left.userData.run();
        flipper.visible = false; flipper.rotation.z = 0; pg.t = -1;
      }
    }

    /* dust drifts */
    if (!calm) {
      const p = dust.geometry.attributes.position;
      for (i = 0; i < p.count; i++) {
        let y = p.getY(i) - dt * (0.012 + rnd(i) * 0.02);
        if (y < -2.6) y = 4.5;
        p.setXYZ(i, p.getX(i) + Math.sin(T * 0.3 + i) * dt * 0.02, y, p.getZ(i));
      }
      p.needsUpdate = true;
    }

    /* camera: follows the pointer a little and leans toward what is under it */
    ptr.sx = ease(ptr.sx, ptr.x, 3.5, dt); ptr.sy = ease(ptr.sy, ptr.y, 3.5, dt);
    const sway = calm ? 0 : 1, target = centers[hover] || centers[focus];
    /* opening move: from the wide view of the room in to the board */
    intro = calm ? 1 : Math.min(1, intro + dt / 2.6);
    const io = 1 - Math.pow(1 - intro, 3), from = v3.lerpVectors(WIDE, CAM, io);
    lean.set(0, 0, 0); if (target) lean.copy(target).sub(AIM).multiplyScalar(focus && !hover ? 0.1 : 0.045);
    leanS.x = ease(leanS.x, lean.x, 3, dt); leanS.y = ease(leanS.y, lean.y, 3, dt);
    aim.lerpVectors(WIDE_AIM, AIM, io); aim.x += leanS.x; aim.y += leanS.y;
    const push = ease(camera.userData.push || 0, focus ? 0.5 : 0, 3, dt);
    camera.userData.push = push;
    camera.position.set(
      from.x + sway * io * (ptr.sx * 0.75 + Math.sin(T * 0.21) * 0.07) + (Math.random() - 0.5) * shake * 0.08,
      from.y + sway * io * (-ptr.sy * 0.34 + Math.sin(T * 0.17 + 1) * 0.04) + (Math.random() - 0.5) * shake * 0.08,
      from.z - push);
    camera.lookAt(aim);
    camera.updateMatrixWorld();

    for (i = 0; i < tracked.length; i++) {
      const tr = tracked[i];
      let x0 = 2, y0 = 2, x1 = -2, y1 = -2;
      for (let j = 0; j < tr.pts.length; j++) {
        v3.copy(tr.pts[j]).multiplyScalar(0.01).project(camera);
        x0 = Math.min(x0, v3.x); x1 = Math.max(x1, v3.x); y0 = Math.min(y0, v3.y); y1 = Math.max(y1, v3.y);
      }
      const css = "left:" + ((x0 + 1) * 50).toFixed(2) + "%;top:" + ((1 - y1) * 50).toFixed(2) + "%;width:" + ((x1 - x0) * 50).toFixed(2) + "%;height:" + ((y1 - y0) * 50).toFixed(2) + "%";
      if (css !== tr.css) { tr.css = css; tr.el.style.cssText = css; }
    }
    for (const id in plates) plates[id].userData.setHot(hover === id);
  }
  requestAnimationFrame(tick);

  return {
    setLtg: setLtg,
    setTest: setTest,
    setDays: function (s) { days.set(s); },
    setGuard: function (open) { scramSt.open = open; },
    setBtn: function (down) { scramSt.down = down; },
    focus: function (id) { focus = id; }
  };
}

window.Scene3D = { build: build };
