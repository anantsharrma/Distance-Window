// World-space window projection and local lamp falloff, shared by scenery and characters.
const roomLightGLSL=`
uniform float dusk, lamps, curtainLight, attic;
float insideEdge(float value,float radius,float softness){
    return 1.-smoothstep(radius-softness,radius+softness,abs(value));
}
vec3 roomLight(vec3 p){
    if(attic>.5 && p.y>5.04-.59*abs(p.x)+.07)return vec3(1.43,1.46,1.59);
    if(p.z < -4.15 || (attic>.5 && p.z>4.15))return vec3(1.);
    float fromGlass=max(0.,p.z+3.95);
    vec2 glass=vec2(p.x-.25*fromGlass,p.y+.49*fromGlass);
    float pane=insideEdge(glass.x,1.54,.16)*insideEdge(glass.y-1.91,.88,.14);
    pane*=mix(.32,1.,smoothstep(.025,.095,abs(glass.x)));
    pane*=mix(.32,1.,smoothstep(.025,.095,abs(glass.y-1.91)));
    float windowFill=1./(1.+.075*dot(p-vec3(0.,2.1,-3.8),p-vec3(0.,2.1,-3.8)));
    vec3 windowColor=mix(vec3(.56,.43,.26),vec3(.42,.38,.87),dusk);
    vec3 ambient=mix(vec3(.86,.88,.89),vec3(.34,.35,.53),dusk);
    vec3 light=ambient+windowColor*curtainLight*(.46*windowFill+.77*pane);
    vec3 a=p-vec3(-1.33,1.28,3.04), b=p-vec3(-3.67,2.39,-3.30);
    vec3 c=p-vec3(3.30,1.45,-3.40), d=p-vec3(.10,2.82,-.40);
    float glow=1./(.85+1.5*dot(a,a))+1./(.95+1.1*dot(b,b))
               +.80/(.8+1.5*dot(c,c))+.66/(1.2+.8*dot(d,d));
    if(attic>.5){
        vec3 bedside=p-vec3(-2.48,1.4,3.15);
        light+=vec3(.15,.095,.055)+vec3(.07,.10,.15)*dusk;
        return light+lamps*(glow*.57+.87/(1.+.80*dot(bedside,bedside)))*vec3(.74,.58,.43);
    }
    return light+lamps*glow*vec3(.89,.49,.20);
}
`;
function duskAmount(theme){return theme==='Night'?1:theme==='Evening'?.48:theme==='Morning'?.10:0}
const roomLightLocations=new WeakMap();
function bindRoomLights(program,theme,context=gl){const gl=context;
    if(!roomLightLocations.has(program))roomLightLocations.set(program,{
        attic:gl.getUniformLocation(program,'attic'),curtainLight:gl.getUniformLocation(program,'curtainLight'),dusk:gl.getUniformLocation(program,'dusk'),lamps:gl.getUniformLocation(program,'lamps')
    });
    const locations=roomLightLocations.get(program);
    const position=state.decor?.curtainPosition;
    gl.uniform1f(locations.curtainLight,position==='Closed'?.14:position==='Half open'?.62:1);
    gl.uniform1f(locations.attic,isAttic()?1:0);
    gl.uniform1f(locations.dusk,duskAmount(theme));
    gl.uniform1f(locations.lamps,state.lamp?1:0);
}
function roomProgram(){
    return program(
        'attribute vec3 p;attribute vec3 c;uniform mat4 vp;varying vec3 col,worldPos;void main(){gl_Position=vp*vec4(p,1.);col=c;worldPos=p;}',
        'precision mediump float;varying vec3 col,worldPos;uniform vec3 light;'+roomLightGLSL+
        'void main(){gl_FragColor=vec4(col*light*roomLight(worldPos),1.);}'
    );
}
