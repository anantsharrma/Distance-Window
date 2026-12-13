// Coordinates are in metres. Keep the east aisle open from the kitchen to the stairs.
const livingDefaults={wallColor:'#c9a595',floorColor:'#bb8762',floorMaterial:'Oak',sofaColor:'#c78d88',ceilingColor:'#ead1b1'};
const diningChairs=[[-3.09,2.71,.55,.63],[-1.33,2.71,.55,.63]];
const livingFixtures=[
    {key:'dining',point:[-2.21,2.35,2.71],radius:.31,color:'#ffcf8b'},
    {key:'reading',point:[-3.02,1.56,-3.32],radius:.29,color:'#ffcd89'},
    {key:'sofa',point:[-2.62,1.14,.84],radius:.18,color:'#ffca91'}
];
function livingPlant(x,y,z,r,color='#bf765f',flowers=false){
    porcelain(x,y,z,r,r*1.48,color);
    ellipsoid(x,y+r*1.41,z,r*.86,r*.07,r*.86,'#5a4239',10,4);
    for(let j=0;j<10;j++){
        const a=j*2.4,h=r*(2.1+(j%4)*.60),dx=r*Math.cos(a),dz=r*Math.sin(a);
        const tip=[x+dx,y+h,z+dz];
        atticBeam([x,y+r,z],tip,.018,.017,'#75815f');
        ellipsoid(...tip,r*.55,r*.92,r*.37,j%2?'#6a8865':'#92a470',8,5,-.91*Math.cos(a));
        if(flowers&&j%2===0)for(let k=0;k<5;k++)
            ellipsoid(tip[0]+r*.31*Math.cos(k*1.26),tip[1]+r*(.62+.31*Math.sin(k*1.26)),tip[2],r*.26,r*.25,r*.23,'#ffdbcf',7,4);
    }
}
function livingShell(d,wallPanel){
    const wall=d.wallColor;
    const nook=windowNook();
    if(!nook)wallPanel(0,1.75,-4,8,3.5,.12,wall);
    else wallPanel(3.25,1.75,-4,1.50,3.5,.12,wall);
    wallPanel(0,1.75,4,8,3.5,.12,wall);
    if(nook)wallPanel(4,1.75,0,.12,3.5,8,wall);
    wallPanel(-4,1.75,-3.52,.12,3.5,.96,wall);
    wallPanel(-4,1.75,2.49,.12,3.5,3.02,wall);
    wallPanel(-4,.23,-1.03,.12,.46,4.02,wall);
    wallPanel(-4,3.23,-1.03,.12,.54,4.02,wall);
    // The ceiling stops at the stairwell. A high soffit hides the upper landing.
    box(-.97,3.52,0,6.06,.10,8,d.ceilingColor);
    box(3.03,3.52,1.29,1.94,.10,5.42,d.ceilingColor);
    box(3.03,4.39,-2.70,1.94,.12,2.6,'#815445');
    box(3.03,3.93,-3.96,1.94,1,.12,wall);
    box(3.96,3.94,-2.7,.12,1,2.6,wall);
    box(2.05,3.94,-2.7,.09,1,2.6,wall);
    box(3,3.94,-1.4,2,1,.09,wall);
    for(const side of [-1,1]){
        if(nook||side<0)box(side*3.9,.088,0,.12,.17,8,'#906453');
        if(!nook||side>0)box(0,.088,side*3.9,8,.17,.12,'#906453');
    }
    for(const z of [-3.04,-1.74,-.32,.98])box(-3.91,1.72,z,.12,2.60,.09,'#714c50');
    for(const y of [.45,2.55,2.98])box(-3.91,y,-1.03,.12,.078,4.10,'#875d59');
    box(-3.74,.45,-1.03,.47,.10,4.26,'#d9a779');
    box(-3.58,3.14,-1.03,.06,.07,4.55,'#714941');
    const first=verts.length;
    windowDrapes(d);
    for(let j=first;j<verts.length;j+=6){
        const x=verts[j];
        verts[j]=verts[j+2]+.02;verts[j+1]=3.12+(verts[j+1]-2.97)*1.34;verts[j+2]=-1.03-x*1.24;
    }
    kitchenBay(d,wallPanel);
    wallpaper(wall,d.wallPattern);
}
function livingSofa(d){
    const fabric=d.sofaColor,edge=mix(fabric,'#ffe4c6',.28);
    for(const x of [-1.97,.49])for(const z of [.36,1.11])box(x,.17,z,.10,.30,.10,'#754f44');
    roundBox(-.74,.38,.76,2.78,.43,1.1,.17,fabric);
    roundBox(-.74,.857,1.11,2.72,.84,.35,.16,fabric);
    for(const x of [-1.51,-.74,.03]){
        roundBox(x,.635,.66,.77,.26,.91,.12,edge);
        roundBox(x,.96,1.00,.78,.64,.30,.145,mix(fabric,'#ffe4c6',.13));
        for(const k of [-1,1])ellipsoid(x+k*.18,1.02,.845,.032,.033,.016,fabric,8,5);
    }
    for(const x of [-2.02,.54])roundBox(x,.74,.74,.36,.77,1.16,.17,fabric,6);
    const first=verts.length;
    sofaPillows(d.pillows||'Classic pair');
    plush(d.sofaFriend||'Sleepy cat',-3.46,.77,-2.71,.85);
    for(let j=first;j<verts.length;j+=6){
        verts[j]=-.74-(verts[j]+2.65)*1.13;
        verts[j+2]=.56-(verts[j+2]+2.71);
    }
    // A knitted throw hangs over one arm, ending in individual tassels.
    for(let j=0;j<12;j++){
        const z=.29+j*.064,c=j%4?'#efcd9f':'#c78b70';
        roundBox(-2.01,1.132,z,.42,.048,.067,.02,c,2);
        box(-2.227,.85,z,.036,.56,.066,c);
        box(-2.227,.526,z,.025,.095,.021,'#f6d4ae');
    }
}
function livingTV(d){
    const oak='#9b6449',cream='#f2ce99';
    for(const x of [-2.17,.67])for(const z of [-3.75,-3.35])box(x,.125,z,.087,.23,.087,oak);
    roundBox(-.74,.4,-3.56,3.33,.46,.63,.054,oak,3);
    roundBox(-.74,.65,-3.56,3.42,.086,.69,.036,'#d69c68',3);
    for(const x of [-1.87,.39]){
        roundBox(x,.4,-3.23,.99,.39,.04,.018,'#be855d',2);
        for(let i=0;i<11;i++)box(x-.42+i*.084,.4,-3.202,.023,.34,.018,oak);
        box(x,.49,-3.17,.21,.028,.048,cream);
    }
    box(-.74,.4,-3.235,1.07,.375,.018,'#4f393d');
    roundBox(-.74,.31,-3.19,.7,.12,.1,.036,'#312b35',3);
    box(-.48,.31,-3.136,.035,.014,.01,'#f9dfa7');
    if(!windowNook())for(const x of [-1.64,.16])atticBeam([x,.82,-3.57],[x-.15,.70,-3.38],.04,.047,'#352c3c');
    // A single flat face keeps the entire display ahead of its frame in canvas mode.
    if(soft)box(-.74,1.49,-3.58,2.56,1.44,.092,'#302638');
    else roundBox(-.74,1.49,-3.58,2.56,1.44,.092,.044,'#302638',4);
    livingPlant(-2.19,.69,-3.39,.122,'#e4b098',true);
    plush('Honey bear',.69,.69,-3.44,.68);
    box(-.74,2.99,-3.73,3.36,.09,.37,'#b88358');
    livingPlant(-2.13,3.04,-3.72,.095);
    for(let i=0;i<7;i++)box(-1.86+i*.09,3.17,-3.72,.079,.26+.045*Math.sin(i),.19,['#c8887c','#9f948c','#946880'][i%3]);
    plush('Rose rabbit',.63,3.035,-3.70,.65);
    const kind=d.fairyLights||'Warm white';
    if(kind!=='None'){
        const at=i=>[-2.43+i*.188,2.89-.345*Math.sin(i*Math.PI/18),-3.43];
        for(let j=0;j<=18;j++){
            const [x,y,z]=at(j);
            if(j)atticBeam(at(j-1),at(j),.014,.012,'#795550');
            if(j%2)continue;
            const color=fairyPalette(kind)[j%4?0:1];
            atticBulb(x,y-.042,z,color);
            for(let k=0;k<5;k++){
                const tip=(n,r)=>[x+Math.sin(n*Math.PI/5)*r,y-.042+Math.cos(n*Math.PI/5)*r,z+.012];
                face(tip(k*2-1,.035),tip(k*2,.082),tip(k*2+1,.035),[x,y-.042,z],color,1);
            }
        }
    }
}
function livingLibrary(d){
    const oak='#a57153',cream='#ffdfb6';
    // Small library to the right of the screen.
    for(const x of [1.12,2.13])box(x,1.19,-3.63,.075,2.34,.51,oak);
    for(let j=0;j<5;j++)box(1.625,.17+.54*j,-3.63,1.09,.073,.55,'#c48a5d');
    for(let i=0;i<24;i++){
        const [x,y,z,h]=livingBook(i);
        if(!state.books?.[i]&&i%8>4)continue;
        box(x,y,z-.13,.098,h,.24,state.books?.[i]?.color||['#9c7182','#818c86','#cd9c72','#815569'][i%4]);
        box(x,y-h*.24,z-.005,.087,.02,.008,cream);
    }
    if(d.shelfPlant!=='None')livingPlant(1.61,2.37,-3.63,.19,'#ae7359',d.shelfPlant==='Flowering vine');
    plush('Rose rabbit',1.56,1.833,-3.58,.86);
}
function readingLight(){
    const oak='#a57153';
    box(-3.02,.12,-3.32,.41,.10,.41,oak);
    box(-3.02,.83,-3.32,.053,1.47,.053,'#ba8d62');
    linenShade(-3.02,1.40,-3.32,.31,.36,'#ffd598');
}
function livingBook(i){
    const row=Math.floor(i/8),h=.28+(i*7%5)*.041;
    return [1.224+i%8*.114,.207+row*.54+h*.5,-3.37,h];
}
function livingFurniture(d,table,book,shadow){
    partMesh('sofa',()=>{
    shadow(-.74,.74,1.54,.71,'#9b7159');
    shadow(-.74,-.94,.94,.54,'#a87759');
    });
    partMesh('dining',()=>shadow(-2.21,2.71,.77,.72,'#865c48'));
    shadowEnd=verts.length/6;
    partMesh('tv',()=>livingTV(d));
    partMesh('books',()=>livingLibrary(d));
    partMesh('lamp',readingLight);
    livingKitchen(d);
    partMesh('sofa',()=>{
    livingSofa(d);
    table(-.74,-.94,1.6,.82,.53);
    const first=verts.length;
    tableSettings(d);
    for(let j=first;j<verts.length;j+=6){verts[j]-=.84;verts[j+1]-=.14;verts[j+2]-=.39}
    livingPlant(-1.34,.61,-1.02,.10,'#d8b4a7',true);
    book(-.94,.64,-1.14,.33,.25,'#965764');
    });
    partMesh('side',()=>{
    table(-2.62,.84,.57,.62,.68);
    porcelain(-2.62,.75,.84,.13,.27,'#9e7066');
    linenShade(-2.62,1.01,.84,.22,.25,'#ffce8a');
    });
    loungeDetails(d);
    if(windowNook())box(-3.74,1.38,-1.03,.47,.08,4.26,'#d9a779');
    livingPlant(-3.69,windowNook()?1.43:.51,-2.3,.14);
    livingPlant(-3.69,windowNook()?1.43:.51,.15,.12,'#af7c87',true);
    livingStairs(d);livingGallery();
}
