const V='meal-20270102163000';
const FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','feed.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('meal-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// Newest copy first, saved copy when offline or slow.
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(/\/(spearfishing|fireground|engine-7|bars)\//.test(u.pathname))return; // separate apps, never cached here
  const font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(u.origin!==location.origin&&!font)return;
  const key=q.mode==='navigate'?'./':q;
  e.respondWith((async()=>{const c=await caches.open(V),old=await c.match(key,{ignoreSearch:!font});if(font&&old)return old;
    const net=fetch(q).then(r=>{if(r.ok||r.type==='opaque')c.put(key,r.clone());return r});net.catch(()=>{});
    if(!old)return net;try{const r=await Promise.race([net,new Promise((_,n)=>setTimeout(n,4000))]);return r.ok?r:old}catch{return old}})())});
