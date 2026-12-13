// Hair follows the head, with a delayed sway on loose ends. Coordinates are local to the face.
function styleHair(head,style,hair,ribbon,t,walk,asleep){
    const shine=mix(hair,'#ffcfab',.107),soft=mix(hair,'#e6ab94',.056),dark=mix(hair,'#20182a',.21);
    const flow=(walk?.105:.039)*Math.sin(t-.63);
    const long=['Long','Blunt bob','Waves','Layered'].includes(style);
    const tied=['Ponytail','Bun','Loose bun'].includes(style);
    const swept=style==='Quiff'||style==='Short',messy=style==='Tousled';
    head('hairCap',0,.016,-.012,.193,.209,.19,hair);
    // Back and side panels cover the hairline from every angle.
    for(let j=-4;j<=4;j++){
        const a=j*.349,s=Math.sin(a),c=Math.cos(a);
        const length=long?(style==='Blunt bob'?.172:style==='Layered'?.148:.237):.106;
        const wave=style==='Waves'?.023*Math.sin(j*5):0;
        head(long?style==='Blunt bob'?'tress':'cascade':'tuft',.157*s,.126-length,-.134*c-.023+wave,.057,length+.009*Math.cos(5*j),.054,
            j%3===0?soft:hair,asleep?-.16:.045+flow*.45,flow*.29+s*.075,-a);
        if(style==='Waves')head('sweep',.17*s,-.215,-.119*c-.024,.049,.154,.058,
            j%2?soft:hair,-.22+flow,s*.21+flow,-a);
    }
    if(swept||tied||(long&&style!=='Blunt bob')){
        const quiff=style==='Quiff';
        for(const k of [-1,1]){
            const reach=k===1&&swept?.133:.096;
            for(let j=0;j<4;j++){
                head('tuft',k*(.088+.012*j)-(swept?.022:0),.149-j*.012+(quiff?.025:0),
                    .104-j*.022,.054,reach+.006*j,.052,j===0?soft:j===2?dark:hair,
                    -.13,k*(.89-j*.11)+(swept?.15:0)+flow*.29,-k*.18);
            }
            if(long||tied){
                head('sweep',k*.155,.045,.077,.03,.117,.032,soft,.09,k*.20+flow*.35,k*.38);
                head('lock',k*.164,-.069,.074,.014,.083,.015,shine,.17,-k*.25+flow,k*.25);
            }
        }
        if(swept)for(let j=0;j<5;j++){
            head('tuft',.014+j*.016,.168+j*.007+(quiff?.021:0),.11-j*.021,
                .057,.134-j*.005,.050,j===2?shine:soft,-.21,1.05+j*.07+flow*.23,-.08);
        }
    }else if(style==='Blunt bob'){
        for(let i=-5;i<=5;i++){
            const a=i*.189;
            head('tuft',.172*Math.sin(a),.113,.158*Math.cos(a),.028,.072+.006*Math.sin(i*3),.023,
                i%3===0?soft:hair,-.31,.075+flow*.14,a);
        }
    }else{
        const curly=style==='Curly';
        for(let j=0;j<16;j++){
            const a=j*Math.PI/8,dx=Math.sin(a),dz=Math.cos(a);
            head(curly?'round':'tuft',dx*.148,.131+.023*Math.sin(j*7),dz*.137,
                .065,curly?.068:.11,.059,j%3?hair:soft,-.48*dz,.46*dx+flow,a);
            if(messy)head('tuft',dx*.131,.123+.052*Math.cos(j*4),dz*.131,
                .033,.099,.041,j%2?soft:hair,-.71*dz,1.48*dx+flow,a);
        }
        for(let i=-2;i<=2;i++)head('sweep',i*.049,.123+.022*Math.cos(i*3),.153-.01*i*i,
            .044,.089,.033,i===-1?soft:hair,-.17,-.42+flow+i*.26,.15*i);
    }
    if(long||tied)for(const k of [-1,1]){
        // A narrow curl by the ear and a few wisps along the part.
        head('cascade',.162*k,-.055,.042,.018,.108,.026,soft,.12,-.14*k+flow,k*.22);
        for(let j=0;j<3;j++)head('tuft',k*(.082+.01*j),.156+j*.006,.097-.012*j,.016,.116,.019,
            j===1?shine:soft,-.33,k*.89+flow*.17,-.064);
    }
    if(tied){
        const loose=style==='Loose bun',y=loose?.217:.164;
        head('round',0,y-.022,-.119,.078,.052,.058,ribbon);
        if(style==='Ponytail'){
            head('tress',0,.003,-.188,.075,.205,.073,hair,-.20+flow,flow*1.9);
            head('lock',.01,-.115,-.22,.049,.17,.048,soft,.19+flow,flow);
        }else{
            head('round',.01,y,-.074,.104,.091,.098,hair);
            for(let j=0;j<7;j++){
                const a=j*2*Math.PI/7;
                head('round',.01+.064*Math.cos(a),y+.061*Math.sin(a),-.061,.061,.034,.089,j%2?soft:hair,.17,a+1.78);
            }
            if(loose)for(const k of [-1,1])head('sweep',k*.082,y+.02,-.12,.018,.085,.017,shine,-.3,k*.8+flow);
        }
    }
}
function dressTop(add,oval,look,b,shirt,trim,sway,hem,shoulder,fore,tilt,breath,seated){
    const style=look.outfit,tee=style==='Fitted tee',coat=style==='Cloud cardigan'||style==='Weekend suit';
    const hoodie=style==='Hoodie'||style==='Flight jacket',zip=style==='Flight jacket'||style==='Academy jacket';
    const panel=coat||zip,accent=mix(shirt,'#fff2d7',.49),dark=mix(shirt,'#342439',.26);
    const inner=style==='Flight jacket'?'#50574a':coat?'#fff0db':accent;
    const oversize=style==='Cloud cardigan'||hoodie,wide=oversize?1.09:1.025;
    const y=hem+.164+breath*.52;
    const depth=look.build==='Fat'?.168:look.build==='Voluptuous'?.14:.123;
    const bottom=hem-.04-(coat?.045:0)*(1-seated);
    add((tee?'':'knit')+bodyMesh(look),sway,(shoulder+.056+bottom)/2,fore,wide,(shoulder+.056-bottom)/2,wide,shirt,tilt,sway*.73);
    if(!tee&&!coat)add('band',sway,bottom+.012,fore-.017*tilt,Math.max(b.hip,b.chest*.92)*wide,.023,depth*.95*wide,dark,tilt,sway*.73);
    add('band',sway,shoulder+.046,fore,.082,.021,.076,hoodie?inner:trim,tilt);
    if(hoodie){
        oval(sway,shoulder+.032,fore-.092,.154,.081,.107,inner,-.26);
        for(const k of [-1,1])oval(sway+k*.085,shoulder+.043,fore+.002,.062,.046,.119,inner,-.26,k*.27);
    }
    if(panel){
        const width=coat?.072:.045;
        add('insert',sway,y-.012,fore+depth*wide-.011,width*1.12,.189,.025,inner,tilt,sway*.73);
        for(const k of [-1,1]){
            add('tress',sway+k*width,y-.014,fore+depth*wide-.004,.014,.191,.016,style==='Academy jacket'?accent:dark,tilt,sway*.73);
            if(!hoodie)add('tuft',sway+k*(width+.008),shoulder-.042,fore+depth*wide,.037,.107,.021,trim,tilt,k*.34);
            if(hoodie)oval(sway+k*.055,shoulder+.013,fore+.071,.048,.033,.078,inner,-.13,k*.34);
            add('page',sway+k*(width+.045),y-.101,fore+depth*.85,.037,.04,.014,trim,tilt,-k*.12);
        }
        if(coat)for(let j=0;j<3;j++)oval(sway+width,y-.03-j*.053,fore+depth*wide+.015,.009,.009,.006,'#b68a5e');
    }else if(hoodie){
        add('page',sway,y-.101,fore+depth,.091,.054,.013,trim,tilt);
        for(const k of [-1,1])oval(sway+k*.076,y-.083,fore+depth+.01,.007,.041,.008,dark,tilt,k*.55);
    }else if(!tee){
        // Rib-knit yoke and a little embroidered heart.
        add('heart',sway+.072,y+.063,fore+depth*wide,.020,.019,.009,'#f6c982',tilt,-.16,.31);
    }
    if(style==='Flight jacket'){
        add('page',sway+.119,y+.068,fore+.107,.041,.021,.009,'#e2b88a',tilt,-.07,.45);
        for(let j=0;j<2;j++)oval(sway+.117,y+.064+j*.009,fore+.119,.023,.002,.004,dark,0,0,.45);
    }
    if(style==='Cloud cardigan')for(const k of [-1,1])for(let j=0;j<4;j++)
        add('band',sway+k*(.078+.013*j),y+.016,fore+depth*wide-.008-j*.006,.003,.104,.004,trim,tilt,k*.014);
    if(hoodie)for(const k of [-1,1]){
        add('band',sway+k*.029,shoulder-.018,fore+depth*wide+.019,.004,.066,.004,'#f2dec3',tilt,k*.09);
        oval(sway+k*.035,shoulder-.082,fore+depth*wide+.02,.006,.012,.006,'#bd965f');
    }
}
