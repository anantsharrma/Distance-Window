// Small lathed and swept meshes use the same lighting and depth buffer as the room.
function porcelain(x,y,z,r,h,color) {
    const profile=[[.65,0],[.81,.07],[.98,.80],[1,.93],[.99,1],[.87,1],[.84,.89]];
    for(let i=0;i<16;i++){
        const point=(j,k)=>[x+r*profile[k][0]*Math.cos(j*Math.PI/8),y+h*profile[k][1],z+r*profile[k][0]*Math.sin(j*Math.PI/8)];
        for(let k=0;k<profile.length-1;k++)
            face(point(i,k),point(i,k+1),point(i+1,k+1),point(i+1,k),color,.86+.13*Math.cos(i*Math.PI/8+.6));
    }
}
function ribbonStem(a,b,r,color) {
    const point=(p,j)=>[p[0]+r*Math.cos(j*Math.PI/3),p[1],p[2]+r*Math.sin(j*Math.PI/3)];
    for(let j=0;j<6;j++)face(point(a,j),point(b,j),point(b,j+1),point(a,j+1),color,.88+.1*Math.cos(j));
}
function envelopeMesh(x,y,z){
    roundBox(x,y+.014,z,.32,.026,.205,.011,'#e6c3a2',2);
    const a=[x-.155,y+.031,z-.095],b=[x+.155,y+.031,z-.095],tip=[x,y+.036,z+.045];
    face(a,tip,b,b,'#fff0d3',1);
    ellipsoid(x,y+.040,z+.034,.036,.013,.031,'#ac465e',10,4);
}
function keepsake(kind,x,y,z){
    if(kind==='Note')return envelopeMesh(x,y,z);
    if(kind==='Cherry'){
        for(const side of [-1,1]){
            let xx=x+.083*side;
            ellipsoid(xx,y+.086,z,.089,.082,.082,side<0?'#af2949':'#db4964',12,7);
            ellipsoid(xx-.029,y+.13,z+.053,.018,.012,.007,'#ffc1bb',6,4,-.35);
            ribbonStem([xx,y+.153,z],[x+.05*side,y+.235,z],.007,'#58764d');
            ribbonStem([x+.05*side,y+.235,z],[x+.015,y+.29,z],.006,'#58764d');
        }
        ellipsoid(x+.06,y+.286,z,.06,.021,.03,'#81a265',8,4,.35);
    }else if(kind==='Flower'){
        porcelain(x,y,z,.074,.13,'#9dc7c1');
        ribbonStem([x,y+.11,z],[x+.019,y+.29,z],.008,'#678a5e');
        ellipsoid(x-.032,y+.20,z,.048,.018,.018,'#90b477',8,4,-.55);
        for(let j=0;j<7;j++){
            const a=j*2*Math.PI/7;
            ellipsoid(x+.02+.058*Math.cos(a),y+.30+.048*Math.sin(a),z,.047,.042,.027,j%2?'#f5a1ab':'#ef869d',8,5,a);
        }
        ellipsoid(x+.02,y+.30,z+.032,.039,.037,.023,'#e9af55',10,5);
    }else if(kind==='Coffee'){
        ellipsoid(x,y+.016,z,.137,.015,.110,'#b7d2c8',14,4);
        porcelain(x,y+.027,z,.093,.143,'#efbba4');
        for(let j=0;j<9;j++){const a=(j/8-.5)*Math.PI;ellipsoid(x+.076+.067*Math.cos(a),y+.106+.049*Math.sin(a),z,.016,.017,.015,'#e5ae99',6,4);}
        ellipsoid(x,y+.159,z,.079,.006,.079,'#895e4c',14,4);
        for(let j of [-1,1])ellipsoid(x+.014*j,y+.166,z,.014,.003,.026,'#ffe0b0',8,4);
    }else{
        porcelain(x,y,z,.085,.055,'#ba916e');
        const center=[x,y+.167,z+.055];
        for(let j=0;j<10;j++){
            const vertex=i=>{const a=Math.PI/2+i*Math.PI/5,r=i%2?.052:.119;return [x+r*Math.cos(a),y+.165+r*Math.sin(a),z]};
            const a=vertex(j),b=vertex(j+1);
            face(center,a,b,b,j%2?'#f1bc65':'#ffdf91',1);
            face([x,y+.167,z-.045],b,a,a,'#c79357',1);
        }
    }
}
function forEachPlacedGift(visit){
    const trays={Windowsill:[-.52,1.071,-3.74,1.78,.27],Desk:[2.19,.958,-2.80,1.1,.20],Bedside:[-1.54,.811,3.04,.20,.50]};
    for(const [place,[x,y,z,width,depth]] of Object.entries(trays)){
        const gifts=state.gifts.filter(g=>g.spot===place);
        if(!gifts.length)continue;
        const cols=Math.min(gifts.length,Math.max(1,Math.ceil(Math.sqrt(gifts.length*width/depth))));
        const rows=Math.ceil(gifts.length/cols),scale=Math.min(1,width/(cols*.36),depth/(rows*.25));
        gifts.forEach((gift,i)=>{
            const gx=x+((i%cols)-(cols-1)/2)*.36*scale;
            const gz=z+(Math.floor(i/cols)-(rows-1)/2)*.25*scale;
            visit(gift,gx,y,gz,scale);
        });
    }
}
function viewPlacedGift(id){
    forEachPlacedGift((gift,x,y,z,scale)=>{
        if(gift.id!==id)return;
        // Stand on the clear side of each surface, above the tabletop.
        if(gift.spot==='Desk')cam=[x,y+.60,-1.65];
        else if(gift.spot==='Bedside')cam=[-.65,y+.50,z+.12];
        else cam=[Math.max(-1.1,x),y+.48,z+.85];
        cameraVelocity=[0,0];
        lookAtPoint([x,y+.09*scale,z]);
        panel='';renderPanel();
    });
}
function drawKeepsakes(){
    forEachPlacedGift((gift,gx,y,gz,scale)=>{
        const first=verts.length;
        for(let j=0;j<12;j++){
            const edge=k=>[gx+.136*Math.cos(k*Math.PI/6),y+.002,gz+.082*Math.sin(k*Math.PI/6)];
            face([gx,y+.002,gz],edge(j+1),edge(j),[gx,y+.002,gz],'#986e60',1);
        }
        keepsake(gift.kind,gx,y,gz);
        for(let j=first;j<verts.length;j+=6){
            verts[j]=gx+(verts[j]-gx)*scale;
            verts[j+1]=y+(verts[j+1]-y)*scale;
            verts[j+2]=gz+(verts[j+2]-gz)*scale;
        }
    });
    for(const item of state.letters||[])if(!holdingLetter(item))envelopeMesh(item.x,item.y,item.z);
}

const furnishings={
    curtainPosition:['Curtain position', 'Open', 'Half open', 'Closed'],
    curtainFabric:['Curtain fabric', 'Sage linen', 'Rose velvet', 'Lavender gingham'],
    curtainTrim:['Curtain decoration', 'Gold piping', 'Pearl fringe', 'Plain hem'],
    wallPattern:['Wallpaper', 'Botanical sprigs', 'Pinstripes', 'Starlight', 'Plain'],

    sofaFriend:['Sofa plushie','Sleepy cat','Honey bear','Rose rabbit','None'],
    pillows:['Sofa pillows','Classic pair','Cloud cushions','Daisy cushions','None'],
    bedFriend:['Foot of the bed','None','Honey bear','Rose rabbit'],
    shelfPlant:['Bookshelf greenery','Trailing ivy','Flowering vine','None'],
    tableSnack:['Coffee table treats','Biscuits','Strawberries','Macarons','None'],
    tableCup:['Coffee table drink','Coffee','Matcha','Hot chocolate','None'],
    fairyLights:['Window fairy lights','Warm white','Lavender','Peach and mint','None']
};
function furnishingOptions(d){
    return '<h3>Room objects</h3>'+Object.entries(furnishings).map(([key,[label,...choices]])=>
        '<label for="item-'+key+'">'+label+'</label><select id="item-'+key+'" data-furnishing="'+key+'">'+
        choices.map(choice=>'<option'+((d[key]||choices[0])===choice?' selected':'')+'>'+choice+'</option>').join('')+'</select>').join('');
}
function plush(kind,x,y,z,scale=1){
    if(kind==='None')return;
    if(kind==='Sleepy cat'){sofaCat();return}
    const rabbit=kind==='Rose rabbit',fur=rabbit?'#d9a8ac':'#c3986a',cream=rabbit?'#f2d7cf':'#e9cb9d';
    function puff(dx,dy,dz,w,h,d,c,roll=0){
        ellipsoid(x+dx*scale,y+dy*scale,z+dz*scale,w*scale,h*scale,d*scale,c,14,9,roll);
    }
    puff(0,.16,0,.16,.17,.13,fur);puff(0,.33,.018,.156,.136,.129,fur);
    for(const k of [-1,1]){
        puff(k*.100,.447,.010,rabbit?.045:.061,rabbit?.128:.058,.042,fur,-k*.17);
        puff(k*.100,.449,.043,rabbit?.024:.036,rabbit?.094:.032,.012,cream,-k*.17);
        puff(k*.060,.354,.131,.012,.014,.009,'#513d43');
        puff(k*.147,.204,.024,.058,.091,.063,fur,-k*.30);
        puff(k*.099,.043,.079,.069,.052,.075,cream);
    }
    puff(0,.298,.137,.055,.036,.026,cream);puff(0,.318,.160,.020,.013,.010,'#75515a');
    puff(0,.229,.108,.109,.020,.034,rabbit?'#a48ab1':'#a5b7a2');
}
function sofaPillows(kind){
    if(kind==='None')return;
    for(const [x,color] of [[-3.17,'#ebc1a7'],[-2.16,'#afa0c4']]){
        if(kind==='Daisy cushions'){
            for(let j=0;j<6;j++){let a=j*Math.PI/3;ellipsoid(x+.13*Math.cos(a),.99+.13*Math.sin(a),-3.02,.105,.102,.10,'#f2d8bd',12,8)}
            ellipsoid(x,.99,-2.95,.098,.095,.07,'#e7b770',12,8);
        }else if(kind==='Cloud cushions'){
            for(const [dx,dy,r] of [[-.15,0,.12],[0,.045,.16],[.15,0,.12]])ellipsoid(x+dx,.97+dy,-2.99,r,r,.14,'#eee1d3',14,9);
        }else if(x<-3)ellipsoid(x,.98,-2.99,.33,.32,.17,color);
        else roundBox(x,.94,-2.97,.44,.44,.23,.11,color);
    }
}
function shelfGreenery(kind){
    if(kind==='None')return;
    roundBox(3.40,2.78,.73,.30,.22,.32,.035,'#b37d74',4);
    box(3.40,2.90,.73,.27,.018,.27,'#5c4549');
    for(let i=0;i<12;i++){
        const z=.75+.08*Math.sin(i*.65),y=2.83-i*.074;
        ribbonStem([3.12,y,z],[3.12,y-.08,.75+.08*Math.sin((i+1)*.65)],.012,'#74805e');
        ellipsoid(3.105,y,z+(i%2?.056:-.056),.040,.078,.057,i%2?'#95ab7a':'#7a9169',9,5,i%2?.48:-.48);
        if(kind==='Flowering vine'&&i%3===0)for(let j=0;j<5;j++){
            const a=j*2*Math.PI/5;ellipsoid(3.075,y+.036*Math.sin(a),z+.036*Math.cos(a),.020,.031,.031,'#e1a8b7',8,5);
        }
    }
}
function tableSettings(d){
    const snack=d.tableSnack||'Biscuits',cup=d.tableCup||'Coffee';
    if(cup!=='None'){
        keepsake('Coffee',.47,.75,-.28);
        if(cup!=='Coffee'){
            // The beverage sits inside the same ceramic rim as the original mug.
            ellipsoid(.47,.919,-.28,.078,.005,.078,cup==='Matcha'?'#9aaf75':'#855b50',16,6);
        }
    }
    if(snack==='None')return;
    roundBox(.57,.76,-.84,.35,.05,.27,.02,'#ebc5ab');
    for(let i=0;i<3;i++){
        const x=.47+i*.097,z=-.84+.040*(i%2);
        if(snack==='Macarons'){
            const c=['#c396ad','#a5b58b','#dbb18a'][i];
            for(const [y,h,col] of [[.803,.019,c],[.824,.013,'#efcfb6'],[.844,.021,c]])
                ellipsoid(x,y,z,.051,h,.045,col,12,6);
        }else if(snack==='Strawberries'){
            ellipsoid(x,.84,z,.047,.058,.046,'#c86673',12,7);
            for(let j=0;j<4;j++){const a=j*Math.PI/2;ellipsoid(x+.025*Math.cos(a),.891,z+.025*Math.sin(a),.025,.009,.024,'#81a078',8,4)}
        }else ellipsoid(x,.84,z,.059,.049,.060,'#e9b577',10,6);
    }
}
function windowLights(kind){
    if(kind==='None')return;
    const colors=kind==='Lavender'?['#ddbbff','#c7ccff']:kind==='Peach and mint'?['#ffc9ab','#bfe4c9']:['#ffdc9f','#ffe5b0'];
    const pos=i=>[-3.82+i*.4,3.25-.12*Math.sin(i*Math.PI/5)**2,-3.78];
    for(let i=0;i<20;i++){
        const p=pos(i);
        if(i<19)ribbonStem(p,pos(i+1),.008,'#9b8282');
        ellipsoid(p[0],p[1]-.031,p[2],.036,.049,.036,colors[i%2],10,6);
    }
}

// Work surfaces, chairs and wrist targets share room-space coordinates.
const deskStations=[2.06,3.12];
const deskSeatZ=-2.48, deskPaperZ=-2.85, deskLaptopZ=-2.91;
function deskMode(slot){
    const activity=current(state.avatars[slot]),invitation=state.interaction;
    const together=invitation?.status==='accepted'&&invitation.until>Date.now()?invitation.kind:null;
    if(together&&together!=='Study together')return 'type';
    if(activity==='In college')return 'write';
    return activity==='Studying'||(together==='Study together'&&activity!=='Working')?'read':'type';
}
function drawWorkstation(x,mode,laptop){
    if(mode==='type'){laptop(x,.978,deskLaptopZ);return}
    const z=deskPaperZ,y=.960;
    roundBox(x,y,z,.43,.018,.28,.009,'#a36e7c');
    for(const side of [-1,1]){
        roundBox(x+side*.103,y+.014,z,.199,.018,.259,.008,'#f6e3bf');
        for(let row=0;row<6;row++)box(x+side*.105,y+.024,z-.087+row*.033,.13-(row%3)*.013,.002,.004,'#baada1');
    }
}
function deskHands(anim,k,chest,t,slot){
    const scale=actorScale(slot),seat=deskSeatHeight(slot);
    const keys=anim==='type',writing=anim==='write'&&k===1;
    const targetZ=keys?deskLaptopZ+.075:deskPaperZ+.034;
    const x=writing?.045+.031*Math.sin(t*1.4):k*(keys?.09:.13);
    const y=(keys?1.024+.008*Math.sin(t*2+k):.997+(writing?.004*Math.cos(t*3):0));
    return [[k*.192,chest+.020,.145],[x/scale,(y-seat)/scale,(deskSeatZ-targetZ)/scale]];
}
function deskSeatHeight(slot){return .65-.506*actorScale(slot)}

function buildRoom(){verts=[];baked=true;let d=decor(),wall=d.wallColor,floor=d.floorColor,sofa=d.sofaColor;let plank=shadeColor(floor,.78);
// Floor: independently coloured staggered planks, with varied grain and seams.
face([-4.1,-.02,4.1],[4.1,-.02,4.1],[4.1,-.02,-4.1],[-4.1,-.02,-4.1],plank,1);let tile=d.floorMaterial==='Tile', carpet=d.floorMaterial==='Carpet', darkwood=d.floorMaterial==='Walnut';let step=tile?1:carpet?1:.4;for(let i=0;i<Math.round(8/step);i++){let x=-4+step*(i+.5);let long=tile?1:carpet?1:1.6;for(let j=0;j<Math.ceil(8/long)+1;j++){let z0=-4+j*long-(tile||carpet?0:(i%2)*.8),z1=Math.min(4,z0+long),z2=Math.max(-4,z0);if(z1<=z2)continue;let co=shadeColor(floor,(darkwood?.75:1)+.035*Math.sin(i*17+j*9));let l=x-step/2+.007,r=x+step/2-.007,front=z1-.007,back=z2+.007;face([l,0,front],[r,0,front],[r,0,back],[l,0,back],co,1);if(!tile&&!carpet){for(let k=0;k<2;k++){let gx=x+(k-.5)*step*.32;face([gx,.002,z1-.04],[gx+.004,.002,z1-.04],[gx+.004,.002,z2+.04],[gx,.002,z2+.04],shadeColor(co,.89),1)}}}}
// Wall panels subdivided to carry soft lamp colour gradients.
function wallPanel(x,y,z,w,h,d,c){let nx=Math.max(1,Math.ceil(w/.65)),ny=Math.ceil(h/.58),nz=Math.max(1,Math.ceil(d/.65));if(w<.3){let xx=x+(x<0?w/2:-w/2);for(let k=0;k<nz;k++)for(let j=0;j<ny;j++){let z0=z-d/2+k*d/nz,z1=z0+d/nz,y0=y-h/2+j*h/ny,y1=y0+h/ny;let a=[xx,y0,z0],b=[xx,y0,z1],cc=[xx,y1,z1],dd=[xx,y1,z0];if(x<0)face(b,a,dd,cc,c,.91);else face(a,b,cc,dd,c,.91)}}else{let zz=z+(z<0?d/2:-d/2);for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){let x0=x-w/2+i*w/nx,x1=x0+w/nx,y0=y-h/2+j*h/ny,y1=y0+h/ny;let a=[x0,y0,zz],b=[x1,y0,zz],cc=[x1,y1,zz],dd=[x0,y1,zz];if(z<0)face(a,b,cc,dd,c,.96);else face(b,a,dd,cc,c,.96)}}}
// Ceiling panels; crown and skirting run around all four walls.
for(let i=0;i<8;i++)for(let j=0;j<8;j++){let x=-4+i,z=-4+j;face([x,3.47,z],[x+1,3.47,z],[x+1,3.47,z+1],[x,3.47,z+1],d.ceilingColor,.87)}wallPanel(-4,1.75,0,.12,3.5,8,wall);wallPanel(4,1.75,0,.12,3.5,8,wall);wallPanel(0,1.75,4,8,3.5,.12,wall);wallPanel(-2.8,1.75,-4,2.4,3.5,.12,wall);wallPanel(2.8,1.75,-4,2.4,3.5,.12,wall);wallPanel(0,.49,-4,3.2,.98,.12,wall);wallPanel(0,3.16,-4,3.2,.68,.12,wall);
for(let x of [-3.91,3.91]){box(x,.10,0,.12,.2,8,'#a67d73');box(x,3.41,0,.15,.12,8,'#d1a7a3')}for(let z of [-3.91,3.91]){box(0,.10,z,8,.2,.12,'#a67d73');box(0,3.41,z,8,.12,.15,'#d1a7a3')}
// Window, recessed glass opening and folded curtains.
box(0,.99,-3.96,3.4,.13,.23,pale);box(0,2.82,-3.96,3.4,.13,.18,pale);for(let x of [-1.6,0,1.6])box(x,1.9,-3.96,.105,1.9,.18,pale);box(0,1.91,-3.96,3.2,.075,.14,pale);box(0,1,-3.76,3.55,.12,.46,'#c99a86');box(0,2.97,-3.7,3.8,.07,.08,dark);windowDrapes(d);
shellCount=verts.length/6;rugStart=shellCount;ovalRug();rugEnd=verts.length/6;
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
shadow(0,-.55,1.0,.66,'#b59879');shadow(-2.65,-2.82,1.28,.76,shadeColor(floor,.62));shadow(2.63,-3.18,1.15,.57,shadeColor(floor,.65));shadow(-2.64,2.25,1.01,1.39,shadeColor(floor,.65));shadow(2.7,2.3,.60,.65,shadeColor(floor,.65));shadowEnd=verts.length/6;
// Lounge: soft volumetric sofa with segmented cushions, armrests and throw.
roundBox(-2.65,.30,-2.82,2.16,.53,1.20,.13,shadeColor(sofa,.60));for(let x of [-3.48,-1.82])for(let z of [-3.25,-2.4])box(x,.13,z,.15,.26,.15,dark);roundBox(-2.65,.83,-3.34,2.24,1.03,.43,.21,shadeColor(sofa,.93),7);for(let x of [-3.12,-2.18]){roundBox(x,.60,-2.77,.91,.30,.91,.14,sofa,6);roundBox(x,.91,-3.17,.90,.72,.24,.12,mix(sofa,'#f0b9b9',.13),5)}for(let x of [-3.69,-1.61])roundBox(x,.70,-2.77,.38,.68,1.1,.18,mix(sofa,'#e9a6a1',.13),7);sofaPillows(d.pillows||'Classic pair');roundBox(-2.76,.74,-2.30,.51,.11,.64,.045,'#e4b3a3');for(let i=0;i<5;i++)box(-2.98+i*.11,.803,-2.30,.035,.006,.62,'#c48e91');box(-2.76,.49,-1.99,.51,.44,.055,'#d5a4a0');for(let i=0;i<7;i++)box(-3+i*.08,.25,-1.96,.025,.10,.025,'#e8bdab');
function table(x,z,w,d,h=.76){roundBox(x,h,z,w,.14,d,.055,wood,4);for(let a of [-1,1])for(let b of [-1,1])box(x+a*(w/2-.17),(h-.07)/2,z+b*(d/2-.17),.11,h-.07,.11,dark)}
function book(x,y,z,w,d,c){box(x,y,z,w,.085,d,c);box(x,y+.006,z+.008,w-.04,.058,d-.024,'#e9cdb5')}
function laptop(x,y,z){roundBox(x,y,z,.70,.055,.45,.025,'#3c3043',3);box(x,y+.23,z-.20,.70,.43,.06,'#44364b');box(x,y+.23,z-.164,.62,.35,.009,'#777da7');box(x,y+.24,z-.157,.49,.03,.008,'#dbbdd6');for(let i=0;i<5;i++)box(x-.23+i*.11,y+.031,z+.04,.06,.005,.12,'#6b596b')}
function mug(x,y,z){keepsake('Coffee',x,y,z)}
table(0,-.55,1.72,1.04,.67);book(-.55,.77,-.44,.38,.31,'#a57786');book(-.53,.86,-.44,.34,.27,'#c99c84');laptop(.03,.77,-.74);tableSettings(d);
// Desk, chair, laptop, lamp and books, alongside the window.
table(2.63,-3.18,2.12,1.00,.88);deskStations.forEach((x,i)=>drawWorkstation(x,deskMode(i),laptop));book(2.52,.98,-3.02,.33,.24,'#a09c7f');book(2.53,1.06,-3.02,.28,.20,'#bd8599');mug(3.38,.96,-3.02);
function chair(x,z){roundBox(x,.49,z,.64,.13,.63,.06,'#a47798');for(let a of [-1,1])for(let b of [-1,1])box(x+a*.24,.22,z+b*.24,.07,.44,.07,dark);roundBox(x,.73,z+.26,.65,.31,.15,.07,'#aa809b')};deskStations.forEach(x=>chair(x,deskSeatZ));box(3.29,.99,-3.44,.34,.055,.34,dark);box(3.29,1.19,-3.44,.045,.42,.045,'#ba9375');ellipsoid(3.29,1.48,-3.44,.25,.15,.25,'#ffdfae');
// Bed in rear-left corner, with layered mattress and pillows.
roundBox(-2.64,.28,2.25,1.78,.42,2.65,.08,dark);roundBox(-2.64,.53,2.25,1.67,.27,2.54,.10,'#e4c4bb');roundBox(-2.64,.72,1.93,1.69,.14,1.77,.06,'#d7a767');for(let i=0;i<4;i++)box(-3.28+i*.41,.795,1.93,.035,.006,1.7,'#e5c592');for(let x of [-3.04,-2.24])roundBox(x,.76,3.15,.70,.23,.49,.09,'#f4dbca');roundBox(-2.64,.85,3.58,1.85,1.14,.18,.08,'#815878');roundBox(-1.35,.42,3.05,.62,.75,.62,.05,wood);ellipsoid(-1.26,.88,3.10,.105,.09,.105,'#bc8c79');box(-1.26,1.06,3.10,.037,.24,.037,'#b59669');linenShade(-1.26,1.15,3.10,.16,.18,'#f2c48e');
// Bookshelf along right wall. Real depth and book spine detail.
box(3.76,1.35,.10,.20,2.65,1.74,dark);for(let y of [.15,.80,1.45,2.10,2.73])box(3.43,y,.10,.70,.09,1.85,wood);for(let z of [-.82,1.02])box(3.43,1.43,z,.70,2.7,.11,wood);for(let [id,b] of Object.entries(state.books||{})){let n=Number(id);if(!Number.isInteger(n)||n<0||n>=24)continue;let row=Math.floor(n/8),i=n%8,hh=.34+((i*7+row*3)%5)*.04,z=-.64+i*.19,y=.195+row*.65+hh/2,c=b.color;box(3.36,y,z,.30,hh,.155,c);box(3.205,y+.075,z,.012,.035,.125,'#e8c4a9');box(3.205,y-.09,z,.012,.018,.125,shadeColor(c,.72))}
// Accent chair, low cabinet, rear door, exercise corner.
roundBox(2.7,.37,2.30,.94,.54,.96,.15,'#78566f');ellipsoid(2.7,.94,2.65,.49,.55,.23,'#bc8ba6');roundBox(2.7,.66,2.19,.92,.25,.81,.12,'#c79ab2');ellipsoid(2.68,.93,2.45,.24,.24,.14,'#e7bdad');box(.45,1.23,3.88,1.22,2.46,.13,'#805664');box(.45,1.20,3.78,1.06,2.35,.13,'#6b495e');box(.45,1.20,3.70,.78,1.99,.02,'#805b72');ellipsoid(.84,1.08,3.62,.065,.065,.065,'#e9c092',10,6);
box(-3.56,.55,.03,.66,1.1,1.4,'#976b75');box(-3.56,1.13,.03,.77,.12,1.49,pale);for(let z of [-.37,.41])box(-3.20,.55,z,.035,.79,.64,'#b1838c');book(-3.51,1.24,-.29,.34,.34,'#aa8ab0');box(-3.04,.025,.90,.60,.05,.80,'#7d727e');for(let z of [.75,1.02]){box(-3.04,.09,z,.32,.07,.07,'#c1a3ac');for(let x of [-3.19,-2.89])ellipsoid(x,.10,z,.075,.10,.10,'#68556c',8,5)}
// Standing lamp, pendant, plants and framed landscape art.
function plant(x,z){roundBox(x,.23,z,.47,.46,.47,.035,'#bc8a7c',3);box(x,.47,z,.40,.025,.40,'#5e4147');for(let i=0;i<7;i++){let a=i*2.39,xx=x+Math.cos(a)*.19,zz=z+Math.sin(a)*.19;ellipsoid(xx,.72+(i%3)*.09,zz,.12,.37,.095,i%2?'#779681':'#9fb393',9,6,Math.cos(a)*.65)}}plant(1.68,-3.35);plant(3.25,3.32);plant(-3.35,3.2);
box(-3.68,.07,-3.35,.37,.12,.37,dark);box(-3.68,1.30,-3.35,.065,2.5,.065,'#bb9276');linenShade(-3.68,2.36,-3.35,.31,.32,'#f2cf98');box(.1,3.27,-.4,.075,.40,.075,'#85656b');linenShade(.1,2.78,-.4,.48,.36,'#edc79d');
function art(x,y,w,h,c){box(x,y,-3.89,w,h,.065,'#b18a76');box(x,y,-3.845,w-.07,h-.07,.035,'#e2b59c');if(photoFrames.some(f=>f.x===x&&state.photos?.[f.id]))return;let l=x-w/2+.06,r=x+w/2-.06,b=y-h/2+.06,t=y+h/2-.06,z=-3.812;face([l,b,z],[r,b,z],[r,t,z],[l,t,z],c,[.88,.88,1.1,1.1]);ellipsoid(x+w*.20,y+h*.20,z+.015,w*.084,w*.084,.009,'#fbd3a0',16,8);let cols=['#bd8494','#8b6c8d','#635b77'];for(let j=0;j<3;j++){let zz=z+.021+j*.005,base=b+(2-j)*h*.10;for(let k=0;k<7;k++){let a=l+(r-l)*k/7,bb=l+(r-l)*(k+1)/7,ya=base+h*(.14+.10*Math.sin(k*2.1+j)),yb=base+h*(.14+.10*Math.sin((k+1)*2.1+j));face([a,b,zz],[bb,b,zz],[bb,yb,zz],[a,ya,zz],cols[j],1)}}};art(-2.8,2.15,.85,.80,'#9a7193');art(-1.89,2.3,.50,.56,'#c6939d');art(2.63,2.40,.85,.58,'#776b9a');for(let i=0;i<3;i++){let z=-2.55+i*.66;box(-3.9,2.21,z,.05,.64,.54,'#bf957c');box(-3.86,2.21,z,.022,.54,.44,colors[i]);if(state.photos?.['gallery'+(i+1)])continue;for(let j=0;j<4;j++){let zz=z-.16+j*.10;box(-3.84,2.07+j*.025,zz,.012,.18+j*.04,.09,j%2?'#84698a':'#c29b9d')}ellipsoid(-3.82,2.35,z+.10,.009,.045,.045,'#f4c8a2',12,6)}
// Fabric stitching, blanket plaid, extra shelf foliage and small warm objects.
for(let j=0;j<5;j++)box(-2.76,.808,-2.57+j*.13,.50,.005,.025,'#bb8791');for(let j=0;j<4;j++)box(-2.76,.64-j*.09,-1.955,.50,.021,.008,'#bb8791');
shelfGreenery(d.shelfPlant||'Trailing ivy');
// Bed quilting: inset seams and soft folded edge.
for(let j=0;j<6;j++)box(-2.64,.796,1.12+j*.28,1.62,.006,.018,'#d0ae78');roundBox(-2.64,.80,2.72,1.68,.12,.27,.055,'#e5c592',6);
windowLights(d.fairyLights||'Warm white');
archedBookcase();shelfDetails();windowHerbs();plush(d.sofaFriend||'Sleepy cat',-3.46,.79,-2.71);plush(d.bedFriend||'None',-3.16,.80,1.26,.74);galleryClock();wallpaper(wall,d.wallPattern);
// Wall stickers are dynamic textures.
staticVerts=new Float32Array(verts);gl.bindBuffer(gl.ARRAY_BUFFER,gb);gl.bufferData(gl.ARRAY_BUFFER,staticVerts,gl.STATIC_DRAW);decorKey=JSON.stringify(d)+photoKey();}

// Each pleat belongs to one cloth panel; the two inner edges meet when closed.
function windowDrapes(d){
    const closed=d.curtainPosition==='Closed', half=d.curtainPosition==='Half open';
    const velvet=d.curtainFabric==='Rose velvet', checked=d.curtainFabric==='Lavender gingham';
    const trim=d.curtainTrim||'Gold piping', waves=velvet?8:12;
    for(const side of [-1,1]){
        function cloth(u,v){
            const gather=closed?0:Math.exp(-((v-.65)**2)/.035);
            const width=closed?1.79:half?1.13-.22*gather:.53-.32*gather+.09*v;
            const fold=Math.cos(u*Math.PI*waves);
            return [side*(1.78-(1-u)*width),2.97-v*1.94+.022*v*fold,
                -3.62+.065*fold*(1-.5*gather)+.015*Math.sin(v*7)];
        }
        for(let i=0;i<36;i++)for(let j=0;j<16;j++){
            const u=i/36,v=j/16,right=(i+1)/36,bottom=(j+1)/16;
            const tone=k=>.9+.13*Math.cos(k*Math.PI*waves-.5);
            const gingham=['#dccee6','#c6b3d4','#af97c1'][(Math.floor(i/3)%2)+(Math.floor(j/2)%2)];
            const color=trim==='Gold piping'&&j===15?'#cfac72':velvet?'#bc8292':checked?gingham:'#88afa1';
            face(cloth(u,v),cloth(right,v),cloth(right,bottom),cloth(u,bottom),color,[tone(u),tone(right),tone(right),tone(u)]);
        }
        if(trim==='Pearl fringe')for(let i=0;i<=14;i++){
            const [x,y,z]=cloth(i/14,1);
            ellipsoid(x,y-.022,z+.01,.022,.033,.021,'#f4dec8',8,5);
        }
    }
}

function wallpaper(wall,kind='Botanical sprigs'){
    if(kind==='Botanical sprigs'){botanicalBorder(wall);return}
    if(kind==='Plain')return;
    const ink=mix(wall,'#fff0d8',.34), z=-3.925;
    for(const side of [-1,1])for(let i=0;i<9;i++){
        const x=side*(1.72+i*.26);
        if(kind==='Pinstripes'){
            face([x,.20,z],[x+.022,.20,z],[x+.022,3.34,z],[x,3.34,z],ink,1);
        }else for(let j=0;j<7;j++){
            const y=.47+j*.41+(i%2)*.14;
            for(let k=0;k<4;k++){
                const a=k*Math.PI/2,point=(t,r)=>[x+r*Math.cos(t),y+1.35*r*Math.sin(t),z];
                face([x,y,z],point(a-.78,.014),point(a,.062),point(a+.78,.014),ink,1);
            }
        }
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

// World-space window projection and local lamp falloff, shared by scenery and characters.
const roomLightGLSL=`
uniform float dusk, lamps, curtainLight;
float insideEdge(float value,float radius,float softness){
    return 1.-smoothstep(radius-softness,radius+softness,abs(value));
}
vec3 roomLight(vec3 p){
    if(p.z < -4.15)return vec3(1.);
    float fromGlass=max(0.,p.z+3.95);
    vec2 glass=vec2(p.x-.25*fromGlass,p.y+.49*fromGlass);
    float pane=insideEdge(glass.x,1.54,.16)*insideEdge(glass.y-1.91,.88,.14);
    pane*=mix(.32,1.,smoothstep(.025,.095,abs(glass.x)));
    pane*=mix(.32,1.,smoothstep(.025,.095,abs(glass.y-1.91)));
    float windowFill=1./(1.+.075*dot(p-vec3(0.,2.1,-3.8),p-vec3(0.,2.1,-3.8)));
    vec3 windowColor=mix(vec3(.56,.43,.26),vec3(.42,.38,.87),dusk);
    vec3 ambient=mix(vec3(.86,.88,.89),vec3(.34,.35,.53),dusk);
    vec3 light=ambient+windowColor*curtainLight*(.46*windowFill+.77*pane);
    vec3 a=p-vec3(-1.33,1.28,3.04), b=p-vec3(-3.67,2.39,-3.30);
    vec3 c=p-vec3(3.30,1.45,-3.40), d=p-vec3(.10,2.82,-.40);
    float glow=1./(.85+1.5*dot(a,a))+1./(.95+1.1*dot(b,b))
               +.80/(.8+1.5*dot(c,c))+.66/(1.2+.8*dot(d,d));
    return light+lamps*glow*vec3(.89,.49,.20);
}
`;
function duskAmount(theme){return theme==='Night'?1:theme==='Evening'?.48:theme==='Morning'?.10:0}
const roomLightLocations=new WeakMap();
function bindRoomLights(program,theme,context=gl){const gl=context;
    if(!roomLightLocations.has(program))roomLightLocations.set(program,{
        curtainLight:gl.getUniformLocation(program,'curtainLight'),dusk:gl.getUniformLocation(program,'dusk'),lamps:gl.getUniformLocation(program,'lamps')
    });
    const locations=roomLightLocations.get(program);
    const position=state.decor?.curtainPosition;
    gl.uniform1f(locations.curtainLight,position==='Closed'?.14:position==='Half open'?.62:1);
    gl.uniform1f(locations.dusk,duskAmount(theme));
    gl.uniform1f(locations.lamps,state.lamp?1:0);
}
function roomProgram(){
    return program(
        'attribute vec3 p;attribute vec3 c;uniform mat4 vp;varying vec3 col,worldPos;void main(){gl_Position=vp*vec4(p,1.);col=c;worldPos=p;}',
        'precision mediump float;varying vec3 col,worldPos;uniform vec3 light;'+roomLightGLSL+
        'void main(){gl_FragColor=vec4(col*light*roomLight(worldPos),1.);}'
    );
}
