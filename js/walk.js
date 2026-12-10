/* Infosys case study: an event walkthrough.
   A white, line-drawn 3D venue (three.js) and a first-person camera that scroll walks
   along a path of twelve stops: outside the FWD entrance, down a corridor of floating
   CXO questions (they part as you pass), past four totems for the four moves, through a
   screening lobby of the four films, into the main hall, and up to the stage screen
   showing the AI Next FWD identity. The camera rests at each stop while its card is read.
   Pointer looks around; film screens in the venue can be clicked to play.
   Kinetic type: the hero title parts like doors as you walk in, card heads assemble
   letter by letter, and the
   closing line inks in word by word. */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const motion = !reduce.matches;
reduce.addEventListener('change', () => location.reload());
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const narrow = () => innerWidth <= 900;
const root = document.documentElement;

/* ---------- Nav ---------- */
const navLinks = $('#nav-links');
const navToggle = $('.nav-toggle');
navToggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('is-open');
  navToggle.setAttribute('aria-expanded', String(open));
});

/* ---------- Film player ---------- */
const FILMS = [
  { yt: 'E9lMIGlZYgU', place: 'Golf course', title: 'On par' },
  { yt: 'F5RbQLJZW5E', place: 'Tennis court', title: 'Ace' },
  { yt: 'KNM6hAciXGk', place: 'Café', title: 'Brew' },
  { yt: 'U_cko87b_zo', place: 'Boardroom', title: 'Board' },
];
const dialog = $('#player');
const frameHolder = $('.player-frame');
function playFilm(yt, title) {
  frameHolder.innerHTML = '';
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`;
  f.title = title;
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.allowFullscreen = true;
  frameHolder.appendChild(f);
  dialog.showModal();
}
$$('.play').forEach((b) => b.addEventListener('click', () => playFilm(b.dataset.yt, b.getAttribute('aria-label').replace('Play film: ', ''))));
$('.player-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => { frameHolder.innerHTML = ''; });
$$('.card-thumb').forEach((img) => {
  const fallback = () => { if (img.src.includes('maxresdefault')) img.src = img.src.replace('maxresdefault', 'hqdefault'); };
  img.addEventListener('error', fallback);
  if (img.complete && img.naturalWidth === 0) fallback();
});

/* ---------- Split type ---------- */
$$('[data-split]').forEach((el) => {
  const text = el.textContent;
  el.textContent = '';
  if (!el.hasAttribute('aria-hidden')) el.setAttribute('aria-label', text);
  let i = 0;
  text.split(/(\s+)/).forEach((part) => {
    if (!part) return;
    if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); i++; return; }
    const wd = document.createElement('span');
    wd.className = 'wd';
    wd.setAttribute('aria-hidden', 'true');
    [...part].forEach((c) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      s.style.setProperty('--i', i++);
      wd.appendChild(s);
    });
    el.appendChild(wd);
  });
});
const closeLine = $('.close-line');
const closeWords = (() => {
  const text = closeLine.textContent.trim();
  closeLine.setAttribute('aria-label', text);
  closeLine.textContent = '';
  return text.split(/\s+/).map((w, i, all) => {
    const s = document.createElement('span');
    s.className = 'w' + (/revved|inspired/.test(w) ? ' is-key' : '');
    s.setAttribute('aria-hidden', 'true');
    s.textContent = w + (i < all.length - 1 ? ' ' : '');
    closeLine.appendChild(s);
    return s;
  });
})();

const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
}, { rootMargin: '0px 0px -20% 0px' });
$$('.card-h, .end-line').forEach((el) => (motion ? io.observe(el) : el.classList.add('is-in')));

/* ---------- Hero: lines rise in on load, then the copy lifts away as one as you walk in ---------- */
const hero = $('.stop-hero');
const heroCopy = $('.hero-copy');
requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-loaded')));

/* ---------- Pointer ---------- */
const pointer = { x: 0, y: 0, nx: 0, ny: 0, sx: 0, sy: 0 };
addEventListener('pointermove', (e) => {
  pointer.x = e.clientX; pointer.y = e.clientY;
  pointer.nx = (e.clientX / innerWidth) * 2 - 1;
  pointer.ny = -((e.clientY / innerHeight) * 2 - 1);
}, { passive: true });

/* ---------- Stops, chapters and the walk position ---------- */
const stops = $$('.stop').map((el) => ({ el, i: +el.dataset.stop, ch: +el.dataset.ch }));
const N = stops.length;

// Walk position u in [0, N-1]. The camera rests at a stop while that section's middle is
// near the middle of the screen, and walks while sections hand over.
function walkPosition() {
  const mid = innerHeight * 0.5;
  let x = 0;
  for (const s of stops) {
    const r = s.el.getBoundingClientRect();
    if (r.top <= mid) x = s.i + clamp((mid - r.top) / r.height) - 0.5;
  }
  x = clamp(x, 0, N - 1);
  const k = Math.round(x);
  const d = x - k;
  const shaped = Math.sign(d) * smooth(0.12, 0.5, Math.abs(d)) * 0.5;
  return clamp(k + shaped, 0, N - 1);
}

/* ---------- Scroll-driven DOM ---------- */
let walkU = 0;
function updateDOM() {
  const target = walkPosition();
  walkU = motion ? lerp(walkU, target, 0.12) : target;
  if (!motion) return;

  // The hero copy scrolls up with the page, lifting a touch faster and fading as it goes
  const hp = clamp(scrollY / innerHeight);
  heroCopy.style.transform = `translate3d(0, ${(-hp * 60).toFixed(1)}px, 0)`;
  heroCopy.style.opacity = String(1 - smooth(0.15, 0.7, hp));

  // Closing line inks in
  const hall = $('#stop-hall').getBoundingClientRect();
  const p = clamp((innerHeight * 0.85 - hall.top) / (hall.height * 0.55));
  const n = Math.round(p * closeWords.length);
  closeWords.forEach((w, i) => w.classList.toggle('is-ink', i < n));
}

/* ---------- The venue ---------- */
const C = { white: 0xffffff, floor: 0xf3f5f9, line: 0xc0cce0, navy: 0x191e32, red: 0xdd1e3f, steel: 0x8a9ab8, orange: 0xf47a20 };
const QUESTIONS = ['Where is the ROI?', 'Pilot or production?', 'Who owns the outcome?', 'Is it ready to scale?', 'Build or buy?', 'What does value look like?', 'What comes after the AI race?', 'How do we measure it?', 'Where do we start?', 'Is it worth the outlay?', 'What do our peers know?', 'Hype or value?'];
const MOVES = [['01', 'Hook them', 'with a question'], ['02', 'Borrow a', 'familiar setting'], ['03', 'Let AI carry', 'the craft'], ['04', 'Close', 'on a high']];

async function makeVenue() {
  if (!motion) return null;
  let THREE;
  try { THREE = await import('three'); } catch (e) { return null; }
  // Optional: a CSS layer that lays muted YouTube previews exactly over the wall screens
  let CSS3D = null;
  try { CSS3D = await import('three/addons/renderers/CSS3DRenderer.js'); } catch (e) {}
  const canvas = $('#venue');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  renderer.setClearColor(C.white, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  try { await Promise.race([Promise.all(['600 80px "Roboto Slab"', '200 80px "Roboto Slab"', '600 40px Montserrat'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(C.white, 16, 70);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe4ee, 2.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.1);
  sun.position.set(10, 20, 12);
  scene.add(sun);

  const lambert = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
  const lineMat = new THREE.LineBasicMaterial({ color: C.line });
  const wallMat = lambert(C.white, { emissive: 0x2c2e33 });
  // A box with its edges drawn: the venue reads like an architect's line drawing.
  function box(w, h, d, x, y, z, mat = wallMat, edges = true) {
    const g = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z);
    scene.add(m);
    if (edges) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), lineMat); m.add(e); }
    return m;
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function chevronShape(w, h, t) {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(t, 0); s.lineTo(t + w, h / 2); s.lineTo(t, h); s.lineTo(0, h); s.lineTo(w, h / 2); s.closePath();
    return s;
  }

  // Floor, the red runway and chevron way-markers
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 180), lambert(C.floor));
  floor.rotation.x = -Math.PI / 2; floor.position.z = 0;
  scene.add(floor);
  const runway = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 128), new THREE.MeshBasicMaterial({ color: C.red }));
  runway.rotation.x = -Math.PI / 2; runway.position.set(0, 0.01, 4);
  scene.add(runway);
  const markGeo = new THREE.ShapeGeometry(chevronShape(0.5, 0.9, 0.22));
  markGeo.translate(-0.36, -0.45, 0);
  const markMat = new THREE.MeshBasicMaterial({ color: C.red, transparent: true, opacity: 0.85 });
  const markers = [];
  for (let z = 58; z > -26; z -= 4.5) {
    const m = new THREE.Mesh(markGeo, markMat);
    m.rotation.set(-Math.PI / 2, 0, Math.PI / 2); // lie flat, point into the venue
    m.position.set(0, 0.015, z);
    scene.add(m); markers.push(m);
  }

  /* Entrance (z 48): a freestanding event arch. Two navy pylons with red light strips,
     a deep header carrying the FWD2026 banner, a red light bar over the opening, and a
     navy carpet leading in. No facade walls either side. */
  const bannerTex = new THREE.TextureLoader().load('assets/fwd2026-banner-03.jpg');
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  bannerTex.anisotropy = 8;
  const BANNER_AR = 1039 / 341;
  const navyMat = lambert(C.navy);
  const glowRed = new THREE.MeshBasicMaterial({ color: C.red });
  const GZ = 47.6, PX = 4.7, PH = 7.6;
  [-1, 1].forEach((sd) => {
    box(1.1, PH, 1.2, sd * PX, PH / 2, GZ, navyMat, false);                 // pylon
    box(1.5, 0.28, 1.6, sd * PX, 0.14, GZ, lambert(C.steel), false);        // plinth
    box(0.07, PH - 0.9, 0.07, sd * (PX - 0.58), PH / 2 + 0.1, GZ + 0.56, glowRed, false); // inner light strip
  });
  const HW = 2 * PX + 1.1;                                                   // header spans both pylons
  box(HW, 3.7, 1.2, 0, PH + 1.85, GZ, navyMat, false);
  box(HW - 1.6, 0.09, 0.09, 0, PH - 0.12, GZ + 0.56, glowRed, false);       // light bar over the opening
  const signW = HW - 0.5;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(signW, signW / BANNER_AR), new THREE.MeshBasicMaterial({ map: bannerTex }));
  sign.position.set(0, PH + 1.85, GZ + 0.61);
  scene.add(sign);
  // Carpet leading through the arch
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 20), lambert(C.navy));
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.006, 56);
  scene.add(carpet);

  /* Corridor of questions (z 46 to 28) */
  box(0.3, 6, 18, -4.5, 3, 37);
  box(0.3, 6, 18, 4.5, 3, 37);
  const panels = [];
  QUESTIONS.forEach((q, i) => {
    const dark = i % 3 === 0;
    const tex = canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = dark ? '#191E32' : '#FFFFFF'; g.fillRect(0, 0, w, h);
      g.strokeStyle = dark ? '#191E32' : '#C0CCE0'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
      g.fillStyle = '#DD1E3F'; g.fillRect(48, h / 2 - 14, 28, 28);
      g.fillStyle = dark ? '#FFFFFF' : '#191E32';
      g.font = '600 64px "Roboto Slab"'; g.textBaseline = 'middle';
      let size = 64; while (g.measureText(q).width > w - 150 && size > 30) { size -= 2; g.font = `600 ${size}px "Roboto Slab"`; }
      g.fillText(q, 104, h / 2 + 4);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true }));
    const side = i % 2 ? 1 : -1;
    // Panels sit flat on the corridor walls like signage, in two tidy rows
    const home = new THREE.Vector3(side * 4.32, i % 4 < 2 ? 1.9 : 3.2, 44.5 - i * 1.45);
    m.position.copy(home);
    m.rotation.y = -side * Math.PI / 2;
    scene.add(m);
    panels.push({ m, home, side, ph: i * 1.7 });
  });

  /* The four moves: totems (z 24 to 9) */
  box(0.3, 6, 24, -5.2, 3, 16);
  box(0.3, 6, 24, 5.2, 3, 16);
  const TOTEMS = [{ x: -3.1, z: 24, ry: 0.65 }, { x: 3.1, z: 19, ry: -0.65 }, { x: -3.1, z: 14, ry: 0.65 }, { x: 3.1, z: 9, ry: -0.65 }];
  const totems = TOTEMS.map((t, i) => {
    const [num, l1, l2] = MOVES[i];
    const tex = canvasTex(512, 1024, (g, w, h) => {
      g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#DD1E3F'; g.fillRect(0, 0, w, 14);
      g.font = '200 300px "Roboto Slab"'; g.fillStyle = '#DD1E3F'; g.textBaseline = 'alphabetic';
      g.fillText(num, 36, 380);
      g.fillStyle = '#191E32'; g.font = '600 50px "Roboto Slab"';
      g.fillText(l1, 44, 560); g.fillText(l2, 44, 624);
      g.fillStyle = '#8A9AB8'; g.font = '600 26px Montserrat';
      g.fillText(`MOVE ${i + 1} OF 4`, 44, 940);
    });
    const group = new THREE.Group();
    group.position.set(t.x, 0, t.z);
    group.rotation.y = t.ry;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.3, 4.6, 0.35), [wallMat, wallMat, wallMat, wallMat, new THREE.MeshBasicMaterial({ map: tex }), wallMat]);
    body.position.y = 2.3;
    body.add(new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry), lineMat));
    group.add(body);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.12, 0.8), lambert(C.navy));
    base.position.y = 0.06; group.add(base);
    scene.add(group);
    return { group, body, t };
  });

  /* Screening lobby: four films (z 2 to -16) */
  box(3.3, 6, 0.3, -6.85, 3, 4);
  box(3.3, 6, 0.3, 6.85, 3, 4);
  box(0.3, 6, 22, -8.5, 3, -7);
  box(0.3, 6, 22, 8.5, 3, -7);
  // Screens hang flat on the side walls, like displays playing in a lobby
  const H = Math.PI / 2;
  const SCREENS = [{ x: -8.32, z: 0, ry: H }, { x: 8.32, z: -4.5, ry: -H }, { x: -8.32, z: -9, ry: H }, { x: 8.32, z: -13.5, ry: -H }];
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  const screens = SCREENS.map((s, i) => {
    const film = FILMS[i];
    const fallback = canvasTex(1280, 720, (g, w, h) => {
      g.fillStyle = '#191E32'; g.fillRect(0, 0, w, h);
    });
    const mat = new THREE.MeshBasicMaterial({ map: fallback });
    loader.load(`https://i.ytimg.com/vi/${film.yt}/maxresdefault.jpg`, (t) => { t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.needsUpdate = true; }, undefined, () => {
      loader.load(`https://i.ytimg.com/vi/${film.yt}/mqdefault.jpg`, (t) => { t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.needsUpdate = true; });
    });
    const group = new THREE.Group();
    group.position.set(s.x, 0, s.z);
    group.rotation.y = s.ry;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.25, 0.04), lambert(C.navy));
    frame.position.y = 2.75; group.add(frame);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.925), mat);
    screen.position.set(0, 2.75, 0.025); screen.userData.film = i; group.add(screen);
    scene.add(group);
    return { group, screen, frame, s };
  });

  /* Main hall (z -18 to -58): seats, stage, screen, lights */
  box(5.5, 7, 0.3, -11.25, 3.5, -18);
  box(5.5, 7, 0.3, 11.25, 3.5, -18);
  box(0.3, 12, 40, -14, 6, -38);
  box(0.3, 12, 40, 14, 6, -38);
  box(28, 12, 0.3, 0, 6, -58);
  const seatGeo = new THREE.BoxGeometry(0.62, 0.95, 0.6);
  const seats = new THREE.InstancedMesh(seatGeo, lambert(C.navy), 8 * 14);
  const mtx = new THREE.Matrix4();
  let si = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 14; c++) {
    const side = c < 7 ? -1 : 1;
    const k = c % 7;
    mtx.makeTranslation(side * (1.3 + k * 1.15), 0.48, -29 - r * 1.7);
    seats.setMatrixAt(si++, mtx);
  }
  scene.add(seats);
  box(20, 1.1, 7, 0, 0.55, -53.5, lambert(C.navy), false);
  box(17, 5.9, 0.3, 0, 4.4, -56.4, lambert(C.navy), false);
  const led = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 16.4 / BANNER_AR), new THREE.MeshBasicMaterial({ map: bannerTex, fog: false }));
  led.position.set(0, 4.4, -56.2);
  scene.add(led);
  box(20, 0.35, 0.35, 0, 10.5, -50, lambert(C.navy), false);
  const beams = [];
  const beamGeo = new THREE.ConeGeometry(1.6, 10, 32, 1, true);
  beamGeo.translate(0, -5, 0);
  [-7, -3.5, 0, 3.5, 7].forEach((x, i) => {
    const m = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: i % 2 ? C.orange : C.red, transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(x, 10.4, -50);
    scene.add(m); beams.push({ m, ph: i });
  });

  /* The path: one stop per section */
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // Every stop is a straight-on view: the camera faces its subject square and level
  // (same height as what it looks at), so verticals stay vertical and nothing is skewed.
  const pos = [V(0, 5.4, 70), V(0, 2.2, 47)];
  const look = [V(0, 5.4, 40), V(0, 2.2, 28)];
  TOTEMS.forEach((t) => {
    pos.push(V(t.x + Math.sin(t.ry) * 6.5, 2.4, t.z + Math.cos(t.ry) * 6.5));
    look.push(V(t.x, 2.4, t.z));
  });
  SCREENS.forEach((s) => {
    pos.push(V(s.x + Math.sin(s.ry) * 5.4, 2.75, s.z + Math.cos(s.ry) * 5.4));
    look.push(V(s.x, 2.75, s.z));
  });
  pos.push(V(0, 4.4, -18.5)); look.push(V(0, 4.4, -56));
  pos.push(V(0, 2.4, -43.5)); look.push(V(0, 2.4, -56));
  // On wide screens, slide (never turn) the camera sideways at the entrance and in the
  // hall, so the subject sits beside the copy instead of behind it.
  const SLIDE = { 0: -9, 10: -8 };
  const posCurve = new THREE.CatmullRomCurve3(pos, false, 'centripetal');
  const lookCurve = new THREE.CatmullRomCurve3(look, false, 'centripetal');

  /* Muted, looping previews of each film, playing on its wall screen. YouTube cannot be
     drawn into WebGL, so each preview is an iframe placed in 3D over its screen. Only the
     film you are near is loaded, and only screens facing you, in front of you, are shown. */
  const PREVIEW_PX = 640;
  const cssScene = CSS3D ? new THREE.Scene() : null;
  const cssRenderer = CSS3D ? new CSS3D.CSS3DRenderer() : null;
  if (cssRenderer) {
    cssRenderer.domElement.className = 'screen-layer';
    cssRenderer.domElement.setAttribute('aria-hidden', 'true');
    canvas.after(cssRenderer.domElement);
  }
  const previews = cssScene ? screens.map((sc, i) => {
    const { s } = sc;
    const el = document.createElement('div');
    el.className = 'screen-preview';
    el.style.width = `${PREVIEW_PX}px`; el.style.height = `${PREVIEW_PX * 9 / 16}px`;
    const obj = new CSS3D.CSS3DObject(el);
    obj.position.set(s.x + Math.sin(s.ry) * 0.03, 2.75, s.z + Math.cos(s.ry) * 0.03);
    obj.rotation.y = s.ry;
    obj.scale.setScalar(5.2 / PREVIEW_PX);
    obj.visible = false;
    cssScene.add(obj);
    const normal = new THREE.Vector3(Math.sin(s.ry), 0, Math.cos(s.ry));
    return { el, obj, normal, film: FILMS[i], live: false };
  }) : [];
  const toCam = new THREE.Vector3(), camDir = new THREE.Vector3();
  function updatePreviews(u) {
    camera.getWorldDirection(camDir);
    previews.forEach((p, i) => {
      const d = Math.abs(u - (6 + i));
      if (!p.live && d < 1.4) {
        const yt = p.film.yt;
        p.el.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&mute=1&loop=1&playlist=${yt}&controls=0&disablekb=1&modestbranding=1&playsinline=1&rel=0&iv_load_policy=3" title="" tabindex="-1" allow="autoplay; encrypted-media" loading="eager"></iframe>`;
        // Keep the thumbnail underneath showing until the player has had time to start
        p.el.querySelector('iframe').addEventListener('load', (e) => setTimeout(() => e.target.classList.add('is-on'), 1800), { once: true });
        p.live = true;
      } else if (p.live && d > 2.2) {
        p.el.innerHTML = ''; p.live = false;
      }
      toCam.copy(camera.position).sub(p.obj.position);
      const facing = toCam.dot(p.normal) > 0.5;
      const ahead = -toCam.dot(camDir) > 1;
      p.obj.visible = p.live && facing && ahead && u > 5.2 && u < 9.8;
    });
  }

  let w = 1, h = 1;
  function resize() {
    w = innerWidth; h = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(w, h, false);
    if (cssRenderer) cssRenderer.setSize(w, h);
    camera.aspect = w / h;
    // Keep the scene wide enough on tall phone screens
    camera.fov = camera.aspect < 0.8 ? 70 : 55;
    camera.updateProjectionMatrix();
  }
  resize();

  // Clicking a film screen in the venue plays it
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const screenMeshes = screens.map((s) => s.screen);
  let hovered = -1;
  function pick(cx, cy) {
    ndc.set((cx / w) * 2 - 1, -(cy / h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(screenMeshes)[0];
    return hit && hit.distance < 14 ? hit.object.userData.film : -1;
  }
  const blocked = (t) => t.closest('a, button, .card, dialog, .nav');
  const playCursor = $('.play-cursor');
  addEventListener('scroll', () => { if (hovered >= 0) { hovered = -1; document.body.classList.remove('is-pointing'); } }, { passive: true });
  addEventListener('pointermove', (e) => {
    hovered = blocked(e.target) ? -1 : pick(e.clientX, e.clientY);
    document.body.classList.toggle('is-pointing', hovered >= 0);
    playCursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
  }, { passive: true });
  addEventListener('click', (e) => {
    if (blocked(e.target)) return;
    const f = pick(e.clientX, e.clientY);
    if (f >= 0) playFilm(FILMS[f].yt, FILMS[f].title);
  });

  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  return {
    resize,
    frame(time, u) {
      const t = u / (N - 1);
      posCurve.getPoint(t, camPos);
      lookCurve.getPoint(t, camLook);
      if (camera.aspect > 1.1) {
        let slide = 0;
        // At the entrance, slide so the arch's left edge lands at ~64% of the screen width,
        // clear of the headline whatever the window shape (arch is 5.25 either side, 22 away).
        const halfW = 22 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
        const gateSlide = -5.25 - 0.28 * halfW;
        for (const k in SLIDE) slide += (+k === 0 ? gateSlide : SLIDE[k]) * smooth(0, 1, 1 - Math.abs(u - k) / 0.6);
        camPos.x += slide; camLook.x += slide;
      }
      // On tall phone screens step back so whole screens and totems fit
      if (camera.aspect < 0.8) camPos.sub(camLook).multiplyScalar(1.45).add(camLook);
      camera.position.copy(camPos);
      camera.lookAt(camLook);

      // Questions appear once you are through the doors
      const inside = 1 - smooth(46.5, 52, camera.position.z);
      panels.forEach((p) => {
        p.m.material.opacity = inside;
        p.m.visible = inside > 0.01;
      });
      screens.forEach((sc, i) => {
        const on = Math.max(0, 1 - Math.abs(u - (6 + i)));
        sc.frame.material.color.setHex(hovered === i || on > 0.6 ? C.red : C.navy);
      });
      markers.forEach((m, i) => { m.material.opacity = 0.5 + 0.4 * Math.max(0, Math.sin(time * 3 - i * 0.6)); });
      const beamOn = 0.045 * (1 - smooth(10.2, 10.9, u));
      beams.forEach((b) => { b.m.material.opacity = beamOn; });
      renderer.render(scene, camera);
      if (cssRenderer) { updatePreviews(u); cssRenderer.render(cssScene, camera); }
    },
  };
}

let venue = null;
// Never hold the page behind the loader: open the doors after 3s whatever happens
setTimeout(() => root.classList.add('is-ready'), 3000);
makeVenue().then((v) => {
  venue = v;
  if (v) root.classList.add('webgl');
  else if (motion) root.classList.add('no-webgl');
  root.classList.add('is-ready');
});

/* ---------- Loop ---------- */
const t0 = performance.now();
function tick(now) {
  updateDOM();
  if (venue) venue.frame((now - t0) / 1000, walkU);
  requestAnimationFrame(tick);
}
addEventListener('resize', () => venue && venue.resize());
if (motion) requestAnimationFrame(tick);
else {
  root.classList.add('is-ready');
  updateDOM();
  addEventListener('scroll', updateDOM, { passive: true });
  closeWords.forEach((w) => w.classList.add('is-ink'));
}
