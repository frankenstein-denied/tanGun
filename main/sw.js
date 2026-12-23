const cacheName='tangun-practice-v1';
const files=['./','./index.html','./interaction.js','./targeting.js','./manifest.webmanifest','./app-icon.svg',...['pistol.svg','revolver.svg','shotgun.svg','rifle.svg','frag.svg','stun.svg','credits.txt','rifle-source.txt','cz.wav','mosin.wav','shotty.wav','sks.wav','explosion.wav'].map(name=>'./assets/'+name)];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('tangun-practice-')&&key!==cacheName).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==location.origin)return;
  if(event.request.mode==='navigate'){
    event.respondWith(fetch(event.request).catch(()=>caches.open(cacheName).then(cache=>cache.match('./index.html'))));return;
  }
  event.respondWith(caches.open(cacheName).then(cache=>cache.match(event.request)).then(cached=>cached??fetch(event.request)));
});

