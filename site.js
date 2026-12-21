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
  area.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') showWorld(current + 1);
    if (event.key === 'ArrowLeft') showWorld(current - 1);
  });
  let start;
  area.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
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

// Generate a quiet, slowly shifting chord locally and only after a user gesture.
const sound = document.querySelector('.sound');
let audio;
function createAmbience() {
  const context = new AudioContext();
  [110, 164.81, 220.3, 277.18, 329.63, 493.88].forEach((frequency, i) => {
    const tone = context.createOscillator();
    const gain = context.createGain();
    const wave = context.createOscillator();
    const depth = context.createGain();
    tone.frequency.value = frequency;
    wave.frequency.value = .04 + .017 * i;
    gain.gain.value = .027 / (1 + i * .35);
    depth.gain.value = gain.gain.value * .92;
    wave.connect(depth).connect(gain.gain);
    tone.connect(gain).connect(context.destination);
    tone.start();
    wave.start();
  });
  return context;
}
if (!window.AudioContext) sound.style.visibility = 'hidden';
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
