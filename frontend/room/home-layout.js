const livingFrames=[
    {id:'sofa',name:'Dining nook · large',wall:'rear',x:-2.87,y:2.12,w:.78,h:.86},
    {id:'little',name:'Dining nook · small',wall:'rear',x:-1.98,y:2.55,w:.54,h:.50},
    {id:'desk',name:'Dining nook · portrait',wall:'rear',x:-1.93,y:1.80,w:.50,h:.56},
    ...Array.from({length:3},(_,i)=>({id:'gallery'+(i+1),name:'Staircase · frame '+(i+1),wall:'right',z:-.16-i*.91,y:1.93+i*.47,w:.56,h:.62}))
];
const livingStickers=[
    {id:'accent',name:'Kitchen',x:7.48,y:2.93,w:.67,h:.67},
    {id:'bed',name:'Gallery wall',wall:'rear',x:-.92,y:2.15,w:.74,h:.74},
    {id:'cabinet',name:'By the window',wall:'left',z:2.21,y:2.33,w:.98,h:.98},
    {id:'door',name:'Above the lamp',x:-2.97,y:2.46,w:.72,h:.72}
];
const wingFrames=livingFrames.map(f=>f.wall==='rear'?{...f,x:f.x+8.67}:f);
const nookFrames=livingFrames.map(f=>f.wall==='rear'?{...f,name:f.name.replace('Dining nook','Gallery')}:f);
const wingStickers=livingStickers.map(f=>f.id==='bed'?{...f,x:f.x+8.67}:f);
const nookStickers=livingStickers.map(f=>f.id==='accent'?{...f,x:.95,plane:-6.77}:
    f.id==='door'?{...f,wall:'rear',x:-3.54,y:1.93}:f);
function floorFrames(){return !isLiving()?photoFrames:windowNook()?nookFrames:wingFrames}
function floorStickers(){return !isLiving()?stickerSlots:windowNook()?nookStickers:wingStickers}
function livingGallery(){
    for(const f of floorFrames()){
        const rear=f.wall==='rear',w=f.w,h=f.h;
        const layer=(depth,width,height,color,dy=0)=>{
            if(rear)box(f.x,f.y+dy,3.89-depth,width,height,.036,color);
            else box(3.89-depth,f.y+dy,f.z,.036,height,width,color);
        };
        layer(0,w+.17,h+.17,'#965e46');
        layer(.028,w+.095,h+.095,'#f2debc');
        if(!state.photos?.[f.id]){
            const dusk=f.id==='little'||f.id==='gallery2';
            layer(.05,w,h,dusk?'#685986':f.id==='desk'||f.id==='gallery3'?'#d09972':'#a78ba2');
            for(let j=0;j<3;j++)layer(.07+j*.02,w,h*(.43-j*.10),(dusk?['#9092bb','#716185','#423f67']:['#dca680','#86677e','#664962'])[j],-h*(.285+j*.05));
            if(rear)ellipsoid(f.x+.085,f.y+.12,3.81,.085,.085,.012,'#ffe2a2');
            else ellipsoid(3.81,f.y+.12,f.z+.085,.012,.085,.085,'#ffe2a2');
        }
    }
}
function roomChairs(){return isLiving()?livingPlan().chairs:activePair()==='Make out on the desk'?[]:chairObstacles}
function livingGoal(avatar,slot,kind,key){
    const activity=current(avatar),side=slot?1:-1;
    if(kind==='Sit together'||kind==='Sit on sofa together'||(!kind&&['Resting','Sleeping'].includes(activity))){
        const x=-.74+side*.40;
        return {key,mode:'sit',anim:kind?'sit':'rest',lounge:true,heading:Math.PI,
            approach:[x,0,-.116],end:[x,.765-.151*actorScale(slot),.355]};
    }
    if(kind){
        const grip=['Hug','Kiss','Hold hands'].includes(kind);
        const point=pairDestination(kind,slot);
        const approach=kind==='Hold hands'?.42:grip?.62:.54;
        return {key,anim:pairGestures[kind]||'sit',mode:'pair',
            approach:[1.60+side*approach,0,1.07],end:[1.60+point[0],0,point[2]+.13],
            heading:grip?-side*Math.PI/2:0};
    }
    const roam=activity==='Walking',point=roam?livingPath()[slot?3:0]:[1.55,0,slot?.71:-.68];
    return {key,anim:activities[activity]?.anim||'idle',mode:roam?'roam':'stand',approach:point,end:point,heading:0};
}
