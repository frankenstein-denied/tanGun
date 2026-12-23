const name='tangun-offline-v3';
self.addEventListener('install',event=>event.waitUntil(caches.open(name).then(cache=>cache.addAll(['/','/manifest.webmanifest','/app-icon.svg'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('tangun-')&&key!==name).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==location.origin||url.pathname.startsWith('/api/'))return;
  event.respondWith(fetch(event.request).then(response=>{
    if(response.ok){const copy=response.clone();event.waitUntil(caches.open(name).then(cache=>cache.put(event.request,copy)));}
    return response;
  }).catch(async()=>await caches.match(event.request)??(event.request.mode==='navigate'?await caches.match('/'):Response.error())));
});


self.addEventListener('message',event=>{
  if(event.data?.type!=='prepare-offline'||!Array.isArray(event.data.chunks))return;
  const chunks=event.data.chunks.filter(path=>typeof path==='string'&&/^\/_next\/static\/[a-z0-9_./-]+$/i.test(path)&&!path.includes('..'));
  if(!chunks.length)return;
  const assets=['cz.wav','mosin.wav','shotty.wav','sks.wav','explosion.wav','pistol.svg','revolver.svg','shotgun.svg','rifle.svg','frag.svg','stun.svg'];
  event.waitUntil(caches.open(name).then(cache=>cache.addAll([...new Set(chunks),...assets.map(file=>'/assets/'+file)]))
    .then(()=>event.ports[0]?.postMessage('offline-ready')).catch(()=>{}));
});

