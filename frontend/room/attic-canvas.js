// Cache only the active floor’s sky panes in the lightweight renderer.
let canvasSkies=null;
function paintSky(theme,roof,style){
    const canvas=document.createElement('canvas'),n=480;
    canvas.width=canvas.height=n;
    const c=canvas.getContext('2d'),night=theme==='Night';
    const [top,bottom]=skyPalettes[theme].map(color=>rgb(color).map(x=>x*255));
    let seed=roof?7317:3211;
    function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
    const field=Float32Array.from({length:65536},random);
    function noise(x,y){
        const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j);
        const row=(j&255)*256,next=((j+1)&255)*256,l=i&255,r=(i+1)&255;
        return lerp(lerp(field[row+l],field[row+r],u),lerp(field[next+l],field[next+r],u),v);
    }
    function haze(x,y){
        return .45*noise(x,y)+.26*noise(x*2,y*2)+.15*noise(x*4,y*4)+.09*noise(x*8,y*8)+.05*noise(x*16,y*16);
    }
    const image=c.createImageData(n,n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const i=4*(x+n*y),u=x/n,v=y/n;
        const clouds=haze(u*5,v*10),dust=haze(u*20,v*19);
        const lane=v+(u-.5)*.45-(roof?.48:.31)+.18*(clouds-.5);
        const band=Math.exp(-lane*lane*28);
        const gas=band*Math.max(0,.8*clouds+.64*dust-.41+.17*(random()-.5));
        const mist=roof?.025:.65*ease(clamp(v*1.8-.18,0,1));
        for(let k=0;k<3;k++){
            const base=lerp(top[k],bottom[k],mist);
            image.data[i+k]=night?base+gas*(k===2?242:193)+23*clouds:
                lerp(base,247,clamp((clouds-.38)*2.3,0,1));
        }
        image.data[i+3]=255;
    }
    c.putImageData(image,0,0);
    function circle(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
    if(night){
        for(let i=0;i<2300;i++){
            const r=.18+1.03*random()**7;
            c.globalAlpha=.3+random()*.7;
            circle(random()*n,random()*n,r,i%5?'#ebf5ff':'#ffecbe');
        }
        c.globalAlpha=1;
        if(roof&&style==='Constellations'){
            const path=[[75,242],[133,190],[188,201],[242,151],[289,136],[315,83],[378,70]];
            c.beginPath();
            for(const [x,y] of path)c.lineTo(x,y);
            c.strokeStyle='#cadbff98';c.stroke();
            for(const [x,y] of path)circle(x,y,2.5,'#fffceb');
        }
    }
    const crescent=night&&style==='Crescent moon';
    if(roof===crescent){
        const x=roof?154:309,y=137;
        const halo=c.createRadialGradient(x,y,0,x,y,95);
        halo.addColorStop(0,'#ffdfa6b3');halo.addColorStop(1,'#ffdfae00');
        circle(x,y,95,halo);
        c.beginPath();c.arc(x,y,23,0,Math.PI*2);
        if(crescent){c.clip();c.beginPath();c.arc(x,y,23,0,Math.PI*2);c.moveTo(x+34,y-6);c.arc(x+11,y-6,23,0,Math.PI*2)}
        c.fillStyle='#fff3cf';c.fill('evenodd');
    }
    if(!roof){
        const layers=night?['#495881','#303e63','#192b46','#0e182a']:['#708499','#5a7787','#315461','#1d393f'];
        layers.forEach((color,i)=>{
            c.fillStyle=color;
            for(let x=0;x<n;x++){
                const y=252+41*i-115*haze(x*.012,37*i)-4*random();
                c.fillRect(x,y,1,n-y);
                if(i<2||random()>.36)continue;
                const h=4+random()*46;
                for(let b=0;b<h;b++){
                    const w=b*(.06+.09*random());
                    c.fillRect(x-w,y-h+b,2*w,1.5);
                }
            }
        });
    }
    return canvas;
}

// Subdivide before projection so a tilted roof still has perspective on Canvas 2D.
function queueSkyPane(image,point){
    const steps=8,side=image.width/steps;
    const projectAt=(x,y)=>projectRaw(point(x/steps,y/steps));
    function triangle(a,b,c,x,y,k){
        if(!a||!b||!c)return;
        const scale=k*side;
        ctx2.save();
        ctx2.setTransform((b.x-a.x)/scale,(b.y-a.y)/scale,(c.x-a.x)/scale,(c.y-a.y)/scale,a.x,a.y);
        ctx2.beginPath();ctx2.moveTo(-k,-k);ctx2.lineTo(scale+2*k,-k);ctx2.lineTo(-k,scale+2*k);ctx2.closePath();ctx2.clip();
        ctx2.drawImage(image,-x*side,-y*side);ctx2.restore();
    }
    softQueue.push({layer:0,depth:10,draw:()=>{
        for(let i=0;i<steps;i++)for(let j=0;j<steps;j++){
            const a=projectAt(i,j),b=projectAt(i+1,j),c=projectAt(i,j+1),d=projectAt(i+1,j+1);
            triangle(a,b,c,i,j,1);triangle(d,c,b,i+1,j+1,-1);
        }
    }});
}
function drawCanvasSky(theme){
    const style=state.decor?.nightSky,key=activePackage()+theme+style;
    if(isLiving()){
        if(canvasSkies?.key!==key)canvasSkies={key,window:paintSky(theme,false,style)};
        queueSkyPane(canvasSkies.window,(u,v)=>[-3.975,3.08-2.73*v,1.11-u*4.28]);
        return;
    }
    if(canvasSkies?.key!==key)canvasSkies={key,roof:paintSky(theme,true,style),window:paintSky(theme,false,style)};
    queueSkyPane(canvasSkies.window,(u,v)=>[(u-.5)*2.26,2.02+(.5-v)*2.26,-3.985]);
    queueSkyPane(canvasSkies.roof,(u,v)=>{
        const x=-3.94+3.54*u;
        return [x,roofY(x)+.035,.33+3.61*v];
    });
}
