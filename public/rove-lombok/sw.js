'use strict';
const name='rove.lombok.10.shell';
const previous='rove.lombok.9.shell';
const shell=['./','./index.html','./manifest.webmanifest','./guide.css','./reading.css','./guide-player.js','./collection.js','./encounters.js','./features.js','./map.js','./geo.js','./route.js','./stories.js','./stories-es.js','./tracks-es.js','./tracks.js','./places.js','./scores.js','./icons.js','./vectors.js','./logo.svg','./apple.png','./icon.png','./dm.ttf','./elev.webp','./relief.webp','./font-license.txt','./lucide-license.txt'];
const art=[...Array.from({length:16},(_,i)=>'./art/'+i+'.webp'),...Array.from({length:3},(_,i)=>'./art/cover'+i+'.webp')];
const changed=new Set(['./','./index.html','./guide-player.js','./features.js','./reading.css']);
const absolute=path=>new URL(path,self.registration.scope).href;
const lookup=new Map([...shell,...art].map(path=>[new URL(absolute(path)).pathname,path]));
const buckets={en:'rove.lombok.2.audio',es:'rove.lombok.es.1.audio'};
const epoch={en:0,es:0};
const pending=new Map();
const match=(cache,path)=>cache.match(absolute(path),{ignoreVary:true});

async function each(paths,limit,fn){
  let index=0;
  async function take(){while(index<paths.length)await fn(paths[index++])}
  await Promise.all(Array.from({length:limit},take))
}
function shared(key,load){
  if(!pending.has(key)){
    const task=load().finally(()=>{if(pending.get(key)===task)pending.delete(key)});
    pending.set(key,task)
  }
  return pending.get(key)
}
async function install(){
  const cache=await caches.open(name);
  const prior=(await caches.keys()).includes(previous)?await caches.open(previous):null;
  // Only the shell is mandatory. A first visit does not download the artwork collection.
  await each(shell.filter(p=>p!=='./'),4,async path=>{
    const key=absolute(path);
    if(prior&&!changed.has(path)){
      const existing=await match(prior,path);
      if(existing?.status===200){await cache.put(key,existing);return}
    }
    for(let attempt=0;attempt<3;attempt++){
      try{
        // Let the HTTP cache satisfy files just loaded by the page. Revalidate the entry point.
        const req=new Request(key,{cache:path==='./index.html'?'no-cache':'default',signal:AbortSignal.timeout(30000)});
        const response=await fetch(req);
        if(response.status!==200||(path!=='./index.html'&&/text\/html/i.test(response.headers.get('content-type'))))throw Error('Incomplete guide');
        await cache.put(key,response);return
      }catch(error){
        if(attempt===2)throw error;
        await new Promise(resolve=>setTimeout(resolve,500*(attempt+1)))
      }
    }
  });
  // GitHub Pages serves the same document under both addresses.
  await cache.put(absolute('./'),await match(cache,'./index.html'));
  if(prior)await each(art,2,async path=>{
    try{const saved=await match(prior,path);if(saved?.status===200)await cache.put(absolute(path),saved)}catch{}
  });
  await self.skipWaiting()
}
self.addEventListener('install',ev=>ev.waitUntil(install()));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==name&&/^rove\.lombok\.\d+\.shell$/.test(k))await caches.delete(k);
  await self.clients.claim()
})()));

async function asset(path,navigate){
  const key=absolute(path);
  const cache=await caches.open(name);
  const saved=await match(cache,path);
  if(navigate){
    // Stay up to date without making a traveller wait indefinitely for a connection.
    try{
      const res=await fetch(navigate,{signal:AbortSignal.timeout(4000)});
      return res.ok||!saved?res:saved
    }catch{if(saved)return saved}
  }
  if(saved)return saved;
  const response=await shared(key,async()=>{
    const res=await fetch(new Request(key,{signal:AbortSignal.timeout(30000)}));
    if(res.status===200&&!/text\/html/i.test(res.headers.get('content-type'))){
      try{await cache.put(key,res.clone())}catch{}
    }
    return res
  });
  return response.clone()
}
async function prefetchArt(){
  let complete=true;
  await each(art,2,async path=>{try{if(!(await asset(path)).ok)complete=false}catch{complete=false}});
  return complete
}
self.addEventListener('message',ev=>{
  const data=ev.data;
  if(data?.type==='cache-art')ev.waitUntil(prefetchArt().then(ok=>ev.ports?.[0]?.postMessage({type:'art-cached',ok})));
  // The app owns removal. Separate old in-flight loads from subsequent playback.
  if(data?.type==='audio-clear'&&(data.lang==='es'||data.lang==='en'))epoch[data.lang]++
});

function renderAudio(file,range){
  const size=file.size;
  const headers={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(size)};
  if(!range)return new Response(file,{headers});
  const parts=/^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  // A full response is allowed for an unrecognised unit or a multipart request.
  if(!parts||(!parts[1]&&!parts[2]))return new Response(file,{headers});
  const start=parts[1]?Number(parts[1]):Math.max(size-Number(parts[2]),0);
  const end=parts[1]&&parts[2]?Math.min(Number(parts[2]),size-1):size-1;
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size,'Accept-Ranges':'bytes'}});
  headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
  headers['Content-Length']=String(end-start+1);
  return new Response(file.slice(start,end+1),{status:206,headers})
}
async function completeFile(response){
  if(!response||response.status!==200||response.headers.has('content-range')||/^(text\/|application\/json)/i.test(response.headers.get('content-type')))return null;
  const blob=await response.blob();
  const length=Number(response.headers.get('content-length'));
  // The app rejects truncated clips, too. Every published narration exceeds this floor.
  if(blob.size<15000||(length&&!response.headers.has('content-encoding')&&blob.size!==length))return null;
  return blob
}
async function loadTrack(key,lang,id,generation){
  // Open once per transaction. A deleted cache is never reopened here after a network delay.
  let cache;
  try{
    cache=await caches.open(buckets[lang]);
    const saved=await cache.match(key,{ignoreVary:true});
    const file=await completeFile(saved);
    if(file)return file;
    if(saved)await cache.delete(key)
  }catch{}
  // A fresh request deliberately drops the player's Range header and abort signal.
  const response=await fetch(new Request(key,{mode:'same-origin',redirect:'error',signal:AbortSignal.timeout(30000)}));
  if(!response.ok)return response;
  const file=await completeFile(response);
  if(!file)return new Response(null,{status:502});
  if(cache&&epoch[lang]===generation){
    try{
      await cache.put(key,renderAudio(file));
      if(epoch[lang]===generation&&(await caches.keys()).includes(buckets[lang])){
        for(const client of await self.clients.matchAll({type:'window'})){
          if(client.url.startsWith(self.registration.scope))client.postMessage({type:'audio-saved',id,lang})
        }
      }
    }catch{} // Storage restrictions must not prevent playback.
  }
  return file
}
async function audioResponse(request,lang,id,path){
  const generation=epoch[lang],key=absolute(path);
  const item=await shared(generation+':'+key,()=>loadTrack(key,lang,id,generation));
  return item instanceof Response?item.clone():renderAudio(item,request.headers.get('range'))
}
self.addEventListener('fetch',ev=>{
  const req=ev.request;
  if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(u.origin!==location.origin||!req.url.startsWith(self.registration.scope))return;
  const path=u.pathname.slice(new URL(self.registration.scope).pathname.length);
  const track=/^audio(-es)?\/([a-z0-9-]+)\.mp3$/.exec(path);
  if(track){ev.respondWith(audioResponse(req,track[1]?'es':'en',track[2],path));return}
  const item=lookup.get(u.pathname);
  if(item&&!req.headers.has('range'))ev.respondWith(asset(item,req.mode==='navigate'?req:null))
});
