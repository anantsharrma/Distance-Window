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
        const response=await fetch('/api/state?version='+version,{headers:roomHeaders(connection),signal:AbortSignal.timeout(20000),cache:'no-store'});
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
        roomSafety.connection(false);pollFailures=retryAt=0;lastSync=Date.now();
        if(writes!==pending||epoch!==editEpoch){stale=true;return}
        if(d.state&&d.version!==version){
            lastChange=lastSync;
            const old=state.interaction, oldPhotos=roomPersonalKey();
            const previousVisit=state.visit,from=activePackage(),previousNook=windowNook();
            const moving=previousVisit!==d.state.visit;
            if(moving){
                await departFloor(d.state.package||'apartment');
                if(connection!==sync){endTravel();return}
            }
            state=d.state;version=d.version;persist();
            if(moving){
                visitChanged();
                await arriveFloor(from);
            }
            else if(previousNook!==windowNook())changedLayout();
            else if(panel==='settings')refreshLightSwitches();
            const invite=state.interaction;
            if(!moving)followInvitation(old);
            if(invite?.status==='pending'&&invite.from!==me&&invite.id!==old?.id){
                toast(state.avatars[invite.from].name+' invited you to '+invite.kind.toLowerCase()+' · Tap Invitation to reply');
            }else if(old?.status==='pending'&&old.from===me){
                if(invite?.id===old.id&&invite.status==='accepted')toast(state.avatars[1-me].name+' accepted your invitation');
                else if(!invite)toast('Invitation closed');
            }
            if(panel==='decor')for(const select of document.querySelectorAll('[data-furnishing]')){
                const key=select.dataset.furnishing;
                select.value=state.decor?.[key]||roomOptions()[key][1];
            }
            if(panel==='together'&&JSON.stringify(old)!==JSON.stringify(invite))renderPanel();
            if(panel==='gifts'&&!['message','spot'].includes(document.activeElement?.id))renderPanel();
            if(panel==='photos'&&oldPhotos!==roomPersonalKey()&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))renderPanel();
        }
        stale=hint!==hintSerial;
        connectRoomSocket();updatePeople();
    }catch(error){
        if(travel)endTravel();
        if(sync!==connection)return;
        if(panel==='floors')renderPanel();
        pollFailures++;roomSafety.connection(true);
        const backoff=Math.min(300000,5000*2**Math.min(pollFailures-1,6));
        retryAt=Math.max(retryAt,Date.now()+backoff+Math.random()*1000);
        updatePeople();
    }finally{
        refreshing=false;
        schedulePoll(stale||connection!==sync?hintDelay():nextPollDelay());
    }
}
