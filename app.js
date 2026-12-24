import { galaxies, questions } from './catalog.js';
import { makeSky, PASSAGE_DURATION } from './sky.js?v=2';

const view = document.querySelector('#view');
const dialog = document.querySelector('#quiz');
const quizBody = document.querySelector('#quiz-body');
const sky = makeSky(document.querySelector('#sky'));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const storageKey = 'stellar-atlas.trail';
const topics = galaxies.flatMap(galaxy => galaxy.topics.map(topic => ({ ...topic, galaxy })));
let active = 0;
let page = 'home';
let gesture = { last: -Infinity, distance: 0, handled: false };
let record = readRecord();
let attempt;
let passageTimer;
let focusAtlas = false;

function readRecord() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return {
      read: topics.filter(topic => Array.isArray(saved?.read) && saved.read.includes(topic.id)).map(topic => topic.id),
      best: Number.isInteger(saved?.best) && saved.best >= 0 && saved.best <= questions.length ? saved.best : null,
    };
  } catch {
    return { read: [], best: null };
  }
}

function saveRecord() {
  try { localStorage.setItem(storageKey, JSON.stringify(record)); } catch {}
}

function pageTitle(text) {
  document.title = text === '星图漫游' ? '星图漫游 · Stellar Atlas' : text + ' · 星图漫游';
}

function home() {
  return '<section class="hero"><div class="hero-copy"><p class="eyebrow">Stellar Atlas</p>' +
    '<h1>星图漫游</h1><div class="hero-rule" aria-hidden="true"></div>' +
    '<a class="pill primary" href="#atlas" id="begin-passage">开始探索 <span aria-hidden="true">→</span></a>' +
    '</div></section>';
}

function startPassage() {
  page = 'passage';
  document.body.dataset.view = page;
  view.innerHTML = '<section class="passage"><button type="button" class="pill" id="skip-passage">跳过开场 <span aria-hidden="true">→</span></button></section>';
  view.querySelector('#skip-passage').focus({ preventScroll: true });
  sky.setScene(page, active);
  passageTimer = setTimeout(finishPassage, PASSAGE_DURATION);
}

function finishPassage() {
  clearTimeout(passageTimer);
  focusAtlas = true;
  location.hash = 'atlas';
}

function atlas() {
  const markers = galaxies.map((galaxy, index) =>
    '<button class="marker" type="button" data-galaxy="' + index + '" aria-pressed="' + (active === index) +
    '" style="--accent:' + galaxy.tone + '"><span class="marker-target" aria-hidden="true"></span>' +
    '<span class="marker-label"><strong>' + galaxy.title + '</strong><small>' + galaxy.english + '</small></span></button>');
  return '<section class="atlas"><header class="atlas-heading"><div><p class="eyebrow">Stellar Atlas</p>' +
    '<h1 tabindex="-1">探索星图</h1></div><p class="atlas-help">点选星系<span class="desktop-help">，也可用滚轮或方向键</span></p></header>' +
    '<div class="atlas-map" role="group" aria-label="选择星系">' + markers.join('') + '</div>' +
    '<div class="atlas-detail" aria-live="polite"></div></section>';
}

function updateAtlas() {
  const galaxy = galaxies[active];
  const detail = view.querySelector('.atlas-detail');
  view.querySelectorAll('.marker').forEach((marker, i) => marker.setAttribute('aria-pressed', String(i === active)));
  detail.style.setProperty('--accent', galaxy.tone);
  detail.innerHTML = '<div class="atlas-detail-title"><h2>' + galaxy.title + '</h2><small>' + galaxy.subtitle + '</small></div>' +
    '<p class="atlas-description">' + galaxy.description + '</p>' +
    (galaxy.topics.length ? '<a class="pill primary" href="#galaxy/' + galaxy.id + '">进入' + galaxy.title + ' <span aria-hidden="true">↗</span></a>' : '');
  sky.setScene('atlas', active);
}

function topicList(items) {
  return '<ul class="topic-list">' + items.map(topic => {
    const visited = record.read.includes(topic.id);
    return '<li><a href="#topic/' + topic.id + '"><strong>' + topic.title +
      (visited ? '<span class="badge">已读</span>' : '') + '</strong><small>' + topic.intro + '</small>' +
      '<span class="topic-arrow" aria-hidden="true">↗</span></a></li>';
  }).join('') + '</ul>';
}

function galaxyPage(galaxy) {
  return '<section class="galaxy-page" style="--accent:' + galaxy.tone + '"><header class="galaxy-stage">' +
    '<canvas class="scene-art galaxy-art" data-art="' + active + '" data-variant="0" aria-hidden="true"></canvas>' +
    '<div class="galaxy-stage-copy"><a class="back" href="#atlas">← 返回星图</a><p class="eyebrow">' + galaxy.english + '</p>' +
    '<h1>' + galaxy.title + '</h1><p class="summary">' + galaxy.description + '</p></div></header>' +
    '<section class="galaxy-directory" aria-labelledby="directory-title"><h2 id="directory-title">专题目录</h2>' +
    topicList(galaxy.topics) + '</section></section>';
}

function topicPage(topic) {
  const visited = record.read.includes(topic.id);
  const variant = topic.galaxy.topics.findIndex(item => item.id === topic.id);
  const chapters = topic.sections.map(([heading], index) =>
    '<li><button type="button" data-chapter="' + index + '">' + heading + '</button></li>').join('');
  return '<article class="reading topic-page" style="--accent:' + topic.galaxy.tone + '">' +
    '<a class="back" href="#galaxy/' + topic.galaxy.id + '">← 返回' + topic.galaxy.title + '</a>' +
    '<header class="topic-hero"><canvas class="scene-art topic-art" data-art="' + active + '" data-variant="' + variant + '" aria-hidden="true"></canvas>' +
    '<div class="topic-hero-copy"><p class="eyebrow">' + topic.galaxy.title + ' · ' + topic.galaxy.english + '</p>' +
    '<h1>' + topic.title + '</h1><p class="summary">' + topic.intro + '</p></div></header>' +
    '<div class="topic-layout"><nav class="chapter-nav" aria-label="专题目录"><h2>目录</h2><ul>' + chapters + '</ul></nav>' +
    '<div class="article-copy">' + topic.sections.map(([heading, copy], index) =>
      '<section><h2 tabindex="-1" id="chapter-' + index + '">' + heading + '</h2><p>' + copy + '</p></section>').join('') +
    '<div class="actions article-actions"><button type="button" class="pill" data-read="' + topic.id + '"' + (visited ? ' disabled' : '') + '>' +
    (visited ? '已标记为已读' : '标记为已读') + '</button>' +
    (topic.id === 'prototype' ? '<button type="button" class="pill primary" id="open-quiz">开始答题 <span aria-hidden="true">↗</span></button>' : '') +
    '</div></div></div></article>';
}

function trail() {
  const visited = record.read.map(id => topics.find(topic => topic.id === id));
  return '<section class="reading"><a class="back" href="#atlas">← 返回星图</a><h1>我的足迹</h1>' +
    (record.best !== null ? '<p class="summary">模拟题最高得分 ' + record.best + ' / ' + questions.length + '</p>' : '') +
    (visited.length ? topicList(visited) : '<p class="empty">还没有已读专题。</p>') + '</section>';
}

function render() {
  clearTimeout(passageTimer);
  if (dialog.open) dialog.close();
  const [route, id] = location.hash.slice(1).split('/');
  const galaxy = galaxies.find(item => item.id === id && item.topics.length);
  const topic = topics.find(item => item.id === id);
  page = route === 'atlas' || route === 'trail' ||
    (route === 'galaxy' && galaxy) || (route === 'topic' && topic) ? route : 'home';
  document.body.dataset.view = page;
  scrollTo(0, 0);

  if (page === 'atlas') {
    view.innerHTML = atlas();
    gesture = { last: -Infinity, distance: 0, handled: false };
    pageTitle('探索星图');
    updateAtlas();
    if (focusAtlas) view.querySelector('h1').focus({ preventScroll: true });
  } else if (page === 'galaxy') {
    active = galaxies.indexOf(galaxy);
    view.innerHTML = galaxyPage(galaxy);
    pageTitle(galaxy.title);
  } else if (page === 'topic') {
    active = galaxies.indexOf(topic.galaxy);
    view.innerHTML = topicPage(topic);
    pageTitle(topic.title);
  } else if (page === 'trail') {
    view.innerHTML = trail();
    pageTitle('我的足迹');
  } else {
    view.innerHTML = home();
    pageTitle('星图漫游');
  }

  focusAtlas = false;
  if (page !== 'atlas') sky.setScene(page, page === 'home' ? 0 : active);
  sky.paintArtwork();
  document.querySelectorAll('.site-header nav a').forEach(link => {
    if (link.hash === '#' + page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function choose(index) {
  active = (index + galaxies.length) % galaxies.length;
  updateAtlas();
}

function openQuiz() {
  dialog.style.setProperty('--accent', galaxies[active].tone);
  attempt = { current: 0, answers: [] };
  renderQuiz();
  dialog.showModal();
  quizBody.querySelector('input:checked, input')?.focus();
}

function renderQuiz() {
  const { current, answers } = attempt;
  const question = questions[current];
  const last = current === questions.length - 1;
  quizBody.innerHTML = '<p class="eyebrow">模拟答题 · ' + (current + 1) + ' / ' + questions.length + '</p>' +
    '<div class="quiz-progress" aria-hidden="true">' + questions.map((_, i) => '<span' + (i <= current ? ' class="current"' : '') + '></span>').join('') + '</div>' +
    '<h2 id="quiz-title">' + question.prompt + '</h2><fieldset class="answers" aria-labelledby="quiz-title">' +
    question.options.map((option, index) => '<label><input type="radio" name="answer" value="' + index + '"' +
      (answers[current] === index ? ' checked' : '') + '><span>' + option + '</span></label>').join('') + '</fieldset>' +
    '<div class="actions quiz-actions"><button type="button" class="pill" data-quiz="prev"' + (current ? '' : ' disabled') + '>上一题</button>' +
    '<button type="button" class="pill primary" data-quiz="next"' + (answers[current] === undefined ? ' disabled' : '') + '>' +
    (last ? '提交答案' : '下一题 →') + '</button></div>';
  if (dialog.open) quizBody.querySelector('input:checked, input')?.focus();
}

function showScore() {
  const mistakes = questions.filter((question, i) => attempt.answers[i] !== question.answer);
  const score = questions.length - mistakes.length;
  record.best = Math.max(record.best ?? 0, score);
  saveRecord();
  quizBody.innerHTML = '<p class="eyebrow">模拟答题</p><h2 id="quiz-title">' + (score >= 4 ? '通过' : '再试一次') + ' · ' + score + ' / ' + questions.length + '</h2>' +
    (mistakes.length ? '<ul class="feedback">' + mistakes.map(question => '<li><strong>' + question.prompt + '</strong><br>' +
      question.explanation + '</li>').join('') + '</ul>' : '<p class="summary">全部答对。</p>') +
    '<div class="actions quiz-actions"><button type="button" class="pill" data-quiz="close">返回专题</button>' +
    '<button type="button" class="pill primary" data-quiz="retry">重新作答</button></div>';
  quizBody.querySelector('[data-quiz="close"]').focus();
}

view.addEventListener('click', event => {
  if (event.target.closest('#begin-passage') && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    if (!reducedMotion.matches) {
      event.preventDefault();
      startPassage();
    } else {
      focusAtlas = true;
    }
  }
  if (event.target.closest('#skip-passage')) finishPassage();
  const chapter = event.target.closest('[data-chapter]');
  if (chapter) {
    const heading = document.getElementById('chapter-' + chapter.dataset.chapter);
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'start' });
  }
  const galaxy = event.target.closest('[data-galaxy]');
  if (galaxy) choose(Number(galaxy.dataset.galaxy));
  const read = event.target.closest('[data-read]');
  if (read && !record.read.includes(read.dataset.read)) {
    record.read.push(read.dataset.read);
    saveRecord();
    read.textContent = '已标记为已读';
    read.disabled = true;
  }
  if (event.target.closest('#open-quiz')) openQuiz();
});

quizBody.addEventListener('change', event => {
  if (event.target.name === 'answer') {
    attempt.answers[attempt.current] = Number(event.target.value);
    quizBody.querySelector('[data-quiz="next"]').disabled = false;
  }
});

quizBody.addEventListener('click', event => {
  const action = event.target.closest('[data-quiz]')?.dataset.quiz;
  if (action === 'prev') {
    attempt.current--;
    renderQuiz();
  }
  if (action === 'next') {
    if (attempt.current === questions.length - 1) showScore();
    else {
      attempt.current++;
      renderQuiz();
    }
  }
  if (action === 'retry') {
    attempt = { current: 0, answers: [] };
    renderQuiz();
  }
  if (action === 'close') dialog.close();
});

document.addEventListener('wheel', event => {
  if (page !== 'atlas' || event.ctrlKey || !event.target.closest('.atlas-map')) return;
  if (innerHeight < document.documentElement.scrollHeight - 1) return;
  const now = performance.now();
  const gap = now - gesture.last;
  if (gap > 260) gesture = { last: now, distance: 0, handled: false };
  gesture.last = now;
  if (gesture.handled) return;
  const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
  const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
  gesture.distance += delta * multiplier;
  if (Math.abs(gesture.distance) >= 40) {
    gesture.handled = true;
    choose(active + Math.sign(gesture.distance));
  }
}, { passive: true });

document.addEventListener('keydown', event => {
  if (page === 'passage' && event.key === 'Escape') {
    finishPassage();
    return;
  }
  if (page !== 'atlas' || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  choose(active + (event.key === 'ArrowRight' ? 1 : -1));
  if (event.target.closest('.atlas-map')) view.querySelectorAll('.marker')[active].focus();
});

reducedMotion.addEventListener('change', event => {
  if (page === 'passage' && event.matches) finishPassage();
});
addEventListener('hashchange', render);
render();
