import {animate} from 'framer-motion';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

const one = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const fine = matchMedia('(hover:hover) and (pointer:fine)');
const moving = () => !document.body.classList.contains('still');
const mask = one('#mask'), mode = one('#mode');
const video = one('#mist');
const visible = new Set(), mounts = new Map();
let capable, world, cover = false, animated;
let requested = false;
let economical = !!navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory < 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4);

function message(text) {
  const t = one('#toast');
  if (!t) return;
  t.textContent = text;
  setTimeout(() => { if (t.textContent === text) t.textContent = ''; }, 1800);
}

function probeWebGL() {
  if (capable !== undefined) return capable;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    capable = !!gl;
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext && /swiftshader|llvmpipe|software renderer/i.test(String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)))) {
        economical = true;
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    capable = false;
  }
  if (economical) document.documentElement.classList.add('economy');
  return capable;
}

function available() {
  const ok = probeWebGL();
  return ok && (!economical || requested);
}

function updateModeUI() {
  if (!mode) return;
  const loaded = mask.classList.contains('loaded');
  if (!moving() || capable === false) {
    mode.hidden = true;
    mode.disabled = false;
    return;
  }
  mode.hidden = !loaded && !economical && !requested;
  mode.disabled = !loaded && requested;
  mode.textContent = loaded ? (cover ? 'Маска / 3D' : 'Обложка / 2D') : (requested ? 'Загрузка…' : 'Включить 3D');
}

function sync() {
  probeWebGL();
  const enabled = moving() && !document.hidden;
  for (const host of all('[data-model]')) {
    const run = enabled && visible.has(host) && !(host === mask && cover);
    host.dataset.run = run ? 'yes' : 'no';
    host.dispatchEvent(new Event('run'));
    if (!run || mounts.has(host) || !available()) continue;
    mounts.set(host, 'pending');
    world ??= import(new URL('./world.js?v=11', import.meta.url).href);
    world.then(({mount}) => {
      if (!moving()) { mounts.delete(host); updateModeUI(); return; }
      const unmount = mount(host, () => {
        mounts.delete(host);
        if (host === mask) {
          requested = false;
          message('3D-режим недоступен на этом устройстве');
        }
        updateModeUI();
      });
      mounts.set(host, unmount);
    }).catch(() => {
      mounts.delete(host);
      host.classList.remove('loaded');
      if (host === mask) {
        requested = false;
        message('Не удалось загрузить 3D-сцену');
      }
      updateModeUI();
    });
  }

  if (enabled && visible.has(mask) && !cover && mask.classList.contains('loaded') && fine.matches && !economical) {
    if (!video.src) video.src = new URL('./mist.webm', import.meta.url).href;
    video.play().catch(() => {});
  } else {
    video?.pause();
  }
  updateModeUI();
}

const io = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) visible.add(entry.target);
    else visible.delete(entry.target);
  }
  sync();
});
for (const host of all('[data-model]')) {
  io.observe(host);
  new MutationObserver(sync).observe(host, {attributes: true, attributeFilter: ['class']});
}

mode.onclick = () => {
  if (!mask.classList.contains('loaded')) {
    if (!probeWebGL()) {
      message('WebGL недоступен');
      updateModeUI();
      return;
    }
    requested = true;
    sync();
    return;
  }
  cover = !cover;
  one('.hero').classList.toggle('original', cover);
  sync();
};
document.addEventListener('visibilitychange', sync);
addEventListener('resize', () => {
  if (!fine.matches || innerWidth <= 760) clearAiming();
  sync();
}, {passive: true});

let sequence, reticleFrame;
function clearAiming() {
  document.body.classList.remove('aiming');
  if (reticleFrame) {
    cancelAnimationFrame(reticleFrame);
    reticleFrame = 0;
  }
}

function bindAnimations() {
  sync();
  if (animated === moving()) return;
  animated = moving();
  sequence?.revert();
  if (!animated) {
    clearAiming();
    return;
  }
  sequence = gsap.context(() => {
    if (fine.matches && innerWidth > 760) {
      gsap.to('#showcase', {yPercent: 10, opacity: 0.18, ease: 'none', scrollTrigger: {trigger: '.hero', start: 'top top', end: 'bottom 18%', scrub: 0.4}});
      gsap.to('#wind', {yPercent: -13, ease: 'none', scrollTrigger: {trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true}});
    }
  });
}
new MutationObserver(bindAnimations).observe(document.body, {attributes: true, attributeFilter: ['class']});
bindAnimations();

// Custom desktop reticle — strictly suppressed on touch / mobile viewports
const reticle = one('#reticle');
let x = 0, y = 0, tx = 0, ty = 0;
function follow() {
  x += (tx - x) * 0.3;
  y += (ty - y) * 0.3;
  reticle.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
  reticleFrame = Math.abs(x - tx) + Math.abs(y - ty) > 0.1 ? requestAnimationFrame(follow) : 0;
}
document.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || !fine.matches || innerWidth <= 760 || !moving()) {
    clearAiming();
    return;
  }
  if (!document.body.classList.contains('aiming')) {
    x = e.clientX; y = e.clientY;
    document.body.classList.add('aiming');
  }
  tx = e.clientX; ty = e.clientY;
  reticle.classList.toggle('hot', !!e.target.closest('button,a,input,summary'));
  if (!reticleFrame) follow();
}, {passive: true});
document.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse') clearAiming();
}, {passive: true});
document.documentElement.addEventListener('pointerleave', clearAiming);
fine.addEventListener('change', () => { if (!fine.matches) clearAiming(); });

for (const button of all('.actions a,#copy,#letter,#roll,#drink,.brand')) {
  button.addEventListener('pointermove', e => {
    if (!moving() || !fine.matches || e.pointerType !== 'mouse') return;
    const r = button.getBoundingClientRect();
    button.style.translate = (e.clientX - r.left - r.width / 2) * 0.08 + 'px ' + (e.clientY - r.top - r.height / 2) * 0.16 + 'px';
  }, {passive: true});
  button.addEventListener('pointerleave', () => { button.style.translate = ''; });
}

for (const a of all('.links a')) {
  const s = a.querySelector('small');
  if (s) a.title = 'Открыть ' + s.textContent + ' ↗';
}

one('#terrain')?.addEventListener('round', () => {
  if (!moving() || document.hidden) return;
  const marker = one('[data-point="' + one('#terrain').dataset.site + '"]');
  marker?.animate([{boxShadow: '0 0 0 0 #ffcf9cdd'}, {boxShadow: '0 0 0 42px #ffcf9c00'}], {duration: 850});
  animate(one('#score'), {scale: [1, 1.06, 1]}, {duration: 0.48});
});

function glitch() {
  if (moving() && !document.hidden && visible.has(mask)) {
    const zxc = document.body.classList.contains('zxc');
    one('h1')?.animate([
      {textShadow: 'none'},
      {textShadow: zxc ? '-5px 0 #b77bff,4px 0 #54acff' : '-5px 0 #ff2a47,4px 0 #54acff', transform: 'skew(-7deg)'},
      {textShadow: 'none'}
    ], {duration: 200, easing: 'steps(3)'});
  }
  setTimeout(glitch, 12000 + Math.random() * 18000);
}
glitch();

let sound;
function chime() {
  if (!window.AudioContext || !Number(one('#volume')?.value)) return;
  sound ??= new AudioContext();
  sound.resume().catch(() => {});
  for (const [i, n] of [659, 988, 1318].entries()) {
    const at = sound.currentTime + i * 0.092;
    const gain = sound.createGain(), oscillator = sound.createOscillator();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.052 * Number(one('#volume').value), at + 0.024);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.55);
    oscillator.frequency.value = n;
    oscillator.connect(gain).connect(sound.destination);
    oscillator.start(at); oscillator.stop(at + 0.58);
  }
}

one('#kiss')?.addEventListener('click', () => {
  chime();
  if (!moving()) { message('Для Ангела ♡'); return; }
  for (let i = 0; i < 16; i++) {
    const el = document.createElement('span');
    el.className = 'floating-heart';
    el.setAttribute('aria-hidden', 'true');
    el.textContent = i % 3 ? '♥' : '♡';
    one('#kiss').append(el);
    const dx = Math.cos(i * 2.4) * (55 + Math.random() * 110);
    el.animate([
      {opacity: 0},
      {opacity: 1, offset: 0.21},
      {transform: 'translate(' + dx + 'px,-155px) rotate(' + dx / 3 + 'deg)', opacity: 0}
    ], {duration: 950 + Math.random() * 600, delay: i * 24}).onfinish = () => el.remove();
  }
});

let fill = 0;
one('#drink')?.addEventListener('click', () => {
  fill = fill % 4 + 1;
  one('#level i').style.transform = 'scaleX(' + fill / 4 + ')';
  message(fill === 4 ? 'Стакан полон · пора за водой' : fill * 25 + '% · налито');
});
