// Pleated cloth is a single scalloped surface, gathered at each tie.
function windowDrapes(){
    for(const side of [-1,1]){
        const cloth=(u,v)=>{
            const gather=Math.exp(-((v-.65)**2)/.035);
            const width=.53-.32*gather+.09*v;
            const x=side*(1.78-(1-u)*width-.05*Math.sin(v*3.14));
            const fold=Math.cos(u*Math.PI*12);
            return [x,2.96-v*1.82+(fold*.025)*v,-3.62+.06*fold*(1-.5*gather)+.02*Math.sin(v*7)];
        };
        for(let i=0;i<36;i++)for(let j=0;j<10;j++){
            const u=i/36,v=j/10,tone=k=>.90+.12*Math.cos(k*Math.PI*12-.5);
            face(cloth(u,v),cloth((i+1)/36,v),cloth((i+1)/36,(j+1)/10),cloth(u,(j+1)/10),
                '#88afa1',[tone(u),tone((i+1)/36),tone((i+1)/36),tone(u)]);
        }
        ellipsoid(side*1.60,1.78,-3.56,.16,.024,.047,'#ddbc7b',12,5);
    }
}

function ovalRug(){
    const bands=[[2.02,1.74,'#ab8167'],[1.98,1.70,'#e1bf8f'],[1.91,1.63,'#bf966e'],
                 [1.86,1.58,'#f0d8ae'],[1.73,1.46,'#d6b78d'],[1.70,1.43,'#eed2a5']];
    bands.forEach(([rx,rz,color],j)=>{
        const y=.057+j*.003;
        const rim=k=>[rx*Math.cos(k*Math.PI/32),y,-.25+rz*Math.sin(k*Math.PI/32)];
        for(let i=0;i<64;i++)face([0,y,-.25],rim(i),rim(i+1),[0,y,-.25],color,1);
    });
}

function archedBookcase(){
    const x=3.29,cy=2.10,cz=.10;
    for(let i=0;i<32;i++){
        const edge=(k,r)=>[x,cy+r*Math.sin(k*Math.PI/32),cz+r*Math.cos(k*Math.PI/32)];
        const a=edge(i,.98),b=edge(i+1,.98),c=edge(i+1,.86),d=edge(i,.86);
        face(a,b,c,d,'#c5a787',1);
        face(c,d,[3.79,d[1],d[2]],[3.79,c[1],c[2]],'#8f94a0',.94);
        face([3.79,cy,cz],[3.79,a[1],a[2]],[3.79,b[1],b[2]],[3.79,cy,cz],'#9296ae',1);
    }
    for(const side of [-1,1])box(x,1.1,cz+side*.92,.23,2.16,.12,'#bb9877');
    const palette=['#d9b77a','#92ad99','#b47f79','#a5a6c0','#eac7a3'];
    for(let i=0;i<6;i++){
        const z=cz-.65+i*.105,h=.26+(i%3)*.045;
        roundBox(3.48,2.155+h/2,z,.34,h,.095,.015,palette[i%palette.length],2);
        box(3.303,2.22,z,.01,.014,.07,'#f3daa5');
    }
    for(let i=0;i<11;i++){
        const z=cz+.65+.08*Math.sin(i*.7),y=2.77-i*.071;
        ribbonStem([3.10,y,z],[3.10,y-.075,z+.04*Math.cos(i*.7)],.012,'#74805e');
        ellipsoid(3.09,y,z+(i%2?.055:-.055),.036,.072,.055,i%2?'#91ad77':'#799065',8,4,i%2?.44:-.44);
    }
}

function sofaCat(){
    const x=-3.46,y=.84,z=-2.71;
    ellipsoid(x,y+.09,z,.22,.16,.17,'#f0dac1');
    ellipsoid(x+.105,y+.20,z+.055,.138,.127,.13,'#f7e2c6');
    for(const side of [-1,1]){
        const xx=x+.105+side*.083;
        const triangle=(yy,zz,width,height,color)=>face([xx-width,yy,zz],[xx+width,yy,zz],[xx+side*.015,yy+height,zz-.013],[xx+side*.015,yy+height,zz-.013],color,1);
        triangle(y+.285,z+.13,.047,.084,'#ddbb9c');triangle(y+.294,z+.134,.026,.051,'#e7afaa');
        ellipsoid(x+.105+side*.047,y+.22,z+.172,.023,.005,.007,'#6c524a',8,4,side*.13);
    }
    ellipsoid(x+.105,y+.195,z+.184,.013,.009,.006,'#b98280',6,4);
    ellipsoid(x-.045,y+.06,z+.13,.15,.057,.055,'#d6af92',12,5,-.12);
}

function gardenView(theme){
    const night=theme==='Night',sunset=theme==='Evening',morning=theme==='Morning';
    const sky=night?'#586589':sunset?'#f3b395':morning?'#f9d4a9':'#b9dce1';
    face([-12,-1,-10],[12,-1,-10],[12,7,-10],[-12,7,-10],sky,[1.12,1.12,.82,.82]);
    const sun=night?'#fff1bf':'#fff2c6';
    ellipsoid(1.45,2.55,-8.6,night?.24:.34,night?.24:.34,.035,sun,20,8);
    for(let layer=0;layer<3;layer++){
        const z=-8.9+layer*.52, color=(night?['#68779a','#505f81','#40546c']:['#b0c3ba','#91b0a0','#779788'])[layer];
        const height=x=>1.45-layer*.22+.27*Math.sin(x*.74+layer)+.13*Math.cos(x*1.39-layer);
        for(let i=-14;i<14;i++){const a=i*.7,b=a+.7;face([a,-.8,z],[b,-.8,z],[b,height(b),z],[a,height(a),z],color,[.88,.88,1.06,1.06]);}
    }
    if(night)for(let i=0;i<32;i++){
        const x=-5+(i*73%100)/10,y=1.78+(i*31%36)/11,r=i%5?.012:.023;
        face([x-r,y,-8.4],[x,y+r*1.4,-8.4],[x+r,y,-8.4],[x,y-r*1.4,-8.4],'#ffeab8',1);
    }
}

function linenShade(x,y,z,r,h,color){
    const bands=[[0,.94],[.055,1],[.15,.985],[.84,.63],[.96,.59],[1,.57]];
    const steps=28;
    const vertex=(i,j)=>{
        const [height,width]=bands[j],u=i/steps*2*Math.PI;
        return [x+Math.cos(u)*r*width,y+h*height,z+Math.sin(u)*r*width];
    };
    for(let i=0;i<steps;i++)for(let j=0;j<bands.length-1;j++){
        const edging=j===0||j===bands.length-2;
        face(vertex(i,j),vertex(i+1,j),vertex(i+1,j+1),vertex(i,j+1),edging?'#c99e75':color,.98+.055*(i%2));
    }
    ellipsoid(x,y+.024,z,r*.85,.022,r*.85,'#ffdf98',18,5);
}
function shelfDetails(){
    const colors=['#ccb296','#d2a26d','#8fa79b','#b48884','#8f8ea2','#e1cba6'];
    for(const [row,start,count] of [[0,0,4],[1,3,5],[2,0,3]]){
        for(let i=start;i<start+count;i++){
            if(state.books?.[row*8+i])continue;
            const h=.29+.095*Math.sin(i*3+row),z=-.64+i*.19,y=.195+row*.65;
            roundBox(3.47,y+h/2,z,.31,h,.14,.012,colors[(i+row)%6],2);
            box(3.308,y+.09,z,.009,.017,.113,'#e8d9b2');
            box(3.308,y+h-.045,z,.009,.009,.113,'#dbbf97');
        }
    }
}
function windowHerbs(){
    for(const [x,h,c] of [[-1.36,.18,'#d49e82'],[1.40,.20,'#9cb7ac']]){
        porcelain(x,1.067,-3.72,.11,h,c);
        for(let i=0;i<7;i++){
            const a=i*2.4,dx=.09*Math.cos(a),dz=.048*Math.sin(a),y=1.067+h+.07+i*.012;
            ribbonStem([x,1.067+h,-3.72],[x+dx,y,-3.72+dz],.008,'#768966');
            ellipsoid(x+dx,y+.05,-3.72+dz,.040,.086,.028,i%2?'#96ae7e':'#748e72',8,5,-Math.cos(a)*.63);
        }
    }
}

function galleryClock(){
    const x=2.18,y=2.98,z=-3.84;
    ellipsoid(x,y,z,.245,.245,.045,'#9e765f',28,8);
    ellipsoid(x,y,z+.033,.209,.209,.025,'#ead9b7',28,8);
    for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        ellipsoid(x+.173*Math.sin(a),y+.173*Math.cos(a),z+.051,.009,.015,.005,'#876f61',6,4,-a);
    }
    ellipsoid(x+.029,y+.047,z+.061,.011,.058,.004,'#77685f',8,4,-.55);
    ellipsoid(x-.058,y+.029,z+.063,.009,.072,.004,'#77685f',8,4,1.1);
    ellipsoid(x,y,z+.067,.018,.018,.005,'#b68c62',8,4);
}
function botanicalBorder(wall){
    const ink=mix(wall,'#eff1d2',.16),leaf=mix(wall,'#516e66',.15);
    for(const side of [-1,1])for(let i=0;i<5;i++)for(let j=0;j<4;j++){
        const x=side*(1.94+i*.42+(j%2)*.12),y=1.39+j*.40,z=-3.927;
        face([x-.007,y-.05,z],[x+.007,y-.05,z],[x+.026,y+.078,z],[x+.013,y+.078,z],ink,1);
        ellipsoid(x-.022,y+.015,z+.003,.044,.019,.004,leaf,8,4,-.56);
        ellipsoid(x+.04,y+.055,z+.003,.042,.019,.004,ink,8,4,.58);
    }
}
