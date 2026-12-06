import { characters } from './data/characters.js';
import { levels as levelDefinitions, words } from './data/words.js';
import { rewards } from './data/rewards.js';

const SAVE_KEY = 'wordwalkers.save.v1';
const app = document.querySelector('#app');
const toast = document.querySelector('#toast');
const rewardById = new Map(rewards.map((item) => [item.id, item]));
const characterById = new Map(characters.map((item) => [item.id, item]));

function hashText(value) {
  let hash = 2166136261;
  for (const char of value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}

function buildLevels(definitions) {
  return definitions.map((level) => {
    const steps = [];
    for (const wordId of level.wordIds) {
      const recentChoices = new Set(steps.slice(-2).flatMap((step) => step.choices));
      let distractors = level.wordIds.filter((candidateId) => candidateId !== wordId && !recentChoices.has(candidateId));
      if (distractors.length < 2) distractors = level.wordIds.filter((candidateId) => candidateId !== wordId);
      distractors.sort((a, b) => hashText(`${level.id}:${steps.length}:${a}`) - hashText(`${level.id}:${steps.length}:${b}`));
      const choiceCount = Math.max(2, Math.min(level.choiceCount || 3, level.wordIds.length));
      const choices = [wordId, ...distractors.slice(0, choiceCount - 1)];
      choices.sort((a, b) => hashText(`order:${level.id}:${steps.length}:${a}`) - hashText(`order:${level.id}:${steps.length}:${b}`));
      steps.push({ wordId, choices });
    }
    return { ...level, steps };
  });
}

const levels = buildLevels(levelDefinitions);

function readSave() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    const savedLevel = Number.isInteger(saved.currentLevel) && saved.currentLevel >= 0 && saved.currentLevel < levels.length ? saved.currentLevel : 0;
    return {
      characterId: characterById.has(saved.characterId) ? saved.characterId : null,
      unlockedLevel: Math.max(0, Math.min(levels.length - 1, Number(saved.unlockedLevel) || 0)),
      rewards: Array.isArray(saved.rewards) ? saved.rewards.filter((id) => rewardById.has(id)) : [],
      completed: Array.isArray(saved.completed) ? saved.completed.filter((id) => levels.some((level) => level.id === id)) : [],
      minedLevels: Array.isArray(saved.minedLevels) ? saved.minedLevels.filter((id) => levels.some((level) => level.id === id)) : [],
      emeralds: Math.max(0, Number(saved.emeralds) || 0),
      currentLevel: savedLevel,
      currentStep: Number.isInteger(saved.currentStep) && saved.currentStep >= 0 ? Math.min(saved.currentStep, levels[savedLevel].steps.length - 1) : 0,
      equipped: normalizeEquipment(saved.equipped),
      soundEnabled: saved.soundEnabled !== false
    };
  } catch {
    return { characterId: null, unlockedLevel: 0, rewards: [], completed: [], minedLevels: [], emeralds: 0, currentLevel: 0, currentStep: 0, equipped: [], soundEnabled: true };
  }
}

const state = {
  ...readSave(),
  screen: 'home',
  feedback: null,
  hintVisible: false,
  lastRewards: []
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
  const { characterId, unlockedLevel, rewards: earned, completed, minedLevels, emeralds, currentLevel, currentStep, equipped, soundEnabled } = state;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ characterId, unlockedLevel, rewards: earned, completed, minedLevels, emeralds, currentLevel, currentStep, equipped, soundEnabled })); }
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
  const views = { home: renderHome, map: renderMap, play: renderPlay, checkpoint: renderCheckpoint, complete: renderComplete, collection: renderCollection };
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
      const locked = level.secret
        ? !state.completed.includes(level.unlockAfter)
        : index > state.unlockedLevel;
      const done = state.completed.includes(level.id);
      const cardTitle = level.secret && locked ? '???' : level.title;
      const cardPlace = level.secret && locked ? 'Секретная область' : level.place;
      const cardGoal = level.secret && locked ? 'Говорят, где-то рядом есть портал…' : level.goal;
      const cardIcon = level.secret && locked ? '❔' : level.icon;
      return `<article class="world-card ${locked ? 'is-locked' : ''} ${done ? 'is-done' : ''} ${level.secret ? 'is-secret' : ''}" style="--world-color:${escapeHtml(level.color)}">
        <div class="world-number">${done ? '✓' : locked ? '🔒' : String(index + 1).padStart(2, '0')}</div>
        <div class="world-icon">${escapeHtml(cardIcon)}</div>
        <div class="world-copy"><p class="eyebrow">${escapeHtml(cardPlace)}${!locked ? ` · ${escapeHtml(level.difficultyLabel || '')}` : ''}</p><h2>${escapeHtml(cardTitle)}</h2><p>${escapeHtml(cardGoal)}</p><div class="world-progress">${level.steps.map((_, stepIndex) => `<i class="${done || (index === state.currentLevel && stepIndex < state.currentStep) ? 'filled' : ''}"></i>`).join('')}</div></div>
        <button class="button ${locked ? 'button-muted' : 'button-small'}" data-action="start-level" data-index="${index}" ${locked ? 'disabled' : ''}>${locked ? 'Скоро' : done ? 'Сыграть ещё' : index === state.currentLevel && state.currentStep > 0 ? 'Продолжить' : 'В путь'}</button>
      </article>`;
    }).join('')}</div>
  </section>`;
}

function getMission(level, index) {
  return level.expeditions?.[index] || {
    title: index === 0 ? 'Заряди портал' : 'Открой сундук',
    story: index === 0 ? `${level.goal}. Найди первые пять слов!` : 'Ещё пять слов — и сокровище твоё!'
  };
}

function renderAdventureScene(level, word, mission) {
  const isMined = state.minedLevels.includes(level.id);
  const found = Math.min(level.steps.length, state.currentStep + (state.feedback === 'correct' ? 1 : 0));
  const crystals = Array.from({ length: level.steps.length }, (_, index) => `<i class="${index < found ? 'is-lit' : ''}"></i>`).join('');
  return `<section class="adventure-scene world-${escapeHtml(level.sceneTheme || level.id)} ${state.feedback === 'correct' ? 'is-correct' : ''}" aria-label="${escapeHtml(mission.title)}">
    <div class="scene-sun"></div><div class="scene-cloud cloud-a"></div><div class="scene-cloud cloud-b"></div>
    <div class="scene-ridge ridge-a"></div><div class="scene-ridge ridge-b"></div><div class="scene-ground"></div>
    <div class="scene-portal"><img src="./assets/scenes/portal.svg" alt="Портал" draggable="false"><div class="portal-crystals">${crystals}</div></div>
    <div class="scene-treasure"><img src="./assets/scenes/treasure-chest.svg" alt="Сундук с сокровищем" draggable="false"></div>
    <button class="mine-block ${isMined ? 'is-mined' : ''}" data-action="mine-block" aria-label="${isMined ? 'Найден изумруд' : 'Добыть блок и найти изумруд'}" ${isMined ? 'disabled' : ''}>${isMined ? '💎' : '🟩'}<small>${isMined ? 'ИЗУМРУД' : 'ДОБЫТЬ'}</small></button>
    <div class="adventure-mob" style="--hero-color:${escapeHtml(hero().color)}"><div class="adventure-mob-art">${avatarContent(hero())}</div><span>${escapeHtml(hero().name)}</span></div>
    <div class="scene-word-burst">${wordArt(word)}<b>+1</b></div>
    <div class="scene-speech">${state.feedback === 'correct' ? 'Кристалл загорелся!' : escapeHtml(mission.story)}</div>
    <div class="scene-counter"><span>КРИСТАЛЛЫ</span><strong>${found} / ${level.steps.length}</strong><small>💎 ${state.emeralds}</small></div>
  </section>`;
}

function renderPlay() {
  const level = currentLevel();
  const step = currentStep();
  const word = words[step.wordId];
  const activeHero = hero();
  const missionIndex = Math.floor(state.currentStep / 5);
  const mission = getMission(level, missionIndex);
  const stepInMission = (state.currentStep % 5) + 1;
  const completedInProgress = mission ? stepInMission - 1 : state.currentStep;
  const progress = ((completedInProgress + (state.feedback === 'correct' ? 1 : 0)) / 5) * 100;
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
    <div class="play-topline"><button class="back-button" data-action="open-map">← Карта</button><div class="level-label">${escapeHtml(level.icon)} ${escapeHtml(level.title)}</div><div class="play-tools"><button class="help-pill" data-action="show-hint">💡 Подсказка</button><button class="sound-pill" data-action="toggle-sound" aria-label="${state.soundEnabled ? 'Выключить звуки' : 'Включить звуки'}" aria-pressed="${state.soundEnabled}">${state.soundEnabled ? '🔊' : '🔇'}</button></div></div>
    <div class="progress-track" aria-label="Слово ${stepInMission} из 5"><span style="width:${progress}%"></span></div>
    <div class="expedition-label">ВЫЛАЗКА ${missionIndex + 1} ИЗ 2 · СЛОВО ${stepInMission} ИЗ 5</div>
    <div class="play-heading"><p class="eyebrow">МИССИЯ: ${escapeHtml(mission.title)}</p><h1>${missionIndex === 0 ? 'Помоги открыть портал!' : 'Открой сундук с сокровищем!'}</h1><p>Прочитай слово — мир ответит яркой вспышкой.</p></div>
    ${renderAdventureScene(level, word, mission)}
    ${readingCard}
    ${state.hintVisible || level.hintsOnStart ? `<div class="hint-box" role="status">💬 ${escapeHtml(word.hint)}</div>` : ''}
    <div class="choice-grid" aria-label="Варианты ответа">${step.choices.map((id) => {
      const choice = words[id];
      const isAnswer = answer === id;
      const disabled = Boolean(state.feedback);
      return `<button class="choice-card ${isAnswer ? 'is-correct' : ''} ${level.choiceLabels === false ? 'labels-hidden' : ''} ${disabled && !isAnswer ? 'is-dimmed' : ''}" data-action="answer" data-id="${escapeHtml(id)}" aria-label="${escapeHtml(choice.text)}" ${disabled ? 'disabled' : ''}>
        <span class="choice-picture">${wordArt(choice)}</span><span class="choice-word">${level.choiceLabels === false ? '❔' : escapeHtml(choice.text)}</span>
      </button>`;
    }).join('')}</div>
    <div class="feedback-area" aria-live="polite">${state.feedback === 'correct'
      ? `<div class="feedback-success">✨ Отлично! Следующее слово уже летит к тебе.</div>`
      : state.feedback === 'wrong'
        ? `<div class="feedback-gentle">Почти! Можно послушать слово или попробовать ещё раз.</div><div class="feedback-actions"><button class="button button-quiet" data-action="retry">Попробовать ещё</button><button class="button button-primary" data-action="reveal-hint">Дать подсказку</button></div>`
        : `<p class="tiny-encouragement">${escapeHtml(activeHero.name)} рядом — можно не торопиться.</p>`}</div>
    <div class="companion-bubble" style="--hero-color:${escapeHtml(activeHero.color)}"><span>${avatarContent(activeHero)}</span><span>${state.feedback === 'correct' ? 'Ура, получилось!' : 'Давай искать вместе!'}</span></div>
  </section>`;
}

function renderComplete() {
  const level = currentLevel();
  const levelRewards = (state.lastRewards.length ? state.lastRewards : (level.rewardIds || [level.rewardId])).map((id) => rewardById.get(id)).filter(Boolean);
  const allMainDone = levels.filter((item) => !item.secret).every((item) => state.completed.includes(item.id));
  const allDone = levels.every((item) => state.completed.includes(item.id));
  return `<section class="complete-card">
    ${state.currentLevel === 0 ? `<div class="checkpoint-chest"><img src="./assets/scenes/treasure-chest-open.svg" alt="Сундук с наградой" draggable="false"><span>✦ ✨ ✦</span></div>` : ''}
    <div class="confetti" aria-hidden="true">✦　✧　✦</div>
    <div class="complete-icon">${allDone ? '🌟' : '🎉'}</div>
    <p class="eyebrow">${allDone ? 'ЦЕЛОЕ ПРИКЛЮЧЕНИЕ ПРОЙДЕНО' : allMainDone ? 'СЕКРЕТНЫЙ ПОРТАЛ ЖДЁТ' : 'НОВЫЙ МИР ОТКРЫТ'}</p>
    <h1>${allDone ? 'Ты настоящий исследователь!' : allMainDone ? 'Пора заглянуть за портал!' : 'Ты отлично справился!'}</h1>
    <p class="complete-copy">${allDone ? 'Можно надеть любимые находки и отправиться в путешествие снова.' : allMainDone ? 'Ты прошёл все основные миры. Бонусный телепорт уже открыт на карте.' : `В ${escapeHtml(level.title)} теперь можно играть сколько захочется.`}</p>
    ${levelRewards.length ? `<div class="reward-reveal-grid">${levelRewards.map((reward) => `<div class="reward-reveal"><span>${rewardArt(reward)}</span><div><small>НОВАЯ НАХОДКА</small><strong>${escapeHtml(reward.name)}</strong></div></div>`).join('')}</div>` : ''}
    <div class="complete-actions"><button class="button button-primary" data-action="open-map">${allDone ? 'Посмотреть карту' : allMainDone ? 'Открыть телепорт' : 'Продолжить путь'} <span>→</span></button><button class="button button-quiet" data-action="collection">Заглянуть в инвентарь</button></div>
  </section>`;
}

function renderCheckpoint() {
  const level = currentLevel();
  const missionIndex = Math.max(0, Math.floor(state.currentStep / 5) - 1);
  const nextMission = getMission(level, missionIndex + 1);
  const reward = state.lastRewards.map((id) => rewardById.get(id)).find(Boolean);
  return `<section class="checkpoint-card">
    <div class="checkpoint-chest"><img src="./assets/scenes/treasure-chest-open.svg" alt="Открытый сундук" draggable="false"><span>✦ ✨ ✦</span></div>
    <p class="eyebrow">ПОЛОВИНА МИРА ПРОЙДЕНА</p>
    <h1>Портал уже светится!</h1>
    <p class="checkpoint-copy">Пять слов зажгли кристаллы. Можно продолжить сейчас или вернуться к карте.</p>
    ${reward ? `<div class="reward-reveal"><span>${rewardArt(reward)}</span><div><small>НАХОДКА ИЗ СУНДУКА</small><strong>${escapeHtml(reward.name)}</strong></div></div>` : ''}
    <div class="checkpoint-next"><span>ДАЛЬШЕ</span><strong>${escapeHtml(nextMission.title)}</strong><small>Ещё пять слов и новая находка</small></div>
    <div class="complete-actions"><button class="button button-primary" data-action="continue-expedition">Продолжить вылазку <span>→</span></button><button class="button button-quiet" data-action="open-map">Сделать привал</button></div>
  </section>`;
}

function renderCollection() {
  const activeHero = hero();
  const owned = state.rewards.map((id) => rewardById.get(id)).filter(Boolean);
  const worn = state.equipped.map((id) => rewardById.get(id)).filter(Boolean);
  const gearSlots = ['Голова', 'Тело', 'Ноги', 'Правая рука', 'Крылья', 'Спина', 'Амулет', 'Вторая рука'];
  const slotIcon = { 'Голова': '⛑', 'Тело': '◈', 'Ноги': '▰', 'Правая рука': '⚒', 'Крылья': '✦', 'Спина': '▧', 'Амулет': '◉', 'Вторая рука': '◇' };
  return `<section class="page-section">
    <div class="page-heading"><div><p class="eyebrow">МОИ НАХОДКИ</p><h1>Инвентарь героя</h1><p class="intro">Нажми на предмет, чтобы надеть его или убрать.</p></div><div class="hero-chip" style="--hero-color:${escapeHtml(activeHero.color)}"><span>${avatarContent(activeHero)}</span>${escapeHtml(activeHero.name)}</div></div>
    <section class="inventory-window" aria-label="Инвентарь в блочном стиле">
      <div class="inventory-titlebar"><span>ИНВЕНТАРЬ</span><span class="inventory-level">${owned.length} / 27</span></div>
      <div class="inventory-layout">
        <div class="equipment-panel"><div class="equipment-slots">${gearSlots.map((slot) => {
          const item = worn.find((reward) => reward.slot === slot);
          return `<button class="gear-slot ${item ? 'is-filled' : ''}" data-action="unequip-slot" data-slot="${escapeHtml(slot)}" title="${item ? `Снять: ${escapeHtml(item.name)}` : slot}"><span class="slot-art">${item ? rewardArt(item) : escapeHtml(slotIcon[slot])}</span><small>${escapeHtml(slot)}</small></button>`;
        }).join('')}</div>
          <div class="inventory-character" style="--hero-color:${escapeHtml(activeHero.color)}"><div class="character-art">${avatarContent(activeHero)}</div><div class="worn-pins">${worn.map((item) => `<i title="${escapeHtml(item.name)}">${rewardArt(item)}</i>`).join('')}</div><strong>${escapeHtml(activeHero.name)}</strong></div>
        </div>
        <div class="items-panel"><div class="inventory-label">ПРЕДМЕТЫ</div><div class="inventory-grid">${owned.map((item) => `<button class="inventory-item ${state.equipped.includes(item.id) ? 'is-equipped' : ''}" data-action="wear" data-id="${escapeHtml(item.id)}" aria-label="${escapeHtml(item.name)}, ${escapeHtml(item.slot)}${state.equipped.includes(item.id) ? ', надето' : ''}" aria-pressed="${state.equipped.includes(item.id)}"><span>${rewardArt(item)}</span>${state.equipped.includes(item.id) ? '<i>✓</i>' : ''}</button>`).join('')}${Array.from({ length: Math.max(0, 27 - owned.length) }, () => '<span class="inventory-empty" aria-hidden="true"></span>').join('')}</div></div>
      </div>
      <div class="hotbar-label">БЫСТРЫЙ ДОСТУП</div><div class="hotbar">${Array.from({ length: 9 }, (_, index) => {
        const item = worn[index] || owned[index];
        return `<div class="hotbar-slot ${item && state.equipped.includes(item.id) ? 'is-equipped' : ''}">${item ? rewardArt(item) : ''}</div>`;
      }).join('')}</div>
    </section>
    ${owned.length ? '' : `<div class="empty-collection"><span>🧺</span><h2>Пока пусто</h2><p>Первые находки появятся после десяти слов на зелёных холмах.</p><button class="button button-primary" data-action="open-map">На карту приключений <span>→</span></button></div>`}
  </section>`;
}

function advanceAfterCorrect() {
  if (state.screen !== 'play' || state.feedback !== 'correct') return;
  state.currentStep += 1;
  if (state.currentStep >= currentLevel().steps.length) {
    finishLevel();
    return;
  }
  if (state.currentStep % 5 === 0) {
    finishCheckpoint();
    return;
  }
  state.feedback = null;
  state.hintVisible = Boolean(currentLevel().hintsOnStart);
  persist();
  render();
}

function finishCheckpoint() {
  const level = currentLevel();
  const rewardId = (level.rewardIds || [])[0];
  state.lastRewards = rewardId ? [rewardId] : [];
  if (rewardId && !state.rewards.includes(rewardId)) state.rewards.push(rewardId);
  state.feedback = null;
  state.screen = 'checkpoint';
  persist();
  render();
}

function announce(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(announce.timer);
  announce.timer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

function startLevel(index) {
  if (!levels[index]) return;
  if (levels[index].secret) {
    if (!state.completed.includes(levels[index].unlockAfter)) return;
  } else if (index > state.unlockedLevel) return;
  const isCurrentLevel = index === state.currentLevel;
  state.currentLevel = index;
  state.currentStep = state.completed.includes(levels[index].id)
    ? 0
    : isCurrentLevel ? Math.min(state.currentStep, levels[index].steps.length - 1) : 0;
  state.lastRewards = [];
  state.feedback = null;
  state.hintVisible = Boolean(levels[index].hintsOnStart);
  state.screen = 'play';
  persist(); render();
}

function finishLevel() {
  const level = currentLevel();
  if (!state.completed.includes(level.id)) state.completed.push(level.id);
  if (!level.secret) state.unlockedLevel = Math.min(levels.length - 1, Math.max(state.unlockedLevel, state.currentLevel + 1));
  const rewardIds = level.rewardIds || [level.rewardId];
  state.lastRewards = rewardIds.slice(-1);
  for (const rewardId of rewardIds) {
    if (rewardId && !state.rewards.includes(rewardId)) state.rewards.push(rewardId);
  }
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

function playSuccessSound() {
  if (!state.soundEnabled) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    const context = new AudioContextClass();
    const now = context.currentTime;
    [659, 880].forEach((frequency, index) => {
      const tone = context.createOscillator();
      const volume = context.createGain();
      tone.type = 'sine';
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, now + index * 0.1);
      volume.gain.exponentialRampToValueAtTime(0.045, now + index * 0.1 + 0.025);
      volume.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.1 + 0.18);
      tone.connect(volume);
      volume.connect(context.destination);
      tone.start(now + index * 0.1);
      tone.stop(now + index * 0.1 + 0.19);
    });
    window.setTimeout(() => context.close(), 450);
  } catch { /* Audio remains optional on devices that do not support it. */ }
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
  else if (action === 'continue-expedition') {
    state.screen = 'play'; state.feedback = null; state.hintVisible = Boolean(currentLevel().hintsOnStart); render();
  } else if (action === 'toggle-sound') {
    state.soundEnabled = !state.soundEnabled; persist(); render();
  } else if (action === 'mine-block') {
    const levelId = currentLevel().id;
    if (!state.minedLevels.includes(levelId)) {
      state.minedLevels.push(levelId);
      state.emeralds += 1;
      persist(); render(); announce('Блок добыт! Ты нашёл изумруд!');
      if (state.soundEnabled && 'vibrate' in navigator) navigator.vibrate([35, 25, 55]);
    }
  } else if (action === 'answer') {
    if (state.feedback) return;
    state.feedback = id === currentStep().wordId ? 'correct' : 'wrong';
    state.hintVisible = state.feedback === 'wrong' && Boolean(currentLevel().hintsOnStart);
    if (state.feedback === 'correct') {
      playSuccessSound();
      if (state.soundEnabled && 'vibrate' in navigator) navigator.vibrate(45);
    }
    render();
    if (state.feedback === 'correct') window.setTimeout(advanceAfterCorrect, 500);
  } else if (action === 'retry') {
    state.feedback = null; state.hintVisible = Boolean(currentLevel().hintsOnStart); render();
  } else if (action === 'show-hint' || action === 'reveal-hint') {
    state.hintVisible = true;
    if (action === 'reveal-hint') state.feedback = null;
    render();
  } else if (action === 'speak') speak(text);
  else if (action === 'collection') { state.screen = 'collection'; render(); }
  else if (action === 'wear') {
    const item = rewardById.get(id);
    if (state.equipped.includes(id)) state.equipped = state.equipped.filter((equippedId) => equippedId !== id);
    else state.equipped = [...state.equipped.filter((equippedId) => rewardById.get(equippedId)?.slot !== item.slot), id];
    persist(); render();
  } else if (action === 'unequip-slot') {
    state.equipped = state.equipped.filter((equippedId) => rewardById.get(equippedId)?.slot !== button.dataset.slot);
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
