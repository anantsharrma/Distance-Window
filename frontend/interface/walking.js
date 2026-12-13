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
