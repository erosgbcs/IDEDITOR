/* IDEDITOR app-shell + runtime asset cache. First-time CDN assets still need internet. */
const CACHE_NAME = 'ideditor-shell-v3';
const APP_SHELL = ['./', './index.html', './style.css', './script.js', './ai-agents.js', './manifest.json', './icon-192x192.png', './icon-512x512.png'];
const CDN_ASSETS = [
  'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/vs2015.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/marked/11.1.1/marked.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js',
  'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs/loader.js',
  'https://cdn.jsdelivr.net/npm/lz-string@1.5.0/libs/lz-string.min.js'
];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await Promise.allSettled(CDN_ASSETS.map(url => cache.add(new Request(url, {mode:'no-cors'}))));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Cache same-origin app files and CDN scripts/styles used by the editor. Runtime caching
  // also stores Monaco's lazily-loaded modules after they have been fetched once.
  const isAppAsset = url.origin === self.location.origin;
  const isCdnAsset = ['cdnjs.cloudflare.com','cdn.jsdelivr.net'].includes(url.hostname);
  if (!isAppAsset && !isCdnAsset) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response && (response.ok || response.type === 'opaque')) await cache.put(request, response.clone());
    return response;
  })());
});
