// Keep the roof sky independent of indoor lighting, just like the garden.
let skyBuffer=null,skyKey='',skyCount=0;
function drawAtticSky(theme){
    if(!isAttic()){
        if(skyBuffer){gl.deleteBuffer(skyBuffer);skyBuffer=null;skyKey=''}
        return;
    }
    const key=theme+state.decor?.nightSky;
    if(key!==skyKey){
        skyBuffer??=gl.createBuffer();
        verts=[];baked=false;
        atticSky(decor(),theme);
        skyCount=verts.length/6;
        gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
        verts=[];skyKey=key;
    }
    drawGeo(skyBuffer,skyCount,[1,1,1],theme);
}

// Register exact centres as we build each string. All bulbs share one draw call.
const atticBulbs=[];
let bloom=null,bloomDirty=true,bloomKey='',litBulbs=[];
const atticFixtures=[
    {key:'main',point:[.1,4.04,-.40],radius:.31,color:'#ffda96'},
    {key:'reading',point:[-3.68,2.50,-3.35],radius:.37,color:'#ffd08a'},
    {key:'desk',point:[3.29,1.48,-3.44],radius:.26,color:'#ffdc9a'},
    {key:'bedside',point:[-1.29,1.04,3.13],radius:.19,color:'#ffc779'},
    {key:'bedside',point:[-3.72,1.04,3.13],radius:.19,color:'#ffc779'}
];
function updateBloom(){
    const key=Object.keys(lightLabels).map(k=>+lightOn(k)).join('')+state.decor?.lanterns;
    if(key===bloomKey&&!bloomDirty)return;
    const glass={'Blush glass':'#ffb1bf','Moonstone':'#cddfff'}[state.decor?.lanterns];
    litBulbs=atticFixtures.filter(f=>lightOn(f.key)).map(f=>glass&&f.key==='bedside'?{...f,color:glass}:f);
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
function drawAtticGlows(){
    if(!isAttic()){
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
            (f.key==='desk'&&x>1.4&&z< -2.55)||(f.key==='bedside'&&x< -1.6&&z>1));
        warm+=(shade?.12:1)/ (1+(main?.34:1.55)*((x-a)**2+(y-b)**2+(z-c)**2));
    }
    if(lightOn('fairy'))warm+=.6/(1+2*((y-3.1)**2+Math.min((z+3.78)**2,x<0?(z-3.74)**2:80,z>0?(x+3.76)**2:80)));
    warm*=.39+.54*night;
    const sky=.95-.52*night;
    return [base[0]*(sky+warm),base[1]*(sky+warm*.72),base[2]*(sky+.17*night+warm*.46)];
}
