// Face artwork is wrapped onto the jaw mesh. Both eyelid poses share one texture.
function animeFaceTexture(gl,a){
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=512;
    const ctx=canvas.getContext('2d');
    for(const closed of [false,true]){
        ctx.save();ctx.translate(256,closed?256:0);
        for(const side of [-1,1]){
            ctx.save();ctx.scale(side,1);
            const blush=ctx.createRadialGradient(46,153,0,46,153,20);
            blush.addColorStop(0,'#ec8d8370');blush.addColorStop(1,'#ec8d8300');
            ctx.fillStyle=blush;ctx.fillRect(25,132,42,43);
            ctx.fillStyle=mix(a.hair,'#563947',.25);
            ctx.beginPath();ctx.moveTo(16,107);ctx.quadraticCurveTo(34,88,59,101);ctx.quadraticCurveTo(39,94,17,110);ctx.fill();
            ctx.beginPath();ctx.moveTo(16,133);ctx.bezierCurveTo(24,113,44,111,60,119);
            ctx.quadraticCurveTo(63,119,68,112);ctx.quadraticCurveTo(64,124,58,125);
            if(closed){ctx.quadraticCurveTo(35,115,16,137);ctx.fill()}
            else{
                ctx.quadraticCurveTo(52,145,34,145);ctx.quadraticCurveTo(22,145,16,133);ctx.fill();
                ctx.save();ctx.beginPath();ctx.moveTo(18,133);ctx.bezierCurveTo(29,116,47,117,58,121);
                ctx.bezierCurveTo(53,141,32,150,18,133);ctx.clip();
                ctx.fillStyle='#fcf0e7';ctx.fillRect(13,112,51,39);
                const iris=ctx.createLinearGradient(0,120,0,143);
                iris.addColorStop(0,mix(a.eyes,'#221f33',.65));iris.addColorStop(.5,a.eyes);iris.addColorStop(1,mix(a.eyes,'#fff0b7',.62));
                ctx.fillStyle=iris;ctx.beginPath();ctx.ellipse(36,129,11,16,0,0,Math.PI*2);ctx.fill();
                ctx.fillStyle='#292330';ctx.beginPath();ctx.ellipse(36,128,4.4,8,0,0,7);ctx.fill();
                ctx.fillStyle='#fff7e9';ctx.beginPath();ctx.arc(32,123,3.5,0,7);ctx.fill();
                ctx.beginPath();ctx.arc(40,135,1.7,0,7);ctx.fill();ctx.restore();
            }
            ctx.restore();
        }
        ctx.strokeStyle='#ad6d6b';ctx.lineCap='round';ctx.lineWidth=1.9;ctx.beginPath();
        ctx.moveTo(-8,176);ctx.quadraticCurveTo(-1,180,8,175);ctx.stroke();
        ctx.restore();
    }
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
    return tex;
}
