// Stored furniture coordinates stay in the original living room frame.
const letterSurfaces=new Map([[.51,'Windowsill'],[.61,'Coffee table'],[1.01,'Counter'],[.70,'TV console']]);
function storedPosition(point){
    const pos=[point.x,point.y,point.z];
    if(isLiving())return atPart(surfacePart(point.name),pos,true);
    return point.name==='Bed'?worldToBed(pos):pos;
}
function letterSpot(l){
    if(isLiving())return letterSurfaces.get(l.y)||'Floor';
    return l.y===.82?'Bed':letterLocation(l.x,l.z)?.name||'Room';
}
function writingSurfaces(){
    if(isLiving())return [
        ['Windowsill',-3.71,-1.87,.11,.43,.51],['Coffee table',-.97,-.72,.35,.16,.61],
        ['Counter',1.50,3.34,.55,.32,1.01],['TV console',-.71,-3.34,1.41,.12,.70]
    ].map(([name,x,z,w,d,y])=>{
        const part=surfacePart(name);
        return [name,...partRectangle(part,[x,z,w,d]),atPart(part,[x,y,z])[1]];
    });
    return [
        ['Windowsill',.98,-3.73,.82,.19,1.07],...(isAttic()?[['Coffee table',-.15,-.22,.53,.16,.75]]:[]),
        ['Desk',3.18,-2.80,.47,.17,.96],isAttic()?['Bed',-2.01,2.24,1.26,1.32,.82]:['Bed',-2.62,1.8,1.32,1.26,.82],
        ['Cabinet',-3.54,.36,.40,.37,1.20]
    ];
}
function letterLocation(x,z){
    const [left,right,back,front]=roomBounds();
    if(x<left+.15||x>right-.15||z<back+.15||z>front-.15)return null;
    if(!isLiving()&&Math.abs(x-hatch.x)<.64&&z>2.65)return null;
    // Free writing surfaces, clear of laptops, mugs and pillows.
    for(const [name,cx,cz,w,d,y] of writingSurfaces())if(Math.abs(x-cx)<=w/2&&Math.abs(z-cz)<=d/2)return {x,y,z,name};
    if(clearFloor(x,z,.19)){
        return {x,y:floorHeight(x,z)+.012,z,name:'Floor'};
    }
    return null;
}
// Keep earlier floor letters reachable without changing their saved coordinates.
const floorLetterCache=new WeakMap();
function visibleLetter(item){
    if(isLiving()){
        const surface=letterSurfaces.get(item.y);
        if(surface){
            const [x,y,z]=atPart(surfacePart(surface),[item.x,item.y,item.z]);
            return {...item,x,y,z};
        }
        const plan=livingPlan(),cached=floorLetterCache.get(item);
        if(cached?.plan===plan)return cached.letter;
        let {x,z}=item;
        // Project letters from the other kitchen onto the current kitchen floor.
        if(windowNook()&&x>3.85){x-=7.25;z=z*.21-4.99}
        else if(!windowNook()&&z< -3.85){x+=7.25;z=(z+4.99)/.21}
        if(!clearFloor(x,z,.14)){
            const cell=nearestCell([x,0,z]);
            if(cell){x=gridCoord(cell[0]);z=gridCoord(cell[1])}
        }
        const letter={...item,x,z,y:floorHeight(x,z)+.012};
        floorLetterCache.set(item,{plan,letter});
        return letter;
    }
    if(!isAttic()&&item.y===.75)return {...item,y:.084};
    if(item.y<.11&&Math.abs(item.x-hatch.x)<.64&&item.z>2.65)return {...item,z:2.51};

    if(isAttic()&&item.y===.82){
        const [x,y,z]=bedToWorld([item.x,item.y,item.z]);
        return {...item,x,y,z};
    }
    if(isAttic()&&item.y<.11&&item.z>.8&&item.x< -1&&!clearFloor(item.x,item.z,.12)){
        const cell=nearestCell([item.x,0,item.z]);
        if(cell)return {...item,x:gridCoord(cell[0]),z:gridCoord(cell[1])};
    }
    if(item.y>=.038)return item;
    const [cx,cz,w,d]=gymRack;
    const behindRack=Math.abs(item.x-cx)<w/2+.19 && Math.abs(item.z-cz)<d/2+.19;
    const x=behindRack ? item.x+w+.19 : item.x;
    const lift=matHeight(x,item.z);
    return behindRack||lift ? {...item,x,y:.012+lift} : item;
}
function drawPlaceMap(canvas){
    const [left,right,back,front]=roomBounds(),scale=40;
    canvas.width=(right-left)*scale;canvas.height=(front-back)*scale;
    const c=canvas.getContext('2d'),px=x=>(x-left)*scale,pz=z=>(z-back)*scale;
    function rect(color,[x,z,w,d]){
        c.fillStyle=color;c.fillRect(px(x-w/2),pz(z-d/2),w*scale,d*scale);
    }
    c.fillStyle='#e9d1b7';c.fillRect(0,0,canvas.width,canvas.height);
    rect('#dcb7b3',partRectangle('sofa',[0,-.25,3.8,3.2]));
    if(!isLiving())rect('#97968e',[gymMat.x,gymMat.z,gymMat.width,gymMat.length]);
    for(const block of [...roomObstacles(),...roomChairs()])rect('#b39485',block);
    for(const [,cx,cz,w,d] of writingSurfaces())rect('#628e7d',[cx,cz,w,d]);
    c.fillStyle='#573e38';c.font='15px Georgia';c.textAlign='center';
    const labels=isLiving()?[['Window',-3.54,-1.11],['TV',-.74,-3.52],['Stairs',3.27,-1.5],['Sofa',-.74,.74],['Dining',-2.21,2.71],['Kitchen',1.38,3.53]].map(([label,x,z])=>{
        const [cx,,cz]=atPart(label.toLowerCase(),[x,0,z]);
        return [label,cx,cz];
    }):
        [['Gym',gymMat.x,gymMat.z],['Window',0,-3.56],['Desk',2.65,-3.14],['Sofa',-2.65,-2.77],
            isAttic()?['Bed',-2.01,2.24]:['Bed',-2.65,2.2],isAttic()?['Table',0,-.48]:['Ladder',1.62,3.18]];
    for(const [label,x,z] of labels)c.fillText(label,px(x),pz(z));
    for(const item of state.letters||[]){const l=visibleLetter(item);c.fillStyle='#805b58';c.fillRect(px(l.x)-4,pz(l.z)-3,8,6)}
}

function setupPlacement(edit){
    const map=$('placement'), pin=$('placementPin'), status=$('letterStatus');
    const [left,right,back,front]=roomBounds(),width=right-left,depth=front-back;
    let cursor={x:edit.point?.x??0,z:edit.point?.z??0}, pointer=null;
    drawPlaceMap(map);
    function select(x,z){
        cursor={x:clamp(x,left+.15,right-.15),z:clamp(z,back+.15,front-.15)};
        let point=letterLocation(cursor.x,cursor.z);
        if(!point||point.name==='Floor'){
            // The sill and desk edges are smaller than a fingertip on a phone.
            let best=point ? 0.15 : 0.30;
            for(const [,cx,cz,w,d] of writingSurfaces()){
                const sx=clamp(cursor.x,cx-w/2+.001,cx+w/2-.001);
                const sz=clamp(cursor.z,cz-d/2+.001,cz+d/2-.001);
                const distance=Math.hypot(cursor.x-sx,cursor.z-sz);
                if(distance<best){point=letterLocation(sx,sz);best=distance}
            }
        }
        const target=point||cursor;
        const occupied=point&&(state.letters||[]).some(item=>{const l=visibleLetter(item);return (!isLiving()||Math.abs(l.y-point.y)<.25)&&Math.hypot(l.x-point.x,l.z-point.z)<.38});
        edit.point=occupied?null:point;
        pin.style.left=(target.x-left)*100/width+'%';
        pin.style.top=(target.z-back)*100/depth+'%';
        pin.classList.toggle('blocked',!edit.point);
        $('sealLetter').disabled=!edit.point;
        const message=occupied?'Another letter is here.':point?'Place on '+point.name.toLowerCase():'Choose the floor or a green surface.';
        if(status.textContent!==message)status.textContent=message;
    }
    function follow(event){
        const rect=map.getBoundingClientRect();
        select((event.clientX-rect.left)*width/rect.width+left,(event.clientY-rect.top)*depth/rect.height+back);
    }
    map.onpointerdown=e=>{
        if(edit.busy||pointer!==null||e.button!==0)return;
        pointer=e.pointerId;map.setPointerCapture(pointer);map.focus({preventScroll:true});follow(e);
    };
    map.onpointermove=e=>{if(!edit.busy&&e.pointerId===pointer)follow(e)};
    map.onpointerup=e=>{
        if(e.pointerId!==pointer)return;
        if(!edit.busy)follow(e);
        pointer=null;
    };
    map.onlostpointercapture=map.onpointercancel=()=>{pointer=null};
    map.onkeydown=e=>{
        const delta={ArrowUp:[0,-.12],ArrowDown:[0,.12],ArrowLeft:[-.12,0],ArrowRight:[.12,0]}[e.key];
        if(!delta||edit.busy)return;
        e.preventDefault();e.stopPropagation();select(cursor.x+delta[0],cursor.z+delta[1]);
    };
    select(cursor.x,cursor.z);
}

let delivery=null, letterFlow=null;
const sameLetter=(a,b)=>a?.id===b?.id && a?.sender===b?.sender;
function holdingLetter(item){return delivery?.held && sameLetter(item,delivery.item)}
function letterButtons(){
    return '<div class="divider"></div><button id="writeLetter" class="wide">Write a letter</button>'+
        (state.letters||[]).map((l,i)=>'<button class="wide" data-letter="'+i+'">✉ Letter from '+esc(state.avatars[l.sender].name)+' · '+esc(letterSpot(l))+' · '+esc(new Date(l.created).toLocaleDateString())+'</button>').join('');
}
function wireLetterButtons(el){
    const write=el.querySelector('#writeLetter');
    if(write)write.onclick=composeLetter;
    el.querySelectorAll('[data-letter]').forEach(button=>button.onclick=()=>collectLetter(state.letters[Number(button.dataset.letter)]));
}
function openPaper(title,html,footer){
    const dialog=$('postbox');keys.clear();drag=null;panel='';renderPanel();
    $('letterFooter').hidden=false;$('paperTitle').textContent=title;$('letterPage').innerHTML=html;$('letterFooter').innerHTML=footer;
    if(!dialog.open)dialog.showModal();$('letterPage').scrollTop=0;
}
function roomForLetters(){return sync?sync.code+(state.visit?'/'+state.visit:''):'demo'}
async function letterAPI(action,data,room){
    if(room!==roomForLetters())throw Error('Room changed. Open the letter again.');
    const response=await fetch('/api/letter-'+action,{method:'POST',headers:{'Content-Type':'application/json',...roomHeaders(sync),'X-DW-Room':sync.code},body:JSON.stringify({...data,visit:state.visit||''}),cache:'no-store'});
    const result=await response.json();
    if(!response.ok)throw Error(result.error||'Could not save the letter');
    return result;
}
async function demoText(id,value){
    const db=await new Promise((resolve,reject)=>{
        const req=indexedDB.open('dw-demo-letters',1);
        req.onupgradeneeded=()=>req.result.createObjectStore('letters');
        req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    });
    try{return await new Promise((resolve,reject)=>{
        const tx=db.transaction('letters',value===undefined?'readonly':'readwrite'),store=tx.objectStore('letters');
        const req=value===undefined?store.get(id):store.put(value,id);
        tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error);
    })}finally{db.close()}
}
function composeLetter(){
    if(cloudMode&&!sync){panel='settings';renderPanel();return toast('Sign in and pair up to leave a letter')}
    const edit={room:roomForLetters(),point:isLiving()?letterLocation(.37,1.85):letterLocation(0,1.35),busy:false};letterFlow=edit;
    openPaper('Leave a letter','<label for="letterText">Your letter</label><textarea id="letterText" placeholder="Dear you,"></textarea><label for="placement">Tap or drag to choose a spot</label><div class="placement-map"><canvas id="placement" tabindex="0" aria-label="Room map. Drag or use the arrow keys. Green areas are writing surfaces." width="320" height="320"></canvas><span id="placementPin" aria-hidden="true"></span></div>','<span id="letterStatus" role="status"></span><button id="sealLetter">Seal &amp; leave</button>');
    setupPlacement(edit);
    $('sealLetter').onclick=async()=>{
        if(edit.busy||!edit.point)return;
        const text=$('letterText').value;
        if(!text.trim())return $('letterStatus').textContent='Write a few words first.';
        edit.busy=true;$('sealLetter').disabled=true;$('letterText').readOnly=true;
        if(edit.text!==text){edit.id=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');edit.text=text}
        try{
            const [x,y,z]=storedPosition(edit.point);
            const meta={id:edit.id,x,y,z};
            let item;
            if(sync){
                const encoder=new TextEncoder(), buffer=new Uint8Array(32768);
                let part=0;
                for(let start=0;start<text.length;part++){
                    // Even a fully JSON-escaped piece fits the 120,000-byte request cap.
                    const segment=text.slice(start,start+19000);
                    let end=start+encoder.encodeInto(segment,buffer).read;
                    if(end<text.length && /[\uD800-\uDBFF]/.test(text[end-1]))end--;
                    $('letterStatus').textContent='Sealing… '+Math.floor(start/text.length*100)+'%';
                    await letterAPI('part',{id:meta.id,part,body:text.slice(start,end)},edit.room);start=end;
                }
                item=await letterAPI('place',{...meta,part:part-1},edit.room);
            }else{
                await demoText(meta.id,text);item={...meta,sender:me,created:Date.now(),parts:1};
            }
            if(roomForLetters()!==edit.room)throw Error('Room changed');
            state.letters??=[];if(!state.letters.some(l=>sameLetter(l,item)))state.letters.push(item);
            if(sync)reconcileRoom();persist();edit.busy=false;$('postbox').close();toast('Your sealed letter is in the room');
        }catch(error){if($('letterStatus'))$('letterStatus').textContent=error.message||'Could not save. Your draft is still here.'}
        finally{edit.busy=false;if($('sealLetter'))$('sealLetter').disabled=false;if($('letterText'))$('letterText').readOnly=false}
    };
}
function collectLetter(item){
    if(!item||letterFlow?.busy)return;
    item=visibleLetter(item);
    const cell=nearestCell([item.x,0,item.z]);if(!cell)return;
    const point=[gridCoord(cell[0]),0,gridCoord(cell[1])];
    delivery={item,point,slot:me,room:roomForLetters(),elapsed:0,held:false};
    keys.clear();panel='';renderPanel();lookAtActor(me);toast('Walking to the envelope…');
}
function liftEnvelope(){
    const d=delivery;
    if(!d?.held||d.elapsed>=.95)return;
    const t=ease(clamp((d.elapsed-.38)/.57,0,1)),p=actors[me].p;
    const angle=actors[me].heading,scale=actorScale(me);
    envelopeMesh(lerp(d.item.x,p[0]+.19*scale*Math.sin(angle),t),
        lerp(d.item.y,p[1]+.767*scale,t),lerp(d.item.z,p[2]+.19*scale*Math.cos(angle),t));
}
function tickLetter(dt){
    const d=delivery;if(!d)return;
    if(d.room!==roomForLetters()||me!==d.slot){delivery=null;if($('postbox').open)$('postbox').close();return}
    if(d.opened)return;
    lookAtActor(me);
    const m=actors[me];
    if(m.goal?.key!=='letter'+d.item.id||m.stage!=='settled')return;
    if(!d.framed){
        const p=m.p;
        // Find a clear sightline on the walkable side of the writing surface.
        for(const turn of [0,.6,-.6,1.3,-1.3,2.2,-2.2,Math.PI]){
            const a=Math.atan2(cam[0]-p[0],cam[2]-p[2])+turn;
            const q=[p[0]+1.65*Math.sin(a),1.25,p[2]+1.65*Math.cos(a)];
            if(clearFloor(q[0],q[2]) && directClear(p,q)){d.camera=q;break}
        }
        d.framed=true;
    }
    if(d.camera){for(let i=0;i<3;i++)cam[i]=lerp(cam[i],d.camera[i],Math.min(1,dt*4));lookAtActor(me)}
    d.elapsed+=dt;d.held=d.elapsed>.38;
    if(d.elapsed>1.42){d.opened=true;readLetter(d)}
}
async function readLetter(d){
    openPaper('From '+state.avatars[d.item.sender].name,'<article id="letterBody" tabindex="0"></article>','<span id="letterStatus" role="status">Unfolding…</span>');
    const body=$('letterBody');
    try{
        for(let part=0;part<d.item.parts;part++){
            const text=d.room==='demo'?await demoText(d.item.id):(await letterAPI('read',{id:d.item.id,sender:d.item.sender,part},d.room)).body;
            if(delivery!==d||!body.isConnected)return;
            if(typeof text!=='string')throw Error('Letter text unavailable');
            body.append(document.createTextNode(text));
        }
        $('letterFooter').hidden=true;body.focus({preventScroll:true});
    }catch(error){if(delivery===d)$('letterStatus').textContent=error.message}
}
function setupPostbox(){
    const dlg=$('postbox');
    $('paperClose').onclick=()=>{if(!letterFlow?.busy)dlg.close()};
    let down=null;
    canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
    canvas.addEventListener('pointerup',e=>{
        if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||dlg.open||panel||delivery)return;
        const rect=canvas.getBoundingClientRect();let best=24,selected=null;
        for(const item of state.letters||[]){
            const {x,y,z}=visibleLetter(item);
            const screen=project([x,y+.04,z]);
            if(!screen)continue;
            const distance=Math.hypot(screen[0]-e.clientX+rect.left,screen[1]-e.clientY+rect.top);
            if(distance<best){best=distance;selected=item}
        }
        if(selected)collectLetter(selected);
    });
    dlg.oncancel=e=>{if(letterFlow?.busy)e.preventDefault()};
    dlg.onclose=()=>{delivery=null;letterFlow=null;$('letterPage').replaceChildren();$('letterFooter').replaceChildren();keys.clear();panel=cloudMode&&!sync?'settings':'gifts';renderPanel()};
}
