import { characters } from './data/characters.js';
import { levels, words } from './data/words.js';
import { rewards } from './data/rewards.js';

const SAVE_KEY = 'wordwalkers.save.v1';
const app = document.querySelector('#app');
const toast = document.querySelector('#toast');
const rewardById = new Map(rewards.map((item) => [item.id, item]));
const characterById = new Map(characters.map((item) => [item.id, item]));

function readSave() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    const savedLevel = Number.isInteger(saved.currentLevel) && saved.currentLevel >= 0 && saved.currentLevel < levels.length ? saved.currentLevel : 0;
    return {
      characterId: characterById.has(saved.characterId) ? saved.characterId : null,
      unlockedLevel: Math.max(0, Math.min(levels.length - 1, Number(saved.unlockedLevel) || 0)),
      rewards: Array.isArray(saved.rewards) ? saved.rewards.filter((id) => rewardById.has(id)) : [],
      completed: Array.isArray(saved.completed) ? saved.completed.filter((id) => levels.some((level) => level.id === id)) : [],
      currentLevel: savedLevel,
      currentStep: Number.isInteger(saved.currentStep) && saved.currentStep >= 0 ? Math.min(saved.currentStep, levels[savedLevel].steps.length - 1) : 0,
      equipped: normalizeEquipment(saved.equipped)
    };
  } catch {
    return { characterId: null, unlockedLevel: 0, rewards: [], completed: [], currentLevel: 0, currentStep: 0, equipped: [] };
  }
}

const state = {
  ...readSave(),
  screen: 'home',
  feedback: null,
  hintVisible: false
};

function normalizeEquipment(ids) {
  if (!Array.isArray(ids)) return [];
  const slots = new Set();
  return ids.filter((id) => {
    const item = rewardById.get(id);
    if (!item || slots.has(item.slot)) return false;
    slots.add(item.slot);
    return true;
  });
}

function persist() {
  const { characterId, unlockedLevel, rewards: earned, completed, currentLevel, currentStep, equipped } = state;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ characterId, unlockedLevel, rewards: earned, completed, currentLevel, currentStep, equipped })); }
  catch { /* The game remains playable when private browsing blocks storage. */ }
}

function hero() { return characterById.get(state.characterId) || characters[0]; }
function currentLevel() { return levels[state.currentLevel]; }
function currentStep() { return currentLevel().steps[Math.min(state.currentStep, currentLevel().steps.length - 1)]; }
function avatarContent(person) {
  return person.avatarImage
    ? `<img src="${escapeHtml(person.avatarImage)}" alt="${escapeHtml(person.name)}" draggable="false">`
    : escapeHtml(person.avatar);
}
function wordArt(word) {
  return word.imagePath
    ? `<img src="${escapeHtml(word.imagePath)}" alt="${escapeHtml(word.text)}" draggable="false">`
    : escapeHtml(word.image);
}
function rewardArt(item) {
  return item.imagePath
    ? `<img src="${escapeHtml(item.imagePath)}" alt="${escapeHtml(item.name)}" draggable="false">`
    : escapeHtml(item.icon);
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function render() {
  const views = { home: renderHome, map: renderMap, play: renderPlay, complete: renderComplete, collection: renderCollection };
  app.innerHTML = views[state.screen]();
  app.focus({ preventScroll: true });
}

function renderHome() {
  const picked = characterById.get(state.characterId);
  return `
    <section class="home-layout">
      <div class="hero-copy">
        <p class="eyebrow">ТВОЁ МАЛЕНЬКОЕ ПРИКЛЮЧЕНИЕ</p>
        <h1>Слова открывают<br><span>новые миры</span></h1>
        <p class="intro">Помогай друзьям, ищи сокровища и собирай свой образ. Здесь можно читать в своём темпе.</p>
        <div class="hero-actions">
          <button class="button button-primary" data-action="open-map">${state.completed.length ? 'Продолжить приключение' : 'Начать приключение'} <span>→</span></button>
          <button class="button button-quiet" data-action="scroll-heroes">${picked ? 'Выбрать героя' : 'Сначала выберем героя'}</button>
        </div>
        <div class="comfort-note"><span>💛</span><span>Можно ошибаться, слушать подсказки и пробовать снова.</span></div>
      </div>
      <div class="hero-scene" aria-label="Иллюстрация героя среди холмов">
        <div class="sun-orb"></div><div class="cloud cloud-one"></div><div class="cloud cloud-two"></div>
        <div class="hill hill-back"></div><div class="hill hill-front"></div>
        <div class="scene-spark spark-one">✦</div><div class="scene-spark spark-two">✧</div>
        <div class="scene-character" style="--hero-color:${escapeHtml(picked?.color || hero().color)}">${avatarContent(picked || hero())}</div>
        <div class="scene-caption">${picked ? `Твой друг — ${escapeHtml(picked.name)}` : 'Кем будет твой друг?'}</div>
      </div>
    </section>
    <section class="pick-section" id="hero-picker">
      <div class="section-heading"><div><p class="eyebrow">ТВОЙ СПУТНИК</p><h2>Выбери героя</h2></div><p>Любой выбор отличный ✨</p></div>
      <div class="character-grid">${characters.map((item) => `
        <button class="character-card ${state.characterId === item.id ? 'is-selected' : ''}" data-action="choose-hero" data-id="${escapeHtml(item.id)}" style="--hero-color:${escapeHtml(item.color)}" aria-pressed="${state.characterId === item.id}">
          <span class="character-avatar">${avatarContent(item)}</span><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.description)}</span>
        </button>`).join('')}</div>
    </section>`;
}

function renderMap() {
  const activeHero = hero();
  return `<section class="page-section">
    <div class="page-heading"><div><p class="eyebrow">КАРТА ПРИКЛЮЧЕНИЙ</p><h1>Куда отправимся?</h1><p class="intro">Открывай новые места маленькими шагами.</p></div><div class="hero-chip" style="--hero-color:${escapeHtml(activeHero.color)}"><span>${avatarContent(activeHero)}</span>${escapeHtml(activeHero.name)}</div></div>
    <div class="world-map">${levels.map((level, index) => {
      const locked = index > state.unlockedLevel;
      const done = state.completed.includes(level.id);
      return `<article class="world-card ${locked ? 'is-locked' : ''} ${done ? 'is-done' : ''}" style="--world-color:${escapeHtml(level.color)}">
        <div class="world-number">${done ? '✓' : locked ? '🔒' : String(index + 1).padStart(2, '0')}</div>
        <div class="world-icon">${escapeHtml(level.icon)}</div>
        <div class="world-copy"><p class="eyebrow">${escapeHtml(level.place)}</p><h2>${escapeHtml(level.title)}</h2><p>${escapeHtml(level.goal)}</p><div class="world-progress">${level.steps.map((_, stepIndex) => `<i class="${done || (index === state.currentLevel && stepIndex < state.currentStep) ? 'filled' : ''}"></i>`).join('')}</div></div>
        <button class="button ${locked ? 'button-muted' : 'button-small'}" data-action="start-level" data-index="${index}" ${locked ? 'disabled' : ''}>${locked ? 'Скоро' : done ? 'Сыграть ещё' : index === state.currentLevel && state.currentStep > 0 ? 'Продолжить' : 'В путь'}</button>
      </article>`;
    }).join('')}</div>
  </section>`;
}

function renderPlay() {
  const level = currentLevel();
  const step = currentStep();
  const word = words[step.wordId];
  const activeHero = hero();
  const progress = (state.currentStep / level.steps.length) * 100;
  let readingCard = '';
  if (level.mode === 'phrase') {
    readingCard = `<div class="reading-card phrase-card"><span class="reading-label">КОРОТКАЯ ПОДСКАЗКА</span><p>${escapeHtml(step.phrase)}</p><button class="listen-button" data-action="speak" data-text="${escapeHtml(step.phrase)}">🔊 Послушать фразу</button></div>`;
  } else {
    const letters = level.mode === 'syllables'
      ? word.syllables.map((part) => `<span class="syllable">${escapeHtml(part)}</span>`).join('<span class="syllable-gap">·</span>')
      : `<span class="whole-word">${escapeHtml(word.text)}</span>`;
    readingCard = `<div class="reading-card"><span class="reading-label">${level.mode === 'syllables' ? 'ПРОЧИТАЙ ПО СЛОГАМ' : 'ПРОЧИТАЙ СЛОВО'}</span><div class="word-line">${letters}</div><button class="listen-button" data-action="speak" data-text="${escapeHtml(word.text)}">🔊 Послушать слово</button></div>`;
  }
  const answer = state.feedback === 'correct' ? word.id : null;
  return `<section class="play-layout">
    <div class="play-topline"><button class="back-button" data-action="open-map">← Карта</button><div class="level-label">${escapeHtml(level.icon)} ${escapeHtml(level.title)}</div><button class="help-pill" data-action="show-hint">💡 Подсказка</button></div>
    <div class="progress-track" aria-label="Задание ${state.currentStep + 1} из ${level.steps.length}"><span style="width:${progress}%"></span></div>
    <div class="play-heading"><p class="eyebrow">ЗАДАНИЕ ${state.currentStep + 1} ИЗ ${level.steps.length}</p><h1>${level.mode === 'phrase' ? 'Кого ищем?' : 'Что нужно найти?'}</h1><p>${level.mode === 'phrase' ? 'Прочитай подсказку и выбери картинку.' : 'Прочитай слово и помоги другу.'}</p></div>
    ${readingCard}
    ${state.hintVisible ? `<div class="hint-box" role="status">💬 ${escapeHtml(word.hint)}</div>` : ''}
    <div class="choice-grid" aria-label="Варианты ответа">${step.choices.map((id) => {
      const choice = words[id];
      const isAnswer = answer === id;
      const disabled = Boolean(state.feedback);
      return `<button class="choice-card ${isAnswer ? 'is-correct' : ''} ${disabled && !isAnswer ? 'is-dimmed' : ''}" data-action="answer" data-id="${escapeHtml(id)}" ${disabled ? 'disabled' : ''}>
        <span class="choice-picture">${wordArt(choice)}</span><span class="choice-word">${escapeHtml(choice.text)}</span>
      </button>`;
    }).join('')}</div>
    <div class="feedback-area" aria-live="polite">${state.feedback === 'correct'
      ? `<div class="feedback-success">✨ Отлично! Друг нашёл это.</div><button class="button button-primary" data-action="next-step">Дальше <span>→</span></button>`
      : state.feedback === 'wrong'
        ? `<div class="feedback-gentle">Почти! Можно послушать слово или попробовать ещё раз.</div><div class="feedback-actions"><button class="button button-quiet" data-action="retry">Попробовать ещё</button><button class="button button-primary" data-action="reveal-hint">Дать подсказку</button></div>`
        : `<p class="tiny-encouragement">${escapeHtml(activeHero.name)} рядом — можно не торопиться.</p>`}</div>
    <div class="companion-bubble" style="--hero-color:${escapeHtml(activeHero.color)}"><span>${avatarContent(activeHero)}</span><span>${state.feedback === 'correct' ? 'Ура, получилось!' : 'Давай искать вместе!'}</span></div>
  </section>`;
}

function renderComplete() {
  const level = currentLevel();
  const reward = rewardById.get(level.rewardId);
  const allDone = state.completed.length === levels.length;
  return `<section class="complete-card">
    <div class="confetti" aria-hidden="true">✦　✧　✦</div>
    <div class="complete-icon">${allDone ? '🌟' : '🎉'}</div>
    <p class="eyebrow">${allDone ? 'ЦЕЛОЕ ПРИКЛЮЧЕНИЕ ПРОЙДЕНО' : 'НОВЫЙ МИР ОТКРЫТ'}</p>
    <h1>${allDone ? 'Ты настоящий исследователь!' : 'Ты отлично справился!'}</h1>
    <p class="complete-copy">${allDone ? 'Можно надеть любимые находки и отправиться в путешествие снова.' : `В ${escapeHtml(level.title)} теперь можно играть сколько захочется.`}</p>
    ${reward ? `<div class="reward-reveal"><span>${rewardArt(reward)}</span><div><small>НОВАЯ НАХОДКА</small><strong>${escapeHtml(reward.name)}</strong></div></div>` : ''}
    <div class="complete-actions"><button class="button button-primary" data-action="open-map">${allDone ? 'Посмотреть карту' : 'Продолжить путь'} <span>→</span></button><button class="button button-quiet" data-action="collection">Заглянуть в рюкзак</button></div>
  </section>`;
}

function renderCollection() {
  const activeHero = hero();
  const owned = state.rewards.map((id) => rewardById.get(id)).filter(Boolean);
  const worn = state.equipped.map((id) => rewardById.get(id)).filter(Boolean);
  return `<section class="page-section">
    <div class="page-heading"><div><p class="eyebrow">МОИ НАХОДКИ</p><h1>Рюкзак исследователя</h1><p class="intro">Каждый предмет — воспоминание о пройденном приключении.</p></div><div class="hero-chip" style="--hero-color:${escapeHtml(activeHero.color)}"><span>${avatarContent(activeHero)}</span>${escapeHtml(activeHero.name)}</div></div>
    <div class="wardrobe-preview"><div class="wardrobe-avatar" style="--hero-color:${escapeHtml(activeHero.color)}">${avatarContent(activeHero)}<span class="wear-badges">${worn.map((item) => `<i title="${escapeHtml(item.name)}">${rewardArt(item)}</i>`).join('')}</span></div><div><p class="eyebrow">ТВОЙ ГЕРОЙ</p><h2>${escapeHtml(activeHero.name)}</h2><p>${worn.length ? `Надето предметов: ${worn.length}. Можно выбрать по одному в каждой категории.` : 'Выбери находки, чтобы собрать костюм.'}</p></div></div>
    ${owned.length ? `<div class="reward-grid">${owned.map((item) => `<button class="reward-card ${state.equipped.includes(item.id) ? 'is-selected' : ''}" data-action="wear" data-id="${escapeHtml(item.id)}" aria-pressed="${state.equipped.includes(item.id)}"><span>${rewardArt(item)}</span><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.slot)}${state.equipped.includes(item.id) ? ' · надето' : ''}</small></button>`).join('')}</div>` : `<div class="empty-collection"><span>🧺</span><h2>Рюкзак ждёт находок</h2><p>Первый предмет появится после прохождения небольшого приключения.</p><button class="button button-primary" data-action="open-map">На карту приключений <span>→</span></button></div>`}
  </section>`;
}

function announce(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(announce.timer);
  announce.timer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function startLevel(index) {
  if (index > state.unlockedLevel || !levels[index]) return;
  const isCurrentLevel = index === state.currentLevel;
  state.currentLevel = index;
  state.currentStep = isCurrentLevel ? Math.min(state.currentStep, levels[index].steps.length - 1) : 0;
  state.feedback = null;
  state.hintVisible = false;
  state.screen = 'play';
  persist(); render();
}

function finishLevel() {
  const level = currentLevel();
  if (!state.completed.includes(level.id)) state.completed.push(level.id);
  state.unlockedLevel = Math.min(levels.length - 1, Math.max(state.unlockedLevel, state.currentLevel + 1));
  if (!state.rewards.includes(level.rewardId)) state.rewards.push(level.rewardId);
  state.screen = 'complete';
  state.feedback = null;
  persist(); render();
}

function speak(text) {
  if (!('speechSynthesis' in window)) {
    announce('Озвучка недоступна на этом устройстве. Попроси прочитать вместе.');
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ru-RU';
  utterance.rate = 0.78;
  window.speechSynthesis.speak(utterance);
}

app.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const { action, id, index, text } = button.dataset;
  if (action === 'choose-hero') {
    state.characterId = id; persist(); render(); announce(`${characterById.get(id).name} теперь твой спутник!`);
  } else if (action === 'scroll-heroes') {
    document.querySelector('#hero-picker')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } else if (action === 'open-map') {
    state.screen = 'map'; state.feedback = null; render();
  } else if (action === 'start-level') startLevel(Number(index));
  else if (action === 'answer') {
    if (state.feedback) return;
    state.feedback = id === currentStep().wordId ? 'correct' : 'wrong';
    state.hintVisible = false;
    render();
  } else if (action === 'retry') {
    state.feedback = null; state.hintVisible = false; render();
  } else if (action === 'show-hint' || action === 'reveal-hint') {
    state.hintVisible = true;
    if (action === 'reveal-hint') state.feedback = null;
    render();
  } else if (action === 'speak') speak(text);
  else if (action === 'next-step') {
    if (state.currentStep + 1 >= currentLevel().steps.length) finishLevel();
    else { state.currentStep += 1; state.feedback = null; state.hintVisible = false; persist(); render(); }
  } else if (action === 'collection') { state.screen = 'collection'; render(); }
  else if (action === 'wear') {
    const item = rewardById.get(id);
    if (state.equipped.includes(id)) state.equipped = state.equipped.filter((equippedId) => equippedId !== id);
    else state.equipped = [...state.equipped.filter((equippedId) => rewardById.get(equippedId)?.slot !== item.slot), id];
    persist(); render();
  }
});

document.querySelectorAll('[data-screen]').forEach((button) => {
  button.addEventListener('click', () => {
    if (button.tagName === 'A') window.history.replaceState(null, '', window.location.pathname + window.location.search);
    state.screen = button.dataset.screen;
    state.feedback = null;
    render();
  });
});

render();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./service-worker.js').catch(() => {});
}
