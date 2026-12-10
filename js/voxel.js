/* Infosys case study: "Questions, built into answers".
   - A sticky three.js stage of solid blocks (one InstancedMesh). Each chapter names a
     shape; scrolling between chapters rebuilds the blocks from one shape into the next,
     each block arcing and turning on its own path. Drag turns it, a click shakes it.
   - Kinetic type: a band of CXO questions whose speed and lean follow scroll velocity;
     the headline trades weight from "hype" to "value" as you leave the hero; chapter
     heads gain weight as they reach the middle of the screen; the close line inks in. */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const motion = !reduce.matches;
reduce.addEventListener('change', () => location.reload());
const clamp01 = (n) => Math.min(1, Math.max(0, n));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const narrow = () => innerWidth <= 900;
function seeded(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Nav ---------- */
const navLinks = $('#nav-links');
const navToggle = $('.nav-toggle');
navToggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('is-open');
  navToggle.setAttribute('aria-expanded', String(open));
});

/* ---------- Film player ---------- */
const dialog = $('#player');
const frameHolder = $('.player-frame');
$$('.film-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    frameHolder.innerHTML = '';
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${btn.dataset.yt}?autoplay=1&rel=0`;
    f.title = btn.getAttribute('aria-label').replace('Play film: ', '');
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    frameHolder.appendChild(f);
    dialog.showModal();
  });
});
$('.player-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => { frameHolder.innerHTML = ''; });
$$('.film-btn img').forEach((img) => {
  const fallback = () => { if (!img.src.includes('hqdefault')) img.src = img.src.replace('maxresdefault', 'hqdefault'); };
  img.addEventListener('error', fallback);
  if (img.complete && img.naturalWidth === 0) fallback();
});

/* ---------- Shapes: ASCII drawings extruded into blocks ----------
   n navy, r red, s steel, m mist, w white. Upper case = a deeper block (a slab). */
const COLORS = { n: '#191E32', r: '#DD1E3F', s: '#8A9AB8', m: '#C0CCE0', w: '#EEF1F6' };
function ascii(rows, { depth = 2, deep = 5, scale = 1 } = {}) {
  const h = rows.length, w = Math.max(...rows.map((r) => r.length));
  const out = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const d = ch === ch.toUpperCase() ? deep : depth;
    for (let z = 0; z < d; z++) {
      out.push({ x: (x - (w - 1) / 2) * scale, y: ((h - 1) / 2 - y) * scale, z: (z - (d - 1) / 2) * scale, c: ch.toLowerCase(), s: scale });
    }
  }));
  return out;
}
function calendar() {
  const r = seeded(4), out = [], cols = 7, rows = 5, pitch = 2.7, tilt = 0.62;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const isFwd = i === 4 && j === 2;
    const hgt = isFwd ? 7 : 1 + Math.floor(r() * 3);
    const col = isFwd ? 'r' : (r() < 0.6 ? 's' : 'm');
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let k = 0; k < hgt; k++) {
      const x = (i - (cols - 1) / 2) * pitch + a - 0.5;
      const z = (j - (rows - 1) / 2) * pitch + b - 0.5;
      const y = k - 2.5;
      // Tip the board back so it reads as a calendar seen from above.
      out.push({ x: x * 0.78, y: (y * Math.cos(tilt) - z * Math.sin(tilt)) * 0.78, z: (y * Math.sin(tilt) + z * Math.cos(tilt)) * 0.78, c: col, s: 0.78 });
    }
  }
  return out;
}
const SHAPES = {
  question: { label: 'A question mark built from blocks', pts: ascii([
    '...nnnnn...',
    '..nnnnnnn..',
    '.nnn...nnn.',
    '.nn.....nn.',
    '........nn.',
    '.......nnn.',
    '.....nnnn..',
    '....nnn....',
    '....nn.....',
    '....nn.....',
    '...........',
    '....rr.....',
    '....rr.....',
  ], { depth: 3 }) },
  calendar: { label: 'A calendar crowded with blocks, one red block standing tallest', pts: calendar() },
  bubble: { label: 'A speech bubble', pts: ascii([
    '.nnnnnnnnnnnnn.',
    'nnnnnnnnnnnnnnn',
    'nn...........nn',
    'nn..rr.rr.rr.nn',
    'nn..rr.rr.rr.nn',
    'nn...........nn',
    'nnnnnnnnnnnnnnn',
    '.nnnnnnnnnnnnn.',
    '..nnn..........',
    '.nnn...........',
    'nn.............',
  ], { depth: 2 }) },
  flag: { label: 'A golf flag on a green', pts: ascii([
    '.....nrrrrrr..',
    '.....nrrrrrrr.',
    '.....nrrrrrr..',
    '.....nrrrrr...',
    '.....nrrr.....',
    '.....n........',
    '.....n........',
    '.....n........',
    '.....n........',
    '.....n........',
    '..MMMnMMMMMM..',
    'MMMMMMMMMMMMMM',
  ], { depth: 1, deep: 7 }) },
  chip: { label: 'A processor chip', pts: ascii([
    '..s.s.s.s.s..',
    '.nnnnnnnnnnn.',
    'snnnnnnnnnnns',
    '.nnmmmmmmmnn.',
    'snnmrrrrrmnns',
    '.nnmrrrrrmnn.',
    'snnmrrrrrmnns',
    '.nnmmmmmmmnn.',
    'snnnnnnnnnnns',
    '.nnnnnnnnnnn.',
    '..s.s.s.s.s..',
  ], { depth: 2 }) },
  play: { label: 'A film screen with a play button', pts: ascii([
    'nnnnnnnnnnnnnnn',
    'n.............n',
    'n....rr.......n',
    'n....rrrr.....n',
    'n....rrrrrr...n',
    'n....rrrrrrr..n',
    'n....rrrrrr...n',
    'n....rrrr.....n',
    'n....rr.......n',
    'n.............n',
    'nnnnnnnnnnnnnnn',
    '......nnn......',
    '....nnnnnnn....',
  ], { depth: 2 }) },
  racket: { label: 'A tennis racket and ball', pts: ascii([
    '...nnnnn.....',
    '..nnsssnn....',
    '.nnsmsmsnn...',
    '.nsmsmsmsn...',
    '.nnsmsmsnn...',
    '..nnsssnn....',
    '...nnnnn.....',
    '....nnn......',
    '.....n.......',
    '.....n...rr..',
    '.....n..rrrr.',
    '....rrr.rrrr.',
    '....rrr..rr..',
  ], { depth: 2 }) },
  cup: { label: 'A coffee cup with steam', pts: ascii([
    '..s...s...s....',
    '...s...s...s...',
    '..s...s...s....',
    '...............',
    'nnnnnnnnnnn....',
    'nwwwwwwwwwnnnn.',
    'nwwwwwwwwwn..n.',
    'nwwwwwwwwwn..n.',
    'nwwwwwwwwwnnnn.',
    '.nwwwwwwwn.....',
    '..nnnnnnn......',
    'RRRRRRRRRRRRR..',
  ], { depth: 3, deep: 4 }) },
  table: { label: 'A boardroom table with chairs', pts: ascii([
    '.nn.........nn.',
    '.nn.........nn.',
    '.nn.........nn.',
    'nnnn.......nnnn',
    'RRRRRRRRRRRRRRR',
    '.s...........s.',
    '.s...........s.',
    '.s...........s.',
    'nn...........nn',
  ], { depth: 2, deep: 6 }) },
  chevron: { label: 'The forward chevron', pts: ascii([
    'rrr..........',
    'rrrr.........',
    '.rrrr........',
    '..rrrr.......',
    '...rrrr......',
    '....rrrr.....',
    '.....rrrr....',
    '....rrrr.....',
    '...rrrr......',
    '..rrrr.......',
    '.rrrr........',
    'rrrr.........',
    'rrr..........',
  ], { depth: 3 }) },
};

/* ---------- Chapters -> shapes ---------- */
const chapters = $$('.chap[data-shape]');
let marks = [];
function measure() {
  marks = chapters.map((el) => {
    const r = el.getBoundingClientRect();
    return { y: r.top + scrollY + r.height / 2 - innerHeight / 2, shape: el.dataset.shape };
  });
  marks[0].y = Math.min(marks[0].y, 0);
}
/* Returns the two shapes either side of the scroll position and how far between them. */
function shapeAt(y) {
  if (y <= marks[0].y) return [0, 0, 0];
  for (let i = 1; i < marks.length; i++) {
    if (y <= marks[i].y) {
      const f = (y - marks[i - 1].y) / (marks[i].y - marks[i - 1].y);
      return [i - 1, i, smooth(0.25, 0.75, f)];
    }
  }
  const last = marks.length - 1;
  return [last, last, 0];
}

/* ---------- Kinetic type ---------- */
const heroEl = $('.chap-hero');
const htHype = $('.ht-hype');
const htValue = $('.ht-value');
requestAnimationFrame(() => heroEl.classList.add('is-loaded'));

const rows = $$('.ticker-row');
rows.forEach((row) => { row.innerHTML += row.innerHTML; });
const tick = rows.map((row, i) => ({ row, x: 0, dir: i % 2 ? 1 : -1 }));
let lastY = scrollY, vel = 0, lean = 0;

const kins = $$('.kin');
const closeLine = $('.close-line');
const words = closeLine.textContent.trim().split(/\s+/);
closeLine.setAttribute('aria-label', words.join(' '));
closeLine.textContent = '';
const wordEls = words.map((w, i) => {
  const s = document.createElement('span');
  s.className = 'w';
  s.setAttribute('aria-hidden', 'true');
  s.textContent = w + (i < words.length - 1 ? ' ' : '');
  closeLine.appendChild(s);
  return s;
});

const screen = $('.fwd-screen');

function typeFrame(dt) {
  // Hero: weight moves from hype to value as you leave it.
  const hr = heroEl.getBoundingClientRect();
  const p = clamp01(-hr.top / (hr.height * 0.7));
  htHype.style.fontWeight = String(Math.round(800 - 650 * p));
  htValue.style.fontWeight = String(Math.round(200 + 600 * p));

  // Question band: drifts on its own, rushes and leans with the scroll.
  const dy = scrollY - lastY;
  lastY = scrollY;
  vel = lerp(vel, dy / Math.max(dt, 1) * 16, 0.2);
  lean = lerp(lean, Math.max(-14, Math.min(14, -vel * 0.6)), 0.12);
  tick.forEach((t) => {
    const half = t.row.scrollWidth / 2;
    t.x += t.dir * (0.6 + Math.abs(vel) * 0.5) * (dt / 16);
    if (t.x < -half) t.x += half;
    if (t.x > 0) t.x -= half;
    t.row.style.transform = `translate3d(${t.x}px, 0, 0) skewX(${lean}deg)`;
  });

  // Chapter heads and step numbers gain weight as they reach the middle of the screen.
  kins.forEach((el) => {
    const r = el.getBoundingClientRect();
    const near = 1 - clamp01(Math.abs(r.top + r.height / 2 - innerHeight / 2) / (innerHeight * 0.45));
    el.style.fontWeight = String(Math.round(200 + 600 * easeInOut(near)));
  });

  // Close line inks in as it rises.
  const cr = closeLine.getBoundingClientRect();
  const ink = clamp01((innerHeight * 0.85 - cr.top) / (innerHeight * 0.5));
  wordEls.forEach((w, i) => w.classList.toggle('is-ink', ink > (i + 1) / (wordEls.length + 1)));

  // The event identity opens from its centre as it comes up the screen.
  const sr = screen.getBoundingClientRect();
  const o = easeInOut(clamp01((innerHeight - sr.top) / (innerHeight * 0.6)));
  const inset = (1 - o) * 50;
  screen.style.clipPath = `inset(${inset * 0.9}% ${inset}% ${inset * 0.9}% ${inset}%)`;
  screen.style.transform = `perspective(1200px) rotateX(${(1 - o) * 14}deg)`;
}

/* ---------- The stage ---------- */
const canvas = $('#stage');
let st = null;

async function initStage() {
  let THREE;
  try { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'); } catch (e) { return null; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0xffffff, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  camera.position.set(0, 3, 38);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xC0CCE0, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(10, 18, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
  sun.shadow.radius = 6;
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -9;
  ground.receiveShadow = true;
  scene.add(ground);

  // Every shape is shuffled once so blocks take crossing paths between shapes.
  const names = Object.keys(SHAPES);
  const N = Math.max(...names.map((n) => SHAPES[n].pts.length));
  const rs = seeded(21);
  names.forEach((n) => {
    const a = SHAPES[n].pts;
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rs() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  });
  const ra = seeded(5);
  const per = Array.from({ length: N }, () => ({
    delay: ra() * 0.35, lift: 2 + ra() * 5, ax: ra() - 0.5, ay: ra() - 0.5, az: ra() - 0.5,
    hide: new THREE.Vector3((ra() - 0.5) * 6, (ra() - 0.5) * 6, (ra() - 0.5) * 6),
    kick: new THREE.Vector3(ra() - 0.5, ra() - 0.5, ra() - 0.5).normalize(),
  }));

  const geo = new THREE.BoxGeometry(0.92, 0.92, 0.92);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 });
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.castShadow = true;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
  const group = new THREE.Group();
  group.add(mesh);
  scene.add(group);

  const palette = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, new THREE.Color(v)]));

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Pull the camera back on narrow stages so wide shapes still fit.
    camera.position.z = 38 * Math.max(1, 0.95 / camera.aspect);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  return { THREE, renderer, scene, camera, mesh, group, N, per, palette,
    m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), v: new THREE.Vector3(), sc: new THREE.Vector3(), col: new THREE.Color() };
}

/* Drag to turn, click to shake */
let spin = 0, spinVel = 0, dragging = false, dragX = 0, moved = 0, shake = 0, aimX = 0, aimY = 0, tiltX = 0, tiltY = 0;
canvas.addEventListener('pointerdown', (e) => {
  dragging = true; dragX = e.clientX; moved = 0;
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('is-dragging');
});
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  aimX = (e.clientX - r.left) / r.width * 2 - 1;
  aimY = (e.clientY - r.top) / r.height * 2 - 1;
  if (!dragging) return;
  const dx = e.clientX - dragX;
  dragX = e.clientX;
  moved += Math.abs(dx);
  spinVel = dx * 0.008;
  spin += spinVel;
});
const endDrag = () => {
  if (dragging && moved < 4) shake = 1;
  dragging = false;
  canvas.classList.remove('is-dragging');
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('pointerleave', () => { aimX = 0; aimY = 0; });

let lastLabel = '';
function stageFrame(time, dt) {
  const { mesh, group, N, per, palette, m, q, e, v, sc, col, camera, renderer, scene } = st;
  const [ia, ib, t] = shapeAt(scrollY);
  const A = SHAPES[marks[ia].shape], B = SHAPES[marks[ib].shape];
  const label = (t < 0.5 ? A : B).label;
  if (label !== lastLabel) { canvas.setAttribute('aria-label', label); lastLabel = label; }

  shake = Math.max(0, shake - dt / 900);
  const kick = Math.sin(shake * Math.PI) * 3.5;

  for (let i = 0; i < N; i++) {
    const P = per[i];
    const a = A.pts[i], b = B.pts[i];
    const k = easeInOut(smooth(P.delay, P.delay + 0.65, t));
    const ax = a ? a.x : P.hide.x, ay = a ? a.y : P.hide.y, az = a ? a.z : P.hide.z;
    const bx = b ? b.x : P.hide.x, by = b ? b.y : P.hide.y, bz = b ? b.z : P.hide.z;
    const sa = a ? a.s : 0, sb = b ? b.s : 0;
    const arc = Math.sin(k * Math.PI);
    v.set(lerp(ax, bx, k), lerp(ay, by, k) + arc * P.lift * (ia !== ib ? 1 : 0), lerp(az, bz, k));
    v.addScaledVector(P.kick, kick);
    const turn = k * Math.PI * 2 * (ia !== ib ? 1 : 0);
    e.set(P.ax * turn, P.ay * turn + shake * P.az * 6, P.az * turn);
    q.setFromEuler(e);
    const s = lerp(sa, sb, k) * (1 - arc * 0.25);
    sc.set(s, s, s);
    m.compose(v, q, sc);
    mesh.setMatrixAt(i, m);
    col.copy(palette[a ? a.c : (b ? b.c : 'm')]).lerp(palette[b ? b.c : (a ? a.c : 'm')], k);
    mesh.setColorAt(i, col);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;

  // Idle sway, plus the reader's drag, easing back toward facing front.
  if (!dragging) { spinVel *= 0.94; spin += spinVel; spin *= 0.985; }
  tiltX = lerp(tiltX, aimX, 0.05);
  tiltY = lerp(tiltY, aimY, 0.05);
  group.rotation.y = Math.sin(time / 2600) * 0.35 + spin + tiltX * 0.25;
  group.rotation.x = 0.08 + tiltY * 0.12;
  renderer.render(scene, camera);
}

/* ---------- One loop ---------- */
let last = performance.now();
function loop(time) {
  const dt = Math.min(64, time - last);
  last = time;
  typeFrame(dt);
  if (st) stageFrame(time, dt);
  requestAnimationFrame(loop);
}

if (motion) {
  measure();
  addEventListener('resize', measure);
  addEventListener('load', measure);
  requestAnimationFrame(loop);
  initStage().then((s) => {
    st = s;
    if (!s) document.documentElement.classList.add('no-webgl');
  });
} else {
  heroEl.classList.add('is-loaded');
}
