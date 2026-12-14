// Progress belongs to this browser and viewer, never the other room member.
const homeGuide=(()=>{
    const dialog=document.getElementById('homeGuide');
    const release=document.documentElement.dataset.release||'source';
    const memory=new Map();
    let storageKey='',page=0,topics=false,changed=false,demonstrating=false,shownToGuest=false;
    let generation=0;
    function read(key){
        try{return JSON.parse(localStorage.getItem(key))||memory.get(key)}
        catch{return memory.get(key)}
    }
    function save(key=storageKey){
        if(!key)return;
        const record={release,page};
        memory.set(key,record);
        try{localStorage.setItem(key,JSON.stringify(record))}catch{}
    }
    function close(done=false){
        if(done)page=0;
        save();
        dialog.close();
        $('moreActions').focus({preventScroll:true});
    }
    function preview(){
        const chapter=homeChapters[page];
        $('guideTry').innerHTML=guidePicture(chapter.art,demonstrating)+
            '<span>'+chapter.action[Number(demonstrating)]+'</span>';
    }
    function showScrollHint(){
        const scroll=$('guideScroll');
        $('guideHint').textContent=scroll.scrollHeight-scroll.clientHeight-scroll.scrollTop>6?'Scroll for more ↓':'Examples only';
    }
    function draw(){
        const chapter=homeChapters[page],last=page===homeChapters.length-1;
        $('guidePage').hidden=topics;
        $('guideIndex').hidden=!topics;
        $('guideTopics').textContent=topics?'Back to guide':'Topics';
        $('guideBack').hidden=topics||page===0;
        $('guideNext').textContent=topics?'Start from the beginning':last?'Finish tour':'Next  →';
        $('guideCount').textContent=topics?'All topics':(page+1)+' / '+homeChapters.length;
        $('guideProgress').style.width=(page+1)*100/homeChapters.length+'%';
        $('guideNote').textContent=topics?'Jump to any chapter':page===0&&changed?'App updated · Home tour':'Distance Window · Home tour';
        if(topics){
            $('guideIndex').innerHTML='<h2>Explore your home</h2>'+homeChapters.map((entry,i)=>
                '<button data-chapter="'+i+'" '+(i===page?'aria-current="step"':'')+'><span>'+String(i+1).padStart(2,'0')+'</span>'+entry.topic+'</button>').join('');
        }else{
            demonstrating=false;
            preview();
            $('guideTitle').textContent=chapter.title;
            $('guidePath').innerHTML=chapter.path;
            $('guideText').innerHTML=sync&&chapter.paired?chapter.paired:chapter.text;
            $('guideTip').textContent=chapter.tip;
            save();
        }
        $('guideScroll').scrollTop=0;
        if(dialog.open)showScrollHint();
        $('guideLive').textContent=topics?'Topics':(page+1)+' of '+homeChapters.length+'. '+chapter.title;
    }
    function go(i){
        if(i<0||i>=homeChapters.length)return;
        page=i;topics=false;
        draw();
        if(document.activeElement===document.body||!dialog.contains(document.activeElement)||document.activeElement.hidden)
            $('guideNext').focus({preventScroll:true});
    }
    function open(){
        if(dialog.open||travel||delivery||document.querySelector('dialog[open]'))return;
        const record=read(storageKey);
        changed=Boolean(record&&record.release!==release);
        page=record?.release===release&&homeChapters[record.page]?record.page:0;
        topics=false;
        if(!account)shownToGuest=true;
        resetWalking();
        dismissRoomMenus();
        draw();
        dialog.showModal();
        showScrollHint();
        $('guideNext').focus({preventScroll:true});
    }
    async function welcome({login=false}={}){
        const epoch=++generation;
        let id='guest';
        if(account){
            const name=account.username;
            if(crypto.subtle){
                const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('dw-guide/'+name));
                id=Array.from(new Uint8Array(bytes).slice(0,12),b=>b.toString(16).padStart(2,'0')).join('');
            }else id='local-member';
            if(epoch!==generation||account?.username!==name)return;
        }
        storageKey='dw-home-guide-'+id;
        const record=read(storageKey);
        // Don't show a second tour immediately after the guest tour on sign-in.
        if(login&&shownToGuest){
            shownToGuest=false;
            if(record?.release!==release)save();
            return;
        }
        if(record?.release===release)return;
        // Notification destinations and account verification take precedence.
        if(!login&&['gifts','together'].includes(new URLSearchParams(location.search).get('view')))return;
        if($('accountDialog').open){
            $('accountDialog').addEventListener('close',()=>{if(epoch===generation)welcome()},{once:true});
            return;
        }
        if(document.activeElement?.matches('input, textarea, select'))return;
        open();
    }
    function signOut(){
        generation++;
        if(dialog.open)close();
        storageKey='dw-home-guide-guest';
        shownToGuest=false;
    }
    function setup(){
        $('guideLaunch').onclick=open;
        $('guideScroll').onscroll=showScrollHint;
        window.addEventListener('resize',()=>{if(dialog.open)showScrollHint()});
        $('guideClose').onclick=()=>close();
        dialog.oncancel=e=>{e.preventDefault();close()};
        $('guideTry').onclick=()=>{demonstrating=!demonstrating;preview()};
        $('guideTopics').onclick=()=>{topics=!topics;draw()};
        $('guideIndex').onclick=e=>{
            const target=e.target.closest('[data-chapter]');
            if(target){go(Number(target.dataset.chapter));$('guideNext').focus({preventScroll:true})}
        };
        $('guideBack').onclick=()=>go(page-1);
        $('guideNext').onclick=()=>{
            if(topics)go(0);
            else if(page===homeChapters.length-1)close(true);
            else go(page+1);
        };
        dialog.addEventListener('keydown',e=>{
            if(topics||e.altKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
            e.preventDefault();
            go(page+(e.key==='ArrowRight'?1:-1));
        });
        let touch;
        dialog.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
        dialog.addEventListener('touchend',e=>{
            if(!touch||topics)return;
            const end=e.changedTouches[0],dx=end.clientX-touch.clientX,dy=end.clientY-touch.clientY;
            touch=null;
            if(Math.abs(dx)>58&&Math.abs(dx)>2*Math.abs(dy))go(page+(dx<0?1:-1));
        },{passive:true});
    }
    return {setup,welcome,signOut,interrupt(){if(dialog.open)close()}};
})();
