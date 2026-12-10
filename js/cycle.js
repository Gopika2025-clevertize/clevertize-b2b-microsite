/* Infosys case study: "Ride the hype cycle".
   - One three.js line runs under the page. Scroll moves its tip along a hype-cycle curve:
     up the peak (a cloud of noise swells around it), down into the trough, up the slope
     through four step markers, and out onto the plateau, where the chevron tip flies at
     the camera and opens onto the event identity.
   - Kinetic type on the same scroll: "Beyond hype." swells up the peak and then deflates;
     "Realize value." settles in light. The closing line inks in word by word.
   - Immersive touches: camera parallax with the pointer, a film ring turned by scroll. */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const motion = !reduce.matches;
reduce.addEventListener('change', () => location.reload());
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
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

/* ---------- The curve: a hype cycle ---------- */
const X_END = 62;
const curveY = (x) => 7.5 * Math.exp(-(((x - 8) / 2.6) ** 2)) + 4.6 / (1 + Math.exp(-(x - 30) / 4.5));
const curveZ = (x) => 1.2 * Math.sin(x * 0.18);
const STEP_X = [22.5, 27.5, 32.5, 37.5];

/* ---------- Nav ---------- */
const navLinks = $('#nav-links');
const navToggle = $('.nav-toggle');
navToggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('is-open');
  navToggle.setAttribute('aria-expanded', String(open));
});

/* ---------- Splitting type (screen readers get the whole phrase) ---------- */
function splitLetters(el) {
  const label = el.textContent.trim();
  const text = el.textContent;
  el.textContent = '';
  const sr = document.createElement('span');
  sr.className = 'sr';
  sr.textContent = label;
  const wrap = document.createElement('span');
  wrap.setAttribute('aria-hidden', 'true');
  el.append(sr, wrap);
  return [...text].map((ch) => {
    const s = document.createElement('span');
    s.className = 'c';
    s.textContent = ch;
    wrap.appendChild(s);
    return s;
  });
}
function splitWords(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', words.join(' '));
  el.textContent = '';
  return words.map((w, i) => {
    const s = document.createElement('span');
    s.className = 'w';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = w + (i < words.length - 1 ? ' ' : '');
    el.appendChild(s);
    return s;
  });
}

function pinProgress(el) {
  const r = el.getBoundingClientRect();
  const span = r.height - innerHeight;
  return span > 0 ? clamp01(-r.top / span) : clamp01((innerHeight - r.top) / (innerHeight + r.height));
}
function enterProgress(el, end = 0.35) {
  const r = el.getBoundingClientRect();
  return clamp01((innerHeight - r.top) / (innerHeight * (1 - end)));
}

/* ---------- Sections ---------- */
const opener = $('#peak');
const brief = $('#trough');
const climb = $('#approach');
const films = $('#films');
const plateau = $('#forward');

/* Scroll position -> where the tip is on the curve. Rebuilt on resize. */
let keys = [];
function buildKeys() {
  const top = (el) => el.getBoundingClientRect().top + scrollY;
  const pinEnd = (el) => top(el) + el.offsetHeight - innerHeight;
  keys = [
    [0, 1],
    [pinEnd(opener), 13.5],
    [top(brief) + brief.offsetHeight / 2 - innerHeight / 2, 19],
    [top(climb), 21],
    [pinEnd(climb), 40],
    [top(films), 41.5],
    [pinEnd(films), 46],
    [top(plateau), 48],
    [top(plateau) + (plateau.offsetHeight - innerHeight) * 0.45, 60],
  ];
}
function tipAt(y) {
  if (y <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [y1, x1] = keys[i];
    const [y0, x0] = keys[i - 1];
    if (y <= y1) return lerp(x0, x1, y1 > y0 ? (y - y0) / (y1 - y0) : 1);
  }
  return keys[keys.length - 1][1];
}

/* ---------- 1. Peak: the headline swells, then deflates ---------- */
const hypeLetters = splitLetters($('.op-hype'));
const valueLetters = splitLetters($('.op-value'));
const mid = (hypeLetters.length - 1) / 2;
const r1 = seeded(3);
const fallRot = hypeLetters.map(() => (r1() - 0.5) * 70);
const cue = $('.cue');
function peakType(p) {
  const rise = easeInOut(smooth(0.02, 0.3, p));
  hypeLetters.forEach((c, i) => {
    const bell = Math.exp(-(((i - mid) / (mid * 0.55)) ** 2));
    const fall = easeInOut(smooth(0.3 + i * 0.012, 0.62 + i * 0.012, p));
    const y = -bell * 0.55 * rise + fall * (1.4 + bell * 0.6);
    c.style.transform = `translate3d(0, ${y}em, 0) rotate(${fallRot[i] * fall}deg) scale(${1 + bell * 0.18 * rise * (1 - fall)})`;
    c.style.opacity = String(1 - fall);
    c.style.fontWeight = String(Math.round(900 - 780 * fall));
  });
  valueLetters.forEach((c, i) => {
    const t = smooth(0.56 + i * 0.012, 0.78 + i * 0.012, p);
    c.style.opacity = String(t);
    c.style.transform = `translate3d(0, ${(1 - t) * 0.5}em, 0)`;
    c.style.filter = t < 1 ? `blur(${(1 - t) * 10}px)` : '';
  });
  cue.style.opacity = String(1 - smooth(0.02, 0.08, p));
}

/* ---------- 2. Trough: "Why attend?" drops in, the question mark keeps asking ---------- */
const whyLetters = splitLetters($('.why'));
function troughType(time) {
  const v = enterProgress(brief.querySelector('.col'), 0.45);
  whyLetters.forEach((c, i) => {
    const last = i === whyLetters.length - 1;
    const t = smooth(i * 0.045, i * 0.045 + 0.4, v);
    const swing = last ? Math.sin(time / 420) * 8 * t : 0;
    c.style.opacity = String(t);
    c.style.transform = `translate3d(0, ${(1 - t) * -0.8}em, 0) rotate(${(1 - t) * (last ? -80 : -12) + swing}deg)`;
    if (last) c.style.transformOrigin = '50% 90%';
  });
}

/* ---------- 3. Climb: one step open at a time ---------- */
const stepEls = $$('.step');
let activeStep = 0;
function climbSteps(tipX) {
  let on = 0;
  STEP_X.forEach((x, i) => { if (tipX >= x) on = i; });
  if (on !== activeStep) {
    stepEls[activeStep].classList.remove('is-on');
    stepEls[on].classList.add('is-on');
    activeStep = on;
  }
}

/* ---------- 4. Films: ring turned by scroll, played in a dialog ---------- */
const ring = $('.ring');
const cards = $$('.card');
const STEP_DEG = 38;
function ringRadius() { return cards[0].offsetWidth * 1.6; }
function filmRing(p, tiltY) {
  // Turn one film at a time and rest on each, rather than drifting between them.
  const raw = smooth(0.06, 0.94, p) * 3;
  const k = Math.min(2, Math.floor(raw));
  const turn = STEP_DEG * (k + easeInOut(smooth(0.2, 0.8, raw - k)));
  const R = ringRadius();
  ring.style.transform = `translateZ(${-R}px) rotateX(${-4 + tiltY * 4}deg) rotateY(${-turn}deg)`;
  const front = Math.round(turn / STEP_DEG);
  cards.forEach((c, i) => {
    c.style.transform = `rotateY(${i * STEP_DEG}deg) translateZ(${R}px)`;
    c.style.opacity = String(Math.max(0, 1 - Math.abs(i * STEP_DEG - turn) / (STEP_DEG * 2.2)));
    const isFront = i === front;
    c.classList.toggle('is-front', isFront);
    c.style.pointerEvents = isFront ? '' : 'none';
  });
}
/* Keyboard: focusing a film scrolls the page so the ring turns to it. */
function turnFor(p) {
  const raw = smooth(0.06, 0.94, p) * 3;
  const k = Math.min(2, Math.floor(raw));
  return k + easeInOut(smooth(0.2, 0.8, raw - k));
}
cards.forEach((card, i) => {
  card.querySelector('.card-btn').addEventListener('focus', () => {
    if (!motion) return;
    let best = 0, err = 9;
    for (let p = 0; p <= 1; p += 0.005) { const e = Math.abs(turnFor(p) - i); if (e < err) { err = e; best = p; } }
    // Wait for the browser's own scroll-into-view on focus, then set the position.
    requestAnimationFrame(() => {
      const top = films.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + (films.offsetHeight - innerHeight) * best, behavior: 'instant' });
    });
  });
});
const dialog = $('#player');
const frameHolder = $('.player-frame');
$$('.card-btn').forEach((btn) => {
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
$$('.card-btn img').forEach((img) => {
  const fallback = () => { if (!img.src.includes('hqdefault')) img.src = img.src.replace('maxresdefault', 'hqdefault'); };
  img.addEventListener('error', fallback);
  if (img.complete && img.naturalWidth === 0) fallback();
});

/* ---------- 5. Plateau: close line inks in, then the chevron opens the screen ---------- */
const closeBlock = $('.close-block');
const closeLine = $('.close-line');
const closeWords = splitWords(closeLine);
const fwdBlock = $('.fwd-block');
const screen = $('.fwd-screen');
const fwdFoot = $('.fwd-foot');
function plateauScene(q, tiltX, tiltY) {
  const ink = smooth(0.0, 0.26, q);
  closeWords.forEach((w, i) => w.classList.toggle('is-ink', ink > (i + 1) / (closeWords.length + 1)));
  const out = smooth(0.32, 0.42, q);
  closeBlock.style.opacity = String(1 - out);
  closeBlock.style.transform = `translate3d(0, ${-out * 40}px, 0)`;
  closeBlock.style.visibility = out >= 1 ? 'hidden' : '';
  const o = easeInOut(smooth(0.56, 0.74, q));
  fwdBlock.style.visibility = o > 0 ? 'visible' : 'hidden';
  const inset = (1 - o) * 50;
  screen.style.clipPath = `inset(${inset}% ${inset}% ${inset}% ${inset}%)`;
  screen.style.transform = `perspective(1200px) rotateX(${(1 - o) * 16 + tiltY * 3}deg) rotateY(${tiltX * -4}deg) scale(${0.92 + 0.08 * o})`;
  const f = smooth(0.74, 0.86, q);
  fwdFoot.style.opacity = String(f);
  fwdFoot.style.transform = `translateY(${(1 - f) * 16}px)`;
}

/* ---------- Phase readout ---------- */
const veil = $('.veil');
const phase = $('.phase');
const phaseName = $('.phase-name');
const PHASES = [[5.5, 'Rising hype'], [11, 'Peak of hype'], [21, 'Trough of doubt'], [40.5, 'Climbing to value'], [47, 'Four films'], [99, 'Plateau of value']];
let lastPhase = '';
function setPhase(tipX) {
  const name = PHASES.find(([x]) => tipX < x)[1];
  if (name !== lastPhase) { phaseName.textContent = name; lastPhase = name; }
  const footTop = $('.case-nav').getBoundingClientRect().top;
  phase.classList.toggle('is-hidden', footTop < innerHeight - 40);
}

/* ---------- Pointer ---------- */
let tiltX = 0, tiltY = 0, aimX = 0, aimY = 0;
if (finePointer) {
  addEventListener('pointermove', (e) => {
    aimX = e.clientX / innerWidth * 2 - 1;
    aimY = e.clientY / innerHeight * 2 - 1;
  }, { passive: true });
}

/* ---------- WebGL ---------- */
const canvas = $('#scene');
let gl = null;

async function initScene() {
  let THREE;
  try { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'); } catch (e) { return null; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0xffffff, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 200);

  const P = (x) => new THREE.Vector3(x, curveY(x), curveZ(x));
  const SEG = 620;
  const pts = [];
  for (let i = 0; i <= SEG; i++) pts.push(P((i / SEG) * X_END));
  const path = new THREE.CatmullRomCurve3(pts);
  // Parameterise by x, not arc length, so the drawn length tracks scroll evenly.
  path.getPointAt = path.getPoint.bind(path);
  path.getTangentAt = path.getTangent.bind(path);

  // The solid line, steel while it is hype, red once it is value.
  const RAD = 10;
  const tubeGeo = new THREE.TubeGeometry(path, SEG, 0.075, RAD, false);
  const steel = new THREE.Color('#8A9AB8');
  const red = new THREE.Color('#DD1E3F');
  const pos = tubeGeo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    c.copy(steel).lerp(red, smooth(13, 30, pos.getX(i)));
    cols.set([c.r, c.g, c.b], i * 3);
  }
  tubeGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const tube = new THREE.Mesh(tubeGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.05 }));
  scene.add(tube);
  const perSeg = RAD * 6;

  // The road ahead: a faint dashed ghost of the whole curve.
  const ghost = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(path.getPoints(500)),
    new THREE.LineDashedMaterial({ color: 0xC0CCE0, dashSize: 0.25, gapSize: 0.2, transparent: true, opacity: 0.9 })
  );
  ghost.computeLineDistances();
  scene.add(ghost);

  // Hype noise: a cloud that swells around the peak and collapses once you are past it.
  const N = 2200;
  const r = seeded(9);
  const base = new Float32Array(N * 3);
  const off = new Float32Array(N * 3);
  const ph = new Float32Array(N);
  const pcol = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const x = r() < 0.78 ? 2 + r() * 13 : 15 + r() * 40;
    const amp = 0.25 + 3.4 * Math.exp(-(((x - 8) / 3) ** 2));
    const th = r() * Math.PI * 2, u = r() * 2 - 1, s = Math.sqrt(1 - u * u);
    const rr = Math.cbrt(r()) * amp;
    base.set([x, curveY(x), curveZ(x)], i * 3);
    off.set([Math.cos(th) * s * rr * 0.8, u * rr, Math.sin(th) * s * rr], i * 3);
    ph[i] = r() * 6.28;
    const cc = r() < 0.2 ? red : steel;
    pcol.set([cc.r, cc.g, cc.b], i * 3);
  }
  const ptsGeo = new THREE.BufferGeometry();
  ptsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  ptsGeo.setAttribute('color', new THREE.BufferAttribute(pcol, 3));
  const noise = new THREE.Points(ptsGeo, new THREE.PointsMaterial({ size: 0.075, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false }));
  scene.add(noise);

  // Step markers on the slope.
  const markers = STEP_X.map((x) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 12, 48), new THREE.MeshBasicMaterial({ color: 0xC0CCE0 }));
    m.position.copy(P(x));
    scene.add(m);
    return m;
  });

  // The tip: the FWD chevron.
  const shape = new THREE.Shape();
  shape.moveTo(-1.1, 1.3); shape.lineTo(-0.35, 1.3); shape.lineTo(0.95, 0);
  shape.lineTo(-0.35, -1.3); shape.lineTo(-1.1, -1.3); shape.lineTo(0.2, 0); shape.closePath();
  const chevGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  chevGeo.center();
  const chevron = new THREE.Mesh(chevGeo, new THREE.MeshStandardMaterial({ color: 0xDD1E3F, roughness: 0.35, metalness: 0.1, transparent: true }));
  scene.add(chevron);

  scene.add(new THREE.AmbientLight(0xffffff, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 2);
  key.position.set(4, 6, 8);
  scene.add(key);

  const look = new THREE.Vector3();
  const camPos = new THREE.Vector3(0, 3, 16);
  const camLook = new THREE.Vector3(0, 2, 0);

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  return { THREE, renderer, scene, camera, path, tube, perSeg, SEG, noise, base, off, ph, N, markers, chevron, look, camPos, camLook, P };
}

let firstFrame = true;
function renderScene(time, tipX, frame) {
  const g = gl;
  const t = time / 1000;
  const tip = g.P(tipX);

  // Draw the line up to the tip.
  g.tube.geometry.setDrawRange(0, Math.floor((tipX / X_END) * g.SEG) * g.perSeg);

  // Noise breathes while it is ahead or around you, then collapses onto the line.
  const arr = g.noise.geometry.attributes.position.array;
  for (let i = 0; i < g.N; i++) {
    const k = i * 3;
    const x = g.base[k];
    const settle = smooth(x + 3, x + 10, tipX);
    const s = (1 - settle) * (1 + Math.sin(t * 1.6 + g.ph[i]) * 0.12);
    arr[k] = x + g.off[k] * s;
    arr[k + 1] = g.base[k + 1] + g.off[k + 1] * s;
    arr[k + 2] = g.base[k + 2] + g.off[k + 2] * s;
  }
  g.noise.geometry.attributes.position.needsUpdate = true;
  g.noise.material.opacity = 0.85 * (1 - smooth(20, 30, tipX) * 0.7);

  // Markers light up as the tip passes them.
  g.markers.forEach((m, i) => {
    const on = tipX >= STEP_X[i];
    m.material.color.set(on ? 0xDD1E3F : 0xC0CCE0);
    m.scale.setScalar(on ? 1 + Math.sin(t * 3) * 0.06 : 1);
    m.lookAt(g.camera.position);
  });

  // Chevron sits on the tip, pointing along the line. On the plateau it flies at the camera.
  const tan = g.path.getTangentAt(clamp01(tipX / X_END));
  const fly = easeInOut(smooth(0.42, 0.62, frame.plateauQ));
  g.chevron.position.copy(tip);
  g.chevron.rotation.set(0, 0, Math.atan2(tan.y, tan.x));
  g.chevron.scale.setScalar(0.22 * (1 + fly * 5));
  g.chevron.position.lerp(g.camPos.clone().add(new THREE_VEC(g, 0, 0, -3)), fly * 0.9);
  g.chevron.material.opacity = 1 - smooth(0.85, 1, fly);

  // Camera: follow the tip. Text sections push the line to the right-hand side.
  const side = narrow() ? 0 : frame.side;
  const lift = narrow() ? 3.2 : 1.2;
  const want = new g.THREE.Vector3(tip.x - side + tiltX * 0.8, tip.y * 0.55 + 1.6 + lift * 0.3 - tiltY * 0.5, 17);
  const wantLook = new g.THREE.Vector3(tip.x - side, tip.y * 0.6 + lift, 0);
  const k = firstFrame ? 1 : 0.08;
  g.camPos.lerp(want, k);
  g.camLook.lerp(wantLook, k);
  firstFrame = false;
  g.camera.position.copy(g.camPos);
  g.camera.lookAt(g.camLook);

  g.renderer.render(g.scene, g.camera);
}
function THREE_VEC(g, x, y, z) { return new g.THREE.Vector3(x, y, z); }

/* ---------- One loop ---------- */
let smoothTip = 1;
function loop(time) {
  tiltX = lerp(tiltX, aimX, 0.06);
  tiltY = lerp(tiltY, aimY, 0.06);

  const pOpen = pinProgress(opener);
  const pFilms = pinProgress(films);
  const q = pinProgress(plateau);
  const tipX = tipAt(scrollY);
  smoothTip = lerp(smoothTip, tipX, 0.12);

  peakType(pOpen);
  troughType(time);
  climbSteps(smoothTip);
  filmRing(pFilms, tiltY);
  plateauScene(q, tiltX, tiltY);
  setPhase(smoothTip);

  // The veil whitens the reading side while copy sits over the line.
  const fb = films.getBoundingClientRect();
  const filmsIn = smooth(innerHeight, innerHeight * 0.4, fb.top) * smooth(0, innerHeight * 0.6, fb.bottom - innerHeight * 0.4);
  const veilOn = (narrow() ? smooth(0.5, 0.9, pOpen) : smooth(0.6, 0.95, pOpen) * (1 - smooth(0.42, 0.5, q))) * (1 - filmsIn);
  veil.style.opacity = String(veilOn);

  if (gl) {
    // Hero keeps the line centred; text sections move it right; the film ring pushes it back.
    const fr = films.getBoundingClientRect();
    const vh = innerHeight;
    const inFilms = smooth(vh, vh * 0.3, fr.top) * smooth(0, vh * 0.7, fr.bottom - vh * 0.3);
    const side = lerp(0, 4.2, smooth(0.5, 0.9, pOpen)) * (1 - smooth(0.4, 0.6, q));
    // On phones the text sits over the line, so the line steps back once the reading starts.
    const dim = narrow() ? lerp(1, 0.4, smooth(0.5, 0.9, pOpen)) * (1 - smooth(0.62, 0.74, q)) : 1;
    canvas.style.opacity = String(dim * (1 - inFilms * 0.75));
    renderScene(time, smoothTip, { side, plateauQ: q });
  }
  requestAnimationFrame(loop);
}

if (motion) {
  buildKeys();
  addEventListener('resize', buildKeys);
  addEventListener('load', buildKeys);
  requestAnimationFrame(loop);
  initScene().then((s) => { gl = s; if (!s) canvas.remove(); });
} else {
  canvas.remove();
  stepEls.forEach((s) => s.classList.add('is-on'));
  $$('.card-btn').forEach((b) => { b.tabIndex = 0; });
}
