'use strict';
const $ = selector => document.querySelector(selector);
const rand = n => Math.floor(Math.random() * n);
const pad = n => String(n).padStart(2, '0');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const storage = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch {} }
};
let notice;
function toast(message) {
  $('#toast').textContent = message;
  clearTimeout(notice);
  notice = setTimeout(() => $('#toast').textContent = '', 2000);
}

// Header panels are mutually exclusive.
function panels(id) {
  $('header').classList.toggle('open', id === 'menu');
  $('#player').hidden = id !== 'expand';
  for (const name of ['menu', 'expand']) {
    $('#' + name).setAttribute('aria-expanded', String(id === name));
  }
}
for (const button of [$('#expand'), $('#menu')]) {
  button.onclick = e => {
    const id=button.getAttribute('aria-expanded')==='true'?null:button.id;
    panels(id);
    if(id && e.detail===0) $(id==='menu'?'nav a':'#tracks button').focus();
  };
}
document.addEventListener('click', e => {
  if (!e.target.closest('#player, .sound, #menu')) panels();
});
function header() { $('header').classList.toggle('scrolled', scrollY > 24); }
addEventListener('scroll', header, {passive:true});
header();

// Audio stays unloaded until the visitor starts playback.
const audio = $('audio');
const seek = $('#seek');
const volume = $('#volume');
volume.value = storage.get('volume') ?? '0.55';
audio.volume = Number(volume.value);
volume.oninput = () => {
  audio.volume = Number(volume.value);
  storage.set('volume', volume.value);
};
function time(t) { return Math.floor(t/60) + ':' + pad(Math.floor(t%60)); }
audio.onloadedmetadata = () => {
  const resume=Number(storage.get('position'+currentTrack));
  if(resume>0 && resume<audio.duration)audio.currentTime=resume;
  seek.max = audio.duration;
  seek.disabled = false;
};
audio.ontimeupdate = () => {
  seek.value = audio.currentTime;
  if(!audio.duration)return;
  const second=Math.floor(audio.currentTime);
  if(second!==savedSecond){
    savedSecond=second;
    storage.set('position'+currentTrack,second);
  }
  $('#position').textContent = time(audio.currentTime) + ' / ' + time(audio.duration || 0);
};
seek.oninput = () => audio.currentTime = Number(seek.value);
const ctx = $('#expand canvas').getContext('2d');
const samples = new Uint8Array(64);
let context, analyser, frame;
function spectrum() {
  cancelAnimationFrame(frame);
  const live = analyser && !audio.paused && !document.hidden && !document.body.classList.contains("still");
  if (live) analyser.getByteFrequencyData(samples);
  ctx.clearRect(0,0,96,44);
  ctx.fillStyle = document.body.classList.contains('zxc') ? '#bf91ff' : '#ff3048';
  for (let i=0; i<16; i++) {
    const h = live ? 4 + samples[i*2]/6.5 : 6 + (i*17)%30;
    ctx.fillRect(i*6,22-h/2,3,h);
  }
  if (live) frame = requestAnimationFrame(spectrum);
}
function playback() {
  document.body.classList.toggle('playing', !audio.paused);
  $('#play use').setAttribute('href', audio.paused ? '#i-play' : '#i-pause');
  $('#play').setAttribute('aria-label', audio.paused ? 'Включить музыку' : 'Пауза');
  spectrum();
}
audio.onplay = audio.onpause = playback;
document.addEventListener('visibilitychange', spectrum);
reduced.addEventListener('change', spectrum);
spectrum();
$('#play').onclick = async () => {
  if (!audio.paused) {storage.set('playing','0');return audio.pause();}
  if (!context && window.AudioContext && location.protocol !== 'file:') {
    try {
      context = new AudioContext();
      analyser = context.createAnalyser();
      analyser.fftSize = 128;
      context.createMediaElementSource(audio).connect(analyser).connect(context.destination);
    } catch { analyser = null; }
  }
  context?.resume().catch(() => {});
  try { await audio.play(); } catch { toast('Не удалось включить трек'); }
};

const playlist=[
  ['ethnic.mp3','ETHNIC (SPEED UP)','Defka, fiveal, афоня рекордс'],
  ['assets/mirage.mp3','MIRAGE','993 · Night loop'],
  ['assets/angel.mp3','ANGEL','993 · Piano loop']
];
const tracks=[...document.querySelectorAll('#tracks button')];
let currentTrack, savedSecond=-1;
function selectTrack(i) {
  currentTrack=i;
  storage.set('track',i);
  tracks.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));
  const [src,title,artist]=playlist[i];
  $('#trackName').textContent=tracks[i].textContent.toUpperCase();
  $('#trackTitle').textContent=title;
  $('#expand').setAttribute('aria-label',title+' · Выбор трека и громкость');
  $('#artist').textContent=artist;
  seek.disabled=true;
  seek.value=0;
  $('#position').textContent='0:00';
  savedSecond=-1;
  audio.src=src;
}
tracks.forEach((b,i)=>b.onclick=()=>{
  if(currentTrack!==i){audio.pause();selectTrack(i);}
  if(audio.paused)$('#play').click();
});
selectTrack([0,1,2].includes(Number(storage.get('track')))?Number(storage.get('track')):0);
audio.addEventListener('playing',()=>storage.set('playing','1'));
if(storage.get('playing')==='1'){
  audio.play().catch(()=>$('#play').setAttribute('aria-label','Продолжить воспроизведение'));
}

// MR12 simulation. The scoreboard, round strip and events share one history.
let game, matchVisible = false, roundClock, deadline=0;
const roundDuration=3800;
let remaining=roundDuration;
function counting(value) {
  return '<span data-count="'+value+'">'+value+'</span>';
}
let paused = storage.get('motion') === 'off' || reduced.matches;
function match() {
  game = {firstSide:!!rand(2),win:0,loss:0,kills:0,deaths:0,heads:0,elo:1531+rand(170),history:[]};
  remaining=roundDuration;
  deadline=0;
  const seed = 4+rand(5);
  for (let i=0;i<seed;i++) nextRound(i===seed-1);
  scheduleRound();
}
function ended() {
  return Math.max(game.win,game.loss)===13 || game.history.length===24;
}
function nextRound(render=true) {
  if (ended()) return;
  const won=rand(2)===1;
  const n=game.history.push(won);
  const attack=(n<=12)===game.firstSide;
  const kills=rand(won?4:3);
  const death=!won || rand(3)===0;
  const enemy=['bot_Ivan','ZXC','eco_king','mid_only'][rand(4)];
  game[won?'win':'loss']++;
  game.kills+=kills;
  game.deaths+=Number(death);
  game.heads+=rand(kills+1);
  const event=kills ? 'Celestyal [AK-47] '+enemy+(kills>1?' ×'+kills:'') :
    death ? enemy+' [AWP] Celestyal' : 'Celestyal [FLASH] выход на B';
  const site=rand(2)?'A':'B';
  if(!render)return;
  const terrain=$('#terrain');
  Object.assign(terrain.dataset,{site,event:attack===won?'blast':'defuse',at:performance.now()});

  const finish=attack===won?'Бомба взорвалась на '+site:'Бомба обезврежена на '+site;
  const outcome=ended() ? game.win===game.loss?'Ничья':won?'Победа':'Поражение' : won?'Раунд взят':'Раунд проигран';
  for (const [id,value] of [['#won',game.win],['#lost',game.loss]]) {
    const digit=$(id);
    if ((digit.lastElementChild||digit).textContent===String(value)) continue;
    const before=(digit.lastElementChild||digit).textContent;
    digit.textContent=value;
    if(before && !document.body.classList.contains('still') && matchVisible) {
      const old=document.createElement('span');
      old.setAttribute('aria-hidden','true');
      old.className='old-score';
      old.dataset.previous=before;
      const current=document.createElement('span');
      current.className='new-score';
      current.textContent=value;
      digit.replaceChildren(old,current);
      const finish=()=>{ if (digit.contains(old)) digit.textContent=value; };
      current.onanimationend=current.onanimationcancel=finish;
    }
  }
  $('#round').textContent=ended()?outcome:'Раунд '+n;
  $('#rounds').innerHTML=Array.from({length:24},(_,i)=>
    '<i class="'+(i>=n?'':game.history[i]?'win':'loss')+'"></i>').join('');
  $('#stats').innerHTML='<div><small>K / D</small>'+counting(game.kills)+' / '+counting(game.deaths)+
    '</div><div><small>HS</small>'+counting(Math.round(100*game.heads/Math.max(1,game.kills)))+
    '%</div><div><small>ELO</small>'+counting(game.elo)+'</div>';
  $('#feed').innerHTML='<div>'+event+'</div><div>'+finish+' · '+outcome+'</div>';
  if(matchVisible)terrain.dispatchEvent(new Event('round'));
}
function scheduleRound() {
  clearTimeout(roundClock);
  if(deadline)remaining=Math.max(0,deadline-performance.now());
  deadline=0;
  const bar=$('#roundTime i');
  const start=ended()?1:1-remaining/roundDuration;
  bar.getAnimations().forEach(a=>a.cancel());
  bar.style.transform='scaleX('+start+')';
  $('#pauseMatch').textContent=ended()?'Заново':paused?'Продолжить':'Пауза';
  if (!matchVisible || paused || document.hidden || ended()) return;
  deadline=performance.now()+remaining;
  if(!document.body.classList.contains('still')){
    bar.animate([{transform:'scaleX('+start+')'},{transform:'scaleX(1)'}],{duration:remaining,fill:'forwards'});
  }
  roundClock=setTimeout(()=>{
    remaining=roundDuration;
    deadline=0;
    nextRound();
    if (!document.body.classList.contains('still')) {
      $('#rounds i:nth-child('+game.history.length+')').animate(
        [{transform:'scaleY(2)'},{transform:'skew(-12deg)'}],{duration:480});
    }
    scheduleRound();
  },remaining);
}
$('#pauseMatch').onclick=()=>{
  if(ended()){paused=false;match();return;}
  paused=!paused;
  scheduleRound();
};
$('#reroll').onclick=match;
match();
new IntersectionObserver(([entry])=>{
  matchVisible=entry.isIntersecting;
  scheduleRound();
}).observe($('.match'));
document.addEventListener('visibilitychange',scheduleRound);
new MutationObserver(()=>{
  if(document.body.classList.contains('still')&&!paused){paused=true;scheduleRound();}
}).observe(document.body,{attributes:true,attributeFilter:['class']});

const test = $('#test');
let waiting, start;
const results=(storage.get('attempts')||storage.get('reaction')||'').split(',').map(Number).filter(x=>x>0&&Number.isFinite(x));
function record() {
  results.sort((a,b)=>a-b);
  results.splice(5);
  storage.set('attempts',results.join(','));
  const best=results[0];
  $('#records ol').innerHTML=results.length ? results.map((ms,i)=>'<li><small>№ '+(i+1)+'</small>'+ms+' мс</li>').join(''):'<li>Сыграй первый раунд</li>';
  if (best) $('#best').textContent = 'Рекорд на устройстве · ' + best + ' мс';
}
record();
function resetTest(text) {
  clearTimeout(waiting);
  waiting = start = null;
  test.classList.remove('go','waiting');
  test.textContent = text;
}
test.onclick = () => {
  if (waiting) return resetTest('Рано! Ещё раз');
  if (start) {
    const ms = Math.round(performance.now()-start);
    if(ms>0)results.push(ms);
    record();
    return resetTest(ms + ' мс · Ещё раз');
  }
  test.classList.add('waiting');
  test.textContent = 'Жди сигнала…';
  waiting = setTimeout(() => {
    waiting = null;
    test.classList.remove('waiting');
    test.classList.add('go');
    test.textContent = 'Огонь!';
    start = performance.now();
  }, 1300+rand(3000));
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (waiting || start)) resetTest('Проверить реакцию');
});

const since = new Date(2026,9,20).getTime();
const units = ['дней','часов','минут','секунд'];
const values = units.map(label => {
  const box = document.createElement('div');
  box.innerHTML = '<span></span><small>' + label + '</small>';
  $('#timer').append(box);
  return box.firstChild;
});
function tick() {
  const t = Math.max(0, Math.floor((Date.now()-since)/1000));
  [Math.floor(t/86400),Math.floor(t/3600)%24,Math.floor(t/60)%60,t%60].forEach((n,i) => {
    if (values[i].textContent !== pad(n)) values[i].textContent = pad(n);
  });
}
tick();
setInterval(tick, 1000);
$('#letter').onclick = () => $('#love dialog').showModal();
$('#love dialog button').onclick = () => $('#love dialog').close();

let cans = 0;
$('#drink').onclick = () => {
  const lines = ['Руки быстрее мышки.', 'Теперь вижу звук.', 'Пора налить воды.', 'Вода. Наконец-то.'];
  $('#dose').textContent = lines[cans++ % lines.length];
};
const excuses = ['Я чекал второй монитор.', 'Флешка была семейная. Ослепли все.', 'У меня коврик закончился.', 'Дал минус 99. Дальше сами.', 'Я сейвил гранату.', 'Мышь ушла в отпуск.', 'Он вышел без стука.', 'Я на радар смотрел.','У меня 300 пинга.', 'Кот держал шифт.', 'Солнце в глаза. В три ночи.', 'Я думал, он свой.', 'Ангел написала.', 'Это была разминка.', 'Звук сзади был спереди.'];
function share(){
  $('#share').href='https://t.me/share/url?'+new URLSearchParams({url:location.href.split('#')[0]+'#memes',text:'Почему я умер? '+$('#reason').textContent});
}
share();
$('#roll').onclick = () => {
  const options = excuses.filter(x => x !== $('#reason').textContent);
  $('#reason').textContent = options[rand(options.length)];
  share();
};
let number=Number(storage.get('calc'));
if(number<9||number>1000||(1000-number)%7!==0)number=1000;
if(number!==1000)$('#streak').textContent='Подряд · '+(1000-number)/7;
function question() {
  $('#task').textContent = number + ' − 7';
  const options = [number-6,number-9];
  options.splice(rand(3),0,number-7);
  $('#answers').replaceChildren(...options.map(value => {
    const button = document.createElement('button');
    button.textContent = value;
    button.onclick = () => {
      const correct=value===number-7;
      const keyboard=document.activeElement===button;
      if (correct) {
        number = value;
        $('#streak').textContent = number < 9 ? 'Дошёл до конца!' : 'Подряд · ' + (1000-number)/7;
        if (number < 9) number = 1000;
      } else {
        $('#streak').textContent = 'Было ' + (number-7) + '. Сначала!';
        number = 1000;
      }
      storage.set('calc',number);
      if(!document.body.classList.contains('still')){
        $('.calc').animate(correct?[{boxShadow:'inset 0 0 0 2px #c79fff'},{boxShadow:'inset 0 0 0 0 transparent'}]:
          [0,-5,5,-3,3,0].map(x=>({transform:'translateX('+x+'px)'})),{duration:360});
      }
      if(correct && number===951)toast('Семь раз по семь · ZXC');
      question();
      if(keyboard)$('#answers button').focus({preventScroll:true});
    };
    return button;
  }));
}
question();
function secret() {
  toast(document.body.classList.toggle('zxc') ? 'ZXC ON' : 'ZXC OFF');
  const active = document.body.classList.contains('zxc');
  storage.set('zxc',active?'1':'0');
  if(!document.body.classList.contains('still')){
    for(const el of [$('#emblem .orbit'),$('h1')]) el.animate(
      ['none','6px 0 #ff2341,-6px 0 #976cff','-4px 1px #ff2341,4px 1px #976cff','none'].map((textShadow,i)=>({textShadow,translate:(i===1?4:i===2?-4:0)+'px'})),
      {duration:320,easing:'steps(2)'});
  }
  $('#emblem').setAttribute('aria-pressed',active);
  $('#emblem small span').textContent = active ? 'ON' : 'OFF';
  spectrum();
}
$('#emblem').onclick = secret;
if(storage.get('zxc')==='1'){
  document.body.classList.add('zxc');
  $('#emblem').setAttribute('aria-pressed','true');
  $('#emblem small span').textContent='ON';
  spectrum();
}
function theme(light){
  document.body.classList.toggle('light',light);
  $('#theme').setAttribute('aria-pressed',String(light));
  $('#theme').textContent=light?'Тёмная тема':'Светлая тема';
}
theme(storage.get('theme')==='light');
$('#theme').onclick=()=>{
  const light=!document.body.classList.contains('light');
  storage.set('theme',light?'light':'dark');
  theme(light);
};
let keys='', taps=0, timer;
document.addEventListener('keydown', e => {
  if(e.key==='Escape'){
    const open=$('header button[aria-expanded=true]');
    panels();
    open?.focus();
  }
  keys = (keys + e.key.toLowerCase()).slice(-3);
  if (keys === 'zxc' || keys === 'ячс') secret();
});
$('.brand').onclick = () => {
  clearTimeout(timer);
  if (++taps === 7) { secret(); taps = 0; }
  timer = setTimeout(() => taps = 0, 1800);
};
