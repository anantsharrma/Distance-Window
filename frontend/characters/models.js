// Draw the room and studio models from the same indexed meshes and animation rig.
function createCharacterRenderer(gl){
    const instances=gl.getExtension('ANGLE_instanced_arrays');
    if(!instances)return null;
    const vertex=`
        ${roomLightGLSL}
        attribute vec3 point,normal,center,radii,angles,tint;
        attribute vec2 uv;
        ${garmentGLSL}
        varying vec2 material;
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
            material=vec2(cut.x==0.?0.:cut.y,cut.z);
            if(cut.x>0.)tailor(pos,norm);
            else{pos=center+local(point*radii);norm=local(normal/radii);}
            vec3 p=root+scale*world(pos);
            vec3 n=normalize(world(norm));
            float key=dot(n,normalize(vec3(-.48,.72,.54)));
            float cel=smoothstep(-.72,.66,key);
            float rim=smoothstep(.32,.94,dot(n,normalize(vec3(.65,.36,-.64))));
            vec3 paint=vec3(.50,.445,.51)+vec3(.485,.474,.44)*cel+.118*max(key,0.)+vec3(.30,.225,.19)*rim;
            if(cut.x!=0.){
                float cavity=cut.x<0.?1.-smoothstep(.0,.20,uv.y):smoothstep(.71,1.,uv.y);
                paint*=1.-.155*cavity;
            }
            illumination=paint*mix(light*roomLight(p),vec3(1.),studio);
            fabric=tint;faceUV=uv;
            if(cut.x==0.&&cut.y>0.){
                // Curved locks catch a ribbon of light around the crown.
                float gloss=exp(-62.*pow(abs(dot(n,normalize(vec3(-.25,.86,.4)))-.72),2.));
                fabric+=vec3(.129,.089,.061)*gloss;
                fabric*=.945+.055*cos(uv.x*64.+sin(uv.y*6.));
            }
            gl_Position=camera*vec4(p,1.);
        }`;
    const model=program(vertex,`precision mediump float;
        ${threadGLSL}
        uniform sampler2D makeup;
        uniform float isFace;uniform vec3 expression;
        varying vec3 fabric,illumination;
        varying vec2 faceUV;
        void main(){
            vec3 color=material.x>0.?textile(fabric,faceUV):fabric;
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
        function cloth(name,start,joint,end,width,paint,material=0,side=0){
            add(name,...start,...joint,paint,end[0],end[2],end[1],[width,material,side]);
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
        const weight=anim==='idle'?(index?-1:1)*(.013+.007*Math.sin(t*.48)):0;
        const breath=.006*Math.sin(t*.82+index)+lift;
        const sway=weight+(walk?.018*Math.sin(t):dance?.064*Math.sin(t):anim==='rest'?.017*Math.sin(t*.39):.004*Math.sin(t*.6));
        const contact=['kiss','hug'].includes(anim)?pose:0;
        const heightMatch=contact*(actorScale(1-index)/avatarHeights[look.stature]-1)*(perched?.325:.51);
        const lounge=Boolean(m.goal?.lounge);
        // Long legs and a smaller head keep the overall height within existing doors and beds.
        const hips=.636+heightMatch+(walk?.018*step*step:0)+(dance?.026*Math.sin(t*2):0)-stoop-(lounge?.368:.13)*seated;
        const hem=hips+.004,chest=hips+.255,shoulderY=hips+.325+breath;
        const skin=a.skin,hair=a.hair,shirt=a.shirt,pants=a.pants;
        const trim=mix(shirt,'#ffeece',.23);
        const tee=look.outfit==='Fitted tee',loose=['Cloud cardigan','Flight jacket','Hoodie'].includes(look.outfit);
        const cut=bottoms.indexOf(look.bottoms),baggy=cut>=1&&cut<=4;
        const leg=b.leg*.49+.017+(baggy?.005:0);
        oval(sway,hips-.032,-.004,b.hip*.748,.089,.077,pants);
        for(const k of [-1,1]){
            const gait=walk&&!m.stairs&&!m.climbing?stridePose(t,k,m.pace||.72):null;
            const stride=gait?gait.forward/.175:k*step,raise=gait?gait.lift:(m.climbing?.218:m.stairs?.173:walk?.094:dance?.106:0)*Math.max(0,Math.cos(t)*k);
            const x=k*(.35*b.hip+.014);
            const space=baggy?.028:.011;
            const footX=x+k*(space+(walk?-.01:anim==='idle'?.012:0))+(dance?k*.028+.047*Math.sin(t)*raise/.106:0);
            const hip=[sway+x*.79,hips+.011,0];
            const knee=[x+k*space*.64,hips-.279+.244*seated+.019*Math.max(0,stride)+raise*.54,
                .018+.089*stride+raise*.89+.231*seated+stoop*.57];
            // The lounge cushions are high enough to let the feet swing clear of the floor.
            const swing=lounge?(anim==='chat'?.064:.026)*Math.sin(t*(anim==='chat'?1.35:.83)+k)*seated:0;
            const sole=.004+raise-(m.goal?.dining ? .164 : lounge ? .078 : Math.max(0,m.p[1])/avatarHeights[look.stature])*seated;
            const ankle=[footX,sole+.081,(anim==='idle'?k*.042:0)+.175*stride+(lounge?.275:.18)*seated+swing-stoop*.19];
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
            const hemPoint=ankle.slice();
            hemPoint[1]+=cut===2||cut===3?.038:baggy?-.024:.011;
            cloth(look.bottoms,hip,knee,hemPoint,leg,pants,cut+1,k);
            if(asleep){
                oval(footX,sole+.043,.038,.047,.049,.083,'#f4ddca');
                continue;
            }
            const shoe=look.outfit==='Flight jacket'?'#b54238':look.outfit==='Weekend suit'?'#704839':mix(shirt,'#fff4d8',.51);
            const toe=gait?gait.toe:walk||dance?-.17*stride:0;
            sneaker(add,oval,ankle,sole,k,shoe,toe);
        }
        const chestTilt=stoop*1.5+(walk?.048:0),fore=stoop*.17;
        add('neck',sway+(anim==='hug'?.047*contact:0),shoulderY+.09,fore+.013+(anim==='kiss'?.029*contact:0),.034,.082,.037,skin,anim==='kiss'?.34*contact:.075,anim==='hug'?-.66*contact:0);
        dressTop(add,oval,look,shirt,sway,hem,shoulderY,fore,chestTilt,seated);
        const hands=[];
        for(const k of [-1,1]){
            const armSwing=walk?k*(m.stairs||m.climbing?Math.sin(t):Math.cos(t)):0;
            const span=b.shoulder*.714,reach=span+(loose?.058:.039);
            const shoulder=[sway+k*span,shoulderY+.017+k*(walk?.009*Math.sin(t):breath*.35-weight*.52),fore+.003-.022*armSwing];
            let elbow=[sway+k*reach,shoulderY-.201,-.019-armSwing*.105];
            let hand=[sway+k*(reach-.004)+.008*Math.sin(t*.75),shoulderY-.405+.058*armSwing*armSwing,.043-armSwing*.196+breath];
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
                const rest=[sway+k*reach,shoulderY-.405,.043];
                hand=hand.map((v,i)=>lerp(rest[i],v,pose));
                elbow=elbow.map((v,i)=>lerp((rest[i]+shoulder[i])*.5,v,pose));
            }
            hands.push(hand);
            const width=b.arm*.42+(loose?.035:tee?.022:.028);
            // A sleeve still wraps the deltoid when raised to wave, dance or hug.
            if(elbow[1]>shoulderY-.117||Math.abs(elbow[2])>.11){
                oval(shoulder[0],shoulderY-.031,shoulder[2],width*1.07,width*1.10,width,shirt);
            }
            if(tee){
                cloth('arm',shoulder,elbow,hand,b.arm*.76,skin);
                const mid=shoulder.map((n,i)=>lerp(n,elbow[i],.32)),end=shoulder.map((n,i)=>lerp(n,elbow[i],.66));
                cloth('short',shoulder,mid,end,width,shirt);
            }else{
                const cuff=hand.map((n,i)=>lerp(n,elbow[i],.10));
                cloth(loose?'fleece':'cotton',shoulder,elbow,cuff,width,shirt);
            }
            modelHand(oval,elbow,hand,k,skin,['idle','walk','wave','dance'].includes(anim));
        }
        const carrying=anim==='pickup'?delivery?.elapsed>=.95:anim==='gym'?pose>.25:!lounge||pose>.68;
        if(carrying){
            drawActivityItem(gestureName,hands,add,oval,t,index);
            momentProps(gestureName,hands,add,oval,t,index,avatarHeights[look.stature]);
        }
        const hy=shoulderY+.219+breath*.58,hx=sway*.72+(anim==='hug'?.102*contact:0);
        const hz=.012+stoop*.76+(date?.038*pose+.054*lean:anim==='kiss'?.049*contact:0)+(asleep?.048*pose:0);
        const roll=weight*2+(walk?.033*Math.sin(t-.44):dance?.095*Math.sin(t):anim==='kiss'?(index?-.18:.18)*contact+(date?.087*Math.sin(t*.28):0):anim==='music'?.077*Math.sin(t):.019*Math.sin(t*.65+index));
        const pitch=nod+(m.climbing?-.28:m.stairs?-.09:0)+seated*(anim==='chat'?.13+.085*Math.sin(t*1.62):perched?0:anim==='movie'?-.04:anim==='novel'?.31:anim==='rest'?.26:anim==='eat'?.23-.17*mealLift(t):.12)+stoop*.75-(anim==='kiss'?.13*contact:0)+(anim==='reflect'?.17:anim==='heart'?.10:0)+.018*Math.sin(t*.78);
        let drawingHair=false;
        function head(shape,x,y,z,w,h,d,paint,ax=0,az=0,ay=0){
            x*=.622;y*=.677;z*=.68;w*=.622;h*=.677;d*=.68;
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
