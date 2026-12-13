// Cross-sections run from the lower end to the upper end of each sculpt.
// Values give the height, width, depth and optional forward/back offset.
const avatarBuilds={
    Petite:  {shoulder:.147,waist:.107,hip:.151,chest:.147,arm:.042,leg:.064},
    Voluptuous:{shoulder:.172,waist:.126,hip:.203,chest:.184,arm:.054,leg:.085},
    'Female Athletic':{shoulder:.184,waist:.125,hip:.167,chest:.162,arm:.055,leg:.078},
    Fat:     {shoulder:.199,waist:.195,hip:.193,chest:.195,arm:.070,leg:.090},
    Balanced:{shoulder:.176,waist:.139,hip:.156,chest:.163,arm:.051,leg:.071},
    Lean:    {shoulder:.157,waist:.119,hip:.135,chest:.144,arm:.043,leg:.060},
    Curvy:   {shoulder:.166,waist:.113,hip:.188,chest:.173,arm:.049,leg:.079},
    Athletic:{shoulder:.191,waist:.128,hip:.147,chest:.181,arm:.059,leg:.074},
    Muscular:{shoulder:.213,waist:.133,hip:.151,chest:.208,arm:.071,leg:.083}
};
const buildChoices={Female:['Petite','Voluptuous','Athletic'],Male:['Lean','Fat','Athletic','Muscular'],
    'Current style':['Balanced','Lean','Curvy','Athletic','Muscular']};
function bodyMesh(a){return a.characterType==='Female'&&a.build==='Athletic'?'Female Athletic':a.build}
const avatarHeights={Petite:.93,Medium:1,Tall:1.075};
function avatarAppearance(a,slot){
    return {characterType:a.characterType||'Current style',build:a.build??(slot===1?'Curvy':'Athletic'),stature:a.stature??'Medium',
            outfit:a.outfit??'Pullover',bottoms:bottoms.includes(a.bottoms)?a.bottoms:'Baggy denim',eyes:a.eyes??'#845d4f'};
}

const hairOptions=['Short','Tousled','Quiff','Curly','Layered','Long','Waves','Blunt bob','Bun','Loose bun','Ponytail'];
const bottoms=Object.keys(trouserCuts);
const wardrobe=['Pullover','Fitted tee','Academy jacket','Flight jacket','Hoodie','Cloud cardigan','Weekend suit'];
function characterMeshes(){
    const meshes=new Map();
    function revolve(name,surface,columns=32,rows=24){
        const vertices=[],indices=[];
        for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
            const u=i/columns,v=j/rows;
            const p=surface(u,v),left=surface(u-.0008,v),right=surface(u+.0008,v);
            const low=surface(u,Math.max(0,v-.0008)),high=surface(u,Math.min(1,v+.0008));
            const [ax,ay,az]=right.map((n,k)=>n-left[k]),[bx,by,bz]=high.map((n,k)=>n-low[k]);
            const normal=[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx],n=Math.hypot(...normal)||1;
            vertices.push(...p,...normal.map(k=>k/n),u,1-v);
            if(i<columns&&j<rows){const k=j*(columns+1)+i;indices.push(k,k+1,k+columns+1,k+1,k+columns+2,k+columns+1)}
        }
        meshes.set(name,{vertices:new Float32Array(vertices),indices:new Uint16Array(indices)});
    }
    function loft(name,rings,bend=0,garment=false){
        revolve(name,(u,v)=>{
            const y=2*v-1,angle=(u-.5)*2*Math.PI;
            let i=0;while(i<rings.length-2&&y>rings[i+1][0])i++;
            const a=rings[i],b=rings[i+1],t=(y-a[0])/(b[0]-a[0]);
            const sample=k=>{
                const prev=rings[Math.max(0,i-1)],next=rings[Math.min(rings.length-1,i+2)];
                const va=a[k]||0,vb=b[k]||0;
                const ma=(vb-(prev[k]||0))*(b[0]-a[0])/(b[0]-prev[0]);
                const mb=((next[k]||0)-va)*(b[0]-a[0])/(next[0]-a[0]);
                return (2*t**3-3*t*t+1)*va+(t**3-2*t*t+t)*ma+(-2*t**3+3*t*t)*vb+(t**3-t*t)*mb;
            };
            let x=Math.sin(angle)*Math.max(.005,sample(1))+bend*(1-v)**2;
            let z=Math.cos(angle)*Math.max(.005,sample(2))+sample(3);
            if(name==='face'&&z>0){
                // A continuous nose bridge and tip, with soft cheek and brow planes.
                z+=.171*Math.exp(-((x/.133)**2+((y+.245)/.127)**2));
                z+=.053*Math.exp(-((x/.11)**2+((y+.08)/.26)**2));
                z+=.017*Math.exp(-((x/.25)**2+((y+.462)/.055)**2));
                z-=.058*Math.exp(-(((Math.abs(x)-.408)/.25)**2+((y+.062)/.19)**2));
            }
            if(garment){
                const fold=.017*Math.cos(angle*7+y*2)+.012*Math.cos(angle*11-y*3);
                const ripple=.035*Math.sin(y*17+3*Math.sin(angle)+.7)*Math.exp(-(((y+.58)/.30)**2));
                x*=1+fold+ripple;z*=1+1.4*fold+ripple;
            }
            return [x,y,z];
        },name==='face'?80:garment?40:24,name==='face'?60:garment?32:20);
    }
    revolve('round',(u,v)=>{const b=(u-.5)*2*Math.PI,h=(v-.5)*Math.PI,r=Math.max(.001,Math.cos(h));return [r*Math.sin(b),Math.sin(h),r*Math.cos(b)]},20,16);
    // Curved wisps with a tapered end, swept out from the hairline.
    revolve('wisp',(u,v)=>{
        const a=(u-.5)*2*Math.PI,r=.002+Math.sin(v*Math.PI)**.67*(.38+v);
        return [r*Math.sin(a)+.43*Math.sin(v*6.28),v*2-1,r*Math.cos(a)+.69*Math.sin(v*3.14)];
    },10,16);
    loft('face',[[-1,.025,.05,.32],[-.94,.266,.396,.272],[-.76,.556,.627,.187],
        [-.48,.798,.834,.101],[-.27,.932,.939,.032],[.10,.977,1.005],[.42,.971,.979],[.79,.72,.72],[1,.03,.03]]);
    loft('tuft',[[-1,.05,.08,.36],[-.82,.43,.38,.21],[-.51,.75,.67,.08],
        [-.08,.97,.94,.02],[.27,1,1],[.65,.82,.78],[.94,.47,.42],[1,.04,.03]],.42);
    loft('cascade',[[-1,.08,.12,.22],[-.91,.51,.57,.18],[-.68,.84,.96,.035],
        [-.20,.98,.91,-.13],[.23,1,.96,.04],[.72,.84,.89],[1,.015,.02]],.2);
    loft('insert',[[-1,.48,.4],[-.96,.92,.71],[-.62,1,.76],[-.34,.98,.8,-.21],
        [.08,.96,.95,-.13],[.42,.93,1,.19],[.74,.87,.98,-.37],[1,.43,.42,-1.43]]);
    loft('sweep',[[-1,.01,.01,.15],[-.74,.48,.51,.14],[-.1,.94,.96,.09],[.42,.96,.95],[.86,.58,.5],[1,.03,.03]],.55);
    loft('tress',[[-1,.03,.09,.04],[-.90,.72,.66],[-.33,.97,.97,.02],[.34,1,1],[.83,.84,.9],[1,.1,.15]]);
    loft('band',[[-1,.91,.91],[-.80,1,1],[.82,1,1],[1,.94,.94]]);
    makeClothing(revolve);
    // A flared neck, the heel cup, toe box and raised rubber outsole.
    // Rolled fabric wraps the collar and dips to a V between the cords.
    revolve('cowl',(u,v)=>{
        const a=(u-.5)*Math.PI*2,b=v*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
        const fold=1+.042*Math.sin(a*6+b);
        return [s*(.78+.23*Math.cos(b))*fold,.44*Math.sin(b)-.37*c-.38*Math.max(0,c)**7,c*(.79+.24*Math.cos(b))*fold];
    },40,14);
    loft('neck',[[-1,1.82,1.29],[-.54,1.11,1.11],[.19,.94,.98],[.75,1.06,1.12],[1,1.42,1.23]]);
    loft('trainer',[[-1,.93,.94],[-.78,1,1],[-.37,.98,.95],[-.14,.92,.84,-.09],
        [.2,.83,.66,-.27],[.49,.79,.53,-.37],[.91,.77,.51,-.37],[1,.65,.46,-.37]]);
    loft('rubber',[[-1,.89,.94],[-.72,.98,.98],[.53,1,1],[1,.91,.97]]);
    loft('lock',[[-1,.012,.015,.26],[-.76,.30,.35,.17],[-.28,.77,.86,.06],[.27,1,1],[.71,.79,.72],[1,.07,.05]],.30);
    loft('upperLimb',[[-1,.30,.36],[-.72,.72,.8],[-.25,.86,.93],[.33,1,1],[.74,.94,.92],[1,.27,.31]]);
    loft('lowerLimb',[[-1,.30,.35],[-.78,.65,.70],[-.29,.74,.81],[.32,1,1],[.75,.84,.9],[1,.33,.35]]);
    revolve('hairCap',(u,v)=>{
        const a=(u-.5)*2*Math.PI,front=(1+Math.cos(a))/2;
        const bottom=-.70+1.08*front**2.36+.036*Math.sin(7*a)+.022*Math.sin(13*a);
        const latitude=Math.asin(bottom)+(Math.PI/2-Math.asin(bottom))*v;
        return [Math.sin(a)*Math.max(.001,Math.cos(latitude)),Math.sin(latitude),Math.cos(a)*Math.max(.001,Math.cos(latitude))];
    });
    loft('cup',[[-1,.76,.76],[-.88,.82,.82],[.86,1,1],[1,.98,.98]]);
    revolve('page',(u,v)=>{
        const a=(u-.5)*2*Math.PI,b=(v-.5)*Math.PI;
        const power=n=>Math.sign(n)*Math.pow(Math.abs(n),.22);
        return [power(Math.sin(a)*Math.cos(b)),power(Math.sin(b)),power(Math.cos(a)*Math.cos(b))];
    },24,10);
    revolve('heart',(u,v)=>{
        const a=u*Math.PI*2,b=(v-.5)*Math.PI,r=Math.cos(b);
        const y=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16;
        return [Math.sin(a)**3*r,y*r,Math.sin(b)];
    },36,14);
    for(const [name,b] of Object.entries(avatarBuilds)){
        const belly=name==='Fat',bust=name==='Voluptuous'?.042:name==='Curvy'?.028:name==='Female Athletic'?.018:name==='Muscular'?.021:0;
        const fit=Math.max(b.hip,b.chest*.92),depth=belly?.171:.116+bust*.45;
        // Sleeve heads meet the sloping shoulder line. Folds narrow into a ribbed waistband.
        loft('knit'+name,[[-1,1.055*fit,.947*depth],[-.83,1.04*fit,.93*depth],[-.77,1.066*fit,.99*depth],
            [-.55,1.055*fit,depth],[-.09,(fit+b.waist)*.488,depth*.871],
            [.39,b.chest*1.015,depth,.008],[.61,b.shoulder,.955*depth],[.76,b.shoulder*.979,.88*depth],
            [.867,b.shoulder*.837,.7*depth],[.947,b.shoulder*.55,.54*depth],[1,.055,.057]],0,true);
        loft(name,[[-1,1.029*b.hip,belly?.139:.101],[-.81,b.hip,belly?.150:.102],[-.59,b.hip*.955,belly?.153:.094],
            [-.17,b.waist,belly?.163:.081,belly?.013:0],[.11,b.waist*1.04,belly?.158:.087],
            [.45,b.chest,(belly?.148:.101)+bust,.009],[.71,b.shoulder*.98,.099],
            [.86,b.shoulder*.865,.084],[.95,b.shoulder*.53,.067],[1,.060,.059]],0,true);
    }
    return meshes;
}
