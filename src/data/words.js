// Vocabulary lives outside the game logic. Add entries with unique ids and reuse them in level steps.
export const words = {
  kot: { id: 'kot', text: 'КОТ', syllables: ['КОТ'], image: '🐈', hint: 'Он мурлычет и любит спать.' },
  dom: { id: 'dom', text: 'ДОМ', syllables: ['ДОМ'], image: '🏠', hint: 'Здесь живут и отдыхают.' },
  mak: { id: 'mak', text: 'МАК', syllables: ['МАК'], image: '🌺', hint: 'Красный цветок в поле.' },
  sok: { id: 'sok', text: 'СОК', syllables: ['СОК'], image: '🧃', hint: 'Его пьют из стакана.' },
  kotik: { id: 'kotik', text: 'КОТИК', syllables: ['КО', 'ТИК'], image: '🐱', hint: 'Маленький пушистый друг.' },
  reka: { id: 'reka', text: 'РЕКА', syllables: ['РЕ', 'КА'], image: '🏞️', hint: 'Вода течёт между берегами.' },
  lisa: { id: 'lisa', text: 'ЛИСА', syllables: ['ЛИ', 'СА'], image: '🦊', hint: 'Рыжая жительница леса.' },
  luna: { id: 'luna', text: 'ЛУНА', syllables: ['ЛУ', 'НА'], image: '🌙', hint: 'Она светит ночью.' },
  robot: { id: 'robot', text: 'РОБОТ', syllables: ['РО', 'БОТ'], image: '🤖', hint: 'Механический помощник.' },
  kometa: { id: 'kometa', text: 'КОМЕТА', syllables: ['КО', 'МЕ', 'ТА'], image: '☄️', hint: 'Она летит по небу с хвостом.' },
  korova: { id: 'korova', text: 'КОРОВА', syllables: ['КО', 'РО', 'ВА'], image: '🐄', hint: 'Большое домашнее животное.' },
  raketa: { id: 'raketa', text: 'РАКЕТА', syllables: ['РА', 'КЕ', 'ТА'], image: '🚀', hint: 'На ней летят в космос.' }
};

// Every step points to a correct word and three picture choices. Change the content here, not in app code.
export const levels = [
  {
    id: 'meadow', title: 'Зелёные холмы', place: 'Равнина блоков', icon: '🌿', color: '#a9db83',
    goal: 'Помоги найти знакомые вещи', rewardId: 'leaf-cap', mode: 'word',
    steps: [
      { wordId: 'kot', choices: ['kot', 'dom', 'mak'] },
      { wordId: 'dom', choices: ['dom', 'sok', 'kot'] },
      { wordId: 'mak', choices: ['mak', 'sok', 'dom'] }
    ]
  },
  {
    id: 'river', title: 'Шумная речка', place: 'Берег речки', icon: '💧', color: '#7ccce3',
    goal: 'Собери слово по слогам', rewardId: 'river-boots', mode: 'syllables',
    steps: [
      { wordId: 'kotik', choices: ['kotik', 'lisa', 'luna'] },
      { wordId: 'reka', choices: ['reka', 'lisa', 'robot'] },
      { wordId: 'lisa', choices: ['lisa', 'luna', 'reka'] }
    ]
  },
  {
    id: 'forest', title: 'Шёпотный лес', place: 'Тёмный лес', icon: '🌲', color: '#80c6a0',
    goal: 'Найди героя по короткой фразе', rewardId: 'forest-backpack', mode: 'phrase',
    steps: [
      { wordId: 'luna', choices: ['luna', 'kotik', 'reka'], phrase: 'Найди ночное небо.' },
      { wordId: 'robot', choices: ['robot', 'kometa', 'korova'], phrase: 'Позови железного друга.' },
      { wordId: 'korova', choices: ['korova', 'raketa', 'robot'], phrase: 'Найди большого друга.' }
    ]
  },
  {
    id: 'cave', title: 'Звонкая пещера', place: 'Кристальная гора', icon: '💎', color: '#b5a2df',
    goal: 'Прочитай новые слова в своём темпе', rewardId: 'crystal-crown', mode: 'syllables',
    steps: [
      { wordId: 'kometa', choices: ['kometa', 'raketa', 'korova'] },
      { wordId: 'raketa', choices: ['raketa', 'robot', 'kometa'] },
      { wordId: 'robot', choices: ['robot', 'korova', 'lisa'] }
    ]
  },
  {
    id: 'sky', title: 'Остров облаков', place: 'Небесный остров', icon: '☁️', color: '#8ec8ee',
    goal: 'Собери слова для большого открытия', rewardId: 'sky-cape', mode: 'phrase',
    steps: [
      { wordId: 'raketa', choices: ['raketa', 'kometa', 'kotik'], phrase: 'Найди корабль для полёта.' },
      { wordId: 'kometa', choices: ['kometa', 'korova', 'luna'], phrase: 'Найди звезду с хвостом.' },
      { wordId: 'luna', choices: ['luna', 'robot', 'reka'], phrase: 'Найди спутник Земли.' }
    ]
  }
];
