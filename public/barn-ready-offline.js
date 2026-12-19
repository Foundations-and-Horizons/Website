'use strict';
const CACHE_PREFIX = 'barn-ready-public-shell-';
const CACHE_NAME = CACHE_PREFIX + '3';
const SHELL = '/rodeo/barn-ready.html';
const LEGACY = '/rodeo/turn-and-burn.html';
const ASSETS = new Set([
 SHELL, LEGACY, '/rodeo/site.webmanifest', '/rodeo/barn-ready.css',
 '/rodeo/barn-ready-model.js', '/rodeo/barn-ready.js', '/rodeo/barn-ready-cleanup.js',
 '/rodeo/barn-ready-reliability.js', '/rodeo/barn-ready-reliability.css',
 ...['barn-ready-logo','barn-ready-icon-192','barn-ready-icon-512','barn-ready-icon-maskable-512','my-horses-logo','on-the-road-logo','turn-and-burn-logo'].map(x=>'/rodeo/'+x+'.png'),
 ...['bareback','breakaway','bulls','goats','poles','saddle','steer','team','tiedown'].map(x=>'/rodeo/event-logos/'+x+'.png'),
 ...['gymkhana','keyhole','scurry','quadrangle','pleasure','trail','horsemanship','reining','halter','showmanship','snaffle','other-class'].map(x=>'/rodeo/event-logos/'+x+'.webp'),
 ...['calendar','home','profile'].map(x=>'/rodeo/nav-logos/'+x+'.png')
]);
self.addEventListener('install', event => event.waitUntil((async()=>{
 const cache = await caches.open(CACHE_NAME);
 const requests = Array.from(ASSETS, path=>new Request(path,{cache:'reload'}));
 await cache.addAll(requests);
 const extra = new Set([LEGACY+'?v=2']);
 for (const path of [SHELL,LEGACY]) {
   const mark = await (await cache.match(path)).text();
   for (const part of mark.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
     const u = new URL(part[1], self.location.origin);
     if (u.origin===self.location.origin && ASSETS.has(u.pathname) && u.search) extra.add(u.pathname+u.search);
   }
 }
 if(extra.size) await cache.addAll(Array.from(extra, path=>new Request(path,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async()=>{
 for(const name of await caches.keys()) if(name.startsWith(CACHE_PREFIX) && name!==CACHE_NAME) await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch', event=>{
 const r=event.request, u=new URL(r.url), path=u.pathname;
 if(r.method!=='GET' || u.origin!==self.location.origin) return;
 const wrapper = r.mode==='navigate' && (path==='/rodeo' || path==='/rodeo/');
 if(!wrapper && !ASSETS.has(path)) return;
 event.respondWith((async()=>{
   const cache=await caches.open(CACHE_NAME);
   const isPage = wrapper || r.mode==='navigate' || path===SHELL || path===LEGACY;
   if(!isPage){
     const hit=await cache.match(r);
     if(hit) return hit;
   }
   try {
     const response=await fetch(r, {signal:AbortSignal.timeout(2800)});
     if(response.ok || (!isPage && response.status<500)) return response;
   } catch (_) {}
   const stored=await cache.match(wrapper?SHELL:r) || await cache.match(wrapper?SHELL:path);
   return stored || new Response('Open Barn Ready online once before using it offline.', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
 })());
});
