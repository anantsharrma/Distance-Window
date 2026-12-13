// Keep the roof sky independent of indoor lighting, just like the garden.
let skyBuffer=null;
function drawMountainSky(theme){
    if(!isAttic()&&!isLiving()){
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
    {key:'lantern',point:[-3.34,1.04,1.14],radius:.19,color:'#ffc779'}
];
const bedroomFixtures=[
    {key:'main',point:[.1,2.96,-.4],radius:.49,color:'#ffda96'},
    atticFixtures[1],atticFixtures[2],
    {key:'bedside',point:[-1.26,1.24,3.10],radius:.17,color:'#ffbd8a'},
    {key:'ladder',point:[2.27,2.65,3.76],radius:.14,color:'#ffdb95'}
];
function roomFixtures(){return isLiving()?livingPlan().fixtures:isAttic()?atticFixtures:bedroomFixtures}
function updateBloom(){
    const key=Object.keys(lightLabels()).map(k=>+lightOn(k)).join('')+state.decor?.lanterns;
    if(key===bloomKey&&!bloomDirty)return;
    const glass={'Blush glass':'#ffb1bf','Moonstone':'#cddfff'}[state.decor?.lanterns];
    litBulbs=roomFixtures().filter(f=>lightOn(f.key)).map(f=>glass&&(f.key==='bedside'||f.key==='lantern')?{...f,color:glass}:f);
    for(const bulb of atticBulbs)if(lightOn(bulb.key))litBulbs.push(bulb);
    bloomKey=key;bloomDirty=false;
    if(!litBulbs.length||soft)return;
    bloom??=createBloom();
    gl.bindBuffer(gl.ARRAY_BUFFER,bloom.buffer);
    const data=litBulbs.flatMap(b=>[...b.point,...rgb(b.color),b.radius||.055]);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
}
function atticBulb(x,y,z,color,key='fairy'){
    ellipsoid(x,y,z,.033,.047,.033,shadeColor(color,.68),8,5);
    atticBulbs.push({point:[x,y,z],color,key});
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
function canvasRoomLight([x,y,z],base,theme){
    if(!isLiving()&&z< -4.15)return base;
    const night=duskAmount(theme);
    if(isLiving()&&y>3.45&&z< -3.65&&x>2){
        const glow=lightOn('steps')?(.28+.62*night)/(1+3*((x-3.65)**2+(y-4.31)**2+(z+4.65)**2)):0;
        return [base[0]*(.89-.28*night+glow),base[1]*(.86-.29*night+.66*glow),base[2]*(.845-.085*night+.35*glow)];
    }
    let warm=0;
    for(const f of roomFixtures()){
        if(!lightOn(f.key))continue;
        const [a,b,c]=f.point;
        const main=f.key==='main';
        const shade=y<.11&&((main&&Math.abs(x)<1.05&&Math.abs(z+.55)<.65)||
            (f.key==='desk'&&x>1.4&&z< -2.55)||(f.key==='bedside'&&x< -1.1&&z>1.28&&z<3.16));
        warm+=(shade?.12:1)/ (1+(main?.34:1.55)*((x-a)**2+(y-b)**2+(z-c)**2));
    }
    for(let i=0;i<atticBulbs.length;i+=4){
        const b=atticBulbs[i];if(!lightOn(b.key))continue;
        const [u,v,w]=b.point;
        warm+=.27/(1+3*((x-u)**2+(y-v)**2+(z-w)**2));
    }
    warm*=.39+.54*night;
    const sky=.95-.52*night;
    return [base[0]*(sky+warm),base[1]*(sky+warm*.72),base[2]*(sky+.17*night+warm*.46)];
}
