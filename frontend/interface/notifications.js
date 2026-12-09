const pushOwnerKey='dw-push-member';
function canPush(){
    return isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
}
function notificationControls(){
    if(!cloudMode||!sync||!account)return '';
    const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    if(ios&&!navigator.standalone&&!matchMedia('(display-mode: standalone)').matches)
        return '<p>For phone alerts, use Safari → Share → Add to Home Screen. Open the installed app, sign in and enable notifications there (iOS 16.4 or newer).</p>';
    if(!canPush())return '<p>This browser does not offer phone notifications. Open the room in a browser that supports Web Push.</p>';
    const enabled=localStorage.getItem(pushOwnerKey)===account.username&&Notification.permission==='granted';
    return '<button class="wide" id="pushToggle" aria-pressed="'+enabled+'">'+(enabled?'Turn off phone notifications':'Enable phone notifications')+'</button>'+
        (enabled?'<button class="wide" id="pushTest">Send a test to this device</button>':'')+
        '<small id="pushStatus" role="status">'+(Notification.permission==='denied'?'Notifications are blocked. Allow them in your device’s app or browser settings.':'Get alerts when your partner invites you, misses you or changes activity.')+'</small>';
}
async function pushRegistration(){
    let timer;
    try{return await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(Error('The app update is still loading. Reopen the room and try again.')),8000);
    })])}finally{clearTimeout(timer)}
}
async function registerPush(member){
    const registration=await pushRegistration();
    const result=await fetch('/api/push-key',{cache:'no-store'});
    if(!result.ok)throw Error('The room’s push service is unavailable.');
    const {key}=await result.json();
    const raw=Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
    let sub=await registration.pushManager.getSubscription();
    const prior=sub?.options.applicationServerKey;
    if(sub&&((sub.expirationTime&&sub.expirationTime<=Date.now())||!prior||String(new Uint8Array(prior))!==String(raw))){
        await sub.unsubscribe();sub=null;
    }
    sub??=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:raw});
    if(account?.username!==member)throw Error('Account changed. Open settings again.');
    await accountRequest('push-device',sub.toJSON());
    localStorage.setItem(pushOwnerKey,member);
    return sub;
}
async function togglePush(button){
    const member=account?.username;if(!member)return;
    button.disabled=true;
    const note=$('pushStatus'),off=button.getAttribute('aria-pressed')==='true';
    try{
        if(off){
            await accountRequest('push-device',{enabled:false});
            localStorage.removeItem(pushOwnerKey);
            const sub=await (await pushRegistration()).pushManager.getSubscription();
            if(sub)await sub.unsubscribe();
        }else{
            if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted')
                throw Error('Allow notifications in this device’s site settings, then try again.');
            await registerPush(member);
        }
        if(panel==='settings')renderPanel();
    }catch(error){note.textContent=error.message||'Could not change notifications.'}
    finally{button.disabled=false}
}
async function testPush(button){
    const note=$('pushStatus'),member=account?.username;button.disabled=true;
    try{
        const sub=await registerPush(member);
        try{await accountRequest('push-test',{})}
        catch(err){
            if(err.status!==410)throw err;
            await sub.unsubscribe();await registerPush(member);await accountRequest('push-test',{});
        }
        note.textContent='Your phone’s push service accepted the test. Check Notification Centre and your Focus or Do Not Disturb settings if it stays quiet.';
    }catch(error){note.textContent=error.message||'The test could not be sent.'}
    finally{button.disabled=false}
}
async function restorePush(member){
    if(!canPush()||!member||!sync||localStorage.getItem(pushOwnerKey)!==member)return;
    try{
        const reg=await pushRegistration(),sub=await reg.pushManager.getSubscription();
        if(account?.username!==member)return;
        if(!sub||Notification.permission!=='granted'){
            localStorage.removeItem(pushOwnerKey);if(panel==='settings')renderPanel();return;
        }
        await accountRequest('push-device',sub.toJSON());
    }catch{/* The test button also repairs registration after a temporary failure. */}
}
