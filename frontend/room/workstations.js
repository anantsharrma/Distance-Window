// Work surfaces, chairs and wrist targets share room-space coordinates.
const deskStations=[2.06,3.12];
const deskSeatZ=-2.48, deskPaperZ=-2.85, deskLaptopZ=-2.91;
function deskMode(slot){
    const activity=current(state.avatars[slot]),invitation=state.interaction;
    const together=invitation?.status==='accepted'&&invitation.until>Date.now()?invitation.kind:null;
    if(together&&together!=='Study together')return 'type';
    if(activity==='In college')return 'write';
    return activity==='Studying'||(together==='Study together'&&activity!=='Working')?'read':'type';
}
function drawWorkstation(x,mode,laptop){
    if(mode==='type'){laptop(x,.978,deskLaptopZ);return}
    const z=deskPaperZ,y=.960;
    roundBox(x,y,z,.43,.018,.28,.009,'#a36e7c');
    for(const side of [-1,1]){
        roundBox(x+side*.103,y+.014,z,.199,.018,.259,.008,'#f6e3bf');
        for(let row=0;row<6;row++)box(x+side*.105,y+.024,z-.087+row*.033,.13-(row%3)*.013,.002,.004,'#baada1');
    }
}
function deskHands(anim,k,chest,t,slot){
    const scale=actorScale(slot),seat=deskSeatHeight(slot);
    const keys=anim==='type',writing=anim==='write'&&k===1;
    const targetZ=keys?deskLaptopZ+.075:deskPaperZ+.034;
    const x=writing?.045+.031*Math.sin(t*1.4):k*(keys?.09:.13);
    const y=(keys?1.024+.008*Math.sin(t*2+k):.997+(writing?.004*Math.cos(t*3):0));
    return [[k*.192,chest+.020,.145],[x/scale,(y-seat)/scale,(deskSeatZ-targetZ)/scale]];
}
function deskSeatHeight(slot){return .65-.506*actorScale(slot)}
