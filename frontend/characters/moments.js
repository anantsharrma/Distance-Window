// Positions share the same anchors as the corresponding seats and work surfaces.
const cookStep=.222;
function kitchenRoles(){
    const pair=activePair();
    if(pair)return pair==='Cook together'?2:pair==='Cook & chat'?1:0;
    return Number(current(state.avatars[0])==='Cooking')+Number(current(state.avatars[1])==='Cooking');
}
function activityFurniture(){
    if(!isLiving())return activePair()==='Make out on the desk'?'clear':activePair()==='Make out on the sofa'?'fold':'normal';
    return String(kitchenRoles())+(activePair()==='Dinner for two'?'dinner':'');
}
function televisionProgram(){
    const saved=state.decor?.television||'Moonlit castle';
    if(saved!=='Off'||!isLiving())return saved;
    const pair=activePair();
    const watching=pair?['Movie night','Make out on the sofa'].includes(pair)
        :state.avatars.some(a=>current(a)==='Watching TV');
    return watching?'Moonlit castle':'Off';
}
function dateGoal(kind,slot,key){
    const side=slot?1:-1;
    if(kind==='Make out by the window'){
        const offset=renderCharacter ? .202:.34;
        return {key,mode:'pair',anim:'kiss',date:true,
            approach:[-2.98,0,-1.12+side*.56],end:[-2.98+side*.018,0,-1.12+side*offset*actorScale(slot)],
            heading:slot?Math.PI:0};
    }
    // A seat's yaw points toward the clear aisle. Turn the upper body inward
    // while the knees and feet continue to face over the edge of the seat.
    let x,z,y,yaw,clear;
    switch(kind){
        case 'Make out on the desk':[x,z,y,yaw,clear]=[2.63,-2.765,.95,0,.97];break;
        case 'Make out on the kitchen counter':[x,z,y,yaw,clear]=[1.52,3.208,.997,Math.PI,.72];break;
        case 'Make out on the bed':
            [x,y,z]=bedToWorld([-2.64,isAttic() ? .807:.795,1.16]);
            yaw=isAttic()?Math.PI/2:Math.PI;clear=.65;break;
        default:
            [x,z,y,yaw,clear]=isLiving()?[-.74,.36,.765,Math.PI,.50]:[-2.65,-2.42,.75,0,.66];
    }
    const forward=Math.sin(yaw),out=Math.cos(yaw),scale=actorScale(slot);
    const seat=(offset,depth,height)=>[x+out*offset+forward*depth,height,z-forward*offset+out*depth];
    return {key,mode:'pair',anim:'kiss',date:true,lounge:true,heading:yaw-side*Math.PI/2,
        approach:seat(.34*side,clear,0),end:seat(side*(renderCharacter ? .202*scale:.34),.018*side,y-.151*scale)};
}
function sharedHomeGoal(activity,slot,kind,key){
    if(kind?.startsWith('Make out '))return dateGoal(kind,slot,key);
    if(!isLiving()){
        if(kind==='Read together'||(!kind&&activity==='Reading a book'))
            return loungeGoal(slot,'sofa','novel',key);
        return null;
    }
    // The server stamps the inviter's slot. Both screens agree on who's at the stove.
    if(kind==='Cook & chat'&&state.interaction.from!==slot){
        return {key,mode:'sit',anim:'chat',lounge:true,heading:Math.PI-.56,
            approach:[1.32,0,2.48],end:[1.38,.997-.151*actorScale(slot),3.20]};
    }
    if(kind==='Cook & chat'||kind==='Cook together'||(!kind&&activity==='Cooking')){
        const prep=slot===1&&kitchenRoles()===2,anim=prep?'roll':'stir';
        const point=[prep?1.45:2.36,cookStep,2.865];
        return {key:key+anim,anim,mode:'stand',approach:[point[0],0,2.61],end:point,heading:0};
    }
    if(kind==='Movie night'||(!kind&&activity==='Watching TV')){
        const x=-.74+(slot?1:-1)*(kind ? .265 : .40);
        return {key,mode:'sit',anim:'movie',lounge:true,heading:Math.PI,
            approach:[x,0,-.116],end:[x,.765-.151*actorScale(slot),.355]};
    }
    if(kind==='Dinner for two'||(!kind&&activity==='Eating')){
        const [x,z]=diningChairs[slot];
        return {key,mode:'sit',anim:'eat',heading:slot?-Math.PI/2:Math.PI/2,
            approach:[x,0,2.03],end:[x,.74-.402*actorScale(slot),z],dining:true};
    }
    return null;
}
function momentArms(anim,k,chest,t,index,scale){
    if(anim==='stir'){
        const a=t*1.23;
        const hand=k===1?[.052*Math.sin(a),1.29,.366+.052*Math.cos(a)]:[-.265,1.15,.418];
        return [[k*.197,chest+.086,.164],hand.map((v,i)=>(v-(i===1?cookStep:0))/scale)];
    }
    if(anim==='roll'){
        const forward=.406+.077*Math.sin(t*1.15);
        return [[k*.168,chest+.049,.145],[k*.192/scale,(1.104-cookStep)/scale,forward/scale]];
    }
    if(anim==='chat'){
        // One hand rests on the worktop while the other gestures to the cook.
        if(k>0)return [[.169,chest-.154,.015],[.204,.19,.026]];
        const wave=.5+.5*Math.sin(.72*t);
        return [[-.189,chest-.095,.099],[-.212-.037*wave,chest+.085*wave,.165+.06*wave]];
    }
    if(anim==='novel')return [[k*.169,chest-.096,.059],[k*.143,chest-.025+.009*Math.sin(t*.8),.231]];
    if(anim==='movie'){
        const lift=k<0?0:mealLift(t*.58);
        return [[k*.163,chest-.095+.079*lift,.104],
            [k*.091-.054*lift,chest-.090+.257*lift,.228-.052*lift]];
    }
}
function momentProps(anim,hands,add,oval,t,index,scale){
    const [left,right]=hands;
    if(anim==='stir'){
        const [x,y,z]=right;
        oval(x,y-.034,z+.039,.012,.152,.012,'#a66339',-.47);
        oval(x,y-.151,z+.101,.032,.048,.02,'#c68a57',-.47);
        for(let i=0;i<3;i++){
            const v=(t*.28+i/3)%1,r=.018*Math.sin(v*Math.PI);
            oval((i-1)*.061+.022*Math.sin(v*6), (1.18-cookStep+v*.315)/scale,.504/scale,r,r*1.67,r,'#fce5c8');
        }
    }else if(anim==='roll'){
        const [x,y,z]=right;
        oval(0,y,z,.244/scale,.017,.017,'#a06443');
        oval(0,y,z,.166/scale,.042,.042,'#d49560');
    }else if(anim==='movie'){
        const [,y,z]=left;
        add('cup',0,y+.018,z,.106,.069,.086,'#c15458');
        oval(0,y+.083,z,.106,.009,.088,'#fff3cd');
        for(let n=0;n<11;n++){
            const a=n*2.4,r=.024*Math.sqrt(n);
            oval(r*Math.sin(a),y+.102-.002*n,z+r*Math.cos(a),.023,.019,.021,n%2?'#fff3cf':'#edbb6b');
        }
        if(mealLift(t*.58)<.95&&Math.sin(t*.58*.72)>0)oval(right[0]-.011,right[1]+.022,right[2],.016,.016,.016,'#ffebbc');
    }else if(anim==='novel'){
        const [,y,z]=left,cover=index?'#aa627d':'#417578';
        for(const k of [-1,1]){
            add('page',k*.076,y+.036,z+.018,.077,.105,.009,cover,.31,0,k*.24);
            add('page',k*.073,y+.039,z+.006,.071,.097,.007,'#f2ddae',.31,0,k*.24);
            oval(k*.077,y+.058,z+.037,.022,.018,.007,'#f5ce82');
        }
    }
}
