const pushOwnerKey='dw-push-member';
function canPush(){
    return isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
}
function notificationControls(){
    if(!cloudMode||!sync||!account)return '';
    if(!canPush())return '<p>For phone alerts on iPhone, add the room to your Home Screen and open it there. On Android, use a browser with notification support.</p>';
    const enabled=localStorage.getItem(pushOwnerKey)===account.username&&Notification.permission==='granted';
    return '<button class="wide" id="pushToggle" aria-pressed="'+enabled+'">'+(enabled?'Turn off phone notifications':'Enable phone notifications')+'</button><small id="pushStatus" role="status">Together invitations, Missing you, and activity changes from your partner.</small>';
}
async function togglePush(button){
    const member=account?.username;if(!member)return;
    button.disabled=true;
    const note=$('pushStatus'),off=button.getAttribute('aria-pressed')==='true';
    try{
        if(!off&&await Notification.requestPermission()!=='granted')
            throw Error('Allow notifications in this device’s site settings, then try again.');
        const registration=await navigator.serviceWorker.ready;
        let sub=await registration.pushManager.getSubscription();
        if(off){
            await accountRequest('push-device',{enabled:false});
            if(sub)await sub.unsubscribe();
            localStorage.removeItem(pushOwnerKey);
        }else{
            const result=await fetch('/api/push-key');
            if(!result.ok)throw Error('Notifications are temporarily unavailable.');
            const {key}=await result.json();
            const raw=Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
            const prior=sub?.options.applicationServerKey;
            if(sub&&(!prior||String(new Uint8Array(prior))!==String(raw))){await sub.unsubscribe();sub=null}
            sub??=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:raw});
            if(account?.username!==member)throw Error('Account changed. Open settings again.');
            await accountRequest('push-device',sub.toJSON());localStorage.setItem(pushOwnerKey,member);
        }
        if(panel==='settings')renderPanel();
    }catch(error){note.textContent=error.message||'Could not change notifications.'}
    finally{button.disabled=false}
}
async function restorePush(member){
    if(!canPush()||!member||!sync||localStorage.getItem(pushOwnerKey)!==member)return;
    try{
        const registration=await navigator.serviceWorker.ready,sub=await registration.pushManager.getSubscription();
        if(account?.username!==member)return;
        if(!sub||Notification.permission!=='granted'){localStorage.removeItem(pushOwnerKey);return}
        await accountRequest('push-device',sub.toJSON());
    }catch{/* A transient connection error can be retried on the next visit. */}
}
