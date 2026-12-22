'use strict';
(() => {
  const hero = document.querySelector('.hero');
  const mask = document.getElementById('mask');
  const canvas = document.getElementById('kagune');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Silhouettes: root, the two handles of a cubic spine, tip, half-width.
  // Leave the eye, the title and the 3D mask inside the negative space.
  const cover = [
    [1.046,.56, 1.002,.14, .806,.032, .579,.206, 21],
    [1.048,.784, .890,.921, .748,.684, .554,.776, 17],
    [1.062,.744, .912,.442, .762,.839, .490,.624, 34],
    [1.048,.586, .992,.857, .823,.574, .687,.585, 22]
  ];
  const fox = [
    [1.045,.50, 1.034,.095, .825,.029, .635,.134, 15],
    [1.054,.76, .949,.891, .764,.812, .633,.791, 17],
    [1.045,.646, .893,.980, .709,.606, .496,.736, 33],
    [1.051,.34, .964,.47, 1.010,.677, .843,.739, 20]
  ];
  const portrait = [
    [-.12,.344, .135,.32, .03,.071, .434,.127, 13],
    [1.14,.229, .952,.325, .992,.484, .652,.510, 11],
    [1.138,.334, .821,.623, .539,.337, .151,.482, 22],
    [-.109,.332, .19,.306, .067,.166, .338,.208, 14]
  ];
  const portraitFox = [
    [-.14,.28, .105,.176, .08,.094, .346,.064, 9],
    [1.13,.24, .862,.254, 1.018,.414, .771,.470, 10],
    [1.116,.332, .87,.607, .615,.399, .225,.514, 17],
    [-.11,.282, .048,.302, .007,.430, .237,.437, 13]
  ];
  const red = ['#100408','#340311','#68011a','#a40522','#e50d34','#ff2a42','#ff827d','#ffe0c9'];
  const violet = ['#0e061e','#230939','#401076','#6a1ec2','#8f37fb','#c47aff','#f0a8ff','#fff0ff'];
  const body = document.body;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const sin = Math.sin;
  const count = 80;
  const X = new Float32Array(count + 1), Y = new Float32Array(count + 1);
  const NX = new Float32Array(count + 1), NY = new Float32Array(count + 1);
  const arms = cover.map((_, i) => ({
    x:0, y:0, vx:0, vy:0, frequency: [6.8, 8.3, 10.8, 9.2][i],
    shape: new Float32Array(9)
  }));
  const opacity = [.76,.83,1,.94];
  const content = hero.querySelector('.hero-content');
  const base = hero.querySelector('.base');
  let w, h, field, scale, mobile, shapes, palette = red;
  let elapsed = 0, last = 0, raf = 0, active = false;
  let pointerX = 0, pointerY = 0, depth = 0, first = true;
  let aiming = false, focus = 0;

  // A critically damped second-order response. Closed form, in seconds.
  // The root never follows the mouse and the bend leads the tip.
  function follow(arm, dt) {
    const k = arm.frequency;
    const ease = Math.exp(-k * dt);
    const x = arm.x - pointerX, y = arm.y - pointerY;
    const ax = arm.vx + k * x, ay = arm.vy + k * y;
    arm.x = pointerX + (x + dt * ax) * ease;
    arm.y = pointerY + (y + dt * ay) * ease;
    arm.vx = (arm.vx - k * dt * ax) * ease;
    arm.vy = (arm.vy - k * dt * ay) * ease;
  }

  function measure() {
    w = hero.clientWidth;
    h = hero.clientHeight;
    if (!w || !h) return;
    const narrow = window.innerWidth <= 760;
    if (mobile !== narrow) first = true;
    mobile = narrow;
    const high = mobile ? 2 : 1.55;
    const dpr = Math.min(devicePixelRatio || 1, high, Math.sqrt(2300000 / (w*h)));
    const width = Math.round(w * dpr), height = Math.round(h * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(width/w, 0, 0, height/h, 0, 0);
    // Keep portrait arcs in the art, including on short phones and rotations.
    field = mobile
      ? Math.min(h, Math.max(310, content.offsetTop - 14) / .56)
      : Math.min(h, (base.offsetTop - 12) / .835);
    scale = mobile ? clamp(w/428,.78,1.28) : clamp(Math.min(w/1340,h/790), .66,1.52);
    sync();
  }

  function spine(arm, index, dt) {
    const a = arm.shape;
    const target = shapes[index];
    const blend = first ? 1 : -Math.expm1(-6.3 * dt);
    for (let j = 0; j < 9; j++) a[j] += (target[j]-a[j])*blend;
    follow(arm, dt);
    const phase = elapsed * (.63 + index * .054) + index * 1.82;
    const dx = (mobile ? .065 : .105) * w;
    const dy = (mobile ? .052 : .093) * field;
    // Rotate about the shoulder, then close the curve toward the pointer.
    const leadX = arm.x + arm.vx * .056, leadY = arm.y + arm.vy * .056;
    const radius = scale * a[8];
    const x0 = a[0]*w, y0 = a[1]*field;
    const x1 = a[2]*w + dx*(.12*leadX + .063*sin(phase));
    const y1 = a[3]*field + dy*(.21*leadY + .092*sin(phase+1.6));
    const x2 = a[4]*w + dx*(.57*leadX + .107*sin(phase-.54));
    const y2 = a[5]*field + dy*(.52*leadY + .15*sin(phase+.75));
    const travel = index === 1 ? .57 : 1;
    const x3 = a[6]*w + dx*(travel*arm.x + .21*sin(phase-.97) - .18*focus);
    const y3 = a[7]*field + dy*((index ? .81*travel : .51)*arm.y + .22*sin(phase+.16));
    // Continuous analytic tangent. Each plate stays locked to its place on the spine.
    for (let j = 0; j <= count; j++) {
      const t = j / count, u = 1-t, uu = u*u, tt = t*t;
      X[j] = uu*u*x0 + 3*uu*t*x1 + 3*tt*u*x2 + tt*t*x3;
      Y[j] = uu*u*y0 + 3*uu*t*y1 + 3*tt*u*y2 + tt*t*y3;
      const tx = uu*(x1-x0) + 2*u*t*(x2-x1) + tt*(x3-x2);
      const ty = uu*(y1-y0) + 2*u*t*(y2-y1) + tt*(y3-y2);
      const r = radius * u * (1 + t * .57) * (1 + .032*sin(phase - 5*t));
      const size = r / Math.max(1, Math.sqrt(tx*tx + ty*ty));
      NX[j] = -ty * size;
      NY[j] = tx * size;
    }
  }

  function vertex(j, side) {
    ctx.lineTo(X[j] + NX[j]*side, Y[j] + NY[j]*side);
  }
  function fill(color, alpha = 1) {
    ctx.fillStyle = color;
    ctx.globalAlpha = depth * alpha;
    ctx.fill();
  }
  function ribbon(left, right, color, opacity = 1, start = 0, end = count) {
    ctx.beginPath();
    for (let j = start; j <= end; j++) vertex(j, left);
    for (let j = end; j >= start; j--) vertex(j, right);
    fill(color, opacity);
  }

  // Overlapping beveled scales with dark undercuts and a serrated outer edge.
  function plates(side, stride) {
    const p = palette;
    const light = side === 1;
    const begin = light ? 1 : 4;
    for (let j = begin; j <= 65; j += stride) {
      const end = j + stride;
      const barb = light && j % (stride*2) === 1;
      const flare = (1.13 + .15*sin(j*2.7) + (barb ? .43 : 0)) * side;
      ctx.beginPath();
      vertex(j, .12*side);
      vertex(j+2, .79*side);
      vertex(j+3, .98*side);
      vertex(end+2, flare);
      vertex(end, .61*side);
      vertex(end+1, .32*side);
      fill(p[0]);
      ctx.beginPath();
      vertex(j, .14*side);
      vertex(j+2, .81*side);
      vertex(j+3, .97*side);
      vertex(end+2, flare);
      vertex(end-1, .63*side);
      fill(p[light ? 4 : 3], .93);
      ctx.beginPath();
      vertex(j+1,.32*side);
      vertex(j+3,.83*side);
      vertex(end+2,flare);
      vertex(end-1,.73*side);
      fill(p[light ? 2 : 1]);
      ctx.beginPath();
      vertex(j,.12*side);
      vertex(j+2,.84*side);
      vertex(j+3,.99*side);
      vertex(end+2,flare);
      vertex(j+3,.91*side);
      vertex(j+2,.69*side);
      fill(p[light ? 6 : 5], .91);
      ctx.beginPath();
      vertex(j+2,.79*side);
      vertex(end,.72*side);
      vertex(j+3,.66*side);
      fill(p[5],.56);
      // A hard, asymmetrical facet picks up the key light.
      ctx.beginPath();
      vertex(j+2,.85*side);
      vertex(j+3,.97*side);
      vertex(end+1,flare*.956);
      vertex(j+3,.89*side);
      fill(p[light ? 7 : 6],.55 + .26*sin(j*.47));
    }
  }

  function render(i) {
    const p = palette;
    depth = opacity[i];
    // Tapered penumbra, lacquer, longitudinal fibres and the sharp distal blade.
    ribbon(-1.72,1.72,p[3],.09);
    ribbon(-1.29,1.29,p[4],.15);
    ribbon(-1,1,p[0]);
    ribbon(-.94,.97,p[2]);
    ribbon(-.86,.68,p[1]);
    ribbon(-.52,.38,p[3]);
    ribbon(.48,.62,p[4],.67);
    ribbon(-.34,.27,p[0]);
    plates(-1, i < 2 ? 8 : 6);
    plates(1, i < 2 ? 8 : 6);
    ribbon(.85,1.02,p[5],1,66);
    ribbon(-.84,-1,p[4],1,66);
    ribbon(-.245,.16,p[4]);
    ribbon(-.265,-.232,p[6],.74);
    ribbon(-.105,.075,p[5]);
    ribbon(.16,.27,p[6],.72);
    ribbon(-.55,-.49,p[5],.7);
    ribbon(-.04,.024,p[7],.78);
    ribbon(.60,.74,p[5],.85,67);
    ribbon(-.67,-.52,p[6],.6,69);
    // A narrow travelling reflection. No per-frame blur or gradients.
    const center = ((elapsed*.20 + i*.27) % 1) * 112 - 16;
    if (center > -12 && center < count+12) {
      const start = Math.max(0,Math.ceil(center-12)), end = Math.min(count,Math.floor(center+12));
      ctx.beginPath();
      for (let k=start;k<=end;k++) vertex(k,.15 + .32*(1-Math.abs(center-k)/12));
      for (let k=end;k>=start;k--) vertex(k,.13);
      fill(p[6],.75);
      ctx.beginPath();
      for (let k=start;k<=end;k++) {
        const d = (k-center)/12;
        vertex(k,.15 + .105*(1-d*d));
      }
      for (let k=end;k>=start;k--) vertex(k,.145);
      fill(p[7],.83);
    }
  }

  function frame(now) {
    const dt = last ? Math.min(.055, (now-last)*.001) : 0;
    last = now;
    elapsed += dt;
    focus += (Number(aiming)-focus) * -Math.expm1(-5*dt);
    ctx.clearRect(0,0,w,h);
    for (let i=0;i<arms.length;i++) {
      spine(arms[i], i, dt);
      render(i);
    }
    first = false;
    raf = requestAnimationFrame(frame);
  }

  function sync() {
    const three = mask.classList.contains('loaded') && !hero.classList.contains('original');
    shapes = mobile ? (three ? portraitFox : portrait) : (three ? fox : cover);
    palette = body.classList.contains('zxc') ? violet : red;
    const run = active && !document.hidden && !reduced.matches && !body.classList.contains('still') && w && h;
    if (run && !raf) raf = requestAnimationFrame(frame);
    if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = last = 0;
      release();
    }
  }
  function release() { aiming = false; pointerX = pointerY = 0; }
  hero.addEventListener('pointermove', e => {
    if (!raf || !e.isPrimary) return;
    const r = hero.getBoundingClientRect();
    pointerX = clamp((e.clientX-r.left)/w*2-1,-1,1);
    pointerY = clamp((e.clientY-r.top)/field*2-1,-1,1);
    aiming = true;
  }, {passive:true});
  hero.addEventListener('pointerleave', release);
  hero.addEventListener('pointercancel', release);
  hero.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') release(); });
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  const changes = new MutationObserver(sync);
  for (const el of [body, hero, mask]) changes.observe(el,{attributes:true,attributeFilter:['class']});
  const size = new ResizeObserver(measure);
  size.observe(hero);
  size.observe(content);
  window.addEventListener('resize',measure,{passive:true});
  new IntersectionObserver(([entry]) => { active = entry.isIntersecting; sync(); }).observe(hero);
  measure();
})();
