const C='conteo-v5';
const CORE=['./','index.html','app.js','app.css','manifest.json','icon.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(CORE.map(u=>fetch(u,{cache:'reload'}).then(x=>x.ok?c.put(u,x):0).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k==='conteo-v3'||k==='conteo-v4').map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin||u.pathname.indexOf('/offline/')>=0)return;
e.respondWith(caches.match(r,{ignoreSearch:true}).then(m=>{const net=fetch(r.url,{cache:'no-cache'}).then(x=>{if(x&&x.ok){const cp=x.clone();caches.open(C).then(c=>c.put(r,cp))}return x}).catch(()=>null);return m||net.then(x=>x||caches.match('index.html'))}))});
