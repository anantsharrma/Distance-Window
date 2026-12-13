// Paint the face once per palette. The shader blends expressions on the same sculpt.
function faceAtlas(gl,a){
    const sheet=document.createElement('canvas');
    sheet.width=512;sheet.height=1024;
    const c=sheet.getContext('2d'),tau=2*Math.PI;
    const ink=mix(a.hair,'#271623',.74),brow=mix(a.hair,'#391f28',.38);
    function oval(x,y,w,h,color){
        c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill();
    }
    function wash(x,y,w,h,color){
        c.save();c.translate(x,y);c.scale(w,h);
        const g=c.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
        oval(0,0,1,1,g);c.restore();
    }
    function stroke(color,width){
        c.lineCap='round';c.lineWidth=width;c.strokeStyle=color;c.stroke();
    }
    function eye(side,closed,smiling,wistful){
        c.save();c.scale(side,1);
        wash(43,166,29,20,smiling?'#eb6f6498':'#eb71616a');
        wash(34,126,30,18,'#863e4833');
        for(const [x,y] of [[40,164],[50,160],[46,167],[54,165]])oval(x,y,.8,1,'#ad554655');
        const lift=smiling?6:wistful?9:0;
        c.beginPath();c.moveTo(16,108-lift);
        c.bezierCurveTo(24,99-lift,42,95+(wistful?7:0),55,107);
        c.quadraticCurveTo(37,101+(wistful?7:0),19,113-lift);
        c.quadraticCurveTo(14,114-lift,16,108-lift);
        c.fillStyle=brow;c.fill();if(!a.feminine)stroke(brow,1.85);
        if(closed){
            c.beginPath();c.moveTo(16,143);c.quadraticCurveTo(35,156,54,139);
            stroke(ink,3.3);
        }else{
            c.save();c.translate(34,139);c.scale(1,a.feminine?1:.91);
            if(smiling)c.scale(1,.86);
            c.beginPath();c.moveTo(-19,3);
            c.bezierCurveTo(-19,-21,13,-25,20,-4);
            c.bezierCurveTo(21,19,-13,22,-19,3);
            c.save();c.clip();
            const white=c.createLinearGradient(0,-18,0,12);
            white.addColorStop(0,'#aa7676');white.addColorStop(.42,'#fff4e9');white.addColorStop(1,'#fff9ed');
            c.fillStyle=white;c.fillRect(-24,-25,48,50);
            const iris=c.createLinearGradient(0,-13,0,14);
            iris.addColorStop(0,mix(a.eyes,ink,.8));iris.addColorStop(.55,a.eyes);iris.addColorStop(1,mix(a.eyes,'#ffcf83',.68));
            oval(-2,0,14,17,ink);oval(-2,.6,12.5,15.5,iris);
            oval(-2,-.8,8.6,11.6,'#261823');wash(1,10,11,4,'#ffce8666');
            oval(-2-side*5,-7,4.15,4.8,'#fffdf5');oval(-2+side*6,5,1.9,2.25,'#fffbde');
            c.restore();
            c.beginPath();c.moveTo(-19,3);c.bezierCurveTo(-19,-21,13,-25,20,-4);stroke(ink,a.feminine?3.6:2.7);
            c.restore();
        }
        if(a.feminine){
            c.beginPath();c.moveTo(49,closed?143:130);c.quadraticCurveTo(55,closed?143:137,60,closed?136:129);
            c.quadraticCurveTo(58,closed?145:138,52,closed?144:141);c.fillStyle=ink;c.fill();
        }
        c.restore();
    }
    for(let i=0;i<4;i++){
        c.save();c.translate(256,256*i);
        const closed=i===1,smiling=i===2,wistful=i===3;
        for(const side of [-1,1])eye(side,closed,smiling,wistful);
        wash(0,161,13,11,'#e36d5e66');wash(-1,157,6,5,'#ffefbd70');
        wash(0,169,8,3,'#893e4344');
        wash(0,191,19,8,'#b44b5250');
        if(smiling){
            c.beginPath();c.moveTo(-17,181);c.quadraticCurveTo(0,188,17,181);
            c.bezierCurveTo(11,205,-12,205,-17,181);c.fillStyle='#6c3038';c.fill();c.clip();
            oval(0,198,11,6,'#ef9388');oval(0,182,20,7,'#fff6df');
        }else{
            const w=closed?9:wistful?8:14;
            c.beginPath();c.moveTo(-w,184);c.quadraticCurveTo(0,wistful?181:closed?189:195,w,183);stroke('#883d40',2.45);
            if(!wistful)wash(-1,192,8,2,'#ffcbacaa');
        }
        c.restore();
    }
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
    return tex;
}
function expression(anim,time,slot,closed){
    const cycle=(time+slot*5.23)%14.3;
    const blink=closed?1:ease(clamp(1-Math.abs(cycle-12.6)/.35,0,1));
    const laugh=['dance','wave','chat','movie','roll','stir','music'].includes(anim);
    const smile=laugh?ease(clamp(.33+.76*Math.sin(time*(anim==='chat'?2.35:.78)+slot),0,1)):0;
    const thoughtful=['heart','reflect','pickup','gym'].includes(anim);
    return [blink,smile,thoughtful?.73:0];
}
