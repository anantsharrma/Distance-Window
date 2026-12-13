// Optional palettes only change clothes and hair. Keep the name, build, eyes and skin.
const studioLooks={
    'Maple':['Tousled','Flight jacket','#c96932','#54534a','Parachute cargos'],
    'Chai':['Loose bun','Cloud cardigan','#d4ac89','#af796b','Baggy denim'],
    'Midnight':['Quiff','Hoodie','#444251','#303242','Balloon sweats'],
    'Pearl':['Waves','Weekend suit','#e4d6cb','#d4bca6','Wide pleats'],
    'Cocoa':['Blunt bob','Pullover','#a4563b','#443948','Slim trousers']
};
function characterEditor(avatar,slot){
    const a={...avatar,...avatarAppearance(avatar,slot)};
    function select(id,label,choices){
        return '<div><label for="'+id+'">'+label+'</label><select id="'+id+'">'+choices.map(v=>'<option'+(v===a[id]?' selected':'')+'>'+v+'</option>').join('')+'</select></div>';
    }
    return '<h2>Your character</h2><div id="studioMount"><button type="button" id="studioZoom" aria-pressed="false">Close-up</button></div>'+
        '<div class="studioTools"><label for="studioAngle">Rotate</label><input id="studioAngle" type="range" min="-180" max="180" value="-12"><select id="studioPose" aria-label="Preview animation"><option>Stand</option><option>Walk</option><option>Wave</option><option>Dance</option><option>Music</option><option>Thinking</option></select></div>'+
        '<div class="lookStrip" aria-label="Outfit ideas">'+Object.keys(studioLooks).map(name=>'<button type="button" data-look-preset="'+name+'">'+name+'</button>').join('')+'</div>'+
        '<label for="name">Name</label><input id="name" maxlength="24" value="'+esc(a.name)+'"><div class="two">'+
        select('characterType','Character type',a.characterType==='Current style'?['Current style','Female','Male']:['Female','Male'])+select('build','Build',buildChoices[a.characterType])+select('stature','Height',Object.keys(avatarHeights))+
        select('style','Hair',hairOptions)+select('outfit','Top',wardrobe)+select('bottoms','Bottoms',bottoms)+
        '</div><div class="studioColors">'+[['skin','Skin'],['hair','Hair'],['eyes','Eyes'],['shirt','Top'],['pants','Bottoms']].map(([id,label])=>
            '<label>'+label+'<input type="color" id="'+id+'" value="'+esc(a[id])+'"></label>').join('')+
        '</div><label class="glassesOption"><input id="glasses" type="checkbox" '+(a.glasses?'checked':'')+'> Glasses</label><button id="saveAvatar" class="wide">Save character</button>';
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
        const v=Object.fromEntries(['build','stature','style','outfit','bottoms','skin','hair','eyes','shirt','pants'].map(id=>[id,$(id).value]));
        if($('characterType').value!=='Current style')v.characterType=$('characterType').value;
        return {...v,name:$('name').value.trim()||a.name,glasses:$('glasses').checked};
    }
    $('characterType').oninput=e=>{
        const type=e.target.value,build=$('build'),previous=build.value,choices=buildChoices[type];
        build.replaceChildren(...choices.map(name=>new Option(name,name)));
        build.value=choices.includes(previous)?previous:type==='Male'?'Athletic':choices[0];
    };
    let draft=values(),last=-100;
    const mount=$('studioMount'),zoom=$('studioZoom');
    let portrait=false;
    zoom.onclick=()=>{
        portrait=!portrait;last=-100;
        zoom.setAttribute('aria-pressed',String(portrait));
        zoom.textContent=portrait?'Full view':'Close-up';
    };
    for(const button of mount.parentElement.querySelectorAll('[data-look-preset]')){
        button.onclick=()=>{
            const preset=studioLooks[button.dataset.lookPreset];
            ['style','outfit','shirt','pants','bottoms'].forEach((key,i)=>$(key).value=preset[i]);
            draft=values();last=-100;
        };
    }
    mount.parentElement.querySelectorAll('input,select').forEach(control=>control.addEventListener('input',()=>{draft=values();last=-100}));
    function frame(now){
        if(panel!=='avatar'||!mount.isConnected)return;
        if(!document.hidden&&now-last>=40){
            last=now;
            const anim={Walk:'walk',Wave:'wave',Stand:'idle',Dance:'dance',Music:'music',Thinking:'reflect'}[$('studioPose').value];
            const phase=now*.001*(anim==='walk'?6:2.5), yaw=Number($('studioAngle').value)*Math.PI/180;
            const w=Math.max(1,Math.round(surface.clientWidth*Math.min(devicePixelRatio,1.6))),h=Math.max(1,Math.round(surface.clientHeight*Math.min(devicePixelRatio,1.6)));
            if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
            if(draw){
                context.viewport(0,0,w,h);context.enable(context.DEPTH_TEST);context.clearColor(0,0,0,0);context.clear(context.COLOR_BUFFER_BIT|context.DEPTH_BUFFER_BIT);
                const scale=avatarHeights[draft.stature];
                const y=portrait?1.108*scale:.708*scale,dist=(portrait?.90:1.94)*scale;
                const view=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,-y,-dist,1]);
                draw({phase,p:[0,0,0],tilt:0,heading:yaw},draft,anim,1,[1,1,1],me,'Day',mul(perspective(.76,w/h),view));
            }else{
                const ctx=surface.getContext('2d'),size=Math.min(w,h);
                ctx.clearRect(0,0,w,h);ctx.save();ctx.translate((w-size)/2,(h-size)/2);ctx.scale(size/w,size/h);
                if(portrait){ctx.translate(-w*.38,-h*.05);ctx.scale(1.76,1.76)}
                drawSprite(ctx,draft,anim,Math.floor(phase*6),1,phase,yaw<0?-1:1,Math.cos(yaw)<-.6?2:Math.abs(Math.sin(yaw))>.6?1:0);ctx.restore();
            }
        }
        studioFrame=requestAnimationFrame(frame);
    }
    studioFrame=requestAnimationFrame(frame);
    $('saveAvatar').onclick=()=>{if(cloudMode&&!sync){panel='settings';renderPanel();toast('Sign in to save your character');return}
        mutate({type:'avatar',slot:me,patch:values()});toast('Character updated');renderPanel()};
}
