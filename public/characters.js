// Activity portraits and the lightweight Canvas renderer.
// Original, layered 128px chibi art. Pose parameters are continuous, not PNG swaps.
function drawSprite(ctx,a,anim,frame,pose=0,phase=0,facing=1,side=0){
 const W=ctx.canvas.width,H=ctx.canvas.height;ctx.clearRect(0,0,W,H);ctx.save();ctx.scale(W/128,H/128);ctx.imageSmoothingEnabled=false;
 const ink=mix(a.hair,'#30232f',.65), hair=a.hair, skin=a.skin, shirt=a.shirt,pants=a.pants;
 const hs=mix(hair,'#e8b2aa',.32),hh=mix(hair,'#f0c6b5',.48),hd=shadeColor(hair,.62),ss=mix(skin,'#ffe7cc',.50),sd=mix(skin,'#a85d72',.32),sh=mix(shirt,'#ffebd7',.30),sl=shadeColor(shirt,.70),ph=mix(pants,'#d5b7cc',.24),pd=shadeColor(pants,.68);
 const walking=anim==='walk', seated=['read','type','sit'].includes(anim), sit=seated?pose:0, asleep=['sleep','cuddle'].includes(anim), hug=anim==='hug', kiss=anim==='kiss', cuddle=anim==='cuddle', hold=anim==='hold', t=phase||frame*.52;
 const step=walking?Math.sin(t):0,bob=walking?(1-Math.cos(2*t))*1.05:anim==='dance'?Math.sin(t)*2.3:Math.sin(t*.45)*.65;
 const poly=(pts,c)=>{ctx.fillStyle=c;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(Math.round(x),Math.round(y)):ctx.moveTo(Math.round(x),Math.round(y)));ctx.closePath();ctx.fill()};
 const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 const ellipse=(x,y,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()};
 const line=(points,c,width=2)=>{ctx.strokeStyle=c;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()};
 const long=['Long','Bun'].includes(a.style); const back=side===2; const profile=side===1;
 ctx.translate(64,0);ctx.scale(facing,1);ctx.translate(-64,-bob);
 if(anim==='pickup'&&delivery){const crouch=1-ease(clamp((delivery.elapsed-.25)/.72,0,1));ctx.translate(0,124);ctx.scale(1+.035*crouch,1-.19*crouch);ctx.translate(0,-124);}

 // Legs bend into a real seated silhouette, with knees out and slippers forward.
 for(let i=0;i<2;i++){let k=i?1:-1,x=64+k*9,dx=step*k*8,dy=step*k*2;
  let knee=[x+dx+k*sit*6,101+sit*4+dy],foot=[x+dx+k*sit*9,119-sit*2+dy];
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
 // Arms use joints and ease into reading, waving, exercising or embracing.
 for(let i=0;i<2;i++){let k=i?1:-1,shoulder=[64+k*20,70],elbow=[64+k*25,82],hand=[64+k*24,91];
 if(walking){elbow[0]+=step*k*4;hand[0]+=step*k*7;hand[1]+=step*k*5;}
 if(anim==='pickup'){
     const lift=delivery?ease(clamp((delivery.elapsed-.12)/.72,0,1)):0;
     hand=[64+k*(19-8*lift),99-20*lift];elbow=[64+k*24,88-7*lift];
 }
 if(seated){elbow=[64+k*(22-3*sit),81];hand=anim==='sit'?[64+k*(24-12*sit),91+2*sit+Math.sin(t*.5+i)*.4]:[64+k*(24-13*sit),91-12*sit+Math.sin(t*1.7+i)*sit*1.5];}
 if(anim==='wave'&&i===1){elbow=[89,71];hand=[95+Math.sin(t*1.3)*5,56+Math.cos(t)*3];}
 if(anim==='gym'||anim==='dance'){elbow=[64+k*27,76-Math.sin(t)*6];hand=[64+k*32,70-Math.sin(t)*10];}
 if(hug||kiss||hold||cuddle){let inward=i===1;if(inward){let target=hug?[113,72]:kiss?[105,61]:cuddle?[105,77]:[100,89];elbow=[89+pose*8,82-pose*9];hand=[lerp(hand[0],target[0],pose),lerp(hand[1],target[1],pose)];}else if(hug||kiss||cuddle){elbow=[42+pose*19,82-pose*5];hand=[lerp(hand[0],102,pose),lerp(hand[1],hug?84:kiss?77:91,pose)];}}
 if(['heart','eat'].includes(anim)){elbow=[64+k*22,82];hand=[64+k*9,78+Math.sin(t)*1.5];}
 line([shoulder,elbow,hand],ink,15);line([shoulder,elbow,hand],shirt,11);line([[shoulder[0]-2,shoulder[1]],[elbow[0]-2,elbow[1]],[hand[0]-2,hand[1]-1]],sh,2);ellipse(hand[0],hand[1],6,5,ink);ellipse(hand[0],hand[1]-1,4.5,4,skin);r(hand[0]-2,hand[1]-3,3,2,ss);
 if(anim==='gym'){r(hand[0]-9,hand[1]-4,18,8,'#5e526a');r(hand[0]-10,hand[1]-7,5,14,'#81728c');r(hand[0]+5,hand[1]-7,5,14,'#81728c');}}
 // A larger anime-inspired head: rounded silhouette, layered highlights, ears and lashes.
 let hy=asleep?1:0;let lean=(hug||kiss||cuddle)?pose*(kiss?9:hug?5:4):0;ctx.translate(lean,hy);if(lean){ctx.translate(64,43);ctx.rotate((kiss?.13:hug?.09:.06)*pose);ctx.translate(-64,-43)}
 poly([[45,8],[78,7],[91,14],[100,27],[102,43],[95,56],[83,64],[49,64],[36,57],[27,45],[28,27],[35,15]],ink);
 ellipse(64,35,34,28,hair);ellipse(64,38,26,24,sd);const cheekLight=ctx.createRadialGradient(54,28,2,64,39,28);cheekLight.addColorStop(0,ss);cheekLight.addColorStop(.70,skin);cheekLight.addColorStop(1,sd);ellipse(63,36,25,23,cheekLight);
 if(!back){ellipse(37,40,6,8,sd);ellipse(37,40,4,5,skin);ellipse(91,40,6,8,sd);ellipse(91,40,4,5,skin);poly([[42,48],[51,54],[75,55],[85,48],[80,58],[68,61],[53,59]],skin);ellipse(55,50,5,2.5,mix(skin,'#e4889b',.58));ellipse(80,50,5,2.5,mix(skin,'#e4889b',.58));}
 // Swept bangs and individual locks. Curly/Bun have different silhouettes.
 poly([[30,28],[36,17],[47,10],[72,9],[85,13],[94,22],[96,39],[88,42],[82,30],[75,23],[65,21],[57,28],[47,34],[49,25],[41,36],[35,43]],hair);
 poly([[35,23],[43,15],[54,12],[68,12],[57,16],[46,21],[39,30]],hs);poly([[55,13],[71,11],[82,15],[88,21],[76,18],[65,19]],hs);poly([[80,22],[91,27],[93,39],[88,37]],hd);line([[39,18],[46,14],[53,13]],hh,2);line([[67,13],[75,14],[81,17]],hh,1.5);
 if(a.style==='Curly'||a.style==='Bun'){for(let j=0;j<8;j++){let x=34+j*8.6,y=17-7*Math.sin(j/7*Math.PI);ellipse(x,y,8,7,ink);ellipse(x,y-1,6.5,5.5,hair);line([[x-4,y-2],[x-1,y-4],[x+3,y-3]],hs,2);}}
 if(a.style==='Bun'){ellipse(72,8,16,10,ink);ellipse(72,7,13,8,hair);line([[63,4],[70,2],[78,4]],hs,2);poly([[84,13],[92,5],[99,8],[94,15],[101,19],[98,25],[87,19]],'#f0d5bc');r(88,13,7,6,'#dcb49f');}
 if(long){for(let j=0;j<2;j++){let x=j?90:35;line([[x,28],[x+(j?4:-4),45],[x+(j?1:-1),59]],hair,8);line([[x-1,30],[x+(j?2:-6),44],[x-2,55]],hs,2);}}
 if(back){ellipse(64,35,29,25,hair);for(let j=0;j<5;j++)line([[43+j*9,20],[41+j*9,37],[43+j*9,55]],j%2?hs:hd,2);}
 else {let blink=asleep||(hug||kiss)&&pose>.65||anim==='music'&&Math.sin(t*.6)>.65||frame%34===33;for(let x of profile?[67]:[48,73]){line([[x,32],[x+5,30],[x+10,32]],hd,2);if(blink){line([[x,42],[x+4,39],[x+9,42]],ink,2.5)}else{poly([[x,37],[x+9,36],[x+12,39],[x+11,47],[x+2,47],[x,44]],ink);ellipse(x+6,42,4.4,5.2,'#674451');ellipse(x+6,43,2.7,3.1,'#a16e76');ellipse(x+3.8,38.8,2.1,2.3,'#fff4dc');r(x+8,44,2,2,'#f5c7bd');r(x-2,37,3,2,ink)}}if(profile){poly([[86,43],[91,46],[86,48]],sd);if(kiss&&pose>.5){ellipse(89,52,3,2,'#ac6575')}else line([[82,52],[86,53],[89,51]],'#a65d6e',2)}else{r(63,46,3,2,sd);line([[60,52],[64,54],[68,52]],'#a65d6e',2);}if(a.glasses){for(let x of [44,70]){ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.strokeRect(x,35,17,15)}r(61,40,9,2,ink)}}
 if(anim==='music'){line([[32,39],[32,22],[45,13],[82,13],[96,23],[96,39]],'#d3b6df',4);for(let x of [29,91]){r(x,32,9,17,ink);r(x+1,33,7,14,'#c6a3d6');r(x+2,35,2,10,'#e9d6ea');}}
 if(lean){ctx.translate(64,43);ctx.rotate(-(kiss?.13:hug?.09:.06)*pose);ctx.translate(-64,-43)}ctx.translate(-lean,-hy);if(['read','type'].includes(anim)&&pose>.25&&!back){let y=77+(1-pose)*10;poly([[43,y],[63,y+4],[84,y],[84,y+13],[64,y+16],[43,y+12]],ink);poly([[45,y+2],[63,y+6],[63,y+14],[45,y+10]],anim==='type'?'#a4aebe':'#ead6b2');poly([[65,y+6],[82,y+2],[82,y+11],[65,y+14]],anim==='type'?'#c1c7d0':'#fff0d1');for(let j=0;j<3;j++)r(48,y+4+j*2,11,1,'#b3a2a1');}
 if(anim==='pickup'&&delivery?.elapsed>=.95){poly([[51,75],[79,75],[79,90],[51,90]],'#a26d60');poly([[52,76],[78,76],[78,89],[52,89]],'#ffedcb');poly([[52,76],[65,85],[78,76]],'#e1c19f');ellipse(65,84,3,3,'#ae4f64');}
 if(anim==='eat'){r(57,75,16,15,ink);r(59,76,12,12,'#f1d3bb');r(72,79,5,7,'#d9b1a1');r(62,81,6,5,'#d78392');}
 if(asleep&&!cuddle&&pose>.48){let f=ease(clamp((pose-.48)/.52,0,1)),y=124-47*f;poly([[39,y],[88,y],[93,117],[87,124],[41,124],[35,118]],'#635879');poly([[42,y+2],[85,y+2],[89,117],[85,121],[43,121],[39,117]],'#a59ac1');for(let j=0;j<5;j++)r(43+j*9,y+4,1,Math.max(0,116-y),'#c1b3d5');line([[42,y+3],[85,y+3]],'#e2c8d8',3);}
 if(anim==='heart'){poly([[51,78],[55,73],[64,77],[73,73],[78,78],[77,85],[64,96],[51,85]],'#bd5874');poly([[54,78],[58,76],[64,80],[73,76],[75,80],[64,91],[54,83]],'#ee95a3');}
 ctx.restore();
}

// Each avatar is a poseable set of rounded forms sharing one sphere mesh.
// The same activity state drives these models and the Canvas fallback portraits.
function createCharacterRenderer(gl){
    const instances=gl.getExtension('ANGLE_instanced_arrays');
    if(!instances)return null;
    const vertex=`
        ${roomLightGLSL}
        attribute vec3 sphere, center, radii, angles, tint;
        uniform mat4 camera;
        uniform vec3 root, light;
        uniform vec2 yawSC, tiltSC;
        varying vec3 color;
        vec3 rotateX(vec3 v, vec2 sc){return vec3(v.x,v.y*sc.y-v.z*sc.x,v.y*sc.x+v.z*sc.y);}
        vec3 rotateY(vec3 v, vec2 sc){return vec3(v.x*sc.y+v.z*sc.x,v.y,-v.x*sc.x+v.z*sc.y);}
        vec3 local(vec3 v){
            v=rotateX(v,vec2(sin(angles.x),cos(angles.x)));
            float s=sin(angles.z),c=cos(angles.z);
            return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);
        }
        vec3 world(vec3 v){return rotateX(rotateY(v,yawSC),tiltSC);}
        void main(){
            vec3 p=root+world(center+local(sphere*radii));
            vec3 n=normalize(world(local(sphere/radii)));
            float key=max(dot(n,normalize(vec3(-.55,.82,.52))),0.);
            float fill=max(dot(n,normalize(vec3(.65,.35,-.72))),0.);
            color=tint*(vec3(.72,.70,.74)+vec3(.36,.31,.25)*key+.10*fill)*light*roomLight(p);
            gl_Position=camera*vec4(p,1.);
        }`;
    const model=program(vertex,'precision mediump float; varying vec3 color; void main(){gl_FragColor=vec4(color,1.);}');
    const positions=[],indices=[],columns=16,rows=12;
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
        const a=j*Math.PI/rows,b=i*2*Math.PI/columns;
        positions.push(Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b));
        if(j<rows&&i<columns){const k=j*(columns+1)+i;indices.push(k,k+1,k+columns+1,k+1,k+columns+2,k+columns+1)}
    }
    const sphere=gl.createBuffer(), triangles=gl.createBuffer(), parts=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,sphere);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(positions),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,triangles);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    const attribute=name=>gl.getAttribLocation(model,name),uniform=name=>gl.getUniformLocation(model,name);
    const position=attribute('sphere'),attrs=['center','radii','angles','tint'].map(attribute);
    const loc=Object.fromEntries(['root','camera','light','yawSC','tiltSC'].map(n=>[n,uniform(n)]));
    const rgbCache=new Map();
    function color(code){
        if(!rgbCache.has(code)){if(rgbCache.size>512)rgbCache.clear();rgbCache.set(code,rgb(code))}
        return rgbCache.get(code);
    }
    return function drawModel(m,a,anim,pose,light,index,theme){
        const data=[];
        function form(x,y,z,rx,ry,rz,paint,ax=0,az=0){
            data.push(x,y,z,rx,ry,rz,ax,0,az,...color(paint));
        }
        function joint(from,to,r,paint){
            const [dx,dy,dz]=to.map((v,i)=>v-from[i]),length=Math.hypot(dx,dy,dz);
            const mid=to.map((v,i)=>(v+from[i])/2);
            form(...mid,r,length/2+r*.48,r,paint,Math.asin(dz/length),-Math.atan2(dx,dy));
        }
        const t=m.phase,walking=anim==='walk',sleep=['sleep','cuddle'].includes(anim);
        const sitting=['read','type','sit'].includes(anim)?pose:0;
        const lift=anim==='pickup'&&delivery?ease(clamp((delivery.elapsed-.15)/.72,0,1)):0;
        const stoop=anim==='pickup'?(1-lift)*.14:0;
        const bob=walking?.018*(1-Math.cos(2*t)):anim==='dance'?.037*Math.sin(t*2):.007*Math.sin(t*1.3);
        const hips=.47+bob-(m.p[1]>.25?.30:0)*sitting-stoop;
        const chest=hips+.23,head=chest+.32, skin=a.skin,hair=a.hair;
        const shoe='#ead6bc',sole='#ad8473',cuff=mix(a.shirt,'#fae9cc',.28);
        for(const k of [-1,1]){
            const stride=walking?Math.sin(t)*k:0,x=k*.084;
            const hip=[x,hips,.005],knee=[x,hips-.20+.18*sitting,.105*stride+.21*sitting];
            const foot=[x,hips-.38+.20*sitting+.048*Math.max(0,stride),.16*stride+.19*sitting];
            joint(hip,knee,.076,a.pants);joint(knee,foot,.065,a.pants);
            form(x,foot[1]-.032,foot[2]+.035,.077,.035,.112,sole);
            form(x,foot[1]-.008,foot[2]+.042,.078,.045,.112,shoe);
        }
        form(0,hips+.15,.009,.204,.244,.143,a.shirt);
        form(0,hips+.017,.015,.181,.044,.131,cuff);
        form(0,chest+.15,.008,.10,.052,.094,cuff);
        for(let i=0;i<3;i++)form(0,chest+.068-i*.064,.149,.009,.009,.006,'#e5c29b');
        for(const k of [-1,1]){
            const shoulder=[k*.158,chest+.062,0],swing=walking?-.11*k*Math.sin(t):0;
            let elbow=[k*.205,chest-.065,swing*.52],palm=[k*.212,chest-.19,swing+.024];
            if(sitting){elbow=[k*.2,chest-.10,.11];palm=[k*.105,chest-.09,.21]}
            if(anim==='wave'&&k===1){elbow=[.243,chest+.09,.046];palm=[.26+.047*Math.sin(t*2),chest+.255,.057]}
            if(['hug','kiss','hold','cuddle'].includes(anim)){
                const forward=(anim==='hold'?.35:.31)*pose;
                elbow=[k*.20,chest-.055,.52*forward];palm=[k*(anim==='hold'?.09:.16),chest+(anim==='hold'?-.15:.045)*pose,forward];
            }
            if(anim==='dance'||anim==='gym'){elbow=[k*.237,chest+.06*Math.sin(t+k),.055];palm=[k*.29,chest+.10+.11*Math.sin(t+k),.09]}
            if(anim==='heart'||anim==='eat'||anim==='pickup'){
                palm=[k*.085,chest-(anim==='pickup'?.28*(1-lift)+.055:.045),.20];
                elbow=[k*.185,chest-.095,.096];
            }
            joint(shoulder,elbow,.071,a.shirt);joint(elbow,palm,.057,a.shirt);
            form(...palm,.053,.053,.05,skin);
        }
        if(anim==='read'||anim==='type'||(anim==='pickup'&&delivery?.elapsed>=.95)){
            const letter=anim==='pickup';
            form(0,chest-.071,.215,.146,.021,.096,letter?'#f6ddba':anim==='type'?'#77859b':'#b88c73',-.18);
            if(letter)form(0,chest-.050,.23,.022,.010,.019,'#ae4f64');
        }
        const nod=.012*Math.sin(t*.7),hy=head+nod;
        form(0,hy,-.005,.216,.211,.192,skin);
        for(const k of [-1,1]){
            form(k*.202,hy-.015,.006,.041,.052,.038,skin);
            form(k*.135,hy-.040,.133,.045,.021,.014,mix(skin,'#e58982',.45),0,k*.18);
        }
        const closed=sleep||(['hug','kiss'].includes(anim)&&pose>.64)||Math.cos(t*1.55+index)>.997;
        for(const k of [-1,1]){
            form(k*.079,hy+.010,.174,.028,closed?.006:.034,.016,'#49373a',0,k*.065);
            if(!closed)form(k*.079-.007,hy+.020,.19,.008,.009,.004,'#fff1d5');
            form(k*.081,hy+.066,.161,.035,.009,.012,hair,0,-k*.12);
        }
        form(0,hy-.027,.188,.019,.017,.021,mix(skin,'#c08d77',.27));
        form(0,hy-.073,.174,.023,.006,.006,'#ab7771');
        form(0,hy+.10,-.031,.222,.149,.185,hair);
        form(0,hy+.014,-.109,.205,.175,.109,hair);
        const highlight=mix(hair,'#c69382',.16);
        for(let i=0;i<5;i++){
            const x=(i-2)*.073;
            form(x,hy+.117-.026*Math.abs(i-2),.097+(2-Math.abs(i-2))*.017,
                .068,.085,.045,i%2?hair:highlight,-.21,-.49);
        }
        if(a.style==='Long'||a.style==='Bun')for(const k of [-1,1])
            form(k*.178,hy-.072,-.062,.066,.152,.088,hair,0,k*.08);
        if(a.style==='Curly')for(let i=0;i<9;i++){
            const u=i*Math.PI/8;form(.175*Math.cos(u),hy+.109+.088*Math.sin(u),.048,.071,.061,.075,i%2?hair:highlight);
        }
        if(a.style==='Bun'){form(0,hy+.246,-.074,.104,.091,.093,hair);form(.076,hy+.217,-.036,.046,.022,.028,cuff)}
        if(a.glasses)for(const k of [-1,1]){
            for(let i=0;i<12;i++){
                const u=i*Math.PI/6;form(k*.08+.052*Math.cos(u),hy+.012+.043*Math.sin(u),.194,.016,.010,.006,'#594c50',0,u);
            }
            form(0,hy+.022,.196,.028,.006,.006,'#594c50');
        }
        if(anim==='music')for(const k of [-1,1])form(k*.211,hy,.014,.039,.065,.058,'#ad9bbb');
        const yaw=m.heading+(sleep?Math.PI*pose:0);
        gl.useProgram(model);bindRoomLights(model,theme);
        gl.uniformMatrix4fv(loc.camera,false,vp);gl.uniform3fv(loc.light,light);
        gl.uniform3f(loc.root,m.p[0],m.p[1]+.16*Math.sin(m.tilt),m.p[2]);
        gl.uniform2f(loc.yawSC,Math.sin(yaw),Math.cos(yaw));
        gl.uniform2f(loc.tiltSC,Math.sin(m.tilt),Math.cos(m.tilt));
        gl.bindBuffer(gl.ARRAY_BUFFER,sphere);gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,3,gl.FLOAT,false,0,0);
        gl.bindBuffer(gl.ARRAY_BUFFER,parts);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
        attrs.forEach((attr,i)=>{gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,3,gl.FLOAT,false,48,i*12);instances.vertexAttribDivisorANGLE(attr,1)});
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,triangles);instances.drawElementsInstancedANGLE(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0,data.length/12);
        attrs.forEach(attr=>{instances.vertexAttribDivisorANGLE(attr,0);gl.disableVertexAttribArray(attr)});
    };
}
