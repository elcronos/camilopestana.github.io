const name='rove.lombok.8.shell';
const shell=['./','./index.html','./manifest.webmanifest','./guide.css','./tour.js','./collection.js','./map.js','./geo.js','./route.js','./stories.js','./stories-es.js','./tracks-es.js','./tracks.js','./places.js','./scores.js','./icons.js','./vectors.js','./logo.svg','./apple.png','./icon.png','./dm.ttf','./elev.webp','./relief.webp','./font-license.txt','./lucide-license.txt',...Array.from({length:16},(_,i)=>'./art/'+i+'.webp'),...Array.from({length:3},(_,i)=>'./art/cover'+i+'.webp')];
self.addEventListener('install',ev=>ev.waitUntil((async()=>{
 const c=await caches.open(name);
 // Limit concurrent requests on mobile and retry only the asset that stalled.
 let index=0;
 async function cacheNext(){
   while(index<shell.length){
     const path=shell[index++];
     for(let i=0;i<3;i++){
       try{
         const request=new Request(path,{cache:'reload',signal:AbortSignal.timeout(30000)});
         const r=await fetch(request);
         if(!r.ok||r.status!==200)throw Error('Incomplete guide');
         await c.put(request,r);
         break
       }catch(err){
         if(i===2)throw err;
         await new Promise(resolve=>setTimeout(resolve,500*(i+1)))
       }
     }
   }
 }
 await Promise.all([cacheNext(),cacheNext(),cacheNext(),cacheNext()]);
 await self.skipWaiting()
})()));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
 for(const k of await caches.keys())if(k!==name&&k.startsWith('rove.lombok.')&&k.endsWith('.shell'))await caches.delete(k);
 await self.clients.claim()
})()));
self.addEventListener('fetch',ev=>{
 const req=ev.request;
 if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
 // A language switch may request a track while its local audio buffers are loading.
 const base=new URL(self.registration.scope);
 if(req.url.startsWith(base.href)){
   const match=req.url.slice(base.href.length).match(/^audio(-es)?\/[a-z0-9-]+\.mp3$/);
   if(match){
     ev.respondWith((async()=>{
       const bucket=await caches.open(match[1]?'rove.lombok.es.1.audio':'rove.lombok.2.audio');
       const saved=await bucket.match(req.url);
       if(!saved)return fetch(req);
       const range=req.headers.get('range');if(!range)return saved;
       const numbers=/^bytes=(\d+)-(\d*)$/i.exec(range);if(!numbers)return fetch(req);
       const file=await saved.blob(),start=+numbers[1],end=numbers[2]?Math.min(+numbers[2],file.size-1):file.size-1;
       if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+file.size}});
       return new Response(file.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':'bytes '+start+'-'+end+'/'+file.size,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}})
     })());return;
   }
 }
 if(req.headers.has('range'))return;
 const u=new URL(req.url);
 if(!shell.some(p=>new URL(p,self.registration.scope).pathname===u.pathname))return;
 ev.respondWith((async()=>{
   const c=await caches.open(name),cached=await c.match(req,{ignoreSearch:true});
   if(req.mode==='navigate'){
    try{const r=await fetch(req,{signal:AbortSignal.timeout(4000)});if(r.ok)return r;return cached||r}catch{return cached||await c.match('./')}
   }
   return cached||fetch(req)
 })())
})
