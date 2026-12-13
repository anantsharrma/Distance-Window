function buildRoom(){atticBulbs.length=0;bloomDirty=true;verts=[];baked=true;let d=decor(),wall=d.wallColor,floor=d.floorColor,sofa=d.sofaColor;let plank=shadeColor(floor,.78);
// Floor: independently coloured staggered planks, with varied grain and seams.
face([-4.1,-.02,4.1],[4.1,-.02,4.1],[4.1,-.02,-4.1],[-4.1,-.02,-4.1],plank,1);let tile=d.floorMaterial==='Tile', carpet=d.floorMaterial==='Carpet', darkwood=d.floorMaterial==='Walnut';let step=tile?1:carpet?1:.4;for(let i=0;i<Math.round(8/step);i++){let x=-4+step*(i+.5);let long=tile?1:carpet?1:1.6;for(let j=0;j<Math.ceil(8/long)+1;j++){let z0=-4+j*long-(tile||carpet?0:(i%2)*.8),z1=Math.min(4,z0+long),z2=Math.max(-4,z0);if(z1<=z2)continue;let co=shadeColor(floor,(darkwood?.75:1)+.035*Math.sin(i*17+j*9));let l=x-step/2+.007,r=x+step/2-.007,front=z1-.007,back=z2+.007;face([l,0,front],[r,0,front],[r,0,back],[l,0,back],co,1);if(!tile&&!carpet){for(let k=0;k<2;k++){let gx=x+(k-.5)*step*.32;face([gx,.002,z1-.04],[gx+.004,.002,z1-.04],[gx+.004,.002,z2+.04],[gx,.002,z2+.04],shadeColor(co,.89),1)}}}}
// Wall panels subdivided to carry soft lamp colour gradients.
function wallPanel(x,y,z,w,h,d,c){let nx=Math.max(1,Math.ceil(w/.65)),ny=Math.ceil(h/.58),nz=Math.max(1,Math.ceil(d/.65));if(w<.3){let xx=x+(x<0?w/2:-w/2);for(let k=0;k<nz;k++)for(let j=0;j<ny;j++){let z0=z-d/2+k*d/nz,z1=z0+d/nz,y0=y-h/2+j*h/ny,y1=y0+h/ny;let a=[xx,y0,z0],b=[xx,y0,z1],cc=[xx,y1,z1],dd=[xx,y1,z0];if(x<0)face(b,a,dd,cc,c,.91);else face(a,b,cc,dd,c,.91)}}else{let zz=z+(z<0?d/2:-d/2);for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){let x0=x-w/2+i*w/nx,x1=x0+w/nx,y0=y-h/2+j*h/ny,y1=y0+h/ny;let a=[x0,y0,zz],b=[x1,y0,zz],cc=[x1,y1,zz],dd=[x0,y1,zz];if(z<0)face(a,b,cc,dd,c,.96);else face(b,a,dd,cc,c,.96)}}}
// Ceiling panels; crown and skirting run around all four walls.
if(isLiving())livingShell(d,wallPanel);
else if(isAttic())atticShell(d);
else{
for(let i=0;i<8;i++)for(let j=0;j<8;j++){let x=-4+i,z=-4+j;face([x,3.47,z],[x+1,3.47,z],[x+1,3.47,z+1],[x,3.47,z+1],d.ceilingColor,.87)}wallPanel(-4,1.75,0,.12,3.5,8,wall);wallPanel(4,1.75,0,.12,3.5,8,wall);wallPanel(0,1.75,4,8,3.5,.12,wall);wallPanel(-2.8,1.75,-4,2.4,3.5,.12,wall);wallPanel(2.8,1.75,-4,2.4,3.5,.12,wall);wallPanel(0,.49,-4,3.2,.98,.12,wall);wallPanel(0,3.16,-4,3.2,.68,.12,wall);
for(let x of [-3.91,3.91]){box(x,.10,0,.12,.2,8,'#a67d73');box(x,3.41,0,.15,.12,8,'#d1a7a3')}for(let z of [-3.91,3.91]){box(0,.10,z,8,.2,.12,'#a67d73');box(0,3.41,z,8,.12,.15,'#d1a7a3')}
// Window, recessed glass opening and folded curtains.
box(0,.99,-3.96,3.4,.13,.23,pale);box(0,2.82,-3.96,3.4,.13,.18,pale);for(let x of [-1.6,0,1.6])box(x,1.9,-3.96,.105,1.9,.18,pale);box(0,1.91,-3.96,3.2,.075,.14,pale);box(0,1,-3.76,3.55,.12,.46,'#c99a86');box(0,2.97,-3.7,3.8,.07,.08,dark);windowDrapes(d);
}
shellCount=verts.length/6;rugStart=shellCount;if(isLiving())partMesh('sofa',ovalRug);else ovalRug();rugEnd=verts.length/6;
function shadow(x,z,rx,rz,col){
    const base=x===0?'#eed2a5':floor;
    for(let ring=0;ring<5;ring++){
        const r=1-ring*.085,y=(x===0?.075:.006)+ring*.00065,color=mix(base,col,.12+.18*ring);
        for(let i=0;i<24;i++){
            const edge=k=>[x+rx*r*Math.cos(k*Math.PI/12),y,z+rz*r*Math.sin(k*Math.PI/12)];
            face([x,y,z],edge(i),edge(i+1),[x,y,z],color,1);
        }
    }
}
if(isLiving()){
    livingFurniture(d,table,book,shadow);
    return uploadRoom(d);
}
if(isAttic())shadow(0,-.55,1.0,.66,'#b59879');shadow(-2.65,-2.82,1.28,.76,shadeColor(floor,.62));shadow(2.63,-3.18,1.15,.57,shadeColor(floor,.65));if(isAttic())shadow(-2.46,2.22,1.39,1.01,shadeColor(floor,.65));else shadow(-2.64,2.25,1.01,1.39,shadeColor(floor,.65));shadow(2.7,2.3,.60,.65,shadeColor(floor,.65));shadowEnd=verts.length/6;
// Lounge: soft volumetric sofa with segmented cushions, armrests and throw.
if(isAttic())atticSettle(d);
else{roundBox(-2.65,.30,-2.82,2.16,.53,1.20,.13,shadeColor(sofa,.60));for(let x of [-3.48,-1.82])for(let z of [-3.25,-2.4])box(x,.13,z,.15,.26,.15,dark);roundBox(-2.65,.83,-3.34,2.24,1.03,.43,.21,shadeColor(sofa,.93),7);for(let x of [-3.12,-2.18]){roundBox(x,.60,-2.77,.91,.30,.91,.14,sofa,6);roundBox(x,.91,-3.17,.90,.72,.24,.12,mix(sofa,'#f0b9b9',.13),5)}for(let x of [-3.69,-1.61])roundBox(x,.70,-2.77,.38,.68,1.1,.18,mix(sofa,'#e9a6a1',.13),7);sofaDetails(d);if(activityFurniture()!=='fold'){roundBox(-2.76,.74,-2.30,.51,.11,.64,.045,'#e4b3a3');for(let i=0;i<5;i++)box(-2.98+i*.11,.803,-2.30,.035,.006,.62,'#c48e91');box(-2.76,.49,-1.99,.51,.44,.055,'#d5a4a0');for(let i=0;i<7;i++)box(-3+i*.08,.25,-1.96,.025,.10,.025,'#e8bdab');}
}
function table(x,z,w,d,h=.76){roundBox(x,h,z,w,.14,d,.055,wood,4);for(let a of [-1,1])for(let b of [-1,1])box(x+a*(w/2-.17),(h-.07)/2,z+b*(d/2-.17),.11,h-.07,.11,dark)}
function book(x,y,z,w,d,c){box(x,y,z,w,.085,d,c);box(x,y+.006,z+.008,w-.04,.058,d-.024,'#e9cdb5')}
function laptop(x,y,z){roundBox(x,y,z,.70,.055,.45,.025,'#3c3043',3);box(x,y+.23,z-.20,.70,.43,.06,'#44364b');box(x,y+.23,z-.164,.62,.35,.009,'#777da7');box(x,y+.24,z-.157,.49,.03,.008,'#dbbdd6');for(let i=0;i<5;i++)box(x-.23+i*.11,y+.031,z+.04,.06,.005,.12,'#6b596b')}
function mug(x,y,z){keepsake('Coffee',x,y,z)}
if(isAttic()){atticTrunk();book(-.55,.789,-.44,.38,.31,'#a57786');book(-.53,.874,-.44,.34,.27,'#c99c84');tableSettings(d);}
// Desk, chair, laptop, lamp and books, alongside the window.
table(2.63,-3.18,2.12,1.00,.88);if(activePair()!=='Make out on the desk'){deskStations.forEach((x,i)=>drawWorkstation(x,deskMode(i),laptop));book(2.52,.992,-3.48,.33,.24,'#a09c7f');book(2.53,1.077,-3.48,.28,.20,'#bd8599');mug(2.595,.95,-2.99);}
function chair(x,z){roundBox(x,.49,z,.64,.13,.63,.06,'#a47798');for(let a of [-1,1])for(let b of [-1,1])box(x+a*.24,.22,z+b*.24,.07,.44,.07,dark);roundBox(x,.73,z+.26,.65,.31,.15,.07,'#aa809b')};if(activePair()!=='Make out on the desk')deskStations.forEach(x=>chair(x,deskSeatZ));box(3.29,.99,-3.44,.34,.055,.34,dark);box(3.29,1.19,-3.44,.045,.42,.045,'#ba9375');ellipsoid(3.29,1.48,-3.44,.25,.15,.25,'#ffdfae');
// Bed in rear-left corner, with layered mattress and pillows.
if(isAttic())atticBed(d);
else{roundBox(-2.64,.28,2.25,1.78,.42,2.65,.08,dark);roundBox(-2.64,.53,2.25,1.67,.27,2.54,.10,'#e4c4bb');roundBox(-2.64,.72,1.93,1.69,.14,1.77,.06,'#d7a767');for(let i=0;i<4;i++)box(-3.28+i*.41,.795,1.93,.035,.006,1.7,'#e5c592');for(let x of [-3.04,-2.24])roundBox(x,.76,3.15,.70,.23,.49,.09,'#f4dbca');roundBox(-2.64,.85,3.58,1.85,1.14,.18,.08,'#815878');roundBox(-1.35,.42,3.05,.62,.75,.62,.05,wood);ellipsoid(-1.26,.88,3.10,.105,.09,.105,'#bc8c79');box(-1.26,1.06,3.10,.037,.24,.037,'#b59669');linenShade(-1.26,1.15,3.10,.16,.18,'#f2c48e');
}
// Bookshelf along right wall. Real depth and book spine detail.
box(3.76,1.35,.10,.20,2.65,1.74,dark);for(let y of [.15,.80,1.45,2.10,2.73])box(3.43,y,.10,.70,.09,1.85,wood);for(let z of [-.82,1.02])box(3.43,1.43,z,.70,2.7,.11,wood);for(let [id,b] of Object.entries(state.books||{})){let n=Number(id);if(!Number.isInteger(n)||n<0||n>=24)continue;let row=Math.floor(n/8),i=n%8,hh=.34+((i*7+row*3)%5)*.04,z=-.64+i*.19,y=.195+row*.65+hh/2,c=b.color;box(3.36,y,z,.30,hh,.155,c);box(3.205,y+.075,z,.012,.035,.125,'#e8c4a9');box(3.205,y-.09,z,.012,.018,.125,shadeColor(c,.72))}
// Accent chair, low cabinet, rear door, exercise corner.
if(isAttic()){roundBox(2.7,.37,2.30,.94,.54,.96,.15,'#78566f');ellipsoid(2.7,.94,2.65,.49,.55,.23,'#bc8ba6');roundBox(2.7,.66,2.19,.92,.25,.81,.12,'#c79ab2');ellipsoid(2.68,.93,2.45,.24,.24,.14,'#e7bdad');}else{beanBag();bedroomLadder()}
hatchFrame();box(.45,1.23,3.88,1.22,2.46,.13,'#805664');box(.45,1.20,3.78,1.06,2.35,.13,'#6b495e');box(.45,1.20,3.70,.78,1.99,.02,'#805b72');ellipsoid(.84,1.08,3.62,.065,.065,.065,'#e9c092',10,6);
box(-3.56,.55,.03,.66,1.1,1.4,'#976b75');box(-3.56,1.13,.03,.77,.12,1.49,pale);for(let z of [-.37,.41])box(-3.20,.55,z,.035,.79,.64,'#b1838c');book(-3.51,1.24,-.29,.34,.34,'#aa8ab0');
gymCorner();
// Standing lamp, pendant, plants and framed landscape art.
function plant(x,z){roundBox(x,.23,z,.47,.46,.47,.035,'#bc8a7c',3);box(x,.47,z,.40,.025,.40,'#5e4147');for(let i=0;i<7;i++){let a=i*2.39,xx=x+Math.cos(a)*.19,zz=z+Math.sin(a)*.19;ellipsoid(xx,.72+(i%3)*.09,zz,.12,.37,.095,i%2?'#779681':'#9fb393',9,6,Math.cos(a)*.65)}}plant(1.135,-3.27);plant(3.25,3.32);if(isAttic())plant(-2.04,3.58);else livingPlant(-3.54,1.19,.38,.155,'#c58873',true);
box(-3.68,.07,-3.35,.37,.12,.37,dark);box(-3.68,1.30,-3.35,.065,2.5,.065,'#bb9276');linenShade(-3.68,2.36,-3.35,.31,.32,'#f2cf98');if(isAttic()){
    bedsideShelves(d);
    box(.1,4.57,-.4,.028,.75,.028,'#85656b');linenShade(.1,3.93,-.4,.23,.27,'#e2c99e');
}else{box(.1,3.27,-.4,.075,.40,.075,'#85656b');linenShade(.1,2.78,-.4,.48,.36,'#edc79d')}
function art(x,y,w,h,c){box(x,y,-3.89,w,h,.065,'#b18a76');box(x,y,-3.845,w-.07,h-.07,.035,'#e2b59c');if(photoFrames.some(f=>f.x===x&&state.photos?.[f.id]))return;let l=x-w/2+.06,r=x+w/2-.06,b=y-h/2+.06,t=y+h/2-.06,z=-3.812;face([l,b,z],[r,b,z],[r,t,z],[l,t,z],c,[.88,.88,1.1,1.1]);ellipsoid(x+w*.20,y+h*.20,z+.015,w*.084,w*.084,.009,'#fbd3a0',16,8);let cols=['#bd8494','#8b6c8d','#635b77'];for(let j=0;j<3;j++){let zz=z+.021+j*.005,base=b+(2-j)*h*.10;for(let k=0;k<7;k++){let a=l+(r-l)*k/7,bb=l+(r-l)*(k+1)/7,ya=base+h*(.14+.10*Math.sin(k*2.1+j)),yb=base+h*(.14+.10*Math.sin((k+1)*2.1+j));face([a,b,zz],[bb,b,zz],[bb,yb,zz],[a,ya,zz],cols[j],1)}}};art(-2.8,2.15,.85,.80,'#9a7193');art(-1.89,2.3,.50,.56,'#c6939d');art(2.63,2.40,.85,.58,'#776b9a');for(let i=0;i<3;i++){let z=-2.55+i*.66;box(-3.9,2.21,z,.05,.64,.54,'#bf957c');box(-3.86,2.21,z,.022,.54,.44,colors[i]);if(state.photos?.['gallery'+(i+1)])continue;for(let j=0;j<4;j++){let zz=z-.16+j*.10;box(-3.84,2.07+j*.025,zz,.012,.18+j*.04,.09,j%2?'#84698a':'#c29b9d')}ellipsoid(-3.82,2.35,z+.10,.009,.045,.045,'#f4c8a2',12,6)}
// Fabric stitching, blanket plaid, extra shelf foliage and small warm objects.
if(!isAttic()&&activityFurniture()!=='fold'){for(let j=0;j<5;j++)box(-2.76,.808,-2.57+j*.13,.50,.005,.025,'#bb8791');for(let j=0;j<4;j++)box(-2.76,.64-j*.09,-1.955,.50,.021,.008,'#bb8791');}
shelfGreenery(d.shelfPlant||'Trailing ivy');
// Bed quilting: inset seams and soft folded edge.
if(!isAttic()){for(let j=0;j<6;j++)box(-2.64,.796,1.12+j*.28,1.62,.006,.018,'#d0ae78');roundBox(-2.64,.80,2.72,1.68,.12,.27,.055,'#e5c592',6);}
windowLights(d.fairyLights||'Warm white');
archedBookcase();shelfDetails();windowHerbs();
plush(d.bedFriend||'None',...bedToWorld([-3.16,isAttic()?.806:.79,1.32]),.74,isAttic()?2.04:2.45);
galleryClock();wallpaper(wall,d.wallPattern);
// Wall stickers are dynamic textures.
uploadRoom(d);
}
function uploadRoom(d){staticCount=verts.length/6;gl.bindBuffer(gl.ARRAY_BUFFER,gb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);verts=[];decorKey=JSON.stringify(d)+photoKey();}
