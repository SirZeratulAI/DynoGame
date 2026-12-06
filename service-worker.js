const CACHE_NAME = 'slovohody-shell-v4';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './assets/icon.svg',
  './assets/scenes/portal.svg',
  './assets/scenes/treasure-chest.svg',
  './assets/scenes/treasure-chest-open.svg',
  './assets/characters/creeper.svg',
  './assets/characters/enderman.svg',
  './assets/characters/axolotl.svg',
  './assets/characters/zombie.svg',
  './assets/characters/warden.svg',
  './assets/characters/cat.svg',
  './assets/characters/bee.svg',
  './assets/characters/allay.svg',
  './assets/characters/wolf.svg',
  './assets/characters/fox.svg',
  './assets/characters/panda.svg',
  './assets/characters/golem.svg',
  './assets/items/leather-cap.svg',
  './assets/items/wood-pickaxe.svg',
  './assets/items/golden-boots.svg',
  './assets/items/diamond-helmet.svg',
  './assets/items/backpack.svg',
  './assets/items/golden-elytra.svg',
  './assets/items/netherite-crown.svg',
  './assets/items/diamond-pickaxe.svg',
  './assets/items/netherite-chestplate.svg',
  './assets/items/sky-cape.svg',
  './assets/items/ender-pearl.svg',
  './assets/items/golden-apple.svg',
  './src/app.js',
  './src/data/characters.js',
  './src/data/words.js',
  './src/data/rewards.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((key) => key.startsWith('slovohody-shell-') && key !== CACHE_NAME)
    .map((key) => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
