/* Infosys case study: "Signal from noise".
   - One fixed three.js field of light streaks (LineSegments, positions computed in the
     vertex shader). Every section names a formation in data-state and a placement in
     data-off ("x,y,scale"); scrolling across a section boundary morphs one formation into
     the next, each streak on its own delay. The pointer parts the streaks, a click sends
     a ripple, and fast scrolling speeds the whole field up.
       0 noise (hype) · 1 crowded calendar · 2 four lanes · 3 one stream · 4 FWD chevron
   - Kinetic type: the headline's "hype" jitters and thins as "value" settles and gains
     weight; letters thicken near the pointer; headings assemble letter by letter; the
     question band leans with scroll speed; the closing line inks in word by word.
   - The approach and the films scroll sideways while pinned; the films turn like a
     coverflow. The AI Next FWD identity opens out of a chevron-shaped window. */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const motion = !reduce.matches;
reduce.addEventListener('change', () => location.reload());
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const narrow = () => innerWidth <= 900;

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

/* ---------- Split type into letters / words ---------- */
$$('[data-split]').forEach((el) => {
  const text = el.textContent;
  el.textContent = '';
  [...text].forEach((c, i) => {
    const s = document.createElement('span');
    s.className = 'ch';
    s.textContent = c;
    s.style.setProperty('--i', i);
    el.appendChild(s);
  });
});
const closeLine = $('.close-line');
const closeWords = (() => {
  const words = closeLine.textContent.trim().split(/\s+/);
  closeLine.setAttribute('aria-label', closeLine.textContent.trim());
  closeLine.textContent = '';
  return words.map((w, i) => {
    const s = document.createElement('span');
    s.className = 'w' + (/revved|inspired/.test(w) ? ' is-key' : '');
    s.setAttribute('aria-hidden', 'true');
    s.textContent = w + (i < words.length - 1 ? ' ' : '');
    closeLine.appendChild(s);
    return s;
  });
})();

/* Headings assemble when they come into view */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
}, { rootMargin: '0px 0px -15% 0px' });
$$('.kt').forEach((el) => (motion ? io.observe(el) : el.classList.add('is-in')));

/* ---------- Hero letters: scattered on load, then hype vs value ---------- */
const hero = $('.sig-hero');
const hypeChars = $$('.kh-hype .ch');
const valueChars = $$('.kh-value .ch');
const heroChars = [...hypeChars, ...valueChars];
heroChars.forEach((c) => {
  c.style.setProperty('--sx', `${(Math.random() - 0.5) * 3}em`);
  c.style.setProperty('--sy', `${(Math.random() - 0.5) * 2}em`);
  c.style.setProperty('--sr', `${(Math.random() - 0.5) * 90}deg`);
});
requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-loaded')));
let heroSettled = !motion;
setTimeout(() => { hero.classList.add('is-settled'); heroSettled = true; }, 2300);

/* ---------- Pointer ---------- */
const pointer = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0, on: 0, moved: false };
addEventListener('pointermove', (e) => {
  pointer.x = e.clientX; pointer.y = e.clientY;
  pointer.nx = (e.clientX / innerWidth) * 2 - 1;
  pointer.ny = -((e.clientY / innerHeight) * 2 - 1);
  pointer.moved = true;
}, { passive: true });
document.addEventListener('pointerleave', () => { pointer.moved = false; });

/* ---------- Sideways chapters ---------- */
const hsSections = $$('.hscroll').map((sec) => ({ sec, track: $('.hs-track', sec), dist: 0 }));
function layoutHS() {
  hsSections.forEach((h) => {
    if (!motion || narrow()) { h.sec.style.removeProperty('--hs-h'); h.dist = 0; h.track.style.transform = ''; return; }
    h.dist = Math.max(0, h.track.scrollWidth - innerWidth);
    h.sec.style.setProperty('--hs-h', `${innerHeight + h.dist * 1.1}px`);
  });
}

/* ---------- Section anchors for the field ---------- */
const anchors = $$('[data-state]').map((el) => ({ el, state: +el.dataset.state, top: 0, bottom: 0 }));
// Where each formation sits: [x, y, scale] on wide screens. Text is on the left, so
// the formations lean right; the lanes and stream run under the sideways cards.
const PLACE = {
  0: [2.6, 0.4, 1.0],
  1: [4.4, 0.0, 1.0],
  2: [0.0, -1.0, 1.0],
  3: [0.0, -0.7, 1.0],
  4: [4.0, 0.0, 1.05],
};
const PLACE_FWD = [0.0, 1.0, 0.95];
function placeFor(a) {
  if (narrow()) return a.el.classList.contains('sig-fwd') ? [0, 1.2, 0.55] : [0, 0.2, 0.62];
  return a.el.classList.contains('sig-fwd') ? PLACE_FWD : PLACE[a.state];
}
function layoutAnchors() {
  anchors.forEach((a) => {
    const r = a.el.getBoundingClientRect();
    a.top = r.top + scrollY; a.bottom = r.bottom + scrollY;
  });
}
function fieldTarget() {
  const mid = scrollY + innerHeight * 0.5;
  const w = innerHeight * 0.45;
  let i = anchors.findIndex((a) => mid < a.bottom);
  if (i < 0) i = anchors.length - 1;
  let A = anchors[i], B = anchors[i], m = 0;
  if (i > 0 && mid < anchors[i].top + w) {
    A = anchors[i - 1]; B = anchors[i];
    m = smooth(-w, w, mid - anchors[i].top);
  } else if (i < anchors.length - 1 && mid > anchors[i].bottom - w) {
    A = anchors[i]; B = anchors[i + 1];
    m = smooth(-w, w, mid - anchors[i].bottom);
  }
  return { a: A.state, b: B.state, m, offA: placeFor(A), offB: placeFor(B) };
}

/* ---------- Scroll-driven DOM ---------- */
const progressBar = $('.progress span');
const tickerRows = $$('.ticker-row');
if (motion) tickerRows.forEach((row) => { row.innerHTML += row.innerHTML; });
const tickerX = tickerRows.map(() => 0);
const steps = $$('.step');
const films = $$('.film');
const closeSec = $('.sig-close');
const fwdSec = $('.sig-fwd');
const fwdScreen = $('.fwd-screen');
let lastY = scrollY, vel = 0, jitterClock = 0;

// Chevron window -> full frame. Six points, each interpolated.
const CHEV = [[20, 0], [38, 0], [60, 50], [38, 100], [20, 100], [42, 50]];
const RECT = [[0, 0], [100, 0], [100, 50], [100, 100], [0, 100], [0, 50]];
function chevronClip(e) {
  return `polygon(${CHEV.map((p, i) => `${lerp(p[0], RECT[i][0], e).toFixed(2)}% ${lerp(p[1], RECT[i][1], e).toFixed(2)}%`).join(', ')})`;
}

function updateDOM(dt) {
  const y = scrollY;
  const max = document.documentElement.scrollHeight - innerHeight;
  progressBar.style.transform = `scaleX(${clamp(y / max)})`;
  vel = lerp(vel, (y - lastY) / Math.max(dt, 1 / 120), 0.15);
  lastY = y;
  if (!motion) return;

  // Question band: drifts, speeds and leans with scroll
  const skew = clamp(vel * 0.004, -12, 12);
  tickerRows.forEach((row, i) => {
    const dir = i % 2 ? 1 : -1;
    const half = row.scrollWidth / 2 || 1;
    tickerX[i] += dir * (30 + Math.abs(vel) * 0.25) * dt;
    tickerX[i] = ((tickerX[i] % half) + half) % half;
    row.style.transform = `translateX(${dir < 0 ? -tickerX[i] : tickerX[i] - half}px) skewX(${-skew * dir}deg)`;
  });

  // Hero: hype thins and shakes, value gains weight; letters swell near the pointer
  const heroP = clamp(y / (hero.offsetHeight * 0.6));
  if (heroSettled && heroP < 1.01) {
    jitterClock += dt;
    const jitterNow = jitterClock > 0.08;
    if (jitterNow) jitterClock = 0;
    heroChars.forEach((c, idx) => {
      const isHype = idx < hypeChars.length;
      let w = isHype ? lerp(800, 120, heroP) : lerp(200, 850, heroP);
      if (pointer.moved) {
        const r = c.getBoundingClientRect();
        const d = Math.hypot(r.left + r.width / 2 - pointer.x, r.top + r.height / 2 - pointer.y);
        w += 320 * Math.exp(-(d * d) / (2 * 120 * 120));
      }
      c.style.setProperty('--w', Math.round(clamp(w, 100, 900)));
      if (isHype && jitterNow) {
        const a = 0.015 + heroP * 0.12;
        c.style.setProperty('--jx', `${((Math.random() - 0.5) * a).toFixed(3)}em`);
        c.style.setProperty('--jy', `${((Math.random() - 0.5) * a).toFixed(3)}em`);
        c.style.setProperty('--jr', `${((Math.random() - 0.5) * a * 120).toFixed(2)}deg`);
        c.style.opacity = String(1 - heroP * 0.75);
      }
    });
  }

  // Sideways chapters
  hsSections.forEach((h) => {
    if (!h.dist) return;
    const r = h.sec.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - innerHeight));
    h.track.style.transform = `translate3d(${-p * h.dist}px,0,0)`;
  });
  if (!narrow()) {
    steps.forEach((s) => {
      const r = s.getBoundingClientRect();
      const d = (r.left + r.width / 2 - innerWidth / 2) / innerWidth;
      s.style.setProperty('--px', `${(-d * 160).toFixed(1)}px`);
      s.style.setProperty('--w', Math.round(lerp(700, 200, clamp(Math.abs(d) * 2.2))));
      s.classList.toggle('is-active', Math.abs(d) < 0.2);
    });
    films.forEach((f) => {
      const r = f.getBoundingClientRect();
      const d = (r.left + r.width / 2 - innerWidth / 2) / innerWidth;
      f.style.setProperty('--ry', `${clamp(-d * 55, -38, 38).toFixed(2)}deg`);
      f.style.setProperty('--fs', (1 - clamp(Math.abs(d)) * 0.16).toFixed(3));
      f.style.setProperty('--fo', (1 - clamp(Math.abs(d) - 0.15) * 0.7).toFixed(3));
      f.style.setProperty('--pun', `${(clamp(Math.abs(d) * 4) * 120).toFixed(1)}%`);
    });
  }

  // Closing line inks in, word by word
  {
    const r = closeSec.getBoundingClientRect();
    const p = clamp((innerHeight * 0.8 - r.top) / (r.height * 0.6));
    const n = Math.round(p * closeWords.length);
    closeWords.forEach((w, i) => w.classList.toggle('is-ink', i < n));
  }

  // The identity opens out of the chevron, then tilts with the pointer
  {
    const r = fwdSec.getBoundingClientRect();
    const p = clamp((innerHeight - r.top) / r.height);
    const e = smooth(0.25, 0.72, p);
    fwdScreen.style.clipPath = chevronClip(e);
    fwdScreen.style.setProperty('--tx', `${(pointer.ny * 4 * e).toFixed(2)}deg`);
    fwdScreen.style.setProperty('--ty', `${(pointer.nx * 6 * e).toFixed(2)}deg`);
  }
}

function layout() { layoutHS(); layoutAnchors(); }
layout();
addEventListener('resize', () => { layout(); field && field.resize(); });
addEventListener('load', layout);
document.fonts && document.fonts.ready.then(layout);

/* ---------- The field ---------- */
const VERT = /* glsl */`
attribute vec4 aSeed;
attribute float aEnd;
uniform float uTime, uMix;
uniform int uA, uB;
uniform vec3 uOffA, uOffB;
uniform vec2 uMouse;
uniform float uMouseOn, uPulse;
uniform vec2 uPulseAt;
varying float vAlpha;
varying vec3 vColor;

const float TAU = 6.2831853;
const vec3 NAVY = vec3(0.098, 0.118, 0.196);
const vec3 STEEL = vec3(0.541, 0.604, 0.722);
const vec3 RED = vec3(0.867, 0.118, 0.247);
const vec3 ORANGE = vec3(0.957, 0.478, 0.125);

vec3 shape(int s, vec4 r, float t) {
  if (s == 0) {
    // Noise: tangled orbits, the whole cloud slowly turning
    float a = r.x * TAU, b = r.y * TAU, sp = 0.25 + r.z * 0.65;
    vec3 p = vec3(sin(t * sp * 1.3 + a) * cos(t * sp * 0.7 + b),
                  sin(t * sp * 0.9 + b * 1.7),
                  cos(t * sp * 1.1 + a * 0.6) * sin(t * sp * 0.5 + b));
    float rad = 1.6 + r.w * 2.6;
    p *= vec3(rad * 1.35, rad * 0.8, rad * 0.9);
    float c = cos(t * 0.12), s2 = sin(t * 0.12);
    return vec3(c * p.x + s2 * p.z, p.y, -s2 * p.x + c * p.z);
  }
  if (s == 1) {
    // A crowded calendar: 7 x 5 cells, each a busy little loop
    float cell = floor(r.x * 35.0);
    float cx = mod(cell, 7.0), cy = floor(cell / 7.0);
    vec2 c = vec2((cx - 3.0) * 0.82, (2.0 - cy) * 0.82);
    float a = r.y * TAU + t * (1.4 + r.z * 2.2) * (r.w > 0.5 ? 1.0 : -1.0);
    float rr = 0.08 + r.z * 0.26;
    return vec3(c + vec2(cos(a), sin(a)) * rr, (r.w - 0.5) * 0.5);
  }
  if (s == 2) {
    // Four lanes, flowing forward
    float lane = floor(r.x * 4.0);
    float W = 22.0;
    float x = mod(r.y * W + t * (1.3 + r.z * 0.9), W) - W * 0.5;
    float y = (1.5 - lane) * 1.05 + sin(x * 0.5 + lane * 1.3 + t * 0.7) * 0.22 + (r.w - 0.5) * 0.26;
    return vec3(x, y, (r.z - 0.5) * 0.9);
  }
  if (s == 3) {
    // One braided stream
    float W = 22.0;
    float x = mod(r.y * W + t * (2.0 + r.z * 1.2), W) - W * 0.5;
    float ph = r.x * TAU, amp = 0.15 + r.w * 0.6;
    float y = sin(x * 0.42 + t * 0.6) * 0.55 + sin(x * 1.2 + ph + t) * amp * 0.55;
    float z = cos(x * 1.2 + ph + t) * amp;
    return vec3(x, y, z);
  }
  // The FWD chevron: streaks run up each arm into the point
  float u = fract(r.y + t * (0.16 + r.z * 0.1));
  float arm = r.x < 0.5 ? 1.0 : -1.0;
  vec2 st = vec2(-1.5, 2.2 * arm), tip = vec2(1.3, 0.0);
  vec2 d = normalize(tip - st), n = vec2(-d.y, d.x);
  vec2 p = mix(st, tip, u) + n * (r.w - 0.5) * 0.85 * arm;
  return vec3(p, (r.z - 0.5) * 0.6);
}

vec3 tint(int s, vec4 r) {
  vec3 base = r.z > 0.93 ? RED : mix(NAVY, STEEL, r.y * 0.8);
  if (s == 1) {
    float cell = floor(r.x * 35.0);
    return cell == 17.0 ? RED : mix(NAVY, STEEL, 0.3 + r.y * 0.6);
  }
  if (s == 4) return r.y < 0.22 ? NAVY : mix(RED, ORANGE, smoothstep(0.55, 1.0, r.y));
  return base;
}

vec3 place(vec4 r, float t, float mi) {
  vec3 a = shape(uA, r, t) * uOffA.z + vec3(uOffA.xy, 0.0);
  vec3 b = shape(uB, r, t) * uOffB.z + vec3(uOffB.xy, 0.0);
  vec3 p = mix(a, b, mi);
  float bump = sin(mi * 3.14159);
  return p + bump * vec3(sin(r.x * 41.0), cos(r.y * 37.0), sin(r.z * 29.0)) * 1.1;
}

void main() {
  vec4 r = aSeed;
  float mi = smoothstep(r.w * 0.45, r.w * 0.45 + 0.55, uMix);
  vec3 head = place(r, uTime, mi);
  vec3 tail = place(r, uTime - 0.11 - r.z * 0.09, mi);
  if (distance(head, tail) > 2.0) tail = head;
  vec3 p = aEnd < 0.5 ? head : tail;

  vec2 d = head.xy - uMouse;
  float dd = dot(d, d);
  vec2 push = d / (sqrt(dd) + 0.001) * exp(-dd * 0.55) * 1.2 * uMouseOn;
  float pd = length(head.xy - uPulseAt);
  float pw = exp(-pow((pd - uPulse * 8.0) * 1.5, 2.0)) * max(0.0, 1.0 - uPulse);
  push += (head.xy - uPulseAt) / (pd + 0.001) * pw * 1.3;
  p.xy += push;

  vColor = mix(tint(uA, r), tint(uB, r), mi);
  float hot = (uA == 4 || uB == 4) ? 0.15 : 0.0;
  vAlpha = (aEnd < 0.5 ? 0.62 + hot : 0.0) * (0.55 + r.z * 0.45);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const FRAG = /* glsl */`
precision mediump float;
varying float vAlpha;
varying vec3 vColor;
void main() { gl_FragColor = vec4(vColor, vAlpha); }`;

async function makeField() {
  if (!motion) return null;
  const canvas = $('#field');
  let THREE;
  try { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'); } catch (e) { return null; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  renderer.setClearColor(0xffffff, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  const N = narrow() ? 2600 : 6000;
  const seeds = new Float32Array(N * 2 * 4);
  const ends = new Float32Array(N * 2);
  const pos = new Float32Array(N * 2 * 3);
  for (let i = 0; i < N; i++) {
    const s = [Math.random(), Math.random(), Math.random(), Math.random()];
    for (let k = 0; k < 2; k++) {
      seeds.set(s, (i * 2 + k) * 4);
      ends[i * 2 + k] = k;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  geo.setAttribute('aEnd', new THREE.BufferAttribute(ends, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);

  const uniforms = {
    uTime: { value: 0 }, uMix: { value: 0 }, uA: { value: 0 }, uB: { value: 0 },
    uOffA: { value: new THREE.Vector3(...PLACE[0]) }, uOffB: { value: new THREE.Vector3(...PLACE[0]) },
    uMouse: { value: new THREE.Vector2(99, 99) }, uMouseOn: { value: 0 },
    uPulse: { value: 1 }, uPulseAt: { value: new THREE.Vector2() },
  };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, depthWrite: false, depthTest: false });
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  scene.add(lines);

  let halfH = 1, halfW = 1;
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    halfW = halfH * camera.aspect;
  }
  resize();

  addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button, dialog, input')) return;
    uniforms.uPulse.value = 0;
    uniforms.uPulseAt.value.set(((e.clientX / innerWidth) * 2 - 1) * halfW, -((e.clientY / innerHeight) * 2 - 1) * halfH);
  });

  return {
    resize,
    frame(dt, time) {
      const t = fieldTarget();
      uniforms.uA.value = t.a; uniforms.uB.value = t.b;
      uniforms.uMix.value = t.m;
      // Placement eases so a resize or a jump never snaps
      uniforms.uOffA.value.lerp(new THREE.Vector3(...t.offA), 0.12);
      uniforms.uOffB.value.lerp(new THREE.Vector3(...t.offB), 0.12);
      uniforms.uTime.value = time;
      uniforms.uMouseOn.value = lerp(uniforms.uMouseOn.value, pointer.moved ? 1 : 0, 0.08);
      if (pointer.moved) uniforms.uMouse.value.set(pointer.nx * halfW, pointer.ny * halfH);
      uniforms.uPulse.value = Math.min(1, uniforms.uPulse.value + dt * 0.8);
      camera.position.x = lerp(camera.position.x, pointer.nx * 0.9, 0.05);
      camera.position.y = lerp(camera.position.y, pointer.ny * 0.6, 0.05);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    },
  };
}

let field = null;
makeField().then((f) => {
  field = f;
  if (!f && motion) document.documentElement.classList.add('no-webgl');
});

/* ---------- Loop ---------- */
let last = performance.now(), fieldTime = 0;
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateDOM(dt);
  // Fast scrolling hurries the field along
  fieldTime += dt * (1 + clamp(Math.abs(vel) / 1500, 0, 2.5));
  if (field) field.frame(dt, fieldTime);
  requestAnimationFrame(tick);
}
if (motion) requestAnimationFrame(tick);
else {
  updateDOM(0.016);
  addEventListener('scroll', () => updateDOM(0.016), { passive: true });
  $('.fwd-screen').style.clipPath = 'none';
  closeWords.forEach((w) => w.classList.add('is-ink'));
}
