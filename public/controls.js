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
        if(e.key!=='Escape'||$('postbox').open)return;
        const open=mappings.find(([,tray])=>!tray.hidden);
        if(open){dismiss();open[0].focus();e.stopImmediatePropagation()}
        else if(panel){panel='';renderPanel();focusRoomControl();e.stopImmediatePropagation()}
    },true);
    return dismiss;
}
