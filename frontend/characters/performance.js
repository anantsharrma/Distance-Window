// Three control points describe the centreline of a sleeve or a trouser leg.
// The curves share a tangent at the joint, so no gap opens when it bends.
const garmentGLSL=`
    attribute vec3 cut;
    vec3 joint(float u){
        vec3 mid=radii*2.-.5*(center+angles);
        return mix(mix(center,mid,u),mix(mid,angles,u),u);
    }
    void tailor(out vec3 pos,out vec3 norm){
        float u=point.y;
        vec3 axis=normalize(joint(u+.003)-joint(u-.003));
        vec3 side=normalize(cross(axis,abs(axis.z)>.91?vec3(0.,1.,0.):vec3(0.,0.,1.)));
        vec3 other=cross(side,axis);
        vec3 ray=side*point.x+other*point.z;
        float endCap=smoothstep(.88,1.,u),topCap=1.-smoothstep(.0,.16,u);
        float width=mix(cut.x,cut.y,smoothstep(.0,.95,u));
        width*=1.-.045*sin(u*6.28+4.)-.016*cos(u*28.);
        if(cut.z>.5)width*=1.+.12*sin(u*3.14)-.12*endCap;
        pos=joint(u)+ray*width*(1.-.45*topCap-.24*endCap)+axis*(endCap*.01-topCap*.64*width);
        norm=normalize(ray+axis*(endCap*.48-topCap*.93));
    }`;

// The planted foot moves backwards at walking speed. The other foot lifts,
// swings through and lowers before the next weight transfer.
function stridePose(t,k,pace){
    const u=((t/(2*Math.PI)+(k>0?0:.5))%1+1)%1;
    const swing=u>=.5,progress=swing?2*u-1:2*u;
    const reach=clamp(.156*pace/.72,.143,.225);
    return {forward:reach*(swing?2*ease(progress)-1:1-2*progress),
        lift:swing?.084*Math.sin(progress*Math.PI)**1.5:0,
        toe:swing?.32*Math.sin(2*progress*Math.PI):-.084*Math.cos(progress*Math.PI)};
}
function acting(anim,t,index,pose){
    const pulse=Math.sin(t*.74+index),bob=Math.sin(t*1.5);
    const nod=Math.sin(t*.92+.5),beat=Math.sin(t*1.42),slow=Math.sin(t*.42);
    const moves={
        idle:[.04*slow,.025*nod,.003*pulse],walk:[.024*Math.sin(t),.012*Math.cos(2*t),0],
        dance:[.19*nod,.079*beat,.012*bob],wave:[.115*nod,-.046*beat,.004*pulse],
        hug:[-.13,.054*pulse,.007*slow],kiss:[.02*slow,.018*nod,.002*slow],
        hold:[(index?-1:1)*(.24+.19*slow),.036*pulse,.006*slow],
        stir:[.11+.17*slow,.19+.06*beat,.008*beat],roll:[-.12+.14*slow,.21+.04*bob,.01*nod],
        chat:[-.32+.15*slow,.087*bob,.005*pulse],movie:[.092*slow,.031*nod,.004*beat],
        eat:[.09*nod,.042*bob,.009*mealLift(t)],rest:[.064*slow,.043*pulse,.006*slow],
        novel:[.13*slow,.031*pulse,.003*slow],type:[.079*slow,.059*nod,.005*nod],
        read:[.14*slow,.04*nod,.004*slow],write:[.09*nod,.042*beat,.006*pulse],
        sleep:[.06*slow,.025*slow,.006*slow],cuddle:[.026*slow,.029*slow,.006*slow],
        gym:[.114*pulse,.096*beat,.014*beat],music:[.187*slow,.105*beat,.016*beat],
        reflect:[.164*slow,-.072*nod,.006*slow],heart:[.11*slow,.055*nod,.008*pulse],
        pickup:[.07*slow,.22,.004*nod],sit:[.22*(index?-1:1)*slow,.049*nod,.004*slow]
    };
    return (moves[anim]||moves.idle).map(v=>v*(anim==='walk'?1:pose));
}
