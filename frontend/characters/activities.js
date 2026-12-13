function rugHeight(x,z){
    if(windowNook())[x,,z]=atPart('sofa',[x,0,z],true);
    const radius=Math.hypot(x/2.02,(z+.25)/1.74);
    return .074*ease(clamp((1.04-radius)/.08,0,1));
}
function floorHeight(x,z){return Math.max(rugHeight(x,z),matHeight(x,z))}
function actorScale(i){return avatarHeights[avatarAppearance(state.avatars[i],i).stature]}
function bedDestination(slot,cuddling){
    const scale=actorScale(slot);
    // Heads meet the pillows even when the two characters have different heights.
    return bedToWorld([cuddling?(slot===0?-2.45:-2.78):(slot===0?-2.24:-3.04),.894,3.12-1.16*scale]);
}
function pairDestination(kind,slot){
    const side=slot===0?-1:1,scale=actorScale(slot);
    const grips=renderCharacter?{Hug:.112,Kiss:.154,'Hold hands':.247}:{Hug:.25,Kiss:.34,'Hold hands':.39};
    const separation=grips[kind]??.56;
    return [side*separation*scale,0,.94+(kind==='Hug'?side*.071:kind==='Kiss'?side*.021:0)];
}
let quiltKey='',quiltVertices=[];
function drawBedQuilts(){
    const sleepers=actors.filter(m=>['sleep','cuddle'].includes(m.anim)&&m.tilt>.75);
    if(!sleepers.length)return;
    const key=activePackage()+(state.decor?.quilt||'')+JSON.stringify(sleepers.map(m=>[m.anim,m.p,m.tilt,actorScale(actors.indexOf(m))]));
    if(key===quiltKey){verts.push(...quiltVertices);return}
    const first=verts.length;
    const shared=sleepers.length===2&&sleepers.every(m=>m.anim==='cuddle');
    for(const group of shared?[sleepers]:sleepers.map(m=>[m])){
        const points=group.map(m=>worldToBed(m.p));
        const center=points.reduce((sum,p)=>sum+p[0],0)/points.length;
        const half=shared?.64:.39;
        const start=Math.min(...points.map(p=>p[2]))-.22;
        const end=Math.max(...points.map((p,k)=>p[2]+.86*actorScale(actors.indexOf(group[k]))));
        const tuck=Math.max(...group.map(m=>ease(clamp((m.tilt-.75)/.82,0,1))));
        function vertex(i,j){
            const u=i/16,v=j/12,x=center+(u*2-1)*half,z=lerp(start,end,v);
            const mound=Math.max(...points.map(p=>Math.exp(-(Math.max(0,Math.abs(x-p[0])-.065)**2)/.087)));
            const edge=Math.min(1,(1-Math.abs(2*u-1))*4);
            const rise=(.27+.032*Math.sin(v*Math.PI/2))*mound*Math.min(1,v*6+.14);
            const height=.803+tuck*edge*(.027+rise+.009*Math.cos(u*10*Math.PI+v*3));
            return bedToWorld([x,height,z]);
        }
        const grid=Array.from({length:17},(_,i)=>Array.from({length:13},(_,j)=>vertex(i,j)));
        const base=isAttic()?atticQuilt(state.decor||{}):'#c99c71';
        for(let i=0;i<16;i++)for(let j=0;j<12;j++){
            const fabric=j===11?'#eed3ad':(i===2||i===13||j===9)?'#dbc29d':base;
            face(grid[i][j],grid[i][j+1],grid[i+1][j+1],grid[i+1][j],fabric,.94+.04*Math.sin(i*.75));
        }
        // Fold the open end down onto the sheet; viewed from the pillow there is no gap.
        for(let i=0;i<16;i++){
            const a=grid[i][12],b=grid[i+1][12];
            face(a,b,[b[0],.802,b[2]],[a[0],.802,a[2]],'#c9aa89',.96);
        }
    }
    quiltKey=key;quiltVertices=verts.slice(first);
}

function mealLift(t){
    // Pause at the bowl and at the mouth, with a longer beat to chew.
    return ease(clamp((.5-.5*Math.cos(t*.72)-.1)/.76,0,1));
}
function gestureArms(anim,k,b,chest,sway,t,index){
    const side=index===0?1:-1;
    if(anim==='hug')return [[sway+k*(b.shoulder+.052),chest+(k>0?.054:-.04),.17],[-.09+k*.118,chest+(k>0?.094+.016*Math.sin(t*.95):-.023),.32]];
    if(anim==='kiss')return k>0?[[.185,chest-.020,.140],[.128,chest+.062,.265]]:[[-.202,chest-.093,.130],[-.129,chest-.116,.275]];
    if(anim==='hold'&&k===side){
        const targetY=.76*(actorScale(1-index)/actorScale(index)+1)*.5;
        return [[sway+k*(b.shoulder+.018),chest-.036,.059],[k*.247,targetY,.078/actorScale(index)]];
    }
    if(anim==='cuddle')return [[k*.18,chest-.051,.074],[k*.095,chest+.01,.14]];
    if(anim==='sleep')return [[k*.17,chest+.031,.04],[k*.131,chest+.18,.065]];
    if(anim==='gym'){
        const curl=.5+.5*Math.sin(t*1.40+k*.28);
        return [[sway+k*(b.shoulder+.018),chest-.078,.014],[sway+k*(b.shoulder+.02),chest-.214+.274*curl,.077+.108*Math.sin(Math.PI*curl)]];
    }
    if(anim==='eat'){
        const bite=mealLift(t);
        if(k<0)return [[sway-.18,chest-.104,.083],[sway-.094,chest-.082,.235]];
        return [[sway+.194,chest-.075+.096*bite,.122],
                [sway+.091-.019*bite,chest+.007+.199*bite,.264-.068*bite]];
    }
    if(anim==='heart'){
        const cradle=.018*Math.sin(t*.86);
        return [[k*.18,chest-.091+cradle,.082],[k*.076,chest-.03+cradle,.18-.014*Math.cos(t*.86)]];
    }
    if(anim==='music'&&k===1)return [[.22,chest+.024,.062],[.152,chest+.244,.042]];
    if(anim==='rest')return [[k*.17,chest-.10,.070],[k*(k<0?.047:.027),chest-.014+(k>0?.027*Math.sin(t*1.15):0),.199]];
    if(anim==='reflect')return k===1?[[.167,chest-.085,.134],[.038,chest+.156,.137]]:[[-.148,chest-.109,.068],[.067,chest-.080,.112]];
    if(['write','read','type'].includes(anim))return deskHands(anim,k,chest,t,index);
    if(anim==='sit')return [[k*.195,chest-.09,.046],[k*.118,chest-.15,.145]];
    return null;
}

function drawActivityItem(anim,hands,add,oval,t,index){
    const [left,right]=hands,mid=left.map((v,i)=>(v+right[i])*.5);
    const [x,y,z]=mid;
    if(anim==='heart'){
        add('heart',x,y+.055,z+.029,.123,.119,.068,'#e56584',0,.055*Math.sin(t*.8));
        oval(x-.049,y+.115,z+.080,.021,.010,.006,'#f4afbd',0,.52);
    }else if(anim==='gym'){
        for(const [hx,hy,hz] of hands){
            oval(hx,hy,hz,.106,.014,.014,'#ddd3c5');
            for(const k of [-1,1]){
                oval(hx+k*.081,hy,hz,.027,.065,.065,plateColors[index]);
                oval(hx+k*.102,hy,hz,.014,.050,.050,'#c0acb3');
            }
        }
    }else if(anim==='eat'){
        const [lx,ly,lz]=left,[rx,ry,rz]=right;
        const bowlX=lx+.060,bowlY=ly+.036;
        add('cup',bowlX,bowlY,lz,.103,.047,.095,'#76aaa3');
        oval(bowlX,bowlY+.048,lz,.104,.008,.096,'#f6dcad');
        oval(bowlX,bowlY+.052,lz,.092,.015,.082,'#eee4ce');
        for(let i=0;i<7;i++){
            const a=2.4*i;
            oval(bowlX+.054*Math.sin(a),bowlY+.066,lz+.048*Math.cos(a),.015,.012,.015,i%2?'#89a568':'#e49758');
        }
        const bite=mealLift(t);
        const tip=[rx-.067,ry+.001+.018*bite,rz-.032];
        oval(rx-.025,ry+.008*bite,rz-.012,.054,.006,.006,'#d3c8be',0,-.25*bite,-.44);
        oval(...tip,.026,.009,.020,'#d3c8be');
        if(Math.sin(t*.72)>0&&bite<.97)oval(tip[0],tip[1]+.010,tip[2],.019,.012,.016,'#f4dab2');
    }else if(anim==='write'){
        const [rx,ry,rz]=right;
        oval(rx+.012,ry+.018,rz,.006,.050,.006,'#a47848',.22,-.43);
    }else if(anim==='rest'){
        const [hx,hy,hz]=left;
        add('page',hx+.033,hy+.031,hz+.017,.046,.075,.009,'#443b50',-.26);
        add('page',hx+.033,hy+.034,hz+.007,.038,.062,.002,'#a69bc4',-.26);
        oval(hx+.022,hy+.039+.019*Math.sin(t*1.15),hz-.001,.019,.013,.003,'#f2cab6',-.26);
    }else if(anim==='pickup'){
        add('page',x,y,z,.109,.009,.069,'#f5ddbc',-.6);
        oval(x,y+.01,z+.014,.017,.008,.017,'#b65e72',-.6);
    }else if(anim==='music'){
        // Earpieces follow the head mesh; a small player stays in the free hand.
        add('page',...left,.029,.043,.012,'#787489',-.15);
    }
}
