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
            outfit:a.outfit??'Pullover',eyes:a.eyes??'#845d4f'};
}

const hairOptions=['Short','Tousled','Quiff','Curly','Layered','Long','Waves','Blunt bob','Bun','Loose bun','Ponytail'];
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
    function loft(name,rings,bend=0){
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
            const x=Math.sin(angle)*Math.max(.005,sample(1))+bend*(1-v)**2;
            let z=Math.cos(angle)*Math.max(.005,sample(2))+sample(3);
            if(name==='face'&&z>0){
                // A continuous nose bridge and tip, with soft cheek and brow planes.
                z+=.139*Math.exp(-((x/.133)**2+((y+.245)/.127)**2));
                z+=.053*Math.exp(-((x/.11)**2+((y+.08)/.26)**2));
                z-=.045*Math.exp(-(((Math.abs(x)-.408)/.25)**2+((y+.062)/.19)**2));
            }
            return [x,y,z];
        },name==='face'?80:24,name==='face'?60:20);
    }
    revolve('round',(u,v)=>{const b=(u-.5)*2*Math.PI,h=(v-.5)*Math.PI,r=Math.max(.001,Math.cos(h));return [r*Math.sin(b),Math.sin(h),r*Math.cos(b)]},20,16);
    loft('face',[[-1,.025,.05,.32],[-.94,.295,.377,.249],[-.76,.598,.638,.143],
        [-.48,.842,.829,.082],[-.27,.932,.939,.032],[.10,.977,1.005],[.42,.971,.979],[.79,.72,.72],[1,.03,.03]]);
    loft('tuft',[[-1,.05,.08,.36],[-.82,.43,.38,.21],[-.51,.75,.67,.08],
        [-.08,.97,.94,.02],[.27,1,1],[.65,.82,.78],[.94,.47,.42],[1,.04,.03]],.42);
    loft('cascade',[[-1,.08,.12,.22],[-.91,.51,.57,.18],[-.68,.84,.96,.035],
        [-.20,.98,.91,-.13],[.23,1,.96,.04],[.72,.84,.89],[1,.015,.02]],.2);
    loft('insert',[[-1,.48,.4],[-.96,.92,.71],[-.62,1,.76],[-.34,.98,.8,-.21],
        [.08,.96,.95,-.13],[.42,.93,1,.19],[.74,.87,.98,-.37],[1,.43,.42,-1.43]]);
    loft('sweep',[[-1,.01,.01,.15],[-.74,.48,.51,.14],[-.1,.94,.96,.09],[.42,.96,.95],[.86,.58,.5],[1,.03,.03]],.55);
    loft('tress',[[-1,.03,.09,.04],[-.90,.72,.66],[-.33,.97,.97,.02],[.34,1,1],[.83,.84,.9],[1,.1,.15]]);
    loft('band',[[-1,.91,.91],[-.80,1,1],[.82,1,1],[1,.94,.94]]);
    // Sweep a continuous sleeve or trouser leg along three animated joints in the vertex shader.
    revolve('seam',(u,v)=>[Math.cos(2*Math.PI*u),v,Math.sin(2*Math.PI*u)],16,24);
    loft('lock',[[-1,.012,.015,.26],[-.76,.30,.35,.17],[-.28,.77,.86,.06],[.27,1,1],[.71,.79,.72],[1,.07,.05]],.30);
    loft('upperLimb',[[-1,.30,.36],[-.72,.72,.8],[-.25,.86,.93],[.33,1,1],[.74,.94,.92],[1,.27,.31]]);
    loft('lowerLimb',[[-1,.30,.35],[-.78,.65,.70],[-.29,.74,.81],[.32,1,1],[.75,.84,.9],[1,.33,.35]]);
    revolve('hairCap',(u,v)=>{
        const a=(u-.5)*2*Math.PI,front=(1+Math.cos(a))/2;
        const bottom=-.74+1.11*front**2.38;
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
        const belly=name==='Fat',bust=name==='Voluptuous'?.046:name==='Curvy'?.028:name==='Female Athletic'?.018:name==='Muscular'?.017:0;
        const fit=Math.max(b.hip,b.chest*.92),depth=belly?.168:.121+bust*.43;
        loft('knit'+name,[[-1,.94*fit,.86*depth],[-.92,fit,.94*depth],[-.74,1.04*fit,depth],
            [-.29,fit,depth*.95],[.06,(fit+b.waist)*.51,depth*.94],[.48,b.chest,depth,.008],
            [.71,b.shoulder,.91*depth],[.88,b.shoulder*.91,.79*depth],[1,.063,.059]]);
        loft(name,[[-1,.86*b.hip,belly?.127:.087],[-.89,b.hip,belly?.150:.102],[-.62,b.hip*.97,belly?.153:.097],[-.16,b.waist,belly?.163:.081,belly?.013:0],
            [.14,b.waist*1.035,belly?.158:.087],[.55,b.chest,(belly?.148:.105)+bust,.01],
            [.78,b.shoulder*.98,.099],[.90,b.shoulder*.88,.091],[1,.064,.060]]);
    }
    return meshes;
}

// Paint the face once per palette. The shader blends expressions on the same sculpt.
function faceAtlas(gl,a){
    const sheet=document.createElement('canvas');
    sheet.width=512;sheet.height=1024;
    const c=sheet.getContext('2d'),tau=2*Math.PI;
    const ink=mix(a.hair,'#271623',.74),brow=mix(a.hair,'#391f28',.38);
    function oval(x,y,w,h,color){
        c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill();
    }
    function wash(x,y,w,h,color){
        c.save();c.translate(x,y);c.scale(w,h);
        const g=c.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
        oval(0,0,1,1,g);c.restore();
    }
    function stroke(color,width){
        c.lineCap='round';c.lineWidth=width;c.strokeStyle=color;c.stroke();
    }
    function eye(side,closed,smiling,wistful){
        c.save();c.scale(side,1);
        wash(43,166,29,20,smiling?'#eb6f6498':'#eb71616a');
        wash(34,126,30,18,'#863e4833');
        for(const [x,y] of [[40,164],[50,160],[46,167],[54,165]])oval(x,y,.8,1,'#ad554655');
        const lift=smiling?6:wistful?9:0;
        c.beginPath();c.moveTo(16,108-lift);
        c.bezierCurveTo(24,99-lift,42,95+(wistful?7:0),55,107);
        c.quadraticCurveTo(37,101+(wistful?7:0),19,113-lift);
        c.quadraticCurveTo(14,114-lift,16,108-lift);
        c.fillStyle=brow;c.fill();if(!a.feminine)stroke(brow,1.85);
        if(closed){
            c.beginPath();c.moveTo(16,143);c.quadraticCurveTo(35,156,54,139);
            stroke(ink,3.3);
        }else{
            c.save();c.translate(34,139);c.scale(1,a.feminine?1:.91);
            if(smiling)c.scale(1,.86);
            c.beginPath();c.moveTo(-19,3);
            c.bezierCurveTo(-19,-21,13,-25,20,-4);
            c.bezierCurveTo(21,19,-13,22,-19,3);
            c.save();c.clip();
            const white=c.createLinearGradient(0,-18,0,12);
            white.addColorStop(0,'#aa7676');white.addColorStop(.42,'#fff4e9');white.addColorStop(1,'#fff9ed');
            c.fillStyle=white;c.fillRect(-24,-25,48,50);
            const iris=c.createLinearGradient(0,-13,0,14);
            iris.addColorStop(0,mix(a.eyes,ink,.8));iris.addColorStop(.55,a.eyes);iris.addColorStop(1,mix(a.eyes,'#ffcf83',.68));
            oval(-2,0,14,17,ink);oval(-2,.6,12.5,15.5,iris);
            oval(-2,-.8,8.6,11.6,'#261823');wash(1,10,11,4,'#ffce8666');
            oval(-2-side*5,-7,4.15,4.8,'#fffdf5');oval(-2+side*6,5,1.9,2.25,'#fffbde');
            c.restore();
            c.beginPath();c.moveTo(-19,3);c.bezierCurveTo(-19,-21,13,-25,20,-4);stroke(ink,a.feminine?3.6:2.7);
            c.restore();
        }
        if(a.feminine){
            c.beginPath();c.moveTo(49,closed?143:130);c.quadraticCurveTo(55,closed?143:137,60,closed?136:129);
            c.quadraticCurveTo(58,closed?145:138,52,closed?144:141);c.fillStyle=ink;c.fill();
        }
        c.restore();
    }
    for(let i=0;i<4;i++){
        c.save();c.translate(256,256*i);
        const closed=i===1,smiling=i===2,wistful=i===3;
        for(const side of [-1,1])eye(side,closed,smiling,wistful);
        wash(0,161,13,11,'#e36d5e66');wash(-1,157,6,5,'#ffefbd70');
        wash(0,169,8,3,'#893e4344');
        wash(0,191,19,8,'#b44b5250');
        if(smiling){
            c.beginPath();c.moveTo(-17,181);c.quadraticCurveTo(0,188,17,181);
            c.bezierCurveTo(11,205,-12,205,-17,181);c.fillStyle='#6c3038';c.fill();c.clip();
            oval(0,198,11,6,'#ef9388');oval(0,182,20,7,'#fff6df');
        }else{
            const w=closed?9:wistful?8:14;
            c.beginPath();c.moveTo(-w,184);c.quadraticCurveTo(0,wistful?181:closed?189:195,w,183);stroke('#883d40',2.45);
            if(!wistful)wash(-1,192,8,2,'#ffcbacaa');
        }
        c.restore();
    }
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
    return tex;
}
function expression(anim,time,slot,closed){
    const cycle=(time+slot*5.23)%14.3;
    const blink=closed?1:ease(clamp(1-Math.abs(cycle-12.6)/.35,0,1));
    const laugh=['dance','wave','chat','movie','roll','stir','music'].includes(anim);
    const smile=laugh?ease(clamp(.33+.76*Math.sin(time*(anim==='chat'?2.35:.78)+slot),0,1)):0;
    const thoughtful=['heart','reflect','pickup','gym'].includes(anim);
    return [blink,smile,thoughtful?.73:0];
}

// Activity portraits and the lightweight Canvas renderer.
// Original, layered 128px chibi art. Pose parameters are continuous, not PNG swaps.
function drawSprite(ctx,a,anim,frame,pose=0,phase=0,facing=1,side=0){
 const look=avatarAppearance(a,state.avatars.indexOf(a)),shape=avatarBuilds[bodyMesh(look)];
 const W=ctx.canvas.width,H=ctx.canvas.height;ctx.clearRect(0,0,W,H);ctx.save();ctx.scale(W/128,H/128);ctx.imageSmoothingEnabled=false;
 const ink=mix(a.hair,'#30232f',.65), hair=a.hair, skin=a.skin, shirt=a.shirt,pants=a.pants;
 const hs=mix(hair,'#e8b2aa',.32),hh=mix(hair,'#f0c6b5',.48),hd=shadeColor(hair,.62),ss=mix(skin,'#ffe7cc',.50),sd=mix(skin,'#a85d72',.32),sh=mix(shirt,'#ffebd7',.30),sl=shadeColor(shirt,.70),ph=mix(pants,'#d5b7cc',.24),pd=shadeColor(pants,.68);
 const walking=anim==='walk', seated=['read','write','type','sit','rest','eat','movie','novel','chat'].includes(anim)||(anim==='kiss'&&activePair()?.startsWith('Make out on ')), sit=seated?pose:0, asleep=['sleep','cuddle'].includes(anim), hug=anim==='hug', kiss=anim==='kiss', cuddle=anim==='cuddle', hold=anim==='hold', t=phase||frame*.52;
 const step=walking?Math.cos(t):0,bob=walking?(1-Math.cos(2*t))*1.05:anim==='dance'?Math.sin(t)*2.3:Math.sin(t*.45)*.65;
 const poly=(pts,c)=>{ctx.fillStyle=c;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(Math.round(x),Math.round(y)):ctx.moveTo(Math.round(x),Math.round(y)));ctx.closePath();ctx.fill()};
 const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 const ellipse=(x,y,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()};
 const line=(points,c,width=2)=>{ctx.strokeStyle=c;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()};
 const long=['Long','Waves','Ponytail','Layered'].includes(a.style); const back=side===2; const profile=side===1;
 ctx.translate(64,124);ctx.scale(facing*(.4+shape.shoulder*3.2),.94*avatarHeights[look.stature]);ctx.translate(-64,-124-bob);
 if(anim==='pickup'&&delivery){const crouch=1-ease(clamp((delivery.elapsed-.25)/.72,0,1));ctx.translate(0,124);ctx.scale(1+.035*crouch,1-.19*crouch);ctx.translate(0,-124);}

 // Legs bend into a real seated silhouette, with knees out and slippers forward.
 for(let i=0;i<2;i++){let k=i?1:-1,x=64+k*9,dx=step*k*8,dy=step*k*2;
  const forward=profile?18:k*8;
  const lift=walking?Math.max(0,-k*Math.sin(t))*7:0;
  let knee=[x+dx*.69+forward*sit,101-sit*5+dy-lift*.56],foot=[x+dx+(forward+k*3)*sit,119-sit*2+dy-lift];
  line([[x,88+sit*7],knee,foot],ink,17);line([[x,88+sit*7],knee,foot],pants,13);line([[x-3,91+sit*7],[knee[0]-3,knee[1]],[foot[0]-3,foot[1]-3]],ph,3);line([[knee[0]+5,knee[1]],[foot[0]+5,foot[1]-2]],pd,2);
  let fx=foot[0],fy=foot[1];poly([[fx-9,fy-4],[fx+6,fy-4],[fx+10,fy],[fx+10,fy+5],[fx-10,fy+5],[fx-11,fy]],ink);poly([[fx-8,fy-3],[fx+5,fy-3],[fx+8,fy],[fx+8,fy+3],[fx-9,fy+3],[fx-9,fy]],'#edd6c7');r(fx-7,fy+2,15,2,'#b89499');r(fx-4,fy-2,3,2,'#fff0dd');}
 const bodyY=sit*7;ctx.translate(0,bodyY);
 // Hair silhouette behind the body, with scalloped waves.
 if(long){poly([[35,25],[45,10],[78,10],[92,24],[100,43],[96,61],[101,74],[91,88],[81,84],[74,91],[56,86],[44,91],[31,82],[27,67],[30,50]],ink);for(let i=0;i<6;i++){let x=36+i*10,y=48+(i%2)*9;ellipse(x,y,11,23,hd);ellipse(x-2,y-3,9,20,hair);line([[x-5,y-15],[x-7,y-4],[x-4,y+9],[x+1,y+13]],hs,2);}}
 // Neck, knit sweater, shaded collar and hem.
 r(55,54,18,12,ink);r(57,54,14,12,sd);r(58,54,10,9,skin);
 poly([[50,60],[58,62],[70,62],[78,60],[89,70],[91,88],[83,96],[46,96],[37,88],[39,72]],ink);
 poly([[50,63],[58,65],[70,65],[77,63],[86,72],[88,87],[81,93],[47,93],[40,87],[42,73]],shirt);poly([[79,65],[86,72],[88,87],[81,93],[73,92],[79,84]],sl);poly([[47,66],[56,65],[57,90],[46,90],[42,84],[44,73]],sh);r(48,90,32,3,sl);for(let i=0;i<8;i++)r(49+i*4,91,1,2,sh);line([[54,63],[58,68],[70,68],[75,63]],sh,3);
 for(let x=50;x<=78;x+=6){line([[x,72],[x+2,77],[x,82],[x+2,87]],mix(shirt,sh,.57),1.5);}
 if(!back&&['Academy jacket','Weekend suit','Cloud cardigan','Flight jacket'].includes(look.outfit)){
   const jacket=look.outfit==='Flight jacket';
   r(55,66,18,25,jacket?'#46514a':'#ffeed5');
   for(const k of [-1,1]){
    line([[64+10*k,65],[64+8*k,91]],sl,2);
    poly([[64+8*k,65],[64+18*k,66],[64+10*k,79]],sh);
    r(62+15*k,83,5,5,sl);
   }
 }else if(look.outfit==='Hoodie'){
   ellipse(64,65,20,5,sl);r(56,83,16,6,sh);
   for(const k of [-1,1])line([[64+4*k,65],[64+5*k,76]],'#fff3da',1.5);
 }else if(look.outfit==='Pullover'&&!back)poly([[70,73],[73,72],[75,73],[77,72],[79,73],[75,78]],'#ffdc8c');
 // Arms use joints and ease into reading, waving, exercising or embracing.
 for(let i=0;i<2;i++){let k=i?1:-1,shoulder=[64+k*20,70],elbow=[64+k*25,82],hand=[64+k*24,91];
 if(walking){elbow[0]-=step*k*4;hand[0]-=step*k*7;hand[1]-=Math.abs(step)*3;}
 if(anim==='pickup'){
     const lift=delivery?ease(clamp((delivery.elapsed-.12)/.72,0,1)):0;
     hand=[64+k*(19-8*lift),99-20*lift];elbow=[64+k*24,88-7*lift];
 }
 if(seated){elbow=[64+k*(22-3*sit),81];hand=anim==='sit'?[64+k*(24-12*sit),91+2*sit+Math.sin(t*.5+i)*.4]:[64+k*(24-13*sit),91-12*sit+Math.sin(t*1.7+i)*sit*1.5];}
 if(anim==='reflect'){elbow=[64+k*19,82];hand=i?[71,58]:[73,83];}
 if(anim==='rest'){hand=[64+k*6,77+(i?Math.sin(t)*2:0)];}
 if(anim==='write'&&i===1){hand=[68+4*Math.sin(t),78];}
 if(anim==='wave'&&i===1){elbow=[89,71];hand=[95+Math.sin(t*1.3)*5,56+Math.cos(t)*3];}
 if(anim==='gym'||anim==='dance'){elbow=[64+k*27,76-Math.sin(t)*6];hand=[64+k*32,70-Math.sin(t)*10];}
 if(hug||kiss||hold||cuddle){let inward=i===1;if(inward){let target=hug?[113,72]:kiss?[105,61]:cuddle?[105,77]:[100,89];elbow=[89+pose*8,82-pose*9];hand=[lerp(hand[0],target[0],pose),lerp(hand[1],target[1],pose)];}else if(hug||kiss||cuddle){elbow=[42+pose*19,82-pose*5];hand=[lerp(hand[0],102,pose),lerp(hand[1],hug?84:kiss?77:91,pose)];}}
 if(anim==='eat'){const bite=mealLift(t);elbow=[64+k*21,82-(i?bite*8:0)];hand=i?[76-4*bite,75-18*bite]:[52,81] }
 if(anim==='chat'&&i===1){elbow=[87,78];hand=[91+4*Math.cos(t),69+7*Math.sin(t)];}
 if(anim==='roll'){elbow=[64+k*20,76];hand=[64+k*12,79+4*Math.sin(t)]}
 if(anim==='stir'){elbow=[64+k*20,76];hand=[64+k*10+(i?Math.sin(t)*5:0),72+4*Math.cos(t)]}
 if(anim==='heart'){elbow=[64+k*22,82];hand=[64+k*9,78+Math.sin(t)*1.5];}
 line([shoulder,elbow,hand],ink,15);line([shoulder,elbow,hand],look.outfit==='Fitted tee'?skin:shirt,11);line([[shoulder[0]-2,shoulder[1]],[elbow[0]-2,elbow[1]],[hand[0]-2,hand[1]-1]],sh,2);if(look.outfit==='Fitted tee')line([elbow,hand],skin,8);ellipse(hand[0],hand[1],6,5,ink);ellipse(hand[0],hand[1]-1,4.5,4,skin);r(hand[0]-2,hand[1]-3,3,2,ss);
 if(anim==='gym'&&pose>.25){r(hand[0]-9,hand[1]-4,18,8,'#5e526a');r(hand[0]-10,hand[1]-7,5,14,'#81728c');r(hand[0]+5,hand[1]-7,5,14,'#81728c');}}
 // A larger anime-inspired head: rounded silhouette, layered highlights, ears and lashes.
 let hy=asleep?1:0;let lean=(hug||kiss||cuddle)?pose*(kiss?9:hug?5:4):0;ctx.translate(lean,hy);if(lean){ctx.translate(64,43);ctx.rotate((kiss?.13:hug?.09:.06)*pose);ctx.translate(-64,-43)}
 poly([[45,8],[78,7],[91,14],[100,27],[102,43],[95,56],[83,64],[49,64],[36,57],[27,45],[28,27],[35,15]],ink);
 ellipse(64,35,34,28,hair);ellipse(64,38,26,24,sd);const cheekLight=ctx.createRadialGradient(54,28,2,64,39,28);cheekLight.addColorStop(0,ss);cheekLight.addColorStop(.70,skin);cheekLight.addColorStop(1,sd);ellipse(63,36,25,23,cheekLight);
 if(!back){ellipse(37,40,6,8,sd);ellipse(37,40,4,5,skin);ellipse(91,40,6,8,sd);ellipse(91,40,4,5,skin);poly([[42,48],[51,54],[75,55],[85,48],[80,58],[68,61],[53,59]],skin);ellipse(55,50,5,2.5,mix(skin,'#e4889b',.58));ellipse(80,50,5,2.5,mix(skin,'#e4889b',.58));}
 // Swept bangs and individual locks. Curly/Bun have different silhouettes.
 poly([[30,28],[36,17],[47,10],[72,9],[85,13],[94,22],[96,39],[88,42],[82,30],[75,23],[65,21],[57,28],[47,34],[49,25],[41,36],[35,43]],hair);
 poly([[35,23],[43,15],[54,12],[68,12],[57,16],[46,21],[39,30]],hs);poly([[55,13],[71,11],[82,15],[88,21],[76,18],[65,19]],hs);poly([[80,22],[91,27],[93,39],[88,37]],hd);line([[39,18],[46,14],[53,13]],hh,2);line([[67,13],[75,14],[81,17]],hh,1.5);
 if(a.style==='Curly'||a.style==='Bun'){for(let j=0;j<8;j++){let x=34+j*8.6,y=17-7*Math.sin(j/7*Math.PI);ellipse(x,y,8,7,ink);ellipse(x,y-1,6.5,5.5,hair);line([[x-4,y-2],[x-1,y-4],[x+3,y-3]],hs,2);}}
 if(a.style==='Tousled')for(let j=0;j<7;j++){
    const x=38+j*8,y=16+4*Math.sin(2*j);
    poly([[x-8,y+5],[x-5,y-10],[x+12,y+8],[x+3,y+13]],j%2?hs:hair);
 }
 if(a.style==='Quiff'){ellipse(62,15,22,12,hair);line([[42,19],[61,8],[80,13]],hs,3)}
 if(a.style==='Waves')for(const x of [32,96])for(let i=0;i<4;i++)ellipse(x+4*Math.sin(i*3+t*.3),41+10*i,8,11,i%2?hair:hd);
 if(a.style==='Blunt bob'){for(const x of [30,88])r(x,29,12,32,hair);if(!back)r(41,21,46,10,hair)}
 if(a.style==='Loose bun'){ellipse(62,10,17,10,hair);ellipse(68,7,10,6,hs);for(const k of [-1,1])line([[64+24*k,27],[64+22*k,38],[64+26*k,52]],hair,3)}
 if(a.style==='Ponytail'){ellipse(90,27,9,8,sh);ellipse(97,44,8,16,hair);ellipse(96,57,5,10,hd);}
 if(a.style==='Bun'){ellipse(72,8,16,10,ink);ellipse(72,7,13,8,hair);line([[63,4],[70,2],[78,4]],hs,2);poly([[84,13],[92,5],[99,8],[94,15],[101,19],[98,25],[87,19]],'#f0d5bc');r(88,13,7,6,'#dcb49f');}
 if(long){for(let j=0;j<2;j++){let x=j?90:35;line([[x,28],[x+(j?4:-4),45],[x+(j?1:-1),59]],hair,8);line([[x-1,30],[x+(j?2:-6),44],[x-2,55]],hs,2);}}
 if(back){ellipse(64,35,29,25,hair);for(let j=0;j<5;j++)line([[43+j*9,20],[41+j*9,37],[43+j*9,55]],j%2?hs:hd,2);}
 else {let blink=asleep||(hug||kiss)&&pose>.65||anim==='music'&&Math.sin(t*.6)>.65||frame%34===33;for(let x of profile?[67]:[48,73]){line([[x,32],[x+5,30],[x+10,32]],hd,2);if(blink){line([[x,42],[x+4,39],[x+9,42]],ink,2.5)}else{poly([[x,37],[x+9,36],[x+12,39],[x+11,47],[x+2,47],[x,44]],ink);ellipse(x+6,42,4.4,5.2,look.eyes);ellipse(x+6,43,2.7,3.1,mix(look.eyes,'#f5d1bf',.4));ellipse(x+3.8,38.8,2.1,2.3,'#fff4dc');r(x+8,44,2,2,'#f5c7bd');r(x-2,37,3,2,ink)}}if(profile){poly([[86,43],[91,46],[86,48]],sd);if(kiss&&pose>.5){ellipse(89,52,3,2,'#ac6575')}else line([[82,52],[86,53],[89,51]],'#a65d6e',2)}else{r(63,46,3,2,sd);line([[60,52],[64,54],[68,52]],'#a65d6e',2);}if(a.glasses){for(let x of [44,70]){ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.strokeRect(x,35,17,15)}r(61,40,9,2,ink)}}
 if(!back&&!profile&&expression(anim,t,0,false)[1]>.55){ellipse(64,53,5.5,3.8,'#783f43');ellipse(64,52,4.4,1.4,'#ffeddb')}
 if(anim==='music'){line([[32,39],[32,22],[45,13],[82,13],[96,23],[96,39]],'#d3b6df',4);for(let x of [29,91]){r(x,32,9,17,ink);r(x+1,33,7,14,'#c6a3d6');r(x+2,35,2,10,'#e9d6ea');}}
 if(look.outfit==='Academy jacket'){poly([[50,64],[62,71],[60,81]],sh);poly([[76,64],[66,71],[68,81]],sh)}
 if(lean){ctx.translate(64,43);ctx.rotate(-(kiss?.13:hug?.09:.06)*pose);ctx.translate(-64,-43)}ctx.translate(-lean,-hy);if(anim==='rest'&&pose>.3&&!back){r(59,68,10,17,ink);r(60,70,8,12,'#b9a7cb');r(61,72+Math.round((Math.sin(t)+1)*2),5,3,'#f1d6b7')}
 if(anim==='pickup'&&delivery?.elapsed>=.95){poly([[51,75],[79,75],[79,90],[51,90]],'#a26d60');poly([[52,76],[78,76],[78,89],[52,89]],'#ffedcb');poly([[52,76],[65,85],[78,76]],'#e1c19f');ellipse(65,84,3,3,'#ae4f64');}
 if(anim==='eat'&&pose>.68&&!back){
    const bite=mealLift(t),tipX=66-3*bite,tipY=75-18*bite;
    ellipse(60,81,13,8,'#78aaa1');ellipse(60,77,13,4,'#f5e1c5');
    ellipse(54,76,3,2,'#d59255');ellipse(62,77,3,2,'#83a35d');
    line([[76-4*bite,tipY],[tipX,tipY]],'#c5c1b5',3);ellipse(tipX,tipY,4,2,'#ede0c7');
 }
 if(anim==='novel'&&!back){r(46,66,36,23,'#617985');r(48,68,32,18,'#f7d793');r(63,67,2,22,ink)}
 if(anim==='movie'&&!back){r(52,77,24,12,'#d16560');for(let j=0;j<6;j++)ellipse(54+j*4,76-j%2*2,3,3,'#ffeaaa')}
 if(anim==='roll')r(47,77+4*Math.sin(t),34,5,'#c88855');
 if(anim==='stir')line([[74+5*Math.sin(t),65],[71,84]],'#b97c4b',4);
 if(asleep&&!cuddle&&pose>.48){let f=ease(clamp((pose-.48)/.52,0,1)),y=124-47*f;poly([[39,y],[88,y],[93,117],[87,124],[41,124],[35,118]],'#635879');poly([[42,y+2],[85,y+2],[89,117],[85,121],[43,121],[39,117]],'#a59ac1');for(let j=0;j<5;j++)r(43+j*9,y+4,1,Math.max(0,116-y),'#c1b3d5');line([[42,y+3],[85,y+3]],'#e2c8d8',3);}
 if(anim==='heart'){poly([[51,78],[55,73],[64,77],[73,73],[78,78],[77,85],[64,96],[51,85]],'#bd5874');poly([[54,78],[58,76],[64,80],[73,76],[75,80],[64,91],[54,83]],'#ee95a3');}
 ctx.restore();
}

// Positions share the same anchors as the corresponding seats and work surfaces.
const cookStep=.222;
function kitchenRoles(){
    const pair=activePair();
    if(pair)return pair==='Cook together'?2:pair==='Cook & chat'?1:0;
    return Number(current(state.avatars[0])==='Cooking')+Number(current(state.avatars[1])==='Cooking');
}
function activityFurniture(){
    if(!isLiving())return activePair()==='Make out on the desk'?'clear':activePair()==='Make out on the sofa'?'fold':'normal';
    return String(kitchenRoles())+(activePair()==='Dinner for two'?'dinner':'');
}
function televisionProgram(){
    const saved=state.decor?.television||'Moonlit castle';
    if(saved!=='Off'||!isLiving())return saved;
    const pair=activePair();
    const watching=pair?['Movie night','Make out on the sofa'].includes(pair)
        :state.avatars.some(a=>current(a)==='Watching TV');
    return watching?'Moonlit castle':'Off';
}
function dateGoal(kind,slot,key){
    const side=slot?1:-1;
    if(kind==='Make out by the window'){
        const offset=renderCharacter ? .202:.34;
        return {key,mode:'pair',anim:'kiss',date:true,
            approach:[-2.98,0,-1.12+side*.56],end:[-2.98+side*.018,0,-1.12+side*offset*actorScale(slot)],
            heading:slot?Math.PI:0};
    }
    // A seat's yaw points toward the clear aisle. Turn the upper body inward
    // while the knees and feet continue to face over the edge of the seat.
    let x,z,y,yaw,clear;
    switch(kind){
        case 'Make out on the desk':[x,z,y,yaw,clear]=[2.63,-2.765,.95,0,.97];break;
        case 'Make out on the kitchen counter':[x,z,y,yaw,clear]=[1.52,3.208,.997,Math.PI,.72];break;
        case 'Make out on the bed':
            [x,y,z]=bedToWorld([-2.64,isAttic() ? .807:.795,1.16]);
            yaw=isAttic()?Math.PI/2:Math.PI;clear=.65;break;
        default:
            [x,z,y,yaw,clear]=isLiving()?[-.74,.36,.765,Math.PI,.50]:[-2.65,-2.42,.75,0,.66];
    }
    const forward=Math.sin(yaw),out=Math.cos(yaw),scale=actorScale(slot);
    const seat=(offset,depth,height)=>[x+out*offset+forward*depth,height,z-forward*offset+out*depth];
    return {key,mode:'pair',anim:'kiss',date:true,lounge:true,heading:yaw-side*Math.PI/2,
        approach:seat(.34*side,clear,0),end:seat(side*(renderCharacter ? .202*scale:.34),.018*side,y-.151*scale)};
}
function sharedHomeGoal(activity,slot,kind,key){
    if(kind?.startsWith('Make out '))return dateGoal(kind,slot,key);
    if(!isLiving()){
        if(kind==='Read together'||(!kind&&activity==='Reading a book'))
            return loungeGoal(slot,'sofa','novel',key);
        return null;
    }
    // The server stamps the inviter's slot. Both screens agree on who's at the stove.
    if(kind==='Cook & chat'&&state.interaction.from!==slot){
        return {key,mode:'sit',anim:'chat',lounge:true,heading:Math.PI-.56,
            approach:[1.32,0,2.48],end:[1.38,.997-.151*actorScale(slot),3.20]};
    }
    if(kind==='Cook & chat'||kind==='Cook together'||(!kind&&activity==='Cooking')){
        const prep=slot===1&&kitchenRoles()===2,anim=prep?'roll':'stir';
        const point=[prep?1.45:2.36,cookStep,2.865];
        return {key:key+anim,anim,mode:'stand',approach:[point[0],0,2.61],end:point,heading:0};
    }
    if(kind==='Movie night'||(!kind&&activity==='Watching TV')){
        const x=-.74+(slot?1:-1)*(kind ? .265 : .40);
        return {key,mode:'sit',anim:'movie',lounge:true,heading:Math.PI,
            approach:[x,0,-.116],end:[x,.765-.151*actorScale(slot),.355]};
    }
    if(kind==='Dinner for two'||(!kind&&activity==='Eating')){
        const [x,z]=diningChairs[slot];
        return {key,mode:'sit',anim:'eat',heading:slot?-Math.PI/2:Math.PI/2,
            approach:[x,0,2.03],end:[x,.74-.402*actorScale(slot),z],dining:true};
    }
    return null;
}
function momentArms(anim,k,chest,t,index,scale){
    if(anim==='stir'){
        const a=t*1.23;
        const hand=k===1?[.052*Math.sin(a),1.29,.366+.052*Math.cos(a)]:[-.265,1.15,.418];
        return [[k*.197,chest+.086,.164],hand.map((v,i)=>(v-(i===1?cookStep:0))/scale)];
    }
    if(anim==='roll'){
        const forward=.406+.077*Math.sin(t*1.15);
        return [[k*.168,chest+.049,.145],[k*.192/scale,(1.104-cookStep)/scale,forward/scale]];
    }
    if(anim==='chat'){
        // One hand rests on the worktop while the other gestures to the cook.
        if(k>0)return [[.169,chest-.154,.015],[.204,.19,.026]];
        const wave=.5+.5*Math.sin(.72*t);
        return [[-.189,chest-.095,.099],[-.212-.037*wave,chest+.085*wave,.165+.06*wave]];
    }
    if(anim==='novel')return [[k*.169,chest-.096,.059],[k*.143,chest-.025+.009*Math.sin(t*.8),.231]];
    if(anim==='movie'){
        const lift=k<0?0:mealLift(t*.58);
        return [[k*.163,chest-.095+.079*lift,.104],
            [k*.091-.054*lift,chest-.090+.257*lift,.228-.052*lift]];
    }
}
function momentProps(anim,hands,add,oval,t,index,scale){
    const [left,right]=hands;
    if(anim==='stir'){
        const [x,y,z]=right;
        oval(x,y-.034,z+.039,.012,.152,.012,'#a66339',-.47);
        oval(x,y-.151,z+.101,.032,.048,.02,'#c68a57',-.47);
        for(let i=0;i<3;i++){
            const v=(t*.28+i/3)%1,r=.018*Math.sin(v*Math.PI);
            oval((i-1)*.061+.022*Math.sin(v*6), (1.18-cookStep+v*.315)/scale,.504/scale,r,r*1.67,r,'#fce5c8');
        }
    }else if(anim==='roll'){
        const [x,y,z]=right;
        oval(0,y,z,.244/scale,.017,.017,'#a06443');
        oval(0,y,z,.166/scale,.042,.042,'#d49560');
    }else if(anim==='movie'){
        const [,y,z]=left;
        add('cup',0,y+.018,z,.106,.069,.086,'#c15458');
        oval(0,y+.083,z,.106,.009,.088,'#fff3cd');
        for(let n=0;n<11;n++){
            const a=n*2.4,r=.024*Math.sqrt(n);
            oval(r*Math.sin(a),y+.102-.002*n,z+r*Math.cos(a),.023,.019,.021,n%2?'#fff3cf':'#edbb6b');
        }
        if(mealLift(t*.58)<.95&&Math.sin(t*.58*.72)>0)oval(right[0]-.011,right[1]+.022,right[2],.016,.016,.016,'#ffebbc');
    }else if(anim==='novel'){
        const [,y,z]=left,cover=index?'#aa627d':'#417578';
        for(const k of [-1,1]){
            add('page',k*.076,y+.036,z+.018,.077,.105,.009,cover,.31,0,k*.24);
            add('page',k*.073,y+.039,z+.006,.071,.097,.007,'#f2ddae',.31,0,k*.24);
            oval(k*.077,y+.058,z+.037,.022,.018,.007,'#f5ce82');
        }
    }
}

function rugHeight(x,z){
    if(windowNook())[x,,z]=atPart('sofa',[x,0,z],true);
    const radius=Math.hypot(x/2.02,(z+.25)/1.74);
    return .074*ease(clamp((1.04-radius)/.08,0,1));
}
function floorHeight(x,z){return Math.max(rugHeight(x,z),matHeight(x,z))}
function actorScale(i){return avatarHeights[avatarAppearance(state.avatars[i],i).stature]}
function bedDestination(slot,cuddling){
    const scale=actorScale(slot);
    // Heads meet the pillows even when the two characters have different heights.
    return bedToWorld([cuddling?(slot===0?-2.45:-2.78):(slot===0?-2.24:-3.04),.894,3.12-1.08*scale]);
}
function pairDestination(kind,slot){
    const side=slot===0?-1:1,scale=actorScale(slot);
    const grips=renderCharacter?{Hug:.135,Kiss:.164,'Hold hands':.247}:{Hug:.25,Kiss:.34,'Hold hands':.39};
    const separation=grips[kind]??.56;
    return [side*separation*scale,0,.94+(kind==='Hug'?side*.071:kind==='Kiss'?side*.021:0)];
}
let quiltKey='',quiltVertices=[];
function drawBedQuilts(){
    const sleepers=actors.filter(m=>['sleep','cuddle'].includes(m.anim)&&m.tilt>.75);
    if(!sleepers.length)return;
    const key=activePackage()+(state.decor?.quilt||'')+JSON.stringify(sleepers.map(m=>[m.anim,m.p,m.tilt,actorScale(actors.indexOf(m))]));
    if(key===quiltKey){verts.push(...quiltVertices);return}
    const first=verts.length;
    const shared=sleepers.length===2&&sleepers.every(m=>m.anim==='cuddle');
    for(const group of shared?[sleepers]:sleepers.map(m=>[m])){
        const points=group.map(m=>worldToBed(m.p));
        const center=points.reduce((sum,p)=>sum+p[0],0)/points.length;
        const half=shared?.64:.39;
        const start=Math.min(...points.map(p=>p[2]))-.22;
        const end=Math.max(...points.map((p,k)=>p[2]+.86*actorScale(actors.indexOf(group[k]))));
        const tuck=Math.max(...group.map(m=>ease(clamp((m.tilt-.75)/.82,0,1))));
        function vertex(i,j){
            const u=i/16,v=j/12,x=center+(u*2-1)*half,z=lerp(start,end,v);
            const mound=Math.max(...points.map(p=>Math.exp(-(Math.max(0,Math.abs(x-p[0])-.065)**2)/.087)));
            const edge=Math.min(1,(1-Math.abs(2*u-1))*4);
            const rise=(.27+.032*Math.sin(v*Math.PI/2))*mound*Math.min(1,v*6+.14);
            const height=.803+tuck*edge*(.027+rise+.009*Math.cos(u*10*Math.PI+v*3));
            return bedToWorld([x,height,z]);
        }
        const grid=Array.from({length:17},(_,i)=>Array.from({length:13},(_,j)=>vertex(i,j)));
        const base=isAttic()?atticQuilt(state.decor||{}):'#c99c71';
        for(let i=0;i<16;i++)for(let j=0;j<12;j++){
            const fabric=j===11?'#eed3ad':(i===2||i===13||j===9)?'#dbc29d':base;
            face(grid[i][j],grid[i][j+1],grid[i+1][j+1],grid[i+1][j],fabric,.94+.04*Math.sin(i*.75));
        }
        // Fold the open end down onto the sheet; viewed from the pillow there is no gap.
        for(let i=0;i<16;i++){
            const a=grid[i][12],b=grid[i+1][12];
            face(a,b,[b[0],.802,b[2]],[a[0],.802,a[2]],'#c9aa89',.96);
        }
    }
    quiltKey=key;quiltVertices=verts.slice(first);
}

function mealLift(t){
    // Pause at the bowl and at the mouth, with a longer beat to chew.
    return ease(clamp((.5-.5*Math.cos(t*.72)-.1)/.76,0,1));
}
function gestureArms(anim,k,b,chest,sway,t,index){
    const side=index===0?1:-1;
    if(anim==='hug')return [[sway+k*(b.shoulder+.052),chest+(k>0?.054:-.04),.17],[-.09+k*.118,chest+(k>0?.094+.016*Math.sin(t*.95):-.023),.32]];
    if(anim==='kiss')return k>0?[[.185,chest-.020,.140],[.128,chest+.062,.265]]:[[-.202,chest-.093,.130],[-.129,chest-.116,.275]];
    if(anim==='hold'&&k===side){
        const targetY=.76*(actorScale(1-index)/actorScale(index)+1)*.5;
        return [[sway+k*(b.shoulder+.018),chest-.036,.059],[k*.247,targetY,.078/actorScale(index)]];
    }
    if(anim==='cuddle')return [[k*.18,chest-.051,.074],[k*.095,chest+.01,.14]];
    if(anim==='sleep')return [[k*.17,chest+.031,.04],[k*.131,chest+.18,.065]];
    if(anim==='gym'){
        const curl=.5+.5*Math.sin(t*1.40+k*.28);
        return [[sway+k*(b.shoulder+.018),chest-.078,.014],[sway+k*(b.shoulder+.02),chest-.214+.274*curl,.077+.108*Math.sin(Math.PI*curl)]];
    }
    if(anim==='eat'){
        const bite=mealLift(t);
        if(k<0)return [[sway-.18,chest-.104,.083],[sway-.094,chest-.082,.235]];
        return [[sway+.194,chest-.075+.096*bite,.122],
                [sway+.091-.019*bite,chest+.007+.199*bite,.264-.068*bite]];
    }
    if(anim==='heart'){
        const cradle=.018*Math.sin(t*.86);
        return [[k*.18,chest-.091+cradle,.082],[k*.076,chest-.03+cradle,.18-.014*Math.cos(t*.86)]];
    }
    if(anim==='music'&&k===1)return [[.22,chest+.024,.062],[.152,chest+.244,.042]];
    if(anim==='rest')return [[k*.17,chest-.10,.070],[k*(k<0?.047:.027),chest-.014+(k>0?.027*Math.sin(t*1.15):0),.199]];
    if(anim==='reflect')return k===1?[[.167,chest-.085,.134],[.038,chest+.156,.137]]:[[-.148,chest-.109,.068],[.067,chest-.080,.112]];
    if(['write','read','type'].includes(anim))return deskHands(anim,k,chest,t,index);
    if(anim==='sit')return [[k*.195,chest-.09,.046],[k*.118,chest-.15,.145]];
    return null;
}

function drawActivityItem(anim,hands,add,oval,t,index){
    const [left,right]=hands,mid=left.map((v,i)=>(v+right[i])*.5);
    const [x,y,z]=mid;
    if(anim==='heart'){
        add('heart',x,y+.055,z+.029,.123,.119,.068,'#e56584',0,.055*Math.sin(t*.8));
        oval(x-.049,y+.115,z+.080,.021,.010,.006,'#f4afbd',0,.52);
    }else if(anim==='gym'){
        for(const [hx,hy,hz] of hands){
            oval(hx,hy,hz,.106,.014,.014,'#ddd3c5');
            for(const k of [-1,1]){
                oval(hx+k*.081,hy,hz,.027,.065,.065,plateColors[index]);
                oval(hx+k*.102,hy,hz,.014,.050,.050,'#c0acb3');
            }
        }
    }else if(anim==='eat'){
        const [lx,ly,lz]=left,[rx,ry,rz]=right;
        const bowlX=lx+.060,bowlY=ly+.036;
        add('cup',bowlX,bowlY,lz,.103,.047,.095,'#76aaa3');
        oval(bowlX,bowlY+.048,lz,.104,.008,.096,'#f6dcad');
        oval(bowlX,bowlY+.052,lz,.092,.015,.082,'#eee4ce');
        for(let i=0;i<7;i++){
            const a=2.4*i;
            oval(bowlX+.054*Math.sin(a),bowlY+.066,lz+.048*Math.cos(a),.015,.012,.015,i%2?'#89a568':'#e49758');
        }
        const bite=mealLift(t);
        const tip=[rx-.067,ry+.001+.018*bite,rz-.032];
        oval(rx-.025,ry+.008*bite,rz-.012,.054,.006,.006,'#d3c8be',0,-.25*bite,-.44);
        oval(...tip,.026,.009,.020,'#d3c8be');
        if(Math.sin(t*.72)>0&&bite<.97)oval(tip[0],tip[1]+.010,tip[2],.019,.012,.016,'#f4dab2');
    }else if(anim==='write'){
        const [rx,ry,rz]=right;
        oval(rx+.012,ry+.018,rz,.006,.050,.006,'#a47848',.22,-.43);
    }else if(anim==='rest'){
        const [hx,hy,hz]=left;
        add('page',hx+.033,hy+.031,hz+.017,.046,.075,.009,'#443b50',-.26);
        add('page',hx+.033,hy+.034,hz+.007,.038,.062,.002,'#a69bc4',-.26);
        oval(hx+.022,hy+.039+.019*Math.sin(t*1.15),hz-.001,.019,.013,.003,'#f2cab6',-.26);
    }else if(anim==='pickup'){
        add('page',x,y,z,.109,.009,.069,'#f5ddbc',-.6);
        oval(x,y+.01,z+.014,.017,.008,.017,'#b65e72',-.6);
    }else if(anim==='music'){
        // Earpieces follow the head mesh; a small player stays in the free hand.
        add('page',...left,.029,.043,.012,'#787489',-.15);
    }
}

// Room-space destinations and transitions. Distances are in the same units as the furniture.
const walkSpots=[[-.9,0,1.65],[.4,0,2.15],[1.45,0,.75],[1.15,0,-1.75],[-.6,0,-2.15],[-1.2,0,1.0]];
const floorSpots={'Listening to music':[-1.20,0,-1.63],'Missing you':[.40,0,-2.85]};
const pairGestures={Wave:'wave',Hug:'hug',Kiss:'kiss','Hold hands':'hold',Dance:'dance'};
const entrySeconds={sleep:2.45,sit:1.2,pair:2,stand:.28,roam:.28};

// Keep the pelvis on the cushion across all avatar heights. Each sofa seat
// belongs to one slot, so one person can snack while the other scrolls.
function loungeGoal(slot,seat,anim,key){
    const chair=seat==='armchair';
    const bean=chair&&!isAttic();
    const x=chair?(bean?2.77:2.70):slot===0?-3.105:-2.17;
    const top=chair ? (bean?.505:.785) : (isAttic() ? .755 : .75);
    const height=top-.151*actorScale(slot);
    return {key,anim,mode:'sit',lounge:true,
        approach:[x,0,chair?1.43:-1.79],
        end:[x,height,chair?(bean?1.996:1.91):-2.41],heading:chair?Math.PI:0};
}

function desired(avatar,slot){
    if(travel)return travelGoal(slot);
    if(delivery?.slot===slot){
        const point=delivery.point;
        return {key:'letter'+delivery.item.id,anim:'pickup',mode:'stand',approach:point,end:point,heading:0};
    }
    const activity=current(avatar),invite=state.interaction;
    const kind=invite?.status==='accepted'&&invite.until>Date.now()?invite.kind:null;
    const key=kind?invite.id+kind:activity,side=slot===0?-1:1;
    if(isLiving())return livingDestination(avatar,slot,kind,key,activity);
    const home=sharedHomeGoal(activity,slot,kind,key);
    if(home)return home;
    if(kind==='Study together'||(!kind&&['Studying','Working','In college'].includes(activity))){
        const x=deskStations[slot];
        const anim=activity==='Working'?'type':activity==='In college'?'write':'read';
        return {key,anim,mode:'sit',approach:[x,0,-1.70],end:[x,deskSeatHeight(slot),deskSeatZ],heading:Math.PI};
    }
    if(!kind&&(activity==='Resting'||activity==='Eating')){
        const chair=activity==='Resting'&&slot===0;
        const seat=chair?'armchair':'sofa';
        return loungeGoal(slot,seat,activities[activity].anim,seat);
    }
    if(!kind&&activity==='At the gym'){
        const mat=gymPosition(slot);
        return {key,anim:'gym',mode:'stand',approach:mat,end:mat,heading:Math.PI/2};
    }
    if(kind==='Sleep & cuddle'||(!kind&&activity==='Sleeping')){
        const cuddle=Boolean(kind);
        return {key:activePackage()+key,anim:cuddle?'cuddle':'sleep',mode:'sleep',
            approach:isAttic()?[-.79,0,slot===0?2.62:1.82]:[-1.48,0,slot===0?1.55:2.37],
            end:bedDestination(slot,cuddle),heading:isAttic()?-Math.PI/2:0};
    }
    if(kind==='Sit together'||kind==='Sit on sofa together'){
        return loungeGoal(slot,'sofa','sit',key);
    }
    if(kind){
        const approach=kind==='Hold hands'?.42:.65;
        return {key,anim:pairGestures[kind]||'idle',mode:'pair',approach:[side*approach,0,.94],
            end:pairDestination(kind,slot),heading:kind==='Hold hands'?0:-side*Math.PI/2};
    }
    const roam=activity==='Walking',spot=floorSpots[activity];
    const point=roam?walkSpots[slot?3:0]:spot?[...spot]:[-.95,0,1.48];
    if(!roam&&(!spot||current(state.avatars[1-slot])===activity))point[0]+=side*.32;
    return {key,anim:activities[activity]?.anim||'idle',mode:roam?'roam':'stand',approach:point,end:point,heading:0};
}

function startRoute(actor,goal){
    actor.goal=goal;
    actor.route=findRoute(actor.p,goal.approach);
    // Long trips across the kitchen arch need a brisker stride.
    actor.pace=.72;
    if(isLiving()&&goal.mode!=='roam'&&!travel){
        let last=actor.p,length=0;
        for(const p of actor.route){length+=Math.hypot(p[0]-last[0],p[2]-last[2]);last=p}
        actor.pace=clamp(length/5,.72,1.62);
    }
    actor.stage='walk';actor.pose=0;actor.tilt=0;
}
function turnToward(actor,heading,dt){
    const diff=heading-actor.heading;
    actor.heading+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*9);
}
function approachStep(actor,dt){
    const point=actor.route[0];if(!point)return true;
    const dx=point[0]-actor.p[0],dz=point[2]-actor.p[2],distance=Math.hypot(dx,dz);
    const step=Math.min(actor.pace*dt,distance);
    if(distance>.001){
        turnToward(actor,Math.atan2(dx,dz),dt);
        actor.p[0]+=step*dx/distance;actor.p[2]+=step*dz/distance;actor.phase+=step*Math.PI/(2*clamp(.156*actor.pace/.72,.143,.225));
    }
    if(distance-step<.005){actor.p[0]=point[0];actor.p[2]=point[2];actor.route.shift()}
    return actor.route.length===0;
}
function updateActor(actor,avatar,slot,dt){
    const target=desired(avatar,slot);
    if(actor.goal?.key!==target.key&&actor.stage!=='exit'){
        if(actor.stage==='settled'||actor.stage==='enter'){
            actor.stage='exit';actor.start=actor.p.slice();actor.startPose=actor.pose;
            actor.startTilt=actor.tilt;actor.elapsed=0;
        }else startRoute(actor,target);
    }
    const goal=actor.goal;
    if(actor.stage==='exit'){
        actor.elapsed+=dt;
        const f=ease(Math.min(1,actor.elapsed/(goal.mode==='sleep'?1.35:.7)));
        actor.pose=actor.startPose*(1-f);actor.tilt=actor.startTilt*(1-f);actor.anim=goal.anim;
        for(let k=0;k<3;k++)actor.p[k]=lerp(actor.start[k],goal.approach[k],f);
        if(f>=1)startRoute(actor,target);
        return;
    }
    if(goal.mode!=='roam'){goal.end=target.end;goal.anim=target.anim}
    if(actor.stage==='walk'){
        actor.anim='walk';
        if(!approachStep(actor,dt))return;
        actor.stage='enter';actor.start=actor.p.slice();actor.elapsed=0;actor.pose=0;
    }
    if(actor.stage==='enter'){
        const partner=actors[1-slot];
        if((['hug','kiss','hold','cuddle','sit'].includes(goal.anim)||goal.anim==='movie'&&activePair()==='Movie night')&&
           (partner.goal?.key!==goal.key||['walk','exit','idle'].includes(partner.stage))){
            actor.anim='idle';actor.pose=0;actor.phase+=dt*2;return;
        }
        actor.elapsed+=dt;
        const u=Math.min(1,actor.elapsed/entrySeconds[goal.mode]),f=ease(u),bed=goal.mode==='sleep';
        actor.pose=f;actor.tilt=bed?ease(clamp((u-.39)/.61,0,1))*Math.PI/2:0;
        actor.anim=bed&&u<.30?'walk':goal.anim;
        turnToward(actor,goal.heading,dt);
        for(let k=0;k<3;k++)actor.p[k]=lerp(actor.start[k],goal.end[k],f);
        // Turn and step up before sliding back onto the high cushion.
        if(goal.lounge){
            const rise=ease(clamp((u-.08)/.64,0,1));
            actor.p[1]=goal.end[1]*rise;
            const slide=ease(clamp((u-.25)/.75,0,1));
            for(const k of [0,2])actor.p[k]=lerp(actor.start[k],goal.end[k],slide);
            actor.pose=ease(clamp((u-.24)/.76,0,1));
        }
        if(bed)actor.p[1]=lerp(actor.start[1],goal.end[1],ease(clamp(u/.58,0,1)));
        if(u===1)actor.stage='settled';
    }
    const rhythm={sleep:.64,cuddle:.68,rest:1.68,read:1.94,novel:1.93,chat:2.58,
        reflect:1.51,wave:3.43,heart:1.98,stir:2.59,roll:2.48,gym:2.31,music:3.32};
    actor.phase+=dt*(rhythm[actor.anim]||2.7);
    if(actor.stage!=='settled')return;
    actor.anim=goal.anim;actor.pose=1;actor.heading=goal.heading;
    // Keep contact when a partner changes height or moves into a shared activity zone.
    for(let k=0;k<3;k++)actor.p[k]=lerp(actor.p[k],goal.end[k],Math.min(1,dt*10));
    if(goal.mode==='roam'){
        const spots=isLiving()?livingPath():walkSpots;
        actor.roamIndex=(actor.roamIndex+1)%spots.length;
        const point=spots[actor.roamIndex];startRoute(actor,{...goal,approach:point,end:point});
    }
}

// Hair follows the head, with a delayed sway on loose ends. Coordinates are local to the face.
function styleHair(head,style,hair,ribbon,t,walk,asleep){
    const shine=mix(hair,'#ffcfab',.107),soft=mix(hair,'#e6ab94',.056),dark=mix(hair,'#20182a',.21);
    const flow=(walk?.105:.039)*Math.sin(t-.63);
    const long=['Long','Blunt bob','Waves','Layered'].includes(style);
    const tied=['Ponytail','Bun','Loose bun'].includes(style);
    const swept=style==='Quiff'||style==='Short',messy=style==='Tousled';
    head('hairCap',0,.016,-.012,.193,.209,.19,hair);
    // Back and side panels cover the hairline from every angle.
    for(let j=-4;j<=4;j++){
        const a=j*.349,s=Math.sin(a),c=Math.cos(a);
        const length=long?(style==='Blunt bob'?.172:style==='Layered'?.148:.237):.106;
        const wave=style==='Waves'?.023*Math.sin(j*5):0;
        head(long?style==='Blunt bob'?'tress':'cascade':'tuft',.157*s,.126-length,-.134*c-.023+wave,.057,length+.009*Math.cos(5*j),.054,
            j%3===0?soft:hair,asleep?-.16:.045+flow*.45,flow*.29+s*.075,-a);
        if(style==='Waves')head('sweep',.17*s,-.215,-.119*c-.024,.049,.154,.058,
            j%2?soft:hair,-.22+flow,s*.21+flow,-a);
    }
    if(swept||tied||(long&&style!=='Blunt bob')){
        const quiff=style==='Quiff';
        for(const k of [-1,1]){
            const reach=k===1&&swept?.133:.096;
            for(let j=0;j<4;j++){
                head('tuft',k*(.088+.012*j)-(swept?.022:0),.149-j*.012+(quiff?.025:0),
                    .104-j*.022,.054,reach+.006*j,.052,j===0?soft:j===2?dark:hair,
                    -.13,k*(.89-j*.11)+(swept?.15:0)+flow*.29,-k*.18);
            }
            if(long||tied){
                head('sweep',k*.155,.045,.077,.03,.117,.032,soft,.09,k*.20+flow*.35,k*.38);
                head('lock',k*.164,-.069,.074,.014,.083,.015,shine,.17,-k*.25+flow,k*.25);
            }
        }
        if(swept)for(let j=0;j<5;j++){
            head('tuft',.014+j*.016,.168+j*.007+(quiff?.021:0),.11-j*.021,
                .057,.134-j*.005,.050,j===2?shine:soft,-.21,1.05+j*.07+flow*.23,-.08);
        }
    }else if(style==='Blunt bob'){
        for(let i=-5;i<=5;i++){
            const a=i*.189;
            head('tuft',.172*Math.sin(a),.113,.158*Math.cos(a),.028,.072+.006*Math.sin(i*3),.023,
                i%3===0?soft:hair,-.31,.075+flow*.14,a);
        }
    }else{
        const curly=style==='Curly';
        for(let j=0;j<16;j++){
            const a=j*Math.PI/8,dx=Math.sin(a),dz=Math.cos(a);
            head(curly?'round':'tuft',dx*.148,.131+.023*Math.sin(j*7),dz*.137,
                .065,curly?.068:.11,.059,j%3?hair:soft,-.48*dz,.46*dx+flow,a);
            if(messy)head('tuft',dx*.131,.123+.052*Math.cos(j*4),dz*.131,
                .033,.099,.041,j%2?soft:hair,-.71*dz,1.48*dx+flow,a);
        }
        for(let i=-2;i<=2;i++)head('sweep',i*.049,.123+.022*Math.cos(i*3),.153-.01*i*i,
            .044,.089,.033,i===-1?soft:hair,-.17,-.42+flow+i*.26,.15*i);
    }
    if(long||tied)for(const k of [-1,1]){
        // A narrow curl by the ear and a few wisps along the part.
        head('cascade',.162*k,-.055,.042,.018,.108,.026,soft,.12,-.14*k+flow,k*.22);
        for(let j=0;j<3;j++)head('tuft',k*(.082+.01*j),.156+j*.006,.097-.012*j,.016,.116,.019,
            j===1?shine:soft,-.33,k*.89+flow*.17,-.064);
    }
    if(tied){
        const loose=style==='Loose bun',y=loose?.217:.164;
        head('round',0,y-.022,-.119,.078,.052,.058,ribbon);
        if(style==='Ponytail'){
            head('tress',0,.003,-.188,.075,.205,.073,hair,-.20+flow,flow*1.9);
            head('lock',.01,-.115,-.22,.049,.17,.048,soft,.19+flow,flow);
        }else{
            head('round',.01,y,-.074,.104,.091,.098,hair);
            for(let j=0;j<7;j++){
                const a=j*2*Math.PI/7;
                head('round',.01+.064*Math.cos(a),y+.061*Math.sin(a),-.061,.061,.034,.089,j%2?soft:hair,.17,a+1.78);
            }
            if(loose)for(const k of [-1,1])head('sweep',k*.082,y+.02,-.12,.018,.085,.017,shine,-.3,k*.8+flow);
        }
    }
}
function dressTop(add,oval,look,b,shirt,trim,sway,hem,shoulder,fore,tilt,breath,seated){
    const style=look.outfit,tee=style==='Fitted tee',coat=style==='Cloud cardigan'||style==='Weekend suit';
    const hoodie=style==='Hoodie'||style==='Flight jacket',zip=style==='Flight jacket'||style==='Academy jacket';
    const panel=coat||zip,accent=mix(shirt,'#fff2d7',.49),dark=mix(shirt,'#342439',.26);
    const inner=style==='Flight jacket'?'#50574a':coat?'#fff0db':accent;
    const oversize=style==='Cloud cardigan'||hoodie,wide=oversize?1.09:1.025;
    const y=hem+.164+breath*.52;
    const depth=look.build==='Fat'?.168:look.build==='Voluptuous'?.14:.123;
    const bottom=hem-.04-(coat?.045:0)*(1-seated);
    add((tee?'':'knit')+bodyMesh(look),sway,(shoulder+.056+bottom)/2,fore,wide,(shoulder+.056-bottom)/2,wide,shirt,tilt,sway*.73);
    if(!tee&&!coat)add('band',sway,bottom+.012,fore-.017*tilt,Math.max(b.hip,b.chest*.92)*wide,.023,depth*.95*wide,dark,tilt,sway*.73);
    add('band',sway,shoulder+.046,fore,.082,.021,.076,hoodie?inner:trim,tilt);
    if(hoodie){
        oval(sway,shoulder+.032,fore-.092,.154,.081,.107,inner,-.26);
        for(const k of [-1,1])oval(sway+k*.085,shoulder+.043,fore+.002,.062,.046,.119,inner,-.26,k*.27);
    }
    if(panel){
        const width=coat?.072:.045;
        add('insert',sway,y-.012,fore+depth*wide-.011,width*1.12,.189,.025,inner,tilt,sway*.73);
        for(const k of [-1,1]){
            add('tress',sway+k*width,y-.014,fore+depth*wide-.004,.014,.191,.016,style==='Academy jacket'?accent:dark,tilt,sway*.73);
            if(!hoodie)add('tuft',sway+k*(width+.008),shoulder-.042,fore+depth*wide,.037,.107,.021,trim,tilt,k*.34);
            if(hoodie)oval(sway+k*.055,shoulder+.013,fore+.071,.048,.033,.078,inner,-.13,k*.34);
            add('page',sway+k*(width+.045),y-.101,fore+depth*.85,.037,.04,.014,trim,tilt,-k*.12);
        }
        if(coat)for(let j=0;j<3;j++)oval(sway+width,y-.03-j*.053,fore+depth*wide+.015,.009,.009,.006,'#b68a5e');
    }else if(hoodie){
        add('page',sway,y-.101,fore+depth,.091,.054,.013,trim,tilt);
        for(const k of [-1,1])oval(sway+k*.076,y-.083,fore+depth+.01,.007,.041,.008,dark,tilt,k*.55);
    }else if(!tee){
        // Rib-knit yoke and a little embroidered heart.
        add('heart',sway+.072,y+.063,fore+depth*wide,.020,.019,.009,'#f6c982',tilt,-.16,.31);
    }
    if(style==='Flight jacket'){
        add('page',sway+.119,y+.068,fore+.107,.041,.021,.009,'#e2b88a',tilt,-.07,.45);
        for(let j=0;j<2;j++)oval(sway+.117,y+.064+j*.009,fore+.119,.023,.002,.004,dark,0,0,.45);
    }
    if(style==='Cloud cardigan')for(const k of [-1,1])for(let j=0;j<4;j++)
        add('band',sway+k*(.078+.013*j),y+.016,fore+depth*wide-.008-j*.006,.003,.104,.004,trim,tilt,k*.014);
    if(hoodie)for(const k of [-1,1]){
        add('band',sway+k*.029,shoulder-.018,fore+depth*wide+.019,.004,.066,.004,'#f2dec3',tilt,k*.09);
        oval(sway+k*.035,shoulder-.082,fore+depth*wide+.02,.006,.012,.006,'#bd965f');
    }
}

// Three control points describe the centreline of a sleeve or a trouser leg.
// The curves share a tangent at the joint, so no gap opens when it bends.
const garmentGLSL=`
    attribute vec3 cut;
    vec3 joint(float u){
        vec3 mid=radii*2.-.5*(center+angles);
        return mix(mix(center,mid,u),mix(mid,angles,u),u);
    }
    void tailor(out vec3 pos,out vec3 norm){
        float u=point.y;
        vec3 axis=normalize(joint(u+.003)-joint(u-.003));
        vec3 side=normalize(cross(axis,abs(axis.z)>.91?vec3(0.,1.,0.):vec3(0.,0.,1.)));
        vec3 other=cross(side,axis);
        vec3 ray=side*point.x+other*point.z;
        float endCap=smoothstep(.88,1.,u),topCap=1.-smoothstep(.0,.16,u);
        float width=mix(cut.x,cut.y,smoothstep(.0,.95,u));
        width*=1.-.045*sin(u*6.28+4.)-.016*cos(u*28.);
        if(cut.z>.5)width*=1.+.12*sin(u*3.14)-.12*endCap;
        pos=joint(u)+ray*width*(1.-.45*topCap-.24*endCap)+axis*(endCap*.01-topCap*.64*width);
        norm=normalize(ray+axis*(endCap*.48-topCap*.93));
    }`;

// The planted foot moves backwards at walking speed. The other foot lifts,
// swings through and lowers before the next weight transfer.
function stridePose(t,k,pace){
    const u=((t/(2*Math.PI)+(k>0?0:.5))%1+1)%1;
    const swing=u>=.5,progress=swing?2*u-1:2*u;
    const reach=clamp(.156*pace/.72,.143,.225);
    return {forward:reach*(swing?2*ease(progress)-1:1-2*progress),
        lift:swing?.084*Math.sin(progress*Math.PI)**1.5:0,
        toe:swing?.32*Math.sin(2*progress*Math.PI):-.084*Math.cos(progress*Math.PI)};
}
function acting(anim,t,index,pose){
    const pulse=Math.sin(t*.74+index),bob=Math.sin(t*1.5);
    const nod=Math.sin(t*.92+.5),beat=Math.sin(t*1.42),slow=Math.sin(t*.42);
    const moves={
        idle:[.04*slow,.025*nod,.003*pulse],walk:[.024*Math.sin(t),.012*Math.cos(2*t),0],
        dance:[.19*nod,.079*beat,.012*bob],wave:[.115*nod,-.046*beat,.004*pulse],
        hug:[-.13,.054*pulse,.007*slow],kiss:[.02*slow,.018*nod,.002*slow],
        hold:[(index?-1:1)*(.24+.19*slow),.036*pulse,.006*slow],
        stir:[.11+.17*slow,.19+.06*beat,.008*beat],roll:[-.12+.14*slow,.21+.04*bob,.01*nod],
        chat:[-.32+.15*slow,.087*bob,.005*pulse],movie:[.092*slow,.031*nod,.004*beat],
        eat:[.09*nod,.042*bob,.009*mealLift(t)],rest:[.064*slow,.043*pulse,.006*slow],
        novel:[.13*slow,.031*pulse,.003*slow],type:[.079*slow,.059*nod,.005*nod],
        read:[.14*slow,.04*nod,.004*slow],write:[.09*nod,.042*beat,.006*pulse],
        sleep:[.06*slow,.025*slow,.006*slow],cuddle:[.026*slow,.029*slow,.006*slow],
        gym:[.114*pulse,.096*beat,.014*beat],music:[.187*slow,.105*beat,.016*beat],
        reflect:[.164*slow,-.072*nod,.006*slow],heart:[.11*slow,.055*nod,.008*pulse],
        pickup:[.07*slow,.22,.004*nod],sit:[.22*(index?-1:1)*slow,.049*nod,.004*slow]
    };
    return (moves[anim]||moves.idle).map(v=>v*(anim==='walk'?1:pose));
}

// Draw the room and studio models from the same indexed meshes and animation rig.
function createCharacterRenderer(gl){
    const instances=gl.getExtension('ANGLE_instanced_arrays');
    if(!instances)return null;
    const vertex=`
        ${roomLightGLSL}
        attribute vec3 point,normal,center,radii,angles,tint;
        attribute vec2 uv;
        ${garmentGLSL}
        uniform mat4 camera;
        uniform vec3 root,light;
        uniform vec2 yawSC,tiltSC;
        uniform float scale,studio;
        varying vec3 fabric,illumination;
        varying vec2 faceUV;
        vec3 rx(vec3 v,vec2 sc){return vec3(v.x,v.y*sc.y-v.z*sc.x,v.y*sc.x+v.z*sc.y);}
        vec3 ry(vec3 v,vec2 sc){return vec3(v.x*sc.y+v.z*sc.x,v.y,-v.x*sc.x+v.z*sc.y);}
        vec3 local(vec3 v){
            v=rx(v,vec2(sin(angles.x),cos(angles.x)));
            v=ry(v,vec2(sin(angles.y),cos(angles.y)));
            float s=sin(angles.z),c=cos(angles.z);
            return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);
        }
        vec3 world(vec3 v){
            vec3 facing=ry(v,yawSC);
            if(attic>.5 && tiltSC.x>0.){
                // Rotate around the mattress width (world Z), keeping the head west.
                return vec3(facing.x*tiltSC.y-facing.y*tiltSC.x,
                            facing.x*tiltSC.x+facing.y*tiltSC.y,facing.z);
            }
            return rx(facing,tiltSC);
        }
        void main(){
            vec3 pos,norm;
            if(cut.x>0.)tailor(pos,norm);
            else{pos=center+local(point*radii);norm=local(normal/radii);}
            vec3 p=root+scale*world(pos);
            vec3 n=normalize(world(norm));
            float key=dot(n,normalize(vec3(-.48,.72,.54)));
            float cel=smoothstep(-.72,.66,key);
            float rim=smoothstep(.32,.94,dot(n,normalize(vec3(.65,.36,-.64))));
            vec3 paint=vec3(.64,.58,.61)+vec3(.37,.38,.36)*cel+.115*max(key,0.)+vec3(.22,.17,.13)*rim;
            illumination=paint*mix(light*roomLight(p),vec3(1.),studio);
            fabric=tint;faceUV=uv;
            if(cut.x==0.&&cut.y>0.){
                // Curved locks catch a ribbon of light around the crown.
                float gloss=exp(-36.*pow(abs(dot(n,normalize(vec3(-.25,.86,.4)))-.72),2.));
                fabric+=vec3(.078,.057,.045)*gloss;
                fabric*=.97+.03*cos(uv.x*125.+sin(uv.y*6.));
            }
            gl_Position=camera*vec4(p,1.);
        }`;
    const model=program(vertex,`precision mediump float;
        uniform sampler2D makeup;
        uniform float isFace;uniform vec3 expression;
        varying vec3 fabric,illumination;
        varying vec2 faceUV;
        void main(){
            vec3 color=fabric;
            if(isFace>.5){
                vec2 uv=vec2(faceUV.x,clamp(faceUV.y,.005,.995)*.25);
                vec4 art=mix(texture2D(makeup,uv),texture2D(makeup,uv+vec2(0.,.5)),expression.y);
                art=mix(art,texture2D(makeup,uv+vec2(0.,.75)),expression.z);
                art=mix(art,texture2D(makeup,uv+vec2(0.,.25)),expression.x);
                color=mix(color,art.rgb,art.a);
            }
            gl_FragColor=vec4(color*mix(illumination,vec3(1.,.925,.87),isFace*.16),1.);
        }`,gl);
    const meshes=new Map();
    for(const [name,mesh] of characterMeshes()){
        const vertices=gl.createBuffer(),indices=gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,vertices);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
        meshes.set(name,{vertices,indices,count:mesh.indices.length});
    }
    const colors=new Map(),faces=new Map(),parts=gl.createBuffer();
    const attributes=['point','normal','uv','center','radii','angles','tint','cut'].map(n=>gl.getAttribLocation(model,n));
    const loc=Object.fromEntries(['root','camera','light','yawSC','tiltSC','scale','studio','makeup','isFace','expression'].map(n=>[n,gl.getUniformLocation(model,n)]));
    return function drawModel(m,a,anim,pose,light,index,theme,studioCamera){
        const look=avatarAppearance(a,index),b=avatarBuilds[bodyMesh(look)],batches=new Map();
        function add(shape,x,y,z,rx,ry,rz,paint,ax=0,az=0,ay=0,cut=[0,0,0]){
            if(!colors.has(paint)){if(colors.size>=256)colors.clear();colors.set(paint,rgb(paint))}
            if(!batches.has(shape))batches.set(shape,[]);
            batches.get(shape).push(x,y,z,rx,ry,rz,ax,ay,az,...colors.get(paint),...cut);
        }
        function oval(...args){add('round',...args)}
        function cloth(start,joint,end,r1,r2,paint,baggy=false){
            add('seam',...start,...joint,paint,end[0],end[2],end[1],[r1,r2,+baggy]);
        }
        const walk=anim==='walk',dance=anim==='dance';
        const date=anim==='kiss'&&m.goal?.date;
        const t=(dance||date)&&state.interaction&&!studioCamera?(Date.now()-state.interaction.until)*.003:m.phase;
        // Pause between kisses. Both clients use the same invitation clock.
        const lean=date?ease(clamp((.5+.5*Math.cos(t*.56)) * 1.63,0,1))*pose:0;
        const perched=date&&m.goal.lounge;
        const gestureName=walk&&m.goal?.anim==='heart'?'heart':anim;
        const gestureWeight=gestureName!==anim?1:pose;
        const asleep=['sleep','cuddle'].includes(anim);
        const seated=perched||['read','type','write','sit','rest','eat','movie','novel','chat'].includes(anim)?pose:0,step=walk?Math.sin(t):dance?.58*Math.sin(t):0;
        const pickup=anim==='pickup'&&delivery?ease(clamp((delivery.elapsed-.15)/.72,0,1)):0;
        const stoop=anim==='pickup'?.16*(1-pickup):0;
        const [turn,nod,lift]=acting(anim,t,index,pose);
        const breath=.006*Math.sin(t*.82+index)+lift,sway=walk?.019*Math.sin(t):dance?.064*Math.sin(t):anim==='rest'?.017*Math.sin(t*.39):.004*Math.sin(t*.6);
        const contact=['kiss','hug'].includes(anim)?pose:0;
        const heightMatch=contact*(actorScale(1-index)/avatarHeights[look.stature]-1)*(perched?.325:.51);
        const lounge=Boolean(m.goal?.lounge);
        const hips=.558+heightMatch+(walk?.018*step*step:0)+(dance?.026*Math.sin(t*2):0)-stoop-(lounge?.29:.052)*seated;
        const hem=hips+.011,chest=hips+.255,shoulderY=hips+.315+breath;
        const skin=a.skin,hair=a.hair,shirt=a.shirt,pants=a.pants;
        const trim=mix(shirt,'#ffeece',.23),shadow=mix(pants,'#342b3a',.20);
        const tee=look.outfit==='Fitted tee',loose=['Cloud cardigan','Flight jacket','Hoodie'].includes(look.outfit);
        const wide=['Weekend suit','Cloud cardigan','Flight jacket'].includes(look.outfit);
        oval(sway,hips-.025,0,b.hip*.94,.104,.091,pants);
        for(const k of [-1,1]){
            const gait=walk&&!m.stairs&&!m.climbing?stridePose(t,k,m.pace||.72):null;
            const stride=gait?gait.forward/.175:k*step,raise=gait?gait.lift:(m.climbing?.218:m.stairs?.173:walk?.094:dance?.106:0)*Math.max(0,Math.cos(t)*k);
            const x=k*b.hip*.49,footX=x+(anim==='idle'?k*.016:0)+(dance?k*.028+.047*Math.sin(t)*raise/.106:0);
            const hip=[sway+x,hips,0],knee=[x,hips-.229+.19*seated+.018*Math.max(0,stride)+raise*.52,.022+.085*stride+raise*.67+.205*seated+stoop*.57];
            // The lounge cushions are high enough to let the feet swing clear of the floor.
            const swing=lounge?(anim==='chat'?.064:.026)*Math.sin(t*(anim==='chat'?1.35:.83)+k)*seated:0;
            const sole=.018+raise-(m.goal?.dining ? .164 : lounge ? .078 : Math.max(0,m.p[1])/avatarHeights[look.stature])*seated;
            const ankle=[footX,sole+.077,(anim==='idle'?k*.042:0)+.175*stride+(lounge?.261:.16)*seated+swing-stoop*.19];
            if(perched){
                const edge=index?1:-1;
                knee[0]=lerp(knee[0],edge*.225,pose);
                knee[2]=lerp(knee[2],.015+k*.072,pose);
                ankle[0]=lerp(ankle[0],edge*.273,pose);
                ankle[2]=lerp(ankle[2],.012+k*.084,pose);
            }
            if(m.climbing){
                knee[2]=.142;ankle[2]=.162;ankle[1]+=.067;
            }else if(m.stairs){ankle[2]*=.75}
            const leg=b.leg*(wide?1.04:.925);
            cloth(hip,knee,ankle,leg,leg*(wide?1.04:.69),pants,wide);
            add('band',...ankle,leg*(wide?.92:.66),.019,leg*(wide?.95:.68),shadow);
            if(asleep){
                oval(footX,sole+.037,.038,.052,.038,.083,'#f4ddca');
                continue;
            }
            const shoe=look.outfit==='Flight jacket'?'#b54238':look.outfit==='Weekend suit'?'#704839':mix(shirt,'#fff4d8',.68);
            const toe=gait?gait.toe:-.17*stride;
            add('tress',footX,sole+.012,ankle[2]+.032,.056,.099,.021,'#f5e2c9',1.57+toe);
            oval(footX,sole+.041,ankle[2]+.034,.057,.041,.099,shoe,toe);
            oval(footX,sole+.054,ankle[2],.052,.05,.06,shoe,toe);
            for(let j=0;j<3;j++)oval(footX,sole+.085-j*.005,ankle[2]+.035+j*.018,.031,.004,.006,'#ffecd9');
        }
        const chestTilt=stoop*1.5+(walk?.053:0),fore=stoop*.17;
        add('band',sway,shoulderY+.086,fore+.004,.047,.076,.046,skin);
        dressTop(add,oval,look,b,shirt,trim,sway,hem,shoulderY,fore,chestTilt,breath,seated);
        const hands=[];
        for(const k of [-1,1]){
            const armSwing=walk?k*(m.stairs||m.climbing?Math.sin(t):Math.cos(t)):0;
            const shoulder=[sway+k*(b.shoulder-.037),shoulderY-.017+k*(walk?.008*Math.sin(t):breath*.35),fore+.003-.022*armSwing];
            let elbow=[sway+k*(b.shoulder+.014),shoulderY-.159,.009-armSwing*.082];
            let hand=[sway+k*(b.shoulder+.012)+.008*Math.sin(t*.75),shoulderY-.317+.038*armSwing*armSwing,.055-armSwing*.159+breath];
            if(seated){elbow=[sway+k*(b.shoulder+.012),chest-.086,.078];hand=[sway+k*.092,chest-.066,.223+Math.sin(t*2+k)*.009]}
            if(anim==='wave'&&k===1){
                const wave=Math.sin(t*1.84);
                elbow=[b.shoulder+.11,chest+.123+.019*wave,.074];
                hand=[b.shoulder+.104+wave*.083,chest+.32-.026*wave*wave,.136];
            }
            if(dance){
                const up=Math.sin(t+k),inward=Math.cos(t+k);
                elbow=[sway+k*(b.shoulder+.072),chest+.076*up,.063+.054*inward];
                hand=[sway+k*(.245+.05*inward),chest+.136+.147*up,.131+.082*inward];
            }
            if(anim==='pickup'){elbow=[sway+k*.16,chest-.088,.10];hand=[sway+k*.075,chest-.24*(1-pickup)-.046,.19]}
            const gesture=momentArms(gestureName,k,chest,t,index,avatarHeights[look.stature])||gestureArms(gestureName,k,b,chest,sway,t,index);
            if(gesture){elbow=elbow.map((v,i)=>lerp(v,gesture[0][i],gestureWeight));hand=hand.map((v,i)=>lerp(v,gesture[1][i],gestureWeight))}
            if(date){
                hand[1]+=k>0?.093*lean:.015*lean;
                hand[2]+=.057*pose;
                elbow[1]+=.044*lean;
            }
            if(m.climbing){
                elbow=[k*.224,chest+.048-k*step*.087,.129];
                hand=[k*.171,chest+.205-k*step*.154,.308];
            }
            if(!walk&&pose<1&&!gesture){
                const rest=[sway+k*(b.shoulder+.018),shoulderY-.308,.055];
                hand=hand.map((v,i)=>lerp(rest[i],v,pose));
                elbow=elbow.map((v,i)=>lerp((rest[i]+shoulder[i])*.5,v,pose));
            }
            hands.push(hand);
            const width=b.arm*.53+(loose?.043:.025);
            if(tee){
                cloth(shoulder,elbow,hand,b.arm*.96,.023,skin);
                const mid=shoulder.map((n,i)=>lerp(n,elbow[i],.32)),end=shoulder.map((n,i)=>lerp(n,elbow[i],.66));
                cloth(shoulder,mid,end,width*1.05,width,shirt);
            }else{
                const cuff=hand.map((n,i)=>lerp(n,elbow[i],.10));
                cloth(shoulder,elbow,cuff,width,width*(loose?.86:.70),shirt,loose);
                oval(...cuff,width*.76,.026,width*.76,trim);
            }
            oval(...shoulder,width*.95,width*.92,width*.95,shirt);
            oval(...hand,.031,.042,.028,skin);
            oval(hand[0]-k*.022,hand[1]+.005,hand[2]+.015,.014,.026,.014,skin,0,-k*.27);
        }
        const carrying=anim==='pickup'?delivery?.elapsed>=.95:anim==='gym'?pose>.25:!lounge||pose>.68;
        if(carrying){
            drawActivityItem(gestureName,hands,add,oval,t,index);
            momentProps(gestureName,hands,add,oval,t,index,avatarHeights[look.stature]);
        }
        const hy=shoulderY+.274+breath*.58,hx=sway*.72+(anim==='hug'?.102*contact:0);
        const hz=.008+stoop*.76+(date?.052*lean:anim==='kiss'?.024*contact:0)+(asleep?.048*pose:0);
        const roll=walk?.033*Math.sin(t-.44):dance?.095*Math.sin(t):anim==='kiss'?(index?-.18:.18)*contact+(date?.087*Math.sin(t*.28):0):anim==='music'?.077*Math.sin(t):.019*Math.sin(t*.65+index);
        const pitch=nod+(m.climbing?-.28:m.stairs?-.09:0)+seated*(anim==='chat'?.13+.085*Math.sin(t*1.62):perched?0:anim==='movie'?-.04:anim==='novel'?.31:anim==='rest'?.26:anim==='eat'?.23-.17*mealLift(t):.12)+stoop*.75-(anim==='kiss'?.13*contact:0)+(anim==='reflect'?.17:anim==='heart'?.10:0)+.018*Math.sin(t*.78);
        let drawingHair=false;
        function head(shape,x,y,z,w,h,d,paint,ax=0,az=0,ay=0){
            const side=x*Math.cos(turn)+z*Math.sin(turn),depth=z*Math.cos(turn)-x*Math.sin(turn);
            const yy=y*Math.cos(pitch)-depth*Math.sin(pitch),zz=depth*Math.cos(pitch)+y*Math.sin(pitch);
            add(shape,hx+side*Math.cos(roll)-yy*Math.sin(roll),hy+side*Math.sin(roll)+yy*Math.cos(roll),hz+zz,w,h,d,paint,ax+pitch,az+roll,ay+turn,[0,+drawingHair,0]);
        }
        const feminine=look.characterType==='Female'||(look.characterType==='Current style'&&index===1);
        head('face',0,0,0,feminine?.171:.176,.189,.157,skin);
        if(anim==='kiss'&&contact>.5)head('round',0,-.086,.146,.015,.008,.01,mix(skin,'#a55267',.47));
        for(const k of [-1,1]){
            head('round',k*.164,-.019,.001,.026,.041,.025,skin,0,k*.15);
            head('round',k*.172,-.021,.018,.014,.025,.011,mix(skin,'#b15952',.36));
        }
        drawingHair=true;styleHair(head,a.style,hair,trim,t,walk,asleep);drawingHair=false;
        if(a.glasses){
            for(const k of [-1,1])for(let j=0;j<14;j++){
                const u=j*Math.PI/7;
                head('round',k*.071+.053*Math.cos(u),-.014+.041*Math.sin(u),.164-.017*k*Math.cos(u),.012,.004,.004,'#52444d',0,u+Math.PI/2);
            }
            head('round',0,-.002,.168,.024,.004,.004,'#52444d');
        }
        if(anim==='music')for(const k of [-1,1])head('round',k*.184,-.006,.009,.027,.050,.042,'#b6a3bd');
        const cold=asleep||(date?lean>.49:['hug','kiss'].includes(anim)&&pose>.65);
        const faceKey=look.eyes+hair+feminine;
        let face=faces.get(index);
        if(!face||face.key!==faceKey){
            if(face)gl.deleteTexture(face.texture);
            face={key:faceKey,texture:faceAtlas(gl,{eyes:look.eyes,hair,feminine})};faces.set(index,face);
        }
        const ground=studioCamera?0:floorHeight(m.p[0],m.p[2])*clamp(1-5*m.p[1],0,1);
        const heading=m.heading+(anim==='chat'?.065*Math.sin(t*.54)*pose:0)+(asleep?(Math.PI+(anim==='cuddle'?(index?-.60:.60):.1))*pose:0);
        gl.useProgram(model);bindRoomLights(model,theme,gl);
        gl.uniformMatrix4fv(loc.camera,false,studioCamera||vp);gl.uniform3fv(loc.light,light);
        gl.uniform1f(loc.studio,studioCamera?1:0);gl.uniform1f(loc.scale,avatarHeights[look.stature]);
        gl.uniform3f(loc.root,m.p[0],m.p[1]+ground+.013*Math.sin(m.tilt),m.p[2]);
        gl.uniform2f(loc.yawSC,Math.sin(heading),Math.cos(heading));gl.uniform2f(loc.tiltSC,Math.sin(m.tilt),Math.cos(m.tilt));
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,face.texture);gl.uniform1i(loc.makeup,0);gl.uniform3fv(loc.expression,expression(anim,t,index,cold));
        const [point,normal,uv,...attrs]=attributes;
        for(const attr of attributes)gl.enableVertexAttribArray(attr);
        gl.bindBuffer(gl.ARRAY_BUFFER,parts);
        attrs.forEach((attr,i)=>{gl.vertexAttribPointer(attr,3,gl.FLOAT,false,60,i*12);instances.vertexAttribDivisorANGLE(attr,1)});
        for(const [name,data] of batches){
            const mesh=meshes.get(name);
            gl.bindBuffer(gl.ARRAY_BUFFER,parts);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
            gl.bindBuffer(gl.ARRAY_BUFFER,mesh.vertices);
            gl.vertexAttribPointer(point,3,gl.FLOAT,false,32,0);gl.vertexAttribPointer(normal,3,gl.FLOAT,false,32,12);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,32,24);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indices);gl.uniform1f(loc.isFace,name==='face'?1:0);
            instances.drawElementsInstancedANGLE(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0,data.length/15);
        }
        attrs.forEach(attr=>instances.vertexAttribDivisorANGLE(attr,0));
        attributes.forEach(attr=>gl.disableVertexAttribArray(attr));
    };
}

// Optional palettes only change clothes and hair. Keep the name, build, eyes and skin.
const studioLooks={
    'Maple':['Tousled','Flight jacket','#c96932','#54534a'],
    'Chai':['Loose bun','Cloud cardigan','#d4ac89','#af796b'],
    'Midnight':['Quiff','Hoodie','#444251','#303242'],
    'Pearl':['Waves','Weekend suit','#e4d6cb','#d4bca6'],
    'Cocoa':['Blunt bob','Pullover','#a4563b','#443948']
};
function characterEditor(avatar,slot){
    const a={...avatar,...avatarAppearance(avatar,slot)};
    function select(id,label,choices){
        return '<div><label for="'+id+'">'+label+'</label><select id="'+id+'">'+choices.map(v=>'<option'+(v===a[id]?' selected':'')+'>'+v+'</option>').join('')+'</select></div>';
    }
    return '<h2>Your character</h2><div id="studioMount"><button type="button" id="studioZoom" aria-pressed="false">Close-up</button></div>'+
        '<div class="studioTools"><label for="studioAngle">Rotate</label><input id="studioAngle" type="range" min="-180" max="180" value="-12"><select id="studioPose" aria-label="Preview animation"><option>Stand</option><option>Walk</option><option>Wave</option><option>Dance</option><option>Music</option><option>Thinking</option></select></div>'+
        '<div class="lookStrip" aria-label="Outfit ideas">'+Object.keys(studioLooks).map(name=>'<button type="button" data-look-preset="'+name+'">'+name+'</button>').join('')+'</div>'+
        '<label for="name">Name</label><input id="name" maxlength="24" value="'+esc(a.name)+'"><div class="two">'+
        select('characterType','Character type',a.characterType==='Current style'?['Current style','Female','Male']:['Female','Male'])+select('build','Build',buildChoices[a.characterType])+select('stature','Height',Object.keys(avatarHeights))+
        select('style','Hair',hairOptions)+select('outfit','Outfit',wardrobe)+
        '</div><div class="studioColors">'+[['skin','Skin'],['hair','Hair'],['eyes','Eyes'],['shirt','Top'],['pants','Bottom']].map(([id,label])=>
            '<label>'+label+'<input type="color" id="'+id+'" value="'+esc(a[id])+'"></label>').join('')+
        '</div><label class="glassesOption"><input id="glasses" type="checkbox" '+(a.glasses?'checked':'')+'> Glasses</label><button id="saveAvatar" class="wide">Save character</button>';
}
let studio=null,studioFrame=0;
function wireCharacterEditor(a){
    cancelAnimationFrame(studioFrame);
    if(!studio){
        const surface=document.createElement('canvas');surface.id='preview';surface.setAttribute('aria-label','Character preview');
        const context=renderCharacter?surface.getContext('webgl',{alpha:true,antialias:true}):null;
        const draw=context&&createCharacterRenderer(context);
        studio={surface:draw?surface:document.createElement('canvas'),context,draw};
        studio.surface.id='preview';studio.surface.setAttribute('aria-label','Character preview');
    }
    const {surface,context,draw}=studio;
    $('studioMount').append(surface);
    function values(){
        const v=Object.fromEntries(['build','stature','style','outfit','skin','hair','eyes','shirt','pants'].map(id=>[id,$(id).value]));
        if($('characterType').value!=='Current style')v.characterType=$('characterType').value;
        return {...v,name:$('name').value.trim()||a.name,glasses:$('glasses').checked};
    }
    $('characterType').oninput=e=>{
        const type=e.target.value,build=$('build'),previous=build.value,choices=buildChoices[type];
        build.replaceChildren(...choices.map(name=>new Option(name,name)));
        build.value=choices.includes(previous)?previous:type==='Male'?'Athletic':choices[0];
    };
    let draft=values(),last=-100;
    const mount=$('studioMount'),zoom=$('studioZoom');
    let portrait=false;
    zoom.onclick=()=>{
        portrait=!portrait;last=-100;
        zoom.setAttribute('aria-pressed',String(portrait));
        zoom.textContent=portrait?'Full view':'Close-up';
    };
    for(const button of mount.parentElement.querySelectorAll('[data-look-preset]')){
        button.onclick=()=>{
            const preset=studioLooks[button.dataset.lookPreset];
            ['style','outfit','shirt','pants'].forEach((key,i)=>$(key).value=preset[i]);
            draft=values();last=-100;
        };
    }
    mount.parentElement.querySelectorAll('input,select').forEach(control=>control.addEventListener('input',()=>{draft=values();last=-100}));
    function frame(now){
        if(panel!=='avatar'||!mount.isConnected)return;
        if(!document.hidden&&now-last>=40){
            last=now;
            const anim={Walk:'walk',Wave:'wave',Stand:'idle',Dance:'dance',Music:'music',Thinking:'reflect'}[$('studioPose').value];
            const phase=now*.001*(anim==='walk'?6:2.5), yaw=Number($('studioAngle').value)*Math.PI/180;
            const w=Math.max(1,Math.round(surface.clientWidth*Math.min(devicePixelRatio,1.6))),h=Math.max(1,Math.round(surface.clientHeight*Math.min(devicePixelRatio,1.6)));
            if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
            if(draw){
                context.viewport(0,0,w,h);context.enable(context.DEPTH_TEST);context.clearColor(0,0,0,0);context.clear(context.COLOR_BUFFER_BIT|context.DEPTH_BUFFER_BIT);
                const scale=avatarHeights[draft.stature];
                const y=portrait?1.058*scale:.708*scale,dist=(portrait?1.09:2.03)*scale;
                const view=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,-y,-dist,1]);
                draw({phase,p:[0,0,0],tilt:0,heading:yaw},draft,anim,1,[1,1,1],me,'Day',mul(perspective(.76,w/h),view));
            }else{
                const ctx=surface.getContext('2d'),size=Math.min(w,h);
                ctx.clearRect(0,0,w,h);ctx.save();ctx.translate((w-size)/2,(h-size)/2);ctx.scale(size/w,size/h);
                if(portrait){ctx.translate(-w*.38,-h*.05);ctx.scale(1.76,1.76)}
                drawSprite(ctx,draft,anim,Math.floor(phase*6),1,phase,yaw<0?-1:1,Math.cos(yaw)<-.6?2:Math.abs(Math.sin(yaw))>.6?1:0);ctx.restore();
            }
        }
        studioFrame=requestAnimationFrame(frame);
    }
    studioFrame=requestAnimationFrame(frame);
    $('saveAvatar').onclick=()=>{if(cloudMode&&!sync){panel='settings';renderPanel();toast('Sign in to save your character');return}
        mutate({type:'avatar',slot:me,patch:values()});toast('Character updated');renderPanel()};
}
