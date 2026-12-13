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
