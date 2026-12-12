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
let bloom=null,bloomDirty=true;
function atticBulb(x,y,z,color){
    ellipsoid(x,y,z,.033,.047,.033,shadeColor(color,.68),8,5);
    atticBulbs.push({point:[x,y,z],color});
    bloomDirty=true;
}
function createBloom(){
    const shader=program(`
        attribute vec3 center, tint;
        uniform mat4 vp;
        uniform vec3 eye;
        uniform float scale;
        varying vec3 color;
        void main(){
            vec3 p=center+.055*normalize(eye-center);
            gl_Position=vp*vec4(p,1.);
            gl_PointSize=clamp(scale/max(.1,gl_Position.w),2.,192.);
            color=tint;
        }`,`
        precision mediump float;
        varying vec3 color;
        void main(){
            vec2 uv=gl_PointCoord*2.-1.;
            float d=dot(uv,uv);
            float halo=.53*exp(-5.*d)+.95*exp(-54.*d);
            gl_FragColor=vec4(color*halo,1.);
        }`);
    return {shader,buffer:gl.createBuffer(),center:gl.getAttribLocation(shader,'center'),
        tint:gl.getAttribLocation(shader,'tint'),vp:gl.getUniformLocation(shader,'vp'),
        eye:gl.getUniformLocation(shader,'eye'),scale:gl.getUniformLocation(shader,'scale')};
}
function drawAtticGlows(){
    if(!isAttic()||!state.lamp||!atticBulbs.length)return;
    const scale=canvas.height*Math.hypot(vp[1],vp[5],vp[9])*.23;
    if(soft){
        ctx2.save();ctx2.globalCompositeOperation='lighter';
        for(const {point,color} of atticBulbs){
            const p=projectRaw(point);if(!p)continue;
            const r=Math.min(96,scale*.5/p.w);
            const g=ctx2.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
            g.addColorStop(0,color);g.addColorStop(.2,color+'88');g.addColorStop(1,color+'00');
            ctx2.fillStyle=g;ctx2.fillRect(p.x-r,p.y-r,r*2,r*2);
        }
        ctx2.restore();return;
    }
    bloom??=createBloom();
    gl.useProgram(bloom.shader);
    gl.bindBuffer(gl.ARRAY_BUFFER,bloom.buffer);
    if(bloomDirty){
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(atticBulbs.flatMap(b=>[...b.point,...rgb(b.color)])),gl.STATIC_DRAW);
        bloomDirty=false;
    }
    for(const [loc,offset] of [[bloom.center,0],[bloom.tint,12]]){
        gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,offset);
    }
    gl.uniformMatrix4fv(bloom.vp,false,vp);
    gl.uniform3fv(bloom.eye,cam);gl.uniform1f(bloom.scale,scale);
    gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    gl.drawArrays(gl.POINTS,0,atticBulbs.length);
    gl.disable(gl.BLEND);gl.depthMask(true);
}
