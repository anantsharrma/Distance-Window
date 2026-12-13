let panelOpener='roomActions';
function focusRoomControl(){const button=$(panelOpener);(button&&!button.hidden?button:$('roomActions')).focus()}
function setupRoomControls(){
    const launcher=$('roomActions'),more=$('moreActions'),actions=$('actionTray'),tools=$('viewMenu');
    const mappings=[[launcher,actions],[more,tools]];
    function dismiss(){for(const [button,tray] of mappings){button.setAttribute('aria-expanded','false');tray.hidden=true}
        document.body.classList.remove('tray-open')}
    for(const [button,tray] of mappings){
        button.onclick=()=>{
            const opening=tray.hidden;dismiss();
            if(opening){button.setAttribute('aria-expanded','true');tray.hidden=false;document.body.classList.add('tray-open');if(tray===tools)updatePeople()}
        };
    }
    function choose(name,origin){
        $('toast').hidden=true;
        panelOpener=name==='floors'?'floorButton':origin;
        dismiss();panel=name;renderPanel();$('panel').querySelector('[data-close]')?.focus({preventScroll:true});
    }
    document.querySelectorAll('[data-panel]').forEach(button=>button.onclick=()=>choose(button.dataset.panel,tools.contains(button)?more.id:launcher.id));
    $('status').onclick=()=>choose('settings',more.id);
    $('inviteNotice').onclick=()=>choose('together','inviteNotice');
    $('showWalk').onchange=e=>{$('movePad').hidden=!e.target.checked;dismiss()};
    $('showNames').onchange=e=>document.body.classList.toggle('show-names',e.target.checked);
    document.addEventListener('pointerdown',e=>{
        if(!mappings.some(([b,tray])=>b.contains(e.target)||tray.contains(e.target)))dismiss();
    });
    document.addEventListener('keydown',e=>{
        if(e.key!=='Escape'||$('postbox').open)return;
        const open=mappings.find(([,tray])=>!tray.hidden);
        if(open){dismiss();open[0].focus();e.stopImmediatePropagation()}
        else if(panel){panel='';renderPanel();focusRoomControl();e.stopImmediatePropagation()}
    },true);
    return dismiss;
}
