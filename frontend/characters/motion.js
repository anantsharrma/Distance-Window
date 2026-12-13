// Room-space destinations and transitions. Distances are in the same units as the furniture.
const walkSpots=[[-.9,0,1.65],[.4,0,2.15],[1.45,0,.75],[1.15,0,-1.75],[-.6,0,-2.15],[-1.2,0,1.0]];
const floorSpots={'Listening to music':[-1.20,0,-1.63],'Missing you':[.40,0,-2.85]};
const pairGestures={Wave:'wave',Hug:'hug',Kiss:'kiss','Hold hands':'hold',Dance:'dance'};
const entrySeconds={sleep:2.45,sit:1.2,pair:2,stand:.28,roam:.28};

// Keep the pelvis on the cushion across all avatar heights. Each sofa seat
// belongs to one slot, so one person can snack while the other scrolls.
function loungeGoal(slot,seat,anim,key){
    const chair=seat==='armchair';
    const bean=chair&&!isAttic();
    const x=chair?(bean?2.77:2.70):slot===0?-3.105:-2.17;
    const top=chair ? (bean?.505:.785) : (isAttic() ? .755 : .75);
    const height=top-.151*actorScale(slot);
    return {key,anim,mode:'sit',lounge:true,
        approach:[x,0,chair?1.43:-1.79],
        end:[x,height,chair?(bean?1.996:1.91):-2.41],heading:chair?Math.PI:0};
}

function desired(avatar,slot){
    if(travel)return travelGoal(slot);
    if(delivery?.slot===slot){
        const point=delivery.point;
        return {key:'letter'+delivery.item.id,anim:'pickup',mode:'stand',approach:point,end:point,heading:0};
    }
    const activity=current(avatar),invite=state.interaction;
    const kind=invite?.status==='accepted'&&invite.until>Date.now()?invite.kind:null;
    const key=kind?invite.id+kind:activity,side=slot===0?-1:1;
    if(isLiving())return livingDestination(avatar,slot,kind,key,activity);
    const home=sharedHomeGoal(activity,slot,kind,key);
    if(home)return home;
    if(kind==='Study together'||(!kind&&['Studying','Working','In college'].includes(activity))){
        const x=deskStations[slot];
        const anim=activity==='Working'?'type':activity==='In college'?'write':'read';
        return {key,anim,mode:'sit',approach:[x,0,-1.70],end:[x,deskSeatHeight(slot),deskSeatZ],heading:Math.PI};
    }
    if(!kind&&(activity==='Resting'||activity==='Eating')){
        const chair=activity==='Resting'&&slot===0;
        const seat=chair?'armchair':'sofa';
        return loungeGoal(slot,seat,activities[activity].anim,seat);
    }
    if(!kind&&activity==='At the gym'){
        const mat=gymPosition(slot);
        return {key,anim:'gym',mode:'stand',approach:mat,end:mat,heading:Math.PI/2};
    }
    if(kind==='Sleep & cuddle'||(!kind&&activity==='Sleeping')){
        const cuddle=Boolean(kind);
        return {key:activePackage()+key,anim:cuddle?'cuddle':'sleep',mode:'sleep',
            approach:isAttic()?[-.79,0,slot===0?2.62:1.82]:[-1.48,0,slot===0?1.55:2.37],
            end:bedDestination(slot,cuddle),heading:isAttic()?-Math.PI/2:0};
    }
    if(kind==='Sit together'||kind==='Sit on sofa together'){
        return loungeGoal(slot,'sofa','sit',key);
    }
    if(kind){
        const approach=kind==='Hold hands'?.42:.65;
        return {key,anim:pairGestures[kind]||'idle',mode:'pair',approach:[side*approach,0,.94],
            end:pairDestination(kind,slot),heading:kind==='Hold hands'?0:-side*Math.PI/2};
    }
    const roam=activity==='Walking',spot=floorSpots[activity];
    const point=roam?walkSpots[slot?3:0]:spot?[...spot]:[-.95,0,1.48];
    if(!roam&&(!spot||current(state.avatars[1-slot])===activity))point[0]+=side*.32;
    return {key,anim:activities[activity]?.anim||'idle',mode:roam?'roam':'stand',approach:point,end:point,heading:0};
}

function startRoute(actor,goal){
    actor.goal=goal;
    actor.route=findRoute(actor.p,goal.approach);
    // Long trips across the kitchen arch need a brisker stride.
    actor.pace=.72;
    if(isLiving()&&goal.mode!=='roam'&&!travel){
        let last=actor.p,length=0;
        for(const p of actor.route){length+=Math.hypot(p[0]-last[0],p[2]-last[2]);last=p}
        actor.pace=clamp(length/5,.72,1.62);
    }
    actor.stage='walk';actor.pose=0;actor.tilt=0;
}
function turnToward(actor,heading,dt){
    const diff=heading-actor.heading;
    actor.heading+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*9);
}
function approachStep(actor,dt){
    const point=actor.route[0];if(!point)return true;
    const dx=point[0]-actor.p[0],dz=point[2]-actor.p[2],distance=Math.hypot(dx,dz);
    const step=Math.min(actor.pace*dt,distance);
    if(distance>.001){
        turnToward(actor,Math.atan2(dx,dz),dt);
        actor.p[0]+=step*dx/distance;actor.p[2]+=step*dz/distance;actor.phase+=step*Math.PI/(2*clamp(.156*actor.pace/.72,.143,.225));
    }
    if(distance-step<.005){actor.p[0]=point[0];actor.p[2]=point[2];actor.route.shift()}
    return actor.route.length===0;
}
function updateActor(actor,avatar,slot,dt){
    const target=desired(avatar,slot);
    if(actor.goal?.key!==target.key&&actor.stage!=='exit'){
        if(actor.stage==='settled'||actor.stage==='enter'){
            actor.stage='exit';actor.start=actor.p.slice();actor.startPose=actor.pose;
            actor.startTilt=actor.tilt;actor.elapsed=0;
        }else startRoute(actor,target);
    }
    const goal=actor.goal;
    if(actor.stage==='exit'){
        actor.elapsed+=dt;
        const f=ease(Math.min(1,actor.elapsed/(goal.mode==='sleep'?1.35:.7)));
        actor.pose=actor.startPose*(1-f);actor.tilt=actor.startTilt*(1-f);actor.anim=goal.anim;
        for(let k=0;k<3;k++)actor.p[k]=lerp(actor.start[k],goal.approach[k],f);
        if(f>=1)startRoute(actor,target);
        return;
    }
    if(goal.mode!=='roam'){goal.end=target.end;goal.anim=target.anim}
    if(actor.stage==='walk'){
        actor.anim='walk';
        if(!approachStep(actor,dt))return;
        actor.stage='enter';actor.start=actor.p.slice();actor.elapsed=0;actor.pose=0;
    }
    if(actor.stage==='enter'){
        const partner=actors[1-slot];
        if((['hug','kiss','hold','cuddle','sit'].includes(goal.anim)||goal.anim==='movie'&&activePair()==='Movie night')&&
           (partner.goal?.key!==goal.key||['walk','exit','idle'].includes(partner.stage))){
            actor.anim='idle';actor.pose=0;actor.phase+=dt*2;return;
        }
        actor.elapsed+=dt;
        const u=Math.min(1,actor.elapsed/entrySeconds[goal.mode]),f=ease(u),bed=goal.mode==='sleep';
        actor.pose=f;actor.tilt=bed?ease(clamp((u-.39)/.61,0,1))*Math.PI/2:0;
        actor.anim=bed&&u<.30?'walk':goal.anim;
        turnToward(actor,goal.heading,dt);
        for(let k=0;k<3;k++)actor.p[k]=lerp(actor.start[k],goal.end[k],f);
        // Turn and step up before sliding back onto the high cushion.
        if(goal.lounge){
            const rise=ease(clamp((u-.08)/.64,0,1));
            actor.p[1]=goal.end[1]*rise;
            const slide=ease(clamp((u-.25)/.75,0,1));
            for(const k of [0,2])actor.p[k]=lerp(actor.start[k],goal.end[k],slide);
            actor.pose=ease(clamp((u-.24)/.76,0,1));
        }
        if(bed)actor.p[1]=lerp(actor.start[1],goal.end[1],ease(clamp(u/.58,0,1)));
        if(u===1)actor.stage='settled';
    }
    const rhythm={sleep:.64,cuddle:.68,rest:1.68,read:1.94,novel:1.93,chat:2.58,
        reflect:1.51,wave:3.43,heart:1.98,stir:2.59,roll:2.48,gym:2.31,music:3.32};
    actor.phase+=dt*(rhythm[actor.anim]||2.7);
    if(actor.stage!=='settled')return;
    actor.anim=goal.anim;actor.pose=1;actor.heading=goal.heading;
    // Keep contact when a partner changes height or moves into a shared activity zone.
    for(let k=0;k<3;k++)actor.p[k]=lerp(actor.p[k],goal.end[k],Math.min(1,dt*10));
    if(goal.mode==='roam'){
        const spots=isLiving()?livingPath():walkSpots;
        actor.roamIndex=(actor.roamIndex+1)%spots.length;
        const point=spots[actor.roamIndex];startRoute(actor,{...goal,approach:point,end:point});
    }
}
