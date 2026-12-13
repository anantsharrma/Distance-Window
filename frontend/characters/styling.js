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
    // Loose, tapered locks break up the silhouette and sweep across the hairline.
    if(messy||style==='Curly'){
        for(let j=0;j<17;j++){
            const a=j*2.4;
            head('wisp',.15*Math.sin(a),.139+.042*Math.cos(5*a),.146*Math.cos(a),
                .017,.089+.02*Math.cos(a*3),.020,j%3?soft:hair,-.49*Math.cos(a),.89*Math.sin(a)+flow,a);
        }
        for(let i=-3;i<=3;i++){
            const a=i*.26;
            head('wisp',.172*Math.sin(a),.104+.025*Math.sin(i*4),.187*Math.cos(a),
                 .019,.093,.019,i%2?hair:soft,-.205,.56*Math.sin(i+.4)+flow,a);
        }
    }else if(swept){
        for(let j=0;j<7;j++)head('wisp',.022+.008*j,.134+.014*j,.15-.012*j,
            .016,.113,.017,j%2?soft:hair,-.23,1.22+.076*j+flow*.24,-.24);
    }
    if(long||tied){
        for(const k of [-1,1]){
            if(style!=='Blunt bob'){
                for(let j=0;j<4;j++)head('wisp',k*(.092+.012*j),.132-j*.016,.152-.01*j,
                    .018,.12,.015,j===0?soft:hair,-.22,k*(.91-.103*j)+flow*.12,-k*.37);
            }
            const fall=long&&style!=='Blunt bob'?.226:.149;
            head('wisp',k*.181,-.012,.048,.015,fall,.016,soft,-.1,-k*.09+flow,k*.26);
            head('wisp',k*.159,-.015,.092,.007,.113,.008,shine,-.16,k*.17+flow,k*.33);
            if(style==='Loose bun')for(let j=0;j<3;j++)
                head('wisp',k*(.085+.015*j),.237-j*.019,-.042,.008,.074,.012,soft,.15,k*(.86+j*.26)+flow);
        }
    }
    if(tied){
        const loose=style==='Loose bun',y=loose?.244:.185;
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
function dressTop(add,oval,look,shirt,sway,hem,shoulder,fore,tilt,seated){
    const style=look.outfit,tee=style==='Fitted tee',coat=style==='Cloud cardigan'||style==='Weekend suit';
    const hoodie=style==='Hoodie'||style==='Flight jacket';
    const wide=tee?.828:hoodie||style==='Cloud cardigan'?.956:.884;
    const y0=hem-(tee?.026:coat?.081:.064)*(1-.87*seated),y1=shoulder+.048;
    const dark=mix(shirt,'#271b2d',.32),lining=style==='Flight jacket'?'#494f41':dark;
    add((tee?'':'knit')+bodyMesh(look),sway,(y0+y1)/2,fore,wide,(y1-y0)/2,wide,shirt,tilt,sway*.75,0,[-1,10+wardrobe.indexOf(style),0]);
    add('band',sway,y1-.005,fore+.011,.059,.012,.059,hoodie?lining:dark,tilt);
    if(hoodie){
        oval(sway,shoulder+.015,fore-.083,.131,.068,.077,lining,-.39);
        add('cowl',sway,shoulder+.042,fore,.119,.068,.112,lining);
        for(const k of [-1,1]){
            const z=fore+(look.build==='Fat'?.163:.118);
            add('tress',sway+k*.031,shoulder-.039,z,.0035,.064,.004,'#f1d9ad',-.21,k*.096);
            oval(sway+k*.037,shoulder-.101,z+.014,.005,.012,.005,'#bc8148');
        }
    }
}
function sneaker(add,oval,ankle,sole,k,shoe,toe){
    const [x,,z]=ankle;
    // The toe box and laces pivot around the same heel as the sole.
    function part(shape,y,d,w,h,l,paint,roll=0){
        add(shape,x,sole+y*Math.cos(toe)-d*Math.sin(toe),z+y*Math.sin(toe)+d*Math.cos(toe),
            w,h,l,paint,toe,roll);
    }
    const rim='#fff0d9',dark=mix(shoe,'#503746',.49);
    part('rubber',.011,.038,.053,.014,.101,rim);
    part('rubber',.018,.038,.0535,.003,.1,dark);
    part('trainer',.063,.038,.051,.043,.098,shoe);
    part('band',.098,0,.04,.013,.051,dark);
    part('round',.041,.107,.045,.013,.029,rim);
    for(let j=0;j<4;j++)part('round',.093-j*.009,.046+j*.013,.028,.0035,.005,rim,k*(j%2?.14:-.14));
    for(const side of [-1,1])oval(x+side*.047,sole+.053,z+.018,.004,.012,.031,rim,0,0,side*.18);
}

function modelHand(oval,elbow,hand,k,skin,relaxed){
    const dir=hand.map((v,i)=>v-elbow[i]),n=Math.hypot(...dir)||1;
    const [x,y,z]=hand,dx=dir[0]/n,dy=dir[1]/n,dz=dir[2]/n;
    const tilt=Math.atan2(-dz,-dy),roll=Math.asin(clamp(dx,-1,1));
    oval(x,y,z,.022,.036,.028,skin,tilt,roll);
    if(relaxed)for(let j=0;j<4;j++){
        const length=[.027,.032,.029,.023][j];
        oval(x+dx*.03-k*.004,y+dy*length,z+dz*.031+.015-j*.010,.011,length*.69,.006,skin,tilt,roll-k*.16);
    }
    oval(x-k*.015,y+.006,z+.018,.010,.021,.012,skin,tilt-.42,roll-k*.27);
}
