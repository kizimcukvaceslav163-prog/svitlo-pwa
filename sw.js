const prefix='svitlo-shell:'+self.registration.scope+'|';
const version=prefix+'2';
const files=['./index.html','./styles.css','./app.js','./themes.js','./i18n.js','./sources.js','./manifest.webmanifest','./icons/180.png','./icons/192.png','./icons/512.png',...['cat','dog','bear','mouse','penguin','fox','owl','jerboa'].flatMap(p=>['sleep','wake','happy','sad','cry'].map(s=>'./assets/pets/'+p+'/'+s+'.png'))];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const k of await caches.keys()) if(k.startsWith(prefix) && k!==version) await caches.delete(k);
    await self.clients.claim();
  })());
});
const shell=new Set(files.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  const entry=req.mode==='navigate' && (url.origin+url.pathname===self.registration.scope || url.origin+url.pathname===new URL('./index.html',self.registration.scope).href);
  if(!entry && !shell.has(req.url)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    return (await cache.match(entry?'./index.html':req)) || fetch(req);
  })());
});
