// World-space window projection and local lamp falloff, shared by scenery and characters.
const roomLightGLSL=`
uniform float dusk, curtainLight, attic, living, tv;
uniform vec4 zones,extra,strands;
uniform vec3 fairyTint;
float insideEdge(float value,float radius,float softness){
    return 1.-smoothstep(radius-softness,radius+softness,abs(value));
}
// Project furniture silhouettes onto the floor from each active fixture.
// A soft edge approximates the penumbra without rendering extra shadow maps.
float floorShadow(vec3 point,vec3 source,vec3 top,vec2 size){
    vec2 sampleAtTop=mix(point.xz,source.xz,top.y/source.y);
    vec2 d=abs(sampleAtTop-top.xz)-size;
    return 1.-smoothstep(-.09,.15,max(d.x,d.y));
}
float falloff(vec3 delta,float rate){
    return 1./(1.+rate*dot(delta,delta));
}
vec3 atticLight(vec3 p,vec3 sky){
    vec3 ceiling=vec3(.1,4.03,-.4), desk=vec3(3.29,1.48,-3.44);
    vec3 reading=vec3(-3.68,2.50,-3.35), bed=vec3(-3.34,1.04,2.35);
    vec3 table=vec3(2.63,.94,-3.18), trunk=vec3(0.,.74,-.55);
    float mainLight=zones.x*(.15+.86*falloff(p-ceiling,.36));
    float task=zones.y*(.95+.58*smoothstep(-.18,.52,desk.y-p.y))*falloff(p-desk,1.75);
    float bedside=zones.z*falloff(p-vec3(-3.34,1.04,3.57),2.1)+extra.x*falloff(p-vec3(-3.34,1.04,1.14),2.1);
    float lamp=zones.w*1.21*falloff(p-reading,1.05);
    float strand=strands.x*falloff(vec3(max(abs(p.x)-3.6,0.),p.y-min(3.28,4.68-.59*abs(p.x)),p.z+3.78),3.);
    strand+=strands.y*falloff(vec3(p.x-clamp(p.x,-3.83,-.52),p.y-4.70+.59*abs(p.x),p.z-3.74),3.);
    strand+=strands.z*falloff(vec3(p.x+3.76,p.y-2.65,p.z-clamp(p.z,.57,3.64)),3.);
    if(p.y<.11){
        float covered=floorShadow(p,ceiling,trunk,vec2(.86,.52));
        covered=max(covered,floorShadow(p,ceiling,table,vec2(1.06,.50)));
        covered=max(covered,floorShadow(p,ceiling,vec3(-2.46,.77,2.22),vec2(1.33,.92)));
        mainLight*=1.-.85*covered;
        task*=1.-.93*floorShadow(p,desk,table,vec2(1.06,.50));
        lamp*=1.-.87*floorShadow(p,reading,vec3(-2.65,1.,-2.81),vec2(1.17,.62));
        bedside*=1.-.86*floorShadow(p,bed,vec3(-2.46,.70,2.22),vec2(1.33,.92));
        strand*=1.-.7*floorShadow(p,vec3(0.,3.26,-3.78),trunk,vec2(.86,.52));
    }
    // Desk lamp casts a small pool behind the laptop and books.
    if(p.y>.925 && p.y<.968 && p.z< -2.66 && p.x>1.5){
        vec2 q=mix(p.xz,desk.xz,.34);
        task*=1.-.78*insideEdge(q.x-3.12,.36,.05)*insideEdge(q.y+3.11,.05,.04);
    }
    vec3 warm=vec3(1.,.72,.46);
    vec3 lit=mainLight*vec3(.95,.79,.62)+(task+lamp+bedside)*warm;
    return sky+mix(.39,.93,dusk)*(lit+.65*fairyTint*strand);
}
vec3 roomLight(vec3 p){
    if(attic>.5 && p.y>5.04-.59*abs(p.x)+.07)return vec3(1.);
    if((living<.5 && p.z < -4.15) || (attic>.5 && p.z>4.15))return vec3(1.);
    if(living>.5){
        vec3 ambient=mix(vec3(.85,.82,.80),vec3(.38,.33,.50),dusk);
        if(p.y>3.45 && p.z< -3.65 && p.x>2.){
            float lamp=falloff(p-vec3(3.65,4.31,-4.65),3.);
            return ambient+mix(.045,.26,dusk)*vec3(.88,.90,1.)+extra.z*lamp*mix(.28,.9,dusk)*vec3(1.,.66,.35);
        }
        float windows=falloff(p-vec3(-3.76,1.7,-1.),.17)*curtainLight;
        bool nook=living>1.5;
        float floorLamp=falloff(p-(nook?vec3(-3.26,1.56,3.36):vec3(-3.02,1.56,-3.32)),1.24);
        float sideLamp=falloff(p-(nook?vec3(-2.89,1.14,1.04):vec3(-2.62,1.14,.84)),1.9);
        float dining=falloff(p-(nook?vec3(.55,2.35,-3.34):vec3(6.46,2.35,2.19)),.87);
        vec3 work=p-(nook?vec3(-2.06,1.8,-6.65):vec3(6.04,1.8,-3.65));
        float kitchen=falloff(vec3(max(0.,abs(work.x)-1.6),work.y,work.z),1.1);
        float arch=falloff(p-(nook?vec3(-.85,2.66,-3.91):vec3(4.,2.65,2.35)),.55);
        float stairs=falloff(vec3(p.x-2.74,p.y-1.08+.53*p.z,max(0.,abs(p.z+1.08)-1.6)),1.7);
        float screen=falloff(p-(nook?vec3(2.04,1.56,-.82):vec3(-.74,1.56,-3.51)),.71);
        vec3 pendant=nook?vec3(.55,2.35,-3.34):vec3(6.46,2.35,2.19);
        vec3 couch=nook?vec3(-2.81,.83,-.82):vec3(-.74,.83,.74);
        vec2 halfCouch=nook?vec2(.56,1.39):vec2(1.39,.56);
        vec3 ceiling=vec3(0.,3.10,.41);
        float mainLight=zones.x*(.11+.67*falloff(p-ceiling,.24));
        float cabinet=falloff(p-vec3(nook?.64:.38,1.35,3.69),1.92);
        float garland=falloff(vec3(max(abs(p.x+(nook?.22:.48))-1.1,0.),p.y-2.08,p.z-3.50),2.35);
        float stars=falloff(nook?vec3(p.x-1.96,p.y-2.66,max(abs(p.z+.82)-1.62,0.)):
            vec3(max(abs(p.x+.74)-1.62,0.),p.y-2.66,p.z+3.43),2.2);
        float treads=falloff(vec3(p.x-2.69,p.y-.46+.59*p.z,max(0.,abs(p.z+1.08)-1.6)),4.);
        if(p.y<.11){
            dining*=1.-.89*floorShadow(p,pendant,vec3(pendant.x,.94,pendant.z),vec2(.63,.66));
            mainLight*=1.-.79*floorShadow(p,ceiling,couch,halfCouch);
            sideLamp*=1.-.86*floorShadow(p,nook?vec3(-2.89,1.14,1.04):vec3(-2.62,1.14,.84),couch,halfCouch);
            kitchen*=1.-.86*floorShadow(p,p-work,vec3(p.x-work.x,.99,p.z-work.z+.09),vec2(1.67,.44));
        }
        float glow=mainLight+zones.y*1.25*dining+zones.z*1.32*sideLamp+zones.w*1.42*floorLamp
                  +extra.x*.95*kitchen+extra.y*1.16*cabinet+extra.z*.72*treads;
        vec3 chain=fairyTint*(.65*strands.x*stars+.72*strands.y*arch+.57*strands.z*garland+.68*strands.w*stairs);
        return ambient+windows*vec3(.23,.29,.47)+tv*screen*vec3(.50,.32,.84)
            +(glow*vec3(1.,.71,.43)+chain)*mix(.44,1.,dusk);
    }
    float fromGlass=max(0.,p.z+3.95);
    vec2 glass=vec2(p.x-.25*fromGlass,p.y+.49*fromGlass);
    float pane=insideEdge(glass.x,1.54,.16)*insideEdge(glass.y-1.91,.88,.14);
    if(attic>.5)pane=1.-smoothstep(.81,1.04,length(glass-vec2(0.,2.02)));
    pane*=mix(.32,1.,smoothstep(.025,.095,abs(glass.x)));
    pane*=mix(.32,1.,smoothstep(.025,.095,abs(glass.y-1.91)));
    float windowFill=1./(1.+.075*dot(p-vec3(0.,2.1,-3.8),p-vec3(0.,2.1,-3.8)));
    vec3 windowColor=mix(vec3(.56,.43,.26),vec3(.42,.38,.87),dusk);
    vec3 ambient=mix(vec3(.86,.88,.89),vec3(.34,.35,.53),dusk);
    vec3 light=ambient+windowColor*curtainLight*(.46*windowFill+.77*pane);
    if(attic>.5){
        vec3 sky=light+vec3(.065,.045,.04);
        sky+=vec3(.11,.14,.21)*falloff(p-vec3(-2.35,2.5,2.1),.32);
        return atticLight(p,sky);
    }
    vec3 nightstand=vec3(-1.26,1.24,3.10),reading=vec3(-3.68,2.50,-3.35);
    vec3 desk=vec3(3.29,1.48,-3.44),pendant=vec3(.1,2.96,-.4);
    vec3 bed=vec3(-2.64,.76,2.25),table=vec3(2.63,.94,-3.18);
    float over=zones.x*(.11+.77*falloff(p-pendant,.28));
    float task=zones.y*1.28*falloff(p-desk,1.6);
    float pillow=zones.z*1.25*falloff(p-nightstand,1.6);
    float floorLamp=zones.w*1.28*falloff(p-reading,1.13);
    float ladder=extra.x*.88*falloff(p-vec3(2.27,2.65,3.76),1.64);
    float fairy=strands.x*.69*falloff(vec3(0.,p.y-3.16,p.z+3.78),2.9);
    if(p.y<.11){
        over*=1.-.82*max(floorShadow(p,pendant,bed,vec2(.86,1.29)),floorShadow(p,pendant,table,vec2(1.06,.5)));
        task*=1.-.91*floorShadow(p,desk,table,vec2(1.06,.5));
        pillow*=1.-.84*floorShadow(p,nightstand,bed,vec2(.86,1.29));
        floorLamp*=1.-.88*floorShadow(p,reading,vec3(-2.65,.93,-2.82),vec2(1.08,.59));
    }
    return light+mix(.39,.94,dusk)*((over+task+pillow+floorLamp+ladder)*vec3(1.,.72,.46)+fairy*fairyTint);
}
`;
function duskAmount(theme){return theme==='Night'?1:theme==='Evening'?.48:theme==='Morning'?.10:0}
const roomLightLocations=new WeakMap();
function bindRoomLights(program,theme,context=gl){const gl=context;
    if(!roomLightLocations.has(program))roomLightLocations.set(program,{
        living:gl.getUniformLocation(program,'living'),tv:gl.getUniformLocation(program,'tv'),
        extra:gl.getUniformLocation(program,'extra'),strands:gl.getUniformLocation(program,'strands'),
        zones:gl.getUniformLocation(program,'zones'),fairyTint:gl.getUniformLocation(program,'fairyTint'),
        attic:gl.getUniformLocation(program,'attic'),curtainLight:gl.getUniformLocation(program,'curtainLight'),dusk:gl.getUniformLocation(program,'dusk')
    });
    const locations=roomLightLocations.get(program);
    const position=state.decor?.curtainPosition;
    gl.uniform1f(locations.curtainLight,position==='Closed'?.14:position==='Half open'?.62:1);
    const on=k=>+lightOn(k);
    gl.uniform4f(locations.zones,on('main'),on(isLiving()?'dining':'desk'),on(isLiving()?'sofa':'bedside'),on('reading'));
    gl.uniform4f(locations.extra,on(isLiving()?'kitchen':isAttic()?'lantern':'ladder'),on('gallery'),on('steps'),0);
    gl.uniform4f(locations.strands,on('fairy'),on(isLiving()?'arch':'roof'),on(isLiving()?'garland':'shelf'),on('stairs'));
    const tint=state.decor?.fairyLights==='Lavender'?[.81,.60,1]:
        state.decor?.fairyLights==='Peach and mint'?[.96,.84,.72]:[1,.70,.38];
    gl.uniform3fv(locations.fairyTint,tint);
    gl.uniform1f(locations.living,windowNook()?2:isLiving()?1:0);
    gl.uniform1f(locations.tv,televisionProgram()==='Off'?0:1);
    gl.uniform1f(locations.attic,isAttic()?1:0);
    gl.uniform1f(locations.dusk,duskAmount(theme));

}
function roomProgram(){
    return program(
        'attribute vec3 p;attribute vec3 c;uniform mat4 vp;varying vec3 col,worldPos;void main(){gl_Position=vp*vec4(p,1.);col=c;worldPos=p;}',
        'precision mediump float;varying vec3 col,worldPos;uniform vec3 light;'+roomLightGLSL+
        'void main(){gl_FragColor=vec4(col*light*roomLight(worldPos),1.);}'
    );
}
