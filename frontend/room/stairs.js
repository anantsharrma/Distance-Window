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
        box(x,y-.026,z,1.226,.054,run+.037,oak);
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
        ellipsoid(xx,yy+.088,z,.097,.105,.097,edge,8,4);
    }
    // A return behind the final treads conceals the change of floors.
    box(2.11,1.44,corner,.115,2.88,1.32,paint);
    box(2.11,3.18,corner,.112,.60,1.32,paint);
    box(2.18,3.477,corner,.14,.074,1.36,oak);
    if(d.fairyLights!=='None')for(let i=0;i<16;i++){
        const point=j=>[base[0]-.068,lerp(base[1],end[1],j/15)-.10-.086*Math.sin(j*Math.PI/5)**2,lerp(base[2],end[2],j/15)];
        const pt=point(i);
        if(i)atticBeam(point(i-1),pt,.011,.012,rail);
        atticBulb(...pt,fairyPalette(d.fairyLights)[i%2],'stairs');
    }
    // Cupboard panels tucked under the upper run.
    for(let i=0;i<4;i++){
        const z=-1.62-i*.5,h=.85+i*.21;
        box(2.677,h/2+.048,z,.06,h,.475,oak);
        box(2.637,h/2+.048,z,.026,h-.12,.36,'#ad7353');
        ellipsoid(2.602,h-.09,z+.099,.042,.042,.042,edge,6,3);
    }
}
// Shallow stage set above the landing. All faces go in the living room's
// existing static buffer. No texture, second scene, or archived room state.
function stairwellView(d){
    const oak='#975f48',trim='#dfaf78',cream='#ffe0ae',wall=decorDefaults.wallColor;
    const panel=(x,y,z,w,h,color,shade=1)=>{
        face([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],color,shade);
    };
    const disc=(x,y,z,w,h,color)=>{
        const pt=a=>[x+w*Math.cos(a),y+h*Math.sin(a),z];
        for(let j=0;j<12;j++)face([x,y,z],pt(j*Math.PI/6),pt((j+1)*Math.PI/6),[x,y,z],color,1);
    };
    // A raised well and shallow reveal framed in oak, open toward the stairs.
    box(3.02,5.89,-3.04,1.96,.11,4.68,d.ceilingColor);
    box(3.02,3.469,-.705,1.958,.09,.145,trim);
    for(const side of [-1,1]){
        const x=3.02+side*.956;
        box(x,4.67,-3.04,.093,2.44,4.68,d.wallColor);
        box(x-side*.053,4.66,-3.97,.118,2.42,.159,oak);
        box(x-side*.042,3.56,-2.34,.11,.14,3.24,trim);
    }
    box(3.02,4.67,-.74,1.94,2.44,.093,d.wallColor);
    box(3.02,3.476,-4.64,1.96,.11,1.48,oak);
    box(3.02,3.535,-3.94,1.94,.099,.175,trim);
    box(3.02,5.745,-3.94,1.94,.196,.175,oak);
    panel(3.02,4.67,-5.32,1.93,2.42,wall,[.55,.71,.94,.74]);

    // A slim lintel and a short run of wainscoting below the bedroom floor.
    box(3.02,3.437,-3.91,1.91,.049,.11,oak);
    for(let i=0;i<7;i++)panel(2.29+i*.247,2.619,-3.921,.028,1.568,trim,.78);
    panel(3.09,2.045,-3.913,1.68,.094,oak,.78);

    // The bedroom's divided window, drapes and layered mountain silhouettes.
    panel(3.03,5.02,-5.29,1.51,1.21,oak);
    panel(3.03,5.02,-5.28,1.42,1.12,'#a7bcee',[1.34,1.34,.55,.55]);
    disc(3.28,5.31,-5.265,.112,.112,'#fff4be');
    for(let j=0;j<2;j++){
        const point=i=>[2.32+i*.142,4.89-j*.14+.104*Math.sin(i*2.2+j),-5.25+j*.012];
        for(let i=0;i<10;i++){
            const a=point(i),b=point(i+1);
            face([a[0],4.46,a[2]],[b[0],4.46,b[2]],b,a,j?'#5d6089':'#948cba',1);
        }
    }
    panel(3.03,5.02,-5.218,.049,1.12,cream);
    panel(3.03,4.997,-5.216,1.42,.047,cream);
    for(const k of [-1,1])for(let j=0;j<5;j++){
        const x=3.03+k*(.46+j*.062),z=-5.19+.031*(j%2);
        const fold=[[x+k*.13,4.4,z],[x+k*.20,4.4,z],[x+k*.069,5.62,z],[x,5.62,z]];
        face(...(k<0?fold.reverse():fold),'#b6d4bf',j%2?.83:1.06);
    }
    // Layered headboard, pillows and the ochre quilt seen from its foot.
    box(2.78,4.113,-5.08,1.19,1.12,.114,'#835878');
    box(2.78,3.709,-4.59,1.178,.354,1.06,oak);
    box(2.78,3.963,-4.59,1.163,.152,1.072,'#f6d9c3');
    for(const x of [2.51,3.05])
        roundBox(x,4.319,-4.609,.529,.465,.261,.125,'#fff0d9',3);
    // A little heart cushion in front of the pillows.
    const heart=i=>{
        const t=i*Math.PI/12;
        return [2.78+.162*Math.sin(t)**3,4.343+.011*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)),-4.407];
    };
    for(let j=0;j<24;j++){
        const center=[2.78,4.339,-4.345];
        face(center,heart(j+1),heart(j),center,'#da7984',[1.14,.89,.92,1.14]);
    }
    box(2.78,4.023,-4.392,1.204,.164,.803,'#d7a767');
    box(2.78,4.119,-4.321,1.2,.081,.153,'#ffe6c3');
    panel(2.78,3.816,-4.053,1.11,.039,trim);
    panel(2.78,3.628,-4.053,1.11,.025,'#784435');
    for(let i=0;i<4;i++)panel(2.34+i*.29,4.024,-3.988,.026,.15,'#f7cd93');
    // Bedside lamp and two small books. Use the existing stair light circuit.
    box(3.649,3.77,-4.65,.404,.48,.458,'#ad7453');
    box(3.649,4.019,-4.65,.451,.054,.483,trim);
    box(3.649,4.19,-4.65,.046,.29,.046,oak);
    for(let j=0;j<8;j++){
        const rim=(i,r,y)=>[3.649+r*Math.cos(i*Math.PI/4),y,-4.65+r*Math.sin(i*Math.PI/4)];
        face(rim(j,.182,4.214),rim(j+1,.182,4.214),rim(j+1,.114,4.46),rim(j,.114,4.46),cream,.93+.07*Math.sin(j));
    }
    // A closed underside keeps the shade solid from the bottom step.
    for(let j=0;j<8;j++){
        const pt=i=>[3.649+.182*Math.cos(i*Math.PI/4),4.214,-4.65+.182*Math.sin(i*Math.PI/4)];
        const mid=[3.649,4.214,-4.65];
        face(mid,pt(j),pt(j+1),mid,'#ffcc80',1);
    }
    disc(3.65,3.878,-4.414,.027,.027,cream);
    for(const [i,color] of ['#be8295','#a3ad85'].entries())
        box(3.59+i*.041,4.07+i*.048,-4.484,.216,.047,.12,color);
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
