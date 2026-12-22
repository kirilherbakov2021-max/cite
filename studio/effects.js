import {animate} from 'framer-motion';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
const one=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const fine=matchMedia('(hover:hover) and (pointer:fine)');
const moving=()=>!document.body.classList.contains('still');
const mask=one('#mask'), mode=one('#mode'), inspect=one('#inspect');
const video=one('#mist');
const visible=new Set(), mounts=new Map();
let capable, world, cover=false, animated;
let requested=false;
let economical=!!navigator.connection?.saveData || navigator.deviceMemory<3 || navigator.hardwareConcurrency<4;

function available(){
  if(capable!==undefined)return capable && (!economical || requested);
  if(economical&&!requested)return false;
  const gl=document.createElement('canvas').getContext('webgl2');
  capable=!!gl;
  const ext=gl?.getExtension('WEBGL_debug_renderer_info');
  if(ext && /swiftshader|llvmpipe|software renderer/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)))economical=true;
  if(economical)document.documentElement.classList.add('economy');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return capable && (!economical || requested);
}
function sync(){
  const enabled=moving()&&!document.hidden;
  for(const host of all('[data-model]')){
    const run=enabled&&visible.has(host)&&!(host===mask&&cover);
    host.dataset.run=run?'yes':'no';
    host.dispatchEvent(new Event('run'));
    if(!run||mounts.has(host)||!available())continue;
    mounts.set(host,null);
    world??=import(new URL('./world.js?v=4',import.meta.url).href);
    world.then(({mount})=>{
      if(!moving()){mounts.delete(host);return;}
      mounts.set(host,mount(host));
    }).catch(()=>host.classList.remove('loaded'));
  }
  if(enabled && visible.has(mask) && !cover && mask.classList.contains('loaded') && fine.matches && !economical){
    if(!video.src)video.src=new URL('./mist.webm',import.meta.url);
    video.play().catch(()=>{});
  }else video.pause();
  const loaded=mask.classList.contains('loaded');
  mode.hidden=!moving()||(!loaded&&(!economical||capable===false));
  mode.disabled=!loaded&&requested;
  mode.textContent=loaded?(cover?'Маска / 3D':'Обложка / 2D'):(requested?'Загрузка…':'Включить 3D');
  inspect.hidden=!moving()||!inspect.firstElementChild.classList.contains('loaded');
}
const io=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.isIntersecting)visible.add(entry.target);
    else visible.delete(entry.target);
  }
  sync();
});
for(const host of all('[data-model]')){
  io.observe(host);
  new MutationObserver(sync).observe(host,{attributes:true,attributeFilter:['class']});
}
mode.onclick=()=>{
  if(!mask.classList.contains('loaded')){
    requested=true;
    sync();
    if(capable===false)message('WebGL 2 недоступен');
    return;
  }
  cover=!cover;
  one('.hero').classList.toggle('original',cover);

  sync();
};
function spin(){inspect.firstElementChild.dataset.spin=performance.now();}
inspect.onpointerenter=spin;
inspect.onclick=spin;
document.addEventListener('visibilitychange',sync);

let sequence,reticleFrame;
function bindAnimations(){
  sync();
  if(animated===moving())return;
  animated=moving();
  sequence?.revert();
  if(!animated){
    document.body.classList.remove('aiming');
    cancelAnimationFrame(reticleFrame);reticleFrame=0;
    return;
  }
  sequence=gsap.context(()=>{
    for(const section of all('main>section:not(.hero)')){
      const items=section.querySelectorAll('#emblem,.bio,.map,.stats,.reaction,#kiss,#love .split>div,.jokes>div,.links a,#links>div:first-child');
      ScrollTrigger.create({trigger:section,start:'top 89%',once:true,onEnter:()=>{
        gsap.fromTo(items,{y:32,scale:.98,opacity:.2},{y:0,scale:1,opacity:1,duration:.72,stagger:.07,ease:'power3.out',clearProps:'opacity,transform'});
      }});
    }
    if(fine.matches&&innerWidth>760){
      gsap.to('#showcase',{yPercent:11,opacity:.15,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom 18%',scrub:.4}});
      gsap.to('#wind',{yPercent:-14,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
    }
  });
}
new MutationObserver(bindAnimations).observe(document.body,{attributes:true,attributeFilter:['class']});
bindAnimations();

const reticle=one('#reticle');
let x=0,y=0,tx=0,ty=0;
function follow(){
  x+=(tx-x)*.28;y+=(ty-y)*.28;
  reticle.style.transform='translate3d('+x+'px,'+y+'px,0)';
  reticleFrame=Math.abs(x-tx)+Math.abs(y-ty)>.1?requestAnimationFrame(follow):0;
}
document.addEventListener('pointermove',e=>{
  if(!fine.matches||!moving()||e.pointerType!=='mouse')return;
  if(!document.body.classList.contains('aiming')){
    x=e.clientX;y=e.clientY;
    document.body.classList.add('aiming');
  }
  tx=e.clientX;ty=e.clientY;
  reticle.classList.toggle('hot',!!e.target.closest('button,a,input,summary'));
  if(!reticleFrame)follow();
},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>document.body.classList.remove('aiming'));
for(const button of all('.actions a,#copy,#letter,#roll,#drink,.brand')){
  button.addEventListener('pointermove',e=>{
    if(!moving()||!fine.matches)return;
    const r=button.getBoundingClientRect();
    button.style.translate=(e.clientX-r.left-r.width/2)*.09+'px '+(e.clientY-r.top-r.height/2)*.18+'px';
  });
  button.addEventListener('pointerleave',()=>button.style.translate='');
}
for(const a of all('.links a')){
  a.title='Открыть '+a.querySelector('small').textContent+' ↗';
}
one('#terrain').addEventListener('round',()=>{
  if(!moving()||document.hidden)return;
  const marker=one('[data-point="'+one('#terrain').dataset.site+'"]');
  marker.animate([{boxShadow:'0 0 0 0 #ffcf9cdd'},{boxShadow:'0 0 0 48px #ffcf9c00'}],{duration:900});
  animate(one('#score'),{y:[8,0],opacity:[.62,1],color:['#ff5264','#f6f4f1']},{duration:.38});
  animate(one('#feed'),{opacity:[.42,1]},{duration:.48});
});
function glitch(){
  if(moving()&&!document.hidden&&visible.has(mask)){
    one('h1').animate([{textShadow:'none'},{textShadow:'-5px 0 #f43,4px 0 #54acff',transform:'skew(-7deg)'},{textShadow:'none'}],{duration:210,easing:'steps(3)'});
  }
  setTimeout(glitch,12000+Math.random()*18000);
}
glitch();

let sound;
function chime(){
  if(!window.AudioContext||!Number(one('#volume').value))return;
  sound??=new AudioContext();
  sound.resume().catch(()=>{});
  for(const [i,n] of [659,988,1318].entries()){
    const at=sound.currentTime+i*.092;
    const gain=sound.createGain(), oscillator=sound.createOscillator();
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(.052*Number(one('#volume').value),at+.024);
    gain.gain.exponentialRampToValueAtTime(.0001,at+.55);
    oscillator.frequency.value=n;
    oscillator.connect(gain).connect(sound.destination);
    oscillator.start(at);oscillator.stop(at+.58);
  }
}
function message(text){
  one('#toast').textContent=text;
  setTimeout(()=>{if(one('#toast').textContent===text)one('#toast').textContent='';},1600);
}
one('#kiss').addEventListener('click',()=>{
  chime();
  if(!moving()){message('Для Ангела ♡');return;}
  for(let i=0;i<16;i++){
    const el=document.createElement('span');
    el.className='floating-heart';
    el.setAttribute('aria-hidden','true');
    el.textContent=i%3?'♥':'♡';
    one('#kiss').append(el);
    const dx=Math.cos(i*2.4)*(55+Math.random()*110);
    el.animate([{opacity:0},{opacity:1,offset:.21},{transform:'translate('+dx+'px,-155px) rotate('+dx/3+'deg)',opacity:0}],{duration:950+Math.random()*600,delay:i*24}).onfinish=()=>el.remove();
  }
});
let fill=0;
one('#drink').addEventListener('click',()=>{
  fill=fill%4+1;
  one('#level i').style.transform='scaleX('+fill/4+')';
  message(fill===4?'Стакан полон · пора за водой':fill*25+'% · налито');
});
