// A walkable mat beside the cabinet, with one weight set per partner.
const gymMat={x:-2.57,z:-.37,width:1.00,length:1.96};
const gymRack=[-3.64,-1.39,.50,.96];
const plateColors=['#637e84','#986f82'];
function matHeight(x,z){
    if(isLiving())return 0;
    const onMat=Math.abs(x-gymMat.x)<gymMat.width/2 && Math.abs(z-gymMat.z)<gymMat.length/2;
    return onMat ? .026 : 0;
}
function gymPosition(slot){
    return [gymMat.x,0,gymMat.z+(slot===0?-.43:.43)];
}
function gymCorner(){
    const {x,z,width,length}=gymMat;
    const canvas=isAttic()?'#638984':'#746d8e',border=mix(canvas,'#fff3d2',.45);
    roundBox(x,.013,z,width,.026,length,.012,canvas,3);
    for(const side of [-1,1]){
        box(x+side*.46,.027,z,.012,.002,length-.075,border);
        for(const offset of [.87,.925])box(x,.027,z+side*offset,.91,.002,.012,border);
    }
    const [rx,rz]=gymRack,frame='#534755',oak='#b3896b';
    for(const end of [-1,1]){
        const legZ=rz+end*.421;
        box(rx,.048,legZ,.47,.083,.082,frame);
        box(rx-.08,.37,legZ,.069,.72,.068,frame);
        box(rx+.08,.37,legZ,.054,.72,.068,frame);
    }
    for(const y of [.17,.45]){
        box(rx,y,rz,.361,.047,.9,frame);
        for(const side of [-1,1])box(rx+side*.124,y+.038,rz,.032,.057,.9,'#967965');
    }
    roundBox(rx,.746,rz,.465,.068,.938,.024,oak,3);
    // Folded towels and a capped bottle sit on the top shelf.
    for(let j=0;j<2;j++){
        const y=.82+.076*j;
        roundBox(rx,y,rz-.16,.33,.078,.446,.036,j?'#e6c1b4':'#b2cabb',4);
        box(rx+.166,y,rz-.28,.005,.046,.027,'#f6e4cb');
    }
    const bottleZ=rz+.247;
    roundBox(rx,.929,bottleZ,.128,.296,.128,.049,'#64958e',5);
    roundBox(rx,1.087,bottleZ,.091,.058,.091,.016,frame,3);
    box(rx+.064,.945,bottleZ,.006,.044,.075,'#d1ded0');
}
function liftedWeights(){
    let mask=0;
    for(let i=0;i<actors.length;i++){
        if(actors[i].anim==='gym'&&actors[i].pose>.25)mask|=1<<i;
    }
    return mask;
}
function rackWeights(lifted){
    const [x,z]=gymRack;
    for(const slot of [0,1]){
        if(lifted&(1<<slot))continue;
        const y=.263+.28*slot;
        for(const side of [-1,1]){
            const center=z+side*.205;
            box(x,y,center,.031,.031,.25,'#d3cdbe');
            for(const end of [-1,1]){
                const cap=center+end*.1;
                roundBox(x,y,cap,.144,.144,.069,.029,plateColors[slot],3);
                ellipsoid(x,y,cap+end*.035,.035,.035,.009,'#c2b3a0',8,4);
            }
        }
    }
}
