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
