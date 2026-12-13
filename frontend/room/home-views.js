// Original procedural prints for the TV and skyline, cached with the active
// floor's texture set. The TV display is unlit so it shines at night.
function paintView(kind,theme){
    const city=kind==='city',castle=kind==='Moonlit castle';
    const image=document.createElement('canvas'),w=image.width=768,h=image.height=city?512:432;
    const c=image.getContext('2d'),night=castle||city&&theme==='Night';
    let seed=617;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    const gradient=c.createLinearGradient(0,0,0,h);
    const stops=castle?['#201246','#564699','#dd849c','#352459']:night?['#0b183a','#293867','#795780','#222541']:
        theme==='Day'&&city?['#77b9d8','#cee3ed','#fce7c9','#ac9996']:['#72528d','#e5818f','#ffce8b','#87577e'];
    stops.forEach((col,i)=>gradient.addColorStop([0,.4,.68,1][i],col));
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    function disc(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
    function glow(x,y,r,color){
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color+'bd');g.addColorStop(1,color+'00');disc(x,y,r,g);
    }
    if(night)for(let j=0;j<570;j++){
        const x=rand()*w,y=rand()*h*.61;
        disc(x,y,.19+rand()*1.05,'#fff5dd');if(j%24===0)glow(x,y,6,'#ffdcaf');
    }
    glow(174,100,93,'#ffb988');disc(174,100,night?24:40,'#fff3ca');
    if(city){
        for(let layer=0;layer<4;layer++){
            for(let x=-14;x<w;){
                const width=27+rand()*45,y=200+layer*74-rand()*137;
                c.fillStyle=(night?['#55547b','#383967','#272949','#161d37']:['#a797a2','#877e90','#716680','#4f506a'])[layer];
                c.fillRect(x,y,width,h);
                if(rand()>.5){c.fillRect(x+width*.16,y-13,width*.63,13);c.fillRect(x+width*.39,y-33,2,33)}
                for(let k=x+5;k<x+width-6;k+=8)for(let b=y+7;b<h;b+=12)if(rand()<.32){
                    c.fillStyle=rand()<.7?'#ffc68a':'#c9d9f6';c.fillRect(k,b,3+rand()*2,5);
                    if(night&&rand()<.13)glow(k+1,b,11,'#ffb277');
                }
                x+=width+3;
            }
        }
        if(night)for(let i=0;i<850;i++){
            const x=rand()*w,y=rand()*h;c.fillStyle='#c2dafa33';c.fillRect(x,y,.5+rand(),rand()**5*22+1);
        }
    }else{
        for(let layer=0;layer<5;layer++){
            for(let x=0;x<w;x++){
                const y=262+layer*33+26*Math.sin(x*.019+layer*1.8)+22*Math.sin(x*.007+layer)+rand()*6;
                c.fillStyle=['#a26c9e','#765597','#543e7e','#34295d','#201c40'][layer];
                c.fillRect(x,y,1,h);
            }
        }
        if(castle)for(const [x,y,r] of [[380,143,54],[316,199,33],[459,180,32],[261,242,25],[520,232,22],[406,225,30],[348,218,22]]){
            c.fillStyle='#35204d';c.fillRect(x-r,y,r*2,337-y);
            c.fillStyle='#4d3371';c.fillRect(x-r,y,r*.75,337-y);
            c.beginPath();c.moveTo(x-r-9,y);c.lineTo(x,y-r*2.4);c.lineTo(x+r+9,y);c.fillStyle='#231846';c.fill();
            c.fillStyle='#ffc073';c.fillRect(x-1,y-r*2.4-11,2,17);glow(x,y-r*2.4-10,10,'#ffd198');
            for(let j=x-r+7;j<x+r-4;j+=12)for(let t=y+8;t<332;t+=24)if(rand()>.37){
                c.fillStyle='#ffd492';c.fillRect(j,t,4,10);glow(j,t+3,11,'#fa917b');
            }
        }
        for(let i=0;i<140;i++){
            const x=rand()*w,y=340+rand()*78-70*Math.abs(x/w-.5);
            c.fillStyle='#191633';for(let k=0;k<14;k++)c.fillRect(x-k,y+k*5,2*k+1,100);
        }
        for(let i=0;i<95;i++)glow(rand()*w,350+rand()*80,2+6*rand(),'#f6b4b3');
    }
    return image;
}
function livingViews(theme){
    const tv=state.decor?.television||'Moonlit castle';
    if(tv!=='Off'){
        const tex=surfaceTexture('screen',tv,()=>paintView(tv,theme));
        const z=-3.525;
        billboard([-.74,1.49,z],1,tex,[1,1,1],0,[[-1.97,.815,z,0,1],[.49,.815,z,1,1],[.49,2.165,z,1,0],[-1.97,2.165,z,0,0]]);
    }
    const win=surfaceTexture('skyline',theme,()=>paintView('city',theme));
    const x=-3.975;
    // Split the wide window for the canvas renderer, which clips whole quads.
    if(soft){
        for(let i=0;i<12;i++){
            const u=i/12,v=(i+1)/12,z=1.11-u*4.28,end=1.11-v*4.28;
            billboard([x,1.7,z],1,win,[1,1,1],0,[[x,.35,z,u,1],[x,.35,end,v,1],[x,3.08,end,v,0],[x,3.08,z,u,0]]);
        }
        return;
    }
    billboard([x,1.7,-1.03],1,win,[1,1,1],0,[[x,.35,1.11,0,1],[x,.35,-3.17,1,1],[x,3.08,-3.17,1,0],[x,3.08,1.11,0,0]]);
}
