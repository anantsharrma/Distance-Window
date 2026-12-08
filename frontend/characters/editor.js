function characterEditor(avatar,slot){
    const a={...avatar,...avatarAppearance(avatar,slot)};
    function select(id,label,choices){
        return '<div><label for="'+id+'">'+label+'</label><select id="'+id+'">'+choices.map(v=>'<option'+(v===a[id]?' selected':'')+'>'+v+'</option>').join('')+'</select></div>';
    }
    return '<h2>Your character</h2><div id="studioMount"></div>'+
        '<div class="studioTools"><label for="studioAngle">Rotate</label><input id="studioAngle" type="range" min="-180" max="180" value="-12"><select id="studioPose" aria-label="Preview animation"><option>Stand</option><option>Walk</option><option>Wave</option></select></div>'+
        '<label for="name">Name</label><input id="name" maxlength="24" value="'+esc(a.name)+'"><div class="two">'+
        select('characterType','Character type',a.characterType==='Current style'?['Current style','Female','Male']:['Female','Male'])+select('build','Build',buildChoices[a.characterType])+select('stature','Height',Object.keys(avatarHeights))+
        select('style','Hair',['Short','Long','Curly','Bun','Layered','Ponytail'])+select('outfit','Outfit',['Pullover','Fitted tee','Academy jacket'])+
        '</div><div class="studioColors">'+[['skin','Skin'],['hair','Hair'],['eyes','Eyes'],['shirt','Top'],['pants','Bottom']].map(([id,label])=>
            '<label>'+label+'<input type="color" id="'+id+'" value="'+esc(a[id])+'"></label>').join('')+
        '</div><label><input id="glasses" type="checkbox" '+(a.glasses?'checked':'')+'> Glasses</label><button id="saveAvatar" class="wide">Save character</button>';
}
let studio=null,studioFrame=0;
function wireCharacterEditor(a){
    cancelAnimationFrame(studioFrame);
    if(!studio){
        const surface=document.createElement('canvas');surface.id='preview';surface.setAttribute('aria-label','Character preview');
        const context=renderCharacter?surface.getContext('webgl',{alpha:true,antialias:true}):null;
        const draw=context&&createCharacterRenderer(context);
        studio={surface:draw?surface:document.createElement('canvas'),context,draw};
        studio.surface.id='preview';studio.surface.setAttribute('aria-label','Character preview');
    }
    const {surface,context,draw}=studio;
    $('studioMount').append(surface);
    function values(){
        const v=Object.fromEntries(['build','stature','style','outfit','skin','hair','eyes','shirt','pants'].map(id=>[id,$(id).value]));
        if($('characterType').value!=='Current style')v.characterType=$('characterType').value;
        return {...v,name:$('name').value.trim()||a.name,glasses:$('glasses').checked};
    }
    $('characterType').oninput=e=>{
        const type=e.target.value,build=$('build'),previous=build.value,choices=buildChoices[type];
        build.replaceChildren(...choices.map(name=>new Option(name,name)));
        build.value=choices.includes(previous)?previous:type==='Male'?'Athletic':choices[0];
    };
    let draft=values(),last=-100;
    const mount=$('studioMount');
    mount.parentElement.querySelectorAll('input,select').forEach(control=>control.addEventListener('input',()=>{draft=values();last=-100}));
    function frame(now){
        if(panel!=='avatar'||!mount.isConnected)return;
        if(!document.hidden&&now-last>=40){
            last=now;
            const anim={Walk:'walk',Wave:'wave',Stand:'idle'}[$('studioPose').value];
            const phase=now*.001*(anim==='walk'?6:2.5), yaw=Number($('studioAngle').value)*Math.PI/180;
            const w=Math.max(1,Math.round(surface.clientWidth*Math.min(devicePixelRatio,1.6))),h=Math.max(1,Math.round(surface.clientHeight*Math.min(devicePixelRatio,1.6)));
            if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
            if(draw){
                context.viewport(0,0,w,h);context.enable(context.DEPTH_TEST);context.clearColor(0,0,0,0);context.clear(context.COLOR_BUFFER_BIT|context.DEPTH_BUFFER_BIT);
                const view=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,-.69,-2.05,1]);
                draw({phase,p:[0,0,0],tilt:0,heading:yaw},draft,anim,1,[1,1,1],me,'Day',mul(perspective(.76,w/h),view));
            }else{
                const ctx=surface.getContext('2d'),size=Math.min(w,h);
                ctx.clearRect(0,0,w,h);ctx.save();ctx.translate((w-size)/2,(h-size)/2);ctx.scale(size/w,size/h);
                drawSprite(ctx,draft,anim,Math.floor(phase*6),1,phase,yaw<0?-1:1,Math.cos(yaw)<-.6?2:Math.abs(Math.sin(yaw))>.6?1:0);ctx.restore();
            }
        }
        studioFrame=requestAnimationFrame(frame);
    }
    studioFrame=requestAnimationFrame(frame);
    $('saveAvatar').onclick=()=>{if(cloudMode&&!sync){panel='settings';renderPanel();toast('Sign in to save your character');return}
        mutate({type:'avatar',slot:me,patch:values()});toast('Character updated');renderPanel()};
}
