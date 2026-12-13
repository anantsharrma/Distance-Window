// Cross sections run from shoulder to wrist or hip to ankle. The garment
// stays in its own UV space as the skeleton bends, including the cargo pockets.
const trouserCuts={
    'Straight jeans':  [1,1.03,1,.95,.91,.89,.86,.85,.84,.83,.80],
    'Baggy denim':     [1,1.10,1.19,1.24,1.28,1.30,1.35,1.37,1.38,1.42,1.29],
    'Parachute cargos':[1,1.15,1.26,1.28,1.27,1.23,1.26,1.28,1.21,1.05,.74],
    'Balloon sweats':  [1,1.12,1.3,1.41,1.44,1.43,1.38,1.28,1.21,1.14,.66],
    'Wide pleats':     [1,1.04,1.11,1.18,1.24,1.31,1.38,1.44,1.48,1.5,1.54],
    'Slim trousers':   [1,.99,.94,.84,.73,.68,.73,.70,.59,.50,.44]
};
const armCuts={
    arm:[1,1,.96,.92,.79,.71,.79,.75,.62,.53,.48],
    cotton:[1,1,.98,.96,.9,.9,.95,.93,.89,.77,.62],
    fleece:[1,1.02,1.08,1.12,1.13,1.12,1.16,1.18,1.2,1.16,.69],
    short:[1,1,1,1,1,1,.98,.97,.97,.99,.97]
};
function makeClothing(revolve){
    for(const [name,widths] of Object.entries({...armCuts,...trouserCuts})){
        const leg=name in trouserCuts,full=['fleece','Baggy denim','Balloon sweats','Parachute cargos'].includes(name);
        const pleat=name==='Wide pleats',skin=name==='arm',short=name==='short';
        const ridge=(x,r)=>Math.exp(-((x/r)**2));
        revolve(name,(u,t)=>{
            const angle=(u-.5)*Math.PI*2,s=Math.sin(angle),c=Math.cos(angle);
            const n=Math.min(9,Math.floor(10*t)),v=t*10-n;
            let width=widths[n]+(widths[n+1]-widths[n])*v;
            // Gather the cloth in diagonal creases at elbows, knees and hems.
            if(!skin){
                const phase=angle*5+.72*Math.sin(7*t+angle);
                const bunch=ridge(t-.84,.105)+.6*ridge(t-.52,.079);
                const wrinkle=Math.sin(58*t+2.9*s+1.2*c)+.35*Math.sin(86*t-4*s);
                width*=1+(pleat?.051:full?.034:.018)*Math.cos(phase)+(full?.072:pleat?.009:.022)*bunch*wrinkle;
                if(pleat)width+=.085*ridge(s,.119);
                if(!leg&&!short)width*=1-.14*ridge(t-.941,.018);
                if(name==='Parachute cargos'){
                    const pocket=ridge((t-.348)**4,.00014)*ridge(c**4,.11);
                    width+=pocket*(.14+.108*ridge(t-.293,.024));
                }
            }
            // Round shoulders without a separate ball joint. Close both ends.
            const cap=leg?.11:short?.31:.146;
            if(leg)width*=.88+.12*Math.min(1,t*3.6);
            if(t<cap)width*=Math.sqrt(Math.max(.0001,1-(1-t/cap)**2));
            if(t>.98)width*=Math.max(.001,(1-t)*50);
            return [s*width,t,c*width*(leg?1.07:.95)];
        },leg?32:22,short?20:50);
    }
}

// UV details are part of the cloth. They follow bends and never float off a sleeve.
const threadGLSL=`
    varying vec2 material;
    float stitch(float x,float radius){return 1.-smoothstep(radius*.48,radius,abs(x));}
    vec3 textile(vec3 base, vec2 uv){
        float kind=floor(material.x+.5);
        float x=abs(uv.x-.5),y=uv.y;
        vec3 ivory=vec3(1.,.935,.813),ink=base*vec3(.61,.57,.62);
        if(kind>0.5 && kind<7.){
            float edge=x-.25;
            float line=stitch(edge,.006);
            float seam=stitch(abs(edge)-.011,.003);
            base=mix(base,ink,.46*line+.23*stitch(y-.957,.005));
            base+=vec3(.1)*seam;
            if(abs(kind-3.)<.1 && (uv.x-.5)*material.y>0. && abs(edge)<.091 && y>.246 && y<.443){
                base*=y<.303?1.17:.92;
                base=mix(base,ink,.7*stitch(y-.307,.009)+.46*stitch(y-.436,.006));
                if(abs(edge)<.009 && abs(y-.284)<.009)base=ivory*.74;
            }
            if(kind>2.5 && kind<4.5 && y>.932)base*=.78+.035*cos(uv.x*182.);
            if(abs(kind-5.)<.1)base+=.065*stitch(x,.006);
        }else if(kind>=10.){
            // Top styles follow the wardrobe order.
            float style=kind-10.;
            bool jacket=style==2.||style==3.||style>=5.;
            if(style==5.)base*=.96+.055*sin(uv.x*274.+1.4*sin(y*54.))+.03*sin(y*180.);
            if(style==3.)base*=.965+.024*cos(y*123.)+.017*sin(uv.x*387.);
            if(jacket){
                float opening=style==5.?.083:style==6.?.062:.038;
                opening+=.03*max(.0,.4-y)+.026*max(0.,y-.58);
                float edge=x-opening;
                if(edge<0.)base=style==3.?vec3(.24,.267,.20):ivory;
                if(abs(edge)<.009)base=style==2.?ivory:ink;
                if(style==6.&&edge>.0&&edge<.047*(1.-smoothstep(.18,.57,y)))base*=1.19;
                if(uv.x>.5&&abs(edge-.017)<.006&&y>.46&&y<.88&&abs(fract(y*8.)-.5)<.056)base=vec3(.87,.68,.40);
                if(y>.64&&y<.85&&edge>.022&&edge<.10)base*=y<.665?.69:1.086;
                if(style==3.&&uv.x>.559&&uv.x<.632&&y>.29&&y<.35)base=y>.32&&y<.333?ink:ivory;
            }else if(style==4.&&y>.55&&y<.85&&x<.078+(y-.55)*.17){
                base*=1.09;
                if(x>.07+(y-.55)*.17)base=ink;
            }else if(style==0.){
                vec2 h=vec2((uv.x-.575)*40.,(y-.342)*18.);
                h.y-=.46*sqrt(abs(h.x));
                if(dot(h,h)<.60)base=vec3(.98,.72,.40);
            }
            if(y>.898&&!jacket&&style!=1.)base*=.84+.035*cos(uv.x*254.);
            base*=1.-.23*stitch(y-.89,.009);
        }
        return base;
    }`;
