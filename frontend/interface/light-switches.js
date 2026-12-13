const roomLights={
    apartment:{main:'Ceiling pendant',desk:'Desk lamp',reading:'Reading lamp',bedside:'Bedside lamp',
        ladder:'Ladder light',fairy:'Window fairy lights'},
    attic:{main:'Ceiling pendant',desk:'Desk lamp',reading:'Reading lamp',bedside:'Bed lantern · left',
        lantern:'Bed lantern · right',fairy:'Desk fairy lights',roof:'Skylight fairy lights',shelf:'Bed fairy lights'},
    living:{main:'Ceiling light',reading:'Floor lamp',sofa:'Sofa lamp',gallery:'Sideboard lamp',dining:'Dining pendant',
        kitchen:'Kitchen worktop',steps:'Step lights',stairs:'Stair rail fairy lights',fairy:'TV stars',
        arch:'Kitchen arch lights',garland:'Sideboard fairy lights'}
};
const strands=new Set(['fairy','roof','shelf','stairs','arch','garland']);
const legacyGroup={lantern:'bedside',roof:'fairy',shelf:'fairy'};
function lightLabels(){return roomLights[activePackage()]}
function switchValue(key){return state.lights?.[key]??state.lights?.[legacyGroup[key]]??state.lamp}
function lightOn(key){
    return !(strands.has(key)&&state.decor?.fairyLights==='None')&&switchValue(key);
}
function applyRoomSettings(patch){
    const before=windowNook();
    const {decor,lights,...settings}=patch;
    if(lights){
        const previous=Object.fromEntries(Object.keys(lightLabels()).map(k=>[k,switchValue(k)]));
        state.lights={...previous,...lights};
        state.lamp=Object.values(state.lights).some(Boolean);
    }else if('lamp' in settings)delete state.lights;
    Object.assign(state,settings);
    if(decor)state.decor={...state.decor,...decor};
    if(before!==windowNook())changedLayout();
}
function lightSwitches(){
    const switches=Object.entries(lightLabels()).map(([key,label])=>
        `<button type="button" data-light="${key}" role="switch" aria-checked="false">${label}<i aria-hidden="true"></i></button>`).join('');
    return `<section class="light-bank" aria-label="${roomPackages[activePackage()]} lights">
        <div><strong>${roomPackages[activePackage()]} lights</strong><button id="lamp" type="button"></button></div>
        ${switches}<small id="fairyHint" hidden>Choose a fairy light style in Decorate to use this switch.</small>
    </section>`;
}
function refreshLightSwitches(){
    if(!$('lamp'))return;
    $('theme').value=state.theme;
    const hidden=state.decor?.fairyLights==='None';
    $('fairyHint').hidden=!hidden;
    $('lamp').textContent=Object.keys(lightLabels()).some(lightOn)?'All off':'All on';
    for(const button of document.querySelectorAll('[data-light]')){
        const key=button.dataset.light;
        button.disabled=strands.has(key)&&hidden;
        button.setAttribute('aria-checked',String(lightOn(key)));
    }
}
function setupLightSwitches(){
    const change=patch=>{mutate({type:'settings',patch});refreshLightSwitches()};
    $('lamp').onclick=()=>change({lamp:!Object.keys(lightLabels()).some(lightOn)});
    for(const button of document.querySelectorAll('[data-light]')){
        const key=button.dataset.light;
        button.onclick=()=>change({lights:{[key]:!lightOn(key)}});
    }
    refreshLightSwitches();
}
