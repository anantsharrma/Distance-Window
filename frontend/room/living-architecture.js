// The kitchen has its own floor, ceiling, opening and breakfast counter.
function kitchenBay(d,wallPanel){
    const nook=windowNook(),wall=d.wallColor,trim='#c69065';
    const left=nook?-4:4,right=nook?2.5:9,back=nook?-7:-4,front=nook?-4:4;
    const cx=(left+right)/2,cz=(back+front)/2,width=right-left,depth=front-back;
    box(cx,3.52,cz,width,.1,depth,d.ceilingColor);
    for(let i=0;i<width*2;i++)for(let j=0;j<depth*2;j++){
        const x=left+i*.5,z=back+j*.5;
        const color=mix(d.floorColor,(i+j)%2?'#fff1d1':'#ffedd0',j<7?.54+.06*((i+j)%2):.15);
        face([x,0,z+.5],[x+.5,0,z+.5],[x+.5,0,z],[x,0,z],color,1);
        box(x+.25,.002,z+.004,.5,.004,.009,shadeColor(color,.84));
        box(x,.002,z+.25,.009,.004,.5,shadeColor(color,.84));
    }
    wallPanel(cx,1.75,back,width,3.5,.12,wall);
    wallPanel(right,1.75,cz,.12,3.5,depth,wall);
    if(nook)wallPanel(left,1.75,cz,.12,3.5,depth,wall);
    else wallPanel(cx,1.75,front,width,3.5,.12,wall);
    box(cx,.08,back+.09,width,.16,.09,trim);
    box(right-.09,.08,cz,.09,.16,depth,trim);
    if(nook){
        // Slim wall between the stairwell and TV, with a cap and end post.
        box(2.48,1.73,-.74,.14,3.46,3.74,wall);
        // Leave headroom behind the TV where the upper treads turn the corner.
        box(2.48,.94,-3.305,.14,1.88,1.39,wall);
        box(2.48,3.35,-.74,.21,.12,3.74,trim);
        box(2.48,1.73,1.116,.193,3.46,.10,trim);
        box(2.47,1.72,-5.5,.12,3.44,3,wall);
        box(-3.82,1.72,-3.96,.32,3.44,.17,wall);
        box(2.23,1.72,-3.96,.38,3.44,.17,wall);
        doorArch(-.81,2.86,-3.96,false,wall,trim,d);
    }else{
        box(4,1.73,-1.43,.15,3.46,5.14,wall);
        box(4,1.73,3.78,.15,3.46,.44,wall);
        doorArch(2.35,1.21,4,true,wall,trim,d);
        box(4.12,.08,-1.43,.09,.16,5.14,trim);
        // A screen beside the arch leaves a view through to the breakfast bar.
        for(let i=0;i<5;i++)box(4.13,1.65,.80-i*.133,.09,3.3,.061,trim);
    }
    const x=nook?-2.82:7.92,z=nook?-3.33:-.48,w=nook?2.33:2.15;
    roundBox(x,.49,z,w-.19,.94,.59,.084,'#d7b997',4);
    roundBox(x,.985,z,w,.102,.75,.05,'#ca915f',5);
    for(let j=0;j<15;j++)box(x+(j-7)*.115,.504,z+.303,.036,.85,.022,'#ba855e');
    for(const side of [-1,1]){
        const sx=x+side*.45,sz=z+.61;
        for(const a of [-1,1])for(const b of [-1,1])
            atticBeam([sx+a*.155,.016,sz+b*.155],[sx+a*.119,.626,sz+b*.119],.053,.05,'#956047');
        roundBox(sx,.616,sz,.435,.105,.435,.05,trim,4);
        roundBox(sx,.701,sz,.433,.104,.432,.049,'#929f72',5);
    }
    livingPlant(x-.74,1.04,z,.116,'#efd29b',true);
    keepsake('Coffee',x+.52,1.04,z);
    kitchenAccents(d);
}
function doorArch(c,r,depth,side,wall,oak,d){
    const point=(u,y,h=0)=>side?[depth+h,y,u]:[u,y,depth+h];
    const curve=(i,h=0)=>point(c+r*Math.cos(i*Math.PI/30),2.26+.87*Math.sin(i*Math.PI/30),h);
    for(let i=0;i<30;i++){
        const a=curve(i),b=curve(i+1);
        const top=v=>[v[0],3.48,v[2]];
        face(a,top(a),top(b),b,wall,1);face(b,top(b),top(a),a,wall,.90);
        atticBeam(a,b,.12,.145,oak);
        if(d.fairyLights!=='None'&&i%2===1){
            const p=curve(i,side?-.102:.102);p[1]-=.074;
            atticBulb(...p,fairyPalette(d.fairyLights)[i%4===1?0:1],'arch');
        }
    }
    for(const k of [-1,1])atticBeam(point(c+k*r,0),point(c+k*r,2.28),.136,.145,oak);
}
function kitchenAccents(d){
    // Flower pot by the arch and trailing leaves above the fridge.
    const nook=windowNook();
    livingPlant(nook?1.93:4.55,0,nook?-4.2:3.18,.231,'#bf8966',true);
    const x=nook?.24:8.34,z=nook?-6.52:-3.56;
    livingPlant(x,2.38,z,.136,'#e9c598');
    if(d.shelfPlant!=='None')for(let i=0;i<12;i++){
        const px=x-.33+.06*Math.sin(i*.61),py=2.62-.052*i;
        ellipsoid(px,py,z+.52,.085,.05,.033,i%2?'#859657':'#657e57',9,5,i%2?.54:-.54);
    }
}
function loungeDetails(d){
    const nook=windowNook();
    const x=nook?-.22:-.48,z=3.69;
    box(0,3.34,.41,.04,.27,.04,'#926146');
    linenShade(0,2.99,.41,.34,.23,'#f6d8ba');
    roundBox(x,.51,z,2.22,.92,.43,.06,'#ab7352',4);
    roundBox(x,1.01,z,2.32,.08,.50,.038,'#ce9361',3);
    for(let i=0;i<3;i++){
        roundBox(x-.72+i*.72,.51,z-.22,.68,.77,.06,.025,'#c68a5c',3);
        ellipsoid(x-.72+i*.72,.69,z-.266,.042,.042,.027,'#eabc7a',9,5);
    }
    livingPlant(x-.84,1.05,z,.124,'#c28171',true);
    plush('Honey bear',x+.26,1.05,z,.72,Math.PI+.16);
    porcelain(x+.86,1.05,z,.113,.199,'#b67868');
    linenShade(x+.86,1.22,z,.211,.27,'#ffe3aa');
    box(x,2.32,3.74,2.34,.085,.38,'#bd815b');
    for(let i=0;i<9;i++)box(x+.04+i*.095,2.52,3.74,.08,.26+(i%3)*.043,.24,['#889a7c','#cd888e','#d5ae80'][i%3]);
    livingPlant(x-.66,2.37,3.66,.154,'#bb7567');
    if(d.fairyLights!=='None')for(let j=0;j<12;j++){
        const p=k=>[x-1.1+.20*k,2.25-.27*Math.sin(k*Math.PI/11),3.50];
        if(j)atticBeam(p(j-1),p(j),.012,.012,'#775145');
        atticBulb(...p(j),fairyPalette(d.fairyLights)[j%2],'garland');
    }
}
