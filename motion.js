'use strict';

const links = [...document.querySelectorAll('nav a')];
const sections = links.map(a => $(a.hash));
function trackScroll() {
  const end = document.documentElement.scrollHeight - innerHeight;
  const fraction = Math.min(1,Math.max(0,scrollY / Math.max(1,end)));
  $('#progress').style.transform = 'scaleX(' + fraction + ')';
  let active = -1;
  sections.forEach((section,i) => {
    if (section.getBoundingClientRect().top < innerHeight*.38) active = i;
  });
  if (fraction > .99) active = links.length-1;
  links.forEach((a,i) => {
    if (i===active) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
addEventListener('scroll',trackScroll,{passive:true});
addEventListener('resize',trackScroll);
document.fonts.ready.then(trackScroll);

$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText('@Mdruk');
    toast('@Mdruk скопирован');
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('.links a[href$="Mdruk"] div').lastChild);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    toast('Скопируй выделенный ник');
  }
};

// The two decorative canvases share a clock and only paint while in view.
const wind = $('#wind'), stars = $('#stars');
const petals = Array.from({length:34}, () => ({
  x:Math.random(), y:Math.random(), size:2+Math.random()*6,
  speed:.018+Math.random()*.045, angle:Math.random()*6.28
}));
const lights = Array.from({length:128}, () => ({
  x:Math.random(), y:Math.random(), phase:Math.random()*6.28
}));
const visible = new Set();
let animation, last=0, elapsed=0, drift=0, aim=0;
function draw(canvas) {
  const g = canvas.getContext('2d');
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const t = elapsed;
  g.clearRect(0,0,w,h);
  if (canvas===wind) {
    const driftY=document.body.classList.contains("still")?0:scrollY*.036;
    for (const p of petals.slice(0,w<700?18:34)) {
      const x = ((p.x + t*p.speed*.6)%1)*w + Math.sin(t+p.angle)*17 + drift*p.size;
      const y = ((p.y + t*p.speed)*h - driftY*p.size + h)%h;
      const a = p.angle + t*(.5+p.speed*8);
      g.save();
      g.globalAlpha = (.18 + .55*Math.abs(Math.cos(a)))*Math.min(1,y/80,(h-y)/90);
      g.translate(x,y);
      g.rotate(a);
      g.scale(p.size,p.size*Math.cos(a*.8));
      g.fillStyle = '#ff233b';
      g.beginPath();
      g.moveTo(-1,0);
      g.quadraticCurveTo(-.1,-.8,1,.25);
      g.quadraticCurveTo(0,.35,-1,0);
      g.fill();
      g.restore();
    }
  } else {
    g.fillStyle='#edcdff';
    for (const p of lights) {
      const r = .4+.7*(1+Math.sin(p.phase+t*.85));
      g.globalAlpha=.4*r;
      g.beginPath();
      g.arc(p.x*w,p.y*h,r,0,Math.PI*2);
      g.fill();
    }
  }
}
function resizeSky() {
  const scale = Math.min(innerWidth<800?.65:1.5,devicePixelRatio);
  for (const c of [wind,stars]) {
    if(!visible.has(c))continue;
    c.width = c.clientWidth*scale;
    c.height = c.clientHeight*scale;
    c.getContext('2d').scale(scale,scale);
    draw(c);
  }
}
const sizeObserver = new ResizeObserver(resizeSky);
[wind,stars].forEach(c => sizeObserver.observe(c));
function paint(now) {
  if (now-last >= (innerWidth<800?52:32)) {
    elapsed += Math.min(80,now-last)/1000;
    last = now;
    drift += (aim-drift)*.07;
    visible.forEach(draw);
  }
  animation=requestAnimationFrame(paint);
}
function schedule() {
  cancelAnimationFrame(animation);
  if (!document.hidden && visible.size && !document.body.classList.contains('still')) {
    animation=requestAnimationFrame(paint);
  }
}
$('.hero').addEventListener('pointermove', e => aim=6*(e.clientX/innerWidth-.5));
const viewport = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) {visible.add(entry.target);resizeSky();}
    else visible.delete(entry.target);
  }
  schedule();
});
[wind,stars].forEach(c => viewport.observe(c));
document.addEventListener('visibilitychange',schedule);

function motion() {
  const enabled = !reduced.matches && storage.get('motion') !== 'off';
  document.body.classList.toggle('still',!enabled);
  if(!enabled){
    document.querySelectorAll('.arriving').forEach(el=>el.classList.remove('arriving'));
    document.querySelectorAll('.click-wave,.floating-heart').forEach(el=>el.remove());
  }
  $('#motion').disabled=reduced.matches;
  $('#motion').textContent = enabled ? 'Анимации · вкл' : 'Анимации · выкл';
  $('#motion').setAttribute('aria-pressed',String(enabled));
  spectrum();
  schedule();
}
$('#motion').onclick = () => {
  if (reduced.matches) return toast('Движение отключено в системе');
  storage.set('motion',document.body.classList.contains('still') ? 'on' : 'off');
  motion();
};
reduced.addEventListener('change',motion);
motion();

function pulse(el) {
  if (!document.body.classList.contains('still')) {
    el.animate([{opacity:.25,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'});
  }
}
for(const [id,target] of [['drink','dose'],['roll','reason'],['answers','task']]) {
  $('#'+id).addEventListener('click',()=>pulse($('#'+target)));
}

// Observe each item instead of starting the whole column at its upper edge.
const stillMode=()=>document.body.classList.contains('still');
const enterTargets=document.querySelectorAll([
  '#emblem','.bio>*','#cs .wrap>.row:first-child','.map','.stats','#stats','.reaction','#records',
  '#kiss','#love .split>div>*','#memes h2','.jokes>div','#links>div:first-child','.links a'
].join(','));
const counterFrames=new Map();
function finishCount(el) {
  cancelAnimationFrame(counterFrames.get(el));
  el.textContent=el.dataset.count;
  counterFrames.delete(el);
}
function countUp(el, delay) {
  if(counterFrames.has(el))finishCount(el);
  const target=Number(el.dataset.count);
  const begin=performance.now()+delay;
  function tick(now){
    const t=Math.max(0,(now-begin)/980);
    if(!el.isConnected||t>=1||stillMode()||document.hidden)return finishCount(el);
    const value=String(Math.round(target*(1-(1-t)**3)));
    if(el.textContent!==value)el.textContent=value;
    counterFrames.set(el,requestAnimationFrame(tick));
  }
  tick(begin);
}
const arrivals=new IntersectionObserver(entries=>{
  const rows=new Map();
  for(const entry of entries){
    const el=entry.target;
    if(!entry.isIntersecting||el.classList.contains('arriving'))continue;
    if(stillMode()||el.matches(':focus-within'))continue;
    const group=el.parentNode;
    const order=rows.get(group)||0;
    rows.set(group,order+1);
    const delay=Math.min(4,order)*105;
    el.style.setProperty('--delay',delay+'ms');
    el.classList.add('arriving');
    if(el.matches('.stats'))countUp(el.querySelector('.gun [data-count]'),delay+80);
    if(el.matches('#stats'))el.querySelectorAll('[data-count]').forEach((counter,i)=>countUp(counter,delay+80+i*60));
  }
},{rootMargin:'-48px 0px 0px 0px'});
// The entrance transform can temporarily push an item just outside the viewport.
const departures=new IntersectionObserver(entries=>{
  for(const entry of entries)if(!entry.isIntersecting)entry.target.classList.remove('arriving');
},{rootMargin:'80px 0px'});
enterTargets.forEach(el=>{arrivals.observe(el);departures.observe(el);});
const dividers=new IntersectionObserver(entries=>{
  for(const e of entries)e.target.classList.toggle('traced',e.isIntersecting);
});
sections.forEach(el=>dividers.observe(el));

// Keep text selectable and reserve its final width from the first paint.
const quote=$('#quote');
const words=quote.textContent;
quote.setAttribute('aria-hidden','true');
const spoken=document.createElement('span');
spoken.className='spoken';
spoken.textContent=words;
quote.before(spoken);
quote.replaceChildren(...Array.from(words,(letter,i)=>{
  const char=document.createElement('span');
  char.textContent=letter;
  char.style.setProperty('--letter',i);
  return char;
}));

document.addEventListener('pointerdown',e=>{
  if(stillMode()||e.button!==0||e.target.closest('input'))return;
  const action=e.target.closest('a,button,summary');
  if(!action&&e.pointerType!=='mouse')return;
  const ring=document.createElement('i');
  ring.setAttribute('aria-hidden','true');
  ring.className='click-wave';
  ring.style.left=e.clientX+'px';
  ring.style.top=e.clientY+'px';
  if(action)ring.classList.add('strong');
  (e.target.closest('dialog')||document.body).append(ring);
  ring.onanimationend=ring.onanimationcancel=()=>ring.remove();
},{passive:true});

for(let i=0;i<6;i++){
  const petal=document.createElement('i');
  petal.className='love-spark';
  petal.setAttribute('aria-hidden','true');
  petal.textContent=i%2?'♡':'♥';
  petal.style.setProperty('--n',i);
  $('#kiss').append(petal);
}
