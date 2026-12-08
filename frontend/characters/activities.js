function rugHeight(x,z){
    const radius=Math.hypot(x/2.02,(z+.25)/1.74);
    return .074*ease(clamp((1.04-radius)/.08,0,1));
}
function actorScale(i){return avatarHeights[avatarAppearance(state.avatars[i],i).stature]}
function bedDestination(slot,cuddling){
    const scale=actorScale(slot);
    // Heads meet the pillows even when the two characters have different heights.
    return [cuddling?(slot===0?-2.45:-2.78):(slot===0?-2.24:-3.04),.894,3.12-1.08*scale];
}
function pairDestination(kind,slot){
    const side=slot===0?-1:1,scale=actorScale(slot);
    const grips=renderCharacter?{Hug:.135,Kiss:.160,'Hold hands':.247}:{Hug:.25,Kiss:.34,'Hold hands':.39};
    const separation=grips[kind]??.56;
    return [side*separation*scale,0,.94+(kind==='Hug'?side*.071:kind==='Kiss'?side*.021:0)];
}
let quiltKey='',quiltVertices=[];
function drawBedQuilts(){
    const sleepers=actors.filter(m=>['sleep','cuddle'].includes(m.anim)&&m.tilt>.75);
    if(!sleepers.length)return;
    const key=JSON.stringify(sleepers.map(m=>[m.anim,m.p,m.tilt,actorScale(actors.indexOf(m))]));
    if(key===quiltKey){verts.push(...quiltVertices);return}
    const first=verts.length;
    const shared=sleepers.length===2&&sleepers.every(m=>m.anim==='cuddle');
    for(const group of shared?[sleepers]:sleepers.map(m=>[m])){
        const center=group.reduce((sum,m)=>sum+m.p[0],0)/group.length;
        const half=shared?.64:.39;
        const start=Math.min(...group.map(m=>m.p[2]))-.22;
        const end=Math.max(...group.map(m=>m.p[2]+.86*actorScale(actors.indexOf(m))));
        const tuck=Math.max(...group.map(m=>ease(clamp((m.tilt-.75)/.82,0,1))));
        function vertex(i,j){
            const u=i/16,v=j/12,x=center+(u*2-1)*half,z=lerp(start,end,v);
            const mound=Math.max(...group.map(m=>Math.exp(-(Math.max(0,Math.abs(x-m.p[0])-.065)**2)/.087)));
            const edge=Math.min(1,(1-Math.abs(2*u-1))*4);
            const rise=(.27+.032*Math.sin(v*Math.PI/2))*mound*Math.min(1,v*6+.14);
            const height=.803+tuck*edge*(.027+rise+.009*Math.cos(u*10*Math.PI+v*3));
            return [x,height,z];
        }
        const grid=Array.from({length:17},(_,i)=>Array.from({length:13},(_,j)=>vertex(i,j)));
        for(let i=0;i<16;i++)for(let j=0;j<12;j++){
            const fabric=j===11?'#eed3ad':(i===2||i===13||j===9)?'#dbc29d':'#c99c71';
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
        return [[sway+k*(b.shoulder+.018),chest-.078,.014],[sway+k*(b.shoulder+.02),chest-.204+.246*curl,.077+.108*Math.sin(Math.PI*curl)]];
    }
    if(anim==='eat'){
        const sip=.5-.5*Math.cos(t*.76);
        return [[k*.183,chest-.075+.054*sip,.108],[k*.078,chest-.055+.236*sip,.184-.022*sip]];
    }
    if(anim==='heart')return [[k*.19,chest-.10,.084],[k*.077,chest-.049,.171]];
    if(anim==='music'&&k===1)return [[.22,chest+.024,.062],[.152,chest+.22,.040]];
    if(anim==='rest')return [[sway+k*(b.shoulder+.009),chest-.105,.028],[sway+k*.127,chest-.181,.072]];
    if(anim==='reflect')return k===1?[[.167,chest-.085,.134],[.038,chest+.131,.137]]:[[-.148,chest-.109,.068],[.067,chest-.080,.112]];
    if(anim==='write')return k===1?[[.178,chest-.053,.117],[.041+.037*Math.sin(t*1.3),chest-.049,.22+.008*Math.cos(t*2)]]:[[-.176,chest-.084,.10],[-.099,chest-.074,.197]];
    if(anim==='type')return [[k*.185,chest-.076,.102],[k*.09,chest-.083+.012*Math.sin(3*t+k*2),.233]];
    if(anim==='read')return [[k*.183,chest-.078,.087],[k*.094,chest-.047+.007*Math.sin(.8*t),.193]];
    if(anim==='sit')return [[k*.195,chest-.09,.046],[k*.118,chest-.15,.145]];
    return null;
}

function drawActivityItem(anim,hands,add,oval,t){
    const [left,right]=hands,mid=left.map((v,i)=>(v+right[i])*.5);
    const [x,y,z]=mid;
    if(anim==='heart'){
        add('heart',x,y+.055,z+.029,.123,.119,.068,'#e56584',0,.055*Math.sin(t*.8));
        oval(x-.049,y+.115,z+.080,.021,.010,.006,'#f4afbd',0,.52);
    }else if(anim==='gym'){
        for(const [hx,hy,hz] of hands){
            oval(hx,hy,hz,.106,.014,.014,'#ddd3c5');
            for(const k of [-1,1]){
                oval(hx+k*.081,hy,hz,.027,.065,.065,'#787392');
                oval(hx+k*.102,hy,hz,.014,.050,.050,'#c0acb3');
            }
        }
    }else if(anim==='eat'){
        add('cup',x,y+.021,z+.018,.067,.059,.060,'#d9a48e');
        oval(x,y+.076,z+.018,.059,.006,.052,'#815340');
        for(let j=0;j<9;j++){
            const a=j*Math.PI/8;oval(x+.058+.034*Math.sin(a),y+.024+.032*Math.cos(a),z+.018,.011,.012,.009,'#d9a48e');
        }
    }else if(anim==='type'){
        const base=.235,deck=y-.017;
        add('page',0,deck,base,.155,.007,.086,'#9996a5');
        for(let row=0;row<3;row++)for(let col=0;col<8;col++)
            add('page',(col-3.5)*.028,deck+.009,base+(row-1)*.025,.011,.002,.009,'#4a4759');
        add('page',0,deck+.074,base+.096,.153,.079,.007,'#6f697d',.16);
        add('page',0,deck+.075,base+.087,.14,.068,.002,'#9caec9',.16);
    }else if(anim==='write'){
        const [lx,ly,lz]=left,[rx,ry,rz]=right;
        add('page',lx+.092,ly-.010,lz+.012,.116,.006,.076,'#e7ccaa',-.07);
        for(let j=0;j<4;j++)add('page',lx+.082,ly-.001,lz-.026+j*.014,.070,.001,.001,'#aa938f');
        oval(rx+.014,ry+.021,rz+.010,.006,.046,.006,'#ba885b',.22,-.43);
    }else if(anim==='read'||anim==='pickup'){
        const book=anim==='read';
        if(book)for(const k of [-1,1]){
            add('page',x+k*.053,y+.003,z,.063,.008,.077,'#ba847b',-.52,k*.12);
            add('page',x+k*.053,y+.012,z,.061,.005,.075,'#f1ddad',-.52,k*.12);
        }else{
            add('page',x,y,z,.109,.009,.069,'#f5ddbc',-.6);
            oval(x,y+.01,z+.014,.017,.008,.017,'#b65e72',-.6);
        }
    }else if(anim==='music'){
        // Earpieces follow the head mesh; a small player stays in the free hand.
        add('page',...left,.029,.043,.012,'#787489',-.15);
    }
}
