// Small, self-contained paper illustrations. Only the current page is mounted.
function guidePicture(name, on){
    const heart=(x,y,size=1,colour='#ef7282')=>`<path transform="translate(${x} ${y}) scale(${size})" fill="${colour}" d="M0 11C-27 -6 -9 -19 0 -8C9 -19 27 -6 0 11"/>`;
    const star=(x,y,r)=>`<path fill="#fff4be" transform="translate(${x} ${y}) scale(${r})" d="M0 -8Q1 0 6 0Q1 0 0 8Q-1 0 -6 0Q-1 0 0 -8"/>`;
    const rect=(x,y,w,h,r,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
    const glow=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#guide-halo)"/>`;
    const landscape=`<path d="M-90 45L-45 -9L-28 6L5 -36L57 25L86 12V59H-90" fill="#886797"/>
        <path d="M-80 35L-23 13L-8 20L25 -7L80 43V60H-80" fill="#504378"/>
        <path d="M-80 33Q-17 13 14 35T80 22V65H-80" fill="#302957"/>`;
    function cat(x,d,fur){
        return `<g transform="translate(${x} 17) scale(${d} 1)">
            <path d="M-19 44Q-65 52 -52 26" fill="none" stroke="${fur}" stroke-width="13" stroke-linecap="round"/>
            <ellipse cy="25" rx="32" ry="29" fill="${fur}"/>
            <path fill="${fur}" d="M-29 -26L-30 -53Q-27 -59 -10 -41Q1 -44 13 -41Q32 -58 33 -51L31 -24C50 29 -48 26 -29 -26"/>
            <path fill="#ee9194" d="M-24 -31L-24 -45L-14 -36M26 -31L26 -45L16 -36"/>
            <path d="M-16 -14q5 7 10 0m12 0q5 7 10 0M-4 -6q4 5 8 0" stroke="#502f4a" stroke-width="2.6" stroke-linecap="round" fill="none"/>
            <g fill="#fa8895"><ellipse cx="-18" cy="-6" rx="5" ry="3"/><ellipse cx="18" cy="-6" rx="5" ry="3"/></g>
            <path d="M-19 14Q-2 22 21 15" fill="none" stroke="#bb6678" stroke-width="8" stroke-linecap="round"/>
            <circle cy="22" r="5" fill="#ffcf7e"/></g>`;
    }
    function subject(){
        switch(name){
        case 'letter':return `<g transform="rotate(-7)">
            ${on?'<path d="M-74 -19L0 -70L74 -19V61H-74Z" fill="#cf746c"/>'+rect(-64,-58,128,100,6,'#fff5da')+'<text text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="17" fill="#794561"><tspan y="-32" x="0">Meet me by</tspan><tspan y="-12" x="0">the window</tspan></text>':rect(-74,-43,148,104,7,'#ffcb9e')}
            <path d="M-74 ${on?-19:-38}L0 15L74 ${on?-19:-38}V54Q74 61 67 61H-67Q-74 61 -74 54" fill="#f6b594"/>
            <path d="M-72 59L-4 6Q0 2 4 6L72 59Z" fill="#ffdab2"/>
            ${on?'':'<path d="M-74 -38L-4 15Q0 18 4 15L74 -38Q73 -44 65 -44H-65Q-73 -44 -74 -38" fill="#ffebcc"/>'}
            <circle cy="14" r="17" fill="#ab415e"/><circle cy="12" r="16" fill="#da5c70"/>${heart(0,12,.72,'#ffd19d')}</g>`;
        case 'camera':return `${rect(-42,-49,52,30,8,'#ebb47e')}${rect(36,-43,20,13,3,'#ff9384')}
            ${rect(-74,-36,148,101,14,'#ffdbad')}${rect(-74,-12,148,60,3,'#ae626d')}
            <circle r="45" cy="15" fill="#743f60"/><circle r="40" cy="13" fill="#ffe0ad"/><circle r="34" cy="13" fill="#393354"/>
            <circle r="27" cy="13" fill="#73578f"/><circle r="19" cy="13" fill="#43396c"/>
            <circle cx="-10" cy="2" r="7" fill="#bea2d7"/>${star(53,-23,1.2)}
            ${on?'<clipPath id="guide-lens"><circle cy="7" r="60"/></clipPath><circle cy="7" r="65" fill="#ffdbad"/><g clip-path="url(#guide-lens)"><circle cy="7" r="60" fill="#f9af92"/><circle cx="-23" cy="-17" r="15" fill="#ffedb0"/>'+landscape+'</g>':''}`;
        case 'home':return `${rect(-58,-13,116,84,4,'#ffc591')}
            <path d="M-61 -9V-22L0 -66L61 -22V-9" fill="#ef9b81"/>
            <path d="M-68 -15L0 -68L68 -15" stroke-linejoin="round" stroke-linecap="round" stroke="#ab5260" stroke-width="13" fill="none"/>
            <circle cy="-24" r="18" fill="#a75560"/><circle cy="-24" r="14" fill="${on?'#fff6ac':'#554475'}"/>
            ${[-46,-13,20].map(x=>rect(x,4,26,22,4,'#ffeac0')+rect(x+3,7,20,16,3,'#957398')+rect(x,38,26,25,3,on?'#6a5579':'#fff7aa')).join('')}
            ${on?glow(0,-24,51)+heart(38,-53,.8):glow(0,48,68)}`;
        case 'knit':return `<path d="M0 -46V-51C18 -70 -9 -76 -10 -61M0 -46L54 -23H-54Z" stroke="#f6c78a" fill="none" stroke-width="4"/>
            <path d="M-18 -39L-56 -24L-82 35L-59 48L-43 19V65H43V19L59 48L82 35L56 -24L18 -39Q0 -17 -18 -39" fill="${on?'#95c6be':'#ef9489'}"/>
            <path d="M-21 -38Q0 -12 21 -38M-42 58H42M-74 30L-58 39M74 30L58 39" stroke="${on?'#538b99':'#c9626f'}" stroke-width="9" fill="none"/>
            ${heart(0,10,1.65,'#fff2d0')}`;
        case 'cup':return `${rect(-73,47,146,22,4,'#cf7281')}${rect(-68,51,141,13,3,'#ffe6c0')}${rect(-65,30,133,17,3,'#78aaa4')}${rect(-64,34,126,9,2,'#ffdfa6')}
            <path d="M28 -17Q79 -30 55 6Q45 17 21 14" fill="none" stroke="#ffd698" stroke-width="9"/>
            <path d="M-44 -26H36Q36 30 12 30H-20Q-44 30 -44 -26" fill="${on?'#b6aedc':'#ffdea6'}"/>
            <ellipse cx="-4" cy="-26" rx="40" ry="8" fill="#fff0d1"/><ellipse cx="-4" cy="-25" rx="36" ry="5" fill="#995c54"/>
            <path d="M-17 -39q-8 -9 0 -16t0 -14M5 -40q-7 -7 0 -15" fill="none" stroke="#fff3d8" stroke-width="3" stroke-linecap="round"/>
            ${on?star(-4,1,2):heart(-4,1)}`;
        case 'cats':return cat(on?-30:-55,1,'#ffe2b3')+cat(on?30:55,-1,'#dfb3c9')+
            (on?heart(0,-50,1.4)+heart(-29,-39,.5)+heart(29,-39,.5):heart(0,-20,.9));
        case 'gift':return `${on?heart(0,-17,2.2)+star(-37,-44,1)+star(43,-7,1.3):''}
            ${rect(-54,4,108,65,6,'#de6e78')}${rect(-10,4,20,65,1,'#ffda93')}
            <g transform="${on?'translate(51 -42) rotate(20)':'translate(0)'}">
            <path d="M0 -13C-67 -11 -29 -62 0 -13C29 -62 67 -11 0 -13" stroke="#ffda93" fill="none" stroke-width="8"/>
            ${rect(-62,-13,124,24,5,'#fb9d92')}${rect(-12,-13,24,24,1,'#ffe7a7')}</g>`;
        case 'lamp':return `${on?glow(0,-12,122):''}${rect(-5,2,10,66,3,'#e6a05e')}${rect(-36,59,72,11,5,'#ffc883')}
            <path d="M-34 -49H34L57 11H-57Z" fill="${on?'#fff1b4':'#af89ae'}"/>
            <path d="M-34 -49H34M-57 11H57" stroke="#eaa374" stroke-width="5" stroke-linecap="round"/>
            ${heart(0,-17,1,'#e49482')}`;
        case 'print':return `<g transform="rotate(-9)">${rect(-73,-52,146,117,3,'#fff0d6')}${rect(-64,-43,128,79,1,on?'#a5b7d2':'#ef9b9a')}
            <clipPath id="guide-photo">${rect(-64,-43,128,79,1,'white')}</clipPath>
            <g clip-path="url(#guide-photo)">${on?cat(-31,1,'#ffe2b3')+cat(31,-1,'#ddb1cc'):'<circle cx="-32" cy="-19" r="14" fill="#ffebae"/>'+landscape}</g>
            ${heart(0,50,.75)}${rect(-26,-59,52,16,1,'#ffcf84cc')}</g>`;
        case 'phone':return `${rect(-39,-64,78,135,12,'#f2b099')}${rect(-34,-59,68,125,9,'#493960')}${rect(-15,-55,30,5,2,'#231d41')}
            ${on?rect(-65,-20,130,48,10,'#fff0d6')+heart(-42,4,.9)+'<text x="-20" y="9" fill="#743b59" font-size="15">Missing you</text>':heart(0,4,1.4)}
            ${rect(-13,57,26,3,1,'#ffdfbc')}`;
        }
    }
    const rand=i=>Math.abs(Math.sin(423.8*i+2.8)*43758.5453)%1;
    const bulbs=name!=='lamp'||on;
    const towers=Array.from({length:18},(_,i)=>{
        const x=i*28,y=Math.floor(106+rand(i)*55);
        return rect(x,y,29,118,1,i%2?'#513d77':'#443969')+
            Array.from({length:9},(_,j)=>rand(i*10+j)>.55?rect(x+5+j%3*8,y+7+Math.floor(j/3)*13,3,6,1,'#f7ae9f'):'').join('');
    }).join('');
    return `<svg viewBox="0 0 480 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="guide-sky" x2="0" y2="1"><stop stop-color="#211849"/><stop offset=".46" stop-color="#715599"/><stop offset=".8" stop-color="#ff989d"/></linearGradient>
          <radialGradient id="guide-halo"><stop stop-color="#ffeaa3" stop-opacity=".84"/><stop offset="1" stop-color="#ffb875" stop-opacity="0"/></radialGradient>
          <linearGradient id="guide-drape"><stop stop-color="#3b2454"/><stop offset=".45" stop-color="#8b4e80"/><stop offset=".7" stop-color="#603869"/><stop offset="1" stop-color="#cb7790"/></linearGradient>
        </defs>
        ${rect(0,0,480,240,0,'url(#guide-sky)')}
        ${Array.from({length:46},(_,i)=>star(30+rand(i)*420,rand(i*5+1)*148,i%7 ? .28 : .8)).join('')}
        ${glow(124,86,53)}<path d="M129 65A22 22 0 1 0 145 98A22 22 0 0 1 129 65" fill="#ffe6ae"/>
        ${towers}${[78,162,311,395].map(x=>rect(x,0,7,190,0,'#302348')).join('')}
        ${[0,1].map(i=>`<g transform="${i?'translate(480 0) scale(-1 1)':''}"><path d="M0 0H90Q77 95 31 140Q46 155 45 193H0Z" fill="url(#guide-drape)"/><path d="M0 143L36 134" stroke="#ecae80" stroke-width="8"/></g>`).join('')}
        <path d="M0 6Q120 92 240 15Q360 92 480 6" fill="none" stroke="#342241" stroke-width="2"/>
        ${Array.from({length:18},(_,i)=>{
            const x=(i+.5)*480/18,t=(x%240)/240,y=12*(1-t)**2+194*t*(1-t)+21*t*t;
            return (bulbs?glow(x,y,16):'')+`<circle cx="${x}" cy="${y}" r="3.4" fill="${bulbs?'#fff4b5':'#957787'}"/>`;
        }).join('')}
        ${rect(0,185,480,55,0,'#432845')}${rect(0,185,480,5,0,'#b77278')}
        <g transform="translate(240 113)">${subject()}</g>
        <g transform="translate(69 158)">
         ${[-62,-28,0,28,62].map((v,i)=>`<path transform="rotate(${v})" d="M0 2Q-22 -18 0 -45Q20 -18 0 2" fill="${i%2?'#59998e':'#346577'}"/>`).join('')}
         <path d="M-22 -7H22L17 28H-17" fill="#df827c"/>${rect(-25,-10,50,9,3,'#ffb38f')}
        </g>
        ${rect(374,170,68,15,3,'#ba606a')}${rect(383,157,63,13,3,'#e7ae84')}
        ${rect(398,130,27,27,4,'#ffda9d')}${glow(411,125,37)}<path d="M412 110Q397 129 412 130Q422 128 412 110" fill="#fff8bf"/>
    </svg>`;
}
