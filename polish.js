'use strict';
(() => {
  const calm = () => document.body.classList.contains('still') || matchMedia('(prefers-reduced-motion:reduce)').matches;
  function slash(big) {
    if (calm()) return;
    document.querySelector('.slash')?.remove();
    const el = document.createElement('div');
    el.className = big ? 'slash big' : 'slash';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<i></i><i></i>';
    document.body.append(el);
    setTimeout(() => el.remove(), 800);
  }
  const title = document.querySelector('h1');
  function glitch() {
    if (calm()) return;
    title.classList.remove('glitch');
    void title.offsetWidth;
    title.classList.add('glitch');
  }
  title.addEventListener('click', glitch);
  title.addEventListener('animationend', e => { if (e.animationName === 'glitch') title.classList.remove('glitch'); });
  document.querySelectorAll('nav a, .actions a[href^="#"]').forEach(a => a.addEventListener('click', () => slash()));
  addEventListener('zxcchange', () => { slash(true); glitch(); });
})();
