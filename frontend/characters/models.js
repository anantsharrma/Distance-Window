// Draw the room and studio models from the same indexed meshes and animation rig.
function createCharacterRenderer(gl){
    const instances=gl.getExtension('ANGLE_instanced_arrays');
    if(!instances)return null;
    const vertex=`
        ${roomLightGLSL}
        attribute vec3 point,normal,center,radii,angles,tint;
        attribute vec2 uv;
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
            vec3 p=root+scale*world(center+local(point*radii));
            vec3 n=normalize(world(local(normal/radii)));
            float key=dot(n,normalize(vec3(-.48,.72,.54)));
            float cel=smoothstep(-.17,.16,key);
            float rim=smoothstep(.32,.94,dot(n,normalize(vec3(.65,.36,-.64))));
            vec3 paint=vec3(.68,.66,.72)+vec3(.29,.26,.24)*cel+.13*max(key,0.)+.12*rim;
            illumination=paint*mix(light*roomLight(p),vec3(1.),studio);
            fabric=tint;faceUV=uv;
            gl_Position=camera*vec4(p,1.);
        }`;
    const model=program(vertex,`precision mediump float;
        uniform sampler2D makeup;
        uniform float isFace,blink;
        varying vec3 fabric,illumination;
        varying vec2 faceUV;
        void main(){
            vec3 color=fabric;
            if(isFace>.5){
                vec2 uv=vec2(faceUV.x,clamp(faceUV.y,.003,.997)*.5);
                vec4 art=mix(texture2D(makeup,uv),texture2D(makeup,uv+vec2(0.,.5)),blink);
                color=mix(color,art.rgb,art.a);
            }
            gl_FragColor=vec4(color*illumination,1.);
        }`,gl);
    const meshes=new Map();
    for(const [name,mesh] of characterMeshes()){
        const vertices=gl.createBuffer(),indices=gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,vertices);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
        meshes.set(name,{vertices,indices,count:mesh.indices.length});
    }
    const colors=new Map(),faces=new Map(),parts=gl.createBuffer();
    const attributes=['point','normal','uv','center','radii','angles','tint'].map(n=>gl.getAttribLocation(model,n));
    const loc=Object.fromEntries(['root','camera','light','yawSC','tiltSC','scale','studio','makeup','isFace','blink'].map(n=>[n,gl.getUniformLocation(model,n)]));
    return function drawModel(m,a,anim,pose,light,index,theme,studioCamera){
        const look=avatarAppearance(a,index),b=avatarBuilds[bodyMesh(look)],batches=new Map();
        function add(shape,x,y,z,rx,ry,rz,paint,ax=0,az=0,ay=0){
            if(!colors.has(paint)){if(colors.size>=256)colors.clear();colors.set(paint,rgb(paint))}
            if(!batches.has(shape))batches.set(shape,[]);
            batches.get(shape).push(x,y,z,rx,ry,rz,ax,ay,az,...colors.get(paint));
        }
        function oval(...args){add('round',...args)}
        function limb(shape,top,bottom,width,depth,paint){
            const [dx,dy,dz]=top.map((v,i)=>v-bottom[i]),len=Math.hypot(dx,dy,dz);
            add(shape,...top.map((v,i)=>(v+bottom[i])/2),width,len*.50+width*.38,depth,
                paint,Math.asin(dz/len),-Math.atan2(dx,dy));
        }
        const walk=anim==='walk',dance=anim==='dance';
        const date=anim==='kiss'&&m.goal?.date;
        const t=(dance||date)&&state.interaction?(Date.now()-state.interaction.until)*.003:m.phase;
        // Pause between kisses. Both clients use the same invitation clock.
        const lean=date?ease(clamp((.5+.5*Math.cos(t*.56)) * 1.63,0,1))*pose:0;
        const perched=date&&m.goal.lounge;
        const gestureName=walk&&m.goal?.anim==='heart'?'heart':anim;
        const gestureWeight=gestureName!==anim?1:pose;
        const asleep=['sleep','cuddle'].includes(anim);
        const seated=perched||['read','type','write','sit','rest','eat','movie','novel','chat'].includes(anim)?pose:0,step=walk?Math.sin(t):dance?.58*Math.sin(t):0;
        const pickup=anim==='pickup'&&delivery?ease(clamp((delivery.elapsed-.15)/.72,0,1)):0;
        const stoop=anim==='pickup'?.16*(1-pickup):0;
        const breath=.006*Math.sin(t*.82+index),sway=walk?.014*Math.cos(t):dance?.064*Math.sin(t):anim==='rest'?.017*Math.sin(t*.39):.004*Math.sin(t*.6);
        const contact=['kiss','hug'].includes(anim)?pose:0;
        const heightMatch=contact*(actorScale(1-index)/avatarHeights[look.stature]-1)*(perched?.325:.51);
        const lounge=Boolean(m.goal?.lounge);
        const hips=.558+heightMatch+.021*step*step+(dance?.026*Math.sin(t*2):0)-stoop-(lounge?.29:.052)*seated;
        const hem=hips-.01,chest=hips+.255,shoulderY=hips+.325+breath;
        const skin=a.skin,hair=a.hair,shirt=a.shirt,pants=a.pants;
        const trim=mix(shirt,'#ffeece',.23),shadow=mix(pants,'#342b3a',.20);
        const tee=look.outfit==='Fitted tee',jacket=look.outfit==='Academy jacket';
        const jacketTrim=mix(shirt,'#f5deaf',.66);
        oval(sway,hips-.025,0,b.hip*.94,.104,.091,pants);
        for(const k of [-1,1]){
            const stride=k*step,raise=(m.climbing?.218:m.stairs?.173:walk?.094:dance?.106:0)*Math.max(0,Math.cos(t)*k);
            const x=k*b.hip*.49,footX=x+(dance?k*.028+.047*Math.sin(t)*raise/.106:0);
            const hip=[sway+x,hips,0],knee=[x,hips-.229+.19*seated+.042*Math.max(0,stride)+raise*.28,.022+.092*stride+.205*seated+stoop*.57];
            // The lounge cushions are high enough to let the feet swing clear of the floor.
            const swing=lounge?.032*Math.sin(t*.83+k)*seated:0;
            const sole=.018+raise-(m.goal?.dining ? .164 : lounge ? .078 : Math.max(0,m.p[1])/avatarHeights[look.stature])*seated;
            const ankle=[footX,sole+.077,.175*stride+(lounge?.261:.16)*seated+swing-stoop*.19];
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
            limb('upperLimb',hip,knee,b.leg*1.16,b.leg*1.24,pants);
            limb('lowerLimb',knee,ankle,b.leg*.86,b.leg*.87,pants);
            if(asleep){
                oval(footX,sole+.037,.038,.052,.038,.083,'#f4ddca');
                continue;
            }
            oval(footX,sole+.013,ankle[2]+.032,.058,.020,.104,'#816a69',-.17*stride);
            oval(footX,sole+.037,ankle[2]+.036,.059,.037,.104,'#ecdbc8',-.17*stride);
            for(let j=0;j<2;j++)oval(footX,sole+.066-j*.003,ankle[2]+.044+j*.019,.034,.004,.004,shadow);
        }
        const chestTilt=stoop*1.5+(walk?.035:0),fore=stoop*.17;
        add(bodyMesh(look),sway,hem+.166+breath*.55,fore,1,.204,1,shirt,chestTilt,sway*.85);
        oval(sway,shoulderY+.059,.009,.060,.069,.052,skin);
        oval(sway,shoulderY+.033,.007,.080,.023,.069,jacket?jacketTrim:trim);
        if(jacket){
            for(const k of [-1,1])add('lock',sway+k*.042,chest+.035,.104,.037,.074,.011,jacketTrim,0,-k*.42);
            for(let i=0;i<3;i++)oval(sway,chest-.056-i*.049,.092,.007,.007,.005,'#dfb66c');
        }else if(!tee){
            oval(sway,hem-.012,.004,b.hip*.94,.018,.096,trim);
        }
        const hands=[];
        for(const k of [-1,1]){
            const shoulder=[sway+k*(b.shoulder-.018),shoulderY,fore+.002];
            let elbow=[sway+k*(b.shoulder+.020),shoulderY-.143,.015-k*step*.061];
            let hand=[sway+k*(b.shoulder+.031),shoulderY-.278,.041-k*step*.123+breath];
            if(seated){elbow=[sway+k*(b.shoulder+.012),chest-.086,.078];hand=[sway+k*.092,chest-.066,.223+Math.sin(t*2+k)*.009]}
            if(anim==='wave'&&k===1){elbow=[b.shoulder+.095,chest+.135,.106];hand=[b.shoulder+.104+Math.sin(t*1.75)*.055,chest+.326,.137]}
            if(dance){elbow=[sway+k*(b.shoulder+.080),chest+.064*Math.sin(t+k),.052];hand=[sway+k*.29,chest+.12+.12*Math.sin(t+k),.088]}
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
            hands.push(hand);
            limb('upperLimb',shoulder,elbow,b.arm*1.13,b.arm*1.13,tee?skin:shirt);
            if(tee){
                const sleeveEnd=shoulder.map((v,i)=>v+(elbow[i]-v)*.50);
                limb('upperLimb',shoulder,sleeveEnd,b.arm*1.25,b.arm*1.26,shirt);
            }
            limb('lowerLimb',elbow,hand,b.arm*.82,b.arm*.86,tee?skin:shirt);
            oval(...hand,.032,.043,.027,skin);
            oval(hand[0]-k*.022,hand[1]+.005,hand[2]+.015,.014,.026,.014,skin,0,-k*.27);
        }
        const carrying=anim==='pickup'?delivery?.elapsed>=.95:anim==='gym'?pose>.25:!lounge||pose>.68;
        if(carrying){
            drawActivityItem(gestureName,hands,add,oval,t,index);
            momentProps(gestureName,hands,add,oval,t,index,avatarHeights[look.stature]);
        }
        const hy=shoulderY+.207+breath,hx=sway*.72+(anim==='hug'?.086*contact:0);
        const hz=.016+stoop*.76+(date?.052*lean:anim==='kiss'?.024*contact:0)+(asleep?.048*pose:0);
        const roll=walk?.045*Math.cos(t):dance?.095*Math.sin(t):anim==='kiss'?(index?-.18:.18)*contact+(date?.087*Math.sin(t*.28):0):anim==='music'?.077*Math.sin(t):.019*Math.sin(t*.65+index);
        const pitch=seated*(anim==='chat'?.13+.085*Math.sin(t*1.62):perched?0:anim==='movie'?-.04:anim==='novel'?.31:anim==='rest'?.26:anim==='eat'?.23-.17*mealLift(t):.12)+stoop*.75-(anim==='kiss'?.13*contact:0)+(anim==='reflect'?.17:anim==='heart'?.10:0)+.018*Math.sin(t*.78);
        function head(shape,x,y,z,w,h,d,paint,ax=0,az=0,ay=0){
            const yy=y*Math.cos(pitch)-z*Math.sin(pitch),zz=z*Math.cos(pitch)+y*Math.sin(pitch);
            add(shape,hx+x*Math.cos(roll)-yy*Math.sin(roll),hy+x*Math.sin(roll)+yy*Math.cos(roll),hz+zz,w,h,d,paint,ax+pitch,az+roll,ay);
        }
        head('face',0,0,0,.160,.174,.144,skin);
        head('round',0,-.032,.142,.012,.022,.019,mix(skin,'#ecb191',.19),-.22);
        if(anim==='kiss'&&contact>.5)head('round',0,-.062,.140,.017,.008,.009,mix(skin,'#a55267',.47));
        for(const k of [-1,1])head('round',k*.153,-.012,.001,.020,.033,.019,skin,0,k*.15);
        const highlight=mix(hair,'#dfbdac',.16);
        head('hairCap',0,.018,-.008,.173,.181,.160,hair);
        const flow=.043*Math.sin(t*.89)+(walk?.07*Math.sin(t-.55):0);
        for(let j=0;j<7;j++){
            const x=(j-3)*.041,u=x/.165,fringe=Math.sqrt(Math.max(.15,1-u*u));
            const length=a.style==='Layered'?.074+(j%3)*.011:.054+.022*(1-fringe);
            head('lock',x,.107-.030*Math.abs(u),.127*fringe,.031+.009*fringe,length,.023,
                j%3===1?highlight:hair,-.26,-.40+u*.18+flow*.45,u*.63);
        }
        const long=['Long','Ponytail'].includes(a.style);
        for(const k of [-1,1]){
            head('lock',k*.145,.009,.047,.036,.098,.037,hair,-.22,-k*.18+flow*.37,k*.40);
            if(long||a.style==='Layered')head('lock',k*.132,-.078,-.054,.045,long?.162:.09,.052,highlight,.16+flow,k*.14+flow);
        }
        if(a.style==='Long')for(let j=-2;j<=2;j++)
            head('lock',j*.054,-.069,-.104,.051,.198-Math.abs(j)*.015,.062,j%2?hair:highlight,.21+flow,j*.08+flow);
        if(a.style==='Bun'||a.style==='Ponytail'){
            head('round',0,.131,-.136,.073,.060,.058,trim);
            if(a.style==='Bun')head('round',.01,.151,-.147,.085,.079,.067,hair,0,.23);
            else head('lock',0,-.005,-.157,.070,.181,.067,hair,-.18+flow,flow*1.3);
        }
        if(a.style==='Curly')for(let j=0;j<10;j++){
            const u=j*Math.PI/5;head('round',Math.sin(u)*.136,.103+.013*Math.sin(j*2),Math.cos(u)*.108,.052,.059,.046,j%3?hair:highlight);
        }
        if(a.glasses){
            for(const k of [-1,1])for(let j=0;j<14;j++){
                const u=j*Math.PI/7;
                head('round',k*.066+.045*Math.cos(u),-.003+.032*Math.sin(u),.144-.013*k*Math.cos(u),.012,.004,.004,'#52444d',0,u+Math.PI/2);
            }
            head('round',0,.006,.150,.024,.004,.004,'#52444d');
        }
        if(anim==='music')for(const k of [-1,1])head('round',k*.162,-.006,.009,.027,.050,.042,'#b6a3bd');
        const cold=asleep||(date?lean>.49:['hug','kiss'].includes(anim)&&pose>.65);
        const blink=cold?1:Math.max(0,1-Math.abs(((t+index*3.1)%12.4)-11.7)/.23);
        const faceKey=look.eyes+hair;
        let face=faces.get(index);
        if(!face||face.key!==faceKey){
            if(face)gl.deleteTexture(face.texture);
            face={key:faceKey,texture:animeFaceTexture(gl,{eyes:look.eyes,hair})};faces.set(index,face);
        }
        const ground=studioCamera?0:floorHeight(m.p[0],m.p[2])*clamp(1-5*m.p[1],0,1);
        const heading=m.heading+(anim==='chat'?.065*Math.sin(t*.54)*pose:0)+(asleep?(Math.PI+(anim==='cuddle'?(index?-.60:.60):.1))*pose:0);
        gl.useProgram(model);bindRoomLights(model,theme,gl);
        gl.uniformMatrix4fv(loc.camera,false,studioCamera||vp);gl.uniform3fv(loc.light,light);
        gl.uniform1f(loc.studio,studioCamera?1:0);gl.uniform1f(loc.scale,avatarHeights[look.stature]);
        gl.uniform3f(loc.root,m.p[0],m.p[1]+ground+.013*Math.sin(m.tilt),m.p[2]);
        gl.uniform2f(loc.yawSC,Math.sin(heading),Math.cos(heading));gl.uniform2f(loc.tiltSC,Math.sin(m.tilt),Math.cos(m.tilt));
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,face.texture);gl.uniform1i(loc.makeup,0);gl.uniform1f(loc.blink,blink);
        const [point,normal,uv,...attrs]=attributes;
        for(const attr of attributes)gl.enableVertexAttribArray(attr);
        gl.bindBuffer(gl.ARRAY_BUFFER,parts);
        attrs.forEach((attr,i)=>{gl.vertexAttribPointer(attr,3,gl.FLOAT,false,48,i*12);instances.vertexAttribDivisorANGLE(attr,1)});
        for(const [name,data] of batches){
            const mesh=meshes.get(name);
            gl.bindBuffer(gl.ARRAY_BUFFER,parts);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
            gl.bindBuffer(gl.ARRAY_BUFFER,mesh.vertices);
            gl.vertexAttribPointer(point,3,gl.FLOAT,false,32,0);gl.vertexAttribPointer(normal,3,gl.FLOAT,false,32,12);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,32,24);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indices);gl.uniform1f(loc.isFace,name==='face'?1:0);
            instances.drawElementsInstancedANGLE(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0,data.length/12);
        }
        attrs.forEach(attr=>instances.vertexAttribDivisorANGLE(attr,0));
        attributes.forEach(attr=>gl.disableVertexAttribArray(attr));
    };
}
