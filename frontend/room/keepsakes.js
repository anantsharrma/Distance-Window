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
    // Reserve clear patches between the place settings and behind the laptops.
    const trays=isLiving()?{
        Windowsill:[-3.67,.51,-.78,.23,.80],
        'Coffee table':[-.846,.603,-.821,.42,.19],
        Counter:[1.54,1.005,3.69,.46,.25]
    }:{
        Windowsill:[0,1.062,-3.74,1.78,.27],
        Desk:[1.98,.952,-3.422,.69,.31],
        Bedside:isAttic()?[-3.22,.798,3.358,.45,.19]:[-1.54,.798,3.04,.20,.50]
    };
    for(const [place,[x,y,z,width,depth]] of Object.entries(trays)){
        const gifts=state.gifts.filter(g=>g.spot===place);
        if(!gifts.length)continue;
        const cols=Math.min(gifts.length,Math.max(1,Math.ceil(Math.sqrt(gifts.length*width/depth))));
        const rows=Math.ceil(gifts.length/cols),scale=Math.min(1,width/(cols*.36),depth/(rows*.25));
        gifts.forEach((gift,i)=>{
            const gx=x+((i%cols)-(cols-1)/2)*.36*scale;
            const gz=z+(Math.floor(i/cols)-(rows-1)/2)*.25*scale;
            const pos=[gx,y,gz];
            visit(gift,...(isLiving()?atPart(surfacePart(place),pos):pos),scale);
        });
    }
}
function viewPlacedGift(id){
    forEachPlacedGift((gift,x,y,z,scale)=>{
        if(gift.id!==id)return;
        // Stand on the clear side of each surface, above the tabletop.
        if(isLiving())cam=atPart(surfacePart(gift.spot),gift.spot==='Windowsill'?[-2.68,1.07,z+.28]:
            gift.spot==='Counter'?[1.57,1.57,2.54]:[.56,1.21,-.92]);
        else if(gift.spot==='Desk')cam=[x-.22,y+1.13,-2.34];
        else if(gift.spot==='Bedside')cam=isAttic()?[-2.47,1.48,3.56]:[-.65,y+.50,z+.12];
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
    for(const item of state.letters||[]){
        if(holdingLetter(item))continue;
        const {x,y,z}=visibleLetter(item);
        envelopeMesh(x,y,z);
    }
}
