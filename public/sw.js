// V1.5: never return cached HTML while a server is reachable.
const CACHE='distance-window-moon-window-v3';
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./manifest.webmanifest','./icons/moon-window-180.png','./icons/moon-window-192.png'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('distance-window-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/api/'))return;if(e.request.mode==='navigate'||u.pathname==='/'||u.pathname==='/index.html'){e.respondWith(fetch(e.request,{cache:'no-cache'}).catch(()=>new Response('<!doctype html><meta name="viewport" content="width=device-width"><title>Distance Window offline</title><h1>Our room is offline</h1><p>Reconnect and reload to open the current version.</p>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}})));return;}e.respondWith(fetch(e.request).catch(()=>caches.match(e.request).then(r=>r||Response.error())));});

self.addEventListener('pushsubscriptionchange',event=>{
    const old=event.oldSubscription;
    if(!old)return;
    event.waitUntil((async()=>{
        const next=event.newSubscription||await self.registration.pushManager.subscribe(old.options);
        await fetch('/api/push-renew',{method:'POST',credentials:'same-origin',
            headers:{'Content-Type':'application/json'},body:JSON.stringify({...next.toJSON(),previous:old.endpoint})});
    })());
});
self.addEventListener('push',event=>{
    let notice={title:'Your shared room',body:'Open Distance Window to catch up.',tag:'room'};
    try{if(event.data)Object.assign(notice,event.data.json())}catch{/* Show the room alert for an older payload. */}
    event.waitUntil(self.registration.showNotification(notice.title,{
        body:notice.body,icon:'/icons/moon-window-192.png',tag:'dw-'+notice.tag,
        data:{target:notice.target==='together'?'together':'room'}
    }));
});
self.addEventListener('notificationclick',event=>{
    event.notification.close();
    const target=event.notification.data?.target||'room';
    event.waitUntil((async()=>{
        const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true});
        for(const page of pages){
            if(new URL(page.url).origin!==self.location.origin)continue;
            await page.focus();page.postMessage({type:'room-notification',target});return;
        }
        await self.clients.openWindow(target==='together'?'./?view=together':'./');
    })());
});
