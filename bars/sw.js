// Top Shelf moved to its own site. This clears the old offline copy and switches itself off.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('bars-')).map(n=>caches.delete(n)))).then(()=>self.registration.unregister())));
