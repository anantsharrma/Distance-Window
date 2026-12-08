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
            closeRoomSocket();sync=null;account=null;version=0;
            state={avatars:structuredClone(defaultAv),gifts:[],photos:{},theme:'Night',lamp:true,interaction:null};
            clearPhotoTextures();persist();updatePeople();panel='settings';renderPanel();return;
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
