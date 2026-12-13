// TV artwork is cached with the active floor. The mountain window shares the attic sky.
function paintView(kind){
    const castle=kind==='Moonlit castle';
    const image=document.createElement('canvas'),w=image.width=768,h=image.height=432;
    const c=image.getContext('2d');
    let seed=617;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    const gradient=c.createLinearGradient(0,0,0,h);
    const stops=castle?['#201246','#564699','#dd849c','#352459']:['#72528d','#e5818f','#ffce8b','#87577e'];
    stops.forEach((col,i)=>gradient.addColorStop([0,.4,.68,1][i],col));
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    function disc(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
    function glow(x,y,r,color){
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color+'bd');g.addColorStop(1,color+'00');disc(x,y,r,g);
    }
    if(castle)for(let j=0;j<570;j++){
        const x=rand()*w,y=rand()*h*.61;
        disc(x,y,.19+rand()*1.05,'#fff5dd');if(j%24===0)glow(x,y,6,'#ffdcaf');
    }
    glow(174,100,93,'#ffb988');disc(174,100,castle?24:40,'#fff3ca');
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
    return image;
}
function livingViews(){
    const tv=televisionProgram();
    if(tv!=='Off'){
        const tex=surfaceTexture('screen',tv,()=>paintView(tv));
        const z=-3.525;
        billboard([-.74,1.49,z],1,tex,[1,1,1],0,partQuad('tv',[[-1.97,.815,z,0,1],[.49,.815,z,1,1],[.49,2.165,z,1,0],[-1.97,2.165,z,0,0]]));
    }
}
