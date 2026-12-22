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
  button.onclick = () => panels(button.getAttribute('aria-expanded') === 'true' ? null : button.id);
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
  seek.max = audio.duration;
  seek.disabled = false;
};
audio.ontimeupdate = () => {
  seek.value = audio.currentTime;
  $('output').textContent = time(audio.currentTime) + ' / ' + time(audio.duration || 0);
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
  if (!audio.paused) return audio.pause();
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

// Fictional rounds, never presented as live FACEIT data.
function match() {
  const won = rand(13), lost = 1 + rand(12);
  const rounds = won + lost;
  const history = Array.from({length:rounds}, (_,i) => i < won);
  for (let i=rounds-1; i>0; i--) {
    const j = rand(i+1);
    [history[i], history[j]] = [history[j], history[i]];
  }
  $('#rounds').innerHTML = Array.from({length:24}, (_,i) =>
    '<i class="' + (i >= rounds ? '' : history[i] ? 'win' : 'loss') + '"></i>').join('');
  const kills = 1 + rand(Math.min(25, rounds * 3));
  const deaths = 1 + rand(rounds);
  $('#score').textContent = won + " : " + lost;
  $('#stats').innerHTML = '<div><small>K / D</small>' + kills + ' / ' + deaths +
    '</div><div><small>HS</small>' + Math.round(100*rand(kills+1)/kills) +
    '%</div><div><small>ELO</small>' + (1531 + rand(170)) + '</div>';
  const enemy = ['bot_Ivan', 'ZXC', 'eco_king', 'курица'][rand(4)];
  $('#feed').innerHTML = 'Celestyal [AK-47] ' + enemy + '<br>' +
    ['Ангел [♡] Celestyal','bot_Ivan [KNIFE] Celestyal','Celestyal [FLASH] вся команда'][rand(3)];
}
$('#reroll').onclick = match;
match();

const test = $('#test');
let waiting, start;
function record() {
  const best = Number(storage.get('reaction'));
  if (best) $('#best').textContent = 'Рекорд на устройстве · ' + best + ' мс';
}
record();
function resetTest(text) {
  clearTimeout(waiting);
  waiting = start = null;
  test.classList.remove('go');
  test.textContent = text;
}
test.onclick = () => {
  if (waiting) return resetTest('Рано! Ещё раз');
  if (start) {
    const ms = Math.round(performance.now()-start);
    if (ms > 0 && ms < (Number(storage.get('reaction')) || Infinity)) storage.set('reaction', ms);
    record();
    return resetTest(ms + ' мс · Ещё раз');
  }
  test.textContent = 'Жди сигнала…';
  waiting = setTimeout(() => {
    waiting = null;
    test.classList.add('go');
    test.textContent = 'Огонь!';
    start = performance.now();
  }, 1300+rand(3000));
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (waiting || start)) resetTest('Начать тест');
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
$('#letter').onclick = () => $('dialog').showModal();
$('dialog button').onclick = () => $('dialog').close();

let cans = 0;
$('#drink').onclick = () => {
  const lines = ['Руки быстрее мышки.', 'Теперь вижу звук.', 'Пора налить воды.', 'Вода. Наконец-то.'];
  $('#dose').textContent = lines[cans++ % lines.length];
};
const excuses = ['У меня 300 пинга.', 'Кот держал шифт.', 'Солнце в глаза. В три ночи.', 'Я думал, он свой.', 'Ангел написала.', 'Это была разминка.', 'Звук сзади был спереди.'];
$('#roll').onclick = () => {
  const options = excuses.filter(x => x !== $('#reason').textContent);
  $('#reason').textContent = options[rand(options.length)];
};
let number = 1000;
function question() {
  $('#task').textContent = number + ' − 7';
  const options = [number-6,number-9];
  options.splice(rand(3),0,number-7);
  $('#answers').replaceChildren(...options.map(value => {
    const button = document.createElement('button');
    button.textContent = value;
    button.onclick = () => {
      if (value === number-7) {
        number = value;
        $('#streak').textContent = number < 9 ? 'Дошёл до конца!' : 'Подряд · ' + (1000-number)/7;
        if (number < 9) number = 1000;
      } else {
        $('#streak').textContent = 'Было ' + (number-7) + '. Сначала!';
        number = 1000;
      }
      question();
    };
    return button;
  }));
}
question();
function secret() {
  toast(document.body.classList.toggle('zxc') ? 'ZXC ON' : 'ZXC OFF');
  const active = document.body.classList.contains('zxc');
  $('#emblem').setAttribute('aria-pressed',active);
  $('#emblem span').textContent = active ? 'ON' : 'OFF';
  spectrum();
}
$('#emblem').onclick = secret;
let keys='', taps=0, timer;
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') panels();
  keys = (keys + e.key.toLowerCase()).slice(-3);
  if (keys === 'zxc' || keys === 'ячс') secret();
});
$('.brand').onclick = () => {
  clearTimeout(timer);
  if (++taps === 7) { secret(); taps = 0; }
  timer = setTimeout(() => taps = 0, 1800);
};
