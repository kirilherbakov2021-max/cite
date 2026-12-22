'use strict';
// Each scene owns a local playhead. Only visible scenes request frames.
function scene(element, draw, fps, stillFrame = 0) {
  let visible = false, elapsed = 0, frame, last;
  const still = () => document.body.classList.contains('still');
  function paint(now) {
    if (now - last >= 1000 / fps - 1) {
      elapsed += Math.min(100, now - last) / 1000;
      last = now;
      draw(elapsed);
    }
    frame = requestAnimationFrame(paint);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = performance.now();
    draw(still() ? stillFrame : elapsed);
    if (visible && !document.hidden && !still()) frame = requestAnimationFrame(paint);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(element);
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(document.body, {attributes: true, attributeFilter: ['class']});
  return (time = 0) => { elapsed = time; sync(); };
}
const clamp01 = x => Math.min(1, Math.max(0, x));
function ease(t, a, b) {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}

// Pre-rendered offscreen glow sprites (no gradient allocation inside rAF).
function makeHaloSprite(hex) {
  const s = document.createElement('canvas');
  s.width = s.height = 48;
  const c = s.getContext('2d');
  const gr = c.createRadialGradient(24, 24, 1, 24, 24, 23);
  gr.addColorStop(0, hex);
  gr.addColorStop(1, hex + '00');
  c.fillStyle = gr;
  c.fillRect(0, 0, 48, 48);
  return s;
}

// Composite far arcs, Blender lettering and near arcs, in depth order.
function orbit() {
  const target = $('#emblem'), img = target.querySelector('img'), canvas = target.querySelector('canvas');
  const g = canvas.getContext('2d');
  const tau = Math.PI * 2;
  const halos = {
    '#bdccdb': makeHaloSprite('#bdccdb'),
    '#ab69ff': makeHaloSprite('#ab69ff'),
    '#ff2445': makeHaloSprite('#ff2445')
  };
  let speed = 1, phase = 0, last = 0;
  scene(target, t => {
    const dt = Math.max(0, t - last);
    last = t;
    speed += ((target.matches(':hover') ? 1.85 : 1) - speed) * Math.min(1, dt * 4);
    phase += dt * speed;
    g.clearRect(0, 0, 1000, 650);
    const purple = target.getAttribute('aria-pressed') === 'true';
    for (const front of [false, true]) {
      if (front) g.drawImage(img, 0, 0, 1000, 650);
      for (let j = 0; j < 3; j++) {
        const a = phase * (j === 1 ? -0.82 : 1 + j * 0.35) + j * 2;
        const r = [463, 405, 435][j], h = 84 + 32 * Math.sin(a * 0.52 + j);
        const color = j === 1 ? '#bdccdb' : purple ? '#ab69ff' : '#ff2445';
        g.save();
        g.translate(505, 321);
        g.rotate(-0.28 + 0.125 * Math.sin(a * 0.37) + j * 0.045);
        g.scale(1, h / r);
        g.beginPath();
        g.arc(0, 0, r, front ? 0 : Math.PI, front ? Math.PI : tau);
        g.restore();
        g.save();
        g.globalAlpha = front ? 1 : 0.56;
        g.lineWidth = j === 2 ? 1 : 4;
        g.strokeStyle = color;
        g.stroke();
        g.lineWidth = 1;
        g.strokeStyle = '#fff9';
        g.stroke();
        g.translate(505, 321);
        g.rotate(-0.28 + 0.125 * Math.sin(a * 0.37) + j * 0.045);
        for (let i = 0; i < 42; i++) {
          const u = a - i * 0.008 * (j === 1 ? -1 : 1);
          if ((Math.sin(u) > 0) !== front) continue;
          const px = Math.cos(u) * r, py = Math.sin(u) * h;
          g.globalAlpha = (1 - i / 42) ** 2;
          if (!i) g.drawImage(halos[color], px - 24, py - 24);
          g.beginPath();
          g.arc(px, py, i ? 3 : 7, 0, tau);
          g.fillStyle = i ? color : '#fff';
          g.fill();
        }
        g.restore();
      }
    }
  }, 40);
  target.classList.add('orbit-ready');
}
$('#emblem img').decode().then(orbit).catch(() => {});

// The photo supplies the silhouette, both metal lips and the dispenser.
// Only the printed wall rotates. Keep all source coordinates in its 313 × 740 grid.
function canRenderer(image, canvas) {
  const g = canvas.getContext('2d',{willReadFrequently:true});
  const left = 55, right = 247, top = 29, bottom = 455;
  const width = right - left, height = bottom - top;
  const radius = width/2, period = 1208, tau = Math.PI*2;
  const sheet = document.createElement('canvas');
  sheet.width = period;
  sheet.height = height;
  const ink = sheet.getContext('2d', {willReadFrequently:true});

  // Replace the broken alpha strip below the lip with the top of the cooler.
  // Leave the background outside the pedestal transparent in both themes.
  g.clearRect(0,0,canvas.width,canvas.height);
  g.drawImage(image, 0,520,313,220, 0,520,313,220);
  const ledge = g.createLinearGradient(10,0,301,0);
  for (const [pos,c] of [[0,'#e1e0e3'],[.18,'#f5f4f4'],[.53,'#dcdbe0'],[.94,'#faf9f9'],[1,'#c7c6ca']]) {
    ledge.addColorStop(pos,c);
  }
  g.fillStyle = ledge;
  g.fillRect(11,510,290,11);
  g.fillRect(298,520,2,6);
  g.beginPath();
  g.ellipse(156,510,145,16,0,0,tau);
  g.fill();
  g.fillStyle = '#aaa9b0';
  g.beginPath();
  g.ellipse(151,505,98,9,0,0,tau);
  g.fill();
  g.fillStyle = '#595960';
  g.beginPath();
  g.ellipse(151,503,86,8,0,0,tau);
  g.fill();
  g.drawImage(image,0,0,313,493,0,0,313,493);
  g.drawImage(image,74,493,153,5,74,493,153,5);
  const rim = g.createLinearGradient(0,498,0,507);
  rim.addColorStop(0,'#66666a');
  rim.addColorStop(.33,'#f9f8f6');
  rim.addColorStop(.61,'#bebdc1');
  rim.addColorStop(1,'#3b3a40');
  g.fillStyle = rim;
  g.beginPath();
  g.moveTo(74,497);
  g.quadraticCurveTo(150,501,228,497);
  g.lineTo(228,504);
  g.quadraticCurveTo(150,512,74,504);
  g.closePath();
  g.fill();

  // Put the wrap seam under the original front label. The reverse side is
  // a single continuous print, including the space either side of the badge.
  ink.fillStyle = '#121215';
  ink.fillRect(0,0,period,height);
  ink.save();
  ink.scale(2,1);
  const mid = period/4;
  ink.translate(mid,0);
  ink.strokeStyle = '#3a393a';
  ink.lineWidth = 1.1;
  ink.beginPath();
  for (let y=-170; y<height+160; y+=9) {
    for (const side of [-1,1]) {
      ink.moveTo(side*167,y);
      ink.lineTo(side*77,y+96);
    }
  }
  ink.stroke();
  const gold = ink.createLinearGradient(-84,0,84,0);
  for (const [pos,c] of [[0,'#977143'],[.28,'#fff0bd'],[.68,'#e2bc73'],[1,'#9b7946']]) {
    gold.addColorStop(pos,c);
  }
  ink.fillStyle = gold;
  ink.textAlign = 'center';
  ink.font = '96px Anton, sans-serif';
  ink.fillText('993',0,238,140);
  ink.font = 'bold 16px monospace';
  ink.fillText('CELESTYAL',0,268,128);
  for (const y of [125,293]) ink.fillRect(-65,y,130,2);
  ink.restore();

  // Lay the photograph over the opaque reverse print. A low percentile
  // estimates glare without taking the white lettering or gold logo with it.
  let source;
  try {
    source = g.getImageData(left,top,width,height).data;
  } catch {
    // When pixel reads are disabled the repaired static cooler is still usable.
    return null;
  }
  for (let x=0; x<width; x++) {
    const values = new Uint8Array(64);
    for (let i=0;i<64;i++) values[i] = source[((6*i+22)*width+x)*4+1];
    const spec = Math.max(0,values.sort()[10]-14);
    for (let y=0;y<height;y++) {
      const o = 4*(y*width+x);
      for (let k=0;k<3;k++) source[o+k] = Math.max(6,source[o+k]-spec);
    }
  }
  const upper = curve => 45-top-15*curve;
  const lower = curve => 448.5-top+6*curve;
  const texture = ink.getImageData(0,0,period,height).data;
  for (let i=-period/4; i<period/4; i++) {
    const theta = (i+.5)*tau/period, curve = Math.cos(theta);
    const x = Math.max(1,Math.min(width-2,radius*(1+Math.sin(theta))-.5));
    const col = Math.floor(x), fraction = x-col;
    const alpha = 1-ease(Math.abs(theta),1.08,1.52);
    const start = upper(curve)+1, step = (lower(curve)-1-start)/height;
    // Unwrap the curved label, feathering the two extreme edges into the print.
    for (let y=0; y<height; y++) {
      const a = 4*(Math.floor(start+(y+.5)*step)*width+col);
      const b = 4*(y*period+(i+period)%period);
      for (let k=0;k<3;k++) {
        const channel = source[a+k]*(1-fraction)+source[a+k+4]*fraction;
        texture[b+k] += alpha*(channel-texture[b+k]);
      }
    }
  }

  // Keep the metal highlight stationary as the print moves underneath it.
  const shade = ink.createLinearGradient(0,0,width,0);
  const stops = [[0,'#f6f7ff8c'],[.018,'#0009'],[.07,'#0006'],[.18,'#ffffff0d'],
    [.25,'#ffffff38'],[.34,'#ffffff18'],[.5,'#ffffff03'],[.71,'#0003'],
    [.82,'#0008'],[.91,'#ffffff16'],[.96,'#ffffff58'],[.99,'#0006'],[1,'#fff9']];
  for (const [pos,color] of stops) shade.addColorStop(pos,color);
  ink.clearRect(0,0,width,1);
  ink.fillStyle = shade;
  ink.fillRect(0,0,width,1);
  const light = ink.getImageData(0,0,width,1).data;
  const frame = g.getImageData(left,top,width,height);
  const pixels = frame.data;
  const base = pixels.slice();
  // Only horizontal texture coordinates change during the spin. Cache the
  // row offsets and antialiased silhouette once, including both curved edges.
  const columns = Array.from({length:width},(_,col) => {
    const x = (col+.5-radius)/radius, curve = Math.sqrt(1-x*x);
    const start = upper(curve), end = lower(curve);
    const first = Math.floor(start), count = Math.ceil(end)-first;
    const rows = new Uint32Array(count), blend = new Float32Array(count);
    for (let i=0;i<count;i++) {
      const t = clamp01((first+i+.5-start)/(end-start));
      const v = t*(height-1), row = Math.min(height-2,Math.floor(v));
      rows[i] = row*period*4;
      blend[i] = v-row;
    }
    const a = light[col*4+3]/255;
    return {angle:Math.asin(x)/tau, offset:(first*width+col)*4, rows, blend, blend,
      topMix:first+1-start, bottomMix:end-first-count+1, strength:1-a,
      r:light[col*4]*a, g:light[col*4+1]*a, b:light[col*4+2]*a};
  });
  let previous = -1;
  return phase => {
    phase -= Math.floor(phase);
    if (phase === previous) return;
    previous = phase;
    for (const c of columns) {
      const u = c.angle-phase;
      const x = (u-Math.floor(u))*period-.5;
      const col = Math.floor(x), f = x-col;
      const a = (col+period)%period*4, b = (col+1)%period*4;
      const k0 = (1-f)*c.strength, k1 = f*c.strength;
      let p = c.offset;
      for (let i=0;i<c.rows.length;i++,p+=width*4) {
        const row = c.rows[i], l = row+a, r = row+b;
        const v = c.blend[i], next = period*4;
        const w0 = (1-v)*k0, w1 = (1-v)*k1, w2 = v*k0, w3 = v*k1;
        for (let j=0;j<3;j++) {
          const color = j===0 ? c.r : j===1 ? c.g : c.b;
          pixels[p+j] = texture[l+j]*w0 + texture[r+j]*w1
                      + texture[l+j+next]*w2 + texture[r+j+next]*w3 + color;
        }
        if (i===0 || i===c.rows.length-1) {
          const mix = i===0 ? c.topMix : c.bottomMix;
          for (let j=p;j<p+3;j++) pixels[j] = base[j]+mix*(pixels[j]-base[j]);
        }
      }
    }
    g.putImageData(frame,left,top);
  };
}

function cylinder() {
  const button = $('#can');
  const render = canRenderer($('#can img'),$('#can canvas'));
  if (!render) {
    button.classList.add('ready');
    button.disabled = true;
    return;
  }
  if (!render) {
    button.classList.add('ready');
    button.disabled = true;
    return;
  }
  const motion = () => !document.body.classList.contains('still');
  let visible = false, raf = 0, alarm = 0, last = null;
  let time = 0, spinning = false, queued = false, back = false;
  const duration = 2.45;
  function paint(now) {
    if (last !== null) time += Math.max(0,Math.min(.08,(now-last)/1000));
    last = now;
    if (time > duration - 1e-6) time = duration;
    // One revolution, with a short readable hold on the reverse side.
    const phase = time < 1.06 ? .5*ease(time,0,1.06)
                             : .5+.5*ease(time,1.29,duration);
    render(phase);
    if (time < duration) {
      raf = requestAnimationFrame(paint);
      return;
    }
    raf = 0;
    spinning = false;
    last = null;
    time = 0;
    if (queued) {
      queued = false;
      start();
    } else schedule(5600);
  }
  function schedule(delay) {
    if (visible && !document.hidden && motion() && !alarm && !raf) {
      alarm = setTimeout(start,delay);
    }
  }
  function start() {
    clearTimeout(alarm);
    alarm = 0;
    if (!motion() || !visible || document.hidden || raf) return;
    spinning = true;
    last = null;
    raf = requestAnimationFrame(paint);
  }
  function sync() {
    if (!visible || document.hidden || !motion()) {
      cancelAnimationFrame(raf);
      clearTimeout(alarm);
      raf = alarm = 0;
      last = null;
      if (!motion() && spinning) {
        spinning = queued = false;
        time = 0;
        render(0);
      }
    } else {
      if (back) { back = false; render(0); }
      if (spinning) start();
      else schedule(1150);
    }
  }
  function turn() {
    if (!motion()) {
      back = !back;
      render(back ? .5 : 0);
    } else if (spinning) queued = true;
    else start();
  }
  render(0);
  button.classList.add('ready');
  button.onclick = turn;
  $('#drink').addEventListener('click',turn);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(button);
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
}
const coolerObserver = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  coolerObserver.disconnect();
  const img = $('#can img');
  img.loading = 'eager';
  img.loading = 'eager';
  img.src = img.dataset.src;
  const font = document.fonts?.load('96px Anton').catch(() => {});
  Promise.all([img.decode(),font]).then(cylinder).catch(() => {
    $('#can').classList.add('fallback');
    $('#can').disabled = true;
    $('#can').disabled = true;
  });
}, {rootMargin:'500px'});
coolerObserver.observe($('#can'));

// Original pixel characters drawn joint by joint, on a 168 × 142 grid (Angel white hair preserved).
function couple() {
  const button = $('#kiss'), c = $('#kiss canvas'), stage = c.getContext('2d');
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  const layer = sprite.getContext('2d');
  stage.imageSmoothingEnabled = false;
  let g = stage;
  const ink = '#170f20', skin = '#ffd8c1', shadow = '#e59f91', white = '#fdf7ff';
  const jacket = '#302839', lilac = '#aea7c7', red = '#ff527d';
  function rect(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function line(x, y, x2, y2, size, color) {
    const n = Math.max(Math.abs(x2 - x), Math.abs(y2 - y), 1);
    for (let i = 0; i <= n; i++) rect(x + (x2 - x) * i / n - size / 2, y + (y2 - y) * i / n - size / 2, size, size, color);
  }
  function oval(x, y, w, h, color) {
    for (let i = -h; i <= h; i++) {
      const r = Math.round(w * Math.sqrt(1 - i * i / (h * h)));
      rect(x - r, y + i, 2 * r + 1, 1, color);
    }
  }
  function heart(x, y, s) {
    ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((row, j) => {
      [...row].forEach((v, i) => { if (v === '1') rect(x + i * s, y + j * s, s, s, red); });
    });
    rect(x + s, y + s, s, s, white);
  }
  function arm(x, y, ex, ey, hx, hy) {
    for (const [w, color] of [[10, ink], [7, jacket]]) {
      line(x, y, ex, ey, w, color); line(ex, ey, hx, hy, w, color);
    }
    oval(hx, hy, 4, 4, ink); oval(hx, hy, 3, 3, skin);
    rect(hx - 2, hy + 2, 4, 1, shadow);
  }
  function foot(x, y, dir) {
    oval(x + dir * 2, y, 7, 4, ink);
    rect(x - 5 + dir * 2, y - 2, 11, 4, lilac);
    rect(x - 6 + dir * 2, y + 1, 13, 2, white);
    rect(x - 2, y - 3, 5, 1, white);
  }
  function body(x, y, girl, reach, shy, step = 0) {
    const hip = 98;
    for (const dir of [-1, 1]) {
      const knee = x + dir * 6, ankle = girl ? 44 + dir * 8 + 10 * ease(step, dir > 0 ? 0 : 0.45, dir > 0 ? 0.55 : 1) - (dir < 0 ? 14 * reach : 0) : x + dir * 8;
      const lift = girl ? (dir < 0 ? 13 * reach : 1 * reach) + 5 * Math.sin(Math.PI * ease(step, dir > 0 ? 0 : 0.45, dir > 0 ? 0.55 : 1)) : 0;
      line(knee, hip, ankle, 122 - lift, 11, ink);
      line(knee, hip, ankle, 122 - lift, 7, '#282434');
      line(knee - 2, hip, ankle - 2, 119 - lift, 1, '#494158');
      foot(ankle, 124 - lift, dir);
    }
    oval(x, y + 5, 16, 10, ink);
    rect(x - 15, y, 31, 100 - Math.round(y), ink);
    rect(x - 13, y, 27, 97 - Math.round(y), jacket);
    rect(x - 12, 94, 25, 3, '#211b2c');
    line(x - 10, y, x, y + 7, 2, '#51435d'); line(x, y + 7, x + 10, y, 2, '#51435d');
    for (const d of [-1, 1]) line(x + d * 4, y + 6, x + d * 4, y + 14, 1, lilac);
    line(x - 9, 91, x - 5, 87, 1, '#50455c'); line(x + 9, 91, x + 5, 87, 1, '#50455c');
    if (girl) {
      arm(x - 12, y + 4, x - 17, 87, x - 14, 99);
      arm(x + 12, y + 3, x + 16, 85 - 5 * reach, x + 19 + 5 * reach, 94 - 13 * reach);
    } else {
      arm(x - 12, y + 5, x - 16, 89, x - 15, 100);
      if (shy <= 0.01) arm(x + 12, y + 4, x + 18, 87, x + 16, 99);
    }
  }
  function face(x, y, girl, kiss, blush, blink, surprise) {
    const hair = girl ? '#eeeaf6' : '#3e2b37', dark = girl ? lilac : '#261b2a';
    oval(x, y - 3, 25, 25, ink); oval(x, y - 4, 24, 23, hair);
    oval(x, y + 4, 22, 19, ink); oval(x, y + 4, 21, 18, shadow);
    oval(x, y + 4, 20, 16, skin);
    const shift = girl ? 6 : -3;
    for (const d of [-1, 1]) {
      if (girl && kiss && d > 0) continue;
      const px = girl && kiss ? x + 8 : x + d * 8 + shift;
      if (blink) {
        line(px - 3, y + 6, px, y + 4, 2, ink); line(px, y + 4, px + 3, y + 6, 2, ink);
      } else {
        const r = surprise ? 5 : 4;
        oval(px, y + 5, 3, r, ink); oval(px, y + 5, 2, r - 1, white);
        oval(px + (girl ? 1 : -1), y + 5, 2, 2, ink);
        rect(px - 1, y + 3, 2, 2, white);
        line(px - 3, y - r - 1, px + 3, y - r - 2, 1, dark);
      }
      g.globalAlpha = girl ? 0.65 : blush;
      oval(px + 2 * d, y + 12, 5, 3, '#ff7784');
      for (let j = -1; j < 2; j++) line(px + j * 3 + 2 * d, y + 11, px + j * 3 + 2 * d - 1, y + 13, 1, '#c6445b');
      g.globalAlpha = 1;
    }
    const mx = x + shift * 1.6;
    if (girl && kiss) {
      rect(x + 19, y + 8, 6, 2, '#bc5167'); rect(x + 21, y + 7, 2, 4, '#e06e7a');
    } else if (surprise) oval(mx, y + 14, 2, 2, '#923f54');
    else { rect(mx - 2, y + 14, 5, 1, ink); rect(mx + 3, y + 13, 1, 1, ink); }
    oval(x, y - 13, 22, 12, hair);
    for (let i = -3; i <= 3; i++) {
      const len = [15, 10, 7, 12, 8, 11, 15][i + 3];
      const px = x + i * 6;
      for (let j = 0; j < len; j++) {
        const w = Math.ceil(7 * (1 - j / len));
        rect(px - 3 - j * 0.17, y - 14 + j, w + 1, 1, dark);
        rect(px - 3 - j * 0.17, y - 14 + j, w, 1, hair);
      }
      rect(px - 2, y - 18 + (i * i >> 1), 4, 2, girl ? white : '#664755');
    }
    for (const d of [-1, 1]) {
      if (girl && d > 0) continue;
      line(x + d * 21, y - 11, x + d * 22, y + 9, 6, dark);
      line(x + d * 21, y - 11, x + d * 21, y + 6, 4, hair);
    }
    if (!girl) {
      line(x - 8, y - 24, x - 14, y - 31, 3, dark);
      line(x - 14, y - 31, x - 20, y - 29, 2, dark);
      line(x + 11, y - 20, x + 21, y - 26, 3, hair);
    }
  }
  function draw(time) {
    const t = time % 8.6, breathe = Math.sin(time * 2.7);
    const step = ease(t, 0.75, 1.52) - ease(t, 3.8, 4.7);
    const reach = ease(t, 1.33, 2.25) - ease(t, 2.98, 3.87);
    const contact = ease(t, 2, 2.25) - ease(t, 2.98, 3.26);
    const jump = ease(t, 2.19, 2.38) - ease(t, 2.38, 2.77);
    const surprise = t > 2.19 && t < 3.36;
    const shy = ease(t, 2.74, 4.07) - ease(t, 6.1, 7.47);
    const blush = ease(t, 2.2, 3.25) - ease(t, 6.4, 8.05);
    const base = 44 + 10 * step, lift = 3 * Math.sin(step * Math.PI);
    const x = base + 11 * reach, y = 55 + breathe - 6 * reach - lift;
    const bx = 108 + 2 * jump - 3 * shy, by = 48 - breathe - 3 * jump + 3 * shy;
    g.clearRect(0, 0, 168, 142);
    for (const center of [base, 108]) {
      oval(center, 129, 24, 4, '#1c112c'); oval(center, 128, 18, 3, '#0e0716');
    }
    for (let i = 0; i < 5; i++) {
      const dx = x - 20 + i * 7;
      const end = dx - 7 - 13 * reach + 3 * Math.sin(time * 2 + i * 0.45);
      line(dx, y - 5, end, 93 - i % 2 * 4, 11, ink);
      line(dx, y - 5, end, 93 - i % 2 * 4, 9, lilac);
      line(dx, y - 5, end, 90 - i % 2 * 4, 6, '#e2ddef');
    }
    body(108, 70 - breathe - jump * 2, false, 0, shy);
    body(base + 3 * reach, 74 - 6 * reach - lift, true, reach, 0, step);
    function head(cx, cy, angle, girl, ...expression) {
      layer.clearRect(0, 0, 64, 64);
      g = layer;
      face(32, 32, girl, ...expression);
      if (girl) heart(11, 22, 1);
      g = stage;
      stage.save();
      stage.translate(Math.round(cx), Math.round(cy) + 18);
      stage.rotate(angle);
      stage.drawImage(sprite, -32, -50);
      stage.restore();
    }
    head(bx, by, 0.09 * jump - 0.13 * shy, false, false, blush, (t > 0.64 && t < 0.8) || shy > 0.93, surprise);
    head(x, y, 0.115 * reach - 0.09 * Math.sin(step * Math.PI), true, contact > 0.2, 0, reach > 0.49 || (t > 4.5 && t < 6.2), false);
    if (shy > 0.01) arm(120, 74, 126, 87 - 7 * shy, 124 - 4 * shy, 99 - 36 * shy);
    for (let i = 0; i < 3; i++) {
      const age = t - 2.23 - i * 0.37;
      if (age <= 0 || age >= 2.6) continue;
      g.globalAlpha = ease(age, 0, 0.18) - ease(age, 1.8, 2.6);
      heart(74 + i * 11 + Math.sin(age * 3) * 3, 21 - age * 7, i ? 1 : 2);
      g.globalAlpha = 1;
    }
    if (surprise) {
      g.globalAlpha = ease(t, 2.19, 2.31) - ease(t, 3, 3.36);
      for (let i = 0; i < 3; i++) line(136 + 2 * i, 32 + i * 5, 141 + 4 * i, 23 + i * 8, 2, i === 1 ? red : white);
      g.globalAlpha = 1;
    }
  }
  button.classList.add('ready');
  const replay = scene(button, draw, 30, 2.8);
  button.onclick = () => replay(0.4);
}
const coupleObserver = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  coupleObserver.disconnect();
  couple();
}, {rootMargin: '500px'});
coupleObserver.observe($('#kiss'));

// Live Tactical Mirage Radar HUD inside #arena (runs at 30fps when visible, zero WebGL required).
function mirageRadar() {
  const arena = $('#arena'), c = $('#radarHud'), terrain = $('#terrain');
  if (!arena || !c || !terrain) return;
  const g = c.getContext('2d');
  const W = 560, H = 240;
  function draw(t) {
    g.clearRect(0, 0, W, H);
    const zxc = document.body.classList.contains('zxc');
    const accent = zxc ? '#b77bff' : '#ff2a47';
    const site = terrain.dataset.site || 'A';
    const isBlast = terrain.dataset.event !== 'defuse';
    const age = (performance.now() - Number(terrain.dataset.at || 0)) / 1000;
    const pulse = Math.max(0, 1 - age / 1.6);

    // Blueprint tactical grid
    g.strokeStyle = 'rgba(255,255,255,0.055)';
    g.lineWidth = 1;
    for (let x = 40; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 40; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }

    // Stylized architectural Mirage sector blocks (A site, Mid, Connector, B site)
    g.fillStyle = 'rgba(255,255,255,0.035)';
    g.strokeStyle = 'rgba(255,255,255,0.11)';
    const sectors = [
      [84, 72, 112, 96],   // A Plaza
      [234, 48, 92, 144],  // Mid / Connector
      [364, 72, 112, 96],  // B Plaza
      [196, 102, 38, 36],  // Jungle
      [326, 92, 38, 36]    // Short
    ];
    for (const [sx, sy, sw, sh] of sectors) {
      g.fillRect(sx, sy, sw, sh);
      g.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);
    }

    // Center radar ring + rotating sweep line
    const cx = W / 2, cy = H / 2;
    g.beginPath();
    g.arc(cx, cy, 86, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(255,255,255,0.08)';
    g.stroke();

    const sweepAngle = t * 1.35;
    const grad = g.createLinearGradient(cx, cy, cx + Math.cos(sweepAngle) * 92, cy + Math.sin(sweepAngle) * 92);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(1, zxc ? 'rgba(183,123,255,0.38)' : 'rgba(255,42,71,0.38)');
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, 86, sweepAngle - 0.48, sweepAngle);
    g.closePath();
    g.fillStyle = grad;
    g.fill();

    // Active site tactical vector & detonation/defuse shockwave
    const ax = site === 'A' ? W * 0.25 : W * 0.75;
    const ay = H * 0.52;
    const evColor = isBlast ? accent : '#38bdf8';

    g.save();
    g.setLineDash([4, 4]);
    g.lineDashOffset = -t * 24;
    g.beginPath();
    g.moveTo(cx, cy + 36);
    g.quadraticCurveTo(cx, ay, ax, ay);
    g.strokeStyle = evColor;
    g.globalAlpha = 0.55;
    g.lineWidth = 1.5;
    g.stroke();
    g.restore();

    for (let k = 0; k < 2; k++) {
      const rr = 14 + ((t * 28 + k * 22) % 44) + pulse * 18;
      const alpha = Math.max(0, (1 - rr / 68) * (0.45 + pulse * 0.45));
      g.beginPath();
      g.arc(ax, ay, rr, 0, Math.PI * 2);
      g.strokeStyle = evColor;
      g.globalAlpha = alpha;
      g.lineWidth = k === 0 ? 1.8 : 1;
      g.stroke();
    }
    g.globalAlpha = 1;

    // Corner registration crosshairs
    g.strokeStyle = 'rgba(255,255,255,0.25)';
    for (const [rx, ry] of [[14, 14], [W - 14, 14], [14, H - 14], [W - 14, H - 14]]) {
      g.beginPath();
      g.moveTo(rx - 5, ry); g.lineTo(rx + 5, ry);
      g.moveTo(rx, ry - 5); g.lineTo(rx, ry + 5);
      g.stroke();
    }
  }
  const kick = scene(arena, draw, 30, 1.2);
  terrain.addEventListener('round', () => kick(0));
  addEventListener('zxcchange', () => kick(0.5));
}
mirageRadar();

// Real CS2 ★ Karambit | Autotronic: instant local cutout photo + official Sketchfab 3D viewer.
function karambit() {
  const panel = $('#blade'), frame = $('#blade iframe'), status = $('#blade .blade-meta small'), posterEl = $('.blade-poster');
  const posterMsg = '3D недоступно · открыто HD-превью';
  let api, script, timer, generation = 0, spinning;

  // Interactive 3D perspective tilt on the real cutout photo before/without 3D iframe
  const gunCard = $('.gun');
  if (gunCard && posterEl && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    gunCard.addEventListener('pointermove', e => {
      if (document.body.classList.contains('still') || panel.classList.contains('ready')) return;
      const r = gunCard.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      posterEl.style.setProperty('--kry', (nx * 18).toFixed(1) + 'deg');
      posterEl.style.setProperty('--krx', (-ny * 14).toFixed(1) + 'deg');
    }, {passive: true});
    gunCard.addEventListener('pointerleave', () => {
      posterEl.style.setProperty('--kry', '0deg');
      posterEl.style.setProperty('--krx', '0deg');
    });
  }

  function reset() {
    generation++;
    clearTimeout(timer);
    timer = null;
    api = null;
    panel.classList.remove('ready');
    frame.removeAttribute('src');
    frame.tabIndex = -1;
  }

  function load() {
    const token = ++generation;
    status.textContent = 'Загрузка 3D…';
    function fail() {
      if (token !== generation) return;
      status.textContent = posterMsg;
      reset();
    }
    timer = setTimeout(fail, 22000);
    script ??= new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = 'https://static.sketchfab.com/api/sketchfab-viewer-1.12.1.js';
      tag.crossOrigin = 'anonymous';
      tag.integrity = 'sha384-9zoKPFaCdLZWOanLWfvsW1wp8ElBsVLSumafwhJrv3OzVRd41q3iDZmXhWiinYP5';
      tag.onload = resolve;
      tag.onerror = () => {
        script = null;
        tag.remove();
        reject(new Error('Sketchfab unavailable'));
      };
      document.head.append(tag);
    });
    script.then(() => {
      if (token !== generation) return;
      const viewer = new window.Sketchfab(frame);
      viewer.init('43e317035ca84ba89a598a6be6698eac', {
        transparent: 1, autostart: 1, autospin: spinning ? 0.65 : 0,
        ui_infos: 0, ui_controls: 0, ui_hint: 0, ui_stop: 0,
        success(client) {
          if (token !== generation) return;
          api = client;
          api.addEventListener('viewerready', () => {
            if (token !== generation) return;
            clearTimeout(timer);
            panel.classList.add('ready');
            status.textContent = matchMedia('(pointer:coarse)').matches ? 'Поверни нож пальцем' : 'Потяни, чтобы повернуть · колёсико — зум';
            sync();
          });
          api.start();
        },
        error: fail
      });
    }).catch(fail);
  }

  function sync() {
    const modal = panel.matches(':modal');
    const animate = !document.body.classList.contains('still');
    // Only the explicit Inspect action may request the external viewer.
    const run = !document.hidden && modal;
    frame.tabIndex = modal ? 0 : -1;
    if (spinning !== animate) { reset(); spinning = animate; }
    if (!run) {
      if (api) api.stop();
      if (!modal && (api || timer || frame.hasAttribute('src'))) reset();
      return;
    }
    if (api) { api.start(); return; }
    if (!frame.hasAttribute('src') && status.textContent !== posterMsg && !timer) load();
  }

  $('#inspect').onclick = () => {
    panel.removeAttribute('open');
    panel.showModal();
    panel.querySelector('.blade-close').focus({preventScroll:true});
    if (status.textContent === posterMsg) { timer = null; status.textContent = ''; }
    sync();
  };

  $('#blade .blade-close').onclick = () => panel.close();
  panel.addEventListener('click', e => {
    if (panel.matches(':modal') && e.target === panel) panel.close();
  });
  panel.onclose = () => {
    panel.setAttribute('open', '');
    sync();
    $('#inspect').focus({preventScroll: true});
  };
  sync();
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(() => {
    if (spinning === document.body.classList.contains('still')) sync();
  }).observe(document.body, {attributes: true, attributeFilter: ['class']});
}
karambit();
