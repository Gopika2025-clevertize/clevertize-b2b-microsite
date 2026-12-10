/* Infosys case study: "Signal from noise".
   1. A WebGL particle field. Markers in the page name a shape; as the reader scrolls
      between two markers, the particles travel from one shape to the next.
   2. Kinetic type driven by the same scroll: hype breaks apart, value settles in.
   3. Small immersive touches: the field leans toward the pointer and parts around it,
      film stills tilt under the pointer. */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const motion = document.documentElement.classList.contains('motion');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp01 = (n) => Math.min(1, Math.max(0, n));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const mobile = () => innerWidth <= 900;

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

/* ---------- Splitting type ---------- */
function splitLetters(el) {
  if (!el.hasAttribute('aria-hidden')) el.setAttribute('aria-label', el.textContent.trim());
  const text = el.textContent;
  el.textContent = '';
  return [...text].map((ch) => {
    const s = document.createElement('span');
    s.className = 'c';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = ch;
    el.appendChild(s);
    return s;
  });
}
function splitWords(el) {
  const text = el.textContent.replace(/\s+/g, ' ').trim();
  el.textContent = '';
  const whole = document.createElement('span');
  whole.className = 'sr';
  whole.textContent = text;
  el.appendChild(whole);
  return text.split(' ').map((word, i, all) => {
    const w = document.createElement('span');
    w.className = 'w';
    w.setAttribute('aria-hidden', 'true');
    w.textContent = word;
    el.appendChild(w);
    if (i < all.length - 1) el.appendChild(document.createTextNode(' '));
    return w;
  });
}

const rnd = seeded(7);
const hypeLetters = splitLetters($('.kin-a')).map((el) => ({
  el, dx: (rnd() - 0.5) * 1.4, dy: (rnd() - 0.5) * 1.6, rot: (rnd() - 0.5) * 140,
  speed: 5 + rnd() * 9, phase: rnd() * 6.28,
}));
const valueLetters = splitLetters($('.kin-b')).map((el) => ({
  el, dx: (rnd() - 0.5) * 0.9, dy: (rnd() - 0.5) * 0.9 + 0.3,
}));
const whyLetters = splitLetters($('.why'));
const fwdLetters = splitLetters($('.fwd'));
const inked = $$('[data-ink]').map((el) => ({ el, words: splitWords(el) }));
// Roboto Slab is variable in weight only; width is carried by a horizontal stretch.
const vary = (el, g) => { el.style.fontVariationSettings = `"wght" ${g.toFixed(0)}`; };

// progress through a pinned chapter: 0 when it reaches the top, 1 when its pin lets go
function pinProgress(section) {
  const r = section.getBoundingClientRect();
  return clamp01(-r.top / Math.max(1, r.height - innerHeight));
}

function syncType(time) {
  const vw = innerWidth;
  const vh = innerHeight;

  // The noise: "Beyond hype." shivers in width, then breaks apart; "Realize value." settles in.
  const p = pinProgress($('#noise'));
  const shiver = motion ? 1 - smooth(0, 0.22, p) : 0;
  // hype is loud: heavy, restless letters that will not sit still
  hypeLetters.forEach((l, i) => {
    const q = easeInOut(clamp01((p - 0.04 - i * 0.012) / 0.34));
    const sx = 1 + 0.12 * Math.sin(time * l.speed * 0.001 + l.phase) * shiver;
    const g = 820 + 80 * Math.sin(time * l.speed * 0.0007 + l.phase * 2) * shiver;
    vary(l.el, g);
    l.el.style.transform = `translate(${(l.dx * q * vw).toFixed(1)}px, ${(l.dy * q * vh).toFixed(1)}px) rotate(${(l.rot * q).toFixed(1)}deg) scaleX(${sx.toFixed(3)})`;
    l.el.style.opacity = (1 - q).toFixed(3);
  });
  // value is quiet: letters arrive heavy and wide, then thin down to the brand's light slab
  valueLetters.forEach((l, i) => {
    const q = easeOut(clamp01((p - 0.36 - i * 0.02) / 0.3));
    vary(l.el, 900 - 700 * q);
    l.el.style.transform = `translate(${(l.dx * (1 - q) * vw).toFixed(1)}px, ${(l.dy * (1 - q) * vh).toFixed(1)}px) scaleX(${(1.5 - 0.5 * q).toFixed(3)})`;
    l.el.style.opacity = q.toFixed(3);
  });
  $('.cue').style.opacity = (1 - smooth(0, 0.08, p)).toFixed(3);
  // the lead steps aside while the letters fly, and returns under the settled line
  $('.hero-foot').style.opacity = Math.max(1 - smooth(0.02, 0.12, p), smooth(0.72, 0.86, p)).toFixed(3);

  // The brief: "Why attend?" stretches open and gains weight as it is read.
  const br = $('#brief').getBoundingClientRect();
  const pb = clamp01((vh * 0.95 - br.top) / (vh * 1.3));
  whyLetters.forEach((el, i) => {
    const q = easeInOut(clamp01(pb * 1.5 - i * 0.05));
    vary(el, 100 + 600 * q);
    el.style.transform = `scaleX(${(0.7 + 0.3 * q).toFixed(3)})`;
    el.style.transformOrigin = 'left';
  });

  // Words ink in as the reading line passes them.
  inked.forEach(({ el, words }) => {
    const r = el.getBoundingClientRect();
    const k = clamp01((vh * 0.82 - r.top) / (vh * 0.45));
    words.forEach((w, i) => { w.style.opacity = (0.2 + 0.8 * clamp01(k * (words.length + 3) - i)).toFixed(2); });
  });

  // Forward: the letters rush in from the left and widen as they arrive.
  const pf = pinProgress($('#forward'));
  fwdLetters.forEach((el, i) => {
    const q = easeOut(clamp01((pf * 1.6) - (fwdLetters.length - 1 - i) * 0.14));
    vary(el, 900 - 800 * q);
    el.style.transform = `translateX(${(-(1 - q) * (0.5 + i * 0.12) * vw).toFixed(1)}px) scaleX(${(0.45 + 0.55 * q).toFixed(3)})`;
    el.style.opacity = q.toFixed(3);
  });
  $('.fwd-line').style.opacity = smooth(0.55, 0.8, pf).toFixed(3);
}

// Which of a set of marks the reader is on. The switch lands halfway between two marks,
// the moment the particles are halfway from one shape to the next.
function markIndex(marks) {
  const line = innerHeight * 0.5;
  const tops = marks.map((m) => m.getBoundingClientRect().top);
  let n = 0;
  tops.forEach((t, i) => { if (t <= line) n = i; });
  if (n < tops.length - 1 && tops[n] <= line && (line - tops[n]) / Math.max(1, tops[n + 1] - tops[n]) > 0.55) n += 1;
  return n;
}
// scroll so the particles have just finished forming mark i
const scrollToMark = (marks, i) => {
  const gap = i > 0 ? marks[i].getBoundingClientRect().top - marks[i - 1].getBoundingClientRect().top : 0;
  const y = scrollY + marks[i].getBoundingClientRect().top - innerHeight * 0.5 - gap * 0.12;
  scrollTo({ top: y, behavior: motion ? "smooth" : "auto" });
};

/* ---------- Step card: scroll turns it, dots jump to a step ---------- */
const stepMarks = $$('#approach .mark[data-step]');
const slides = $$('.stepcard-slide');
const dots = $$('.stepcard-dot');
let step = 0;
function showStep(next) {
  if (next === step) return;
  const prev = slides[step];
  prev.classList.remove('is-active');
  prev.classList.add('is-leaving');
  setTimeout(() => prev.classList.remove('is-leaving'), motion ? 700 : 0);
  step = next;
  slides[step].classList.add('is-active');
  dots.forEach((d, i) => d.setAttribute('aria-current', String(i === step)));
}
dots.forEach((dot, i) => dot.addEventListener('click', () => scrollToMark(stepMarks, i)));
function syncSteps() { showStep(markIndex(stepMarks)); }

/* ---------- Films: one stage, scroll moves through the four settings ---------- */
const filmMarks = $$('#films .mark[data-film]');
const films = $$('.film');
const filmTabs = $$('.film-tab');
let film = 0;
function showFilm(next) {
  if (next === film) return;
  const prev = films[film];
  // a film that is already playing stays where it is: only stills take part in the swap
  prev.classList.remove('is-active');
  prev.classList.add('is-leaving');
  setTimeout(() => prev.classList.remove('is-leaving'), motion ? 750 : 0);
  film = next;
  films[film].classList.add('is-active');
  filmTabs.forEach((t, i) => t.setAttribute('aria-current', String(i === film)));
}
filmTabs.forEach((tab, i) => tab.addEventListener('click', () => scrollToMark(filmMarks, i)));
function syncFilms() {
  const line = innerHeight * 0.5;
  const tops = filmMarks.map((m) => m.getBoundingClientRect().top);
  showFilm(markIndex(filmMarks));
  // each tab's bar fills as you scroll toward the next setting
  const end = $('#films').getBoundingClientRect().bottom - innerHeight * 0.5;
  filmTabs.forEach((tab, i) => {
    const next = i < tops.length - 1 ? tops[i + 1] : end;
    const p = clamp01((line - tops[i]) / Math.max(1, next - tops[i]));
    tab.style.setProperty('--p', p.toFixed(3));
  });
}

/* ---------- Chapters rail ---------- */
const rail = $('.chapters');
const caseNav = $('.case-nav');
const railLinks = $$('.chapters a');
const railTargets = railLinks.map((a) => $(a.getAttribute('href')));
function syncRail() {
  let n = 0;
  railTargets.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * 0.5) n = i; });
  railLinks.forEach((a, i) => (i === n ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
  // the rail steps away once the story is over
  rail.classList.toggle('is-off', caseNav.getBoundingClientRect().top < innerHeight - 40);
}

/* ---------- Films: stills tilt under the pointer, click to play ---------- */
$$('.player img').forEach((img) => {
  const swap = () => { if (img.dataset.fallback) { img.src = img.dataset.fallback; delete img.dataset.fallback; } };
  img.addEventListener('error', swap);
  // YouTube answers a missing maxres thumbnail with a 120px grey tile instead of an error.
  img.addEventListener('load', () => { if (img.naturalWidth <= 120) swap(); });
  if (img.complete && img.naturalWidth > 0 && img.naturalWidth <= 120) swap();
});
if (motion && finePointer) {
  $$('.player').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      btn.classList.add('is-tilting');
      btn.style.setProperty('--rx', `${(-y * 9).toFixed(2)}deg`);
      btn.style.setProperty('--ry', `${(x * 13).toFixed(2)}deg`);
    });
    btn.addEventListener('pointerleave', () => {
      btn.classList.remove('is-tilting');
      btn.style.setProperty('--rx', '0deg');
      btn.style.setProperty('--ry', '0deg');
    });
  });
}
$$('.player[data-yt]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${btn.dataset.yt}?autoplay=1&rel=0`;
    frame.title = btn.getAttribute('aria-label').replace(/^Play film: /, '');
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    const holder = document.createElement('div');
    holder.className = 'player';
    holder.appendChild(frame);
    btn.replaceWith(holder);
    frame.focus();
  });
});

/* ---------- Pointer ---------- */
const pointer = { x: 0, y: 0, active: false };
addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = -((e.clientY / innerHeight) * 2 - 1);
  pointer.active = true;
}, { passive: true });
document.addEventListener('pointerleave', () => { pointer.active = false; });

/* ======================================================================
   The particle field
   ====================================================================== */
// The brand's own colours, read as ink on a white page.
const COLORS = {
  red: [0.867, 0.118, 0.247],
  navy: [0.098, 0.118, 0.196],
  steel: [0.541, 0.604, 0.722],
  mist: [0.753, 0.8, 0.878],
};
const PALETTE = {
  hype: [['red', 0.55], ['steel', 0.3], ['mist', 0.15]],
  burst: [['red', 0.45], ['navy', 0.35], ['steel', 0.2]],
  fwd: [['red', 0.6], ['navy', 0.4]],
  default: [['navy', 0.62], ['steel', 0.26], ['red', 0.12]],
};
// how much each shape keeps moving once formed: hype never settles
const AGITATION = { hype: 0.16, burst: 0.14, default: 0.03 };

function rotate(p, ax, ay) {
  let [x, y, z] = p;
  const cx = Math.cos(ax), sx = Math.sin(ax);
  [y, z] = [y * cx - z * sx, y * sx + z * cx];
  const cy = Math.cos(ay), sy = Math.sin(ay);
  [x, z] = [x * cy + z * sy, -x * sy + z * cy];
  return [x, y, z];
}

// Pixels of text drawn on a canvas become places a particle can land.
function textSampler(draw, w, h, worldW, depth) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  draw(ctx, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const hits = [];
  for (let i = 3; i < data.length; i += 4 * 2) if (data[i] > 140) hits.push((i - 3) / 4);
  const worldH = worldW * (h / w);
  return (r) => {
    if (!hits.length) return [(r() - 0.5) * worldW, (r() - 0.5) * worldH, 0];
    const k = hits[(r() * hits.length) | 0];
    const px = k % w, py = (k / w) | 0;
    return [(px / w - 0.5) * worldW + (r() - 0.5) * 0.02, -(py / h - 0.5) * worldH, (r() - 0.5) * depth];
  };
}

function buildShapes(N) {
  const r = seeded(42);
  const J = (s) => (r() - 0.5) * s;
  const seg = (a, b, j = 0.03) => () => {
    const t = r();
    return [lerp(a[0], b[0], t) + J(j), lerp(a[1], b[1], t) + J(j), lerp(a[2], b[2], t) + J(j)];
  };
  const sphere = (c, rad) => () => {
    const u = r() * 2 - 1, th = r() * 6.283, s = Math.sqrt(1 - u * u);
    return [c[0] + rad * s * Math.cos(th), c[1] + rad * u, c[2] + rad * s * Math.sin(th)];
  };
  // pick a segment in proportion to its length
  const segments = (list, j) => {
    const lens = list.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
    const total = lens.reduce((s, l) => s + l, 0);
    const fns = list.map(([a, b]) => seg(a, b, j));
    return () => {
      let k = r() * total, i = 0;
      while (k > lens[i] && i < lens.length - 1) { k -= lens[i]; i++; }
      return fns[i]();
    };
  };
  const make = (parts, post) => {
    const out = new Float32Array(N * 3);
    const total = parts.reduce((s, p) => s + p[0], 0);
    for (let i = 0; i < N; i++) {
      let k = r() * total, j = 0;
      while (k > parts[j][0] && j < parts.length - 1) { k -= parts[j][0]; j++; }
      let p = parts[j][1]();
      if (post) p = post(p);
      out[i * 3] = p[0]; out[i * 3 + 1] = p[1]; out[i * 3 + 2] = p[2];
    }
    return out;
  };

  // The noise: every AI buzzword at once, floating through a deep volume.
  const words = ['AI', 'GenAI', 'Agentic', 'LLM', 'Copilot', 'AGI', 'Hype', 'Disrupt', 'Transform', 'Next-gen',
    '10x', 'ROI?', 'Pilot', 'Scale', 'Prompt', 'Model', 'Autonomous', 'Synergy', 'AI-first', 'Reimagine'];
  const wordPts = textSampler((ctx, w, h) => {
    const wr = seeded(3);
    for (let i = 0; i < 26; i++) {
      const size = 60 + wr() * 130;
      ctx.font = `${wr() > 0.5 ? 800 : 500} ${size}px "Roboto Slab", Montserrat, sans-serif`;
      ctx.save();
      ctx.translate(wr() * w, wr() * h);
      ctx.rotate((wr() - 0.5) * 0.5);
      ctx.fillText(words[i % words.length], -size, 0);
      ctx.restore();
    }
  }, 2000, 1100, 17, 2.5);
  const hype = make([
    [0.78, () => wordPts(r)],
    [0.22, () => [J(24), J(14), J(10)]],
  ]);

  // The brief: a month already crowded with AI conferences.
  const cell = 0.8, gap = 0.14, step = cell + gap, cols = 7, rows = 5;
  const gw = cols * step - gap, gh = rows * step - gap;
  const booked = [], free = [];
  for (let i = 0; i < cols * rows; i++) (r() < 0.8 ? booked : free).push(i);
  const cellXY = (i) => [-gw / 2 + (i % cols) * step, gh / 2 - ((i / cols) | 0) * step];
  const calendar = make([
    [0.68, () => { const [x, y] = cellXY(booked[(r() * booked.length) | 0]); return [x + 0.06 + r() * (cell - 0.12), y - 0.06 - r() * (cell - 0.12), J(0.06)]; }],
    [0.14, () => {
      const [x, y] = cellXY(free[(r() * free.length) | 0]); const e = r() * 4, t = r() * cell;
      return e < 1 ? [x + t, y, 0] : e < 2 ? [x + t, y - cell, 0] : e < 3 ? [x, y - t, 0] : [x + cell, y - t, 0];
    }],
    [0.12, () => [J(gw), gh / 2 + 0.2 + r() * 0.34, J(0.06)]],
    [0.03, segments([[[-1.9, gh / 2 + 0.3, 0], [-1.9, gh / 2 + 0.9, 0]], [[1.9, gh / 2 + 0.3, 0], [1.9, gh / 2 + 0.9, 0]]], 0.06)],
    [0.03, () => [J(9), J(7), J(3)]],
  ], (p) => rotate(p, 0.12, -0.38));

  // Step 1: the looming question.
  const qPts = textSampler((ctx, w, h) => {
    ctx.font = '800 760px "Roboto Slab", Montserrat, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', w / 2, h * 0.54);
  }, 600, 820, 4.6, 0.8);
  const question = make([[0.94, () => qPts(r)], [0.06, () => [J(8), J(7), J(4)]]], (p) => rotate(p, 0, -0.2));

  // Golf: a green, a hole, the pin and its flag.
  const hole = [0.9, -1.2, 0.3];
  const golf = make([
    [0.55, () => {
      for (;;) {
        const a = r() * 6.283, d = Math.sqrt(r());
        const x = 3.3 * d * Math.cos(a), z = 2.3 * d * Math.sin(a);
        if (Math.hypot(x - hole[0], z - hole[2]) < 0.2) continue;
        return [x, -1.2 + 0.25 * (1 - d * d), z];
      }
    }],
    [0.08, () => { const a = r() * 6.283, d = 0.96 + r() * 0.04; return [3.3 * d * Math.cos(a), -1.2, 2.3 * d * Math.sin(a)]; }],
    [0.04, () => { const a = r() * 6.283; return [hole[0] + 0.2 * Math.cos(a), hole[1] + 0.02, hole[2] + 0.2 * Math.sin(a)]; }],
    [0.07, seg(hole, [hole[0], 2.4, hole[2]], 0.025)],
    [0.22, () => {
      let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const x = hole[0] + u * 1.5, y = 2.4 - u * 0.4 - v * 0.8;
      return [x, y, hole[2] + 0.12 * Math.sin(x * 3.2)];
    }],
    [0.04, sphere([-1.3, -1.02, 1.1], 0.12)],
  ], (p) => rotate(p, 0.42, -0.3));

  // Tennis: the court's lines, the net, a ball in flight.
  const L = 3.6, Wd = 1.65, Ws = 1.24, S = 1.95;
  const courtLines = segments([
    [[-L, 0, -Wd], [-L, 0, Wd]], [[L, 0, -Wd], [L, 0, Wd]],
    [[-L, 0, -Wd], [L, 0, -Wd]], [[-L, 0, Wd], [L, 0, Wd]],
    [[-L, 0, -Ws], [L, 0, -Ws]], [[-L, 0, Ws], [L, 0, Ws]],
    [[-S, 0, -Ws], [-S, 0, Ws]], [[S, 0, -Ws], [S, 0, Ws]],
    [[-S, 0, 0], [S, 0, 0]],
  ], 0.035);
  const tennis = make([
    [0.6, courtLines],
    [0.2, () => (r() < 0.55
      ? [J(0.02), Math.round(r() * 5) * 0.1, (r() - 0.5) * 3.7]
      : [J(0.02), r() * 0.5, Math.round((r() - 0.5) * 24) * 0.155])],
    [0.06, seg([0, 0.52, -1.85], [0, 0.52, 1.85], 0.03)],
    [0.03, segments([[[0, 0, -1.85], [0, 0.56, -1.85]], [[0, 0, 1.85], [0, 0.56, 1.85]]], 0.03)],
    [0.04, sphere([1.7, 1.0, 0.6], 0.11)],
    [0.07, () => { const t = r(); return [lerp(3.4, 1.7, t), 0.3 + Math.sin(t * 3.1) * 0.75 + t * 0.2, lerp(-0.6, 0.6, t)]; }],
  ], (p) => rotate(p, 0.8, -0.32));

  // Café: a cup on its saucer, steam rising.
  const cafe = make([
    [0.3, () => { const y = -0.8 + r() * 1.4, rad = 0.78 + 0.17 * ((y + 0.8) / 1.4), a = r() * 6.283; return [rad * Math.cos(a), y, rad * Math.sin(a)]; }],
    [0.1, () => { const a = r() * 6.283; return [0.95 * Math.cos(a), 0.6 + J(0.02), 0.95 * Math.sin(a)]; }],
    [0.07, () => { const a = r() * 6.283, d = Math.sqrt(r()) * 0.88; return [d * Math.cos(a), 0.5, d * Math.sin(a)]; }],
    [0.08, () => { const t = (r() - 0.5) * Math.PI; return [0.92 + 0.38 * Math.cos(t) + J(0.07), -0.1 + 0.38 * Math.sin(t) + J(0.07), J(0.07)]; }],
    [0.27, () => { const a = r() * 6.283, d = 0.9 + r() * 1.0; return [d * Math.cos(a), -0.86 + 0.08 * (d - 0.9) * (d - 0.9), d * Math.sin(a)]; }],
    [0.18, () => { const k = (r() * 3) | 0, y = 0.8 + r() * 1.9, x0 = (k - 1) * 0.36; return [x0 + 0.2 * Math.sin(y * 3.2 + k * 2), y, 0.1 * Math.cos(y * 2 + k)]; }],
  ], (p) => rotate(p, 0.32, 0));

  // Boardroom: the long table and the chairs around it.
  const chairs = [];
  [-1.9, -0.65, 0.65, 1.9].forEach((x) => { chairs.push({ c: [x, 1.55], back: [0, 1] }); chairs.push({ c: [x, -1.55], back: [0, -1] }); });
  chairs.push({ c: [3.25, 0], back: [1, 0] }, { c: [-3.25, 0], back: [-1, 0] });
  const boardroom = make([
    [0.3, () => [J(5.4), 0, J(2.1)]],
    [0.14, () => {
      const t = r() * 15, j = J(0.05);
      return t < 5.4 ? [-2.7 + t, j, 1.05] : t < 10.8 ? [-2.7 + t - 5.4, j, -1.05] : t < 12.9 ? [2.7, j, -1.05 + t - 10.8] : [-2.7, j, -1.05 + t - 12.9];
    }],
    [0.24, () => { const ch = chairs[(r() * chairs.length) | 0]; return [ch.c[0] + J(0.55), -0.32, ch.c[1] + J(0.55)]; }],
    [0.32, () => {
      const ch = chairs[(r() * chairs.length) | 0], y = -0.32 + r() * 0.9, s = J(0.55);
      return ch.back[0] ? [ch.c[0] + ch.back[0] * 0.3, y, ch.c[1] + s] : [ch.c[0] + s, y, ch.c[1] + ch.back[1] * 0.3];
    }],
  ], (p) => rotate(p, 0.62, 0.3));

  // Step 3: AI carries the craft. A small network, layer to layer.
  const layers = [[-2.7, 4], [-0.9, 7], [0.9, 7], [2.7, 3]];
  const nodes = layers.map(([x, n], li) => Array.from({ length: n }, (_, j) => [x, (j - (n - 1) / 2) * 0.72, li % 2 ? 0.45 : -0.45]));
  const lattice = make([
    [0.3, () => { const l = nodes[(r() * 4) | 0]; const n = l[(r() * l.length) | 0]; return sphere(n, 0.1)(); }],
    [0.7, () => {
      const li = (r() * 3) | 0, a = nodes[li][(r() * nodes[li].length) | 0], b = nodes[li + 1][(r() * nodes[li + 1].length) | 0];
      return seg(a, b, 0.015)();
    }],
  ], (p) => rotate(p, 0.1, 0.5));

  // Step 4 and the close: a film screen with its play mark.
  const sw = 6, sh = 3.375;
  const edge = (inset) => () => {
    const w = sw - inset * 2, h = sh - inset * 2, t = r() * 2 * (w + h);
    const p = t < w ? [-w / 2 + t, h / 2] : t < 2 * w ? [-w / 2 + t - w, -h / 2] : t < 2 * w + h ? [-w / 2, -h / 2 + t - 2 * w] : [w / 2, -h / 2 + t - 2 * w - h];
    return [p[0] + J(0.05), p[1] + J(0.05), J(0.05)];
  };
  const screen = make([
    [0.3, edge(0)], [0.12, edge(0.14)],
    [0.22, () => { let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } return [-0.55 + u * 1.3, 0.65 - u * 0.65 - v * 1.3, 0.05]; }],
    [0.18, () => [J(sw - 0.4), (Math.round(r() * 16) / 16 - 0.5) * (sh - 0.4), J(0.03)]],
    [0.18, () => { const a = r() * 6.283, d = 3.4 + r() * 1.6; return [Math.cos(a) * d * 1.1, Math.sin(a) * d * 0.62, J(0.6)]; }],
  ], (p) => rotate(p, 0, -0.22));

  // The room leaves inspired: everything flies outward.
  const burst = make([
    [0.78, () => { const p = sphere([0, 0, 0], 1)(); const d = 1.5 + 8 * Math.pow(r(), 0.6); return [p[0] * d * 1.4, p[1] * d * 0.8, p[2] * d]; }],
    [0.22, sphere([0, 0, 0], 0.9)],
  ]);

  // Forward: the AI Next FWD chevron, with the speed it was built with.
  const arm = (a, b, thick) => () => {
    const t = r(), nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny), o = J(thick);
    return [lerp(a[0], b[0], t) + (nx / nl) * o, lerp(a[1], b[1], t) + (ny / nl) * o, J(0.25)];
  };
  const fwd = make([
    [0.22, arm([-1.3, 2.3], [1.4, 0], 0.6)], [0.22, arm([1.4, 0], [-1.3, -2.3], 0.6)],
    [0.08, arm([-2.9, 1.7], [-0.9, 0], 0.3)], [0.08, arm([-0.9, 0], [-2.9, -1.7], 0.3)],
    [0.4, () => [-1.8 - 8.5 * Math.pow(r(), 1.7), (r() - 0.5) * (r() * 4.6 + 0.3), J(0.5)]],
  ], (p) => [p[0] + 1.2, p[1], p[2]]);

  return { hype, calendar, question, golf, tennis, cafe, boardroom, lattice, screen, burst, fwd };
}

function buildColors(N, name) {
  const r = seeded(name.length * 97 + 11);
  const pal = PALETTE[name] || PALETTE.default;
  const out = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    let k = r(), j = 0;
    while (k > pal[j][1] && j < pal.length - 1) { k -= pal[j][1]; j++; }
    const c = COLORS[pal[j][0]], b = 0.85 + r() * 0.2;
    out[i * 3] = Math.min(1, c[0] * b); out[i * 3 + 1] = Math.min(1, c[1] * b); out[i * 3 + 2] = Math.min(1, c[2] * b);
  }
  return out;
}

async function startField() {
  const canvas = $('#field');
  let THREE;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
  } catch { document.body.classList.add('no-field'); return null; }
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  } catch { document.body.classList.add('no-field'); return null; }

  try { await Promise.race([document.fonts.load('800 100px "Roboto Slab"'), new Promise((res) => setTimeout(res, 2500))]); } catch { /* sample with fallback font */ }

  const N = mobile() ? 4200 : 8500;
  const shapes = buildShapes(N);
  const colors = {};
  Object.keys(shapes).forEach((k) => { colors[k] = buildColors(N, k); });

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
  camera.position.z = 12;
  const visH = 2 * 12 * Math.tan((45 / 2) * Math.PI / 180);

  const pos = new Float32Array(shapes.hype);
  const vel = new Float32Array(N * 3);
  const col = new Float32Array(colors.hype);
  const size = new Float32Array(N);
  const delay = new Float32Array(N);
  const freq = new Float32Array(N);
  const phase = new Float32Array(N);
  const pr = seeded(5);
  for (let i = 0; i < N; i++) {
    size[i] = 0.5 + Math.pow(pr(), 2) * 1.6;
    delay[i] = pr();
    freq[i] = 0.3 + pr() * 0.9;
    phase[i] = pr() * 6.283;
  }
  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  const colAttr = new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('color', colAttr);
  geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.NormalBlending,
    uniforms: { uScale: { value: 1 }, uAlpha: { value: 1 } },
    vertexShader: `
      attribute float size; attribute vec3 color; varying vec3 vColor; uniform float uScale;
      void main() {
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * uScale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor; uniform float uAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(vColor, a * uAlpha * 0.9);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    mat.uniforms.uScale.value = 40 * dpr * Math.max(0.7, innerHeight / 900);
  }
  resize();
  addEventListener('resize', resize);

  const marks = $$('.mark').map((m) => ({ el: m, shape: m.dataset.shape, side: m.dataset.side || 'center', alpha: Number(m.dataset.alpha || 1) }));
  function layout(m) {
    const visW = visH * camera.aspect;
    if (mobile()) {
      const s = Math.min(1, Math.max(0.42, visW / 8));
      // side shapes drop into the open space under the words, smaller and quieter
      if (m.side === 'right') return { x: 0, y: -visH * 0.37, s: s * 0.5, a: m.alpha * 0.7 };
      return { x: 0, y: 0, s: m.shape === 'hype' ? 0.7 : s, a: m.alpha };
    }
    if (m.side === 'right') return { x: visW * 0.19, y: 0, s: Math.min(1.05, Math.max(0.55, (visW * 0.46) / 7.2)), a: m.alpha };
    return { x: 0, y: 0, s: m.shape === 'hype' ? 1 : Math.min(1.15, Math.max(0.6, visW / 11)), a: m.alpha };
  }

  // Where along the story are we: between which two marks, and how far.
  function storyState() {
    const c = innerHeight * 0.5;
    let i = 0;
    const tops = marks.map((m) => m.el.getBoundingClientRect().top);
    for (let k = 0; k < marks.length; k++) if (tops[k] <= c) i = k;
    if (i >= marks.length - 1 || tops[0] > c) return { a: marks[i], b: marks[i], t: 0 };
    const raw = (c - tops[i]) / Math.max(1, tops[i + 1] - tops[i]);
    return { a: marks[i], b: marks[i + 1], t: smooth(0.28, 0.82, raw) };
  }

  const look = { x: 0, y: 0 };
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(2.5, Math.max(0, (now - last) / 16.67));
    last = Math.max(last, now);
    const time = now * 0.001;
    const { a, b, t } = storyState();
    const la = layout(a), lb = layout(b);
    const A = shapes[a.shape], B = shapes[b.shape];
    const CA = colors[a.shape], CB = colors[b.shape];
    const ox = lerp(la.x, lb.x, t), oy = lerp(la.y, lb.y, t), sc = lerp(la.s, lb.s, t);
    const agA = AGITATION[a.shape] ?? AGITATION.default, agB = AGITATION[b.shape] ?? AGITATION.default;
    const ag = motion ? lerp(agA, agB, t) : 0;
    mat.uniforms.uAlpha.value = lerp(la.a, lb.a, t);

    // pointer in the field's plane
    const visW = visH * camera.aspect;
    const mx = pointer.x * visW * 0.5, my = pointer.y * visH * 0.5;
    const repel = motion && finePointer && pointer.active;
    const R = 1.5, R2 = R * R;
    const k = 0.05 * dt, damp = Math.pow(0.8, dt);

    for (let i = 0; i < N; i++) {
      const i3 = i * 3;
      const ti = smooth(0, 1, t * 1.4 - delay[i] * 0.4);
      const f = freq[i], ph = phase[i];
      const tx = lerp(A[i3], B[i3], ti) * sc + ox + Math.sin(time * f + ph) * ag;
      const ty = lerp(A[i3 + 1], B[i3 + 1], ti) * sc + oy + Math.sin(time * f * 1.3 + ph * 2) * ag;
      const tz = lerp(A[i3 + 2], B[i3 + 2], ti) * sc + Math.cos(time * f * 0.9 + ph) * ag;
      let vx = vel[i3] + (tx - pos[i3]) * k;
      let vy = vel[i3 + 1] + (ty - pos[i3 + 1]) * k;
      const vz = vel[i3 + 2] + (tz - pos[i3 + 2]) * k;
      if (repel) {
        const dx = pos[i3] - mx, dy = pos[i3 + 1] - my, d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 1e-4) {
          const d = Math.sqrt(d2), push = (1 - d / R) * 0.09 * dt;
          vx += (dx / d) * push; vy += (dy / d) * push;
        }
      }
      vel[i3] = vx * damp; vel[i3 + 1] = vy * damp; vel[i3 + 2] = vz * damp;
      pos[i3] += vel[i3] * dt; pos[i3 + 1] += vel[i3 + 1] * dt; pos[i3 + 2] += vel[i3 + 2] * dt;
      col[i3] = lerp(CA[i3], CB[i3], ti);
      col[i3 + 1] = lerp(CA[i3 + 1], CB[i3 + 1], ti);
      col[i3 + 2] = lerp(CA[i3 + 2], CB[i3 + 2], ti);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;

    // the field leans toward the pointer and turns slowly, so its depth reads
    const tx = motion ? pointer.x * 0.2 + Math.sin(time * 0.15) * 0.1 : 0;
    const ty = motion ? -pointer.y * 0.1 : 0;
    look.x += (tx - look.x) * 0.04 * dt;
    look.y += (ty - look.y) * 0.04 * dt;
    points.rotation.y = look.x;
    points.rotation.x = look.y;

    renderer.render(scene, camera);
  }
  return frame;
}

/* ---------- One loop for everything ---------- */
let field = null;
function loop(now) {
  syncType(now);
  syncSteps();
  syncFilms();
  syncRail();
  if (field) field(now);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
startField().then((f) => { field = f; }).catch(() => document.body.classList.add('no-field'));
