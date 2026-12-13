function writingSurfaces(){
    if(isLiving())return [
        ['Windowsill',-3.71,-1.87,.11,.43,.51],['Coffee table',-.97,-.72,.35,.16,.61],
        ['Counter',1.50,3.34,.55,.32,1.01],['TV console',-.71,-3.34,1.41,.12,.70]
    ];
    return [
        ['Windowsill',.98,-3.73,.82,.19,1.07],...(isAttic()?[['Coffee table',-.15,-.22,.53,.16,.75]]:[]),
        ['Desk',3.18,-2.80,.47,.17,.96],isAttic()?['Bed',-2.01,2.24,1.26,1.32,.82]:['Bed',-2.62,1.8,1.32,1.26,.82],
        ['Cabinet',-3.54,.36,.40,.37,1.20]
    ];
}
function letterLocation(x,z){
    if(Math.abs(x)>3.85||Math.abs(z)>3.85)return null;
    if(!isLiving()&&Math.abs(x-hatch.x)<.64&&z>2.65)return null;
    // Free writing surfaces, clear of laptops, mugs and pillows.
    for(const [name,cx,cz,w,d,y] of writingSurfaces())if(Math.abs(x-cx)<=w/2&&Math.abs(z-cz)<=d/2)return {x,y,z,name};
    if(clearFloor(x,z,.19)){
        const rug=Math.abs(x)<2 && Math.abs(z+.25)<1.75;
        return {x,y: rug ? .084 : matHeight(x,z)+.012,z,name:'Floor'};
    }
    return null;
}
// Keep earlier floor letters reachable without changing their saved coordinates.
function visibleLetter(item){
    if(isLiving())return item;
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
    const c=canvas.getContext('2d'),n=canvas.width,scale=n/8,px=v=>(v+4)*scale;
    c.fillStyle='#e9d1b7';c.fillRect(0,0,n,n);
    c.fillStyle='#dcb7b3';c.fillRect(px(-1.9),px(-1.85),3.8*scale,3.2*scale);
    if(!isLiving()){c.fillStyle='#97968e';
    c.fillRect(px(gymMat.x-gymMat.width/2),px(gymMat.z-gymMat.length/2),gymMat.width*scale,gymMat.length*scale)}
    for(const [x,z,w,d] of [...roomObstacles(),...roomChairs()]){
        c.fillStyle='#b39485';c.fillRect(px(x-w/2),px(z-d/2),w*scale,d*scale);
    }
    for(const [,cx,cz,w,d] of writingSurfaces()){
        c.fillStyle='#628e7d';c.fillRect(px(cx-w/2),px(cz-d/2),w*scale,d*scale);
    }
    c.fillStyle='#573e38';c.font='15px Georgia';c.textAlign='center';
    const labels=isLiving()?[['Window',-3.54,-1.11],['TV',-.74,-3.52],['Stairs',3.27,-1.5],['Sofa',-.74,.74],['Dining',-2.21,2.71],['Kitchen',1.38,3.53]]:
        [['Gym',gymMat.x,gymMat.z],['Window',0,-3.56],['Desk',2.65,-3.14],['Sofa',-2.65,-2.77],
            isAttic()?['Bed',-2.01,2.24]:['Bed',-2.65,2.2],isAttic()?['Table',0,-.48]:['Ladder',1.62,3.18]];
    for(const [label,x,z] of labels)c.fillText(label,px(x),px(z));
    for(const item of state.letters||[]){const l=visibleLetter(item);c.fillStyle='#805b58';c.fillRect(px(l.x)-4,px(l.z)-3,8,6)}
}

function setupPlacement(edit){
    const map=$('placement'), pin=$('placementPin'), status=$('letterStatus');
    let cursor={x:edit.point.x,z:edit.point.z}, pointer=null;
    drawPlaceMap(map);
    function select(x,z){
        cursor={x:clamp(x,-3.85,3.85),z:clamp(z,-3.85,3.85)};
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
        const occupied=point&&(state.letters||[]).some(item=>{const l=visibleLetter(item);return Math.hypot(l.x-point.x,l.z-point.z)<.38});
        edit.point=occupied?null:point;
        pin.style.left=(target.x+4)*12.5+'%';
        pin.style.top=(target.z+4)*12.5+'%';
        pin.classList.toggle('blocked',!edit.point);
        $('sealLetter').disabled=!edit.point;
        const message=occupied?'Another letter is here.':point?'Place on '+point.name.toLowerCase():'Choose the floor or a green surface.';
        if(status.textContent!==message)status.textContent=message;
    }
    function follow(event){
        const rect=map.getBoundingClientRect();
        select((event.clientX-rect.left)*8/rect.width-4,(event.clientY-rect.top)*8/rect.height-4);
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
