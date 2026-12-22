'use strict';
(() => {
  const body = document.body;
  const calm = () => body.classList.contains('still');
  const brand = document.querySelector('.brand');
  const counter = document.createElement('span');
  counter.id = 'ghoul';
  counter.setAttribute('aria-hidden', 'true');
  brand.append(counter);

  // The opening subtracts seven once. Scrolling completes the sequence to 6.
  let seen = false;
  try {
    seen = sessionStorage.getItem('intro') === '1';
    sessionStorage.setItem('intro','1');
  } catch {}
  if (!seen && !calm() && !location.hash && scrollY < 10) {
    const intro = document.createElement('div');
    intro.id = 'intro';
    intro.setAttribute('aria-hidden', 'true');
    intro.innerHTML = '<div><span>1000 <i>− 7</i></span><b>993</b></div>';
    body.append(intro);
    function end() {
      intro.remove();
      window.removeEventListener('keydown', end);
      window.removeEventListener('scroll', end);
      document.removeEventListener('visibilitychange', end);
      clearTimeout(timer);
    }
    const timer = setTimeout(end, 1220);
    intro.addEventListener('pointerdown', end, {once:true});
    window.addEventListener('keydown', end, {once:true});
    window.addEventListener('scroll', end, {once:true, passive:true});
    document.addEventListener('visibilitychange', end, {once:true});
  }

  const tapes = [
    ['about','1000 − 7 ✦ ZXC ✦ CELESTYAL ✦ 993 ✦ '],
    ['love','FACEIT 8 ✦ AK-47 ✦ MIRAGE ✦ ']
  ].map(([id,text], index) => {
    const rail = document.createElement('div');
    rail.className = index ? 'tape dark' : 'tape';
    rail.setAttribute('aria-hidden','true');
    const strip = document.createElement('div');
    strip.textContent = text.repeat(10);
    rail.append(strip);
    document.getElementById(id).before(rail);
    return strip;
  });

  // One update per paint. Travel within a bounded range to prevent blank ends.
  let queued = 0, last = -1;
  function refresh() {
    queued = 0;
    const distance = document.documentElement.scrollHeight - innerHeight;
    const progress = Math.min(1,Math.max(0,scrollY) / Math.max(1,distance));
    const n = 1000 - 7*Math.round(progress*142);
    if (n !== last) { last = n; counter.textContent = String(n); }
    brand.classList.toggle('counting', scrollY > 200);
    const shift = calm() ? 0 : progress * Math.min(990, innerWidth*1.7);
    tapes[0].style.transform = 'translateX(' + -shift + 'px)';
    tapes[1].style.transform = 'translateX(' + (shift - Math.min(990,innerWidth*1.7)) + 'px)';
  }
  function queue() { if (!queued) queued = requestAnimationFrame(refresh); }
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue,{passive:true});
  new ResizeObserver(queue).observe(body);
  refresh();

  // motion.js owns entry animations. Do not mask focus or animate the same
  // transform twice. The 3D module already handles magnetic buttons.
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const cards = document.querySelectorAll('#emblem,#kiss,.jokes>div');
  function reset() {
    for (const card of cards) card.style.removeProperty('transform');
  }
  for (const card of cards) {
    card.addEventListener('pointermove', e => {
      if (calm() || !fine.matches || e.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX-r.left)/r.width-.5, y = (e.clientY-r.top)/r.height-.5;
      card.style.transform = 'perspective(1050px) rotateX(' + (-y*6) + 'deg) rotateY(' + (x*7) + 'deg)';
    },{passive:true});
    card.addEventListener('pointerleave', () => card.style.removeProperty('transform'));
  }
  fine.addEventListener('change',reset);
  new MutationObserver(() => {
    if (calm()) reset();
    queue();
  }).observe(body,{attributes:true,attributeFilter:['class']});
})();
