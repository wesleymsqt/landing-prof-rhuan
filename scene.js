/* =========================================================
   Prof. Rhuan Nunes · cena 3D do hero
   Uma superfície z = f(x, y) desenhada como papel quadriculado,
   que muda de equação conforme o scroll (ou o clique), cercada por
   fórmulas escritas à mão e sólidos geométricos em arame.
   Tudo procedural, sem GLB.
   ========================================================= */
import * as THREE from 'three';

const INK = '#141a5c';
const VIOLET = '#5b34e6';
const ORANGE = '#ff7a1a';

// As funções da superfície (mesma ordem do shader e das legendas do HTML)
export const FUNCTIONS = [
  { eq: 'z = x² − y²', name: 'Paraboloide hiperbólico, a “sela”' },
  { eq: 'z = cos(6r − t) · e^(−1,6r)', name: 'Onda amortecida, como uma gota na água' },
  { eq: 'z = sen(3x) · cos(3y)', name: 'Produto de senoides' },
  { eq: 'z = e^(−3(x² + y²))', name: 'Gaussiana, a curva de sino em 3D' },
];

const FORMULAS = [
  'a^{2} + b^{2} = c^{2}',
  'y = ax^{2} + bx + c',
  'e^{iπ} + 1 = 0',
  'Δ = b^{2} − 4ac',
  '∫ 2x dx = x^{2} + C',
  'sen^{2}θ + cos^{2}θ = 1',
  'π ≈ 3,14159',
  'f′(x) = lim_{h→0} [f(x+h) − f(x)] / h',
  '√2 ≈ 1,414',
  '1/2 + 1/4 + 1/8 + … = 1',
  'd/dx sen x = cos x',
  'x = (−b ± √Δ) / 2a',
];

/* ---------- Fórmula "manuscrita" em canvas, com ^{} e _{} ---------- */
function parseFormula(src) {
  const out = [];
  let i = 0;
  let buf = '';
  const flush = (mode = 'n') => { if (buf) out.push({ t: buf, m: mode }); buf = ''; };
  while (i < src.length) {
    const c = src[i];
    if ((c === '^' || c === '_') && src[i + 1] === '{') {
      flush();
      const end = src.indexOf('}', i + 2);
      out.push({ t: src.slice(i + 2, end), m: c === '^' ? 'sup' : 'sub' });
      i = end + 1;
    } else {
      buf += c;
      i++;
    }
  }
  flush();
  return out;
}

function drawFormula(canvas, src, color, fontFamily) {
  const g = canvas.getContext('2d');
  const size = 76;
  const parts = parseFormula(src);
  const font = (s) => `600 ${s}px ${fontFamily}`;
  g.font = font(size);
  let w = 0;
  parts.forEach((p) => {
    g.font = font(p.m === 'n' ? size : size * 0.62);
    w += g.measureText(p.t).width;
  });
  canvas.width = Math.ceil(w + 40);
  canvas.height = Math.ceil(size * 1.7);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  let x = 20;
  const base = size * 1.15;
  parts.forEach((p) => {
    const s = p.m === 'n' ? size : size * 0.62;
    ctx.font = font(s);
    const y = p.m === 'sup' ? base - size * 0.42 : p.m === 'sub' ? base + size * 0.22 : base;
    ctx.fillText(p.t, x, y);
    x += ctx.measureText(p.t).width;
  });
}

/* ---------- Shaders da superfície ---------- */
const surfaceVert = /* glsl */ `
  uniform float uTime;
  uniform float uA;
  uniform float uB;
  uniform float uMix;
  uniform float uRise;
  varying vec2 vUv;
  varying float vH;
  varying vec3 vPos;

  float fn(float i, vec2 p) {
    float r = length(p);
    if (i < 0.5) return 0.55 * (p.x * p.x - p.y * p.y);
    if (i < 1.5) return 0.5 * cos(6.0 * r - uTime * 1.6) * exp(-1.6 * r);
    if (i < 2.5) return 0.34 * sin(3.0 * p.x + uTime * 0.6) * cos(3.0 * p.y + uTime * 0.4);
    return 0.95 * exp(-3.0 * dot(p, p)) - 0.18;
  }

  void main() {
    vUv = uv;
    vec2 p = position.xy / 2.2; // [-1, 1]
    float h = mix(fn(uA, p), fn(uB, p), uMix) * uRise;
    vH = h;
    vec3 pos = vec3(position.x, h * 1.5, -position.y);
    vPos = pos;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const surfaceFrag = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uViolet;
  uniform vec3 uOrange;
  uniform float uTime;
  varying vec2 vUv;
  varying float vH;
  varying vec3 vPos;

  float gridLine(vec2 uv, float n, float w) {
    vec2 g = abs(fract(uv * n - 0.5) - 0.5) / fwidth(uv * n);
    return 1.0 - min(min(g.x, g.y) / w, 1.0);
  }

  void main() {
    // relevo: marinho embaixo, roxo no meio e laranja nos picos
    float t = clamp(vH * 0.9 + 0.5, 0.0, 1.0);
    vec3 base = mix(uInk, uViolet, smoothstep(0.15, 0.6, t));
    base = mix(base, uOrange, smoothstep(0.68, 0.95, t));

    // papel quadriculado: linhas finas e linhas grossas a cada 4
    float fine = gridLine(vUv, 24.0, 1.0);
    float bold = gridLine(vUv, 6.0, 1.6);
    float lines = max(fine * 0.55, bold);

    // curvas de nível
    float iso = abs(fract(vH * 9.0) - 0.5) / fwidth(vH * 9.0);
    float contour = 1.0 - min(iso / 1.2, 1.0);

    // a superfície some nas bordas
    float edge = smoothstep(1.0, 0.72, length(vUv - 0.5) * 2.0);

    vec3 col = mix(base, vec3(1.0), 0.78);
    col = mix(col, base, lines);
    col = mix(col, uOrange, contour * 0.35);
    float a = (0.38 + lines * 0.6 + contour * 0.15) * edge;
    if (a < 0.01) discard;
    gl_FragColor = vec4(col, a);
  }
`;

/* ---------- Cena ---------- */
export function createMathScene(canvas, { isMobile = false, lowPower = false, reducedMotion = false } = {}) {
  const lite = isMobile || lowPower;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 3.1, 7.6);
  camera.lookAt(0, 0.1, 0);

  const disposables = [];
  const track = (o) => { disposables.push(o); return o; };

  const root = new THREE.Group(); // posição, escala e inclinação do mouse
  const spin = new THREE.Group(); // giro lento em torno do eixo vertical
  root.add(spin);
  scene.add(root);

  /* ----- Superfície ----- */
  const seg = lite ? 70 : 140;
  const surfGeo = track(new THREE.PlaneGeometry(4.4, 4.4, seg, seg));
  const surfMat = track(new THREE.ShaderMaterial({
    vertexShader: surfaceVert,
    fragmentShader: surfaceFrag,
    uniforms: {
      uTime: { value: 0 },
      uA: { value: 0 },
      uB: { value: 1 },
      uMix: { value: 0 },
      uRise: { value: 1 },
      uInk: { value: new THREE.Color(INK) },
      uViolet: { value: new THREE.Color(VIOLET) },
      uOrange: { value: new THREE.Color(ORANGE) },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const surface = new THREE.Mesh(surfGeo, surfMat);
  spin.add(surface);

  /* ----- Eixos x, y, z com setas ----- */
  const axisMat = track(new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.55 }));
  const axisGeo = track(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-2.4, 0, 0), new THREE.Vector3(2.4, 0, 0),
    new THREE.Vector3(0, -0.6, 0), new THREE.Vector3(0, 1.9, 0),
    new THREE.Vector3(0, 0, 2.4), new THREE.Vector3(0, 0, -2.4),
  ]));
  const axes = new THREE.LineSegments(axisGeo, axisMat);
  spin.add(axes);
  const coneGeo = track(new THREE.ConeGeometry(0.05, 0.16, 12));
  const coneMat = track(new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.7 }));
  [[2.4, 0, 0, 0, 0, -Math.PI / 2], [0, 1.9, 0, 0, 0, 0], [0, 0, -2.4, -Math.PI / 2, 0, 0]].forEach(([x, y, z, rx, ry, rz]) => {
    const c = new THREE.Mesh(coneGeo, coneMat);
    c.position.set(x, y, z);
    c.rotation.set(rx, ry, rz);
    spin.add(c);
  });

  /* ----- Fórmulas em sprites ----- */
  const handFont = '"Caveat", "Segoe Print", "Comic Sans MS", cursive';
  const formulaColors = [INK, VIOLET, INK, ORANGE, INK, VIOLET];
  const formulaSprites = [];
  const nForm = lite ? 7 : 10;
  for (let i = 0; i < nForm; i++) {
    const c = document.createElement('canvas');
    const col = formulaColors[i % formulaColors.length];
    drawFormula(c, FORMULAS[i], col, handFont);
    const tex = track(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = track(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.9 }));
    const sp = new THREE.Sprite(mat);
    const hgt = 0.3;
    sp.scale.set((hgt * c.width) / c.height, hgt, 1);
    // anel em volta da superfície, em alturas diferentes
    const ang = (i / nForm) * Math.PI * 2 + 0.3;
    const rad = 2.35 + (i % 2) * 0.3;
    sp.userData = { ang, rad, y: 0.5 + ((i * 7) % 10) / 10 * 1.9, speed: 0.04 + (i % 4) * 0.012, phase: i * 1.7, canvas: c, src: FORMULAS[i], col };
    root.add(sp);
    formulaSprites.push(sp);
  }
  // As fontes da web chegam depois: redesenha as fórmulas com a Caveat
  if (document.fonts?.load) {
    document.fonts.load(`600 76px "Caveat"`).then(() => {
      formulaSprites.forEach((sp) => {
        const { canvas: c, src, col } = sp.userData;
        drawFormula(c, src, col, handFont);
        sp.material.map.needsUpdate = true;
        sp.scale.set((0.3 * c.width) / c.height, 0.3, 1);
      });
    }).catch(() => {});
  }

  /* ----- Sólidos geométricos em arame ----- */
  const solids = [];
  const addSolid = (geo, color, pos, scale) => {
    const edges = track(new THREE.EdgesGeometry(track(geo)));
    const mat = track(new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 }));
    const line = new THREE.LineSegments(edges, mat);
    const fillMat = track(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.08, depthWrite: false }));
    const fill = new THREE.Mesh(geo, fillMat);
    const g = new THREE.Group();
    g.add(fill, line);
    g.position.set(...pos);
    g.scale.setScalar(scale);
    g.userData = { base: pos[1], phase: Math.random() * 6, rs: 0.2 + Math.random() * 0.3 };
    root.add(g);
    solids.push(g);
  };
  addSolid(new THREE.IcosahedronGeometry(1, 0), VIOLET, [-2.2, 1.7, -1.2], 0.38);
  addSolid(new THREE.OctahedronGeometry(1, 0), ORANGE, [2.6, 1.9, -0.9], 0.36);
  addSolid(new THREE.TorusGeometry(1, 0.38, 8, lite ? 18 : 28), INK, [2.4, -0.4, 1.2], 0.3);
  if (!lite) addSolid(new THREE.TetrahedronGeometry(1, 0), VIOLET, [-1.6, -0.7, 1.9], 0.28);

  // Ponto laranja que "passeia" pela superfície, como num gráfico animado
  const dotMat = track(new THREE.MeshBasicMaterial({ color: ORANGE }));
  const dot = new THREE.Mesh(track(new THREE.SphereGeometry(0.075, 18, 12)), dotMat);
  spin.add(dot);
  const trailN = 60;
  const trailPos = new Float32Array(trailN * 3);
  const trailGeo = track(new THREE.BufferGeometry());
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const trailMat = track(new THREE.LineBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.8 }));
  const trail = new THREE.Line(trailGeo, trailMat);
  spin.add(trail);

  // Mesma função do shader, em JS, para o ponto acompanhar a superfície
  const fnJS = (i, x, y, t) => {
    const r = Math.hypot(x, y);
    if (i < 0.5) return 0.55 * (x * x - y * y);
    if (i < 1.5) return 0.5 * Math.cos(6 * r - t * 1.6) * Math.exp(-1.6 * r);
    if (i < 2.5) return 0.34 * Math.sin(3 * x + t * 0.6) * Math.cos(3 * y + t * 0.4);
    return 0.95 * Math.exp(-3 * (x * x + y * y)) - 0.18;
  };

  /* ----- Estado ----- */
  const rig = { intro: 0 };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let scrollP = 0;
  let clickTarget = 0; // cada clique soma 1 (próxima função)
  let clickNow = 0;
  let time = 0;
  let w = 1;
  let h = 1;
  let narrow = false;
  let stage = 0; // posição contínua na lista de funções

  const layoutView = (k) => {
    camera.aspect = w / h;
    if (narrow) {
      root.scale.setScalar(w < 520 ? 0.62 : 0.74);
      camera.setViewOffset(w, h, 0, -h * 0.27 * (1 - k * 0.3), w, h);
    } else {
      root.scale.setScalar(0.8);
      camera.setViewOffset(w, h, -w * 0.27, h * 0.02, w, h);
    }
    camera.updateProjectionMatrix();
  };

  const resize = () => {
    w = canvas.clientWidth || window.innerWidth;
    h = canvas.clientHeight || window.innerHeight;
    narrow = w < 900;
    renderer.setSize(w, h, false);
    layoutView(0);
  };
  resize();

  const smooth = (x) => x * x * (3 - 2 * x);
  const tmp = new THREE.Vector3();

  const update = (dt) => {
    time += reducedMotion ? 0 : dt;
    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 3);
    pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 3);
    clickNow += (clickTarget - clickNow) * Math.min(1, dt * 2.5);

    // scroll percorre as 4 funções; o clique avança uma
    stage = clickNow + Math.min(1, Math.max(0, scrollP)) * (FUNCTIONS.length - 1);
    const n = FUNCTIONS.length;
    const a = Math.floor(stage);
    const f = stage - a;
    const iA = ((a % n) + n) % n;
    const iB = (iA + 1) % n;
    const mixV = smooth(Math.min(1, Math.max(0, (f - 0.15) / 0.7)));
    const u = surfMat.uniforms;
    u.uA.value = iA;
    u.uB.value = iB;
    u.uMix.value = mixV;
    u.uTime.value = reducedMotion ? 1.0 : time;
    const intro = rig.intro;
    u.uRise.value = 1 - smooth(intro);

    root.rotation.x = -pointer.sy * 0.12 + intro * 0.35;
    root.rotation.y = pointer.sx * 0.35;
    spin.rotation.y = (reducedMotion ? 0.6 : time * 0.08 + 0.6) + scrollP * 0.9 - intro * 1.2;
    root.position.y = reducedMotion ? 0 : Math.sin(time * 0.5) * 0.05;

    // ponto em uma curva de Lissajous sobre a superfície
    const lis = (tt) => [Math.sin(tt * 0.9) * 0.78, Math.sin(tt * 1.3 + 1) * 0.78];
    const hAt = (x, y) => (fnJS(iA, x, y, u.uTime.value) * (1 - mixV) + fnJS(iB, x, y, u.uTime.value) * mixV) * u.uRise.value * 1.5;
    const [dx, dy] = lis(time * 0.7);
    dot.position.set(dx * 2.2, hAt(dx, dy) + 0.06, -dy * 2.2);
    for (let i = 0; i < trailN; i++) {
      const [tx, ty] = lis(time * 0.7 - i * 0.025);
      trailPos[i * 3] = tx * 2.2;
      trailPos[i * 3 + 1] = hAt(tx, ty) + 0.04;
      trailPos[i * 3 + 2] = -ty * 2.2;
    }
    trailGeo.attributes.position.needsUpdate = true;
    dot.visible = trail.visible = !reducedMotion;

    // fórmulas orbitam devagar; somem um pouco na intro
    formulaSprites.forEach((sp) => {
      const d = sp.userData;
      const ang = d.ang + time * d.speed;
      sp.position.set(Math.cos(ang) * d.rad, d.y + Math.sin(time * 0.8 + d.phase) * 0.08, Math.sin(ang) * d.rad * 0.55 - 0.3);
      // atrás da superfície ficam mais claras
      const depth = (Math.sin(ang) + 1) / 2; // 0 atrás, 1 na frente
      let o = (0.35 + depth * 0.6) * (1 - intro);
      // não deixa fórmula passar por cima do texto do hero
      sp.getWorldPosition(tmp).project(camera);
      if (!narrow) {
        const sx = (tmp.x * 0.5 + 0.5) * w;
        o *= Math.min(1, Math.max(0.08, (sx - w * 0.46) / (w * 0.06)));
      } else if (scrollP < 0.05) {
        const sy = (-tmp.y * 0.5 + 0.5) * h;
        o *= Math.min(1, Math.max(0, (sy - h * 0.5) / (h * 0.05)));
      }
      sp.material.opacity = o;
    });
    solids.forEach((g) => {
      const d = g.userData;
      g.rotation.x += dt * d.rs;
      g.rotation.y += dt * d.rs * 0.7;
      g.position.y = d.base + Math.sin(time * 0.7 + d.phase) * 0.12;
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
    next() { clickTarget += 1; },
    // índice da função mais visível agora (para a legenda no HTML)
    currentIndex() {
      const n = FUNCTIONS.length;
      return ((Math.round(stage) % n) + n) % n;
    },
    dispose() {
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => { m.map?.dispose(); m.dispose(); });
        }
      });
      disposables.forEach((d) => d.dispose?.());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
