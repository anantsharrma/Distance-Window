// Routes and physical treads share one set of rise/run dimensions.
const stair={x:3.27,front:.48,run:.308,rise:.187,steps:10,corner:-3.24};
const hatch={x:1.62,z:3.30,width:1.02,depth:1.06};
function stairPosition(step){
    const {x,front,run,rise,steps,corner}=stair;
    if(step<=steps)return [x,step*rise,front-(step-.5)*run];
    if(step<=steps+2)return [x,steps*rise,lerp(front-(steps-.5)*run,corner,(step-steps)*.5)];
    const turn=step-steps-2;
    return [x-turn*.345,(steps+turn)*rise,corner];
}
function livingStairs(d){
    const oak='#bd8050',edge='#e3b77c',rail='#89533f',post='#754839',paint='#e4c2a3';
    const {x,front,run,rise,steps,corner}=stair;
    for(let i=1;i<=steps;i++){
        const [,y,z]=stairPosition(i);
        box(x,y/2-.02,z,1.15,y-.04,run+.003,paint);
        roundBox(x,y-.026,z,1.226,.054,run+.037,.019,oak,2);
        box(x,y-.043,z+run/2+.022,1.18,.029,.015,edge);
        box(x-.548,y+.374,z,.048,.77,.05,post);
        if(i%2===1)box(x-.583,y+.14,z,.028,.099,.09,'#ffdaa0');
    }
    const y=steps*rise;
    box(x,y*.5,corner,1.16,y,1.29,paint);
    box(x,y-.019,corner,1.18,.044,1.29,oak);
    for(let i=13;i<=15;i++){
        const [xx,yy,zz]=stairPosition(i);
        box(xx,yy-.14,zz,.349,.225,1.16,paint);
        box(xx,yy-.023,zz,.37,.047,1.18,oak);
    }
    const base=[x-.548,.87,front+.04],end=[x-.548,y+.861,front-steps*run];
    atticBeam(base,end,.091,.109,rail);
    atticBeam([x+.54,.87,front+.04],[x+.54,y+.861,end[2]],.077,.069,rail);
    atticBeam([x-.55,y+.86,end[2]],[2.06,y+1.41,end[2]],.084,.09,rail);
    for(const [xx,yy,z] of [base,end,[2.12,y+1.41,end[2]]]){
        box(xx,yy-.48,z,.122,1.08,.12,rail);
        ellipsoid(xx,yy+.088,z,.097,.105,.097,edge,12,6);
    }
    // Wrap the turn behind a short partition. The next floor is never drawn here.
    box(2.11,1.44,corner,.115,2.88,1.32,paint);
    box(2.11,3.61,corner,.112,1.49,1.32,'#70504b');
    if(d.fairyLights!=='None')for(let i=0;i<16;i++){
        const point=j=>[base[0]-.068,lerp(base[1],end[1],j/15)-.10-.086*Math.sin(j*Math.PI/5)**2,lerp(base[2],end[2],j/15)];
        const pt=point(i);
        if(i)atticBeam(point(i-1),pt,.011,.012,rail);
        atticBulb(...pt,fairyPalette(d.fairyLights)[i%2],'stairs');
    }
    // Cupboard panels tucked under the upper run.
    for(let i=0;i<4;i++){
        const z=-1.62-i*.5,h=.85+i*.21;
        roundBox(2.677,h/2+.048,z,.06,h,.475,.024,oak,2);
        box(2.637,h/2+.048,z,.026,h-.12,.36,'#ad7353');
        ellipsoid(2.602,h-.09,z+.099,.042,.042,.042,edge,8,5);
    }
}
function bedroomLadder(){
    box(hatch.x+.65,2.65,3.86,.17,.35,.11,'#875e49');
    ellipsoid(hatch.x+.65,2.65,3.76,.116,.148,.112,'#ffdfaa');
    for(const k of [-1,1]){
        atticBeam([hatch.x+k*.377,.016,2.94],[hatch.x+k*.377,3.47,3.56],.083,.078,'#91593f');
        for(let j=1;j<=14;j++)ellipsoid(hatch.x+k*.377,j*.234,2.894+j*.042,.017,.018,.014,'#efbb76',7,4);
    }
    for(let j=1;j<=14;j++)roundBox(hatch.x,j*.234,2.94+j*.042,.756,.056,.13,.018,'#d09c61',3);
}
function hatchFrame(){
    const {x,z,width:w,depth:d}=hatch,y=isAttic()?.037:3.432;
    for(const side of [-1,1]){
        box(x+side*(w/2+.045),y,z,.097,.069,d+.19,'#7b503c');
        box(x,y,z+side*(d/2+.045),w,.069,.094,'#976240');
    }
    box(x,isAttic()?.009:3.465,z,w,.014,d,'#261f30');
}
// The hatch swings inward on a brass hinge. Rebuild just this little panel
// while travelling, without re-uploading the room or opening another scene.
function drawHatch(){
    if(isLiving())return;
    const {x,z,width:w,depth:d}=hatch,first=verts.length;
    const y=isAttic()?.053:3.409,sign=isAttic()?1:-1;
    for(let i=0;i<6;i++)box(x+(i-2.5)*w/6,y,z,w/6-.006,.045,d-.014,i%2?'#ad7758':'#bb865b');
    for(const side of [-1,1]){
        box(x,y+sign*.029,z+side*.343,w-.05,.027,.069,'#845337');
        box(x+w/2-.073,y+sign*.05,z+side*.343,.133,.02,.084,'#d9a660');
    }
    box(x-.35,y+sign*.066,z,.045,.064,.206,'#6d4b3d');
    const angle=(travel?.open||0)*1.51*sign;
    for(let i=first;i<verts.length;i+=6){
        const dx=verts[i]-x-w/2,dy=verts[i+1]-y;
        verts[i]=x+w/2+dx*Math.cos(angle)+dy*Math.sin(angle);
        verts[i+1]=y-dx*Math.sin(angle)+dy*Math.cos(angle);
    }
}
function beanBag(){
    // Shaped gores and piping with a low, scooped seat.
    const profile=[[.05,.38,0],[.11,.53,0],[.29,.57,0],[.455,.505,.03],[.55,.42,.10],[.53,.30,.10],[.495,.17,.04],[.486,0,0]];
    const count=48;
    function point(i,j){
        const [y,r,offset]=profile[j],a=i*Math.PI*2/count;
        const radius=r*(1+.022*Math.cos(8*a));
        return [2.77+radius*Math.cos(a),y+Math.max(0,Math.sin(a))**2*r*offset*8,2.27+radius*Math.sin(a)+offset];
    }
    for(let i=0;i<count;i++)for(let j=0;j<profile.length-1;j++){
        const a=point(i,j),b=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j);
        face(a,b,c,d,'#c78a8e',.87+.12*Math.sin(i*Math.PI/3)+.025*j);
        if(i%6===0)atticBeam(a,b,.013,.013,'#e4b8a8');
    }
}
