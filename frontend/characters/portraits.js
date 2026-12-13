// Activity portraits and the lightweight Canvas renderer.
// Original, layered 128px chibi art. Pose parameters are continuous, not PNG swaps.
function drawSprite(ctx,a,anim,frame,pose=0,phase=0,facing=1,side=0){
 const look=avatarAppearance(a,state.avatars.indexOf(a)),shape=avatarBuilds[bodyMesh(look)];
 const W=ctx.canvas.width,H=ctx.canvas.height;ctx.clearRect(0,0,W,H);ctx.save();ctx.scale(W/128,H/128);ctx.imageSmoothingEnabled=false;
 const ink=mix(a.hair,'#30232f',.65), hair=a.hair, skin=a.skin, shirt=a.shirt,pants=a.pants;
 const hs=mix(hair,'#e8b2aa',.32),hh=mix(hair,'#f0c6b5',.48),hd=shadeColor(hair,.62),ss=mix(skin,'#ffe7cc',.50),sd=mix(skin,'#a85d72',.32),sh=mix(shirt,'#ffebd7',.30),sl=shadeColor(shirt,.70),ph=mix(pants,'#d5b7cc',.24),pd=shadeColor(pants,.68);
 const walking=anim==='walk', seated=['read','write','type','sit','rest','eat','movie','novel','chat'].includes(anim)||(anim==='kiss'&&activePair()?.startsWith('Make out on ')), sit=seated?pose:0, asleep=['sleep','cuddle'].includes(anim), hug=anim==='hug', kiss=anim==='kiss', cuddle=anim==='cuddle', hold=anim==='hold', t=phase||frame*.52;
 const step=walking?Math.cos(t):0,bob=walking?(1-Math.cos(2*t))*1.05:anim==='dance'?Math.sin(t)*2.3:Math.sin(t*.45)*.65;
 const poly=(pts,c)=>{ctx.fillStyle=c;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(Math.round(x),Math.round(y)):ctx.moveTo(Math.round(x),Math.round(y)));ctx.closePath();ctx.fill()};
 const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 const ellipse=(x,y,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()};
 const line=(points,c,width=2)=>{ctx.strokeStyle=c;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()};
 const long=['Long','Waves','Ponytail','Layered'].includes(a.style); const back=side===2; const profile=side===1;
 ctx.translate(64,124);ctx.scale(facing*(.4+shape.shoulder*3.2),.94*avatarHeights[look.stature]);ctx.translate(-64,-124-bob);
 if(anim==='pickup'&&delivery){const crouch=1-ease(clamp((delivery.elapsed-.25)/.72,0,1));ctx.translate(0,124);ctx.scale(1+.035*crouch,1-.19*crouch);ctx.translate(0,-124);}

 // Legs bend into a real seated silhouette, with knees out and slippers forward.
 for(let i=0;i<2;i++){let k=i?1:-1,x=64+k*9,dx=step*k*8,dy=step*k*2;
  const forward=profile?18:k*8;
  const lift=walking?Math.max(0,-k*Math.sin(t))*7:0;
  let knee=[x+dx*.69+forward*sit,101-sit*5+dy-lift*.56],foot=[x+dx+(forward+k*3)*sit,119-sit*2+dy-lift];
  const cut=bottoms.indexOf(look.bottoms),width=[13,18,17,18,16,10][cut];
  line([[x,88+sit*7],knee,foot],ink,width+3);line([[x,88+sit*7],knee,foot],pants,width);
  if(cut===2){r(knee[0]+k*6-4,knee[1]-7,8,9,pd);r(knee[0]+k*6-4,knee[1]-7,8,3,ph)}
  if(cut===3||cut===2)r(foot[0]-6,foot[1]-5,12,4,pd);
  if(cut===4)line([[x,88+sit*7],knee,foot],pd,1);
  line([[x-3,91+sit*7],[knee[0]-3,knee[1]],[foot[0]-3,foot[1]-3]],ph,3);line([[knee[0]+5,knee[1]],[foot[0]+5,foot[1]-2]],pd,2);
  let fx=foot[0],fy=foot[1];poly([[fx-9,fy-4],[fx+6,fy-4],[fx+10,fy],[fx+10,fy+5],[fx-10,fy+5],[fx-11,fy]],ink);poly([[fx-8,fy-3],[fx+5,fy-3],[fx+8,fy],[fx+8,fy+3],[fx-9,fy+3],[fx-9,fy]],'#edd6c7');r(fx-7,fy+2,15,2,'#b89499');r(fx-4,fy-2,3,2,'#fff0dd');}
 const bodyY=sit*7;ctx.translate(0,bodyY);
 // Hair silhouette behind the body, with scalloped waves.
 if(long){poly([[35,25],[45,10],[78,10],[92,24],[100,43],[96,61],[101,74],[91,88],[81,84],[74,91],[56,86],[44,91],[31,82],[27,67],[30,50]],ink);for(let i=0;i<6;i++){let x=36+i*10,y=48+(i%2)*9;ellipse(x,y,11,23,hd);ellipse(x-2,y-3,9,20,hair);line([[x-5,y-15],[x-7,y-4],[x-4,y+9],[x+1,y+13]],hs,2);}}
 // Neck, knit sweater, shaded collar and hem.
 r(55,54,18,12,ink);r(57,54,14,12,sd);r(58,54,10,9,skin);
 poly([[50,60],[58,62],[70,62],[78,60],[89,70],[91,88],[83,96],[46,96],[37,88],[39,72]],ink);
 poly([[50,63],[58,65],[70,65],[77,63],[86,72],[88,87],[81,93],[47,93],[40,87],[42,73]],shirt);poly([[79,65],[86,72],[88,87],[81,93],[73,92],[79,84]],sl);poly([[47,66],[56,65],[57,90],[46,90],[42,84],[44,73]],sh);r(48,90,32,3,sl);for(let i=0;i<8;i++)r(49+i*4,91,1,2,sh);line([[54,63],[58,68],[70,68],[75,63]],sh,3);
 for(let x=50;x<=78;x+=6){line([[x,72],[x+2,77],[x,82],[x+2,87]],mix(shirt,sh,.57),1.5);}
 if(!back&&['Academy jacket','Weekend suit','Cloud cardigan','Flight jacket'].includes(look.outfit)){
   const jacket=look.outfit==='Flight jacket';
   r(55,66,18,25,jacket?'#46514a':'#ffeed5');
   for(const k of [-1,1]){
    line([[64+10*k,65],[64+8*k,91]],sl,2);
    poly([[64+8*k,65],[64+18*k,66],[64+10*k,79]],sh);
    r(62+15*k,83,5,5,sl);
   }
 }else if(look.outfit==='Hoodie'){
   ellipse(64,65,20,5,sl);r(56,83,16,6,sh);
   for(const k of [-1,1])line([[64+4*k,65],[64+5*k,76]],'#fff3da',1.5);
 }else if(look.outfit==='Pullover'&&!back)poly([[70,73],[73,72],[75,73],[77,72],[79,73],[75,78]],'#ffdc8c');
 // Arms use joints and ease into reading, waving, exercising or embracing.
 for(let i=0;i<2;i++){let k=i?1:-1,shoulder=[64+k*20,70],elbow=[64+k*25,82],hand=[64+k*24,91];
 if(walking){elbow[0]-=step*k*4;hand[0]-=step*k*7;hand[1]-=Math.abs(step)*3;}
 if(anim==='pickup'){
     const lift=delivery?ease(clamp((delivery.elapsed-.12)/.72,0,1)):0;
     hand=[64+k*(19-8*lift),99-20*lift];elbow=[64+k*24,88-7*lift];
 }
 if(seated){elbow=[64+k*(22-3*sit),81];hand=anim==='sit'?[64+k*(24-12*sit),91+2*sit+Math.sin(t*.5+i)*.4]:[64+k*(24-13*sit),91-12*sit+Math.sin(t*1.7+i)*sit*1.5];}
 if(anim==='reflect'){elbow=[64+k*19,82];hand=i?[71,58]:[73,83];}
 if(anim==='rest'){hand=[64+k*6,77+(i?Math.sin(t)*2:0)];}
 if(anim==='write'&&i===1){hand=[68+4*Math.sin(t),78];}
 if(anim==='wave'&&i===1){elbow=[89,71];hand=[95+Math.sin(t*1.3)*5,56+Math.cos(t)*3];}
 if(anim==='gym'||anim==='dance'){elbow=[64+k*27,76-Math.sin(t)*6];hand=[64+k*32,70-Math.sin(t)*10];}
 if(hug||kiss||hold||cuddle){let inward=i===1;if(inward){let target=hug?[113,72]:kiss?[105,61]:cuddle?[105,77]:[100,89];elbow=[89+pose*8,82-pose*9];hand=[lerp(hand[0],target[0],pose),lerp(hand[1],target[1],pose)];}else if(hug||kiss||cuddle){elbow=[42+pose*19,82-pose*5];hand=[lerp(hand[0],102,pose),lerp(hand[1],hug?84:kiss?77:91,pose)];}}
 if(anim==='eat'){const bite=mealLift(t);elbow=[64+k*21,82-(i?bite*8:0)];hand=i?[76-4*bite,75-18*bite]:[52,81] }
 if(anim==='chat'&&i===1){elbow=[87,78];hand=[91+4*Math.cos(t),69+7*Math.sin(t)];}
 if(anim==='roll'){elbow=[64+k*20,76];hand=[64+k*12,79+4*Math.sin(t)]}
 if(anim==='stir'){elbow=[64+k*20,76];hand=[64+k*10+(i?Math.sin(t)*5:0),72+4*Math.cos(t)]}
 if(anim==='heart'){elbow=[64+k*22,82];hand=[64+k*9,78+Math.sin(t)*1.5];}
 line([shoulder,elbow,hand],ink,15);line([shoulder,elbow,hand],look.outfit==='Fitted tee'?skin:shirt,11);line([[shoulder[0]-2,shoulder[1]],[elbow[0]-2,elbow[1]],[hand[0]-2,hand[1]-1]],sh,2);if(look.outfit==='Fitted tee')line([elbow,hand],skin,8);ellipse(hand[0],hand[1],6,5,ink);ellipse(hand[0],hand[1]-1,4.5,4,skin);r(hand[0]-2,hand[1]-3,3,2,ss);
 if(anim==='gym'&&pose>.25){r(hand[0]-9,hand[1]-4,18,8,'#5e526a');r(hand[0]-10,hand[1]-7,5,14,'#81728c');r(hand[0]+5,hand[1]-7,5,14,'#81728c');}}
 // A larger anime-inspired head: rounded silhouette, layered highlights, ears and lashes.
 let hy=asleep?1:0;let lean=(hug||kiss||cuddle)?pose*(kiss?9:hug?5:4):0;ctx.translate(lean,hy);if(lean){ctx.translate(64,43);ctx.rotate((kiss?.13:hug?.09:.06)*pose);ctx.translate(-64,-43)}
 poly([[45,8],[78,7],[91,14],[100,27],[102,43],[95,56],[83,64],[49,64],[36,57],[27,45],[28,27],[35,15]],ink);
 ellipse(64,35,34,28,hair);ellipse(64,38,26,24,sd);const cheekLight=ctx.createRadialGradient(54,28,2,64,39,28);cheekLight.addColorStop(0,ss);cheekLight.addColorStop(.70,skin);cheekLight.addColorStop(1,sd);ellipse(63,36,25,23,cheekLight);
 if(!back){ellipse(37,40,6,8,sd);ellipse(37,40,4,5,skin);ellipse(91,40,6,8,sd);ellipse(91,40,4,5,skin);poly([[42,48],[51,54],[75,55],[85,48],[80,58],[68,61],[53,59]],skin);ellipse(55,50,5,2.5,mix(skin,'#e4889b',.58));ellipse(80,50,5,2.5,mix(skin,'#e4889b',.58));}
 // Swept bangs and individual locks. Curly/Bun have different silhouettes.
 poly([[30,28],[36,17],[47,10],[72,9],[85,13],[94,22],[96,39],[88,42],[82,30],[75,23],[65,21],[57,28],[47,34],[49,25],[41,36],[35,43]],hair);
 poly([[35,23],[43,15],[54,12],[68,12],[57,16],[46,21],[39,30]],hs);poly([[55,13],[71,11],[82,15],[88,21],[76,18],[65,19]],hs);poly([[80,22],[91,27],[93,39],[88,37]],hd);line([[39,18],[46,14],[53,13]],hh,2);line([[67,13],[75,14],[81,17]],hh,1.5);
 if(a.style==='Curly'||a.style==='Bun'){for(let j=0;j<8;j++){let x=34+j*8.6,y=17-7*Math.sin(j/7*Math.PI);ellipse(x,y,8,7,ink);ellipse(x,y-1,6.5,5.5,hair);line([[x-4,y-2],[x-1,y-4],[x+3,y-3]],hs,2);}}
 if(a.style==='Tousled')for(let j=0;j<7;j++){
    const x=38+j*8,y=16+4*Math.sin(2*j);
    poly([[x-8,y+5],[x-5,y-10],[x+12,y+8],[x+3,y+13]],j%2?hs:hair);
 }
 if(a.style==='Quiff'){ellipse(62,15,22,12,hair);line([[42,19],[61,8],[80,13]],hs,3)}
 if(a.style==='Waves')for(const x of [32,96])for(let i=0;i<4;i++)ellipse(x+4*Math.sin(i*3+t*.3),41+10*i,8,11,i%2?hair:hd);
 if(a.style==='Blunt bob'){for(const x of [30,88])r(x,29,12,32,hair);if(!back)r(41,21,46,10,hair)}
 if(a.style==='Loose bun'){ellipse(62,10,17,10,hair);ellipse(68,7,10,6,hs);for(const k of [-1,1])line([[64+24*k,27],[64+22*k,38],[64+26*k,52]],hair,3)}
 if(a.style==='Ponytail'){ellipse(90,27,9,8,sh);ellipse(97,44,8,16,hair);ellipse(96,57,5,10,hd);}
 if(a.style==='Bun'){ellipse(72,8,16,10,ink);ellipse(72,7,13,8,hair);line([[63,4],[70,2],[78,4]],hs,2);poly([[84,13],[92,5],[99,8],[94,15],[101,19],[98,25],[87,19]],'#f0d5bc');r(88,13,7,6,'#dcb49f');}
 if(long){for(let j=0;j<2;j++){let x=j?90:35;line([[x,28],[x+(j?4:-4),45],[x+(j?1:-1),59]],hair,8);line([[x-1,30],[x+(j?2:-6),44],[x-2,55]],hs,2);}}
 if(back){ellipse(64,35,29,25,hair);for(let j=0;j<5;j++)line([[43+j*9,20],[41+j*9,37],[43+j*9,55]],j%2?hs:hd,2);}
 else {let blink=asleep||(hug||kiss)&&pose>.65||anim==='music'&&Math.sin(t*.6)>.65||frame%34===33;for(let x of profile?[67]:[48,73]){line([[x,32],[x+5,30],[x+10,32]],hd,2);if(blink){line([[x,42],[x+4,39],[x+9,42]],ink,2.5)}else{poly([[x,37],[x+9,36],[x+12,39],[x+11,47],[x+2,47],[x,44]],ink);ellipse(x+6,42,4.4,5.2,look.eyes);ellipse(x+6,43,2.7,3.1,mix(look.eyes,'#f5d1bf',.4));ellipse(x+3.8,38.8,2.1,2.3,'#fff4dc');r(x+8,44,2,2,'#f5c7bd');r(x-2,37,3,2,ink)}}if(profile){poly([[86,43],[91,46],[86,48]],sd);if(kiss&&pose>.5){ellipse(89,52,3,2,'#ac6575')}else line([[82,52],[86,53],[89,51]],'#a65d6e',2)}else{r(63,46,3,2,sd);line([[60,52],[64,54],[68,52]],'#a65d6e',2);}if(a.glasses){for(let x of [44,70]){ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.strokeRect(x,35,17,15)}r(61,40,9,2,ink)}}
 if(!back&&!profile&&expression(anim,t,0,false)[1]>.55){ellipse(64,53,5.5,3.8,'#783f43');ellipse(64,52,4.4,1.4,'#ffeddb')}
 if(anim==='music'){line([[32,39],[32,22],[45,13],[82,13],[96,23],[96,39]],'#d3b6df',4);for(let x of [29,91]){r(x,32,9,17,ink);r(x+1,33,7,14,'#c6a3d6');r(x+2,35,2,10,'#e9d6ea');}}
 if(look.outfit==='Academy jacket'){poly([[50,64],[62,71],[60,81]],sh);poly([[76,64],[66,71],[68,81]],sh)}
 if(lean){ctx.translate(64,43);ctx.rotate(-(kiss?.13:hug?.09:.06)*pose);ctx.translate(-64,-43)}ctx.translate(-lean,-hy);if(anim==='rest'&&pose>.3&&!back){r(59,68,10,17,ink);r(60,70,8,12,'#b9a7cb');r(61,72+Math.round((Math.sin(t)+1)*2),5,3,'#f1d6b7')}
 if(anim==='pickup'&&delivery?.elapsed>=.95){poly([[51,75],[79,75],[79,90],[51,90]],'#a26d60');poly([[52,76],[78,76],[78,89],[52,89]],'#ffedcb');poly([[52,76],[65,85],[78,76]],'#e1c19f');ellipse(65,84,3,3,'#ae4f64');}
 if(anim==='eat'&&pose>.68&&!back){
    const bite=mealLift(t),tipX=66-3*bite,tipY=75-18*bite;
    ellipse(60,81,13,8,'#78aaa1');ellipse(60,77,13,4,'#f5e1c5');
    ellipse(54,76,3,2,'#d59255');ellipse(62,77,3,2,'#83a35d');
    line([[76-4*bite,tipY],[tipX,tipY]],'#c5c1b5',3);ellipse(tipX,tipY,4,2,'#ede0c7');
 }
 if(anim==='novel'&&!back){r(46,66,36,23,'#617985');r(48,68,32,18,'#f7d793');r(63,67,2,22,ink)}
 if(anim==='movie'&&!back){r(52,77,24,12,'#d16560');for(let j=0;j<6;j++)ellipse(54+j*4,76-j%2*2,3,3,'#ffeaaa')}
 if(anim==='roll')r(47,77+4*Math.sin(t),34,5,'#c88855');
 if(anim==='stir')line([[74+5*Math.sin(t),65],[71,84]],'#b97c4b',4);
 if(asleep&&!cuddle&&pose>.48){let f=ease(clamp((pose-.48)/.52,0,1)),y=124-47*f;poly([[39,y],[88,y],[93,117],[87,124],[41,124],[35,118]],'#635879');poly([[42,y+2],[85,y+2],[89,117],[85,121],[43,121],[39,117]],'#a59ac1');for(let j=0;j<5;j++)r(43+j*9,y+4,1,Math.max(0,116-y),'#c1b3d5');line([[42,y+3],[85,y+3]],'#e2c8d8',3);}
 if(anim==='heart'){poly([[51,78],[55,73],[64,77],[73,73],[78,78],[77,85],[64,96],[51,85]],'#bd5874');poly([[54,78],[58,76],[64,80],[73,76],[75,80],[64,91],[54,83]],'#ee95a3');}
 ctx.restore();
}
