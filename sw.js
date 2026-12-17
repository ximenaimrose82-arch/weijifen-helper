const CACHE='weijifen-20261217e';
const ASSETS=['./','index.html','assets/style.css?v=20261217e','assets/enhance.js?v=20261217e','assets/portal.css?v=20261217e','assets/portal.js?v=20261217e','assets/integrated.css?v=20261217e','assets/integrated.js?v=20261217e','assets/app.js?v=20261217e','assets/icon.svg','manifest.webmanifest','data/toc.js','vendor/katex/katex.min.css','vendor/katex/katex.min.js','vendor/katex/auto-render.min.js','vendor/marked.umd.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return r}).catch(()=>caches.match(e.request)));
});
