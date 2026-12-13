// Rigid transforms for the furniture groups. Keep existing surface coordinates
// independent of the selected layout so switching doesn't rewrite saved letters.
function windowNook(){return isLiving()&&state.decor?.livingLayout==='Window nook'}
const fixedPart=[0,0,0];
const wingParts={kitchen:[7.58,0,2],fridge:[5.35,.09,1],dining:[8.67,-.52,0],coffee:[8.07,-.44,2]};
const nookParts={kitchen:[-.52,-3,2],fridge:[-2.61,-2.91,1],dining:[2.76,-6.05,0],
    coffee:[5.21,-4.44,2],sofa:[-2.07,-.08,-1],tv:[-1.47,-.08,-1],books:[0,.89,-1],lamp:[-.24,6.68,0],side:[-.27,.2,0]};
function surfacePart(name){
    return {'Coffee table':'sofa',Counter:'kitchen','TV console':'tv',Windowsill:'sill'}[name];
}
function partPose(part){return (windowNook()?nookParts:wingParts)[part]||fixedPart}
function atPart(part,[x,y,z],inverse=false){
    if(part==='sill'&&windowNook())y=inverse?.51:1.43;
    let [dx,dz,turn]=partPose(part);
    if(inverse){x-=dx;z-=dz;turn=-turn;dx=dz=0}
    if(turn===1)return [dx+z,y,dz-x];
    if(turn===-1)return [dx-z,y,dz+x];
    return Math.abs(turn)===2?[dx-x,y,dz-z]:[dx+x,y,dz+z];
}
function partMesh(part,build){
    const first=verts.length,bulbs=atticBulbs.length;
    build();
    const pose=partPose(part);
    if(pose===fixedPart)return;
    const [dx,dz,turn]=pose;
    for(let j=first;j<verts.length;j+=6){
        const x=verts[j],z=verts[j+2];
        verts[j]=dx+(turn===1?z:turn===-1?-z:turn===2?-x:x);
        verts[j+2]=dz+(turn===1?-x:turn===-1?x:turn===2?-z:z);
    }
    for(let j=bulbs;j<atticBulbs.length;j++)atticBulbs[j].point=atPart(part,atticBulbs[j].point);
}
function partQuad(part,vertices){return vertices.map(v=>[...atPart(part,v),v[3],v[4]])}
function partRectangle(part,[x,z,w,d]){
    const [cx,,cz]=atPart(part,[x,0,z]);
    return Math.abs(partPose(part)[2])===1?[cx,cz,d,w]:[cx,cz,w,d];
}
function partGoal(part,goal){
    return {...goal,heading:goal.heading+partPose(part)[2]*Math.PI/2,
        approach:atPart(part,goal.approach),end:atPart(part,goal.end)};
}
function livingDestination(avatar,slot,kind,key,activity){
    const goal=sharedHomeGoal(activity,slot,kind,key)||livingGoal(avatar,slot,kind,key);
    if(['Cook together','Cook & chat','Make out on the kitchen counter'].includes(kind)||(!kind&&activity==='Cooking'))return partGoal('kitchen',goal);
    if(goal.dining)return partGoal('dining',goal);
    if(goal.lounge)return partGoal('sofa',goal);
    if(!windowNook())return goal;
    if(kind==='Make out by the window'){
        const side=slot?1:-1;
        return {...goal,approach:[-2.05,0,1.37+side*.51],end:[goal.end[0]+.93,0,goal.end[2]+2.49]};
    }
    if(goal.mode==='roam')return goal;
    const shift=v=>[v[0]-.98,v[1],v[2]+.65];
    return {...goal,approach:shift(goal.approach),end:shift(goal.end)};
}
const kitchenWingWalk=[[1.63,0,.67],[1.38,0,-2.18],[-1.77,0,-2.08],[-2.75,0,-.47],[1.54,0,2.36],[5,0,2],[5.66,0,-1.79]];
const windowNookWalk=[[.37,0,1.62],[.32,0,-1.25],[-1,0,-2.12],[-.66,0,-4.72],[-2.73,0,-5.07],[.55,0,2.51]];
function livingPath(){return windowNook()?windowNookWalk:kitchenWingWalk}
function livingBounds(){return windowNook()?[-4,4,-7,4]:[-4,9,-4,4]}
function roomBounds(){return isLiving()?livingBounds():[-4,4,-4,4]}
const livingPlans=new Map();
function livingPlan(){
    const nook=windowNook();
    if(livingPlans.has(nook))return livingPlans.get(nook);
    const blocks=[
        partRectangle('sofa',[-.74,.74,2.95,1.19]),partRectangle('sofa',[-.74,-.94,1.68,.88]),
        partRectangle('tv',[-.74,-3.55,3.46,.67]),partRectangle('books',[1.65,-3.57,1.15,.73]),
        partRectangle('lamp',[-3.02,-3.33,.69,.69]),partRectangle('side',[-2.62,.84,.60,.65]),
        [-3.62,-1.05,.57,4.1],[3.28,-1.72,1.35,4.5],[2.29,-3.27,.77,1.38],
        partRectangle('dining',[-2.21,2.71,1.30,1.27]),partRectangle('kitchen',[1.54,3.54,3.33,.86]),
        partRectangle('fridge',[3.5,2.88,.96,1.18]),partRectangle('coffee',[3.52,1.71,.82,1.14])
    ];
    if(nook)blocks.push([2.48,-2.94,.16,8.12],[3.27,-5.5,1.58,3],[-2.82,-3.33,2.33,.74],[-2.82,-2.74,1.49,.47]);
    else blocks.push([4,-1.43,.16,5.14],[4,3.78,.16,.44],[7.92,-.48,2.15,.77],[7.85,.13,1.47,.47]);
    blocks.push([nook?-.22:-.48,3.69,2.36,.52]);
    const chairs=diningChairs.map(r=>partRectangle('dining',r));
    const fixtures=livingFixtures.map((f,i)=>({...f,point:atPart(['dining','lamp','side'][i],f.point)}));
    fixtures.push({key:'main',point:[0,3.10,.41],radius:.35,color:'#ffdda3'},
        {key:'gallery',point:[nook?.64:.38,1.35,3.69],radius:.23,color:'#ffd79a'});
    for(let j=0;j<5;j++){
        fixtures.push({key:'kitchen',point:atPart('kitchen',[.33+j*.59,1.762,3.57]),radius:.068,color:'#ffe8bd'});
        const [,y,z]=stairPosition(1+j*2);
        fixtures.push({key:'steps',point:[2.68,y+.14,z],radius:.058,color:'#ffbc76'});
    }
    const plan={blocks,chairs,fixtures};
    livingPlans.set(nook,plan);return plan;
}
function livingCameras(){
    const nook=windowNook();
    return [
        ['TV & sofa',...(nook?[[.3,1.81,2.87],[-.59,1.17,-.83]]:[[1.42,1.8,1.5],[-.84,1.4,-2]])],
        ['Kitchen',...(nook?[[-.91,1.86,-2.08],[-1.28,1.53,-6.4]]:[[6.18,1.94,.42],[6.55,1.4,-3.6]])],
        ['Dining nook',...diningView()],
        ['Staircase',...(nook?[[2.95,1.72,2.53],[3.22,1.42,-1.3]]:[[.71,1.6,1.76],[3.07,1.52,-1.35]])],
        ['Mountain view',...(nook?[[.46,1.61,-.69],[-3.98,1.63,-1.03]]:[[-.32,1.58,-1.05],[-3.98,1.73,-1.03]])]
    ];
}
function diningView(){
    const [x,,z]=atPart('dining',[-2.21,0,2.71]);
    return [[x,1.96,z+(windowNook()?1:-1)*(canvas.clientWidth<canvas.clientHeight?2.98:1.98)],[x,1.06,z]];
}
function layoutControls(){
    if(!isLiving())return '';
    const choices=[
        ['Kitchen wing','kitchen-wing','Open stairs and a separate kitchen on the right'],
        ['Window nook','window-nook','Sofa by the window and TV on the stair wall']
    ];
    return `<div class="layout-choice"><h3>Living room layout</h3>
        <p>Changes for both of you. Your decorations, gifts and letters stay with you.</p>
        ${choices.map(([name,preview,detail],i)=>`
            <button data-layout="${name}" aria-pressed="${windowNook()===Boolean(i)}">
                <img src="previews/${preview}.jpg" alt="" width="368" height="220">
                <b>${name}</b><small>${detail}</small>
            </button>`).join('')}
    </div>`;
}
function changedLayout(){
    outsideKey='';decorKey='';delivery=null;
    resetActors('apartment');resetView();
    if(letterFlow?.point!==undefined&&!letterFlow.busy&&$('placement')){
        letterFlow.point=letterLocation(.37,1.85);setupPlacement(letterFlow);
    }
    if(panel)renderPanel();
    toast(windowNook()?'Window nook':'Kitchen wing');
}

function viewWallArt(f){
    const p=wallPoint(f);
    if(isLiving()){
        cameraVelocity=[0,0];
        cam=f.wall==='right'?[windowNook()?2.68:1.38,p[1]-.09,p[2]+.4]:
            f.wall==='rear'?[p[0],1.84,1.62]:f.wall==='left'?[-1.52,1.85,p[2]]:[p[0],1.94,p[2]+2.06];
    }
    lookAtPoint(p);
}
