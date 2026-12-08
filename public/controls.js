// Recovery codes are displayed in memory and never persisted by the app.
let issuedRecovery=null;
function securityActions(){
    if(!cloudMode)return '';
    if(!account)return '<button class="wide" data-account-action="reset-password">Forgot password?</button>';
    const saved=issuedRecovery?.owner===account.username?
        '<section class="recovery-card"><strong>Save your recovery code</strong><p>Keep it in your password manager. You’ll need it if you forget your password.</p><code>'+esc(issuedRecovery.code)+'</code><button id="savedRecovery">I’ve saved it</button></section>':'';
    return saved+'<details class="account-tools"><summary>Account and room management</summary>'+
        '<p>A recovery code lets you set a new password if you forget this one.</p><button class="wide" data-account-action="recovery-code">Generate a recovery code</button>'+
        (sync&&me===0?'<button class="wide" data-account-action="delete-room">Delete shared room</button>':'')+
        '<button class="wide" data-account-action="delete-account">Delete my account</button></details>';
}
function wireSecurity(el){
    el.querySelectorAll('[data-account-action]').forEach(b=>b.onclick=()=>openAccountDialog(b.dataset.accountAction));
    if($('savedRecovery'))$('savedRecovery').onclick=()=>{issuedRecovery=null;renderPanel()};
}
function clearRoomView(){
    closeRoomSocket();clearTimeout(pollTimer);sync=null;version=0;me=0;
    state={avatars:structuredClone(defaultAv),gifts:[],photos:{},theme:'Night',lamp:true,interaction:null};
    if($('postbox').open)$('postbox').close();
    if($('accountDialog').open)$('accountDialog').close();
    delivery=null;clearPhotoTextures();persist();updatePeople();panel='settings';renderPanel();
}
function endAccountView(){
    account=null;issuedRecovery=null;localStorage.removeItem(pushOwnerKey);clearRoomView();
}
function openAccountDialog(action){
    const dlg=$('accountDialog'),owner=account?.username||null,room=sync?.code||null;
    const reset=action==='reset-password',issue=action==='recovery-code',roomOnly=action==='delete-room';
    const title=reset?'Reset your password':issue?'Generate recovery code':roomOnly?'Delete shared room':'Delete my account';
    const detail=reset?'Enter the recovery code you saved. A reset signs out every device and uses up that code.':
        issue?'Your new code replaces any earlier code. Save it somewhere private.':
        roomOnly?'This permanently erases this shared room for both people, including letters, pictures and gifts. Both accounts stay available.':
        room?'This permanently deletes your account and this shared room for both people, including letters, pictures and gifts. Your partner keeps their account.':
        'This permanently deletes your account and signs you out on every device.';
    dlg.innerHTML='<form><h2 id="accountTitle">'+title+'</h2><p>'+detail+'</p>'+
        (reset?'<label>Username<input name="username" autocomplete="username" autocapitalize="none" required></label><label>Recovery code<input name="code" autocomplete="off" spellcheck="false" required></label><label>New password<input name="newPassword" type="password" autocomplete="new-password" minlength="12" maxlength="128" required></label><small>12–128 characters, including uppercase, lowercase, and a number.</small>':
        '<label>Current password<input name="currentPassword" type="password" autocomplete="current-password" required></label>')+
        (!reset&&!issue?'<label>Type DELETE to confirm<input name="confirmation" autocomplete="off" spellcheck="false" pattern="DELETE" required></label>':'')+
        '<p role="status"></p><div><button type="button" data-cancel>Cancel</button> <button type="submit">'+
        (reset?'Set new password':issue?'Generate code':'Permanently delete')+'</button></div></form>';
    const form=dlg.firstElementChild,status=form.querySelector('[role=status]');
    if(reset)form.elements.username.value=$('username')?.value||'';
    form.querySelector('[data-cancel]').onclick=()=>dlg.close();
    let busy=false;
    dlg.oncancel=e=>{if(busy)e.preventDefault()};
    dlg.onclose=()=>{dlg.replaceChildren();dlg.onclose=null};
    form.onsubmit=async e=>{
        e.preventDefault();if(busy)return;
        if(owner!==(account?.username||null)||room!==(sync?.code||null)){dlg.close();return}
        const data=Object.fromEntries(new FormData(form));
        if(reset){data.recoveryCode=data.code;delete data.code}
        else data.room=room;
        busy=true;for(const b of form.querySelectorAll('button'))b.disabled=true;
        try{
            const result=await accountRequest(action,data);dlg.close();
            if(owner!==(account?.username||null))return;
            if(issue){issuedRecovery={owner,code:result.recoveryCode};panel='settings';renderPanel();$('savedRecovery')?.scrollIntoView({block:'nearest'})}
            else if(reset){toast('Password reset. Sign in and save a fresh recovery code.')}
            else if(roomOnly){clearRoomView();toast('Shared room deleted for both people')}
            else{endAccountView();toast('Your account has been deleted')}
        }catch(error){status.textContent=error.message||'Please try again.'}
        finally{busy=false;for(const b of form.querySelectorAll('button'))b.disabled=false}
    };
    dlg.showModal();
}

// An open channel carries version hints only. State always comes from the authenticated API.
const recoveryInterval=120000,fastPoll=4200;
let roomSocket=null,socketRetryAt=0,socketFailures=0;
let hintSerial=0,lastHintRead=0,pollTimer,pollFailures=0,retryAt=0,lastChange=0,editEpoch=0;

function canPoll(){return sync&&!document.hidden&&navigator.onLine}
function hintDelay(){return Math.max(0,lastHintRead+250-Date.now())}
function nextPollDelay(){
    if(!cloudMode)return 1400;
    if(roomSocket?.readyState===1)return recoveryInterval;
    return state.interaction?.status==='pending'||Date.now()-lastChange<20000?fastPoll:10000;
}
function schedulePoll(delay=nextPollDelay()){
    clearTimeout(pollTimer);
    if(canPoll()&&!refreshing)pollTimer=setTimeout(refresh,Math.max(delay,retryAt-Date.now()));
}
function wakeRoom(){
    hintSerial++;
    if(canPoll())schedulePoll(hintDelay());
}
function closeRoomSocket(){
    const socket=roomSocket;roomSocket=null;
    if(socket)socket.close();
}
function connectRoomSocket(){
    if(!cloudMode||!canPoll()||roomSocket||!window.WebSocket||Date.now()<Math.max(socketRetryAt,retryAt))return;
    const connection=sync;
    socketRetryAt=Date.now()+Math.min(900000,60000*2**Math.min(socketFailures++,4));
    try{
        const url=new URL('/api/room-events',location.href);
        url.protocol=url.protocol==='https:'?'wss:':'ws:';
        const socket=new WebSocket(url);
        roomSocket=socket;
        socket.onopen=()=>{
            if(roomSocket!==socket||sync!==connection)return;
            socketFailures=0;
            wakeRoom(); // Cover the gap between loading the snapshot and subscribing.
        };
        socket.onmessage=e=>{
            if(roomSocket!==socket||sync!==connection||typeof e.data!=='string'||!e.data.startsWith('room:'))return;
            const revision=Number(e.data.slice(5));
            if(!revision||revision>version)wakeRoom();
        };
        socket.onclose=()=>{
            if(roomSocket!==socket)return;
            roomSocket=null;
            wakeRoom(); // Replace the two-minute timer with a fallback read now.
        };
    }catch{roomSocket=null}
}
function resetPoll(){
    closeRoomSocket();socketRetryAt=socketFailures=pollFailures=retryAt=0;
    lastChange=Date.now();connectRoomSocket();schedulePoll();
}
function reconcileRoom(){
    version=0;editEpoch++;lastChange=Date.now();
    schedulePoll(cloudMode?150:0);
}
function resumeRoom(){
    if(!canPoll()){clearTimeout(pollTimer);closeRoomSocket();return}
    if(!roomSocket&&!socketFailures)socketRetryAt=0;
    connectRoomSocket();wakeRoom();
}
window.addEventListener('pagehide',()=>{clearTimeout(pollTimer);closeRoomSocket()});
for(const type of ['pageshow','focus','online','offline'])window.addEventListener(type,resumeRoom);
document.addEventListener('visibilitychange',resumeRoom);
async function refresh(){
    if(!canPoll()||refreshing)return;
    refreshing=true;
    const connection=sync;
    let stale=false;
    try{
        const writes=pending;
        await writes;
        if(writes!==pending){stale=true;return}
        if(connection!==sync||!canPoll())return;
        const epoch=editEpoch, hint=hintSerial;
        lastHintRead=Date.now();
        const response=await fetch('/api/state?version='+version,{headers:roomHeaders(connection),cache:'no-store'});
        if(connection!==sync)return;
        if(response.status===401&&cloudMode){
            endAccountView();return;
        }
        if(cloudMode&&(response.status===403||response.status===409)){
            const result=await accountRequest('session',{});
            if(sync!==connection)return;
            clearRoomView();showAccount(result,'settings');toast(result.code?'Room updated':'This shared room was removed');return;
        }
        if(!response.ok){
            const hint=response.headers.get('Retry-After');
            if(hint){
                const until=/^\d+$/.test(hint)?Date.now()+1000*Number(hint):Date.parse(hint);
                if(Number.isFinite(until))retryAt=Math.max(retryAt,until);
            }
            if(response.status===429)retryAt=Math.max(retryAt,Date.now()+60000);
            throw Error('Room sync unavailable');
        }
        const d=await response.json();
        if(connection!==sync)return;
        pollFailures=retryAt=0;lastSync=Date.now();
        if(writes!==pending||epoch!==editEpoch){stale=true;return}
        if(d.state&&d.version!==version){
            lastChange=lastSync;
            const old=state.interaction, oldPhotos=roomPersonalKey();
            state=d.state;version=d.version;persist();
            const invite=state.interaction;
            if(invite?.status==='pending'&&invite.from!==me&&invite.id!==old?.id){
                toast(state.avatars[invite.from].name+' invited you to '+invite.kind.toLowerCase()+' · Tap Invitation to reply');
            }else if(old?.status==='pending'&&old.from===me){
                if(invite?.id===old.id&&invite.status==='accepted')toast(state.avatars[1-me].name+' accepted your invitation');
                else if(!invite)toast('Invitation closed');
            }
            if(panel==='together'&&JSON.stringify(old)!==JSON.stringify(invite))renderPanel();
            if(panel==='gifts'&&!['message','spot'].includes(document.activeElement?.id))renderPanel();
            if(panel==='photos'&&oldPhotos!==roomPersonalKey()&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))renderPanel();
        }
        stale=hint!==hintSerial;
        connectRoomSocket();updatePeople();
    }catch(error){
        if(sync!==connection)return;
        pollFailures++;
        const backoff=Math.min(300000,5000*2**Math.min(pollFailures-1,6));
        retryAt=Math.max(retryAt,Date.now()+backoff+Math.random()*1000);
        updatePeople();
    }finally{
        refreshing=false;
        schedulePoll(stale||connection!==sync?hintDelay():nextPollDelay());
    }
}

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
