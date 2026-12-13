// The old single lamp preference supplies the initial setting for each switch.
const lightLabels={main:'Ceiling light',desk:'Desk lamp',bedside:'Bedside lanterns',reading:'Reading lamp',fairy:'Fairy lights'};
function lightOn(key){
    if(key==='fairy'&&state.decor?.fairyLights==='None')return false;
    return state.lights?.[key]??state.lamp;
}
function applyRoomSettings(patch){
    const before=windowNook();
    const {decor,lights,...settings}=patch;
    if(lights){
        const previous=state.lights||Object.fromEntries(Object.keys(lightLabels).map(k=>[k,state.lamp]));
        state.lights={...previous,...lights};
        state.lamp=Object.values(state.lights).some(Boolean);
    }else if('lamp' in settings)delete state.lights;
    Object.assign(state,settings);
    if(decor)state.decor={...state.decor,...decor};
    if(before!==windowNook())changedLayout();
}
function lightSwitches(){
    if(!isAttic())return '<button class="wide" id="lamp"></button>';
    const switches=Object.entries(lightLabels).map(([key,label])=>
        `<button type="button" data-light="${key}" role="switch" aria-checked="false">${label}<i aria-hidden="true"></i></button>`).join('');
    return `<section class="light-bank" aria-label="Attic lights">
        <div><strong>Attic lights</strong><button id="lamp" type="button"></button></div>
        ${switches}<small id="fairyHint" hidden>Choose a fairy light style in Decorate to use this switch.</small>
    </section>`;
}
function refreshLightSwitches(){
    if(!$('lamp'))return;
    $('theme').value=state.theme;
    if(!isAttic()){
        $('lamp').textContent=state.lamp?'Turn lamp off':'Turn lamp on';
        return;
    }
    const hidden=state.decor?.fairyLights==='None';
    $('fairyHint').hidden=!hidden;
    $('lamp').textContent=Object.keys(lightLabels).some(lightOn)?'All off':'All on';
    for(const button of document.querySelectorAll('[data-light]')){
        const key=button.dataset.light;
        button.disabled=key==='fairy'&&hidden;
        button.setAttribute('aria-checked',String(lightOn(key)));
    }
}
function setupLightSwitches(){
    const change=patch=>{mutate({type:'settings',patch});refreshLightSwitches()};
    $('lamp').onclick=()=>change({lamp:isAttic()?!Object.keys(lightLabels).some(lightOn):!state.lamp});
    for(const button of document.querySelectorAll('[data-light]')){
        const key=button.dataset.light;
        button.onclick=()=>change({lights:{[key]:!lightOn(key)}});
    }
    refreshLightSwitches();
}
