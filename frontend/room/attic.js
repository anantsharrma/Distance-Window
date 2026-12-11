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
function atticSky(d){
    const {left,right,near,far}=skyOpening;
    const point=(u,v,offset=.12)=>{
        const x=left+(right-left)*u;
        return [x,roofY(x)+offset,near+(far-near)*v];
    };
    const hash=n=>{const a=Math.sin(n*127.1+71.8)*43758.545;return a-Math.floor(a)};
    const mist=(u,v)=>Math.exp(-Math.pow((v-.22-.48*u+.09*Math.sin(u*7))/.19,2));
    // A band of starlight breaks into cooler dust lanes across the roof glass.
    function noise(x,y){
        const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j;
        const u=f*f*(3-2*f),v=g*g*(3-2*g),at=(a,b)=>hash(a*23+b*317);
        return (1-v)*((1-u)*at(i,j)+u*at(i+1,j))+v*((1-u)*at(i,j+1)+u*at(i+1,j+1));
    }
    function skyVertex(u,v){
        const cloud=.49*noise(u*9,v*10)+.28*noise(u*22,v*25)+.16*noise(u*48,v*51)+.07*noise(u*96,v*99);
        const glow=mist(u,v)*Math.max(0,(cloud-.25)*1.6);
        return [...point(u,v),.045+.062*v+glow*.52,.079+.074*v+glow*.45,.16+.13*v+glow*.57];
    }
    const nx=soft?24:58,nz=soft?20:46;
    let previous=Array.from({length:nz+1},(_,j)=>skyVertex(0,j/nz));
    for(let i=1;i<=nx;i++){
        const next=Array.from({length:nz+1},(_,j)=>skyVertex(i/nx,j/nz));
        for(let j=0;j<nz;j++)verts.push(...previous[j],...next[j],...next[j+1],...previous[j],...next[j+1],...previous[j+1]);
        previous=next;
    }
    function star(u,v,r,c){
        const p=(x,y)=>point(x,y,.10);
        face(p(u-r,v),p(u,v+r*1.5),p(u+r,v),p(u,v-r*1.5),c,1);
    }
    for(let i=0;i<820;i++){
        const u=.012+.976*hash(i*3),v=.012+.976*hash(i*3+1),size=hash(i*3+2);
        if(size<.46&&mist(u,v)<.3)continue;
        star(u,v,.0011+.0024*size**4,i%5?'#d7e7fc':'#ffe7b7');
        if(i%47===0)star(u,v,.006,'#fff3d5');
    }
    if(d.nightSky==='Constellations'){
        const points=[[.16,.31],[.27,.44],[.39,.37],[.46,.48],[.62,.54],[.68,.70],[.77,.72]];
        points.forEach(([u,v],i)=>{
            if(i)atticBeam(point(...points[i-1],.09),point(u,v,.09),.006,.006,'#9eb6d3');
            star(u,v,.009,'#fff4d8');
        });
    }else if(d.nightSky==='Crescent moon'){
        for(let i=0;i<32;i++){
            const edge=(j,inner)=>{const a=(j/32-.5)*Math.PI;
                return point(.66+Math.cos(a)*(inner?.014:.054),.69+.067*Math.sin(a),.087)};
            face(edge(i,false),edge(i+1,false),edge(i+1,true),edge(i,true),'#ffe7b3',1);
        }
    }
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
    atticSky(d);
    for(const x of [left,right])atticBeam(roof(x,near,-.04),roof(x,far,-.04),.14,.15,'#81513b');
    for(const z of [near,(far+near)/2,far])atticBeam(roof(left,z,-.055),roof(right,z,-.055),.12,.12,'#b48461');
    for(const z of [-3.87,-1.83,.36,3.87])for(const end of [-3.98,3.98]){
        atticBeam(roof(end,z,-.11),roof(0,z,-.11),.17,.18,'#81543c');
    }
    box(0,ridgeY-.14,0,.24,.25,8,'#76503d');
    const lights=d.fairyLights||'Warm white';
    if(lights!=='None'){
        const palette=lights==='Lavender'?['#e5cafa','#dcd9ff']:lights==='Peach and mint'?['#ffcbab','#bce9ce']:['#ffecb1','#ffe2a2'];
        const cord=i=>{const x=left+(right-left)*i/19;return roof(x,far-.09,-.22-.065*Math.sin(i*.63)**2)};
        for(let i=0;i<20;i++){
            const p=cord(i);if(i)atticBeam(cord(i-1),p,.013,.013,'#79604b');
            ellipsoid(p[0],p[1]-.036,p[2],.031,.046,.031,palette[i%2],8,5);
        }
    }
}
function atticGable(z,cx,cy,r,d){
    const front=z<0?1:-1,beam='#996c4c',glass=z+.065*front;
    // Board ends follow the roofline and the circular aperture.
    const limits=[-4,cx-r,cx+r,4];
    for(let band=0;band<3;band++){
        const min=limits[band],max=limits[band+1],steps=band===1?48:Math.ceil((max-min)/.24);
        for(let i=0;i<steps;i++){
            const x=min+(max-min)*i/steps,b=min+(max-min)*(i+1)/steps;
            const cut=k=>Math.sqrt(Math.max(0,r*r-(k-cx)**2));
            const c=shadeColor(d.wallColor,.9+.07*Math.sin(Math.floor((x+4)*4)*4));
            const strip=(l,h,ll,hh)=>{
                const points=[[x,l,z],[b,ll,z],[b,hh,z],[x,h,z]];
                if(z>0)points.reverse();
                face(...points,c,z>0?[1,1,.86,.86]:[.86,.86,1,1]);
            };
            if(band===1){strip(0,cy-cut(x),0,cy-cut(b));strip(cy+cut(x),roofY(x),cy+cut(b),roofY(b))}
            else strip(0,roofY(x),0,roofY(b));
        }
    }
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
    atticRoof(d);atticGable(-3.96,0,2.02,.93,d);atticGable(3.96,-2.47,2.20,.76,d);
    for(const side of [-1,1]){
        box(side*4,roofY(4)/2,0,.11,roofY(4),8,d.wallColor);
        for(let i=0;i<=20;i++)box(side*3.938,1.3,-3.96+i*.396,.012,2.60,.015,shadeColor(d.wallColor,.79));
        box(side*3.89,roofY(4)-.07,0,.18,.18,8,'#895f45');
    }
    box(0,1,-3.76,3.55,.12,.46,'#b48662');
    box(0,2.99,-3.70,3.7,.075,.08,'#876247');windowDrapes(d);
    atticGarden(d.loftFlowers||'Wisteria',3.61);
    atticGarden(d.loftFlowers||'Wisteria',-3.70);
    const begin=verts.length;
    windowDrapes(d);
    for(let i=begin;i<verts.length;i+=6){
        verts[i]=-2.47+.64*verts[i];verts[i+1]=2.18+.82*(verts[i+1]-2);
        verts[i+2]=3.69-(verts[i+2]+3.62)*.67;
    }
}
function atticBed(d){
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
    const color={'Blush glass':'#efb8b3','Moonstone':'#cfdbef'}[d.lanterns]||'#ffe0a0';
    for(const x of [-1.29,-3.72]){
        if(x< -3)box(x,.77,3.13,.40,.09,.40,'#a97d5e');
        box(x,.85,3.13,.21,.085,.21,'#8d694a');
        ellipsoid(x,1.04,3.13,.142,.183,.142,color,20,10);
        box(x,1.23,3.13,.15,.055,.15,'#b58c62');
        for(const k of [-1,1])atticBeam([x+k*.087,.90,3.205],[x+k*.076,1.18,3.205],.013,.013,'#a37e52');
        ellipsoid(x,1.225,3.13,.121,.045,.121,'#9e7b56',16,5);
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
        ellipsoid(x,p[1]-.03,z,.032,.043,.033,d.fairyLights==='Lavender'?'#e6d1fb':'#ffeab6',8,5);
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
function atticHorizon(theme){
    const night=theme==='Night',evening=theme==='Evening';
    const low=night?'#9496ba':evening?'#fec39e':'#f6d8b5',high=night?'#364670':evening?'#9a8eac':'#99c7d9';
    for(let j=0;j<35;j++){
        const y=j*.12;face([-5,y,4.75],[-5,y+.12,4.75],[5,y+.12,4.75],[5,y,4.75],mix(low,high,j/35),1);
    }
    ellipsoid(-2.91,2.43,4.51,.17,.17,.012,night?'#f8e6c7':'#fff2c8',24,8);
    for(let k=0;k<3;k++){
        const z=4.45-k*.08,top=x=>1.57-k*.16+.14*Math.sin(x*1.5+k)+.06*Math.sin(x*3-k);
        for(let i=0;i<45;i++){
            const x=-4.5+i*.2;
            face([x,.1,z],[x,top(x),z],[x+.2,top(x+.2),z],[x+.2,.1,z],['#9999ab','#82899c','#717e8b'][k],1);
        }
    }
}
