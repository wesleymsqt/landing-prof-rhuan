/* =========================================================
   Prof. Rhuan Nunes · cena 3D do hero
   Uma placa de circuito impresso procedural (sem GLB) que se
   monta camada por camada e "explode" em vista expandida no scroll:
   substrato FR-4, cobre, máscara de solda, serigrafia e componentes.
   ========================================================= */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const W = 6; // largura da placa (unidades)
const H = 4; // altura da placa
const T = 0.12; // espessura do FR-4
const R_CORNER = 0.22;

const COLORS = {
  mask: '#1934b4',
  maskTrace: '#2c52d8',
  copper: '#d0874a',
  tin: '#dfe3ee',
  silk: '#f5f4ff',
  fr4: '#d9cb98',
  fr4Top: '#c2ad6e',
  pulse: new THREE.Color('#e4dbff'),
};

/* ---------- Footprints e trilhas (coordenadas da placa) ---------- */
const CHIP = { x: 0.2, y: 0.1, size: 0.9, pitch: 0.11 };
const HEADER_PITCH = 0.24;

function buildLayout() {
  const pads = []; // { x, y, w, h, round }
  const traces = []; // { pts: [[x,y],...], width }
  const vias = []; // [x, y]
  const silkText = []; // { text, x, y, size, align, weight }
  const silkRects = []; // { x, y, w, h }

  const { x: cx, y: cy, size, pitch } = CHIP;
  const half = size / 2;
  const pinOff = (i) => (i - 3.5) * pitch;

  // Pads do QFP-32
  for (let i = 0; i < 8; i++) {
    pads.push({ x: cx + pinOff(i), y: cy + half + 0.06, w: 0.055, h: 0.17 });
    pads.push({ x: cx + pinOff(i), y: cy - half - 0.06, w: 0.055, h: 0.17 });
    pads.push({ x: cx + half + 0.06, y: cy + pinOff(i), w: 0.17, h: 0.055 });
    pads.push({ x: cx - half - 0.06, y: cy + pinOff(i), w: 0.17, h: 0.055 });
  }
  silkRects.push({ x: cx, y: cy, w: size + 0.42, h: size + 0.42 });
  silkText.push({ text: 'U1', x: cx - half - 0.3, y: cy + half + 0.32, size: 0.13 });

  // Barras de pinos J1 (14 pinos, em cima) e J2 (10 pinos, embaixo)
  const j1 = [];
  const j2 = [];
  for (let k = 0; k < 14; k++) j1.push(cx + (k - 6.5) * HEADER_PITCH);
  for (let k = 0; k < 10; k++) j2.push(cx + (k - 4.5) * HEADER_PITCH);
  const J1Y = 1.56;
  const J2Y = -1.56;
  j1.forEach((x) => pads.push({ x, y: J1Y, w: 0.17, h: 0.17, round: true }));
  j2.forEach((x) => pads.push({ x, y: J2Y, w: 0.17, h: 0.17, round: true }));
  silkRects.push({ x: cx, y: J1Y, w: 14 * HEADER_PITCH + 0.06, h: 0.3 });
  silkRects.push({ x: cx, y: J2Y, w: 10 * HEADER_PITCH + 0.06, h: 0.3 });
  silkText.push({ text: 'J1', x: j1[13] + 0.3, y: J1Y, size: 0.12 });
  silkText.push({ text: 'J2', x: j2[0] - 0.3, y: J2Y, size: 0.12 });

  // Leque em 45°: sai reto do pino, faz a diagonal e segue reto até o destino
  const fanV = (fromX, fromY, toX, toY, dirY) => {
    const y1 = fromY + dirY * 0.13;
    const d = Math.abs(toX - fromX);
    const y2 = y1 + dirY * d;
    return [[fromX, fromY], [fromX, y1], [toX, y2], [toX, toY]];
  };
  const fanH = (fromX, fromY, toX, toY, dirX) => {
    const x1 = fromX + dirX * 0.13;
    const d = Math.abs(toY - fromY);
    const x2 = x1 + dirX * d;
    return [[fromX, fromY], [x1, fromY], [x2, toY], [toX, toY]];
  };

  for (let i = 0; i < 8; i++) {
    // topo → J1 (pinos 3..10)
    traces.push({ pts: fanV(cx + pinOff(i), cy + half + 0.13, j1[i + 3], J1Y - 0.06, 1), width: 0.034 });
    // base → J2 (pinos 1..8)
    traces.push({ pts: fanV(cx + pinOff(i), cy - half - 0.13, j2[i + 1], J2Y + 0.06, -1), width: 0.034 });
  }

  // Direita: resistores R1..R8 e LEDs D1..D4
  const RX = 1.62;
  const resistors = [];
  const leds = [];
  for (let i = 0; i < 8; i++) {
    const ty = cy + (i - 3.5) * 0.25;
    resistors.push({ x: RX, y: ty });
    pads.push({ x: RX - 0.12, y: ty, w: 0.09, h: 0.12 });
    pads.push({ x: RX + 0.12, y: ty, w: 0.09, h: 0.12 });
    traces.push({ pts: fanH(cx + half + 0.13, cy + pinOff(i), RX - 0.16, ty, 1), width: 0.034 });
    if (i >= 2 && i <= 5) {
      const lx = 2.42;
      leds.push({ x: lx, y: ty });
      pads.push({ x: lx - 0.11, y: ty, w: 0.08, h: 0.12 });
      pads.push({ x: lx + 0.11, y: ty, w: 0.08, h: 0.12 });
      traces.push({ pts: [[RX + 0.16, ty], [lx - 0.15, ty]], width: 0.034 });
      silkText.push({ text: `D${i - 1}`, x: lx + 0.36, y: ty, size: 0.1 });
    } else {
      const dir = i < 2 ? -1 : 1;
      const vx = 2.05;
      const vy = ty + dir * 0.18;
      traces.push({ pts: [[RX + 0.16, ty], [vx - 0.18, ty], [vx, vy]], width: 0.034 });
      vias.push([vx, vy]);
    }
  }
  silkText.push({ text: 'R1–R8', x: RX, y: cy + 4.3 * 0.25 + 0.02, size: 0.1 });

  // Esquerda: vias, cristal e par de dados até o USB
  const usbPads = [0.45, 0.22, -0.02, -0.26, -0.45];
  usbPads.forEach((y) => pads.push({ x: -2.42, y, w: 0.16, h: 0.07 }));
  for (let i = 0; i < 8; i++) {
    const ty = cy + (i - 3.5) * 0.24;
    const end = -1.05;
    const pts = fanH(cx - half - 0.13, cy + pinOff(i), end, ty, -1);
    if (i === 2 || i === 3) {
      // D- / D+ até o conector
      pts.push([-2.3, ty], [-2.42 + 0.08, ty]);
      traces.push({ pts, width: 0.034 });
    } else {
      traces.push({ pts, width: 0.034 });
      vias.push([end, ty]);
    }
  }

  // Alimentação: trilhas grossas USB → regulador e GND → capacitor eletrolítico
  pads.push({ x: -1.85, y: 1.02, w: 0.09, h: 0.13 });
  pads.push({ x: -1.65, y: 1.02, w: 0.09, h: 0.13 });
  pads.push({ x: -1.75, y: 0.78, w: 0.09, h: 0.13 });
  traces.push({ pts: [[-2.34, 0.45], [-2.12, 0.45], [-1.85, 0.72], [-1.85, 0.96]], width: 0.075 });
  traces.push({ pts: [[-1.65, 1.08], [-1.65, 1.3], [-1.36, 1.3], [j1[0] + 0.12, J1Y - 0.2]], width: 0.06 });
  pads.push({ x: -2.2, y: -0.72, w: 0.14, h: 0.14, round: true });
  pads.push({ x: -2.2, y: -1.18, w: 0.14, h: 0.14, round: true });
  traces.push({ pts: [[-2.34, -0.45], [-2.2, -0.59], [-2.2, -0.72]], width: 0.075 });
  silkText.push({ text: 'U2', x: -1.75, y: 1.3, size: 0.1 });
  silkText.push({ text: 'C1', x: -1.78, y: -0.95, size: 0.11 });
  silkText.push({ text: 'USB', x: -2.0, y: 0.04, size: 0.1 });

  // Cristal Y1 abaixo do chip, à esquerda
  pads.push({ x: -0.88, y: -0.82, w: 0.1, h: 0.14 });
  pads.push({ x: -0.48, y: -0.82, w: 0.1, h: 0.14 });
  traces.push({ pts: [[-0.48, -0.75], [-0.48, -0.6], [cx - half - 0.02, -0.6 + 0.0]], width: 0.03 });
  silkText.push({ text: 'Y1', x: -0.68, y: -1.04, size: 0.1 });

  // Capacitores de desacoplamento nos cantos do chip
  const caps = [
    { x: cx - half - 0.25, y: cy - half - 0.25 },
    { x: cx + half + 0.25, y: cy + half + 0.25 },
    { x: cx + half + 0.25, y: cy - half - 0.25 },
  ];
  caps.forEach((c) => {
    pads.push({ x: c.x - 0.09, y: c.y, w: 0.07, h: 0.1 });
    pads.push({ x: c.x + 0.09, y: c.y, w: 0.07, h: 0.1 });
  });

  // Anel de GND perto da borda
  const g = 0.14;
  traces.push({
    pts: [[-W / 2 + 0.55, H / 2 - g], [W / 2 - 0.55, H / 2 - g]], width: 0.05,
  });
  traces.push({
    pts: [[W / 2 - g, H / 2 - 0.55], [W / 2 - g, -H / 2 + 0.55]], width: 0.05,
  });
  traces.push({
    pts: [[W / 2 - 0.55, -H / 2 + g], [-W / 2 + 0.55, -H / 2 + g]], width: 0.05,
  });

  // Serigrafia institucional
  silkText.push({ text: 'RN PROJECTS', x: -2.62, y: 1.62, size: 0.19, align: 'left', weight: 700 });
  silkText.push({ text: 'PROF. RHUAN NUNES', x: -2.62, y: -1.5, size: 0.12, align: 'left', weight: 600 });
  silkText.push({ text: 'REV 1.0 · SOBRAL-CE', x: -2.62, y: -1.7, size: 0.1, align: 'left' });
  silkText.push({ text: '+', x: 2.62, y: -1.62, size: 0.16 });

  return { pads, traces, vias, silkText, silkRects, resistors, leds, caps, j1, j2, J1Y, J2Y };
}

/* ---------- Texturas desenhadas em canvas ---------- */
function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function makeLayerTextures(layout, res) {
  const CW = res;
  const CH = Math.round((res * H) / W);
  const s = CW / W;
  const X = (x) => (x + W / 2) * s;
  const Y = (y) => (H / 2 - y) * s;

  const make = () => {
    const c = document.createElement('canvas');
    c.width = CW;
    c.height = CH;
    return [c, c.getContext('2d')];
  };

  const drawTraces = (ctx, color, extra = 0) => {
    ctx.strokeStyle = color;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    layout.traces.forEach((t) => {
      ctx.lineWidth = (t.width + extra) * s;
      ctx.beginPath();
      t.pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
      ctx.stroke();
    });
  };
  const drawPads = (ctx, color, grow = 0) => {
    ctx.fillStyle = color;
    layout.pads.forEach((p) => {
      const w = (p.w + grow) * s;
      const h = (p.h + grow) * s;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(X(p.x), Y(p.y), w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        roundRectPath(ctx, X(p.x) - w / 2, Y(p.y) - h / 2, w, h, Math.min(w, h) * 0.18);
        ctx.fill();
      }
    });
    layout.vias.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(X(x), Y(y), (0.06 + grow / 2) * s, 0, Math.PI * 2);
      ctx.fill();
    });
    // furos de fixação
    [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(X(sx * (W / 2 - 0.3)), Y(sy * (H / 2 - 0.3)), (0.15 + grow / 2) * s, 0, Math.PI * 2);
      ctx.fill();
    });
  };
  const clipBoard = (ctx) => {
    roundRectPath(ctx, 0, 0, CW, CH, R_CORNER * s);
    ctx.clip();
  };
  const holes = (ctx) => {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    layout.vias.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(X(x), Y(y), 0.028 * s, 0, Math.PI * 2);
      ctx.fill();
    });
    [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(X(sx * (W / 2 - 0.3)), Y(sy * (H / 2 - 0.3)), 0.085 * s, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  };

  // Cobre: trilhas cor de cobre e pads estanhados
  const [cCopper, gCopper] = make();
  clipBoard(gCopper);
  drawTraces(gCopper, COLORS.copper);
  drawPads(gCopper, COLORS.tin);
  holes(gCopper);

  // Máscara de solda: azul, mais clara sobre as trilhas, aberta nos pads
  const [cMask, gMask] = make();
  clipBoard(gMask);
  gMask.fillStyle = COLORS.mask;
  gMask.fillRect(0, 0, CW, CH);
  // leve textura de fibra
  gMask.globalAlpha = 0.05;
  for (let i = 0; i < 900; i++) {
    gMask.fillStyle = i % 2 ? '#ffffff' : '#000010';
    gMask.fillRect(Math.random() * CW, Math.random() * CH, 1 + Math.random() * 3, 1);
  }
  gMask.globalAlpha = 1;
  drawTraces(gMask, COLORS.maskTrace, 0.012);
  gMask.globalCompositeOperation = 'destination-out';
  drawPads(gMask, '#000', 0.02);
  gMask.globalCompositeOperation = 'source-over';

  // Serigrafia branca
  const [cSilk, gSilk] = make();
  gSilk.strokeStyle = COLORS.silk;
  gSilk.fillStyle = COLORS.silk;
  gSilk.lineWidth = 0.018 * s;
  // contorno da placa
  gSilk.setLineDash([0.08 * s, 0.06 * s]);
  roundRectPath(gSilk, 0.06 * s, 0.06 * s, CW - 0.12 * s, CH - 0.12 * s, (R_CORNER - 0.04) * s);
  gSilk.stroke();
  gSilk.setLineDash([]);
  layout.silkRects.forEach((r) => {
    gSilk.strokeRect(X(r.x - r.w / 2), Y(r.y + r.h / 2), r.w * s, r.h * s);
  });
  // marca do pino 1 do chip
  gSilk.beginPath();
  gSilk.arc(X(CHIP.x - CHIP.size / 2 - 0.12), Y(CHIP.y + CHIP.size / 2 + 0.12), 0.035 * s, 0, Math.PI * 2);
  gSilk.fill();
  layout.silkText.forEach((t) => {
    gSilk.font = `${t.weight || 500} ${t.size * s}px "IBM Plex Mono", ui-monospace, monospace`;
    gSilk.textAlign = t.align || 'center';
    gSilk.textBaseline = 'middle';
    gSilk.fillText(t.text, X(t.x), Y(t.y));
  });
  // contornos de R, LED e C
  const outline = (x, y, w, h) => gSilk.strokeRect(X(x - w / 2), Y(y + h / 2), w * s, h * s);
  layout.resistors.forEach((r) => outline(r.x, r.y, 0.4, 0.17));
  layout.leds.forEach((l) => outline(l.x, l.y, 0.38, 0.18));
  gSilk.beginPath();
  gSilk.arc(X(-2.2), Y(-0.95), 0.34 * s, 0, Math.PI * 2);
  gSilk.stroke();

  const toTex = (canvas) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  return { copper: toTex(cCopper), mask: toTex(cMask), silk: toTex(cSilk) };
}

function makeChipTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#17171d';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(255,255,255,0.72)';
  g.font = '700 58px "IBM Plex Mono", ui-monospace, monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('RN', 128, 112);
  g.font = '500 24px "IBM Plex Mono", ui-monospace, monospace';
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.fillText('MCU-32 · 2026', 128, 166);
  g.beginPath();
  g.arc(36, 36, 13, 0, Math.PI * 2);
  g.fillStyle = '#0c0c10';
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeRadialTexture(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => grd.addColorStop(o, col));
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* ---------- Pulsos: fitas sobre as trilhas com shader ---------- */
function makePulseGeometry(traces) {
  const pos = [];
  const dist = [];
  const seed = [];
  const idx = [];
  let v = 0;
  traces.forEach((t, ti) => {
    const sd = (ti * 0.6180339) % 1;
    let acc = 0;
    const w = t.width * 0.62;
    for (let i = 0; i < t.pts.length - 1; i++) {
      const [x0, y0] = t.pts[i];
      const [x1, y1] = t.pts[i + 1];
      const len = Math.hypot(x1 - x0, y1 - y0);
      if (len < 1e-4) continue;
      const nx = (-(y1 - y0) / len) * w;
      const ny = ((x1 - x0) / len) * w;
      pos.push(x0 + nx, y0 + ny, 0, x0 - nx, y0 - ny, 0, x1 + nx, y1 + ny, 0, x1 - nx, y1 - ny, 0);
      dist.push(acc, acc, acc + len, acc + len);
      seed.push(sd, sd, sd, sd);
      idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      v += 4;
      acc += len;
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aDist', new THREE.Float32BufferAttribute(dist, 1));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
  g.setIndex(idx);
  return g;
}

const pulseVert = /* glsl */ `
  attribute float aDist;
  attribute float aSeed;
  varying float vDist;
  varying float vSeed;
  void main() {
    vDist = aDist;
    vSeed = aSeed;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const pulseFrag = /* glsl */ `
  uniform float uTime;
  uniform float uBoost;
  uniform vec3 uColor;
  varying float vDist;
  varying float vSeed;
  void main() {
    float x = fract(vDist * 0.42 - uTime * (0.32 + vSeed * 0.18) + vSeed * 7.0);
    float head = smoothstep(0.78, 0.97, x) * (1.0 - smoothstep(0.97, 1.0, x));
    float a = head * (0.55 + uBoost * 0.45) + uBoost * 0.08;
    if (a < 0.003) discard;
    gl_FragColor = vec4(uColor * (1.0 + uBoost), a);
  }
`;

/* ---------- Cena ---------- */
export function createBoardScene(canvas, { isMobile = false, lowPower = false, reducedMotion = false } = {}) {
  const lite = isMobile || lowPower;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 11);

  // Reflexos dos metais
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.75;
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight(0xeef0ff, 0x7c6fb0, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(-3, 5, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb9a6ff, 1.2);
  rim.position.set(5, -2, 3);
  scene.add(rim);

  const disposables = [envRT];
  const track = (o) => { disposables.push(o); return o; };

  const layout = buildLayout();
  const tex = makeLayerTextures(layout, lite ? 1536 : 2304);
  Object.values(tex).forEach(track);

  // Hierarquia: root (posição/escala) → tilt (inclinação + mouse) → board (giro no plano)
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  const board = new THREE.Group();
  root.add(tilt);
  tilt.add(board);
  scene.add(root);

  // Substrato FR-4 com cantos arredondados
  const shape = new THREE.Shape();
  const hw = W / 2;
  const hh = H / 2;
  const r = R_CORNER;
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  const coreGeo = track(new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: lite ? 4 : 8 }));
  const coreCapMat = track(new THREE.MeshStandardMaterial({ color: COLORS.fr4Top, roughness: 0.85 }));
  const coreSideMat = track(new THREE.MeshStandardMaterial({ color: COLORS.fr4, roughness: 0.7 }));
  const core = new THREE.Mesh(coreGeo, [coreCapMat, coreSideMat]);
  core.position.z = -T;
  board.add(core);

  // Camadas
  const planeGeo = track(new THREE.PlaneGeometry(W, H));
  const mkLayer = (mat, z) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(planeGeo, track(mat));
    g.add(m);
    g.userData.base = z;
    g.position.z = z;
    board.add(g);
    return g;
  };
  const copper = mkLayer(new THREE.MeshStandardMaterial({
    map: tex.copper, transparent: true, alphaTest: 0.4, metalness: 0.85, roughness: 0.32,
  }), 0.003);
  const maskMat = new THREE.MeshStandardMaterial({
    map: tex.mask, transparent: true, roughness: 0.38, metalness: 0.05,
  });
  const mask = mkLayer(maskMat, 0.006);
  const silkMat = new THREE.MeshStandardMaterial({
    map: tex.silk, transparent: true, alphaTest: 0.3, roughness: 0.8,
  });
  const silk = mkLayer(silkMat, 0.009);
  const silkWhite = new THREE.Color('#ffffff');
  const silkInk = new THREE.Color('#2b2f8f');

  // Pulsos de sinal sobre as trilhas (andam junto com a máscara)
  const pulseMat = track(new THREE.ShaderMaterial({
    vertexShader: pulseVert,
    fragmentShader: pulseFrag,
    uniforms: { uTime: { value: 0 }, uBoost: { value: 0 }, uColor: { value: COLORS.pulse } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  const pulses = new THREE.Mesh(track(makePulseGeometry(layout.traces)), pulseMat);
  pulses.position.z = 0.002;
  pulses.renderOrder = 2;
  mask.add(pulses);

  /* ----- Componentes ----- */
  const comps = new THREE.Group();
  comps.userData.base = 0.009;
  comps.position.z = 0.009;
  board.add(comps);

  const matBlack = track(new THREE.MeshStandardMaterial({ color: '#1a1a22', roughness: 0.55 }));
  const matTin = track(new THREE.MeshStandardMaterial({ color: '#e3e6ee', metalness: 1, roughness: 0.28 }));
  const matGold = track(new THREE.MeshStandardMaterial({ color: '#e2c27a', metalness: 1, roughness: 0.3 }));
  const matCap = track(new THREE.MeshStandardMaterial({ color: '#b88a5a', roughness: 0.6 }));
  const matChip = track(new THREE.MeshStandardMaterial({ map: track(makeChipTexture()), roughness: 0.5 }));
  const box = (w, h, d) => track(new THREE.BoxGeometry(w, h, d));

  const { x: cx, y: cy, size, pitch } = CHIP;
  // QFP: corpo + 32 terminais
  const chipBody = new THREE.Mesh(box(size, size, 0.13), [matBlack, matBlack, matBlack, matBlack, matChip, matBlack]);
  chipBody.position.set(cx, cy, 0.065 + 0.01);
  comps.add(chipBody);
  const legGeo = box(0.04, 0.16, 0.035);
  const legs = new THREE.InstancedMesh(legGeo, matTin, 32);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const one = new THREE.Vector3(1, 1, 1);
  let li = 0;
  for (let i = 0; i < 8; i++) {
    const o = (i - 3.5) * pitch;
    const place = (x, y, rot) => {
      q.setFromAxisAngle(zAxis, rot);
      m4.compose(new THREE.Vector3(x, y, 0.022), q, one);
      legs.setMatrixAt(li++, m4);
    };
    place(cx + o, cy + size / 2 + 0.06, 0);
    place(cx + o, cy - size / 2 - 0.06, 0);
    place(cx + size / 2 + 0.06, cy + o, Math.PI / 2);
    place(cx - size / 2 - 0.06, cy + o, Math.PI / 2);
  }
  comps.add(legs);

  // Barras de pinos: base preta + pinos dourados
  const addHeader = (xs, y) => {
    const n = xs.length;
    const base = new THREE.Mesh(box(n * HEADER_PITCH, 0.24, 0.2), matBlack);
    base.position.set((xs[0] + xs[n - 1]) / 2, y, 0.1);
    comps.add(base);
    const pins = new THREE.InstancedMesh(box(0.055, 0.055, 0.5), matGold, n);
    xs.forEach((x, k) => {
      m4.makeTranslation(x, y, 0.3);
      pins.setMatrixAt(k, m4);
    });
    comps.add(pins);
  };
  addHeader(layout.j1, layout.J1Y);
  addHeader(layout.j2, layout.J2Y);

  // Resistores 0805 (corpo + 2 terminais) e capacitores
  const smd = [...layout.resistors.map((p) => ({ ...p, cap: false })), ...layout.caps.map((p) => ({ ...p, cap: true }))];
  const rBodies = new THREE.InstancedMesh(box(0.17, 0.11, 0.06), matBlack, layout.resistors.length);
  const cBodies = new THREE.InstancedMesh(box(0.13, 0.09, 0.08), matCap, layout.caps.length);
  const ends = new THREE.InstancedMesh(box(0.045, 0.115, 0.065), matTin, smd.length * 2);
  let ri = 0;
  let ci = 0;
  smd.forEach((p, k) => {
    const half = p.cap ? 0.085 : 0.11;
    m4.makeTranslation(p.x, p.y, p.cap ? 0.04 : 0.03);
    if (p.cap) cBodies.setMatrixAt(ci++, m4); else rBodies.setMatrixAt(ri++, m4);
    m4.makeTranslation(p.x - half, p.y, 0.033);
    ends.setMatrixAt(k * 2, m4);
    m4.makeTranslation(p.x + half, p.y, 0.033);
    ends.setMatrixAt(k * 2 + 1, m4);
  });
  comps.add(rBodies, cBodies, ends);

  // LEDs com brilho
  const ledColors = ['#b69bff', '#7cc7ff', '#ffffff', '#b69bff'];
  const glowTex = track(makeRadialTexture([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']]));
  const ledMats = [];
  const ledGlows = [];
  layout.leds.forEach((l, k) => {
    const col = new THREE.Color(ledColors[k]);
    const mat = track(new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.2, roughness: 0.3, transparent: true, opacity: 0.95 }));
    ledMats.push(mat);
    const led = new THREE.Mesh(box(0.17, 0.11, 0.07), mat);
    led.position.set(l.x, l.y, 0.04);
    comps.add(led);
    const glowMat = track(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
    const glow = new THREE.Sprite(glowMat);
    glow.scale.setScalar(0.62);
    glow.position.set(l.x, l.y, 0.12);
    comps.add(glow);
    ledGlows.push(glow);
    const e1 = new THREE.Mesh(box(0.04, 0.115, 0.05), matTin);
    e1.position.set(l.x - 0.1, l.y, 0.03);
    const e2 = e1.clone();
    e2.position.x = l.x + 0.1;
    comps.add(e1, e2);
  });

  // Conector USB (sai um pouco da borda)
  const usb = new THREE.Mesh(box(0.62, 0.78, 0.3), matTin);
  usb.position.set(-2.78, 0, 0.16);
  comps.add(usb);
  const usbMouth = new THREE.Mesh(box(0.05, 0.6, 0.14), matBlack);
  usbMouth.position.set(-3.08, 0, 0.16);
  comps.add(usbMouth);

  // Cristal, regulador SOT-23 e capacitor eletrolítico
  const xtal = new THREE.Mesh(box(0.5, 0.2, 0.13), matTin);
  xtal.position.set(-0.68, -0.82, 0.075);
  comps.add(xtal);
  const reg = new THREE.Mesh(box(0.3, 0.17, 0.09), matBlack);
  reg.position.set(-1.75, 0.93, 0.055);
  comps.add(reg);
  const elecGroup = new THREE.Group();
  const elecGeo = track(new THREE.CylinderGeometry(0.3, 0.3, 0.62, lite ? 16 : 28));
  const elecMat = track(new THREE.MeshStandardMaterial({ color: '#2a2f52', roughness: 0.45, metalness: 0.2 }));
  const elec = new THREE.Mesh(elecGeo, elecMat);
  elec.rotation.x = Math.PI / 2;
  elec.position.z = 0.31;
  const elecTop = new THREE.Mesh(track(new THREE.CircleGeometry(0.27, lite ? 16 : 28)), matTin);
  elecTop.position.z = 0.621;
  const stripe = new THREE.Mesh(box(0.1, 0.02, 0.6), track(new THREE.MeshStandardMaterial({ color: '#c9c3ef', roughness: 0.5 })));
  stripe.position.set(0, -0.295, 0.31);
  elecGroup.add(elec, elecTop, stripe);
  elecGroup.position.set(-2.2, -0.95, 0);
  comps.add(elecGroup);

  // Sombra de contato sob a placa
  const shadowTex = track(makeRadialTexture([[0, 'rgba(40,30,110,0.55)'], [0.55, 'rgba(40,30,110,0.18)'], [1, 'rgba(40,30,110,0)']]));
  const shadowMat = track(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  const shadow = new THREE.Mesh(track(new THREE.PlaneGeometry(W * 1.5, H * 1.6)), shadowMat);
  shadow.position.z = -T - 0.55;
  board.add(shadow);

  /* ----- Estado e animação ----- */
  const layers = [copper, mask, silk, comps];
  const spread = [0.75, 1.55, 2.2, 3.0];
  const rig = { intro: 0, explode: 0 };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let scrollP = 0;
  let boost = 0;
  let time = 0;
  let w = 1;
  let h = 1;

  // k = 0: placa ao lado do texto; k = 1: placa aberta no centro
  const layoutView = (k = 0) => {
    const narrow = w < 900;
    camera.aspect = w / h;
    if (narrow) {
      // placa abaixo do texto no celular, sobe para o centro ao abrir
      root.scale.setScalar((w < 520 ? 0.5 : 0.62) - k * 0.04);
      camera.setViewOffset(w, h, 0, -h * 0.3 * (1 - k), w, h);
    } else {
      // placa à direita do texto no desktop
      root.scale.setScalar(0.66 - k * 0.05);
      camera.setViewOffset(w, h, -w * 0.24 * (1 - k * 0.8), h * 0.02, w, h);
    }
    camera.updateProjectionMatrix();
  };

  const resize = () => {
    w = canvas.clientWidth || window.innerWidth;
    h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    layoutView();
  };
  resize();

  const ease = (t) => t * t * (3 - 2 * t);
  // a placa só começa a abrir depois que o texto sai
  const scrollEase = () => ease(Math.min(1, Math.max(0, (scrollP - 0.08) / 0.62)));

  const update = (dt) => {
    time += dt;
    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 3);
    pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 3);
    boost = Math.max(0, boost - dt * 0.9);

    const intro = rig.intro;
    const sp = scrollEase();
    layoutView(sp);
    const e = Math.max(intro * 1.25, sp, rig.explode);

    layers.forEach((g, i) => {
      // na montagem, as camadas de cima chegam por último
      const lag = intro > 0 ? Math.min(1.6, intro * (1 + i * 0.25)) : 0;
      g.position.z = g.userData.base + spread[i] * Math.max(e, lag);
    });

    tilt.rotation.x = -0.82 - pointer.sy * 0.14 - sp * 0.42 + intro * 0.5;
    tilt.rotation.y = pointer.sx * 0.28 + intro * -0.6;
    board.rotation.z = 0.42 + sp * 0.22 - intro * 0.9 + (reducedMotion ? 0 : Math.sin(time * 0.35) * 0.025);
    root.position.y = -0.45 * sp + (reducedMotion ? 0 : Math.sin(time * 0.6) * 0.04);

    shadowMat.opacity = 1 - Math.min(1, e) * 0.6;
    maskMat.opacity = 1 - Math.min(1, e) * 0.22;
    // solta no ar, a serigrafia branca some no fundo claro: escurece um pouco
    silkMat.color.lerpColors(silkWhite, silkInk, Math.min(1, Math.max(0, (e - 0.3) / 0.5)));
    pulseMat.uniforms.uTime.value = reducedMotion ? 1.3 : time;
    pulseMat.uniforms.uBoost.value = boost;
    const blink = reducedMotion ? 1 : 0.75 + 0.25 * Math.sin(time * 2.2);
    ledMats.forEach((m, k) => { m.emissiveIntensity = (k % 2 ? blink : 1.8 - blink) * (1 + boost * 2); });
    ledGlows.forEach((g, k) => { g.material.opacity = 0.55 + 0.35 * (k % 2 ? blink : 1.6 - blink) + boost * 0.4; });
  };

  // Pontos de ancoragem das legendas das camadas (em pixels de tela)
  const anchor = new THREE.Vector3();
  const layerAnchors = () => {
    const objs = [core, ...layers];
    return objs.map((o, i) => {
      const z = i === 0 ? -T / 2 : 0.05;
      anchor.set(W / 2 - 0.1, -H / 2 + 0.25, z);
      o.localToWorld(anchor);
      anchor.project(camera);
      return { x: (anchor.x * 0.5 + 0.5) * w, y: (-anchor.y * 0.5 + 0.5) * h };
    });
  };

  return {
    rig,
    render(dt) {
      update(dt);
      renderer.render(scene, camera);
    },
    resize,
    setPointer(x, y) { pointer.x = x; pointer.y = y; },
    setScroll(p) { scrollP = p; },
    pulse(amount = 1) { boost = Math.min(1.5, boost + amount); },
    explodeAmount() { return Math.max(rig.intro * 1.25, scrollEase(), rig.explode); },
    layerAnchors,
    dispose() {
      scene.traverse((o) => {
        if (o.isMesh || o.isSprite || o.isInstancedMesh) {
          o.geometry?.dispose();
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => { m.map?.dispose(); m.dispose(); });
        }
        if (o.isInstancedMesh) o.dispose();
      });
      disposables.forEach((d) => d.dispose?.());
      scene.environment = null;
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
