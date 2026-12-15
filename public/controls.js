// Both codes are entered in-app. No credential is placed in browser history.
function emailTools(){
    if(!account)return '<button class="wide" data-email="email-forgot">Recover by email</button>';
    if(account.emailVerified)return '<p>Recovery email verified</p>';
    return '<button class="wide" data-email="email-link">Add a recovery email</button><button class="wide" data-email="email-verify">Enter email verification code</button>';
}
function emailDialog(action){
    const dlg=$('accountDialog'), owner=account?.username;
    const details={
        'email-link':['Add a recovery email','Confirm your password to send a verification code.','Send code'],
        'email-verify':['Verify your email','Paste the code from your welcome email. It expires in 15 minutes.','Verify email'],
        'email-forgot':['Recover by email','Enter the address you verified for your account.','Request recovery code'],
        'email-reset':['Choose a new password','If that address is verified, a code will arrive by email. Check your spam folder too.','Set password']
    };
    const [title,detail,label]=details[action],request=action==='email-link'||action==='email-forgot';
    dlg.innerHTML='<form><h2 id="accountTitle">'+title+'</h2><p>'+detail+'</p>'+
        (request?'<label>Email address<input name="email" type="email" autocomplete="email" maxlength="254" required></label>':
        '<label>Email code<input name="code" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" required></label>')+
        (action==='email-link'?'<label>Current password<input type="password" name="password" autocomplete="current-password" required></label>':'')+
        (action==='email-reset'?'<label>New password<input type="password" name="newPassword" autocomplete="new-password" minlength="12" maxlength="128" required></label><small>12–128 characters with uppercase, lowercase and a number.</small>':'')+
        '<p role="status"></p><div><button type="button" data-cancel>Cancel</button> <button>'+label+'</button></div>'+
        (action==='email-forgot'?'<button type="button" data-existing>Already have an email code?</button>':'')+'</form>';
    const form=dlg.firstElementChild,status=form.querySelector('[role=status]');
    let busy=false;
    dlg.onclose=null;dlg.oncancel=e=>{if(busy)e.preventDefault()};
    form.querySelector('[data-cancel]').onclick=()=>{dlg.close();form.reset()};
    if(action==='email-forgot')form.querySelector('[data-existing]').onclick=()=>emailDialog('email-reset');
    form.onsubmit=async event=>{
        event.preventDefault();if(busy||account?.username!==owner)return;
        busy=true;const buttons=form.querySelectorAll('button');for(const b of buttons)b.disabled=true;
        try{
            await accountRequest(action,Object.fromEntries(new FormData(form)));
            if(account?.username!==owner){dlg.close();return}
            if(action==='email-forgot'){emailDialog('email-reset');return}
            if(action==='email-link'){emailDialog('email-verify');return}
            form.reset();dlg.close();
            if(action==='email-verify'){account.emailVerified=true;renderPanel();toast('Email verified. You can sign in or recover with this address.')}
            else toast('Password changed. Sign in with your new password.');
        }catch(err){status.textContent=err.message}
        finally{busy=false;for(const b of buttons)b.disabled=false}
    };
    if(!dlg.open)dlg.showModal();
    form.querySelector('input')?.focus();
}

// Recovery codes are displayed in memory and never persisted by the app.
let issuedRecovery=null;
function securityActions(){
    if(!cloudMode)return '';
    if(!account)return '<button class="wide" data-account-action="reset-password">Use a saved recovery code</button>'+emailTools();
    const saved=issuedRecovery?.owner===account.username?
        '<section class="recovery-card"><strong>Save your recovery code</strong><p>Keep it in your password manager. You’ll need it if you forget your password.</p><code>'+esc(issuedRecovery.code)+'</code><button id="savedRecovery">I’ve saved it</button></section>':'';
    return saved+'<details class="account-tools"><summary>Account and room management</summary>'+
        emailTools()+'<p>A recovery code lets you set a new password if you forget this one.</p><button class="wide" data-account-action="recovery-code">Generate a recovery code</button>'+
        (sync&&me===0?'<button class="wide" data-account-action="delete-room">Delete shared room</button>':'')+
        '<button class="wide" data-account-action="delete-account">Delete my account</button></details>';
}
function wireSecurity(el){
    el.querySelectorAll("[data-email]").forEach(b=>b.onclick=()=>emailDialog(b.dataset.email));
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
    homeGuide.signOut();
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
        if(Notification.permission==='granted'){
            await registerPush(member);
        }else{
            localStorage.removeItem(pushOwnerKey);
            if(panel==='settings')renderPanel();
        }
    }catch{
        if(account?.username===member&&$('pushStatus'))
            $('pushStatus').textContent='Registration needs attention. Use the test button to reconnect this device.';
    }
}

const roomLights={
    apartment:{main:'Ceiling pendant',desk:'Desk lamp',reading:'Reading lamp',bedside:'Bedside lamp',
        ladder:'Ladder light',fairy:'Window fairy lights'},
    attic:{main:'Ceiling pendant',desk:'Desk lamp',reading:'Reading lamp',bedside:'Bed lantern · left',
        lantern:'Bed lantern · right',fairy:'Desk fairy lights',roof:'Skylight fairy lights',shelf:'Bed fairy lights'},
    living:{main:'Ceiling light',reading:'Floor lamp',sofa:'Sofa lamp',gallery:'Sideboard lamp',dining:'Dining pendant',
        kitchen:'Kitchen worktop',steps:'Step lights',stairs:'Stair rail fairy lights',fairy:'TV stars',
        arch:'Kitchen arch lights',garland:'Sideboard fairy lights'}
};
const strands=new Set(['fairy','roof','shelf','stairs','arch','garland']);
const legacyGroup={lantern:'bedside',roof:'fairy',shelf:'fairy'};
function lightLabels(){return roomLights[activePackage()]}
function switchValue(key){return state.lights?.[key]??state.lights?.[legacyGroup[key]]??state.lamp}
function lightOn(key){
    return !(strands.has(key)&&state.decor?.fairyLights==='None')&&switchValue(key);
}
function applyRoomSettings(patch){
    const before=windowNook();
    const {decor,lights,...settings}=patch;
    if(lights){
        const previous=Object.fromEntries(Object.keys(lightLabels()).map(k=>[k,switchValue(k)]));
        state.lights={...previous,...lights};
        state.lamp=Object.values(state.lights).some(Boolean);
    }else if('lamp' in settings)delete state.lights;
    Object.assign(state,settings);
    if(decor)state.decor={...state.decor,...decor};
    if(before!==windowNook())changedLayout();
}
function lightSwitches(){
    const switches=Object.entries(lightLabels()).map(([key,label])=>
        `<button type="button" data-light="${key}" role="switch" aria-checked="false">${label}<i aria-hidden="true"></i></button>`).join('');
    return `<section class="light-bank" aria-label="${roomPackages[activePackage()]} lights">
        <div><strong>${roomPackages[activePackage()]} lights</strong><button id="lamp" type="button"></button></div>
        ${switches}<small id="fairyHint" hidden>Choose a fairy light style in Decorate to use this switch.</small>
    </section>`;
}
function refreshLightSwitches(){
    if(!$('lamp'))return;
    $('theme').value=state.theme;
    const hidden=state.decor?.fairyLights==='None';
    $('fairyHint').hidden=!hidden;
    $('lamp').textContent=Object.keys(lightLabels()).some(lightOn)?'All off':'All on';
    for(const button of document.querySelectorAll('[data-light]')){
        const key=button.dataset.light;
        button.disabled=strands.has(key)&&hidden;
        button.setAttribute('aria-checked',String(lightOn(key)));
    }
}
function setupLightSwitches(){
    const change=patch=>{mutate({type:'settings',patch});refreshLightSwitches()};
    $('lamp').onclick=()=>change({lamp:!Object.keys(lightLabels()).some(lightOn)});
    for(const button of document.querySelectorAll('[data-light]')){
        const key=button.dataset.light;
        button.onclick=()=>change({lights:{[key]:!lightOn(key)}});
    }
    refreshLightSwitches();
}

// Activity names are also the wire values used by services/activities.py.
// Keep the two bedrooms on the same list, including the local preview menu.
const activities={
    Resting:{anim:'rest',icon:'☕'},Cooking:{icon:'🍳'},'Watching TV':{icon:'📺'},
    'Reading a book':{icon:'📚'},Studying:{icon:'📖'},Working:{icon:'💻'},
    Sleeping:{icon:'🌙'},'At the gym':{icon:'🏋'},'In college':{icon:'🎓'},
    Eating:{anim:'eat',icon:'🍲'},'Listening to music':{anim:'music',icon:'♫'},
    Walking:{anim:'walk',icon:'🚶'},'Missing you':{anim:'heart',icon:'♥'},Private:{anim:'reflect',icon:'☁'}
};
const sharedSolo=['Resting','Eating','Listening to music','Walking','Missing you','Private','Custom'];
const livingSolo=new Set(['Cooking','Watching TV',...sharedSolo]);
const bedroomSolo=new Set(['Reading a book','Studying','Sleeping','At the gym','Working','In college',...sharedSolo]);
function soloMenu(){return isLiving()?livingSolo:bedroomSolo}
function current(a){
    if(!soloMenu().has(a.activity)||a.until&&Date.now()>=a.until)return 'Resting';
    return a.activity;
}
function activePair(){
    const x=state.interaction;
    return x?.status==='accepted'&&x.until>Date.now()?x.kind:null;
}
function togetherGroups(){
    return [
        [isLiving()?'Downstairs dates':'Quiet time',isLiving()
            ?['Cook together','Cook & chat','Dinner for two','Movie night','Sit on sofa together']
            :['Read together','Study together','Sleep & cuddle','Sit on sofa together']],
        ['Little moments',['Hug','Kiss','Hold hands','Dance','Wave']],
        ['Make out',isLiving()
            ?['Make out on the sofa','Make out on the kitchen counter','Make out by the window']
            :['Make out on the bed','Make out on the desk','Make out on the sofa']]
    ];
}
function interactionDuration(k){
    if(k.startsWith('Make out '))return 90000;
    const minutes={'Sleep & cuddle':480,'Sit on sofa together':30,'Sit together':30,
        'Read together':30,'Movie night':90,'Cook together':15,'Cook & chat':15,'Dinner for two':20};
    return minutes[k]?minutes[k]*60000:k==='Kiss'?22000:45000;
}
function togetherPanel(){
    const x=state.interaction;
    let html='<h2>Time together</h2>';
    if(x?.status==='pending'){
        const mine=x.from===me;
        const role=x.kind==='Cook & chat'?(mine?'You’ll cook while your partner sits on the counter.':'Sit on the counter while your partner cooks.'):'';
        return html+'<p>'+(mine?'Waiting for your partner':esc(state.avatars[x.from].name)+' invited you')+
            '</p><h3>'+esc(x.kind)+'</h3>'+(role?'<p>'+role+'</p>':'')+(mine?'':'<button id="accept" class="wide">Accept invitation</button>')+
            '<button id="end" class="wide">'+(mine?'Cancel invitation':'Decline')+'</button>';
    }
    if(activePair()){
        return html+'<h3>'+esc(x.kind)+'</h3><p>Either of you can end this moment.</p>'+
            (activityView(x.kind)?'<button id="seeMoment" class="wide">Show us</button>':'')+
            '<button id="end" class="wide">Return to activities</button>';
    }
    html+='<p>Pick a moment to invite your partner. You’ll start when they accept.</p>';
    const groups=togetherGroups();
    for(const [title,names] of groups){
        html+='<h3>'+title+'</h3><div class="choices">';
        for(const name of names){
            const caption=name.replace(/^Make out /,'');
            html+='<button data-together="'+esc(name)+'" aria-label="'+esc(name)+'">'+esc(caption[0].toUpperCase()+caption.slice(1))+'</button>';
        }
        html+='</div>';
        if(title==='Downstairs dates')html+='<p><b>Cook &amp; chat</b> · You cook while your partner sits on the counter. Let them invite you to switch roles.</p>';
    }
    if(!sync&&!cloudMode){
        html+='<details><summary>Preview together in the local demo</summary><div class="choices">'+
            groups.flatMap(([,names])=>names).map(v=>'<button data-preview-together="'+esc(v)+'">'+esc(v)+'</button>').join('')+'</div></details>';
    }
    return html;
}
function activityView(kind){
    const portrait=canvas.clientWidth<canvas.clientHeight;
    switch(kind){
        case 'Cooking':case 'Cook & chat':case 'Cook together':
            return (soft?[[1.83,2.08,.93],[1.91,1.02,3.22]]:[[.32,1.88,1.54],[1.92,1.13,3.06]]).map(p=>atPart('kitchen',p));
        case 'Eating':case 'Dinner for two':
            if(!isLiving())return;
            return diningView();
        case 'Movie night':case 'Watching TV':
            if(windowNook())return [[-3.39,1.96,-.82],[1.85,1.22,-.82]];
            return portrait?[[-.74,1.92,2.32],[-.74,1.29,-1.68]]:[[.76,1.76,1.94],[-.78,1.41,-1.57]];
        case 'Make out on the kitchen counter':return [[1.73,1.66,1.12],[1.57,1.36,3.19]].map(p=>atPart('kitchen',p));
        case 'Make out by the window':return windowNook()?[[.18,1.53,1.62],[-2.05,.92,1.37]]:[[-1.12,1.35,-1.74],[-2.98,.87,-1.12]];
        case 'Make out on the desk':return [[2.18,1.76,-.72],[2.63,1.32,-2.74]];
        case 'Make out on the bed':return isAttic()?[[.92,1.74,1.68],[-1.38,1.21,2.22]]:[[-1.88,1.57,-1.01],[-2.64,1.18,1.15]];
        case 'Make out on the sofa':case 'Read together':case 'Reading a book':
            if(windowNook())return [[-.1,1.62,-.43],[-2.44,1.08,-.82]];
            return isLiving()?[[.01,1.57,-1.75],[-.74,1.12,.36]]:[[-2.02,1.51,-.27],[-2.65,1.09,-2.46]];
    }
}
function showActivity(kind){
    const view=activityView(kind);
    if(!view||travel||$('postbox').open||$('accountDialog').open)return;
    panel='';renderPanel();dismissRoomMenus();cameraVelocity=[0,0];
    cam=view[0];lookAtPoint(view[1]);
}
// Only follow a newly accepted invitation once. Free camera movement stays local.
function followInvitation(previous){
    const kind=activePair();
    if(!kind||previous?.status==='accepted'&&previous.id===state.interaction.id)return;
    if(!panel||panel==='together')showActivity(kind);
}

// Camera input stays local. The room loop samples this vector once per frame.
const walkStick={right:0,forward:0,pointer:null};
const keys=new Set();
let drag=null;

function stopStick(){
    if(walkStick.pointer===null)return;
    const pad=$('movePad'),id=walkStick.pointer;
    walkStick.pointer=null;
    walkStick.right=walkStick.forward=0;
    cameraVelocity.fill(0);
    pad.classList.remove('steering');
    pad.firstElementChild.style.removeProperty('transform');
    if(pad.hasPointerCapture(id))pad.releasePointerCapture(id);
}

function resetWalking(){
    stopStick();
    keys.clear();
    drag=null;
    cameraVelocity.fill(0);
}

function setupWalking(){
    const pad=$('movePad'),knob=pad.firstElementChild,toggle=$('showWalk');
    const touch=matchMedia('(pointer: coarse), (hover: none) and (any-pointer: coarse)');
    function updateVisibility(){
        const mobile=touch.matches||navigator.userAgentData?.mobile===true;
        toggle.closest('label').hidden=mobile;
        pad.hidden=!mobile&&!toggle.checked;
        if(pad.hidden)stopStick();
    }
    updateVisibility();
    touch.addEventListener('change',updateVisibility);
    toggle.onchange=()=>{updateVisibility();dismissRoomMenus()};

    let cx,cy,radius;
    function steer(e){
        if(e.pointerId!==walkStick.pointer)return;
        const x=e.clientX-cx,y=e.clientY-cy,distance=Math.hypot(x,y);
        const scale=radius/Math.max(radius,distance);
        knob.style.transform='translate3d('+x*scale+'px,'+y*scale+'px,0)';
        // Ignore thumb jitter near the centre. Outside the rim, keep tracking
        // direction at full speed even when the thumb leaves the pad.
        const deadZone=radius*.12;
        const speed=clamp((distance-deadZone)/(radius-deadZone),0,1);
        walkStick.right=speed*x/(distance||1);
        walkStick.forward=-speed*y/(distance||1);
    }
    pad.addEventListener('pointerdown',e=>{
        if(walkStick.pointer!==null||e.button!==0||travel)return;
        e.preventDefault();
        const box=pad.getBoundingClientRect();
        cx=box.left+box.width/2;cy=box.top+box.height/2;
        radius=(box.width-knob.offsetWidth)/2-4;
        pad.setPointerCapture(e.pointerId);
        walkStick.pointer=e.pointerId;
        pad.classList.add('steering');
        steer(e);
    });
    pad.addEventListener('pointermove',steer);
    pad.addEventListener('contextmenu',e=>e.preventDefault());
    for(const name of ['pointerup','pointercancel','lostpointercapture']){
        pad.addEventListener(name,e=>{if(e.pointerId===walkStick.pointer)stopStick()});
        canvas.addEventListener(name,e=>{if(e.pointerId===drag?.id)drag=null});
    }
    // Looking and walking can start in either order. Each owns a single pointer.
    canvas.addEventListener('pointerdown',e=>{
        if(drag)return;
        drag={id:e.pointerId,x:e.clientX,y:e.clientY};
        canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{
        if(e.pointerId!==drag?.id)return;
        motionOn=false;
        yaw-=(e.clientX-drag.x)*.005;
        pitch=clamp(pitch+(e.clientY-drag.y)*.005,-1.15,1.15);
        drag.x=e.clientX;drag.y=e.clientY;
    });
    document.addEventListener('pointerdown',e=>{
        if(e.target!==canvas&&!pad.contains(e.target))stopStick();
    });
    window.addEventListener('blur',resetWalking);
    window.addEventListener('pagehide',resetWalking);
    window.addEventListener('resize',stopStick);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)resetWalking()});
}

function walkCamera(dt){
    const fw=walkStick.forward+Number(keys.has('w'))-Number(keys.has('s'));
    const side=walkStick.right+Number(keys.has('d'))-Number(keys.has('a'));
    const speed=1.42/Math.max(1,Math.hypot(fw,side));
    const tx=(Math.sin(yaw)*fw+Math.cos(yaw)*side)*speed;
    const tz=(-Math.cos(yaw)*fw+Math.sin(yaw)*side)*speed;
    const response=walkStick.pointer===null?Math.min(1,dt*9):1-Math.exp(-24*dt);
    cameraVelocity[0]+=(tx-cameraVelocity[0])*response;
    cameraVelocity[1]+=(tz-cameraVelocity[1])*response;
    if(cameraVelocity[0]||cameraVelocity[1])moveCamera(cameraVelocity[0]*dt,cameraVelocity[1]*dt);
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
        $('toast').hidden=true;
        panelOpener=name==='floors'?'floorButton':origin;
        dismiss();panel=name;renderPanel();$('panel').querySelector('[data-close]')?.focus({preventScroll:true});
    }
    document.querySelectorAll('[data-panel]').forEach(button=>button.onclick=()=>choose(button.dataset.panel,tools.contains(button)?more.id:launcher.id));
    $('status').onclick=()=>choose('settings',more.id);
    $('inviteNotice').onclick=()=>choose('together','inviteNotice');
    $('showNames').onchange=e=>document.body.classList.toggle('show-names',e.target.checked);
    document.addEventListener('pointerdown',e=>{
        if(!mappings.some(([b,tray])=>b.contains(e.target)||tray.contains(e.target)))dismiss();
    });
    document.addEventListener('keydown',e=>{
        if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;
        const open=mappings.find(([,tray])=>!tray.hidden);
        if(open){dismiss();open[0].focus();e.stopImmediatePropagation()}
        else if(panel){panel='';renderPanel();focusRoomControl();e.stopImmediatePropagation()}
    },true);
    return dismiss;
}

// Each scene is a local example. The guide never sends a room command.
const homeChapters = [
    {
        topic:'Pair your room', art:'letter', action:['Open a sample letter','Fold it back'],
        title:'A home for two', path:'••• → Room settings',
        paired:'You’re already home. Find your private <b>pair code</b> in Room settings. To invite your partner, have them create their own account, enter the code and tap <b>Join shared room</b>.',
        text:'Create separate accounts with a username or email. One of you taps <b>Create shared room</b> and privately shares the pair code. The other enters it and taps <b>Join shared room</b>.',
        tip:'Your home stays saved when you both leave. Sign in on another device to pick up where you left off.'
    },
    {
        topic:'Move & look', art:'camera', action:['Try the viewfinder','Zoom back out'],
        title:'Find your favourite angle', path:'•••  Room options',
        text:'Drag the room to look around. On a phone, steer with the round joystick. On a keyboard, walk with <b>WASD</b> and use <b>Q / E</b> to move lower or higher.',
        tip:'In •••, tap a portrait to find that person. Try Motion, show character labels or tap Reset. The four squares below ••• open your actions.'
    },
    {
        topic:'Floors', art:'home', action:['Light up the attic','Head downstairs'],
        title:'Three floors, one home', path:'Floors → Choose a destination',
        text:'After pairing, tap the <b>stairs</b> on the right. From the bedroom, head downstairs to the living room or climb the ladder to the starlight attic. Use <b>Look around</b> for a closer view.',
        tip:'Changing floors moves you both and ends the current invitation. Each floor keeps its own decorations, letters and gifts.'
    },
    {
        topic:'Character', art:'knit', action:['Try a new colour','Try the first colour'],
        title:'Make a little you', path:'Four squares → Character',
        text:'Pick a look, then change your name, character type, build, height, hair, glasses, top and bottoms. Choose colours for your skin, hair, eyes and clothes.',
        tip:'Rotate the preview, try a dance or tap Close-up. Tap Save character when you’re ready for your partner to see.'
    },
    {
        topic:'Solo activities', art:'cup', action:['Try a quiet evening','Back to coffee'],
        title:'Share your day', path:'Four squares → Activity',
        text:'Choose availability and duration, then tap an activity. Read, study, exercise or sleep upstairs. Cook or watch TV downstairs. You can also type a <b>custom activity</b>.',
        tip:'Missing you sends a little heart. Your partner can see your activity even when you’re away from the app.'
    },
    {
        topic:'Time together', art:'cats', action:['Try a practice hug','Sit apart again'],
        title:'Meet me on the sofa', path:'Four squares → Together',
        text:'Invite your partner for a hug, a dance, a kiss or a make-out. Try reading or cuddling upstairs. Downstairs, have a movie night, cook together or try <b>Cook &amp; chat</b>.',
        tip:'Tap Invitation to accept or decline. Nothing starts until you both agree. Either person can end the moment.'
    },
    {
        topic:'Gifts & letters', art:'gift', action:['Unwrap a sample gift','Tie the ribbon'],
        title:'Leave a little surprise', path:'Four squares → Gifts &amp; letters',
        text:'For a gift, write a message and pick a spot <b>before</b> tapping the gift. For a letter, tap <b>Write a letter</b>, write as much as you like, drag the pin on the map and tap <b>Seal &amp; leave</b>.',
        tip:'On the same floor, tap a letter in the list to walk over and read it. Use View in room to find a gift.'
    },
    {
        topic:'Decor & lighting', art:'lamp', action:['Turn on the fairy lights','Dim the lights'],
        title:'Set the mood', path:'Four squares → Decorate',
        text:'Change wallpaper, colours, flooring, curtains, pillows, plushies and fairy lights. Downstairs, choose <b>Kitchen wing</b> or <b>Window nook</b>. In the attic, try a new sky, quilt or rafter garden.',
        tip:'In ••• → Room settings, set the time of day and switch individual lights on or off. Your partner sees these changes too.'
    },
    {
        topic:'Photos & books', art:'print', action:['Change the picture','Restore the scenery'],
        title:'Make it yours', path:'Four squares → Personalize',
        text:'Fill six photo frames, add initials or custom images as wall stickers, and arrange up to 24 favourite books with their own spine colours. Tap <b>Look</b> to see your work.',
        tip:'Only upload memories you’re both happy to store. Your shared room is access-controlled, but photos aren’t end-to-end encrypted.'
    },
    {
        topic:'Alerts & account', art:'phone', action:['Preview an alert','Clear the preview'],
        title:'Stay close on the go', path:'••• → Room settings',
        text:'Install the app, then enable notifications and send a test. Get alerts for invites, Missing you and activity changes. On iPhone, use <b>Safari → Share → Add to Home Screen</b> first.',
        tip:'Save a recovery code or verify an email for password resets. Deleting either account or using Delete shared room (creator only) erases the home for both of you.'
    }
];

// Small, self-contained paper illustrations. Only the current page is mounted.
function guidePicture(name, on){
    const heart=(x,y,size=1,colour='#ef7282')=>`<path transform="translate(${x} ${y}) scale(${size})" fill="${colour}" d="M0 11C-27 -6 -9 -19 0 -8C9 -19 27 -6 0 11"/>`;
    const star=(x,y,r)=>`<path fill="#fff4be" transform="translate(${x} ${y}) scale(${r})" d="M0 -8Q1 0 6 0Q1 0 0 8Q-1 0 -6 0Q-1 0 0 -8"/>`;
    const rect=(x,y,w,h,r,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
    const glow=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#guide-halo)"/>`;
    const landscape=`<path d="M-90 45L-45 -9L-28 6L5 -36L57 25L86 12V59H-90" fill="#886797"/>
        <path d="M-80 35L-23 13L-8 20L25 -7L80 43V60H-80" fill="#504378"/>
        <path d="M-80 33Q-17 13 14 35T80 22V65H-80" fill="#302957"/>`;
    function cat(x,d,fur){
        return `<g transform="translate(${x} 17) scale(${d} 1)">
            <path d="M-19 44Q-65 52 -52 26" fill="none" stroke="${fur}" stroke-width="13" stroke-linecap="round"/>
            <ellipse cy="25" rx="32" ry="29" fill="${fur}"/>
            <path fill="${fur}" d="M-29 -26L-30 -53Q-27 -59 -10 -41Q1 -44 13 -41Q32 -58 33 -51L31 -24C50 29 -48 26 -29 -26"/>
            <path fill="#ee9194" d="M-24 -31L-24 -45L-14 -36M26 -31L26 -45L16 -36"/>
            <path d="M-16 -14q5 7 10 0m12 0q5 7 10 0M-4 -6q4 5 8 0" stroke="#502f4a" stroke-width="2.6" stroke-linecap="round" fill="none"/>
            <g fill="#fa8895"><ellipse cx="-18" cy="-6" rx="5" ry="3"/><ellipse cx="18" cy="-6" rx="5" ry="3"/></g>
            <path d="M-19 14Q-2 22 21 15" fill="none" stroke="#bb6678" stroke-width="8" stroke-linecap="round"/>
            <circle cy="22" r="5" fill="#ffcf7e"/></g>`;
    }
    function subject(){
        switch(name){
        case 'letter':return `<g transform="rotate(-7)">
            ${on?'<path d="M-74 -19L0 -70L74 -19V61H-74Z" fill="#cf746c"/>'+rect(-64,-58,128,100,6,'#fff5da')+'<text text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="17" fill="#794561"><tspan y="-32" x="0">Meet me by</tspan><tspan y="-12" x="0">the window</tspan></text>':rect(-74,-43,148,104,7,'#ffcb9e')}
            <path d="M-74 ${on?-19:-38}L0 15L74 ${on?-19:-38}V54Q74 61 67 61H-67Q-74 61 -74 54" fill="#f6b594"/>
            <path d="M-72 59L-4 6Q0 2 4 6L72 59Z" fill="#ffdab2"/>
            ${on?'':'<path d="M-74 -38L-4 15Q0 18 4 15L74 -38Q73 -44 65 -44H-65Q-73 -44 -74 -38" fill="#ffebcc"/>'}
            <circle cy="14" r="17" fill="#ab415e"/><circle cy="12" r="16" fill="#da5c70"/>${heart(0,12,.72,'#ffd19d')}</g>`;
        case 'camera':return `${rect(-42,-49,52,30,8,'#ebb47e')}${rect(36,-43,20,13,3,'#ff9384')}
            ${rect(-74,-36,148,101,14,'#ffdbad')}${rect(-74,-12,148,60,3,'#ae626d')}
            <circle r="45" cy="15" fill="#743f60"/><circle r="40" cy="13" fill="#ffe0ad"/><circle r="34" cy="13" fill="#393354"/>
            <circle r="27" cy="13" fill="#73578f"/><circle r="19" cy="13" fill="#43396c"/>
            <circle cx="-10" cy="2" r="7" fill="#bea2d7"/>${star(53,-23,1.2)}
            ${on?'<clipPath id="guide-lens"><circle cy="7" r="60"/></clipPath><circle cy="7" r="65" fill="#ffdbad"/><g clip-path="url(#guide-lens)"><circle cy="7" r="60" fill="#f9af92"/><circle cx="-23" cy="-17" r="15" fill="#ffedb0"/>'+landscape+'</g>':''}`;
        case 'home':return `${rect(-58,-13,116,84,4,'#ffc591')}
            <path d="M-61 -9V-22L0 -66L61 -22V-9" fill="#ef9b81"/>
            <path d="M-68 -15L0 -68L68 -15" stroke-linejoin="round" stroke-linecap="round" stroke="#ab5260" stroke-width="13" fill="none"/>
            <circle cy="-24" r="18" fill="#a75560"/><circle cy="-24" r="14" fill="${on?'#fff6ac':'#554475'}"/>
            ${[-46,-13,20].map(x=>rect(x,4,26,22,4,'#ffeac0')+rect(x+3,7,20,16,3,'#957398')+rect(x,38,26,25,3,on?'#6a5579':'#fff7aa')).join('')}
            ${on?glow(0,-24,51)+heart(38,-53,.8):glow(0,48,68)}`;
        case 'knit':return `<path d="M0 -46V-51C18 -70 -9 -76 -10 -61M0 -46L54 -23H-54Z" stroke="#f6c78a" fill="none" stroke-width="4"/>
            <path d="M-18 -39L-56 -24L-82 35L-59 48L-43 19V65H43V19L59 48L82 35L56 -24L18 -39Q0 -17 -18 -39" fill="${on?'#95c6be':'#ef9489'}"/>
            <path d="M-21 -38Q0 -12 21 -38M-42 58H42M-74 30L-58 39M74 30L58 39" stroke="${on?'#538b99':'#c9626f'}" stroke-width="9" fill="none"/>
            ${heart(0,10,1.65,'#fff2d0')}`;
        case 'cup':return `${rect(-73,47,146,22,4,'#cf7281')}${rect(-68,51,141,13,3,'#ffe6c0')}${rect(-65,30,133,17,3,'#78aaa4')}${rect(-64,34,126,9,2,'#ffdfa6')}
            <path d="M28 -17Q79 -30 55 6Q45 17 21 14" fill="none" stroke="#ffd698" stroke-width="9"/>
            <path d="M-44 -26H36Q36 30 12 30H-20Q-44 30 -44 -26" fill="${on?'#b6aedc':'#ffdea6'}"/>
            <ellipse cx="-4" cy="-26" rx="40" ry="8" fill="#fff0d1"/><ellipse cx="-4" cy="-25" rx="36" ry="5" fill="#995c54"/>
            <path d="M-17 -39q-8 -9 0 -16t0 -14M5 -40q-7 -7 0 -15" fill="none" stroke="#fff3d8" stroke-width="3" stroke-linecap="round"/>
            ${on?star(-4,1,2):heart(-4,1)}`;
        case 'cats':return cat(on?-30:-55,1,'#ffe2b3')+cat(on?30:55,-1,'#dfb3c9')+
            (on?heart(0,-50,1.4)+heart(-29,-39,.5)+heart(29,-39,.5):heart(0,-20,.9));
        case 'gift':return `${on?heart(0,-17,2.2)+star(-37,-44,1)+star(43,-7,1.3):''}
            ${rect(-54,4,108,65,6,'#de6e78')}${rect(-10,4,20,65,1,'#ffda93')}
            <g transform="${on?'translate(51 -42) rotate(20)':'translate(0)'}">
            <path d="M0 -13C-67 -11 -29 -62 0 -13C29 -62 67 -11 0 -13" stroke="#ffda93" fill="none" stroke-width="8"/>
            ${rect(-62,-13,124,24,5,'#fb9d92')}${rect(-12,-13,24,24,1,'#ffe7a7')}</g>`;
        case 'lamp':return `${on?glow(0,-12,122):''}${rect(-5,2,10,66,3,'#e6a05e')}${rect(-36,59,72,11,5,'#ffc883')}
            <path d="M-34 -49H34L57 11H-57Z" fill="${on?'#fff1b4':'#af89ae'}"/>
            <path d="M-34 -49H34M-57 11H57" stroke="#eaa374" stroke-width="5" stroke-linecap="round"/>
            ${heart(0,-17,1,'#e49482')}`;
        case 'print':return `<g transform="rotate(-9)">${rect(-73,-52,146,117,3,'#fff0d6')}${rect(-64,-43,128,79,1,on?'#a5b7d2':'#ef9b9a')}
            <clipPath id="guide-photo">${rect(-64,-43,128,79,1,'white')}</clipPath>
            <g clip-path="url(#guide-photo)">${on?cat(-31,1,'#ffe2b3')+cat(31,-1,'#ddb1cc'):'<circle cx="-32" cy="-19" r="14" fill="#ffebae"/>'+landscape}</g>
            ${heart(0,50,.75)}${rect(-26,-59,52,16,1,'#ffcf84cc')}</g>`;
        case 'phone':return `${rect(-39,-64,78,135,12,'#f2b099')}${rect(-34,-59,68,125,9,'#493960')}${rect(-15,-55,30,5,2,'#231d41')}
            ${on?rect(-65,-20,130,48,10,'#fff0d6')+heart(-42,4,.9)+'<text x="-20" y="9" fill="#743b59" font-size="15">Missing you</text>':heart(0,4,1.4)}
            ${rect(-13,57,26,3,1,'#ffdfbc')}`;
        }
    }
    const rand=i=>Math.abs(Math.sin(423.8*i+2.8)*43758.5453)%1;
    const bulbs=name!=='lamp'||on;
    const towers=Array.from({length:18},(_,i)=>{
        const x=i*28,y=Math.floor(106+rand(i)*55);
        return rect(x,y,29,118,1,i%2?'#513d77':'#443969')+
            Array.from({length:9},(_,j)=>rand(i*10+j)>.55?rect(x+5+j%3*8,y+7+Math.floor(j/3)*13,3,6,1,'#f7ae9f'):'').join('');
    }).join('');
    return `<svg viewBox="0 0 480 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="guide-sky" x2="0" y2="1"><stop stop-color="#211849"/><stop offset=".46" stop-color="#715599"/><stop offset=".8" stop-color="#ff989d"/></linearGradient>
          <radialGradient id="guide-halo"><stop stop-color="#ffeaa3" stop-opacity=".84"/><stop offset="1" stop-color="#ffb875" stop-opacity="0"/></radialGradient>
          <linearGradient id="guide-drape"><stop stop-color="#3b2454"/><stop offset=".45" stop-color="#8b4e80"/><stop offset=".7" stop-color="#603869"/><stop offset="1" stop-color="#cb7790"/></linearGradient>
        </defs>
        ${rect(0,0,480,240,0,'url(#guide-sky)')}
        ${Array.from({length:46},(_,i)=>star(30+rand(i)*420,rand(i*5+1)*148,i%7 ? .28 : .8)).join('')}
        ${glow(124,86,53)}<path d="M129 65A22 22 0 1 0 145 98A22 22 0 0 1 129 65" fill="#ffe6ae"/>
        ${towers}${[78,162,311,395].map(x=>rect(x,0,7,190,0,'#302348')).join('')}
        ${[0,1].map(i=>`<g transform="${i?'translate(480 0) scale(-1 1)':''}"><path d="M0 0H90Q77 95 31 140Q46 155 45 193H0Z" fill="url(#guide-drape)"/><path d="M0 143L36 134" stroke="#ecae80" stroke-width="8"/></g>`).join('')}
        <path d="M0 6Q120 92 240 15Q360 92 480 6" fill="none" stroke="#342241" stroke-width="2"/>
        ${Array.from({length:18},(_,i)=>{
            const x=(i+.5)*480/18,t=(x%240)/240,y=12*(1-t)**2+194*t*(1-t)+21*t*t;
            return (bulbs?glow(x,y,16):'')+`<circle cx="${x}" cy="${y}" r="3.4" fill="${bulbs?'#fff4b5':'#957787'}"/>`;
        }).join('')}
        ${rect(0,185,480,55,0,'#432845')}${rect(0,185,480,5,0,'#b77278')}
        <g transform="translate(240 113)">${subject()}</g>
        <g transform="translate(69 158)">
         ${[-62,-28,0,28,62].map((v,i)=>`<path transform="rotate(${v})" d="M0 2Q-22 -18 0 -45Q20 -18 0 2" fill="${i%2?'#59998e':'#346577'}"/>`).join('')}
         <path d="M-22 -7H22L17 28H-17" fill="#df827c"/>${rect(-25,-10,50,9,3,'#ffb38f')}
        </g>
        ${rect(374,170,68,15,3,'#ba606a')}${rect(383,157,63,13,3,'#e7ae84')}
        ${rect(398,130,27,27,4,'#ffda9d')}${glow(411,125,37)}<path d="M412 110Q397 129 412 130Q422 128 412 110" fill="#fff8bf"/>
    </svg>`;
}

// Progress belongs to this browser and viewer, never the other room member.
const homeGuide=(()=>{
    const dialog=document.getElementById('homeGuide');
    const release=document.documentElement.dataset.release||'source';
    const memory=new Map();
    let storageKey='',page=0,topics=false,changed=false,demonstrating=false,shownToGuest=false;
    let generation=0;
    function read(key){
        try{return JSON.parse(localStorage.getItem(key))||memory.get(key)}
        catch{return memory.get(key)}
    }
    function save(key=storageKey){
        if(!key)return;
        const record={release,page};
        memory.set(key,record);
        try{localStorage.setItem(key,JSON.stringify(record))}catch{}
    }
    function close(done=false){
        if(done)page=0;
        save();
        dialog.close();
        $('moreActions').focus({preventScroll:true});
    }
    function preview(){
        const chapter=homeChapters[page];
        $('guideTry').innerHTML=guidePicture(chapter.art,demonstrating)+
            '<span>'+chapter.action[Number(demonstrating)]+'</span>';
    }
    function showScrollHint(){
        const scroll=$('guideScroll');
        $('guideHint').textContent=scroll.scrollHeight-scroll.clientHeight-scroll.scrollTop>6?'Scroll for more ↓':'Examples only';
    }
    function draw(){
        const chapter=homeChapters[page],last=page===homeChapters.length-1;
        $('guidePage').hidden=topics;
        $('guideIndex').hidden=!topics;
        $('guideTopics').textContent=topics?'Back to guide':'Topics';
        $('guideBack').hidden=topics||page===0;
        $('guideNext').textContent=topics?'Start from the beginning':last?'Finish tour':'Next  →';
        $('guideCount').textContent=topics?'All topics':(page+1)+' / '+homeChapters.length;
        $('guideProgress').style.width=(page+1)*100/homeChapters.length+'%';
        $('guideNote').textContent=topics?'Jump to any chapter':page===0&&changed?'App updated · Home tour':'Distance Window · Home tour';
        if(topics){
            $('guideIndex').innerHTML='<h2>Explore your home</h2>'+homeChapters.map((entry,i)=>
                '<button data-chapter="'+i+'" '+(i===page?'aria-current="step"':'')+'><span>'+String(i+1).padStart(2,'0')+'</span>'+entry.topic+'</button>').join('');
        }else{
            demonstrating=false;
            preview();
            $('guideTitle').textContent=chapter.title;
            $('guidePath').innerHTML=chapter.path;
            $('guideText').innerHTML=sync&&chapter.paired?chapter.paired:chapter.text;
            $('guideTip').textContent=chapter.tip;
            save();
        }
        $('guideScroll').scrollTop=0;
        if(dialog.open)showScrollHint();
        $('guideLive').textContent=topics?'Topics':(page+1)+' of '+homeChapters.length+'. '+chapter.title;
    }
    function go(i){
        if(i<0||i>=homeChapters.length)return;
        page=i;topics=false;
        draw();
        if(document.activeElement===document.body||!dialog.contains(document.activeElement)||document.activeElement.hidden)
            $('guideNext').focus({preventScroll:true});
    }
    function open(){
        if(dialog.open||travel||delivery||document.querySelector('dialog[open]'))return;
        const record=read(storageKey);
        changed=Boolean(record&&record.release!==release);
        page=record?.release===release&&homeChapters[record.page]?record.page:0;
        topics=false;
        if(!account)shownToGuest=true;
        resetWalking();
        dismissRoomMenus();
        draw();
        dialog.showModal();
        showScrollHint();
        $('guideNext').focus({preventScroll:true});
    }
    async function welcome({login=false}={}){
        const epoch=++generation;
        let id='guest';
        if(account){
            const name=account.username;
            if(crypto.subtle){
                const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('dw-guide/'+name));
                id=Array.from(new Uint8Array(bytes).slice(0,12),b=>b.toString(16).padStart(2,'0')).join('');
            }else id='local-member';
            if(epoch!==generation||account?.username!==name)return;
        }
        storageKey='dw-home-guide-'+id;
        const record=read(storageKey);
        // Don't show a second tour immediately after the guest tour on sign-in.
        if(login&&shownToGuest){
            shownToGuest=false;
            if(record?.release!==release)save();
            return;
        }
        if(record?.release===release)return;
        // Notification destinations and account verification take precedence.
        if(!login&&['gifts','together'].includes(new URLSearchParams(location.search).get('view')))return;
        if($('accountDialog').open){
            $('accountDialog').addEventListener('close',()=>{if(epoch===generation)welcome()},{once:true});
            return;
        }
        if(document.activeElement?.matches('input, textarea, select'))return;
        open();
    }
    function signOut(){
        generation++;
        if(dialog.open)close();
        storageKey='dw-home-guide-guest';
        shownToGuest=false;
    }
    function setup(){
        $('guideLaunch').onclick=open;
        $('guideScroll').onscroll=showScrollHint;
        window.addEventListener('resize',()=>{if(dialog.open)showScrollHint()});
        $('guideClose').onclick=()=>close();
        dialog.oncancel=e=>{e.preventDefault();close()};
        $('guideTry').onclick=()=>{demonstrating=!demonstrating;preview()};
        $('guideTopics').onclick=()=>{topics=!topics;draw()};
        $('guideIndex').onclick=e=>{
            const target=e.target.closest('[data-chapter]');
            if(target){go(Number(target.dataset.chapter));$('guideNext').focus({preventScroll:true})}
        };
        $('guideBack').onclick=()=>go(page-1);
        $('guideNext').onclick=()=>{
            if(topics)go(0);
            else if(page===homeChapters.length-1)close(true);
            else go(page+1);
        };
        dialog.addEventListener('keydown',e=>{
            if(topics||e.altKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
            e.preventDefault();
            go(page+(e.key==='ArrowRight'?1:-1));
        });
        let touch;
        dialog.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
        dialog.addEventListener('touchend',e=>{
            if(!touch||topics)return;
            const end=e.changedTouches[0],dx=end.clientX-touch.clientX,dy=end.clientY-touch.clientY;
            touch=null;
            if(Math.abs(dx)>58&&Math.abs(dx)>2*Math.abs(dy))go(page+(dx<0?1:-1));
        },{passive:true});
    }
    return {setup,welcome,signOut,interrupt(){if(dialog.open)close()}};
})();
