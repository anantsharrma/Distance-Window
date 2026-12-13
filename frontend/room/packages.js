// Stored package names are stable. Opening a package uses the existing pair connection.
const roomPackages={living:'Living room',apartment:'Bedroom',attic:'Starlight attic'};
const atticDefaults={wallColor:'#b3805e',floorColor:'#c29570',floorMaterial:'Oak',sofaColor:'#87998b',ceilingColor:'#bc8764'};
const atticOptions={
    nightSky:['Skylight view','Milky Way','Crescent moon','Constellations'],
    loftFlowers:['Rafter garden','Wisteria','Wild roses','Green ivy','None'],
    quilt:['Bed quilt','Sea glass','Dusty rose','Blue dusk'],
    lanterns:['Bedside lanterns','Amber glass','Blush glass','Moonstone']
};
function activePackage(){return state.package||'apartment'}
function isAttic(){return activePackage()==='attic'}
function isLiving(){return activePackage()==='living'}
function floorDefaults(){return isAttic()?atticDefaults:isLiving()?livingDefaults:decorDefaults}
function roomOptions(){
    if(isAttic())return {...atticOptions,...furnishings};
    const {bedFriend,tableCup,tableSnack,...both}=furnishings;
    return isLiving()?{
        television:['TV screen','Moonlit castle','Sunset hills','Off'],
        kitchen:['Kitchen cabinets','Sage','Ivory','Blueberry'],
        ...both,tableCup,tableSnack
    }:{...both,bedFriend};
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
