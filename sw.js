/* Random Life service worker: lets the game open offline. Bump V to force an update. */
const V='rl-v6',FILES=['./','pwa/manifest.webmanifest','pwa/icon-192.png','pwa/icon-512.png','pwa/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return; // analytics etc. go straight to the network
  if(/version\.txt$/.test(new URL(r.url).pathname))return; // always from the network
  if(r.mode==='navigate'&&new URL(r.url).pathname.replace(/index\.html$/,'')===new URL('./',self.location).pathname){ // the game page only, never privacy.html or pwa/: newest copy when online, saved copy when offline
    // on a weak signal, open the saved copy after 4 seconds; the new one is stored for next time
    const net=fetch(r.url,{cache:'no-cache'}).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put('./',cp))}return res});
    e.waitUntil(net.catch(()=>{}));
    const saved=()=>caches.match('./');
    e.respondWith(Promise.race([net,new Promise(ok=>setTimeout(ok,4000))]).then(res=>res||saved().then(h=>h||net)).catch(()=>saved()));
    return;
  }
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res})));
});
