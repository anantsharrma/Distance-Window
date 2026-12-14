// Only the live floor owns geometry. The next snapshot stays plain data until
// the camera fades, then the same renderer and actor rigs are reused.
let travel=null;
const floorViews={
    get living(){return livingCameras()},
    apartment:[
        ['Bed',[.2,1.75,-.22],[-2.65,1.11,2.2]],
        ['Desk',[.36,1.62,.1],[3.18,1.18,-2.80]],
        ['Attic ladder',[.32,1.45,-.92],[1.63,1.59,3.35]]
    ],
    attic:[
        ['Skylight',[1.22,1.61,-1.48],[-2.01,2.78,2.24]],
        ['Trapdoor',[.14,1.65,.63],[1.62,.28,3.3]]
    ]
};
function floorPanel(){
    const here=activePackage(),order=['living','apartment','attic'];
    const buttons=order.map((key,i)=>{
        const delta=i-order.indexOf(here);
        if(Math.abs(delta)>1)return '';
        const route=i===2||isAttic()?'ladder':'stairs';
        if(!delta)return '<div class="here"><span>●</span>'+roomPackages[key]+' · Here</div>';
        return '<button data-floor="'+key+'"><span>'+(delta>0?'↑':'↓')+'</span><b>'+roomPackages[key]+
            '</b><small>'+(delta>0?'Up':'Down')+' the '+route+'</small></button>';
    }).reverse().join('');
    const views=floorViews[here].map(([name],i)=>'<button data-look="'+i+'">'+name+'</button>').join('');
    return '<h2>Our home</h2><div class="floors">'+buttons+'</div><p>You move together. Each floor keeps its own decorations, gifts and letters. Moving ends the current invitation.</p><h3>Look around</h3><div class="look-around">'+views+'</div>';
}
function wireFloors(el){
    for(const button of el.querySelectorAll('[data-look]'))button.onclick=()=>{
        const [,eye,point]=floorViews[activePackage()][button.dataset.look];
        panel='';renderPanel();cam=[...eye];cameraVelocity=[0,0];lookAtPoint(point);
    };
    for(const button of el.querySelectorAll('[data-floor]'))button.onclick=()=>{
        if(!sync||travel)return;
        if(!navigator.onLine)return toast('Reconnect to move together.');
        for(const other of el.querySelectorAll('[data-floor]'))other.disabled=true;
        toast('Heading to the '+roomPackages[button.dataset.floor]+'…');
        mutate({type:'package',target:button.dataset.floor});
    };
}
function landing(floor,other,i){
    if(floor==='living')return [i?2.49:3.27,0,windowNook()&&i?1.65:.895];
    if(floor==='apartment'&&other==='living')return [.45+(i?-.29:.29),0,3.13];
    return [i?1.048:hatch.x,0,2.40];
}
function travelGoal(i){
    const p=landing(travel.from,travel.to,i);
    return {key:'travelling',anim:'idle',mode:'stand',approach:p,end:p,heading:isLiving()?Math.PI:0};
}
function resetActors(other){
    for(const [i,m] of actors.entries()){
        const location=landing(activePackage(),other,i);
        m.p.splice(0,3,...location);
        Object.assign(m,{goal:null,route:[],stage:'idle',anim:'idle',tilt:0,pose:0,climbing:false,stairs:false,through:false});
    }
}
function travelStage(phase){
    return new Promise(resolve=>{
        const trip=travel;
        trip.stage=phase;trip.elapsed=0;trip.began=performance.now();
        trip.done=()=>{clearTimeout(trip.timer);trip.done=null;resolve()};
        trip.timer=setTimeout(()=>{trip.skip=true;trip.done?.()},phase==='approach'?6000:7000);
    });
}
function endTravel(){
    if(!travel)return;
    travel.done?.();travel=null;
    $('journey').close();$('journey').classList.remove('fade');
    document.body.classList.remove('travelling');
    resetView();$('floorButton').focus({preventScroll:true});
}
function skipTravel(){
    if(!travel)return;
    travel.skip=true;travel.done?.();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)skipTravel()});
async function departFloor(target){
    const from=activePackage();
    if(panel==='floors'){panel='';renderPanel()}
    // Do not interrupt a letter editor or replay old journeys after reconnecting.
    if(from===target||document.hidden||$('homeGuide').open||$('accountDialog').open||$('postbox').open||
        matchMedia('(prefers-reduced-motion: reduce)').matches||![from,target].includes('apartment'))return;
    const trip=travel={from,to:target,ladder:[from,target].includes('attic'),
        up:from==='living'||target==='attic',open:0,skip:false};
    resetWalking();delivery=null;motionOn=false;
    panel='';renderPanel();dismissRoomMenus();
    $('tripTitle').textContent='To the '+roomPackages[target];
    $('skipTrip').onclick=skipTravel;
    $('journey').oncancel=e=>{e.preventDefault();skipTravel()};
    document.body.classList.add('travelling');$('journey').showModal();
    await travelStage('approach');
    if(!trip.skip&&trip.up)await travelStage('climb');
    if(!trip.skip){
        $('journey').classList.add('fade');
        await new Promise(r=>setTimeout(r,210));
    }
}
async function arriveFloor(from){
    resetActors(from);
    if(!travel)return;
    const trip=travel;
    try{
        $('journey').classList.remove('fade');
        if(trip.skip)return;
        if(!trip.up)await travelStage('climb');
        else await travelStage('exit');
    }finally{
        resetActors(from);endTravel();
    }
}
function stepAt(m,i,t,trip){
    const ladder=trip.ladder,total=ladder?14:15;
    const n=clamp(t,0,1)*total,j=Math.floor(n),frac=n-j;
    m.through=t>1;
    m.anim='walk';m.tilt=0;m.pose=1;m.stage='passage';
    m.climbing=ladder;m.stairs=!ladder;
    m.phase=(n-.5)*Math.PI;
    if(ladder){
        m.heading=0;
        m.p[0]=hatch.x;m.p[1]=n*.234;m.p[2]=2.725+n*.042;
    }else{
        const a=stairPosition(j),b=stairPosition(j+1);
        if(!j)a[2]=landing('living','apartment',0)[2];
        for(let k=0;k<3;k++)m.p[k]=lerp(a[k],b[k],k===1?ease(frac):frac);
        m.heading=Math.PI+ease(clamp((n-10.7)/1.65,0,1))*Math.PI/2+(trip.up?0:Math.PI);
    }
    if(t<0||t>1){
        const before=t<0;
        const waiting=before?landing(activePackage(),ladder?'attic':'apartment',i):null;
        if(before){
            const f=ease(clamp(-t*5,0,1));
            for(let k=0;k<3;k++)m.p[k]=lerp(m.p[k],waiting[k],f);
        }
        m.anim='idle';m.stairs=m.climbing=false;
    }
}
function tickTravel(dt){
    const trip=travel;
    if(!trip?.done)return;
    const {stage,up,ladder}=trip;
    // The regular loop caps dt at 100 ms. Keep the journey on real time
    // when a slower renderer misses frames, without skipping path waypoints.
    const seconds=Math.max(trip.elapsed+dt,(performance.now()-trip.began)/1000);
    const advance=Math.min(5,seconds-trip.elapsed);
    trip.elapsed=seconds;
    const compact=canvas.width<canvas.height;
    if(stage==='approach'){
        const steps=Math.max(1,Math.ceil(advance*30));
        for(let n=0;n<steps;n++)
            state.avatars.forEach((a,i)=>updateActor(actors[i],a,i,advance*(isLiving()?4.4:3)/steps));
        const ready=actors.every(m=>m.stage==='settled'&&m.goal?.key==='travelling');
        if(ready||seconds>4.85)trip.done();
        const target=actors[0].p.map((v,k)=>(v+actors[1].p[k])*.5);
        if(isLiving())cam=windowNook()?[1.10,2.19,3.06]:target[0]>4?[4.40,2.26,3.16]:[.39,2.24,2.56];
        else cam=[-.9,2.08,-.68];
        lookAtPoint([target[0],target[1]+.69,target[2]]);
        if(ladder)trip.open=ease(clamp((seconds-.23)*1.8,0,1));
    }else if(stage==='climb'){
        const delay=ladder?1.42:.87,length=ladder?3.02:3.46;
        const duration=length+delay;
        const t=up?seconds:duration-seconds;
        actors.forEach((m,i)=>stepAt(m,i,(t-delay*i)/length,trip));
        const progress=clamp((t-delay*.5)/length,0,1);
        if(ladder){
            trip.open=up?1:ease(clamp(t*1.8,0,1));
            cam=compact?[-.79,1.82,.06]:[-.39,1.85,.46];
            lookAtPoint([hatch.x,.97+progress*1.86,3.09]);
        }else{
            // Rise behind the couple and keep the opening in frame at the turn.
            const follow=ease(progress),turn=ease(clamp((progress-.57)/.43,0,1));
            cam=[lerp(windowNook()?3.23:2.17,3.47,follow),1.72+1.39*follow+.807*ease(clamp((progress-.865)/.135,0,1)),
                lerp(compact?3.27:3.1,-1.16,follow)];
            lookAtPoint([3.26-.48*turn,1.04+progress*2.17+.51*turn,.29-3.68*progress]);
        }
        if(seconds>=duration)trip.done();
    }else{
        trip.open=ladder?1-ease(clamp(seconds/.86,0,1)):0;
        cam=[-.82,1.93,-.46];lookAtPoint(ladder?[1.4,.86,2.49]:[.49,.93,3.06]);
        if(seconds>.84)trip.done();
    }
}
