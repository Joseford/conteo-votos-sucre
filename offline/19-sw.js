const C='conteo-off-v1',M='conteo-model';
self.addEventListener('install',e=>{e.waitUntil(self.skipWaiting())});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('conteo-off-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
async function model(){
 const c=await caches.open(M);const rs=[];
 for(let i=0;i<3;i++){const r=await c.match(new URL('__m'+i,self.registration.scope).href);if(!r)throw new Error('falta parte '+i);rs.push(r)}
 const total=(await Promise.all(rs.map(async r=>(await r.clone().blob()).size))).reduce((a,b)=>a+b,0);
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
 if(u.pathname.endsWith('/__model.tar.gz')){e.respondWith(model());return}
 if(/\.part\d/.test(u.pathname))return;
 e.respondWith(caches.match(r).then(m=>{
  const net=fetch(r).then(x=>{if(x.ok){const cp=x.clone();caches.open(C).then(c=>c.put(r,cp))}return x});
  return m?(net.catch(()=>{}),m):net.catch(()=>caches.match(new URL('./',self.registration.scope).href))}))});
