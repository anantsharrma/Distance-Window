// Room-space destinations and transitions. Distances are in the same units as the furniture.
const walkSpots=[[-.9,0,1.65],[.4,0,2.15],[1.45,0,.75],[1.15,0,-1.75],[-.6,0,-2.15],[-1.2,0,1.0]];
const floorSpots={'At the gym':[-2.16,0,.16],Eating:[1.17,0,-.12],
    'Listening to music':[-1.20,0,-1.63],'Missing you':[.40,0,-2.85]};
const pairGestures={Wave:'wave',Hug:'hug',Kiss:'kiss','Hold hands':'hold',Dance:'dance'};
const entrySeconds={sleep:2.45,sit:1.2,pair:2,stand:.28,roam:.28};

function desired(avatar,slot){
    if(delivery?.slot===slot){
        const point=delivery.point;
        return {key:'letter'+delivery.item.id,anim:'pickup',mode:'stand',approach:point,end:point,heading:0};
    }
    const activity=current(avatar),invite=state.interaction;
    const kind=invite?.status==='accepted'&&invite.until>Date.now()?invite.kind:null;
    const key=kind?invite.id+kind:activity,side=slot===0?-1:1;
    if(kind==='Study together'||(!kind&&['Studying','Working','In college'].includes(activity))){
        const x=deskStations[slot];
        const anim=activity==='Working'?'type':activity==='In college'?'write':'read';
        return {key,anim,mode:'sit',approach:[x,0,-1.70],end:[x,deskSeatHeight(slot),deskSeatZ],heading:Math.PI};
    }
    if(!kind&&activity==='Resting'){
        const sofa=slot===1&&current(state.avatars[0])==='Resting';
        return {key:'rest-'+(sofa?'sofa':'armchair'),anim:'rest',mode:'sit',
            approach:sofa?[-2.23,0,-1.62]:[2.68,0,1.48],
            end:sofa?[-2.23,.55,-2.36]:[2.69,.58,1.94],heading:sofa?0:Math.PI};
    }
    if(kind==='Sleep & cuddle'||(!kind&&activity==='Sleeping')){
        const cuddle=Boolean(kind);
        return {key,anim:cuddle?'cuddle':'sleep',mode:'sleep',approach:[-1.48,0,slot===0?1.55:2.37],
            end:bedDestination(slot,cuddle),heading:0};
    }
    if(kind==='Sit together'||kind==='Sit on sofa together'){
        const x=slot===0?-3.07:-2.24;
        return {key,anim:'sit',mode:'sit',approach:[x,0,-1.83],end:[x,.43,-2.22],heading:0};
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
    actor.stage='walk';actor.pose=0;actor.tilt=0;
}
function turnToward(actor,heading,dt){
    const diff=heading-actor.heading;
    actor.heading+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*9);
}
function approachStep(actor,dt){
    const point=actor.route[0];if(!point)return true;
    const dx=point[0]-actor.p[0],dz=point[2]-actor.p[2],distance=Math.hypot(dx,dz);
    const step=Math.min(.72*dt,distance);
    if(distance>.001){
        turnToward(actor,Math.atan2(dx,dz),dt);
        actor.p[0]+=step*dx/distance;actor.p[2]+=step*dz/distance;actor.phase+=step*10;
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
        if(['hug','kiss','hold','cuddle','sit'].includes(goal.anim)&&
           (partner.goal?.key!==goal.key||['walk','exit','idle'].includes(partner.stage))){
            actor.anim='idle';actor.pose=0;actor.phase+=dt*2;return;
        }
        actor.elapsed+=dt;
        const u=Math.min(1,actor.elapsed/entrySeconds[goal.mode]),f=ease(u),bed=goal.mode==='sleep';
        actor.pose=f;actor.tilt=bed?ease(clamp((u-.39)/.61,0,1))*Math.PI/2:0;
        actor.anim=bed&&u<.30?'walk':goal.anim;
        turnToward(actor,goal.heading,dt);
        for(let k=0;k<3;k++)actor.p[k]=lerp(actor.start[k],goal.end[k],f);
        if(bed)actor.p[1]=lerp(actor.start[1],goal.end[1],ease(clamp(u/.58,0,1)));
        if(u===1)actor.stage='settled';
    }
    actor.phase+=dt*3;
    if(actor.stage!=='settled')return;
    actor.anim=goal.anim;actor.pose=1;actor.heading=goal.heading;
    // Keep contact when a partner changes height or moves into a shared activity zone.
    for(let k=0;k<3;k++)actor.p[k]=lerp(actor.p[k],goal.end[k],Math.min(1,dt*10));
    if(goal.mode==='roam'){
        actor.roamIndex=(actor.roamIndex+1)%walkSpots.length;
        const point=walkSpots[actor.roamIndex];startRoute(actor,{...goal,approach:point,end:point});
    }
}
