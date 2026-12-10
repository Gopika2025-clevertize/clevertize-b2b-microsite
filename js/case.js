/* Case study, minimal: no libraries.
   A timeline that fills as you read, content that rises in once, and film players. */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- Nav menu ---------- */
const navLinks = $('#nav-links');
const navToggle = $('.nav-toggle');
navToggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('is-open');
  navToggle.setAttribute('aria-expanded', String(open));
});

/* ---------- Light motion: words, ink, drift (skipped entirely for reduced motion) ---------- */
const motion = document.documentElement.classList.contains('motion');
const clamp01 = (n) => Math.min(1, Math.max(0, n));
// The sentence stays whole for assistive tech; only the visual copy is cut into words.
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
    w.style.setProperty('--i', i);
    const inner = document.createElement('span');
    inner.textContent = word;
    w.appendChild(inner);
    el.appendChild(w);
    if (i < all.length - 1) el.appendChild(document.createTextNode(' '));
    return w;
  });
}
const inked = [];
const drifting = motion ? $$('[data-parallax]') : [];
if (motion) {
  $$('[data-words]').forEach(splitWords);
  $$('[data-ink]').forEach((el) => inked.push({ el, words: splitWords(el) }));
}
function syncMotion() {
  const vh = innerHeight;
  inked.forEach(({ el, words }) => {
    const p = clamp01((vh * 0.88 - el.getBoundingClientRect().top) / (vh * 0.5));
    words.forEach((w, i) => { w.style.opacity = (0.22 + 0.78 * clamp01(p * (words.length + 2) - i)).toFixed(2); });
  });
  drifting.forEach((img) => {
    const r = img.parentElement.getBoundingClientRect();
    const t = clamp01((vh - r.top) / (vh + r.height));
    img.style.transform = `translateY(${(-13.7 * t).toFixed(2)}%)`;
  });
}

/* ---------- Timeline: the line fills to the middle of the screen, the stage you are in is marked ---------- */
const walk = $('.walk');
const line = $('.walk-line');
const stages = $$('.stage');
let queued = false;
function syncTimeline() {
  queued = false;
  const mid = innerHeight * 0.5;
  const r = line.getBoundingClientRect();
  walk.style.setProperty('--p', Math.min(1, Math.max(0, (mid - r.top) / r.height)).toFixed(4));
  let current = 0;
  stages.forEach((s, i) => { if (s.getBoundingClientRect().top <= mid) current = i; });
  stages.forEach((s, i) => {
    s.classList.toggle('is-current', i === current);
    s.classList.toggle('is-past', i < current);
  });
  syncMotion();
}
function queueSync() {
  if (!queued) { queued = true; requestAnimationFrame(syncTimeline); }
}
addEventListener('scroll', queueSync, { passive: true });
addEventListener('resize', queueSync);
addEventListener('load', queueSync);
syncTimeline();

/* ---------- Reveal: each piece rises in once ---------- */
const reveals = $$('[data-reveal], [data-words], [data-draw]');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  // siblings arriving together follow one another by a beat
  $$('.case-hero, .steps, .films, .results').forEach((group) => {
    [...group.children].forEach((child, i) => child.style.setProperty('--d', `${(i % 3) * 110}ms`));
  });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('is-in'));
}

/* ---------- Step card: turns through the steps on its own while in view ---------- */
$$('[data-stepcard]').forEach((card) => {
  const slides = $$('.stepcard-slide', card);
  const dots = $$('.stepcard-dot', card);
  const live = $('.stepcard-slides', card);
  const DWELL = 3600;
  card.style.setProperty('--dwell', `${DWELL}ms`);
  let index = 0;
  let timer = 0;
  let started = 0;
  let remaining = DWELL;
  let inView = false;
  let held = false; // pointer over or focus inside

  function show(next) {
    if (next === index) return;
    const prev = slides[index];
    prev.classList.remove('is-active');
    prev.classList.add('is-leaving');
    setTimeout(() => prev.classList.remove('is-leaving'), motion ? 700 : 0);
    index = next;
    slides[index].classList.add('is-active');
    dots.forEach((d, i) => d.setAttribute('aria-current', String(i === index)));
    remaining = DWELL;
    restartTimerBar();
  }
  function restartTimerBar() {
    // re-run the CSS fill on the active dot
    card.classList.remove('is-playing');
    void card.offsetWidth;
    if (canPlay()) card.classList.add('is-playing');
  }
  const canPlay = () => motion && inView && !document.hidden;
  function tick() {
    clearTimeout(timer);
    if (!canPlay() || held) return;
    started = performance.now();
    timer = setTimeout(() => { show((index + 1) % slides.length); tick(); }, remaining);
  }
  function hold(on) {
    if (on === held) return;
    held = on;
    card.classList.toggle('is-paused', on);
    if (on) { clearTimeout(timer); remaining = Math.max(0, remaining - (performance.now() - started)); }
    else tick();
  }

  dots.forEach((dot, i) => dot.addEventListener('click', () => {
    live.setAttribute('aria-live', 'polite');
    show(i);
  }));
  card.addEventListener('pointerenter', () => hold(true));
  card.addEventListener('pointerleave', () => hold(false));
  card.addEventListener('focusin', () => hold(true));
  card.addEventListener('focusout', (e) => { if (!card.contains(e.relatedTarget)) hold(false); });
  document.addEventListener('visibilitychange', () => { remaining = DWELL; restartTimerBar(); tick(); });

  if (!motion) return; // reduced motion: no autoplay, the dots still turn the card
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      if (inView) { remaining = DWELL; restartTimerBar(); tick(); }
      else { clearTimeout(timer); card.classList.remove('is-playing'); }
    }, { threshold: 0.5 }).observe(card);
  } else { inView = true; restartTimerBar(); tick(); }
});

/* ---------- Film players: the thumbnail becomes the player on click ---------- */
$$('.player img').forEach((img) => {
  const swap = () => { if (img.dataset.fallback) { img.src = img.dataset.fallback; delete img.dataset.fallback; } };
  img.addEventListener('error', swap);
  // YouTube answers a missing maxres thumbnail with a 120px grey tile instead of an error.
  img.addEventListener('load', () => { if (img.naturalWidth <= 120) swap(); });
  if (img.complete && img.naturalWidth > 0 && img.naturalWidth <= 120) swap();
});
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
