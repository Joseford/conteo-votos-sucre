const C='conteo-off-v1',M='conteo-model',CH=['model/es.part0','model/es.part1','model/es.part2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','app.js','app.css','manifest.json','icon.svg','offline.js'])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('conteo-off-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
async function chunk(u){const c=await caches.open(M);let r=await c.match(u);if(!r){r=await fetch(u);if(!r.ok)throw new Error('chunk');await c.put(u,r.clone())}return r}
async function model(){
 const rs=[];for(const u of CH)rs.push(await chunk(u));
 const sizes=await Promise.all(rs.map(async r=>(await r.clone().blob()).size));
 const total=sizes.reduce((a,b)=>a+b,0);
 let i=0,rd=null;
 const s=new ReadableStream({async pull(ctl){
  while(true){
   if(!rd){if(i>=rs.length){ctl.close();return}rd=rs[i++].body.getReader()}
   const {done,value}=await rd.read();
   if(done){rd=null;continue}
   ctl.enqueue(value);return}}});
 return new Response(s,{headers:{'Content-Type':'application/gzip','Content-Length':String(total)}})}
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);if(u.origin!==location.origin)return;
 if(u.pathname.endsWith('/model/es.tar.gz')){e.respondWith(model());return}
 if(u.pathname.includes('/model/'))return;
 e.respondWith(caches.match(r).then(m=>{
  const net=fetch(r).then(x=>{if(x.ok){const cp=x.clone();caches.open(C).then(c=>c.put(r,cp))}return x});
  return m?(net.catch(()=>{}),m):net.catch(()=>caches.match('index.html'))}))});
