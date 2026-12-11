// Stored package names are stable. Opening a package uses the existing pair connection.
const roomPackages={apartment:'Apartment',attic:'Starlight attic'};
const atticDefaults={wallColor:'#b3805e',floorColor:'#c29570',floorMaterial:'Oak',sofaColor:'#87998b',ceilingColor:'#bc8764'};
const atticOptions={
    nightSky:['Skylight view','Milky Way','Crescent moon','Constellations'],
    loftFlowers:['Rafter garden','Wisteria','Wild roses','Green ivy','None'],
    quilt:['Bed quilt','Sea glass','Dusty rose','Blue dusk'],
    lanterns:['Bedside lanterns','Amber glass','Blush glass','Moonstone']
};
function activePackage(){return state.package||'apartment'}
function isAttic(){return activePackage()==='attic'}
function roomOptions(){return isAttic()?{...atticOptions,...furnishings}:furnishings}
function packageControls(){
    if(!sync)return '';
    const next=isAttic()?'apartment':'attic';
    return '<section class="room-package"><h3>Shared room</h3><strong>'+roomPackages[activePackage()]+'</strong>'+
        '<p>Switch together. Your furniture, photos and letters will be here when you return.</p>'+
        '<button class="wide" data-package="'+next+'">Move to '+roomPackages[next]+'</button></section>';
}
function visitChanged(){
    delivery=null;letterFlow=null;
    if($('postbox').open)$('postbox').close();
    clearPhotoTextures();outsideKey='';decorKey='';quiltKey='';quiltVertices=[];
    resetView();
    if(panel)renderPanel();
    toast('You’re in the '+roomPackages[activePackage()]);
}
function atticQuilt(d){return {'Sea glass':'#89b6aa','Dusty rose':'#c58b99','Blue dusk':'#8291ba'}[d.quilt]||'#89b6aa'}
