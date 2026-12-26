const C='ytpl-v3',A=['./','index.html','manifest.json?v=2','css/app.css','js/ui.js','js/db.js','js/api.js','assets/icon.svg?v=2','assets/icon-192.png?v=2','assets/icon-512.png?v=2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;if(u.origin!==location.origin&&!u.hostname.endsWith('ytimg.com'))return;
e.respondWith(caches.match(e.request).then(m=>{const f=fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>m);return m||f}))});
