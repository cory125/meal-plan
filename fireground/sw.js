const V='fireground-10',FILES=['./','index.html','style.css?v=10','content.js?v=10','doctrine.js?v=10','marking-full.js?v=10','library.json?v=10','marking.js?v=10','turnout.js?v=10','wordback.js?v=10','audio.js?v=10','photo.js?v=10','app.js?v=10','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','qr.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('fireground-')&&n!==V&&n!=='fireground-docs').map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// Newest copy first, saved copy when offline or slow.
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;const font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(u.origin!==location.origin&&!font)return;
 if(u.pathname.endsWith('.pdf')){e.respondWith((async()=>{const c=await caches.open('fireground-docs');return(await c.match(u.pathname))||fetch(q)})());return}
 const key=q.mode==='navigate'?'./':q;
 e.respondWith((async()=>{const c=await caches.open(V),old=await c.match(key);if(font&&old)return old;const net=(font?fetch(q):fetch(q.url,{cache:'no-cache'})).then(r=>{if(r.ok||r.type==='opaque')c.put(key,r.clone());return r});net.catch(()=>{});if(!old)return net;try{const r=await Promise.race([net,new Promise((_,n)=>setTimeout(n,4000))]);return r.ok?r:old}catch{return old}})())});
