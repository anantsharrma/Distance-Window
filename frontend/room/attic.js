// The ridge runs north–south. The left roof pitch opens directly above the bed.
const ridgeY=5.04, roofPitch=.59;
const roofY=x=>ridgeY-Math.abs(x)*roofPitch;
const skyOpening={left:-3.83,right:-.52,near:.43,far:3.83};
function atticBeam(a,b,width,depth,color){
    const axis=b.map((v,i)=>v-a[i]),length=Math.hypot(...axis);
    const along=axis.map(v=>v/length);
    const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
    const u=cross(along,Math.abs(along[2])>.94?[0,1,0]:[0,0,1]);
    const normal=u.map(v=>v/Math.hypot(...u)),other=cross(along,normal);
    const corner=(p,i,j)=>p.map((v,k)=>v+i*normal[k]*width/2+j*other[k]*depth/2);
    const corners=p=>[corner(p,-1,-1),corner(p,1,-1),corner(p,1,1),corner(p,-1,1)];
    const lo=corners(a),hi=corners(b);
    for(let i=0;i<4;i++){const j=(i+1)%4;face(lo[i],lo[j],hi[j],hi[i],color,[.78,.94,1,.86][i])}
    face(...lo,color,.86);face(...hi,color,.9);
}
function atticRoof(d){
    const {left,right,near,far}=skyOpening;
    const roof=(x,z,offset=0)=>[x,roofY(x)+offset,z];
    function boards(x1,x2,z1,z2){
        const count=Math.ceil((x2-x1)/.27);
        for(let i=0;i<count;i++){
            const a=x1+i*(x2-x1)/count,b=x1+(i+1)*(x2-x1)/count;
            face(roof(a,z1),roof(b,z1),roof(b,z2),roof(a,z2),shadeColor(d.ceilingColor,.88+.1*Math.cos(5*a)),[.86,.97,1,.9]);
            face(roof(a,z1,-.002),roof(a+.009,z1,-.002),roof(a+.009,z2,-.002),roof(a,z2,-.002),'#836044',.78);
        }
    }
    boards(-4,left,-4,4);boards(left,right,-4,near);boards(left,right,far,4);
    boards(right,0,-4,4);boards(0,4,-4,4);
    for(const x of [left,right])atticBeam(roof(x,near,-.04),roof(x,far,-.04),.14,.15,'#81513b');
    for(const z of [near,(far+near)/2,far])atticBeam(roof(left,z,-.055),roof(right,z,-.055),.12,.12,'#b48461');
    for(const z of [-3.87,-1.83,.36,3.87])for(const end of [-3.98,3.98]){
        atticBeam(roof(end,z,-.11),roof(0,z,-.11),.17,.18,'#81543c');
    }
    box(0,ridgeY-.14,0,.24,.25,8,'#76503d');
    const lights=d.fairyLights||'Warm white';
    if(lights!=='None'){
        const palette=fairyPalette(lights);
        const cord=i=>{const x=left+(right-left)*i/19;return roof(x,far-.09,-.22-.065*Math.sin(i*.63)**2)};
        for(let i=0;i<20;i++){
            const p=cord(i);if(i)atticBeam(cord(i-1),p,.013,.013,'#79604b');
            atticBulb(p[0],p[1]-.036,p[2],palette[i%2],'roof');
        }
    }
}
function atticGable(z,cx,cy,r,d){
    const front=z<0?1:-1,beam='#996c4c',glass=z+.065*front;
    // Board ends follow the roofline and the circular aperture.
    const limits=r ? [-4,cx-r,cx+r,4] : [-4,0,4];
    for(let band=0;band<limits.length-1;band++){
        const min=limits[band],max=limits[band+1],steps=r && band===1?48:Math.ceil((max-min)/.24);
        for(let i=0;i<steps;i++){
            const x=min+(max-min)*i/steps,b=min+(max-min)*(i+1)/steps;
            const cut=k=>Math.sqrt(Math.max(0,r*r-(k-cx)**2));
            const c=shadeColor(d.wallColor,.9+.07*Math.sin(Math.floor((x+4)*4)*4));
            const strip=(l,h,ll,hh)=>{
                const points=[[x,l,z],[b,ll,z],[b,hh,z],[x,h,z]];
                if(z>0)points.reverse();
                face(...points,c,z>0?[1,1,.86,.86]:[.86,.86,1,1]);
            };
            if(r && band===1){strip(0,cy-cut(x),0,cy-cut(b));strip(cy+cut(x),roofY(x),cy+cut(b),roofY(b))}
            else strip(0,roofY(x),0,roofY(b));
        }
    }
    if(!r)return;
    const ring=(i,radius)=>[cx+radius*Math.cos(i*Math.PI/32),cy+radius*Math.sin(i*Math.PI/32),glass];
    for(let i=0;i<64;i++)face(ring(i,r+.095),ring(i+1,r+.095),ring(i+1,r-.025),ring(i,r-.025),beam,1);
    box(cx,cy,glass,.083,r*2,.11,beam);box(cx,cy,glass,r*2,.075,.11,beam);

}
function atticGarden(kind,z){
    if(kind==='None')return;
    const rose=kind==='Wild roses',bloom=rose?'#d89b98':'#b8a1d1';
    for(let i=0;i<20;i++){
        const x=-3.66+i*.146,y=roofY(x)-.32-.09*Math.sin(i*.39);
        if(i)atticBeam([x-.146,roofY(x-.146)-.32-.09*Math.sin((i-1)*.39),z],[x,y,z],.023,.023,'#718066');
        for(const k of [-1,1])ellipsoid(x+k*.06,y-.065-.025*k,z+k*.05,.062,.134,.03,i%3?'#8a9c74':'#abb283',8,5,k*.63);
        if(kind!=='Green ivy'&&i%3===0)for(let j=0;j<7;j++){
            const a=j*2.4;ellipsoid(x+.073*Math.cos(a),y-.13-j*.035,z+.055*Math.sin(a),.066-j*.004,.056,.052,bloom,8,5);
        }
    }
}
function atticShell(d){
    atticRoof(d);atticGable(-3.96,0,2.02,.93,d);atticGable(3.96,0,0,0,d);
    for(const side of [-1,1]){
        box(side*4,roofY(4)/2,0,.11,roofY(4),8,d.wallColor);
        for(let i=0;i<=20;i++)box(side*3.938,1.3,-3.96+i*.396,.012,2.60,.015,shadeColor(d.wallColor,.79));
        box(side*3.89,roofY(4)-.07,0,.18,.18,8,'#895f45');
    }
    box(0,1,-3.76,3.55,.12,.46,'#b48662');
    box(0,2.99,-3.70,3.7,.075,.08,'#876247');windowDrapes(d);
    atticGarden(d.loftFlowers||'Wisteria',3.61);
    atticGarden(d.loftFlowers||'Wisteria',-3.70);
}
// The apartment bed is the coordinate system for poses, bedding and saved letters.
// In the attic its long axis follows the skylight mullion toward the west wall.
function bedToWorld([x,y,z]){return isAttic()?[-z-.21,y,x+4.86]:[x,y,z]}
function worldToBed([x,y,z]){return isAttic()?[z-4.86,y,-x-.21]:[x,y,z]}
function atticBed(d){
    const first=verts.length;
    const quilt=atticQuilt(d);
    roundBox(-2.64,.31,2.25,1.83,.36,2.66,.07,'#a57755');
    roundBox(-2.64,.56,2.25,1.72,.28,2.56,.12,'#efdec7');
    roundBox(-2.64,.73,1.94,1.74,.15,1.80,.075,quilt);
    roundBox(-2.64,.80,2.72,1.69,.11,.27,.05,'#ede0c8');
    for(const x of [-3.03,-2.25])roundBox(x,.77,3.16,.71,.21,.51,.10,'#f1e5d1');
    for(const x of [-3.52,-1.76])for(const z of [1.01,3.49]){
        box(x,.46,z,.12,.88,.12,'#996746');ellipsoid(x,.93,z,.089,.095,.089,'#b58761',12,6);
    }
    for(let j=0;j<6;j++)box(-2.64,.808,1.18+j*.265,1.58,.006,.013,mix(quilt,'#fff0d0',.35));
    roundBox(-1.35,.42,3.05,.65,.75,.64,.065,'#a97d5e');
    box(-1.35,.61,2.72,.5,.14,.025,'#bd9874');ellipsoid(-1.35,.62,2.69,.038,.027,.026,'#d7af74');
    for(let j=first;j<verts.length;j+=6){
        const x=verts[j];
        verts[j]=-verts[j+2]-.21;
        verts[j+2]=x+4.86;
    }
    roundBox(-3.83,.81,2.22,.12,.98,1.87,.056,'#895c43');
    roundBox(-3.758,1.00,2.22,.09,.49,1.69,.044,'#c99468');
    const color={'Blush glass':'#efb8b3','Moonstone':'#cfdbef'}[d.lanterns]||'#ffe0a0';
    for(const z of [1.14,3.57]){
        const x=-3.34;
        if(z<2)box(x,.77,z,.40,.09,.40,'#a97d5e');
        box(x,.85,z,.21,.085,.21,'#8d694a');
        ellipsoid(x,1.04,z,.142,.183,.142,color,20,10);
        box(x,1.23,z,.15,.055,.15,'#b58c62');
        for(const k of [-1,1])atticBeam([x+k*.087,.90,z+.075],[x+k*.076,1.18,z+.075],.013,.013,'#a37e52');
        ellipsoid(x,1.225,z,.121,.045,.121,'#9e7b56',16,5);
    }
}

function loftBook(x,y,z,thickness,height,cover){
    box(x,y+height/2,z,.23,height,thickness,cover);
    for(const h of [.14,.76])box(x+.119,y+height*h,z,.008,.016,thickness*.76,'#d9bd94');
}
function bedsideShelves(d){
    const palette=['#65748c','#977486','#ae8e64','#74796b','#8d6d65'];
    for(let row=0;row<2;row++){
        const y=1.44+row*.61;
        box(-3.76,y,2.11,.40,.075,2.15,'#b48e6b');
        for(const z of [1.22,2.95])atticBeam([-3.925,y-.25,z],[-3.60,y-.045,z],.052,.064,'#886d51');
        for(let i=0;i<(row?5:7);i++){const h=.255+.14*(.5+.5*Math.sin(i*7+row));
            loftBook(-3.74,y+.04,1.28+i*.121,.095,h,palette[(row+i)%palette.length]);
        }
        if(row){
            for(let j=0;j<3;j++)box(-3.74,y+.075+j*.079,2.22,.25,.073,.38,palette[4-j]);
            porcelain(-3.72,y+.04,2.80,.091,.163,'#8caaac');
            for(let i=0;i<6;i++){
                const p=[-3.69+.05*Math.sin(i*2.4),y+.32+.07*Math.cos(i),2.80+.105*Math.cos(i*2.4)];
                ribbonStem([-3.72,y+.18,2.80],p,.007,'#87907a');
                ellipsoid(...p,.034,.05,.037,i%2?'#d8a8bb':'#b6adce',8,5);
            }
        }else{
            for(let i=0;i<2;i++){
                const z=2.48+i*.33;
                box(-3.71,y+.21,z,.045,.34,.27,'#99745b');
                box(-3.682,y+.21,z,.012,.27,.21,i?'#bd9f8b':'#83919f');
                ellipsoid(-3.67,y+.25,z+.03,.01,.039,.039,'#e4cd9e',8,5);
            }
        }
    }
    // Lights trace the edge of the glass on the bed side of the loft.
    if(d.fairyLights!=='None')for(let k=0;k<11;k++){
        const z=.57+k*.307,x=-3.76,p=[x,roofY(x)-.13-.055*Math.cos(k*.72),z];
        if(k<10)atticBeam(p,[x,roofY(x)-.13-.055*Math.cos((k+1)*.72),z+.307],.011,.011,'#936e4f');
        atticBulb(x,p[1]-.03,z,fairyPalette(d.fairyLights)[k%2],'shelf');
    }
    // Three pinned prints and tiny brass clips beside the headboard.
    const pin=i=>[-1.51+i*.24,2.76-.09*Math.sin(i*Math.PI/5),3.85];
    for(let i=0;i<5;i++)atticBeam(pin(i),pin(i+1),.011,.011,'#93755c');
    for(const [i,c] of [[0,'#83979a'],[2,'#b78c94'],[4,'#8a83a3']]){
        const [x,y,z]=pin(i);
        box(x,y-.158,z-.015,.243,.296,.015,'#e8d6b7');
        box(x,y-.148,z-.025,.196,.206,.009,c);
        ellipsoid(x+.042,y-.111,z-.033,.027,.027,.005,'#efcf9c',10,5);
        box(x,y-.003,z-.032,.031,.069,.022,'#b19865');
    }
}

function atticTrunk(){
    const x=0,z=-.55;
    roundBox(x,.35,z,1.59,.62,.94,.065,'#a87f60',4);
    roundBox(x,.67,z,1.72,.14,1.04,.055,'#b89774',5);
    for(const end of [-.56,.56]){
        roundBox(end,.35,-.07,.092,.56,.035,.012,'#7b6554',3);
        box(end,.747,z,.09,.014,.99,'#967758');
        roundBox(end,.52,-.043,.118,.11,.023,.014,'#bc9e6c',3);
    }
    box(0,.45,-.065,.29,.10,.032,'#876d58');
}
function atticSettle(d){
    const color=d.sofaColor;
    roundBox(-2.65,.33,-2.81,2.25,.51,1.14,.08,'#9d7858');
    for(let i=0;i<3;i++){
        const x=-3.36+i*.71;
        roundBox(x,.34,-2.225,.64,.23,.035,.023,'#b08e67',3);
        ellipsoid(x,.36,-2.202,.029,.022,.019,'#d5ba87',8,5);
        roundBox(x,.64,-2.78,.73,.23,.93,.105,color,5);
    }
    for(const x of [-3.76,-1.54]){
        box(x,.74,-2.84,.13,.65,1.12,'#a98463');
        roundBox(x,1.075,-2.84,.18,.08,1.15,.036,'#bb9672',4);
    }
    box(-2.65,.99,-3.32,2.27,.66,.13,'#a37f60');
    for(let j=0;j<11;j++)box(-3.59+j*.185,1,-3.239,.024,.51,.024,'#c1a07c');
    sofaPillows(d.pillows||'Classic pair');
}
