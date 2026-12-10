/* Infosys case study: "Forward through the hype".
   - A three.js scene behind the page. In the hero, scroll flies the camera forward through
     a corridor of AI buzzwords. At the end, a layered red chevron (the FWD arrow)
     assembles, flies through the camera and opens onto the event identity.
   - Kinetic type on the same scroll: "Beyond hype." breaks apart and thins out,
     "Realize value." settles in light and still.
   - Immersive touches: the camera and chevron lean toward the pointer, film cards tilt. */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const motion = document.documentElement.classList.contains('motion');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp01 = (n) => Math.min(1, Math.max(0, n));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function seeded(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = seeded(2026);

/* ---------- Nav ---------- */
const navLinks = $('#nav-links');
const navToggle = $('.nav-toggle');
navToggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('is-open');
  navToggle.setAttribute('aria-expanded', String(open));
});

/* ---------- Splitting type ---------- */
function splitLetters(el) {
  const label = el.textContent.trim();
  const text = el.textContent;
  el.textContent = '';
  const wrap = document.createElement('span');
  wrap.setAttribute('aria-hidden', 'true');
  const sr = document.createElement('span');
  sr.className = 'sr';
  sr.textContent = label;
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
  el.textContent = '';
  return words.map((w, i) => {
    const s = document.createElement('span');
    s.className = 'w';
    s.textContent = w + (i < words.length - 1 ? ' ' : '');
    el.appendChild(s);
    return s;
  });
}

/* Progress through a section: 0 when it pins, 1 when it unpins. */
function pinProgress(el) {
  const r = el.getBoundingClientRect();
  const span = r.height - innerHeight;
  return span > 0 ? clamp01(-r.top / span) : clamp01((innerHeight - r.top) / (innerHeight + r.height));
}
/* How far an element has come into view: 0 as its top enters, 1 once its top reaches `end` of the viewport. */
function enterProgress(el, end = 0.35) {
  const r = el.getBoundingClientRect();
  return clamp01((innerHeight - r.top) / (innerHeight * (1 - end)));
}

/* ---------- 1. Hero type ---------- */
const hero = $('#hype');
const hypeLetters = splitLetters($('.ht-hype'));
const valueLetters = splitLetters($('.ht-value'));
const hypeScatter = hypeLetters.map(() => ({
  x: (rand() - 0.5) * 2, y: (rand() - 0.5) * 2, r: (rand() - 0.5) * 90, d: rand() * 0.12,
}));
const cue = $('.cue');

function heroType(p) {
  const vw = innerWidth, vh = innerHeight;
  hypeLetters.forEach((c, i) => {
    const s = hypeScatter[i];
    const t = easeInOut(smooth(0.04 + s.d, 0.42 + s.d, p));
    c.style.transform = `translate3d(${s.x * vw * 0.45 * t}px, ${s.y * vh * 0.4 * t}px, 0) rotate(${s.r * t}deg) scale(${1 - 0.4 * t})`;
    c.style.opacity = String(1 - t);
    c.style.fontWeight = String(Math.round(900 - 750 * t));
  });
  valueLetters.forEach((c, i) => {
    const t = smooth(0.4 + i * 0.012, 0.6 + i * 0.012, p);
    c.style.opacity = String(t);
    c.style.transform = `translate3d(0, ${(1 - t) * 0.6}em, 0)`;
    c.style.filter = t < 1 ? `blur(${(1 - t) * 10}px)` : '';
  });
  cue.style.opacity = String(1 - smooth(0.02, 0.1, p));
}

/* ---------- 2. Brief: "Why attend?" and the crowded calendar ---------- */
const whyLetters = splitLetters($('.why'));
const cal = $('#cal');
const calDots = [];
let fwdDot = null;
const fwdMonth = 7;
for (let m = 0; m < 12; m++) {
  const col = document.createElement('div');
  col.className = 'cal-month';
  const n = 4 + Math.floor(rand() * 6);
  for (let k = 0; k < n; k++) {
    const d = document.createElement('span');
    d.className = 'cal-dot';
    col.appendChild(d);
    calDots.push(d);
  }
  if (m === fwdMonth) {
    fwdDot = document.createElement('span');
    fwdDot.className = 'cal-dot is-fwd';
    col.appendChild(fwdDot);
  }
  cal.appendChild(col);
}
const calOrder = calDots.map((d, i) => ({ d, k: rand() })).sort((a, b) => a.k - b.k);

function briefScene() {
  const v = enterProgress($('.brief-copy'), 0.4);
  whyLetters.forEach((c, i) => {
    const last = i === whyLetters.length - 1;
    const t = smooth(i * 0.05, i * 0.05 + 0.45, v);
    c.style.opacity = String(t);
    c.style.transform = `translate3d(0, ${(1 - t) * -0.7}em, 0) rotate(${(1 - t) * (last ? -70 : -14) + (last ? 12 * t : 0)}deg)`;
  });
  const v2 = enterProgress(cal, 0.3);
  calOrder.forEach(({ d }, i) => {
    const a = (i / calOrder.length) * 0.75;
    d.style.transform = `scaleY(${smooth(a, a + 0.12, v2)})`;
  });
  fwdDot.style.transform = `scaleY(${smooth(0.86, 1, v2)})`;
}

/* ---------- 3. Steps: vertical scroll moves the track sideways ---------- */
const steps = $('#approach');
const track = $('.steps-track');
const stepEls = $$('.step');
const meter = $('.steps-meter span');
function stepsScene() {
  const p = pinProgress(steps);
  const travel = Math.max(0, track.scrollWidth - innerWidth);
  const t = easeInOut(smooth(0.05, 0.92, p));
  track.style.transform = `translate3d(${-travel * t}px, 0, 0)`;
  meter.style.transform = `scaleX(${t})`;
  const on = Math.min(stepEls.length - 1, Math.floor(t * stepEls.length * 0.999));
  stepEls.forEach((s, i) => s.classList.toggle('is-on', i === on));
}

/* ---------- 4. Films: tilt under the pointer, play in place ---------- */
$$('.player img').forEach((img) => {
  const fallback = () => { if (!img.src.includes('hqdefault')) img.src = img.src.replace('maxresdefault', 'hqdefault'); };
  img.addEventListener('error', fallback);
  if (img.complete && img.naturalWidth === 0) fallback();
});
$$('.player').forEach((btn) => {
  if (finePointer && motion) {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      btn.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateZ(12px)`;
    });
    btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
  }
  btn.addEventListener('click', () => {
    const film = btn.closest('.film');
    if (film.classList.contains('is-playing')) return;
    btn.style.transform = '';
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${btn.dataset.yt}?autoplay=1&rel=0`;
    frame.title = btn.getAttribute('aria-label').replace('Play film: ', '');
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    btn.appendChild(frame);
    film.classList.add('is-playing');
    frame.focus();
  });
});

/* ---------- 5. Close: the line inks in as you read it ---------- */
const closeLine = $('.close-line');
const closeWords = splitWords(closeLine);
closeLine.setAttribute('aria-label', closeWords.map((w) => w.textContent).join(''));
function closeScene() {
  const v = enterProgress(closeLine, 0.45);
  closeWords.forEach((w, i) => w.classList.toggle('is-ink', v > (i + 1) / (closeWords.length + 1)));
}

/* ---------- 6. Forward: screen opens behind the chevron ---------- */
const fwd = $('#forward');
const screen = $('.fwd-screen');
const fwdFoot = $('.fwd-foot');
function fwdScene(p) {
  const o = easeInOut(smooth(0.42, 0.68, p));
  const inset = (1 - o) * 50;
  screen.style.clipPath = `inset(${inset}% ${inset}% ${inset}% ${inset}%)`;
  screen.style.transform = `perspective(1200px) rotateX(${(1 - o) * 18 + tiltY * 4}deg) rotateY(${tiltX * -5}deg) scale(${0.9 + 0.1 * o})`;
  const f = smooth(0.66, 0.82, p);
  fwdFoot.style.opacity = String(f);
  fwdFoot.style.transform = `translateY(${(1 - f) * 16}px)`;
}

/* ---------- Pointer ---------- */
let tiltX = 0, tiltY = 0, aimX = 0, aimY = 0;
if (finePointer) {
  addEventListener('pointermove', (e) => {
    aimX = e.clientX / innerWidth * 2 - 1;
    aimY = e.clientY / innerHeight * 2 - 1;
  }, { passive: true });
}

/* ---------- WebGL scene ---------- */
const canvas = $('#scene');
let gl = null;

const WORDS = ['AGI', '10x', 'Copilot', 'Disrupt', 'Game-changer', 'Revolution', 'Next-gen', 'Agentic',
  'Hyperscale', 'Moonshot', 'Paradigm shift', 'Synergy', 'Unlock', 'Transform', 'Autonomous', 'GenAI',
  'Superintelligence', 'Zero-touch', 'Frictionless', 'Exponential', 'Breakthrough', 'AI-first',
  'Reimagine', 'Supercharge', 'Magic', 'Hype cycle', 'Bleeding-edge', 'Turnkey', 'Seamless', '100x'];

async function initScene() {
  let THREE;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
  } catch (e) { return null; }
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  if (!renderer.getContext()) return null;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0xffffff, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);

  try { await document.fonts.load('900 100px "Roboto Slab"'); } catch (e) { /* fall back to serif */ }

  /* Buzzword corridor */
  const words = new THREE.Group();
  scene.add(words);
  const r2 = seeded(7);
  const count = 44;
  for (let i = 0; i < count; i++) {
    const text = WORDS[i % WORDS.length];
    const red = r2() < 0.22;
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    const fs = 120;
    ctx.font = `900 ${fs}px "Roboto Slab", Georgia, serif`;
    const w = Math.ceil(ctx.measureText(text).width) + 40;
    c.width = w; c.height = fs * 1.4;
    ctx.font = `900 ${fs}px "Roboto Slab", Georgia, serif`;
    ctx.fillStyle = red ? '#DD1E3F' : (r2() < 0.5 ? '#1A1A1A' : '#8A9AB8');
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 20, c.height / 2);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const h = 0.55 + r2() * 0.9;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(h * (c.width / c.height), h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    // Keep the centre of the corridor clear so the headline reads.
    const ang = r2() * Math.PI * 2;
    const rad = 3.8 + r2() * 5.5;
    mesh.position.set(Math.cos(ang) * rad * 1.6, Math.sin(ang) * rad * 0.8, -2 - (i / count) * 74 - r2() * 2);
    mesh.rotation.y = -Math.sign(mesh.position.x) * (0.2 + r2() * 0.5);
    mesh.rotation.z = (r2() - 0.5) * 0.3;
    mesh.userData = { base: mesh.position.clone(), rz: mesh.rotation.z, ph: r2() * 6.28, sp: 0.6 + r2() * 1.4 };
    words.add(mesh);
  }

  /* Layered FWD chevron: navy at the back, brand red at the front */
  const chevron = new THREE.Group();
  scene.add(chevron);
  const shape = new THREE.Shape();
  shape.moveTo(-1.1, 1.3); shape.lineTo(-0.35, 1.3); shape.lineTo(0.95, 0);
  shape.lineTo(-0.35, -1.3); shape.lineTo(-1.1, -1.3); shape.lineTo(0.2, 0); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
  geo.center();
  const layers = [];
  const L = 9;
  const navy = new THREE.Color('#191E32');
  const red = new THREE.Color('#DD1E3F');
  const r3 = seeded(11);
  for (let i = 0; i < L; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      color: navy.clone().lerp(red, i / (L - 1)), roughness: 0.45, metalness: 0.15, transparent: true,
    }));
    m.userData = {
      from: new THREE.Vector3((r3() - 0.5) * 12, (r3() - 0.5) * 8, -4 - r3() * 10),
      rot: new THREE.Euler((r3() - 0.5) * 3, (r3() - 0.5) * 3, (r3() - 0.5) * 3),
      to: new THREE.Vector3(0, 0, (i - L + 1) * 0.22),
      d: i / L * 0.12,
    };
    chevron.add(m);
    layers.push(m);
  }
  scene.add(new THREE.AmbientLight(0xffffff, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 4, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xC0CCE0, 1.2);
  rim.position.set(-5, -2, 2);
  scene.add(rim);

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  return { THREE, renderer, scene, camera, words, chevron, layers };
}

function renderScene(time, heroP, heroVis, fwdP, fwdVis) {
  const { renderer, scene, camera, words, chevron, layers } = gl;
  const t = time / 1000;
  const narrow = innerWidth / innerHeight < 1;

  if (heroVis > 0.001) {
    words.visible = true; chevron.visible = false;
    const z = lerp(8, -74, easeInOut(heroP));
    camera.position.set(tiltX * 0.9, -tiltY * 0.6, z);
    camera.lookAt(tiltX * 0.3, -tiltY * 0.2, z - 10);
    words.children.forEach((m) => {
      const u = m.userData;
      const dist = z - m.position.z;
      // Hype is restless: words jitter while they are ahead of you.
      m.position.x = u.base.x + Math.sin(t * u.sp + u.ph) * 0.12;
      m.position.y = u.base.y + Math.cos(t * u.sp * 1.3 + u.ph) * 0.1;
      m.rotation.z = u.rz + Math.sin(t * u.sp * 0.7 + u.ph) * 0.06;
      m.material.opacity = smooth(0.6, 5, dist) * (1 - smooth(26, 48, dist)) * heroVis;
    });
  } else {
    words.visible = false; chevron.visible = true;
    const fit = narrow ? 0.62 : 1;
    camera.position.set(0, 0, 7);
    camera.lookAt(0, 0, 0);
    const a = smooth(0.0, 0.4, fwdP);
    const fly = easeInOut(smooth(0.4, 0.66, fwdP));
    layers.forEach((m) => {
      const u = m.userData;
      const k = easeInOut(smooth(u.d, u.d + 0.85, a));
      m.position.lerpVectors(u.from, u.to, k);
      m.rotation.set(u.rot.x * (1 - k), u.rot.y * (1 - k), u.rot.z * (1 - k));
      m.material.opacity = smooth(0, 0.25, a) * (1 - smooth(0.75, 1, fly)) * fwdVis;
    });
    chevron.scale.setScalar(fit * (1 + fly * 2.2));
    chevron.position.set(0, Math.sin(t * 0.9) * 0.06 * (1 - fly), fly * 6.2);
    chevron.rotation.set(tiltY * 0.25 + (1 - a) * 0.4 + 0.12 * (1 - fly), tiltX * 0.45 - (1 - a) * 0.9 - 0.42 * (1 - fly), 0);
  }
  renderer.render(scene, camera);
}

/* ---------- One loop ---------- */
const bar = $('.progress span');
function frame(time) {
  tiltX = lerp(tiltX, aimX, 0.06);
  tiltY = lerp(tiltY, aimY, 0.06);

  const doc = document.documentElement;
  bar.style.transform = `scaleX(${clamp01(scrollY / (doc.scrollHeight - innerHeight))})`;

  const heroP = pinProgress(hero);
  const fwdP = pinProgress(fwd);
  heroType(heroP);
  briefScene();
  stepsScene();
  closeScene();
  fwdScene(fwdP);

  if (gl) {
    const hr = hero.getBoundingClientRect();
    const fr = fwd.getBoundingClientRect();
    const heroVis = 1 - smooth(0, innerHeight * 0.6, -hr.bottom + innerHeight);
    const fwdVis = smooth(innerHeight, innerHeight * 0.2, fr.top) * (1 - smooth(innerHeight * 0.4, 0, fr.bottom));
    const vis = Math.max(heroVis, fwdVis);
    canvas.style.opacity = String(vis);
    if (vis > 0.001) renderScene(time, heroP, heroVis, fwdP, fwdVis);
  }
  requestAnimationFrame(frame);
}

if (motion) {
  requestAnimationFrame(frame);
  initScene().then((s) => { gl = s; if (!s) canvas.remove(); });
} else {
  canvas.remove();
  [...hypeLetters, ...valueLetters, ...whyLetters].forEach((c) => { c.style.cssText = ''; });
}
