// @linked docs/specs/2026-12-05-first-board-design.md
const root=self.registration.scope, prefix='pizarra:'+new URL(root).pathname+':';
// @linked docs/specs/2026-12-05-board-update-design.md
const release=prefix+'v7';
const list=['./','./index.html','./styles.css','./app.mjs','./model.mjs','./manifest.webmanifest','./icons/app.svg','./icons/apple.png','./icons/192.png','./icons/512.png'].map(p=>new URL(p,root).href);
const entry=new URL('./index.html',root).href;
// @linked docs/specs/2026-12-05-ipad-legacy-design.md
const classic=['ipad.html','ipad.css','ipad.js'].map(file=>new URL(file,root).pathname);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  await (await caches.open(release)).addAll(list.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(key=>key.startsWith(prefix)&&key!==release).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(root)||classic.includes(new URL(request.url).pathname))return;
  const key=request.mode==='navigate'?entry:list.includes(request.url)?request:null;
  if(key)event.respondWith((async()=>await (await caches.open(release)).match(key)??fetch(request))());
});
