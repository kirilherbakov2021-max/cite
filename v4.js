'use strict';
(() => {
  const q = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
  const body = document.body;
  const calm = () => body.classList.contains('still') || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const add = (parent, tag, id, html = '') => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; e.setAttribute('aria-hidden', 'true'); parent.append(e); return e; };

  /* интро 1000-7: один раз за вкладку */
  let seen; try { seen = sessionStorage.getItem('intro'); sessionStorage.setItem('intro', '1'); } catch {}
  if (!seen && !calm()) {
    const intro = add(body, 'div', 'intro', '1000');
    let n = 1000, done = false;
    const end = () => { if (done) return; done = true; clearInterval(timer); intro.classList.add('out'); setTimeout(() => intro.remove(), 850); };
    const timer = setInterval(() => { n = Math.max(6, n - 49); intro.textContent = n; if (n === 6) end(); }, 55);
    intro.onclick = end;
  }

  const hero = q('.hero');
  const kanji = add(hero, 'div', 'kanji-v', '金木研・喰種'); kanji.className = 'kanji';

  /* ленты между разделами */
  const tapes = [['#about', '1000 − 7 ✦ ZXC ✦ CELESTYAL ✦ 993 ✦ ', ''], ['#love', 'FACEIT 8 ✦ AK-47 ✦ MIRAGE ✦ ', 'dark']].map(([id, text, cls]) => {
    const t = document.createElement('div');
    t.className = 'tape ' + cls; t.setAttribute('aria-hidden', 'true');
    t.innerHTML = '<div>' + text.repeat(8) + '</div>';
    q(id).before(t);
    return t.firstChild;
  });

  /* счётчик и ленты от прокрутки */
  const ghoul = add(body, 'div', 'ghoul');
  function onScroll() {
    const p = Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    ghoul.textContent = 1000 - 7 * Math.round(p * 142); ghoul.style.visibility = scrollY > 300 ? 'visible' : 'hidden';
    if (!calm()) tapes.forEach((t, i) => t.style.transform = `translateX(${i ? -900 + scrollY * .3 : -scrollY * .3}px)`);
  }
  addEventListener('scroll', onScroll, {passive: true}); onScroll();

  /* появление блоков */
  const io = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), {threshold: .12});
  all('#about h2,.love-copy h2,.caption-title,#links h2,.match>div,.jokes>div,.links a,#emblem,#kiss').forEach((e, i) => {
    e.classList.add('rv'); e.style.transitionDelay = (i % 3) * 90 + 'ms'; io.observe(e);
    /* после появления убираем задержку, чтобы не тормозить ховер */
    e.addEventListener('transitionend', () => { if (e.classList.contains('on')) { e.classList.remove('rv', 'on'); e.style.transitionDelay = ''; } });
  });

  /* 3D-наклон и магнитные кнопки (только мышь) */
  if (matchMedia('(pointer:fine)').matches) {
    const follow = (el, fn) => {
      el.addEventListener('pointermove', e => { if (calm()) return; const r = el.getBoundingClientRect(); el.style.transform = fn((e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5); });
      el.addEventListener('pointerleave', () => el.style.transform = '');
    };
    all('#emblem,#kiss,.jokes>div').forEach(el => follow(el, (x, y) => `perspective(900px) rotateX(${-y * 9}deg) rotateY(${x * 9}deg)`));
    all('.btn').forEach(el => follow(el, (x, y) => `translate(${x * 14}px,${y * 10}px)`));
  }

  /* кагуне: четыре щупальца тянутся за курсором */
  const c = add(hero, 'canvas', 'kagune'), g = c.getContext('2d');
  let w = 0, h = 0, raf = 0, seenHero = true, mx = null, my = null;
  const arms = [0, 1, 2, 3].map(() => ({x: 0, y: 0}));
  function size() { w = c.width = hero.clientWidth; h = c.height = hero.clientHeight; }
  function frame(t) {
    t /= 1000; g.clearRect(0, 0, w, h);
    const color = body.classList.contains('zxc') ? '183,123,255' : '255,31,61';
    const bx = w * 1.02, by = h * .78;
    arms.forEach((a, i) => {
      const tx = mx ?? w * (.55 + .12 * Math.sin(t * .7 + i * 2)), ty = my ?? h * (.2 + i * .2 + .08 * Math.cos(t + i));
      a.x += (tx + Math.sin(t * 2 + i * 1.7) * 60 - a.x) * (.02 + i * .008);
      a.y += (ty + (i - 1.5) * 90 - a.y) * (.02 + i * .008);
      const cx = w * .82 + Math.sin(t + i) * 90, cy = h * (i * .34);
      let px = bx, py = by;
      for (let k = 1; k <= 26; k++) {
        const s = k / 26, u = 1 - s;
        const x = u * u * bx + 2 * u * s * cx + s * s * a.x + Math.sin(t * 3 - k * .4 + i) * 9 * s;
        const y = u * u * by + 2 * u * s * cy + s * s * a.y;
        g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.lineCap = 'butt';
        g.strokeStyle = `rgba(${color},${.16 + .2 * u})`; g.lineWidth = 30 * u + 3; g.stroke();
        g.strokeStyle = `rgba(${color},.85)`; g.lineCap = 'round'; g.lineWidth = 5 * u + .6; g.stroke();
        px = x; py = y;
      }
    });
    raf = requestAnimationFrame(frame);
  }
  function run() { cancelAnimationFrame(raf); if (seenHero && !document.hidden && !calm()) raf = requestAnimationFrame(frame); }
  hero.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
  hero.addEventListener('pointerleave', () => mx = my = null);
  new ResizeObserver(size).observe(hero);
  new IntersectionObserver(e => { seenHero = e[0].isIntersecting; run(); }).observe(hero);
  document.addEventListener('visibilitychange', run);
  new MutationObserver(run).observe(body, {attributes: true, attributeFilter: ['class']});
  size(); run();
})();
