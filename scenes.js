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

// Composite far arcs, Blender lettering and near arcs, in depth order.
function orbit(){
  const target=$('#emblem'), img=target.querySelector('img'), canvas=target.querySelector('canvas');
  const g=canvas.getContext('2d');
  const tau=Math.PI*2;
  let speed=1, phase=0, last=0;
  scene(target,t=>{
    const dt=t-last;last=t;
    speed+=((target.matches(':hover')?1.8:1)-speed)*Math.min(1,dt*4);
    phase+=dt*speed;
    g.clearRect(0,0,1000,650);
    const purple=target.getAttribute('aria-pressed')==='true';
    for(const front of [false,true]){
      if(front)g.drawImage(img,0,0,1000,650);
      for(let j=0;j<3;j++){
        const a=phase*(j===1?-.82:1+j*.35)+j*2;
        const r=[463,405,435][j], h=84+32*Math.sin(a*.52+j);
        const color=j===1?'#bdccdb':purple?'#ab69ff':'#ff2445';
        g.save();
        g.translate(505,321);
        g.rotate(-.28+.125*Math.sin(a*.37)+j*.045);
        g.scale(1,h/r);
        g.beginPath();
        g.arc(0,0,r,front?0:Math.PI,front?Math.PI:tau);
        g.restore();
        g.save();
        g.globalAlpha=front?1:.56;
        g.lineWidth=j===2?1:4;
        g.strokeStyle=color;
        g.stroke();
        g.lineWidth=1;
        g.strokeStyle='#fff9';g.stroke();
        g.translate(505,321);
        g.rotate(-.28+.125*Math.sin(a*.37)+j*.045);
        for(let i=0;i<42;i++){
          const u=a-i*.008*(j===1?-1:1);
          if((Math.sin(u)>0)!==front)continue;
          g.globalAlpha=(1-i/42)**2;
          g.beginPath();g.arc(Math.cos(u)*r,Math.sin(u)*h,i?3:7,0,tau);
          g.fillStyle=i?color:'#fff';
          if(!i){const halo=g.createRadialGradient(Math.cos(u)*r,Math.sin(u)*h,1,Math.cos(u)*r,Math.sin(u)*h,23);
            halo.addColorStop(0,color);halo.addColorStop(1,color+'00');
            g.fillStyle=halo;g.fillRect(Math.cos(u)*r-23,Math.sin(u)*h-23,46,46);g.fillStyle='#fff';}
          g.fill();
        }
        g.restore();
      }
    }
  },40);
  target.classList.add('orbit-ready');
}
$('#emblem img').decode().then(orbit).catch(()=>{});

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


// Original pixel characters drawn joint by joint, on a 168 × 142 grid.
function couple() {
  const button=$('#kiss'), c=$('#kiss canvas'), stage=c.getContext('2d');
  // Rasterize each face upright. Rotate the finished sprite with nearest-neighbour sampling.
  const sprite=document.createElement('canvas');
  sprite.width=sprite.height=64;
  const layer=sprite.getContext('2d');
  stage.imageSmoothingEnabled=false;
  let g=stage;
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
  function body(x,y,girl,reach,shy,step=0) {
    const hip=98;
    for(const dir of [-1,1]){
      const knee=x+dir*6, ankle=girl?44+dir*8+10*ease(step,dir>0?0:.45,dir>0?.55:1)-(dir<0?14*reach:0):x+dir*8;
      const lift=girl?(dir<0?13*reach:1*reach)+5*Math.sin(Math.PI*ease(step,dir>0?0:.45,dir>0?.55:1)):0;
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
      if(shy<=.01)arm(x+12,y+4,x+18,87,x+16,99);
    }
  }
  function face(x,y,girl,kiss,blush,blink,surprise) {
    const hair=girl?'#eeeaf6':'#3e2b37',dark=girl?lilac:'#261b2a';
    oval(x,y-3,25,25,ink);oval(x,y-4,24,23,hair);
    oval(x,y+4,22,19,ink);oval(x,y+4,21,18,shadow);
    oval(x,y+4,20,16,skin);
    const shift=girl?6:-3;
    for(const d of [-1,1]) {
      if(girl&&kiss&&d>0)continue;
      const px=girl&&kiss?x+8:x+d*8+shift;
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
      rect(x+19,y+8,6,2,'#bc5167');rect(x+21,y+7,2,4,'#e06e7a');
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
    const t=time%8.6, breathe=Math.sin(time*2.7);
    const step=ease(t,.75,1.52)-ease(t,3.8,4.7);
    const reach=ease(t,1.33,2.25)-ease(t,2.98,3.87);
    const contact=ease(t,2,2.25)-ease(t,2.98,3.26);
    const jump=ease(t,2.19,2.38)-ease(t,2.38,2.77);
    const surprise=t>2.19&&t<3.36;
    const shy=ease(t,2.74,4.07)-ease(t,6.1,7.47);
    const blush=ease(t,2.2,3.25)-ease(t,6.4,8.05);
    const base=44+10*step, lift=3*Math.sin(step*Math.PI);
    const x=base+11*reach,y=55+breathe-6*reach-lift;
    const bx=108+2*jump-3*shy, by=48-breathe-3*jump+3*shy;
    g.clearRect(0,0,168,142);
    for(const center of [base,108]){
      oval(center,129,24,4,'#1c112c');oval(center,128,18,3,'#0e0716');
    }
    for(let i=0;i<5;i++){
      const dx=x-20+i*7;
      const end=dx-7-13*reach+3*Math.sin(time*2+i*.45);
      line(dx,y-5,end,93-i%2*4,11,ink);
      line(dx,y-5,end,93-i%2*4,9,lilac);
      line(dx,y-5,end,90-i%2*4,6,'#e2ddef');
    }
    body(108,70-breathe-jump*2,false,0,shy);
    body(base+3*reach,74-6*reach-lift,true,reach,0,step);
    function head(cx,cy,angle,girl,...expression){
      layer.clearRect(0,0,64,64);
      g=layer;
      face(32,32,girl,...expression);
      if(girl)heart(11,22,1);
      g=stage;
      stage.save();
      stage.translate(Math.round(cx),Math.round(cy)+18);
      stage.rotate(angle);
      stage.drawImage(sprite,-32,-50);
      stage.restore();
    }
    head(bx,by,.09*jump-.13*shy,false,false,blush,(t>.64&&t<.8)||shy>.93,surprise);
    head(x,y,.115*reach-.09*Math.sin(step*Math.PI),true,contact>.2,0,reach>.49||(t>4.5&&t<6.2),false);
    if(shy>.01)arm(120,74,126,87-7*shy,124-4*shy,99-36*shy);
    for(let i=0;i<3;i++){
      const age=t-2.23-i*.37;
      if(age<=0||age>=2.6)continue;
      g.globalAlpha=ease(age,0,.18)-ease(age,1.8,2.6);
      heart(74+i*11+Math.sin(age*3)*3,21-age*7,i?1:2);
      g.globalAlpha=1;
    }
    if(surprise){
      g.globalAlpha=ease(t,2.19,2.31)-ease(t,3,3.36);
      for(let i=0;i<3;i++)line(136+2*i,32+i*5,141+4*i,23+i*8,2,i===1?red:white);
      g.globalAlpha=1;
    }
  }
  button.classList.add('ready');
  const replay=scene(button,draw,30,2.8);
  button.onclick=()=>replay(.4);
}
const coupleObserver=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)return;
  coupleObserver.disconnect();
  couple();
},{rootMargin:'500px'});
coupleObserver.observe($('#kiss'));

// Use the author's hosted viewer. Never request the model files directly.
function karambit(){
  const panel=$('#blade'), frame=$('#blade iframe'), status=$('#blade small');
  const poster='3D недоступно · открыто превью';
  let visible=false, api, script, timer, generation=0, spinning;
  function reset(){
    generation++;
    clearTimeout(timer);
    timer=null;
    api=null;
    panel.classList.remove('ready');
    frame.removeAttribute('src');
    frame.tabIndex=-1;
  }
  function load(){
    const token=++generation;
    status.textContent='Загрузка 3D…';
    function fail(){
      if(token!==generation)return;
      status.textContent=poster;
      reset();
    }
    timer=setTimeout(fail,25000);
    script??=new Promise((resolve,reject)=>{
      const tag=document.createElement('script');
      tag.src='https://static.sketchfab.com/api/sketchfab-viewer-1.12.1.js';
      tag.crossOrigin='anonymous';
      tag.integrity='sha384-9zoKPFaCdLZWOanLWfvsW1wp8ElBsVLSumafwhJrv3OzVRd41q3iDZmXhWiinYP5';
      tag.onload=resolve; tag.onerror=reject;
      document.head.append(tag);
    });
    script.then(()=>{
      if(token!==generation)return;
      const viewer=new window.Sketchfab(frame);
      viewer.init('43e317035ca84ba89a598a6be6698eac',{
        transparent:1,autostart:1,autospin:spinning?.65:0,ui_infos:0,ui_controls:0,ui_hint:0,ui_stop:0,
        success(client){
          if(token!==generation)return;
          api=client;
          api.addEventListener('viewerready',()=>{
            if(token!==generation)return;
            clearTimeout(timer);
            panel.classList.add('ready');
            status.textContent='Потяни, чтобы повернуть';
            sync();
          });
          api.start();
        },error:fail
      });
    }).catch(fail);
  }
  function sync(){
    const modal=panel.matches(':modal');
    const animate=!document.body.classList.contains('still');
    const run=!document.hidden&&(modal||(visible&&animate));
    frame.tabIndex=modal?0:-1;
    if(spinning!==animate){reset();spinning=animate;}
    if(!run){if(api)api.stop();return;}
    if(api){api.start();return;}
    if(!frame.hasAttribute('src')&&status.textContent!==poster&&!timer)load();
  }
  $('#inspect').onclick=()=>{
    panel.removeAttribute('open');
    panel.showModal();
    if(status.textContent===poster){timer=null;status.textContent='';}
    sync();
  };
  $('#blade .blade-bar button').onclick=()=>panel.close();
  panel.onclose=()=>{panel.show();sync();$('#inspect').focus({preventScroll:true});};
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe($('.gun'));
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(()=>{
    if(spinning===document.body.classList.contains('still'))sync();
  }).observe(document.body,{attributes:true,attributeFilter:['class']});
}
karambit();
