// This file is inlined and integrity-pinned before the room bundles load.
// The recovery UI must work even if no other script loads.
window.roomSafety=(()=>{
    const get=id=>document.getElementById(id);
    const form=get('reportForm'),report=get('reportDialog'),recovery=get('recoveryDialog');
    const release=document.documentElement.dataset.release;
    let failed=false,nonce='',sent=false;
    async function post(action,fields){
        const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
        try{
            const r=await fetch('/api/'+action,{method:'POST',cache:'no-store',credentials:'omit',
                signal:controller.signal,headers:{'Content-Type':'application/json','X-DW-Support':'1'},
                body:JSON.stringify({release,...fields})});
            if(r.status===429)return {limit:true};
            if(!r.ok)throw Error();
            return await r.json();
        }finally{clearTimeout(timer)}
    }
    function fail(kind){
        if(failed)return;
        failed=true;
        get('recoveryCopy').textContent=kind==='graphics'?'The graphics stopped responding. Try simpler graphics or reload the room.':
            'We couldn’t keep the room open. Check your connection and try again.';
        if(!recovery.open)recovery.showModal();
        // Send only a fixed category and release ID. Never send a stack, URL or user content.
        if(location.protocol==='https:'||location.hostname==='localhost')
            post('incident',{kind}).catch(()=>{});
    }
    function openReport(){
        if(report.open)return;
        if(sent){form.reset();sent=false;nonce='';get('reportSend').disabled=false}
        get('reportStatus').textContent='';
        report.showModal();
    }
    get('reportLaunch').onclick=()=>{get('moreActions').click();openReport()};
    get('reportCrash').onclick=openReport;
    get('reportClose').onclick=()=>report.close();
    get('retryRoom').onclick=()=>location.reload();
    get('safeGraphics').onclick=()=>{
        const url=new URL(location.href);
        url.searchParams.set('safe','1');
        if(url.href===location.href)location.reload();else location.replace(url);
    };
    get('dismissCrash').onclick=()=>recovery.close();
    form.onsubmit=async e=>{
        e.preventDefault();
        const detail=get('reportDetail').value.trim(),status=get('reportStatus'),button=get('reportSend');
        if(button.disabled)return;
        if(detail.length<10){status.textContent='Please include at least 10 characters.';return}
        button.disabled=true;
        status.textContent='Saving your report…';
        try{
            nonce||=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
            const result=await post('bug-report',{kind:get('reportKind').value,detail,nonce});
            if(result.limit){status.textContent='Report limit reached. Please try again later.';return}
            if(!result.queued)throw Error();
            sent=true;
            form.reset();
            status.textContent='Saved for delivery to the developer. Reference '+result.reference+'.';
        }catch{status.textContent='Couldn’t confirm delivery. Keep this window open and try again when connected.'}
        finally{button.disabled=sent}
    };
    get('world').addEventListener('webglcontextlost',event=>{event.preventDefault();fail('graphics')});
    window.addEventListener('error',e=>{
        if(e.target?.tagName==='SCRIPT')fail('startup');
        else if(e instanceof ErrorEvent&&(!e.filename||e.filename.startsWith(location.origin+'/')))fail('browser');
    },true);
    window.addEventListener('unhandledrejection',e=>{
        if(e.reason?.name!=='AbortError')fail('browser');
    });
    function connection(lost){
        get('networkWarning').hidden=!(lost||!navigator.onLine);
    }
    window.addEventListener('offline',()=>connection(true));
    window.addEventListener('online',()=>connection(false));
    connection(false);
    return {fail,connection,limited:new URLSearchParams(location.search).get('safe')==='1'};
})();
