'use strict';

const $ = selector => document.querySelector(selector);
const ko = document.documentElement.lang === 'ko';
const tr = (korean, english) => ko ? korean : english;
const media = new URL('./', $('.watch').href);
const panels = [...document.querySelectorAll('.panel')];
const steps = [...document.querySelectorAll('.segments i')];
const feedback = $('#feedback');
const next = $('#next');
const zoom = $('.zoom');
const restart = $('#restart');
const retry = $('#retry');
const finish = $('#finish');
const scenes = 3;
const cache = new Map();
let scene, points, originalSide, ready;
let busyTimer, toastTimer;

function getScene(n) {
  if (!cache.has(n)) {
    const pair = ['original', 'compressed'].map(async name => {
      const image = new Image();
      image.src = new URL(name + '-' + n + '.webp', media).href;
      await image.decode();
      return image;
    });
    cache.set(n, Promise.all(pair));
  }
  return cache.get(n);
}

function setZoom(on) {
  zoom.setAttribute('aria-pressed', String(on));
  $('.pairs').classList.toggle('enlarged', on);
  $('.zoom span').textContent = on ? tr('기본 크기', 'Reset zoom') : tr('두 컷 확대', 'Zoom both');
}
zoom.addEventListener('click', () => setZoom(zoom.getAttribute('aria-pressed') !== 'true'));

function setProgress() {
  $('#round').textContent = String(scene).padStart(2,'0');
  steps.forEach((step, i) => step.classList.toggle('filled', i < scene));
}
function focusPanel() {
  panels[0].focus({preventScroll:true});
  const pair = $('.pairs').getBoundingClientRect();
  if (pair.top < 45 || pair.bottom > innerHeight) $('.toolbar').scrollIntoView({block:'start'});
}

async function startScene(n, moveFocus = true) {
  scene = n;
  if (n === 1) points = 0;
  ready = false;
  zoom.disabled = true;
  setZoom(false);
  setProgress();
  next.hidden = retry.hidden = finish.hidden = true;
  feedback.textContent = '';
  const pairs = $('.pairs');
  pairs.setAttribute('aria-busy','true');
  pairs.classList.remove('revealed');
  pairs.style.setProperty('--preview', 'url("' + new URL('scene-' + n + '.webp', media).href + '")');
  pairs.style.setProperty('--focus', ['48% 61%', '50% 46%', '48% 48%'][n-1]);
  panels.forEach(panel => {
    panel.disabled = true;
    panel.classList.remove('chosen','original');
    panel.querySelector('img').hidden = true;
    panel.querySelector('.identity').hidden = true;
    panel.querySelector('.letter').setAttribute('aria-hidden', 'true');
  });
  busyTimer = setTimeout(() => {
    feedback.textContent = tr('두 컷을 불러오는 중…', 'Loading both frames…');
  }, 400);
  try {
    const pair = await getScene(n);
    originalSide = Math.random() < .5 ? 0 : 1;
    // Render both frames in the same paint, with identical CSS and no filters.
    const images = panels.map((panel, i) => {
      const img = panel.querySelector('img');
      img.src = pair[i === originalSide ? 0 : 1].src;
      return img;
    });
    await Promise.all(images.map(img => img.decode()));
    images.forEach(img => { img.hidden = false; });
    feedback.textContent = '';
    panels.forEach(panel => { panel.disabled = false; });
    zoom.disabled = false;
    ready = true;
    if (moveFocus) focusPanel();
  } catch {
    cache.delete(n);
    feedback.textContent = tr('사진을 불러오지 못했어요.', 'Could not load both frames.');
    retry.hidden = false;
  } finally {
    clearTimeout(busyTimer);
    pairs.setAttribute('aria-busy','false');
  }
}

function choose(index) {
  if (!ready) return;
  ready = false;
  const correct = index === originalSide;
  if (correct) points++;
  $('.pairs').classList.add('revealed');
  panels.forEach((panel, i) => {
    const original = i === originalSide;
    const identity = panel.querySelector('.identity');
    panel.classList.toggle('chosen', i === index);
    panel.classList.toggle('original', original);
    panel.disabled = true;
    const version = original ? tr('원본', 'Original') : tr('압축본', 'Compressed');
    identity.textContent = version + (original ? ' · 3.93 MB' : ' · 1.98 MB');
    identity.hidden = false;
    panel.querySelector('.letter').removeAttribute('aria-hidden');
  });
  const letter = panels[originalSide].dataset.side;
  const answer = tr((correct ? '정답이에요! ' : '아쉬워요. ') + letter + '가 원본이에요.',
    (correct ? 'You got it! ' : 'Close! ') + letter + ' is the original.');
  if (scene === scenes) {
    const result = tr('3장면 중 ' + points + '개 정답', points + ' of 3 correct');
    $('#score').textContent = result;
    finish.hidden = false;
    feedback.textContent = answer;
    feedback.setAttribute('aria-label', answer + ' ' + result);
    restart.focus({preventScroll:true});
    if (finish.getBoundingClientRect().bottom > innerHeight) finish.scrollIntoView({block:'nearest'});
  } else {
    feedback.textContent = answer;
    next.hidden = false;
    next.focus({preventScroll:true});
    if (next.getBoundingClientRect().bottom > innerHeight) next.scrollIntoView({block:'center'});
  }
}

panels.forEach((panel, i) => panel.addEventListener('click', () => choose(i)));
next.addEventListener('click', () => startScene(scene + 1));
retry.addEventListener('click', () => startScene(scene));
restart.addEventListener('click', () => {
  feedback.removeAttribute('aria-label');
  startScene(1);
});
document.addEventListener('keydown', e => {
  if (!ready || $('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
  const box = $('.pairs').getBoundingClientRect();
  if (box.bottom < 0 || box.top >= innerHeight) return;
  const key = e.key.toLowerCase();
  if (key === 'a' || key === 'b') choose(key === 'a' ? 0 : 1);
});

document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
});
$('#info').addEventListener('click', () => $('#method').showModal());
$('.watch').addEventListener('click', e => {
  e.preventDefault();
  $('#film').showModal();
  const video = $('video');
  video.currentTime = 0;
  video.play().catch(() => { /* Keep native controls available. */ });
});
$('#film').addEventListener('close', () => $('video').pause());
$('.language').addEventListener('click', () => {
  try { sessionStorage.setItem('vf-language', ko ? 'en' : 'ko'); } catch {}
});

async function share() {
  const url = $('link[rel="canonical"]').href;
  const text = finish.hidden ? tr('어느 쪽이 원본일까요?', 'Can you spot the original?') :
    tr('저는 3개 중 ' + points + '개 맞혔어요. 원본을 찾아보세요!',
       'I got ' + points + '/3. Can you spot the original?');
  if (navigator.share) {
    try {
      await navigator.share({title:document.title,text,url});
      return;
    } catch(error) { if (error.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(url);
    clearTimeout(toastTimer);
    $('#toast').textContent = tr('링크를 복사했어요.', 'Link copied.');
    toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 2400);
  } catch {
    $('#manual input').value = url;
    $('#manual').showModal();
    $('#manual input').select();
  }
}
document.querySelectorAll('.share').forEach(button => button.addEventListener('click', share));
$('.game').hidden = false;
startScene(1, false);
