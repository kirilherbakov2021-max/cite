'use strict';

const links = [...document.querySelectorAll('nav a')];
const sections = links.map(a => $(a.hash));
function trackScroll() {
  const end = document.documentElement.scrollHeight - innerHeight;
  const fraction = Math.min(1, Math.max(0, scrollY / Math.max(1, end)));
  $('#progress').style.transform = 'scaleX(' + fraction + ')';
  let active = -1;
  sections.forEach((section, i) => {
    if (section && section.getBoundingClientRect().top < innerHeight * 0.4) active = i;
  });
  if (fraction > 0.99) active = links.length - 1;
  links.forEach((a, i) => {
    if (i === active) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}
addEventListener('scroll', trackScroll, {passive: true});
addEventListener('resize', trackScroll, {passive: true});
document.fonts?.ready.then(trackScroll);

$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText('@Mdruk');
    toast('@Mdruk скопирован');
  } catch {
    const target = $('.links a[href$="Mdruk"] b') || $('.links a[href$="Mdruk"] div').lastChild;
    const range = document.createRange();
    range.selectNodeContents(target);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    toast('Скопируй выделенный ник');
  }
};

// Mouse-tracked radial spotlight sheen on surface cards (fine pointer only, zero layout reads in rAF)
if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
  document.querySelectorAll('[data-spotlight]').forEach(card => {
    card.addEventListener('pointermove', e => {
      if (document.body.classList.contains('still') || e.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--sx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--sy', (e.clientY - r.top) + 'px');
    }, {passive: true});
  });
}

// Decorative canvases share a clock and only paint while in view.
const wind = $('#wind'), stars = $('#stars');
let isZxc = document.body.classList.contains('zxc');
addEventListener('zxcchange', e => { isZxc = !!e.detail; if (visible.has(wind)) draw(wind); });

const petals = Array.from({length: 34}, () => ({
  x: Math.random(), y: Math.random(), size: 2.2 + Math.random() * 5.6,
  speed: 0.018 + Math.random() * 0.044, angle: Math.random() * 6.28
}));
const lights = Array.from({length: 120}, () => ({
  x: Math.random(), y: Math.random(), phase: Math.random() * 6.28
}));
const visible = new Set();
const scales = new Map();
let animation, last = 0, elapsed = 0, drift = 0, aim = 0;

function draw(canvas) {
  const g = canvas.getContext('2d');
  const scale = scales.get(canvas) || 1;
  const w = canvas.width / scale, h = canvas.height / scale;
  if (!w || !h) return;
  const t = elapsed;
  g.save();
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.clearRect(0, 0, w, h);
  if (canvas === wind) {
    const driftY = document.body.classList.contains('still') ? 0 : scrollY * 0.036;
    const petalColor = isZxc ? '#b77bff' : '#ff2a47';
    const limit = w < 700 ? 18 : 34;
    for (let i = 0; i < limit; i++) {
      const p = petals[i];
      const x = ((p.x + t * p.speed * 0.6) % 1) * w + Math.sin(t + p.angle) * 17 + drift * p.size;
      const y = ((p.y + t * p.speed) * h - driftY * p.size + h * 4) % h;
      const a = p.angle + t * (0.5 + p.speed * 8);
      g.save();
      g.globalAlpha = (0.18 + 0.55 * Math.abs(Math.cos(a))) * Math.min(1, y / 80, (h - y) / 90);
      g.translate(x, y);
      g.rotate(a);
      g.scale(p.size, p.size * Math.cos(a * 0.8));
      g.fillStyle = petalColor;
      g.beginPath();
      g.moveTo(-1, 0);
      g.quadraticCurveTo(-0.1, -0.8, 1, 0.25);
      g.quadraticCurveTo(0, 0.35, -1, 0);
      g.fill();
      g.restore();
    }
  } else {
    g.fillStyle = '#e9d5ff';
    for (const p of lights) {
      const r = 0.4 + 0.7 * (1 + Math.sin(p.phase + t * 0.85));
      g.globalAlpha = 0.36 * r;
      g.beginPath();
      g.arc(p.x * w, p.y * h, r, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}

function resizeSky() {
  const scale = Math.min(innerWidth < 800 ? 0.75 : 1.5, devicePixelRatio || 1);
  for (const c of [wind, stars]) {
    if (!visible.has(c)) continue;
    const cw = Math.max(1, c.clientWidth), ch = Math.max(1, c.clientHeight);
    c.width = Math.round(cw * scale);
    c.height = Math.round(ch * scale);
    scales.set(c, scale);
    draw(c);
  }
}
const sizeObserver = new ResizeObserver(resizeSky);
[wind, stars].forEach(c => sizeObserver.observe(c));

function paint(now) {
  if (now - last >= (innerWidth < 800 ? 48 : 30)) {
    elapsed += Math.min(80, now - last) / 1000;
    last = now;
    drift += (aim - drift) * 0.07;
    visible.forEach(draw);
  }
  animation = requestAnimationFrame(paint);
}
function schedule() {
  cancelAnimationFrame(animation);
  if (!document.hidden && visible.size && !document.body.classList.contains('still')) {
    animation = requestAnimationFrame(paint);
  }
}
const heroEl = $('.hero'), artEl = $('.hero .art'), maskEl = $('#mask');
heroEl.addEventListener('pointermove', e => {
  const nx = e.clientX / innerWidth - 0.5;
  const ny = e.clientY / innerHeight - 0.5;
  aim = 6 * nx;
  if (e.pointerType === 'mouse' && !document.body.classList.contains('still') &&
      (heroEl.classList.contains('original') || !maskEl.classList.contains('loaded'))) {
    artEl.style.setProperty('--hx', (-nx * 14).toFixed(1) + 'px');
    artEl.style.setProperty('--hy', (-ny * 10).toFixed(1) + 'px');
  }
}, {passive: true});
heroEl.addEventListener('pointerleave', () => {
  aim = 0;
  artEl.style.removeProperty('--hx');
  artEl.style.removeProperty('--hy');
});
const viewport = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) { visible.add(entry.target); resizeSky(); }
    else visible.delete(entry.target);
  }
  schedule();
});
[wind, stars].forEach(c => viewport.observe(c));
document.addEventListener('visibilitychange', schedule);

function motion() {
  const enabled = !reduced.matches && storage.get('motion') !== 'off';
  document.body.classList.toggle('still', !enabled);
  if (!enabled) {
    artEl.style.removeProperty('--hx');
    artEl.style.removeProperty('--hy');
    document.querySelectorAll('.arriving').forEach(el => el.classList.remove('arriving'));
    document.querySelectorAll('.click-wave,.floating-heart').forEach(el => el.remove());
  }
  $('#motion').disabled = reduced.matches;
  $('#motion').textContent = enabled ? 'Анимации · вкл' : 'Анимации · выкл';
  $('#motion').setAttribute('aria-pressed', String(enabled));
  spectrum();
  schedule();
}
$('#motion').onclick = () => {
  if (reduced.matches) return toast('Движение отключено в системе');
  storage.set('motion', document.body.classList.contains('still') ? 'on' : 'off');
  motion();
};
reduced.addEventListener('change', motion);
motion();

function pulse(el) {
  if (el && !document.body.classList.contains('still')) {
    el.animate([{opacity: 0.35, transform: 'translateY(5px)'}, {opacity: 1, transform: 'none'}], {duration: 240, easing: 'ease-out'});
  }
}
for (const [id, target] of [['drink', 'dose'], ['roll', 'reason'], ['answers', 'task']]) {
  $('#' + id).addEventListener('click', () => pulse($('#' + target)));
}

// One-shot smooth entrance observer — never re-hides elements or intercepts clicks.
const stillMode = () => document.body.classList.contains('still');
const enterTargets = document.querySelectorAll([
  '#emblem', '.bio>*', '#cs .sec-head', '.map', '.stats', '#stats', '.reaction', '#records',
  '#kiss', '#love .love-copy>*', '#memes .sec-head', '#memes .caption-title', '.jokes>div',
  '.links-intro>*', '.links a'
].join(','));

const counterFrames = new Map();
function finishCount(el) {
  if (!el) return;
  cancelAnimationFrame(counterFrames.get(el));
  el.textContent = el.dataset.count;
  counterFrames.delete(el);
}
function countUp(el, delay) {
  if (!el) return;
  if (counterFrames.has(el)) finishCount(el);
  const target = Number(el.dataset.count);
  const begin = performance.now() + delay;
  function tick(now) {
    const t = Math.max(0, (now - begin) / 900);
    if (!el.isConnected || t >= 1 || stillMode() || document.hidden) return finishCount(el);
    const value = String(Math.round(target * (1 - (1 - t) ** 3)));
    if (el.textContent !== value) el.textContent = value;
    counterFrames.set(el, requestAnimationFrame(tick));
  }
  tick(begin);
}

const arrivals = new IntersectionObserver(entries => {
  const rows = new Map();
  for (const entry of entries) {
    const el = entry.target;
    if (!entry.isIntersecting) continue;
    arrivals.unobserve(el);
    if (stillMode() || el.matches(':focus-within')) continue;
    const group = el.parentNode;
    const order = rows.get(group) || 0;
    rows.set(group, order + 1);
    const delay = Math.min(4, order) * 75;
    el.style.setProperty('--delay', delay + 'ms');
    el.classList.add('arriving');
    if (el.matches('.stats')) countUp(el.querySelector('.gun [data-count]'), delay + 60);
    if (el.matches('#stats')) el.querySelectorAll('[data-count]').forEach((counter, i) => countUp(counter, delay + 60 + i * 55));
  }
}, {rootMargin: '-24px 0px 0px 0px'});
enterTargets.forEach(el => arrivals.observe(el));

const dividers = new IntersectionObserver(entries => {
  for (const e of entries) if (e.target) e.target.classList.toggle('traced', e.isIntersecting);
});
sections.forEach(el => { if (el) dividers.observe(el); });

// Keep hero quote selectable and reserve final width from first paint.
const quote = $('#quote');
const words = quote.textContent;
quote.setAttribute('aria-hidden', 'true');
const spoken = document.createElement('span');
spoken.className = 'spoken';
spoken.textContent = words;
quote.before(spoken);
quote.replaceChildren(...Array.from(words, (letter, i) => {
  const char = document.createElement('span');
  char.textContent = letter;
  char.style.setProperty('--letter', i);
  return char;
}));

document.addEventListener('pointerdown', e => {
  if (stillMode() || e.button !== 0 || e.target.closest('input')) return;
  const action = e.target.closest('a,button,summary');
  if (!action && e.pointerType !== 'mouse') return;
  const ring = document.createElement('i');
  ring.setAttribute('aria-hidden', 'true');
  ring.className = 'click-wave';
  ring.style.left = e.clientX + 'px';
  ring.style.top = e.clientY + 'px';
  if (action) ring.classList.add('strong');
  (e.target.closest('dialog') || document.body).append(ring);
  ring.onanimationend = ring.onanimationcancel = () => ring.remove();
}, {passive: true});

for (let i = 0; i < 6; i++) {
  const petal = document.createElement('i');
  petal.className = 'love-spark';
  petal.setAttribute('aria-hidden', 'true');
  petal.textContent = i % 2 ? '♡' : '♥';
  petal.style.setProperty('--n', i);
  $('#kiss').append(petal);
}
