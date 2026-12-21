const skies = [...document.querySelectorAll('.sky')];
const hero = document.querySelector('.hero');
const gallery = document.querySelector('#gallery');
const largeArt = gallery.querySelector('img');
let current = 0;

function showWorld(index) {
  current = (index + skies.length) % skies.length;
  const image = skies[current];
  skies.forEach(sky => sky.classList.toggle('active', sky === image));
  hero.style.setProperty('--accent', image.dataset.accent);
  largeArt.src = image.src;
  largeArt.alt = image.alt;
  for (const el of document.querySelectorAll('.count')) el.textContent = '0' + (current + 1) + ' / 03';
  for (const el of document.querySelectorAll('.name')) el.textContent = image.dataset.name;
}

document.querySelectorAll('.next').forEach(btn => btn.onclick = () => showWorld(current + 1));
document.querySelectorAll('.prev').forEach(btn => btn.onclick = () => showWorld(current - 1));
document.querySelectorAll('.open-art').forEach(btn => btn.onclick = () => {
  showWorld(current);
  gallery.showModal();
});
gallery.querySelector('.dismiss').onclick = () => gallery.close();
for (const area of [hero, gallery]) {
  const enabled = () => area === gallery || hero.parentElement.classList.contains('arrived');
  area.addEventListener('keydown', event => {
    if (!enabled()) return;
    if (event.key === 'ArrowRight') showWorld(current + 1);
    if (event.key === 'ArrowLeft') showWorld(current - 1);
  });
  let start;
  area.addEventListener('touchstart', e => {
    start = enabled() && e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  area.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(55, Math.abs(dy) * 1.6)) showWorld(current - Math.sign(dx));
    start = null;
  }, {passive:true});
}

const stars = document.querySelector('.stars');
for (let n = 0; n < 48; n++) {
  const star = document.createElement('i');
  star.style.left = Math.random() * 100 + '%';
  star.style.top = Math.random() * 70 + '%';
  star.style.animationDelay = -Math.random() * 8 + 's';
  stars.append(star);
}

// One short melody, with a different arrangement in each generation.
const sound = document.querySelector('.sound');
let audio;
const AudioEngine=window.AudioContext || window.webkitAudioContext;
function createAmbience() {
  const context = new AudioEngine();
  const master = context.createGain();
  master.gain.value = .38;
  master.connect(context.destination);
  const delay = context.createDelay();
  delay.delayTime.value = .375;
  const echo = context.createGain();
  echo.gain.value = .18;
  delay.connect(echo).connect(master);
  const tune = [0,7,12,14,16,14,12,7, 5,9,12,16,19,16,14,9,
                -3,4,9,12,14,12,9,4, -5,2,7,9,14,9,7,2];
  let step = 0, next = context.currentTime + .03;
  function note(time, pitch, type, volume, duration, attack=.015) {
    const osc = context.createOscillator(), gain = context.createGain();
    osc.type = type;
    osc.frequency.value = 261.63 * 2**(pitch/12);
    gain.gain.setValueAtTime(0,time);
    gain.gain.linearRampToValueAtTime(volume,time+attack);
    gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
    osc.connect(gain);
    gain.connect(master);
    gain.connect(delay);
    osc.start(time);
    osc.stop(time+duration+.02);
  }
  setInterval(()=>{
    if (context.state !== 'running') return;
    const era = Number(hero.parentElement.dataset.era || 0);
    next = Math.max(next,context.currentTime);
    while (next < context.currentTime + .14) {
      const root = tune[step-step%8];
      note(next,tune[step],['square','triangle','triangle','sine','sine'][era],era===0?.105:.21,.29+era*.28);
      if (step%4===0) note(next,root-12,'triangle',.18,1.4);
      if (era>=1 && step%2===1) note(next,tune[step]+12,'sine',.06,.94);
      if (era>=2 && step%8===0) {
        for (const interval of [-12,-5,0,7]) note(next,root+interval,'sine',.10,3.48,.48);
      }
      if (era>=3 && step%4===0) note(next,root-24,'sine',.24,1.8,.13);
      if (era===4 && step%2===0) note(next,tune[step]+.06,'triangle',.09,1.65,.22);
      step=(step+1)%tune.length;
      next+=.375;
    }
  },60);
  return context;
}
if (!AudioEngine) sound.style.visibility = 'hidden';
sound.onclick = async () => {
  const enable = sound.getAttribute('aria-pressed') !== 'true';
  audio ??= createAmbience();
  await (enable ? audio.resume() : audio.suspend());
  sound.setAttribute('aria-pressed', String(enable));
  sound.querySelector('.sound-text').textContent = enable ? 'Sound on' : 'Sound off';
};
document.addEventListener('visibilitychange', () => {
  if (audio && sound.getAttribute('aria-pressed') === 'true') {
    if (document.hidden) audio.suspend();
    else audio.resume();
  }
});

const original = document.querySelector('.modern');
const pixelStudy = document.querySelector('.comparison canvas');
function drawStudy() {
  pixelStudy.getContext('2d').drawImage(original,0,0,pixelStudy.width,pixelStudy.height);
}
if (original.naturalWidth) drawStudy();
else original.addEventListener('load',drawStudy);

const split = document.querySelector('.comparison input');
split.oninput = () => split.parentElement.style.setProperty('--split', split.value + '%');

const form = document.querySelector('form');
form.onsubmit = e => {
  e.preventDefault();
  const game = document.querySelector('#game').value.trim();
  const subject = game ? 'A remake of ' + game : 'Game development partnership';
  window.location.href = form.action + '?subject=' + encodeURIComponent(subject);
};
const address = document.querySelector('.address a');
const feedback = document.querySelector('.address [role="status"]');
let timer;
document.querySelector('.copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(address.textContent);
    feedback.textContent = 'Email address copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(address);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    feedback.textContent = 'Address selected for copying';
  }
  clearTimeout(timer);
  timer = setTimeout(() => feedback.textContent = '', 3000);
};
