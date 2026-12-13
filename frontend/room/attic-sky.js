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
uniform float time,night,style,panorama;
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
    bool wide=panorama>.5;
    bool roof=!wide&&surface.z>0.;
    vec3 ray=normalize(surface-eye);
    // The living room pane faces west. Its long axis runs along -Z.
    if(wide)ray=vec3(-ray.z,ray.y,ray.x);
    // Far stars shift less than the nearer tree line as the viewer moves.
    vec2 local=roof?vec2((surface.x+2.175)/3.31,(surface.z-2.13)/3.4)
                   :vec2(surface.x,surface.y-2.02)/1.86;
    if(wide)local=vec2(-surface.z-1.03,surface.y-1.70)/2.58;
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
    const planes=isLiving()?pane([-3.975,.35,1.11],[-3.975,.35,-3.17],[-3.975,3.08,-3.17],[-3.975,3.08,1.11])
        :[...pane(roof(x1,z1),roof(x2,z1),roof(x2,z2),roof(x1,z2)),
        ...pane([-1.17,.85,-3.985],[1.17,.85,-3.985],[1.17,3.19,-3.985],[-1.17,3.19,-3.985])];
    gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(planes),gl.STATIC_DRAW);
    const uniforms=Object.fromEntries(['vp','field','eye','time','zenith','horizon','night','style','panorama']
        .map(name=>[name,gl.getUniformLocation(shader,name)]));
    return {shader,texture,uniforms,wide:isLiving(),count:planes.length/3,point:gl.getAttribLocation(shader,'point')};
}
let skyRenderer=null;
function renderSky(theme){
    if(skyRenderer&&skyRenderer.wide!==isLiving()){
        gl.deleteProgram(skyRenderer.shader);gl.deleteTexture(skyRenderer.texture);skyRenderer=null;
    }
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
    gl.uniform1f(u.panorama,isLiving()?1:0);
    gl.drawArrays(gl.TRIANGLES,0,skyRenderer.count);gl.disableVertexAttribArray(point);
}
