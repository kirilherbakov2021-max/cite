'use strict';
// Each scene owns a local playhead. Only visible scenes request frames.
function scene(element, draw, fps, stillFrame=0) {
  let visible=false, elapsed=0, frame, last;
  const still=()=>document.body.classList.contains('still');
  function paint(now) {
    if (now-last >= 1000/fps-1) {
      elapsed += Math.min(100,now-last)/1000;
      last=now;
      draw(elapsed);
    }
    frame=requestAnimationFrame(paint);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last=performance.now();
    draw(still()?stillFrame:elapsed);
    if (visible && !document.hidden && !still()) frame=requestAnimationFrame(paint);
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    sync();
  }).observe(element);
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  return (time=0)=>{elapsed=time;sync();};
}
const clamp01=x=>Math.min(1,Math.max(0,x));
function ease(t,a,b) {
  const x=clamp01((t-a)/(b-a));
  return x*x*(3-2*x);
}

// Coordinates refer to the supplied 1344 × 756 cover.
function eyelid() {
  const c=$('#blink'), art=$('.art'), g=c.getContext('2d');
  function place() {
    const w=art.clientWidth,h=art.clientHeight;
    const mobile=innerWidth<=760;
    const scale=mobile?h*.74/756:Math.max(w/1344,h/756);
    const anchor=mobile?1:matchMedia('(max-aspect-ratio:1/1)').matches?.90:innerWidth<=980?.82:1;
    Object.assign(c.style,{
      width:250*scale+'px',height:170*scale+'px',
      left:(w-1344*scale)*anchor+1020*scale+'px',
      top:(mobile?0:(h-756*scale)/2)+225*scale+'px'
    });
  }
  new ResizeObserver(place).observe(art);
  const shade=g.createLinearGradient(0,49,0,124);
  shade.addColorStop(0,'#1c171a');shade.addColorStop(.52,'#605958');shade.addColorStop(1,'#b1a6a0');
  let closed=false;
  const restart=scene(art,t=>{
    const f=t%6.8;
    const amount=Math.max(...[1.9,5.1,5.51].map(a=>ease(f,a,a+.105)-ease(f,a+.14,a+.32)));
    if (!closed && !amount) return;
    closed=!!amount;
    g.clearRect(0,0,250,170);
    if (!amount) return;
    g.beginPath();
    g.moveTo(42,66);
    g.bezierCurveTo(101,47,166,55,195,108);
    g.bezierCurveTo(168,55+68*amount,101,47+104*amount,42,66);
    g.fillStyle=shade;g.fill();
    g.save();
    g.clip();
    g.strokeStyle='#130d112e';g.lineWidth=.85;
    for(let i=0;i<60;i++){
      const x=40+i*3;
      g.beginPath();g.moveTo(x,55);
      g.lineTo(x+19,83+6*Math.sin(i*12));g.stroke();
    }
    g.restore();
    g.beginPath();g.moveTo(42,66);
    g.bezierCurveTo(101,47+104*amount,168,55+68*amount,195,108);
    g.lineWidth=7;g.strokeStyle='#100e10';g.stroke();
  },60);
  $('.hero').addEventListener('click',e=>{
    if(!e.target.closest('a,button'))restart(1.9);
  });
}

// Inverse cylindrical projection. Match the photographed front exactly at rest.
// Reconstruct the unprinted back from narrow strips of the dark sides.
function cylinder() {
  const button=$('#can'), image=$('#can img'), canvas=$('#can canvas');
  const g=canvas.getContext('2d');
  const texture=document.createElement('canvas');
  texture.width=1024;texture.height=500;
  const tex=texture.getContext('2d');
  const half=96, cx=154;
  for(let i=0;i<1024;i++){
    const a=(i/1024-.5)*Math.PI*2;
    const u=Math.abs(a)<Math.PI/2?Math.sin(a):Math.sign(a)*(.92-.08*Math.cos(a));
    tex.drawImage(image,cx+half*u,36,1,421,i,0,1,421);
  }
  tex.fillStyle='#212020';
  tex.fillRect(0,0,226,421);
  tex.fillRect(798,0,226,421);
  // A gold reverse print becomes visible halfway through a turn.
  for(const x of [0,1024]){
    tex.textAlign='center';tex.fillStyle='#ddc386';tex.font='italic 86px Anton';
    for (const y of [106,279]) tex.fillRect(x-93,y,186,3);
    tex.fillText('993',x,221);
    tex.font='20px monospace';tex.fillText('CELESTYAL',x,255);
  }
  const shade=g.createLinearGradient(cx-half,0,cx+half,0);
  for(const [x,color] of [[0,'#0009'],[.11,'#ffffff25'],[.27,'#fff0'],[.67,'#0001'],[.9,'#000b'],[1,'#fff3']])shade.addColorStop(x,color);
  const strips=Array.from({length:half*2},(_,i)=>Math.asin((i+.5-half)/half)/(2*Math.PI)+.5);
  button.classList.add('ready');
  let previous=-1;
  const spin=scene(button,t=>{
    const f=t%7;
    const phase=ease(f,.15,2.7);
    if(phase===previous)return;
    previous=phase;
    g.clearRect(0,0,313,740);g.drawImage(image,0,0);
    if(phase===0||phase===1)return;
    g.save();
    g.globalAlpha=Math.min(1,phase*18,(1-phase)*18);
    strips.forEach((angle,i)=>{
      const x=Math.floor(((angle+1-phase)%1)*1024);
      g.drawImage(texture,x,0,1,421,cx-half+i,36,1,421);
    });
    g.fillStyle=shade;g.fillRect(cx-half,36,half*2,421);
    g.restore();
  },30);
  function turn(){spin(.15);}
  button.onclick=turn;
  $('#drink').addEventListener('click',turn);
}
const coolerObserver=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)return;
  coolerObserver.disconnect();
  const img=$('#can img');
  img.src=img.dataset.src;
  Promise.all([img.decode(),document.fonts.load('86px Anton')]).then(cylinder).catch(()=>{});
},{rootMargin:'500px'});
coolerObserver.observe($('#can'));
eyelid();

// Original pixel characters drawn joint by joint, on a 168 × 142 grid.
function couple() {
  const button=$('#kiss'), c=$('#kiss canvas'), g=c.getContext('2d');
  const ink='#170f20', skin='#ffd8c1', shadow='#e59f91', white='#fdf7ff';
  const jacket='#302839', lilac='#aea7c7', red='#ff527d';
  function rect(x,y,w,h,color) {
    g.fillStyle=color;
    g.fillRect(Math.round(x),Math.round(y),w,h);
  }
  // Raster lines and ellipses deliberately keep hard pixel edges.
  function line(x,y,x2,y2,size,color) {
    const n=Math.max(Math.abs(x2-x),Math.abs(y2-y),1);
    for(let i=0;i<=n;i++)rect(x+(x2-x)*i/n-size/2,y+(y2-y)*i/n-size/2,size,size,color);
  }
  function oval(x,y,w,h,color) {
    for(let i=-h;i<=h;i++){
      const r=Math.round(w*Math.sqrt(1-i*i/(h*h)));
      rect(x-r,y+i,2*r+1,1,color);
    }
  }
  function heart(x,y,s) {
    ['0110110','1111111','1111111','0111110','0011100','0001000'].forEach((row,j)=>{
      [...row].forEach((v,i)=>{if(v==='1')rect(x+i*s,y+j*s,s,s,red);});
    });
    rect(x+s,y+s,s,s,white);
  }
  function arm(x,y,ex,ey,hx,hy) {
    for(const [w,color] of [[10,ink],[7,jacket]]) {
      line(x,y,ex,ey,w,color);line(ex,ey,hx,hy,w,color);
    }
    oval(hx,hy,4,4,ink);oval(hx,hy,3,3,skin);
    rect(hx-2,hy+2,4,1,shadow);
  }
  function foot(x,y,dir) {
    oval(x+dir*2,y,7,4,ink);
    rect(x-5+dir*2,y-2,11,4,lilac);
    rect(x-6+dir*2,y+1,13,2,white);
    rect(x-2,y-3,5,1,white);
  }
  function body(x,y,girl,reach,shy) {
    const hip=98;
    for(const dir of [-1,1]){
      const knee=x+dir*6, ankle=x+dir*8-(girl&&dir<0?6*reach:0);
      const lift=girl&&dir<0?8*reach:0;
      line(knee,hip,ankle,122-lift,11,ink);
      line(knee,hip,ankle,122-lift,7,'#282434');
      line(knee-2,hip,ankle-2,119-lift,1,'#494158');
      foot(ankle,124-lift,dir);
    }
    oval(x,y+5,16,10,ink);
    rect(x-15,y,31,100-Math.round(y),ink);
    rect(x-13,y,27,97-Math.round(y),jacket);
    rect(x-12,94,25,3,'#211b2c');
    line(x-10,y,x,y+7,2,'#51435d');line(x,y+7,x+10,y,2,'#51435d');
    for(const d of [-1,1])line(x+d*4,y+6,x+d*4,y+14,1,lilac);
    line(x-9,91,x-5,87,1,'#50455c');line(x+9,91,x+5,87,1,'#50455c');
    if(girl) {
      arm(x-12,y+4,x-17,87,x-14,99);
      arm(x+12,y+3,x+16,85-5*reach,x+19+5*reach,94-13*reach);
    } else {
      arm(x-12,y+5,x-16,89,x-15,100);
      arm(x+12,y+4,x+17,88-8*shy,x+16-2*shy,99-38*shy);
    }
  }
  function face(x,y,girl,kiss,blush,blink,surprise) {
    const hair=girl?'#eeeaf6':'#3e2b37',dark=girl?lilac:'#261b2a';
    oval(x,y-3,25,25,ink);oval(x,y-4,24,23,hair);
    oval(x,y+4,22,19,ink);oval(x,y+4,21,18,shadow);
    oval(x,y+4,20,16,skin);
    const shift=girl?6:-3;
    for(const d of [-1,1]) {
      const px=x+d*8+shift;
      if(blink){
        line(px-3,y+6,px,y+4,2,ink);line(px,y+4,px+3,y+6,2,ink);
      }else{
        const r=surprise?5:4;
        oval(px,y+5,3,r,ink);oval(px,y+5,2,r-1,white);
        oval(px+(girl?1:-1),y+5,2,2,ink);
        rect(px-1,y+3,2,2,white);
        line(px-3,y-r-1,px+3,y-r-2,1,dark);
      }
      g.globalAlpha=girl?.65:blush;
      oval(px+2*d,y+12,5,3,'#ff7784');
      for(let j=-1;j<2;j++)line(px+j*3+2*d,y+11,px+j*3+2*d-1,y+13,1,'#c6445b');
      g.globalAlpha=1;
    }
    const mx=x+shift*1.6;
    if(girl&&kiss) {
      rect(x+19,y+8,5,2,'#bc5167');rect(x+21,y+7,2,4,'#e06e7a');
    }else if(surprise)oval(mx,y+14,2,2,'#923f54');
    else {rect(mx-2,y+14,5,1,ink);rect(mx+3,y+13,1,1,ink);}
    // Separate locks with two tones and broken specular highlights.
    oval(x,y-13,22,12,hair);
    for(let i=-3;i<=3;i++) {
      const len=[15,10,7,12,8,11,15][i+3];
      const px=x+i*6;
      for(let j=0;j<len;j++){
        const w=Math.ceil(7*(1-j/len));
        rect(px-3-j*.17,y-14+j,w+1,1,dark);
        rect(px-3-j*.17,y-14+j,w,1,hair);
      }
      rect(px-2,y-18+(i*i>>1),4,2,girl?white:'#664755');
    }
    for(const d of [-1,1]){
      if(girl&&d>0)continue;
      line(x+d*21,y-11,x+d*22,y+9,6,dark);
      line(x+d*21,y-11,x+d*21,y+6,4,hair);
    }
    if(!girl) {
      line(x-8,y-24,x-14,y-31,3,dark);
      line(x-14,y-31,x-20,y-29,2,dark);
      line(x+11,y-20,x+21,y-26,3,hair);
    }
  }
  function draw(time) {
    const t=time%7.6, breathe=Math.sin(time*3);
    const reach=ease(t,1.1,2.25)-ease(t,3.15,4.35);
    const surprise=t>2.05&&t<3.6;
    const shy=ease(t,2.3,3.8)-ease(t,5.4,6.65);
    const blush=ease(t,2.1,2.75)-ease(t,5.8,7.3);
    const x=48+18*reach,y=55+breathe-8*reach;
    const bx=108+2*shy, by=48-breathe-3*Number(surprise)+3*shy;
    g.clearRect(0,0,168,142);
    oval(81,129,60,4,'#150e22');
    for(let i=0;i<5;i++){
      const dx=x-20+i*7;
      const end=dx-7-8*reach+2*Math.sin(time*2+i);
      line(dx,y-5,end,93-i%2*4,11,ink);
      line(dx,y-5,end,93-i%2*4,9,lilac);
      line(dx,y-5,end,90-i%2*4,6,'#e2ddef');
    }
    body(108,70-breathe,false,0,shy);
    body(48+12*reach,74-6*reach,true,reach,0);
    face(bx,by,false,false,blush,(t>.64&&t<.8)||shy>.93,surprise);
    face(x,y,true,reach>.89,0,reach>.45||t>4.5,false);
    if(t>2&&t<5.4) {
      const rise=(t-2)*6;
      heart(70,23-rise,2);
      if(t>2.6)heart(57,32-rise,1);
    }
    if(surprise) {
      line(138,15,135,25,3,white);rect(133,29,3,3,red);
      line(147,19,141,27,3,white);rect(138,31,3,3,red);
    }
  }
  button.classList.add('ready');
  const replay=scene(button,draw,16,2.8);
  button.onclick=()=>replay(.8);
}
const coupleObserver=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)return;
  coupleObserver.disconnect();
  couple();
},{rootMargin:'500px'});
coupleObserver.observe($('#kiss'));
