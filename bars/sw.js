// Newest copy first, saved copy when offline or slow. Only this folder's own files are kept.
const V='bars-1',FILES=['./','venues.json','feed.json','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('bars-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin)return;
  const key=q.mode==='navigate'?'./':q;
  e.respondWith((async()=>{const c=await caches.open(V),old=await c.match(key,{ignoreSearch:true}),net=fetch(q).then(r=>{if(r.ok)c.put(key,r.clone());return r});net.catch(()=>{});
    if(!old)return net;try{const r=await Promise.race([net,new Promise((_,n)=>setTimeout(n,5000))]);return r.ok?r:old}catch{return old}})())});
