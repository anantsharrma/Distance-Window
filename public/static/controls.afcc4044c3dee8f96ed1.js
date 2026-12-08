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

let panelOpener='roomActions';
function focusRoomControl(){const button=$(panelOpener);(button&&!button.hidden?button:$('roomActions')).focus()}
function setupRoomControls(){
    const launcher=$('roomActions'),more=$('moreActions'),actions=$('actionTray'),tools=$('viewMenu');
    const mappings=[[launcher,actions],[more,tools]];
    function dismiss(){for(const [button,tray] of mappings){button.setAttribute('aria-expanded','false');tray.hidden=true}
        document.body.classList.remove('tray-open')}
    for(const [button,tray] of mappings){
        button.onclick=()=>{
            const opening=tray.hidden;dismiss();
            if(opening){button.setAttribute('aria-expanded','true');tray.hidden=false;document.body.classList.add('tray-open');if(tray===tools)updatePeople()}
        };
    }
    function choose(name,origin){
        panelOpener=origin;
        dismiss();panel=name;renderPanel();$('panel').querySelector('[data-close]')?.focus({preventScroll:true});
    }
    document.querySelectorAll('[data-panel]').forEach(button=>button.onclick=()=>choose(button.dataset.panel,tools.contains(button)?more.id:launcher.id));
    $('status').onclick=()=>choose('settings',more.id);
    $('inviteNotice').onclick=()=>choose('together','inviteNotice');
    $('showWalk').onchange=e=>{$('movePad').hidden=!e.target.checked;dismiss()};
    $('showNames').onchange=e=>document.body.classList.toggle('show-names',e.target.checked);
    document.addEventListener('pointerdown',e=>{
        if(!mappings.some(([b,tray])=>b.contains(e.target)||tray.contains(e.target)))dismiss();
    });
    document.addEventListener('keydown',e=>{
        if(e.key!=='Escape'||$('postbox').open)return;
        const open=mappings.find(([,tray])=>!tray.hidden);
        if(open){dismiss();open[0].focus();e.stopImmediatePropagation()}
        else if(panel){panel='';renderPanel();focusRoomControl();e.stopImmediatePropagation()}
    },true);
    return dismiss;
}
