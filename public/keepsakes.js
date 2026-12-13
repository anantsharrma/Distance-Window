// Stored package names are stable. Opening a package uses the existing pair connection.
const roomPackages={living:'Living room',apartment:'Bedroom',attic:'Starlight attic'};
const atticDefaults={wallColor:'#b3805e',floorColor:'#c29570',floorMaterial:'Oak',sofaColor:'#87998b',ceilingColor:'#bc8764'};
const atticOptions={
    nightSky:['Skylight view','Milky Way','Crescent moon','Constellations'],
    loftFlowers:['Rafter garden','Wisteria','Wild roses','Green ivy','None'],
    quilt:['Bed quilt','Sea glass','Dusty rose','Blue dusk'],
    lanterns:['Bedside lanterns','Amber glass','Blush glass','Moonstone']
};
function activePackage(){return state.package||'apartment'}
function isAttic(){return activePackage()==='attic'}
function isLiving(){return activePackage()==='living'}
function floorDefaults(){return isAttic()?atticDefaults:isLiving()?livingDefaults:decorDefaults}
function roomOptions(){
    if(isAttic())return {...atticOptions,...furnishings};
    const {bedFriend,tableCup,tableSnack,...both}=furnishings;
    return isLiving()?{
        television:['TV screen','Moonlit castle','Sunset hills','Off'],
        kitchen:['Kitchen cabinets','Sage','Ivory','Blueberry'],
        ...both,tableCup,tableSnack
    }:{...both,bedFriend};
}
function visitChanged(){
    delivery=null;letterFlow=null;
    if($('postbox').open)$('postbox').close();
    clearPhotoTextures();outsideKey='';decorKey='';quiltKey='';quiltVertices=[];
    resetView();
    if(panel)renderPanel();
    toast('You’re in the '+roomPackages[activePackage()]);
}
function atticQuilt(d){return {'Sea glass':'#89b6aa','Dusty rose':'#c58b99','Blue dusk':'#8291ba'}[d.quilt]||'#89b6aa'}

// Coordinates are in metres. Keep the east aisle open from the kitchen to the stairs.
const livingDefaults={wallColor:'#c9a595',floorColor:'#bb8762',floorMaterial:'Oak',sofaColor:'#c78d88',ceilingColor:'#ead1b1'};
const livingObstacles=[
    [-.74,.74,2.95,1.19],[-.74,-.94,1.68,.88],[-.74,-3.55,3.46,.67],
    [-3.02,-3.33,.69,.69],[1.65,-3.57,1.15,.73],[-3.62,-1.05,.57,4.1],
    [-2.21,2.71,1.30,1.27],[1.46,3.52,4.78,.86],[3.54,2.17,.86,1.96],
    [3.28,-1.72,1.35,4.5],[2.29,-3.27,.77,1.38],[-2.62,.84,.60,.65]
];
const diningChairs=[[-3.09,2.71,.55,.63],[-1.33,2.71,.55,.63]];
const livingFixtures=[
    {key:'main',point:[-2.21,2.35,2.71],radius:.31,color:'#ffcf8b'},
    {key:'main',point:[-3.02,1.56,-3.32],radius:.29,color:'#ffcd89'},
    {key:'main',point:[-2.62,1.14,.84],radius:.18,color:'#ffca91'}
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
    wallPanel(0,1.75,-4,8,3.5,.12,wall);
    wallPanel(0,1.75,4,8,3.5,.12,wall);
    wallPanel(4,1.75,0,.12,3.5,8,wall);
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
        box(side*3.9,.088,0,.12,.17,8,'#906453');
        box(0,.088,side*3.9,8,.17,.12,'#906453');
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
    for(const x of [-1.64,.16])atticBeam([x,.82,-3.57],[x-.15,.70,-3.38],.04,.047,'#352c3c');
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
    box(-3.02,.12,-3.32,.41,.10,.41,oak);
    box(-3.02,.83,-3.32,.053,1.47,.053,'#ba8d62');
    linenShade(-3.02,1.40,-3.32,.31,.36,'#ffd598');
}
function livingBook(i){
    const row=Math.floor(i/8),h=.28+(i*7%5)*.041;
    return [1.224+i%8*.114,.207+row*.54+h*.5,-3.37,h];
}
function livingFurniture(d,table,book,shadow){
    shadow(-.74,.74,1.54,.71,'#9b7159');
    shadow(-.74,-.94,.94,.54,'#a87759');
    shadow(-2.21,2.71,.77,.72,'#865c48');
    shadowEnd=verts.length/6;
    livingSofa(d);livingTV(d);livingKitchen(d);
    table(-.74,-.94,1.6,.82,.53);
    const first=verts.length;
    tableSettings(d);
    for(let j=first;j<verts.length;j+=6){verts[j]-=.84;verts[j+1]-=.14;verts[j+2]-=.39}
    livingPlant(-1.34,.61,-1.02,.10,'#d8b4a7',true);
    book(-.94,.64,-1.14,.33,.25,'#965764');
    table(-2.62,.84,.57,.62,.68);
    porcelain(-2.62,.75,.84,.13,.27,'#9e7066');
    linenShade(-2.62,1.01,.84,.22,.25,'#ffce8a');
    livingPlant(-3.69,.51,-2.3,.14);
    livingPlant(-3.69,.51,.15,.12,'#af7c87',true);
    livingStairs(d);livingGallery();
}

function livingKitchen(d){
    const paint={Sage:'#93a590',Ivory:'#e8ceab',Blueberry:'#727a9c'}[d.kitchen]||'#93a590';
    const trim=mix(paint,'#fff5d6',.21),brass='#deae66',oak='#aa7955';
    const counter='#f0d7ae';
    // Tiled backsplash and recessed panel doors.
    for(let row=0;row<5;row++)for(let i=0;i<12;i++){
        box(.013+i*.321,1.09+row*.169,3.917,.311,.159,.026,(i+3*row)%7?'#eac6ac':'#f2d4bf');
    }
    for(const upper of [false,true]){
        const y=upper?2.30:.47,h=upper?.84:.89,z=upper?3.702:3.563,front=upper?3.49:3.173;
        box(1.545,y,z,3.25,h,upper?.4:.75,paint);
        for(let i=0;i<5;i++){
            const x=.26+i*.644;
            box(x,y,front,.62,h-.036,.049,trim);
            box(x,y,front-.026,.513,h-.164,.028,paint);
            box(x,y+(upper?-.29:.29),front-.06,.172,.03,.045,brass);
        }
    }
    box(1.54,.952,3.552,3.31,.087,.826,counter);
    box(1.54,1.829,3.662,3.26,.068,.48,oak);
    box(1.54,1.786,3.635,3.20,.014,.15,'#ffe8b9');
    // Enamel hob, saucepan, sink and arched faucet.
    roundBox(2.56,1.006,3.53,.83,.031,.55,.013,'#443946',3);
    for(const x of [2.35,2.76]){
        ellipsoid(x,1.028,3.52,.179,.012,.178,'#9f7c68',18,4);
        ellipsoid(x,1.033,3.52,.15,.012,.15,'#4e4446',18,4);
    }
    const roles=kitchenRoles(),potZ=roles?3.33:3.50;
    porcelain(2.36,1.036,potZ,.17,.175,'#bf6958');
    box(2.06,1.18,potZ,.30,.049,.072,oak);
    if(roles){
        // Pull-out oak plinth brings both cooks up to counter height.
        const middle=roles===2?1.905:2.36,width=roles===2?1.68:.77;
        roundBox(middle,cookStep/2,2.89,width,cookStep,.50,.033,oak,3);
        roundBox(middle,cookStep-.024,2.89,width+.029,.049,.51,.019,'#e1ac72',3);
        box(middle,.113,2.63,.207,.026,.034,brass);
        ellipsoid(2.36,1.187,potZ,.155,.012,.155,'#ecaa55',16,6);
        for(let i=0;i<9;i++)ellipsoid(2.36+.109*Math.sin(i*2.4),1.194,potZ+.105*Math.cos(i*2.4),.023,.011,.018,i%2?'#719654':'#e46d46',8,4);
    }else{
        ellipsoid(2.36,1.21,potZ,.174,.052,.174,'#f3c496',16,6);
        box(2.36,1.27,potZ,.076,.059,.076,brass);
    }
    if(roles===2){
        roundBox(1.45,1.016,3.31,.62,.04,.34,.018,'#c18b58',3);
        ellipsoid(1.45,1.044,3.31,.182,.024,.139,'#f4d4a2',16,6);
        for(const x of [1.21,1.69])ellipsoid(x,1.069,3.41,.043,.042,.052,'#ffe1ab',9,5);
    }
    roundBox(.58,1.001,3.52,.79,.022,.55,.01,'#d6b696',2);
    roundBox(.58,1.014,3.52,.69,.019,.45,.008,'#7d7e80',3);
    const faucet=i=>[.58,1.23+.145*Math.sin(i*Math.PI/12),3.696+.127*Math.cos(i*Math.PI/12)];
    box(.58,1.116,3.823,.044,.23,.044,brass);
    for(let i=0;i<12;i++)atticBeam(faucet(i),faucet(i+1),.041,.042,brass);
    livingPlant(1.1,1.0,3.76,.094,'#a75b46');
    // Rounded mint refrigerator, grocery notes and brass handles.
    roundBox(3.50,1.18,2.88,.819,2.36,1.13,.11,paint,5);
    for(const [y,h] of [[.44,.81],[1.62,1.49]]){
        roundBox(3.107,y,2.88,.172,h,1.091,.079,trim,4);
        roundBox(3.004,y,2.459,.059,h*.57,.061,.027,brass,3);
    }
    for(let i=0;i<3;i++){
        box(3.013,1.39+.16*i,2.78+i*.125,.018,.215,.182,i?'#ffe6b0':'#eda6a2');
        ellipsoid(2.99,1.48+.16*i,2.78+i*.125,.022,.037,.037,i?'#bc6859':'#95a389',8,5);
    }
    box(3.52,.48,1.71,.75,.93,1.08,paint);
    box(3.52,.97,1.71,.82,.077,1.14,counter);
    roundBox(3.42,1.21,1.55,.39,.427,.49,.084,'#c47b67',4);
    box(3.219,1.206,1.55,.038,.24,.33,'#4e4149');
    box(3.14,1.045,1.55,.208,.04,.37,oak);
    porcelain(3.129,1.065,1.55,.073,.11,'#ffdbac');
    // Dining table and pendant.
    roundBox(-2.21,.896,2.71,1.25,.104,1.31,.049,'#c99163',5);
    roundBox(-2.21,.471,2.71,.244,.86,.244,.09,oak);
    roundBox(-2.21,.086,2.71,.71,.12,.75,.056,oak);
    box(-2.21,.951,2.71,.24,.006,1.305,'#cb8d82');
    livingPlant(-2.21,.96,2.965,.115,'#edd5a8',true);
    if(activePair()==='Dinner for two'){
        porcelain(-2.21,.96,2.44,.056,.116,'#f9c891');
        ellipsoid(-2.21,1.103,2.44,.016,.037,.016,'#ffe495',10,5);
        for(const x of [-2.58,-1.84])porcelain(x,.95,2.98,.062,.116,'#bc8295');
    }
    for(let i=0;i<2;i++){
        const [x,z]=diningChairs[i],sign=i?1:-1;
        for(const a of [-1,1])for(const b of [-1,1])box(x+.206*a,.25,z+.23*b,.054,.49,.054,oak);
        box(x-sign*.206,.193,z,.051,.055,.49,oak);
        roundBox(x,.488,z,.55,.127,.63,.054,oak,4);
        roundBox(x,.641,z,.54,.198,.59,.04,trim,4);
        roundBox(x+sign*.241,.969,z,.091,.74,.58,.042,oak,4);
        ellipsoid(x-sign*.49,.958,z,.184,.012,.201,trim,16,4);
        ellipsoid(x-sign*.49,.966,z,.153,.013,.174,'#fae1b8',16,4);
    }
    box(-2.21,2.97,2.71,.023,1, .023,oak);
    linenShade(-2.21,2.17,2.71,.366,.36,'#f3c381');
}

// Original procedural prints for the TV and skyline, cached with the active
// floor's texture set. The TV display is unlit so it shines at night.
function paintView(kind,theme){
    const city=kind==='city',castle=kind==='Moonlit castle';
    const image=document.createElement('canvas'),w=image.width=768,h=image.height=city?512:432;
    const c=image.getContext('2d'),night=castle||city&&theme==='Night';
    let seed=617;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    const gradient=c.createLinearGradient(0,0,0,h);
    const stops=castle?['#201246','#564699','#dd849c','#352459']:night?['#0b183a','#293867','#795780','#222541']:
        theme==='Day'&&city?['#77b9d8','#cee3ed','#fce7c9','#ac9996']:['#72528d','#e5818f','#ffce8b','#87577e'];
    stops.forEach((col,i)=>gradient.addColorStop([0,.4,.68,1][i],col));
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    function disc(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
    function glow(x,y,r,color){
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color+'bd');g.addColorStop(1,color+'00');disc(x,y,r,g);
    }
    if(night)for(let j=0;j<570;j++){
        const x=rand()*w,y=rand()*h*.61;
        disc(x,y,.19+rand()*1.05,'#fff5dd');if(j%24===0)glow(x,y,6,'#ffdcaf');
    }
    glow(174,100,93,'#ffb988');disc(174,100,night?24:40,'#fff3ca');
    if(city){
        for(let layer=0;layer<4;layer++){
            for(let x=-14;x<w;){
                const width=27+rand()*45,y=200+layer*74-rand()*137;
                c.fillStyle=(night?['#55547b','#383967','#272949','#161d37']:['#a797a2','#877e90','#716680','#4f506a'])[layer];
                c.fillRect(x,y,width,h);
                if(rand()>.5){c.fillRect(x+width*.16,y-13,width*.63,13);c.fillRect(x+width*.39,y-33,2,33)}
                for(let k=x+5;k<x+width-6;k+=8)for(let b=y+7;b<h;b+=12)if(rand()<.32){
                    c.fillStyle=rand()<.7?'#ffc68a':'#c9d9f6';c.fillRect(k,b,3+rand()*2,5);
                    if(night&&rand()<.13)glow(k+1,b,11,'#ffb277');
                }
                x+=width+3;
            }
        }
        if(night)for(let i=0;i<850;i++){
            const x=rand()*w,y=rand()*h;c.fillStyle='#c2dafa33';c.fillRect(x,y,.5+rand(),rand()**5*22+1);
        }
    }else{
        for(let layer=0;layer<5;layer++){
            for(let x=0;x<w;x++){
                const y=262+layer*33+26*Math.sin(x*.019+layer*1.8)+22*Math.sin(x*.007+layer)+rand()*6;
                c.fillStyle=['#a26c9e','#765597','#543e7e','#34295d','#201c40'][layer];
                c.fillRect(x,y,1,h);
            }
        }
        if(castle)for(const [x,y,r] of [[380,143,54],[316,199,33],[459,180,32],[261,242,25],[520,232,22],[406,225,30],[348,218,22]]){
            c.fillStyle='#35204d';c.fillRect(x-r,y,r*2,337-y);
            c.fillStyle='#4d3371';c.fillRect(x-r,y,r*.75,337-y);
            c.beginPath();c.moveTo(x-r-9,y);c.lineTo(x,y-r*2.4);c.lineTo(x+r+9,y);c.fillStyle='#231846';c.fill();
            c.fillStyle='#ffc073';c.fillRect(x-1,y-r*2.4-11,2,17);glow(x,y-r*2.4-10,10,'#ffd198');
            for(let j=x-r+7;j<x+r-4;j+=12)for(let t=y+8;t<332;t+=24)if(rand()>.37){
                c.fillStyle='#ffd492';c.fillRect(j,t,4,10);glow(j,t+3,11,'#fa917b');
            }
        }
        for(let i=0;i<140;i++){
            const x=rand()*w,y=340+rand()*78-70*Math.abs(x/w-.5);
            c.fillStyle='#191633';for(let k=0;k<14;k++)c.fillRect(x-k,y+k*5,2*k+1,100);
        }
        for(let i=0;i<95;i++)glow(rand()*w,350+rand()*80,2+6*rand(),'#f6b4b3');
    }
    return image;
}
function livingViews(theme){
    const tv=televisionProgram();
    if(tv!=='Off'){
        const tex=surfaceTexture('screen',tv,()=>paintView(tv,theme));
        const z=-3.525;
        billboard([-.74,1.49,z],1,tex,[1,1,1],0,[[-1.97,.815,z,0,1],[.49,.815,z,1,1],[.49,2.165,z,1,0],[-1.97,2.165,z,0,0]]);
    }
    const win=surfaceTexture('skyline',theme,()=>paintView('city',theme));
    const x=-3.975;
    // Split the wide window for the canvas renderer, which clips whole quads.
    if(soft){
        for(let i=0;i<12;i++){
            const u=i/12,v=(i+1)/12,z=1.11-u*4.28,end=1.11-v*4.28;
            billboard([x,1.7,z],1,win,[1,1,1],0,[[x,.35,z,u,1],[x,.35,end,v,1],[x,3.08,end,v,0],[x,3.08,z,u,0]]);
        }
        return;
    }
    billboard([x,1.7,-1.03],1,win,[1,1,1],0,[[x,.35,1.11,0,1],[x,.35,-3.17,1,1],[x,3.08,-3.17,1,0],[x,3.08,1.11,0,0]]);
}

const livingFrames=[
    {id:'sofa',name:'Dining nook · large',wall:'rear',x:-2.87,y:2.12,w:.78,h:.86},
    {id:'little',name:'Dining nook · small',wall:'rear',x:-1.98,y:2.55,w:.54,h:.50},
    {id:'desk',name:'Dining nook · portrait',wall:'rear',x:-1.93,y:1.80,w:.50,h:.56},
    ...Array.from({length:3},(_,i)=>({id:'gallery'+(i+1),name:'Staircase · frame '+(i+1),wall:'right',z:-.16-i*.91,y:1.93+i*.47,w:.56,h:.62}))
];
const livingStickers=[
    {id:'accent',name:'Over the fridge',wall:'right',z:2.82,y:2.95,w:.67,h:.67},
    {id:'bed',name:'Near the dining table',wall:'rear',x:-.92,y:2.15,w:.74,h:.74},
    {id:'cabinet',name:'By the window',wall:'left',z:2.21,y:2.33,w:.98,h:.98},
    {id:'door',name:'Above the lamp',x:-2.97,y:2.46,w:.72,h:.72}
];
function floorFrames(){return isLiving()?livingFrames:photoFrames}
function floorStickers(){return isLiving()?livingStickers:stickerSlots}
function livingGallery(){
    for(const f of livingFrames){
        const rear=f.wall==='rear',w=f.w,h=f.h;
        const layer=(depth,width,height,color,dy=0)=>{
            if(rear)box(f.x,f.y+dy,3.89-depth,width,height,.036,color);
            else box(3.89-depth,f.y+dy,f.z,.036,height,width,color);
        };
        layer(0,w+.17,h+.17,'#965e46');
        layer(.028,w+.095,h+.095,'#f2debc');
        if(!state.photos?.[f.id]){
            const dusk=f.id==='little'||f.id==='gallery2';
            layer(.05,w,h,dusk?'#685986':f.id==='desk'||f.id==='gallery3'?'#d09972':'#a78ba2');
            for(let j=0;j<3;j++)layer(.07+j*.02,w,h*(.43-j*.10),(dusk?['#9092bb','#716185','#423f67']:['#dca680','#86677e','#664962'])[j],-h*(.285+j*.05));
            if(rear)ellipsoid(f.x+.085,f.y+.12,3.81,.085,.085,.012,'#ffe2a2');
            else ellipsoid(3.81,f.y+.12,f.z+.085,.012,.085,.085,'#ffe2a2');
        }
    }
}
function roomChairs(){return isLiving()?diningChairs:activePair()==='Make out on the desk'?[]:chairObstacles}
function livingGoal(avatar,slot,kind,key){
    const activity=current(avatar),side=slot?1:-1;
    if(kind==='Sit together'||kind==='Sit on sofa together'||(!kind&&['Resting','Sleeping'].includes(activity))){
        const x=-.74+side*.40;
        return {key,mode:'sit',anim:kind?'sit':'rest',lounge:true,heading:Math.PI,
            approach:[x,0,-.116],end:[x,.765-.151*actorScale(slot),.355]};
    }
    if(kind){
        const grip=['Hug','Kiss','Hold hands'].includes(kind);
        const point=pairDestination(kind,slot);
        const approach=kind==='Hold hands'?.42:grip?.62:.54;
        return {key,anim:pairGestures[kind]||'sit',mode:'pair',
            approach:[1.60+side*approach,0,1.07],end:[1.60+point[0],0,point[2]+.13],
            heading:grip?-side*Math.PI/2:0};
    }
    const roam=activity==='Walking',point=roam?livingWalk[slot?3:0]:[1.55,0,slot?.71:-.68];
    return {key,anim:activities[activity]?.anim||'idle',mode:roam?'roam':'stand',approach:point,end:point,heading:0};
}
const livingWalk=[[1.63,0,.67],[1.38,0,-2.18],[-1.77,0,-2.08],[-2.75,0,-.47],[1.51,0,-1.96],[1.54,0,2.36]];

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
        atticBulb(...pt,fairyPalette(d.fairyLights)[i%2]);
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

// Only the live floor owns geometry. The next snapshot stays plain data until
// the camera fades, then the same renderer and actor rigs are reused.
let travel=null;
const floorViews={
    living:[
        ['TV & sofa',[1.42,1.80,1.5],[-.84,1.4,-2.0]],
        ['Kitchen',[1.40,1.72,-1.20],[1.32,1.43,3.75]],
        ['Dining nook',[1.34,1.65,1.44],[-2.3,1.1,2.73]],
        ['Staircase',[.71,1.6,1.76],[3.07,1.52,-1.35]]
    ],
    apartment:[
        ['Bed',[.2,1.75,-.22],[-2.65,1.11,2.2]],
        ['Desk',[.36,1.62,.1],[3.18,1.18,-2.80]],
        ['Attic ladder',[.32,1.45,-.92],[1.63,1.59,3.35]]
    ],
    attic:[
        ['Skylight',[1.22,1.61,-1.48],[-2.01,2.78,2.24]],
        ['Trapdoor',[.14,1.65,.63],[1.62,.28,3.3]]
    ]
};
function floorPanel(){
    const here=activePackage(),order=['living','apartment','attic'];
    const buttons=order.map((key,i)=>{
        const delta=i-order.indexOf(here);
        if(Math.abs(delta)>1)return '';
        const route=i===2||isAttic()?'ladder':'stairs';
        if(!delta)return '<div class="here"><span>●</span>'+roomPackages[key]+' · Here</div>';
        return '<button data-floor="'+key+'"><span>'+(delta>0?'↑':'↓')+'</span><b>'+roomPackages[key]+
            '</b><small>'+(delta>0?'Up':'Down')+' the '+route+'</small></button>';
    }).reverse().join('');
    const views=floorViews[here].map(([name],i)=>'<button data-look="'+i+'">'+name+'</button>').join('');
    return '<h2>Our home</h2><div class="floors">'+buttons+'</div><p>You move together. Each floor keeps its own decorations, gifts and letters. Moving ends the current invitation.</p><h3>Look around</h3><div class="look-around">'+views+'</div>';
}
function wireFloors(el){
    for(const button of el.querySelectorAll('[data-look]'))button.onclick=()=>{
        const [,eye,point]=floorViews[activePackage()][button.dataset.look];
        panel='';renderPanel();cam=[...eye];cameraVelocity=[0,0];lookAtPoint(point);
    };
    for(const button of el.querySelectorAll('[data-floor]'))button.onclick=()=>{
        if(!sync||travel)return;
        if(!navigator.onLine)return toast('Reconnect to move together.');
        for(const other of el.querySelectorAll('[data-floor]'))other.disabled=true;
        toast('Heading to the '+roomPackages[button.dataset.floor]+'…');
        mutate({type:'package',target:button.dataset.floor});
    };
}
function landing(floor,other,i){
    if(floor==='living')return [i?2.49:3.27,0,.895];
    if(floor==='apartment'&&other==='living')return [.45+(i?-.29:.29),0,3.13];
    return [i?1.048:hatch.x,0,2.40];
}
function travelGoal(i){
    const p=landing(travel.from,travel.to,i);
    return {key:'travelling',anim:'idle',mode:'stand',approach:p,end:p,heading:isLiving()?Math.PI:0};
}
function resetActors(other){
    for(const [i,m] of actors.entries()){
        const location=landing(activePackage(),other,i);
        m.p.splice(0,3,...location);
        Object.assign(m,{goal:null,route:[],stage:'idle',anim:'idle',tilt:0,pose:0,climbing:false,stairs:false,through:false});
    }
}
function travelStage(phase){
    return new Promise(resolve=>{
        const trip=travel;
        trip.stage=phase;trip.elapsed=0;trip.began=performance.now();
        trip.done=()=>{clearTimeout(trip.timer);trip.done=null;resolve()};
        trip.timer=setTimeout(()=>{trip.skip=true;trip.done?.()},phase==='approach'?6000:7000);
    });
}
function endTravel(){
    if(!travel)return;
    travel.done?.();travel=null;
    $('journey').close();$('journey').classList.remove('fade');
    document.body.classList.remove('travelling');
    resetView();$('floorButton').focus({preventScroll:true});
}
function skipTravel(){
    if(!travel)return;
    travel.skip=true;travel.done?.();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)skipTravel()});
async function departFloor(target){
    const from=activePackage();
    if(panel==='floors'){panel='';renderPanel()}
    // Do not interrupt a letter editor or replay old journeys after reconnecting.
    if(from===target||document.hidden||$('accountDialog').open||$('postbox').open||
        matchMedia('(prefers-reduced-motion: reduce)').matches||![from,target].includes('apartment'))return;
    const trip=travel={from,to:target,ladder:[from,target].includes('attic'),
        up:from==='living'||target==='attic',open:0,skip:false};
    keys.clear();delivery=null;drag=null;motionOn=false;cameraVelocity=[0,0];
    panel='';renderPanel();dismissRoomMenus();
    $('tripTitle').textContent='To the '+roomPackages[target];
    $('skipTrip').onclick=skipTravel;
    $('journey').oncancel=e=>{e.preventDefault();skipTravel()};
    document.body.classList.add('travelling');$('journey').showModal();
    await travelStage('approach');
    if(!trip.skip&&trip.up)await travelStage('climb');
    if(!trip.skip){
        $('journey').classList.add('fade');
        await new Promise(r=>setTimeout(r,210));
    }
}
async function arriveFloor(from){
    resetActors(from);
    if(!travel)return;
    const trip=travel;
    try{
        $('journey').classList.remove('fade');
        if(trip.skip)return;
        if(!trip.up)await travelStage('climb');
        else await travelStage('exit');
    }finally{
        resetActors(from);endTravel();
    }
}
function stepAt(m,i,t,trip){
    const ladder=trip.ladder,total=ladder?14:15;
    const n=clamp(t,0,1)*total,j=Math.floor(n),frac=n-j;
    m.through=t>1;
    m.anim='walk';m.tilt=0;m.pose=1;m.stage='passage';
    m.climbing=ladder;m.stairs=!ladder;
    m.phase=(n-.5)*Math.PI;
    if(ladder){
        m.heading=0;
        m.p[0]=hatch.x;m.p[1]=n*.234;m.p[2]=2.725+n*.042;
    }else{
        const a=stairPosition(j),b=stairPosition(j+1);
        for(let k=0;k<3;k++)m.p[k]=lerp(a[k],b[k],k===1?ease(frac):frac);
        m.heading=Math.PI+ease(clamp((n-10.7)/1.65,0,1))*Math.PI/2+(trip.up?0:Math.PI);
    }
    if(t<0||t>1){
        const before=t<0;
        const waiting=before?landing(activePackage(),ladder?'attic':'apartment',i):null;
        if(before){
            const f=ease(clamp(-t*5,0,1));
            for(let k=0;k<3;k++)m.p[k]=lerp(m.p[k],waiting[k],f);
        }
        m.anim='idle';m.stairs=m.climbing=false;
    }
}
function tickTravel(dt){
    const trip=travel;
    if(!trip?.done)return;
    const {stage,up,ladder}=trip;
    // The regular loop caps dt at 100 ms. Keep the journey on real time
    // when a slower renderer misses frames, without skipping path waypoints.
    const seconds=Math.max(trip.elapsed+dt,(performance.now()-trip.began)/1000);
    const advance=Math.min(5,seconds-trip.elapsed);
    trip.elapsed=seconds;
    const compact=canvas.width<canvas.height;
    if(stage==='approach'){
        const steps=Math.max(1,Math.ceil(advance*30));
        for(let n=0;n<steps;n++)
            state.avatars.forEach((a,i)=>updateActor(actors[i],a,i,advance*3/steps));
        const ready=actors.every(m=>m.stage==='settled'&&m.goal?.key==='travelling');
        if(ready||seconds>4.85)trip.done();
        const target=actors[0].p.map((v,k)=>(v+actors[1].p[k])*.5);
        if(isLiving())cam=[.39,2.24,2.56];
        else cam=[-.9,2.08,-.68];
        lookAtPoint([target[0],target[1]+.69,target[2]]);
        if(ladder)trip.open=ease(clamp((seconds-.23)*1.8,0,1));
    }else if(stage==='climb'){
        const delay=ladder?1.42:.87,length=ladder?3.02:3.46;
        const duration=length+delay;
        const t=up?seconds:duration-seconds;
        actors.forEach((m,i)=>stepAt(m,i,(t-delay*i)/length,trip));
        const progress=clamp((t-delay*.5)/length,0,1);
        if(ladder){
            trip.open=up?1:ease(clamp(t*1.8,0,1));
            cam=compact?[-.79,1.82,.06]:[-.39,1.85,.46];
            lookAtPoint([hatch.x,.97+progress*1.86,3.09]);
        }else{
            cam=compact?[.18,1.52+progress*.66,2.29]:[.19,1.63+progress*.67,1.68];
            lookAtPoint([3.08,.86+1.81*progress,.55-3.54*progress]);
        }
        if(seconds>=duration)trip.done();
    }else{
        trip.open=ladder?1-ease(clamp(seconds/.86,0,1)):0;
        cam=[-.82,1.93,-.46];lookAtPoint(ladder?[1.4,.86,2.49]:[.49,.93,3.06]);
        if(seconds>.84)trip.done();
    }
}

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
            atticBulb(p[0],p[1]-.036,p[2],palette[i%2]);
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
        atticBulb(x,p[1]-.03,z,fairyPalette(d.fairyLights)[k%2]);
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

// Both openings look into the same atmosphere. Only the two glass surfaces run
// this shader. A small, seeded noise texture supplies cloud, star and ridge detail.
const skyVertexShader=`
attribute vec3 point;
uniform mat4 vp;
varying vec3 surface;
void main(){
    surface=point;
    gl_Position=vp*vec4(point,1.);
}`;
const skyFragmentShader=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D field;
uniform vec3 eye,zenith,horizon;
uniform float time,night,style;
varying vec3 surface;
vec3 randomAt(vec2 i){return texture2D(field,(i+.5)/256.).rgb;}
float noise(vec2 p){
    vec2 f=fract(p);
    return randomAt(floor(p)+f*f*(3.-2.*f)).x;
}
float cloud(vec2 p){
    mat2 turn=mat2(1.67,1.24,-1.24,1.67);
    float v=.48*noise(p);
    p=turn*p;v+=.26*noise(p);
    p=turn*p;v+=.14*noise(p);
    p=turn*p;v+=.08*noise(p);
    return v+.04*noise(turn*p);
}
float starField(vec2 p,float sparsity,float radius){
    vec3 h=randomAt(floor(p));
    vec2 delta=fract(p)-(.12+.76*h.yz);
    float r=dot(delta,delta)/(radius*radius);
    float twinkle=.83+.17*sin(time*1.35+42.*h.x);
    return smoothstep(sparsity,1.,h.x)*twinkle*(exp(-r)+.12*exp(-.08*r));
}
float ridge(float x,float seed){
    return .17*noise(vec2(x*4.,seed))+.073*noise(vec2(x*11.,seed))
        +.032*noise(vec2(x*24.,seed))+.017*noise(vec2(x*53.,seed))+.008*noise(vec2(x*136.,seed));
}
float pines(vec2 p,float seed){
    float x=p.x*36.,id=floor(x);
    vec3 tree=randomAt(vec2(id,seed));
    float y=p.y/(.038+.10*tree.x);
    float branches=.25+.12*fract(-8.*y)+.12*noise(p*320.);
    float edge=abs(fract(x)-.32-.36*tree.y)-branches*(1.-y);
    return (1.-smoothstep(-.022,.022,edge))*(1.-step(1.,y));
}
vec3 valley(vec3 sky,vec2 p){
    float x=p.x,y=p.y;
    float peaks=.013+ridge(x,15.);
    float slope=peaks-y;
    if(slope<-.004)return sky;
    float haze=smoothstep(0.,.17,slope);
    float folds=cloud(vec2(x*23.+7.*y,11.*y));
    float snow=smoothstep(.47,.61,folds-3.4*slope);
    vec3 farColor=mix(vec3(.32,.43,.55),vec3(.18,.246,.40),night);
    vec3 mountain=mix(farColor*(.65+.63*folds),mix(vec3(.93,.91,.89),vec3(.55,.66,.85),night),snow);
    mountain=mix(mountain,horizon,.12+.38*haze);
    sky=mix(sky,mountain,smoothstep(-.004,.001,slope));
    float hill=.5*ridge(x+3.2,7.)-.045+.045*sin(x*11.);
    vec3 forest=mix(vec3(.16,.32,.34),vec3(.08,.14,.25),night);
    float mist=smoothstep(.0,.10,hill-y);
    vec3 wooded=mix(forest*(.62+.6*noise(p*104.)),horizon,.10+.26*mist);
    sky=mix(sky,wooded,smoothstep(-.006,.002,hill-y));
    float bank=-.145+.062*sin(9.*x+1.2)+ridge(x,2.)*.32;
    float treeline=max(pines(vec2(x,y-bank),3.),pines(vec2(x+.044,y-bank+.025),31.));
    float cover=max(smoothstep(-.01,.01,bank-y),treeline);
    vec3 nearColor=forest*(.34+.23*noise(vec2(x*120.,y*33.)));
    return mix(sky,nearColor,cover);
}
float trace(vec2 p,vec2 a,vec2 b){
    vec2 u=p-a,v=b-a;
    float d=length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.));
    return .32*(1.-smoothstep(.0007,.0026,d))+exp(-44000.*dot(u,u));
}
void main(){
    bool roof=surface.z>0.;
    vec3 ray=normalize(surface-eye);
    // Far stars shift less than the nearer tree line as the viewer moves.
    vec2 local=roof?vec2((surface.x+2.175)/3.31,(surface.z-2.13)/3.4)
                   :vec2(surface.x,surface.y-2.02)/1.86;
    vec2 uv=local*.72+.28*(roof?ray.xz:ray.xy);
    vec2 p=uv+(roof?vec2(5.7,4.1):vec2(.1,1.8));
    float glow=roof?.035:.62*(1.-smoothstep(-.19,.39,uv.y));
    vec3 sky=mix(zenith,horizon,glow);
    float dust=cloud(p*6.2);
    float grain=texture2D(field,p*1.63).y-.5;
    if(night>.5){
        float lane=uv.y-.46*uv.x-(roof?.06:.175)+.15*(dust-.5);
        float band=exp(-lane*lane*28.);
        float gas=cloud(p*18.3);
        float veil=band*max(0.,(dust*.71+gas*.46-.29)+.13*grain);
        float rift=.60*exp(-1600.*pow(abs(lane+.03+.14*(gas-.5)),2.));
        sky+=vec3(.78,.77,1.)*veil*(1.-rift);
        sky+=vec3(.51,.63,1.)*band*.11+grain*.022;
        sky+=vec3(.76,.86,1.)*(starField(p*82.,.72,.092)*(.48+band)+starField(p*38.,.83,.076)*1.4);
        sky+=vec3(1.,.88,.72)*starField(p*21.,.93,.072)*1.45;
        if(roof&&style>1.5){
            vec2 a=vec2(-.27,-.09),b=vec2(-.17,.036),c=vec2(-.06,.008),d=vec2(.04,.092);
            vec2 e=vec2(.18,.13),f=vec2(.24,.225),g=vec2(.31,.24);
            sky+=vec3(.78,.86,1.)*(trace(uv,a,b)+trace(uv,b,c)+trace(uv,c,d)+trace(uv,d,e)+trace(uv,e,f)+trace(uv,f,g)+trace(uv,g,g+.001));
        }
    }
    if((!roof && (night<.5||style!=1.))||(roof&&night>.5&&style==1.)){
        vec2 moon=(uv-(roof?vec2(-.085,.21):vec2(.146,.179)))/.049;
        float radius=length(moon);
        float disk=1.-smoothstep(.963,1.025,radius);
        if(roof)disk*=smoothstep(.935,1.,length(moon-vec2(.45,.23)));
        vec3 sun=vec3(1.,.92,.77);
        sky+=sun*(.42*exp(-radius*.83)+.105*exp(-radius*.27));
        float maria=night>.5?.85+.30*cloud(moon*3.):1.15;
        sky=mix(sky,sun*maria,disk);
    }
    vec2 wind=vec2(time*.003,0.);
    float clouds=cloud(p*vec2(3.,7.)+wind);
    float coverage=smoothstep(.39,.72,clouds+.13*(dust-.5));
    vec3 vapor=mix(vec3(1.,.964,.923),vec3(.54,.60,.78),night);
    sky=mix(sky,vapor,coverage*mix(.87,.13,night));
    if(!roof&&uv.y<.36)sky=valley(sky,local*.56+ray.xy*.44);
    gl_FragColor=vec4(sky,1.);
}`;

const skyPalettes={
    Night:['#172852','#6275a5'],Evening:['#977ca1','#ffb788'],
    Morning:['#88b8d6','#ffcfaa'],Day:['#559cd7','#b4d9ef']
};
function createSkyRenderer(){
    const shader=program(skyVertexShader,skyFragmentShader);
    const texture=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
    const data=new Uint8Array(256*256*4);
    let seed=75377;
    for(let i=0;i<data.length;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        data[i]=seed>>>24;
    }
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    const {left,right,near,far}=skyOpening;
    const pane=(a,b,c,d)=>[...a,...b,...c,...a,...c,...d];
    const roof=(x,z)=>[x,roofY(x)+.035,z];
    const x1=left-.14,x2=right+.14,z1=near-.14,z2=far+.14;
    const planes=[...pane(roof(x1,z1),roof(x2,z1),roof(x2,z2),roof(x1,z2)),
        ...pane([-1.17,.85,-3.985],[1.17,.85,-3.985],[1.17,3.19,-3.985],[-1.17,3.19,-3.985])];
    gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(planes),gl.STATIC_DRAW);
    const uniforms=Object.fromEntries(['vp','field','eye','time','zenith','horizon','night','style']
        .map(name=>[name,gl.getUniformLocation(shader,name)]));
    return {shader,texture,uniforms,point:gl.getAttribLocation(shader,'point')};
}
let skyRenderer=null;
function renderSky(theme){
    skyRenderer??=createSkyRenderer();
    const {shader,texture,uniforms:u,point}=skyRenderer;
    gl.useProgram(shader);
    gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);
    gl.enableVertexAttribArray(point);gl.vertexAttribPointer(point,3,gl.FLOAT,false,12,0);
    gl.uniformMatrix4fv(u.vp,false,vp);gl.uniform3fv(u.eye,cam);
    const [top,bottom]=skyPalettes[theme];
    gl.uniform3fv(u.zenith,rgb(top));gl.uniform3fv(u.horizon,rgb(bottom));
    gl.uniform1f(u.night,theme==='Night'?1:0);
    gl.uniform1f(u.time,performance.now()*.001);
    gl.uniform1f(u.style,({'Crescent moon':1,Constellations:2})[state.decor?.nightSky]||0);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(u.field,0);
    gl.drawArrays(gl.TRIANGLES,0,12);gl.disableVertexAttribArray(point);
}

// Lightweight renderer. Paint the two backdrops only when the weather changes.
// No images are downloaded, and leaving the attic releases both canvases.
let canvasSkies=null;
function paintSky(theme,roof,style){
    const canvas=document.createElement('canvas'),n=480;
    canvas.width=canvas.height=n;
    const c=canvas.getContext('2d'),night=theme==='Night';
    const [top,bottom]=skyPalettes[theme].map(color=>rgb(color).map(x=>x*255));
    let seed=roof?7317:3211;
    function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
    const field=Float32Array.from({length:65536},random);
    function noise(x,y){
        const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j);
        const row=(j&255)*256,next=((j+1)&255)*256,l=i&255,r=(i+1)&255;
        return lerp(lerp(field[row+l],field[row+r],u),lerp(field[next+l],field[next+r],u),v);
    }
    function haze(x,y){
        return .45*noise(x,y)+.26*noise(x*2,y*2)+.15*noise(x*4,y*4)+.09*noise(x*8,y*8)+.05*noise(x*16,y*16);
    }
    const image=c.createImageData(n,n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const i=4*(x+n*y),u=x/n,v=y/n;
        const clouds=haze(u*5,v*10),dust=haze(u*20,v*19);
        const lane=v+(u-.5)*.45-(roof?.48:.31)+.18*(clouds-.5);
        const band=Math.exp(-lane*lane*28);
        const gas=band*Math.max(0,.8*clouds+.64*dust-.41+.17*(random()-.5));
        const mist=roof?.025:.65*ease(clamp(v*1.8-.18,0,1));
        for(let k=0;k<3;k++){
            const base=lerp(top[k],bottom[k],mist);
            image.data[i+k]=night?base+gas*(k===2?242:193)+23*clouds:
                lerp(base,247,clamp((clouds-.38)*2.3,0,1));
        }
        image.data[i+3]=255;
    }
    c.putImageData(image,0,0);
    function circle(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
    if(night){
        for(let i=0;i<2300;i++){
            const r=.18+1.03*random()**7;
            c.globalAlpha=.3+random()*.7;
            circle(random()*n,random()*n,r,i%5?'#ebf5ff':'#ffecbe');
        }
        c.globalAlpha=1;
        if(roof&&style==='Constellations'){
            const path=[[75,242],[133,190],[188,201],[242,151],[289,136],[315,83],[378,70]];
            c.beginPath();
            for(const [x,y] of path)c.lineTo(x,y);
            c.strokeStyle='#cadbff98';c.stroke();
            for(const [x,y] of path)circle(x,y,2.5,'#fffceb');
        }
    }
    const crescent=night&&style==='Crescent moon';
    if(roof===crescent){
        const x=roof?154:309,y=137;
        const halo=c.createRadialGradient(x,y,0,x,y,95);
        halo.addColorStop(0,'#ffdfa6b3');halo.addColorStop(1,'#ffdfae00');
        circle(x,y,95,halo);
        c.beginPath();c.arc(x,y,23,0,Math.PI*2);
        if(crescent){c.clip();c.beginPath();c.arc(x,y,23,0,Math.PI*2);c.moveTo(x+34,y-6);c.arc(x+11,y-6,23,0,Math.PI*2)}
        c.fillStyle='#fff3cf';c.fill('evenodd');
    }
    if(!roof){
        const layers=night?['#495881','#303e63','#192b46','#0e182a']:['#708499','#5a7787','#315461','#1d393f'];
        layers.forEach((color,i)=>{
            c.fillStyle=color;
            for(let x=0;x<n;x++){
                const y=252+41*i-115*haze(x*.012,37*i)-4*random();
                c.fillRect(x,y,1,n-y);
                if(i<2||random()>.36)continue;
                const h=4+random()*46;
                for(let b=0;b<h;b++){
                    const w=b*(.06+.09*random());
                    c.fillRect(x-w,y-h+b,2*w,1.5);
                }
            }
        });
    }
    return canvas;
}

// Subdivide before projection so a tilted roof still has perspective on Canvas 2D.
function queueSkyPane(image,point){
    const steps=8,side=image.width/steps;
    const projectAt=(x,y)=>projectRaw(point(x/steps,y/steps));
    function triangle(a,b,c,x,y,k){
        if(!a||!b||!c)return;
        const scale=k*side;
        ctx2.save();
        ctx2.setTransform((b.x-a.x)/scale,(b.y-a.y)/scale,(c.x-a.x)/scale,(c.y-a.y)/scale,a.x,a.y);
        ctx2.beginPath();ctx2.moveTo(-k,-k);ctx2.lineTo(scale+2*k,-k);ctx2.lineTo(-k,scale+2*k);ctx2.closePath();ctx2.clip();
        ctx2.drawImage(image,-x*side,-y*side);ctx2.restore();
    }
    softQueue.push({layer:0,depth:10,draw:()=>{
        for(let i=0;i<steps;i++)for(let j=0;j<steps;j++){
            const a=projectAt(i,j),b=projectAt(i+1,j),c=projectAt(i,j+1),d=projectAt(i+1,j+1);
            triangle(a,b,c,i,j,1);triangle(d,c,b,i+1,j+1,-1);
        }
    }});
}
function drawCanvasSky(theme){
    const style=state.decor?.nightSky,key=theme+style;
    if(canvasSkies?.key!==key)canvasSkies={key,roof:paintSky(theme,true,style),window:paintSky(theme,false,style)};
    queueSkyPane(canvasSkies.window,(u,v)=>[(u-.5)*2.26,2.02+(.5-v)*2.26,-3.985]);
    queueSkyPane(canvasSkies.roof,(u,v)=>{
        const x=-3.94+3.54*u;
        return [x,roofY(x)+.035,.33+3.61*v];
    });
}

// Keep the roof sky independent of indoor lighting, just like the garden.
let skyBuffer=null;
function drawAtticSky(theme){
    if(!isAttic()){
        canvasSkies=null;
        if(skyRenderer){
            gl.deleteProgram(skyRenderer.shader);gl.deleteTexture(skyRenderer.texture);skyRenderer=null;
        }
        if(skyBuffer){gl.deleteBuffer(skyBuffer);skyBuffer=null}
        return;
    }
    if(!soft){
        skyBuffer??=gl.createBuffer();
        renderSky(theme);return;
    }
    drawCanvasSky(theme);

}

// Register exact centres as we build each string. All bulbs share one draw call.
const atticBulbs=[];
let bloom=null,bloomDirty=true,bloomKey='',litBulbs=[];
const atticFixtures=[
    {key:'main',point:[.1,4.04,-.40],radius:.31,color:'#ffda96'},
    {key:'reading',point:[-3.68,2.50,-3.35],radius:.37,color:'#ffd08a'},
    {key:'desk',point:[3.29,1.48,-3.44],radius:.26,color:'#ffdc9a'},
    {key:'bedside',point:[-3.34,1.04,3.57],radius:.19,color:'#ffc779'},
    {key:'bedside',point:[-3.34,1.04,1.14],radius:.19,color:'#ffc779'}
];
function updateBloom(){
    const key=Object.keys(lightLabels).map(k=>+lightOn(k)).join('')+state.decor?.lanterns;
    if(key===bloomKey&&!bloomDirty)return;
    const glass={'Blush glass':'#ffb1bf','Moonstone':'#cddfff'}[state.decor?.lanterns];
    litBulbs=(isLiving()?livingFixtures:atticFixtures).filter(f=>lightOn(f.key)).map(f=>glass&&f.key==='bedside'?{...f,color:glass}:f);
    if(lightOn('fairy'))litBulbs.push(...atticBulbs);
    bloomKey=key;bloomDirty=false;
    if(!litBulbs.length||soft)return;
    bloom??=createBloom();
    gl.bindBuffer(gl.ARRAY_BUFFER,bloom.buffer);
    const data=litBulbs.flatMap(b=>[...b.point,...rgb(b.color),b.radius||.055]);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
}
function atticBulb(x,y,z,color){
    ellipsoid(x,y,z,.033,.047,.033,shadeColor(color,.68),8,5);
    atticBulbs.push({point:[x,y,z],color});
    bloomDirty=true;
}
function createBloom(){
    const shader=program(`
        attribute vec3 center, tint;
        attribute float radius;
        uniform mat4 vp;
        uniform vec3 eye;
        uniform float scale;
        varying vec3 color;
        void main(){
            vec3 p=center+radius*normalize(eye-center);
            gl_Position=vp*vec4(p,1.);
            gl_PointSize=clamp(scale*sqrt(radius/.055)/max(.1,gl_Position.w),2.,256.);
            color=tint*(radius>.1 ? .52 : 1.);
        }`,`
        precision mediump float;
        varying vec3 color;
        void main(){
            vec2 uv=gl_PointCoord*2.-1.;
            float d=dot(uv,uv);
            float halo=.53*exp(-5.*d)+.95*exp(-54.*d);
            gl_FragColor=vec4(color*halo,1.);
        }`);
    return {shader,radius:gl.getAttribLocation(shader,'radius'),buffer:gl.createBuffer(),center:gl.getAttribLocation(shader,'center'),
        tint:gl.getAttribLocation(shader,'tint'),vp:gl.getUniformLocation(shader,'vp'),
        eye:gl.getUniformLocation(shader,'eye'),scale:gl.getUniformLocation(shader,'scale')};
}
function drawRoomGlows(){
    if(!isAttic()&&!isLiving()){
        if(bloom){gl.deleteProgram(bloom.shader);gl.deleteBuffer(bloom.buffer);bloom=null}
        litBulbs.length=0;bloomDirty=true;return;
    }
    updateBloom();
    if(!litBulbs.length)return;
    const scale=canvas.height*Math.hypot(vp[1],vp[5],vp[9])*.23;
    if(soft){
        ctx2.save();ctx2.globalCompositeOperation='lighter';
        for(const {point,color,radius=.055} of litBulbs){
            const p=projectRaw(point);if(!p)continue;
            const r=Math.min(96,scale*.5*Math.sqrt(radius/.055)/p.w);
            const g=ctx2.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
            g.addColorStop(0,color);g.addColorStop(.2,color+'88');g.addColorStop(1,color+'00');
            ctx2.fillStyle=g;ctx2.fillRect(p.x-r,p.y-r,r*2,r*2);
        }
        ctx2.restore();return;
    }
    gl.useProgram(bloom.shader);
    gl.bindBuffer(gl.ARRAY_BUFFER,bloom.buffer);
    for(const [loc,offset,size] of [[bloom.center,0,3],[bloom.tint,12,3],[bloom.radius,24,1]]){
        gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,28,offset);
    }
    gl.uniformMatrix4fv(bloom.vp,false,vp);
    gl.uniform3fv(bloom.eye,cam);gl.uniform1f(bloom.scale,scale);
    gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    gl.drawArrays(gl.POINTS,0,litBulbs.length);
    gl.disable(gl.BLEND);gl.depthMask(true);
}

// Approximate light per visible face for browsers using the 2D canvas fallback.
function canvasAtticLight([x,y,z],base,theme){
    if(z< -4.15)return base;
    const night=duskAmount(theme);
    let warm=0;
    for(const f of atticFixtures){
        if(!lightOn(f.key))continue;
        const [a,b,c]=f.point;
        const main=f.key==='main';
        const shade=y<.11&&((main&&Math.abs(x)<1.05&&Math.abs(z+.55)<.65)||
            (f.key==='desk'&&x>1.4&&z< -2.55)||(f.key==='bedside'&&x< -1.1&&z>1.28&&z<3.16));
        warm+=(shade?.12:1)/ (1+(main?.34:1.55)*((x-a)**2+(y-b)**2+(z-c)**2));
    }
    if(lightOn('fairy'))warm+=.6/(1+2*((y-3.1)**2+Math.min((z+3.78)**2,x<0?(z-3.74)**2:80,z>0?(x+3.76)**2:80)));
    warm*=.39+.54*night;
    const sky=.95-.52*night;
    return [base[0]*(sky+warm),base[1]*(sky+warm*.72),base[2]*(sky+.17*night+warm*.46)];
}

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
    const trays=isLiving()?{Windowsill:[-3.67,.51,-.78,.23,.80],'Coffee table':[-.39,.609,-.95,.42,.19],Counter:[1.54,1.005,3.69,.46,.25]}:{Windowsill:[-.52,1.071,-3.74,1.78,.27],Desk:[2.19,.958,-2.80,1.1,.20],Bedside:isAttic()?[-3.20,.811,3.32,.48,.19]:[-1.54,.811,3.04,.20,.50]};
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
        if(isLiving())cam=gift.spot==='Windowsill'?[-2.68,1.07,z+.28]:gift.spot==='Counter'?[1.57,1.57,2.54]:[.56,1.21,-.92];
        else if(gift.spot==='Desk')cam=[x,y+.60,-1.65];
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
    return '<h3>Room objects</h3>'+Object.entries(roomOptions()).map(([key,[label,...choices]])=>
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
function fairyPalette(kind){
    return kind==='Lavender'?['#ddbbff','#c7ccff']:kind==='Peach and mint'?['#ffc9ab','#bfe4c9']:['#ffdc9f','#ffe5b0'];
}
function windowLights(kind){
    if(kind==='None')return;
    const colors=fairyPalette(kind);
    const pos=i=>{
        const x=-3.82+i*.4, height=isAttic()?Math.min(roofY(x)-.28,3.38):3.25;
        return [x,height-.12*Math.sin(i*Math.PI/5)**2,-3.78];
    };
    for(let i=0;i<20;i++){
        const p=pos(i);
        if(i<19)ribbonStem(p,pos(i+1),.008,'#9b8282');
        if(isAttic())atticBulb(p[0],p[1]-.031,p[2],colors[i%2]);
        else ellipsoid(p[0],p[1]-.031,p[2],.036,.049,.036,colors[i%2],10,6);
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
if(isLiving()){
    livingFurniture(d,table,book,shadow);
    return uploadRoom(d);
}
if(isAttic())shadow(0,-.55,1.0,.66,'#b59879');shadow(-2.65,-2.82,1.28,.76,shadeColor(floor,.62));shadow(2.63,-3.18,1.15,.57,shadeColor(floor,.65));if(isAttic())shadow(-2.46,2.22,1.39,1.01,shadeColor(floor,.65));else shadow(-2.64,2.25,1.01,1.39,shadeColor(floor,.65));shadow(2.7,2.3,.60,.65,shadeColor(floor,.65));shadowEnd=verts.length/6;
// Lounge: soft volumetric sofa with segmented cushions, armrests and throw.
if(isAttic())atticSettle(d);
else{roundBox(-2.65,.30,-2.82,2.16,.53,1.20,.13,shadeColor(sofa,.60));for(let x of [-3.48,-1.82])for(let z of [-3.25,-2.4])box(x,.13,z,.15,.26,.15,dark);roundBox(-2.65,.83,-3.34,2.24,1.03,.43,.21,shadeColor(sofa,.93),7);for(let x of [-3.12,-2.18]){roundBox(x,.60,-2.77,.91,.30,.91,.14,sofa,6);roundBox(x,.91,-3.17,.90,.72,.24,.12,mix(sofa,'#f0b9b9',.13),5)}for(let x of [-3.69,-1.61])roundBox(x,.70,-2.77,.38,.68,1.1,.18,mix(sofa,'#e9a6a1',.13),7);sofaPillows(d.pillows||'Classic pair');if(activityFurniture()!=='fold'){roundBox(-2.76,.74,-2.30,.51,.11,.64,.045,'#e4b3a3');for(let i=0;i<5;i++)box(-2.98+i*.11,.803,-2.30,.035,.006,.62,'#c48e91');box(-2.76,.49,-1.99,.51,.44,.055,'#d5a4a0');for(let i=0;i<7;i++)box(-3+i*.08,.25,-1.96,.025,.10,.025,'#e8bdab');}
}
function table(x,z,w,d,h=.76){roundBox(x,h,z,w,.14,d,.055,wood,4);for(let a of [-1,1])for(let b of [-1,1])box(x+a*(w/2-.17),(h-.07)/2,z+b*(d/2-.17),.11,h-.07,.11,dark)}
function book(x,y,z,w,d,c){box(x,y,z,w,.085,d,c);box(x,y+.006,z+.008,w-.04,.058,d-.024,'#e9cdb5')}
function laptop(x,y,z){roundBox(x,y,z,.70,.055,.45,.025,'#3c3043',3);box(x,y+.23,z-.20,.70,.43,.06,'#44364b');box(x,y+.23,z-.164,.62,.35,.009,'#777da7');box(x,y+.24,z-.157,.49,.03,.008,'#dbbdd6');for(let i=0;i<5;i++)box(x-.23+i*.11,y+.031,z+.04,.06,.005,.12,'#6b596b')}
function mug(x,y,z){keepsake('Coffee',x,y,z)}
if(isAttic()){atticTrunk();book(-.55,.77,-.44,.38,.31,'#a57786');book(-.53,.86,-.44,.34,.27,'#c99c84');tableSettings(d);}
// Desk, chair, laptop, lamp and books, alongside the window.
table(2.63,-3.18,2.12,1.00,.88);if(activePair()!=='Make out on the desk'){deskStations.forEach((x,i)=>drawWorkstation(x,deskMode(i),laptop));book(2.52,.98,-3.02,.33,.24,'#a09c7f');book(2.53,1.06,-3.02,.28,.20,'#bd8599');}mug(3.38,.96,-3.02);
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
function plant(x,z){roundBox(x,.23,z,.47,.46,.47,.035,'#bc8a7c',3);box(x,.47,z,.40,.025,.40,'#5e4147');for(let i=0;i<7;i++){let a=i*2.39,xx=x+Math.cos(a)*.19,zz=z+Math.sin(a)*.19;ellipsoid(xx,.72+(i%3)*.09,zz,.12,.37,.095,i%2?'#779681':'#9fb393',9,6,Math.cos(a)*.65)}}plant(1.68,-3.35);plant(3.25,3.32);if(isAttic())plant(-2.04,3.58);else plant(-3.35,3.2);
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
archedBookcase();shelfDetails();windowHerbs();plush(d.sofaFriend||'Sleepy cat',-3.46,.79,-2.71);plush(d.bedFriend||'None',...bedToWorld([-3.16,.80,1.26]),.74);galleryClock();wallpaper(wall,d.wallPattern);
// Wall stickers are dynamic textures.
uploadRoom(d);
}
function uploadRoom(d){staticCount=verts.length/6;gl.bindBuffer(gl.ARRAY_BUFFER,gb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);verts=[];decorKey=JSON.stringify(d)+photoKey();}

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
uniform float dusk, lamps, curtainLight, attic, living, tv;
uniform vec4 zones;
uniform vec3 fairyTint;
float insideEdge(float value,float radius,float softness){
    return 1.-smoothstep(radius-softness,radius+softness,abs(value));
}
// Project furniture silhouettes onto the floor from each active fixture.
// A soft edge approximates the penumbra without rendering extra shadow maps.
float floorShadow(vec3 point,vec3 source,vec3 top,vec2 size){
    vec2 sampleAtTop=mix(point.xz,source.xz,top.y/source.y);
    vec2 d=abs(sampleAtTop-top.xz)-size;
    return 1.-smoothstep(-.09,.15,max(d.x,d.y));
}
float falloff(vec3 delta,float rate){
    return 1./(1.+rate*dot(delta,delta));
}
vec3 atticLight(vec3 p,vec3 sky){
    vec3 ceiling=vec3(.1,4.03,-.4), desk=vec3(3.29,1.48,-3.44);
    vec3 reading=vec3(-3.68,2.50,-3.35), bed=vec3(-3.34,1.04,2.35);
    vec3 table=vec3(2.63,.94,-3.18), trunk=vec3(0.,.74,-.55);
    float mainLight=zones.x*(.15+.86*falloff(p-ceiling,.36));
    float task=zones.y*(.95+.58*smoothstep(-.18,.52,desk.y-p.y))*falloff(p-desk,1.75);
    float bedside=zones.z*(falloff(p-vec3(-3.34,1.04,3.57),2.1)+falloff(p-vec3(-3.34,1.04,1.14),2.1));
    float lamp=zones.w*1.21*falloff(p-reading,1.05);
    float strand=falloff(vec3(max(abs(p.x)-3.6,0.),p.y-min(3.28,4.68-.59*abs(p.x)),p.z+3.78),3.);
    strand+=falloff(vec3(p.x-clamp(p.x,-3.83,-.52),p.y-4.70+.59*abs(p.x),p.z-3.74),3.);
    strand+=falloff(vec3(p.x+3.76,p.y-2.65,p.z-clamp(p.z,.57,3.64)),3.);
    if(p.y<.11){
        float covered=floorShadow(p,ceiling,trunk,vec2(.86,.52));
        covered=max(covered,floorShadow(p,ceiling,table,vec2(1.06,.50)));
        covered=max(covered,floorShadow(p,ceiling,vec3(-2.46,.77,2.22),vec2(1.33,.92)));
        mainLight*=1.-.85*covered;
        task*=1.-.93*floorShadow(p,desk,table,vec2(1.06,.50));
        lamp*=1.-.87*floorShadow(p,reading,vec3(-2.65,1.,-2.81),vec2(1.17,.62));
        bedside*=1.-.86*floorShadow(p,bed,vec3(-2.46,.70,2.22),vec2(1.33,.92));
        strand*=1.-.7*floorShadow(p,vec3(0.,3.26,-3.78),trunk,vec2(.86,.52));
    }
    // Desk lamp casts a small pool behind the laptop and books.
    if(p.y>.925 && p.y<.968 && p.z< -2.66 && p.x>1.5){
        vec2 q=mix(p.xz,desk.xz,.34);
        task*=1.-.78*insideEdge(q.x-3.12,.36,.05)*insideEdge(q.y+3.11,.05,.04);
    }
    vec3 warm=vec3(1.,.72,.46);
    vec3 lit=mainLight*vec3(.95,.79,.62)+(task+lamp+bedside)*warm;
    return sky+mix(.39,.93,dusk)*(lit+.65*fairyTint*strand);
}
vec3 roomLight(vec3 p){
    if(attic>.5 && p.y>5.04-.59*abs(p.x)+.07)return vec3(1.);
    if(p.z < -4.15 || (attic>.5 && p.z>4.15))return vec3(1.);
    if(living>.5){
        vec3 ambient=mix(vec3(.85,.82,.80),vec3(.38,.33,.50),dusk);
        float windows=falloff(p-vec3(-3.76,1.7,-1.),.17)*curtainLight;
        float floorLamp=falloff(p-vec3(-3.02,1.56,-3.32),1.24);
        float sideLamp=falloff(p-vec3(-2.62,1.14,.84),1.9);
        float dining=falloff(p-vec3(-2.21,2.35,2.71),.87);
        float kitchen=falloff(vec3(max(0.,abs(p.x-1.55)-1.45),p.y-1.8,p.z-3.65),1.4);
        float stairs=falloff(vec3(p.x-2.74,p.y-1.08+.53*p.z,max(0.,abs(p.z+1.08)-1.6)),1.7);
        float screen=falloff(p-vec3(-.74,1.56,-3.51),.71);
        float glow=.18+1.42*floorLamp+1.32*sideLamp+1.25*dining+.86*kitchen+.75*stairs;
        return ambient+windows*vec3(.23,.29,.47)+tv*screen*vec3(.50,.32,.84)
            +glow*lamps*mix(.44,1.,dusk)*vec3(1.,.71,.43);
    }
    float fromGlass=max(0.,p.z+3.95);
    vec2 glass=vec2(p.x-.25*fromGlass,p.y+.49*fromGlass);
    float pane=insideEdge(glass.x,1.54,.16)*insideEdge(glass.y-1.91,.88,.14);
    if(attic>.5)pane=1.-smoothstep(.81,1.04,length(glass-vec2(0.,2.02)));
    pane*=mix(.32,1.,smoothstep(.025,.095,abs(glass.x)));
    pane*=mix(.32,1.,smoothstep(.025,.095,abs(glass.y-1.91)));
    float windowFill=1./(1.+.075*dot(p-vec3(0.,2.1,-3.8),p-vec3(0.,2.1,-3.8)));
    vec3 windowColor=mix(vec3(.56,.43,.26),vec3(.42,.38,.87),dusk);
    vec3 ambient=mix(vec3(.86,.88,.89),vec3(.34,.35,.53),dusk);
    vec3 light=ambient+windowColor*curtainLight*(.46*windowFill+.77*pane);
    if(attic>.5){
        vec3 sky=light+vec3(.065,.045,.04);
        sky+=vec3(.11,.14,.21)*falloff(p-vec3(-2.35,2.5,2.1),.32);
        return atticLight(p,sky);
    }
    vec3 a=p-vec3(-1.33,1.28,3.04), b=p-vec3(-3.67,2.39,-3.30);
    vec3 c=p-vec3(3.30,1.45,-3.40), d=p-vec3(.10,2.82,-.40);
    float glow=1./(.85+1.5*dot(a,a))+1./(.95+1.1*dot(b,b))
               +.80/(.8+1.5*dot(c,c))+.66/(1.2+.8*dot(d,d));
    glow+=.84*falloff(p-vec3(1.62,2.6,3.18),.85);
    return light+lamps*glow*vec3(.89,.49,.20);
}
`;
function duskAmount(theme){return theme==='Night'?1:theme==='Evening'?.48:theme==='Morning'?.10:0}
const roomLightLocations=new WeakMap();
function bindRoomLights(program,theme,context=gl){const gl=context;
    if(!roomLightLocations.has(program))roomLightLocations.set(program,{
        living:gl.getUniformLocation(program,'living'),tv:gl.getUniformLocation(program,'tv'),
        zones:gl.getUniformLocation(program,'zones'),fairyTint:gl.getUniformLocation(program,'fairyTint'),
        attic:gl.getUniformLocation(program,'attic'),curtainLight:gl.getUniformLocation(program,'curtainLight'),dusk:gl.getUniformLocation(program,'dusk'),lamps:gl.getUniformLocation(program,'lamps')
    });
    const locations=roomLightLocations.get(program);
    const position=state.decor?.curtainPosition;
    gl.uniform1f(locations.curtainLight,position==='Closed'?.14:position==='Half open'?.62:1);
    if(isAttic()){
        gl.uniform4f(locations.zones,+lightOn('main'),+lightOn('desk'),+lightOn('bedside'),+lightOn('reading'));
        const tint=state.decor?.fairyLights==='Lavender'?[.81,.60,1]:
            state.decor?.fairyLights==='Peach and mint'?[.96,.84,.72]:[1,.70,.38];
        gl.uniform3fv(locations.fairyTint,lightOn('fairy')?tint:[0,0,0]);
    }
    gl.uniform1f(locations.living,isLiving()?1:0);
    gl.uniform1f(locations.tv,televisionProgram()==='Off'?0:1);
    gl.uniform1f(locations.attic,isAttic()?1:0);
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
