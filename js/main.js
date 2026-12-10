/* Clevertize B2B Tech microsite
   Scroll story: a grid of identical grey slabs (the monotony) breaks apart as you
   scroll; one slab turns red and leads the rest through each chapter. */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const desktop = () => matchMedia('(min-width: 901px)').matches;
const { gsap, ScrollTrigger } = window;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

gsap.registerPlugin(ScrollTrigger);

// Refraction through an SVG filter in backdrop-filter is Chromium-only.
if (/Chrome\//.test(navigator.userAgent) && !/Edg\/1[0-1]\d/.test(navigator.userAgent)) {
  document.documentElement.classList.add('liquid');
}

/* ---------- Smooth scroll ---------- */
let lenis = null;
let velocity = 0;
if (!reduce && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.1 });
  lenis.on('scroll', (e) => { velocity = e.velocity; ScrollTrigger.update(); });
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const target = $(a.getAttribute('href'));
  if (!target) return;
  e.preventDefault();
  closeMenu();
  if (lenis) lenis.scrollTo(target, { offset: 0 });
  else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
});

/* ---------- Text splitting ---------- */
function split(el, mode) {
  const text = el.textContent.trim();
  if (!el.hasAttribute('aria-label') && !el.closest('[aria-label]')) el.setAttribute('aria-label', text);
  el.textContent = '';
  const out = [];
  text.split(/\s+/).forEach((word, i, all) => {
    const w = document.createElement('span');
    w.className = 'w';
    w.setAttribute('aria-hidden', 'true');
    if (mode === 'chars') {
      [...word].forEach((ch) => {
        const c = document.createElement('span');
        c.className = 'c';
        c.textContent = ch;
        w.appendChild(c);
        out.push(c);
      });
    } else {
      w.textContent = word;
      out.push(w);
    }
    el.appendChild(w);
    if (i < all.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return out;
}

/* ---------- Nav ---------- */
const navLinks = $('#nav-links');
const navToggle = $('.nav-toggle');
function closeMenu() {
  navLinks.classList.remove('is-open');
  navToggle.setAttribute('aria-expanded', 'false');
}
navToggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('is-open');
  navToggle.setAttribute('aria-expanded', String(open));
});

/* ---------- Formation state, shared by scroll and WebGL ---------- */
const story = { a: 0, b: 0, t: 0 };
const segments = [];
function segment(trigger, a, b, start, end) {
  const st = ScrollTrigger.create({ trigger, start, end, onUpdate: syncStory, onRefresh: syncStory });
  segments.push({ st, a, b });
}
function syncStory() {
  let current = segments[0];
  for (const s of segments) if (s.st.progress > 0) current = s;
  if (!current) return;
  story.a = current.a;
  story.b = current.b;
  story.t = current.st.progress;
}

/* ---------- 1. Hero ---------- */
const heroLines = $$('.hero-line').map((el) => ({ el, chars: split(el, 'chars') }));
const scatterChars = heroLines[1].chars;

if (!reduce) {
  // The one orchestrated load moment: the headline assembles, then the rest settles.
  const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
  intro
    .from(heroLines[0].chars, { yPercent: 110, opacity: 0, duration: 0.9, stagger: 0.025 })
    .from(scatterChars, {
      y: () => gsap.utils.random(-160, -60), rotation: () => gsap.utils.random(-50, 50),
      opacity: 0, duration: 1, stagger: { each: 0.03, from: 'random' }, ease: 'back.out(1.6)',
    }, 0.35)
    .from('.hero-lead, .hero-cta, .hero-cue', { opacity: 0, y: 16, duration: 0.7, stagger: 0.12 }, 1.1)
    .from('.nav', { yPercent: -140, duration: 0.8 }, 0.9);

  // Scroll breaks the headline apart while the grid shatters behind it.
  const breakTl = gsap.timeline({
    scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=110%', pin: true, scrub: 0.6 },
  });
  breakTl
    .to(scatterChars, {
      x: () => gsap.utils.random(-0.42, 0.42) * innerWidth,
      y: () => gsap.utils.random(-0.5, 0.35) * innerHeight,
      rotation: () => gsap.utils.random(-140, 140),
      scale: () => gsap.utils.random(0.5, 2.2),
      opacity: 0, ease: 'power2.in', stagger: { each: 0.012, from: 'center' },
    }, 0)
    .to(heroLines[0].el, { letterSpacing: '0.22em', opacity: 0, ease: 'power1.in' }, 0.05)
    .to('.hero-lead, .hero-cta, .hero-cue', { opacity: 0, y: -30, ease: 'power1.in' }, 0);
}
segment('.hero', 0, 1, 'top top', '+=110%');

/* ---------- 2. Manifesto: words ink in as you scroll ---------- */
const manifestoWords = split($('.manifesto-line'), 'words');
if (!reduce) {
  gsap.fromTo(manifestoWords, { opacity: 0.14 }, {
    opacity: 1, stagger: 0.08, ease: 'none',
    scrollTrigger: { trigger: '.manifesto-line', start: 'top 82%', end: 'bottom 45%', scrub: true },
  });
}

const film = $('[data-autoplay]');
if (film && !reduce) {
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) film.play().catch(() => {});
    else film.pause();
  }, { threshold: 0.25 }).observe(film);
} else if (film) {
  film.controls = true;
}

/* ---------- Parallax ---------- */
if (!reduce) {
  $$('[data-speed]').forEach((el) => {
    const d = parseFloat(el.dataset.speed) * 120;
    gsap.fromTo(el, { y: d }, {
      y: -d, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
  $$('[data-parallax-img]').forEach((img) => {
    gsap.fromTo(img, { yPercent: -18 }, {
      yPercent: 0, ease: 'none',
      scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
  $$('.service-num').forEach((n) => {
    gsap.fromTo(n, { yPercent: 30 }, {
      yPercent: -10, ease: 'none',
      scrollTrigger: { trigger: '.services', start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
}

/* ---------- 3. Logo marquee, pushed along by scroll speed ---------- */
const track = $('.marquee-track');
$$('li', track).forEach((li) => {
  const clone = li.cloneNode(true);
  clone.setAttribute('aria-hidden', 'true');
  track.appendChild(clone);
});
if (!reduce) {
  const loop = gsap.to(track, { xPercent: -50, duration: 32, ease: 'none', repeat: -1 });
  gsap.ticker.add(() => {
    const target = 1 + Math.min(Math.abs(velocity) * 0.12, 5);
    loop.timeScale(loop.timeScale() + (target - loop.timeScale()) * 0.1);
  });
}

/* ---------- 4. Services: vertical scroll drives a horizontal chapter ---------- */
const mm = gsap.matchMedia();
mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
  const tr = $('.services-track');
  const dist = () => Math.max(0, tr.scrollWidth - innerWidth);
  gsap.to(tr, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: {
      trigger: '.services', pin: '.services-pin', start: 'top top',
      end: () => '+=' + dist(), scrub: 0.5, invalidateOnRefresh: true,
    },
  });
});
segment('.services', 1, 2, 'top bottom', 'top top');

/* ---------- 5. Work: stats count up once they are on screen ---------- */
segment('.work', 2, 4, 'top bottom', 'top 20%');

function countUp(el) {
  const final = el.textContent.trim();
  const m = final.match(/^(\D*)([\d,]*\.?\d+)(.*)$/);
  if (!m) return;
  const [, pre, raw, post] = m;
  const value = parseFloat(raw.replace(/,/g, ''));
  const decimals = (raw.split('.')[1] || '').length;
  const grouped = raw.includes(',');
  const fmt = (v) => {
    const s = v.toFixed(decimals);
    return grouped ? Number(s).toLocaleString('en-US', { minimumFractionDigits: decimals }) : s;
  };
  el.setAttribute('aria-label', final);
  const o = { v: 0 };
  gsap.to(o, {
    v: value, duration: 1.6, ease: 'power2.out',
    onUpdate: () => { el.textContent = pre + fmt(o.v) + post; },
    onComplete: () => { el.textContent = final; },
  });
}
if (!reduce) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      countUp(entry.target);
      io.unobserve(entry.target);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => io.observe(el));
}

/* ---------- 6. Mirror Test: each lead word casts a reflection ---------- */
segment('.mirror', 4, 3, 'top bottom', 'top 20%');
const reflections = $$('.mirror-word').map((word) => {
  const r = document.createElement('span');
  r.className = 'mirror-reflect';
  r.setAttribute('aria-hidden', 'true');
  r.textContent = word.textContent;
  word.closest('.mirror-item').prepend(r);
  gsap.set(r, { scaleY: -1, y: () => word.offsetHeight * 0.86 });
  return r;
});
if (!reduce) {
  $$('.mirror-item').forEach((item) => {
    gsap.from($('.mirror-word', item), {
      xPercent: -8, opacity: 0.2, ease: 'none',
      scrollTrigger: { trigger: item, start: 'top 90%', end: 'top 45%', scrub: true },
    });
  });
  // The reflection ripples with scroll speed and settles when you stop.
  const skew = reflections.map((r) => gsap.quickTo(r, 'skewX', { duration: 0.5, ease: 'power3.out' }));
  gsap.ticker.add(() => {
    const v = gsap.utils.clamp(-28, 28, velocity * 0.9);
    skew.forEach((fn) => fn(v));
  });
}

/* ---------- 7. Stand apart ---------- */
const standChars = split($('.standout-title'), 'chars');
if (!reduce) {
  $$('.standout-rows p').forEach((row) => {
    const dir = Number(row.dataset.row);
    gsap.fromTo(row, { xPercent: dir * -6 }, {
      xPercent: dir * 10, ease: 'none',
      scrollTrigger: { trigger: '.standout', start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
  gsap.from(standChars, {
    yPercent: 120, rotation: 8, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.02,
    scrollTrigger: { trigger: '.standout-title', start: 'top 80%', once: true },
  });
}

/* ---------- 8. Awards tilt under the pointer ---------- */
if (finePointer && !reduce) {
  $$('.tilt').forEach((card) => {
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.4, ease: 'power2.out' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.4, ease: 'power2.out' });
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 9);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 9);
    });
    card.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}

/* ---------- 9. Quotes ---------- */
segment('.perspective', 3, 5, 'top bottom', 'top 20%');
const quotes = $$('.quote');
const quoteWords = quotes.map((q) => split($('[data-quote]', q), 'words'));
const quoteCount = $('[data-quote-count]');
let quoteIndex = 0;
function showQuote(next) {
  quoteIndex = (next + quotes.length) % quotes.length;
  quotes.forEach((q, i) => {
    q.hidden = i !== quoteIndex;
    q.classList.toggle('is-active', i === quoteIndex);
  });
  quoteCount.textContent = `${quoteIndex + 1} of ${quotes.length}`;
  if (!reduce) {
    gsap.from(quoteWords[quoteIndex], { yPercent: 60, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.025 });
    gsap.from($('figcaption', quotes[quoteIndex]), { opacity: 0, duration: 0.5, delay: 0.35 });
  }
}
$('[data-quote-prev]').addEventListener('click', () => showQuote(quoteIndex - 1));
$('[data-quote-next]').addEventListener('click', () => showQuote(quoteIndex + 1));
$('.quotes').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') showQuote(quoteIndex - 1);
  if (e.key === 'ArrowRight') showQuote(quoteIndex + 1);
});

/* ---------- Dialogs and forms ---------- */
const done = $('#dlg-done');
const doneCopy = {
  strategy: ['Thanks for reaching out!', 'We’ve received your details and will get back to you shortly.'],
  roles: ['Application received!', 'We’ll review your work and get back to you if it’s a fit.'],
};
function openDialog(d) {
  closeMenu();
  d.showModal();
  if (lenis) lenis.stop();
}
function closeDialog(d) { d.close(); }
$$('dialog').forEach((d) => {
  d.addEventListener('close', () => { if (lenis && !$('dialog[open]')) lenis.start(); });
  d.addEventListener('click', (e) => { if (e.target === d) closeDialog(d); });
});
$$('[data-open]').forEach((b) => b.addEventListener('click', () => openDialog($('#dlg-' + b.dataset.open))));
$$('[data-close]').forEach((b) => b.addEventListener('click', () => closeDialog(b.closest('dialog'))));

$$('form[data-form]').forEach((form) => {
  const error = $('.form-error', form);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fields = $$('input, textarea', form);
    fields.forEach((f) => f.classList.toggle('is-invalid', !f.checkValidity()));
    const bad = fields.find((f) => !f.checkValidity());
    if (bad) {
      const label = bad.closest('.field').querySelector('span').textContent.replace(/\s*\(required\)/, '');
      error.textContent = bad.validity.valueMissing
        ? `Add this to send: ${label}.`
        : `Check this field: ${label}.`;
      error.hidden = false;
      bad.focus();
      return;
    }
    error.hidden = true;
    // Local build: nothing is sent yet. Connect this to the live form handler before launch.
    const [h, p] = doneCopy[form.dataset.form];
    $('#dlg-done-h').textContent = h;
    $('#dlg-done-p').textContent = p;
    form.reset();
    closeDialog(form.closest('dialog'));
    openDialog(done);
  });
});

/* ---------- Liquid lens that follows the pointer ---------- */
if (finePointer && !reduce) {
  const lens = $('.lens');
  const lx = gsap.quickTo(lens, 'x', { duration: 0.35, ease: 'power3.out' });
  const ly = gsap.quickTo(lens, 'y', { duration: 0.35, ease: 'power3.out' });
  let shown = false;
  addEventListener('pointermove', (e) => {
    lx(e.clientX); ly(e.clientY);
    if (!shown) { shown = true; gsap.to(lens, { opacity: 1, duration: 0.4 }); }
    const over = e.target.closest?.('a, button, [data-lens], input, textarea');
    gsap.to(lens, { scale: over ? 0.45 : 1, duration: 0.3, overwrite: 'auto' });
  }, { passive: true });
  document.addEventListener('pointerleave', () => { shown = false; gsap.to(lens, { opacity: 0, duration: 0.3 }); });
}

/* ---------- WebGL: the slabs ---------- */
initScene().catch((err) => console.warn('WebGL scene unavailable, continuing without it.', err));

async function initScene() {
  const canvas = $('#scene');
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x191e32, 14, 46);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 6, 9);
  scene.add(key);

  // The slab is the B2B TECH block: a rectangle cut at 45 degrees.
  const COLS = 16, ROWS = 10, N = COLS * ROWS, RED = 4 * COLS + 10;
  const geo = new THREE.BoxGeometry(1.7, 0.95, 0.1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + p.getY(i));
  geo.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);

  // Seeded randomness so the composition is the same on every visit.
  let seed = 20261120;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R = Array.from({ length: N }, () => [rnd(), rnd(), rnd(), rnd(), rnd(), rnd()]);

  const slate = new THREE.Color(0x404658);
  const red = new THREE.Color(0xdd1e3f);
  const variants = [new THREE.Color(0x404658), new THREE.Color(0x9fa3ac), new THREE.Color(0x2b3147), new THREE.Color(0xb5b9c3)];
  const tint = R.map((r) => variants[r[5] < 0.55 ? 0 : r[5] < 0.75 ? 2 : r[5] < 0.92 ? 1 : 3]);

  const TAU = Math.PI * 2;
  const P = new THREE.Vector3(), E = new THREE.Euler();
  let travel = 0;

  // Six formations, one per chapter. Each writes a position and rotation for slab i.
  function formation(k, i, time) {
    const c = i % COLS, r = Math.floor(i / COLS), q = R[i];
    switch (k) {
      case 0: // the monotony: a perfect, identical grid
        P.set((c - 7.5) * 2.1, (r - 4.5) * 1.25, -2 + Math.sin(time * 0.8 + c * 0.45 + r * 0.3) * 0.12);
        E.set(0, 0, 0);
        break;
      case 1: { // the break: the grid shatters around a clear centre
        const ang = q[0] * TAU, rad = 7.5 + q[1] * 10;
        P.set(Math.cos(ang) * rad * 1.35, Math.sin(ang) * rad * 0.8 + Math.sin(time * 0.5 + q[2] * 9) * 0.3, -14 + q[2] * 15);
        E.set(q[3] * TAU + time * 0.08, q[4] * TAU + time * 0.06, q[0] * TAU);
        if (i === RED) { P.set(6.4, -2.6, 3.5); E.set(0.25, -0.5 + Math.sin(time * 0.6) * 0.1, Math.PI / 4); }
        break;
      }
      case 2: { // a single 45-degree current
        const u = ((i / N + time * 0.012) % 1 - 0.5) * 46;
        P.set(u + q[0] * 2, u * 0.5 + (q[1] - 0.5) * 7, -9 + q[2] * 7);
        E.set((q[3] - 0.5) * 0.5, (q[4] - 0.5) * 0.5, Math.PI / 4);
        if (i === RED) { P.set(-7.5, 3.4, 1.5); E.set(0.2, 0.3, Math.PI / 4); }
        break;
      }
      case 3: // a floor to be reflected in
        P.set((c - 7.5) * 2.5, -4.4 + Math.sin(time * 0.7 + c * 0.6 + r) * 0.08, 7 - r * 3.4);
        E.set(-Math.PI / 2, 0, 0);
        if (i === RED) { P.set(8.5, -2.2, -4); E.set(0, -0.5 + time * 0.15, 0); }
        break;
      case 4: { // a tunnel you travel through with the work
        const ang = (c / COLS) * TAU + r * 0.2;
        const depth = 45;
        const z = 6 - ((r * 4.5 + travel) % depth + depth) % depth;
        P.set(Math.cos(ang) * 13, Math.sin(ang) * 7.6, z);
        E.set(0, 0, ang + Math.PI / 2);
        if (i === RED) { P.set(0, -6.2, -6); E.set(-0.9, time * 0.2, Math.PI / 4); }
        break;
      }
      default: // order again, but with a point of view: every slab on the slant, red out front
        P.set((c - 7.5) * 2.3, (r - 4.5) * 1.5, -5 + ((c + r) % 2) * 1.4 + Math.sin(time * 0.6 + c * 0.5) * 0.15);
        E.set(0, 0, Math.PI / 4);
        if (i === RED) { P.set(7.2, 2.6, 2.5); E.set(0.15, -0.35, Math.PI / 4); }
    }
  }

  const cur = Array.from({ length: N }, () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), ready: false }));
  const pa = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const tiltQ = new THREE.Quaternion(), tiltE = new THREE.Euler();

  // Pointer, projected onto the z = 0 plane so slabs can react to it.
  const ndc = new THREE.Vector2(0, 0), world = new THREE.Vector3(99, 99, 0);
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  let pointerActive = false;
  if (finePointer && !reduce) {
    addEventListener('pointermove', (e) => {
      ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      pointerActive = true;
    }, { passive: true });
  }

  let camZ = 14;
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camZ = w / h < 0.8 ? 22 : w / h < 1.2 ? 17 : 14;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();
  camera.position.set(0, 0, camZ);

  let broken = 0;
  const ease = (t) => t * t * (3 - 2 * t);

  function frame(time) {
    travel = scrollY * 0.012;
    const t = ease(story.t);
    const brokenTarget = story.a === 0 ? t : 1;
    broken += (brokenTarget - broken) * 0.08;

    camera.position.x += (ndc.x * 0.9 - camera.position.x) * 0.04;
    camera.position.y += (ndc.y * 0.6 - camera.position.y) * 0.04;
    camera.position.z += (camZ - camera.position.z) * 0.1;
    camera.lookAt(0, 0, 0);
    if (pointerActive) {
      ray.setFromCamera(ndc, camera);
      ray.ray.intersectPlane(plane, world);
    }

    for (let i = 0; i < N; i++) {
      formation(story.a, i, time);
      pa.copy(P); qa.setFromEuler(E);
      formation(story.b, i, time);
      pa.lerp(P, t); qb.setFromEuler(E); qa.slerp(qb, t);

      // Slabs near the pointer lift toward you and tip over.
      const dx = pa.x - world.x, dy = pa.y - world.y;
      const push = pointerActive ? Math.max(0, 1 - Math.hypot(dx, dy) / 4.2) : 0;
      if (push > 0) {
        pa.z += push * 1.6;
        tiltE.set(-dy * push * 0.28, dx * push * 0.28, 0);
        qa.multiply(tiltQ.setFromEuler(tiltE));
      }

      const s = cur[i];
      if (!s.ready) { s.p.copy(pa); s.q.copy(qa); s.ready = true; }
      s.p.lerp(pa, 0.085);
      s.q.slerp(qa, 0.085);
      dummy.position.copy(s.p);
      dummy.quaternion.copy(s.q);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      col.copy(slate).lerp(i === RED ? red : tint[i], broken);
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
  }

  if (reduce) {
    // No motion: render a still, and re-render only when the chapter changes.
    const still = () => { for (let k = 0; k < 90; k++) frame(0); };
    still();
    addEventListener('scroll', () => requestAnimationFrame(still), { passive: true });
    addEventListener('resize', still);
  } else {
    gsap.ticker.add((time) => { if (!document.hidden) frame(time); });
  }
}

addEventListener('load', () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());
