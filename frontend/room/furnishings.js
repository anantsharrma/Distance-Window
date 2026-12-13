const furnishings={
    curtainPosition:['Curtain position', 'Open', 'Half open', 'Closed'],
    curtainFabric:['Curtain fabric', 'Sage linen', 'Rose velvet', 'Lavender gingham'],
    curtainTrim:['Curtain decoration', 'Gold piping', 'Pearl fringe', 'Plain hem'],
    wallPattern:['Wallpaper', 'Botanical sprigs', 'Pinstripes', 'Starlight', 'Plain'],

    sofaFriend:['Sofa plushie','Sleepy cat','Honey bear','Rose rabbit','None'],
    pillows:['Sofa pillows','Classic pair','Cloud cushions','Daisy cushions','None'],
    bedFriend:['Foot of the bed','None','Honey bear','Rose rabbit'],
    shelfPlant:['Bookshelf greenery','Trailing ivy','Flowering vine','None'],
    tableSnack:['Coffee table treats','Biscuits','Strawberries','Macarons','None'],
    tableCup:['Coffee table drink','Coffee','Matcha','Hot chocolate','None'],
    fairyLights:['Fairy light style','Warm white','Lavender','Peach and mint','None']
};
function furnishingOptions(d){
    return '<h3>Room objects</h3>'+Object.entries(roomOptions()).map(([key,[label,...choices]])=>
        '<label for="item-'+key+'">'+label+'</label><select id="item-'+key+'" data-furnishing="'+key+'">'+
        choices.map(choice=>'<option'+((d[key]||choices[0])===choice?' selected':'')+'>'+choice+'</option>').join('')+'</select>').join('');
}
// Build in local space with the soles at y=0 and the face looking along +Z.
// The parent furniture (including the window nook) applies its own turn last.
function plush(kind,x,y,z,scale=1,yaw=0){
    if(kind==='None')return;
    const first=verts.length;
    function puff(x,y,z,w,h,d,c,roll=0){
        ellipsoid(x,y,z,w,h,d,c,12,8,roll);
    }
    const ink='#4f3841',blush='#ea9a91';
    if(kind==='Sleepy cat'){
        const cream='#f8dfbc',ginger='#d9956c';
        puff(0,.126,-.035,.185,.132,.167,cream);
        puff(.012,.215,.05,.153,.132,.133,cream);
        puff(-.072,.063,.117,.112,.045,.051,ginger,-.18);
        for(const k of [-1,1]){
            puff(.114*k,.044,.091,.063,.048,.079,cream);
            puff(.095*k,.315,.054,.048,.084,.043,ginger,-k*.31);
            puff(.095*k,.325,.083,.027,.047,.017,blush,-k*.31);
            puff(.012+.085*k,.20,.158,.024,.011,.012,blush);
            for(const j of [-1,1])puff(.012+.054*k+.012*j,.233,.173,.015,.005,.007,ink,j*.32);
            puff(.012+k*.034,.322,.12,.012,.029,.012,ginger,k*.25);
        }
        puff(.012,.208,.183,.014,.009,.007,'#a76767');
    }else{
        const rabbit=kind==='Rose rabbit',fur=rabbit?'#d9a8ac':'#c3986a',cream=rabbit?'#f2d7cf':'#e9cb9d';
        puff(0,.164,0,.16,.17,.13,fur);puff(0,.33,.018,.156,.136,.129,fur);
        for(const k of [-1,1]){
            puff(k*.100,.447,.010,rabbit?.045:.061,rabbit?.128:.058,.042,fur,-k*.17);
            puff(k*.100,.449,.043,rabbit?.024:.036,rabbit?.094:.032,.012,cream,-k*.17);
            puff(k*.060,.354,.136,.013,.015,.010,ink);
            puff(k*.060-.003,.359,.145,.004,.004,.003,'#fff1cd');
            puff(k*.09,.321,.122,.024,.012,.009,blush);
            puff(k*.147,.204,.024,.058,.091,.063,fur,-k*.30);
            puff(k*.099,.049,.079,.069,.052,.075,cream);
            puff(k*.047,.218,.123,.054,.033,.021,rabbit?'#9668a4':'#719e86',k*.31);
        }
        puff(0,.298,.137,.055,.036,.026,cream);puff(0,.318,.160,.020,.013,.010,'#75515a');
        puff(0,.22,.148,.021,.02,.014,'#efb563');
    }
    const c=Math.cos(yaw)*scale,s=Math.sin(yaw)*scale;
    for(let j=first;j<verts.length;j+=6){
        const u=verts[j],v=verts[j+2];
        verts[j]=x+c*u+s*v;verts[j+1]=y+verts[j+1]*scale;verts[j+2]=z+c*v-s*u;
    }
}

function sofaDetails(d){
    const living=isLiving(),loft=isAttic(),toy=d.sofaFriend||'Sleepy cat';
    // Leave the centre seats and the draped throw free, even during paired poses.
    if(living)plush(toy,.159,.765,.425,.84,-2.64);
    else if(loft)plush(toy,-3.465,.755,-2.566,.86,.53);
    else plush(toy,-3.69,1.04,-2.63,.84,.60);
    const kind=d.pillows||'Classic pair';
    if(kind==='None')return;
    const seat=living?.765:loft?.755:.75;
    const z=living?.716:loft?-3.064:-2.916,front=living?-1:1;
    for(const k of [-1,1]){
        const x=living?-.74+k*.70:-2.65+k*.545;
        if(kind==='Daisy cushions'){
            for(let j=0;j<6;j++){
                const a=j*Math.PI/3;
                ellipsoid(x+.13*Math.cos(a),seat+.213+.13*Math.sin(a),z,.105,.102,.10,'#f2d8bd',12,8);
            }
            ellipsoid(x,seat+.213,z+front*.07,.098,.095,.07,'#e7b770',12,8);
        }else if(kind==='Cloud cushions'){
            for(const [dx,dy,r] of [[-.15,0,.12],[0,.04,.16],[.15,0,.12]])
                ellipsoid(x+dx,seat+.12+dy,z,r,r,.128,'#eee1d3',14,9);
        }else if(k<0)ellipsoid(x,seat+.254,z,.26,.26,.13,'#ebc1a7');
        else roundBox(x,seat+.215,z,.44,.44,.23,.11,'#afa0c4');
    }
}
function shelfGreenery(kind){
    if(kind==='None')return;
    roundBox(3.40,2.78,.73,.30,.22,.32,.035,'#b37d74',4);
    box(3.40,2.90,.73,.27,.018,.27,'#5c4549');
    for(let i=0;i<12;i++){
        const z=.75+.08*Math.sin(i*.65),y=2.83-i*.074;
        ribbonStem([3.12,y,z],[3.12,y-.08,.75+.08*Math.sin((i+1)*.65)],.012,'#74805e');
        ellipsoid(3.105,y,z+(i%2?.056:-.056),.040,.078,.057,i%2?'#95ab7a':'#7a9169',9,5,i%2?.48:-.48);
        if(kind==='Flowering vine'&&i%3===0)for(let j=0;j<5;j++){
            const a=j*2*Math.PI/5;ellipsoid(3.075,y+.036*Math.sin(a),z+.036*Math.cos(a),.020,.031,.031,'#e1a8b7',8,5);
        }
    }
}
function tableSettings(d){
    const snack=d.tableSnack||'Biscuits',cup=d.tableCup||'Coffee';
    if(cup!=='None'){
        keepsake('Coffee',.47,.75,-.28);
        if(cup!=='Coffee'){
            // The beverage sits inside the same ceramic rim as the original mug.
            ellipsoid(.47,.919,-.28,.078,.005,.078,cup==='Matcha'?'#9aaf75':'#855b50',16,6);
        }
    }
    if(snack==='None')return;
    roundBox(.57,.765,-.774,.35,.05,.27,.02,'#ebc5ab');
    for(let i=0;i<3;i++){
        const x=.47+i*.097,z=-.774+.040*(i%2);
        if(snack==='Macarons'){
            const c=['#c396ad','#a5b58b','#dbb18a'][i];
            for(const [y,h,col] of [[.809,.019,c],[.83,.013,'#efcfb6'],[.850,.021,c]])
                ellipsoid(x,y,z,.051,h,.045,col,12,6);
        }else if(snack==='Strawberries'){
            ellipsoid(x,.84,z,.047,.058,.046,'#c86673',12,7);
            for(let j=0;j<4;j++){const a=j*Math.PI/2;ellipsoid(x+.025*Math.cos(a),.891,z+.025*Math.sin(a),.025,.009,.024,'#81a078',8,4)}
        }else ellipsoid(x,.84,z,.059,.049,.060,'#e9b577',10,6);
    }
}
function fairyPalette(kind){
    return kind==='Lavender'?['#ddbbff','#c7ccff']:kind==='Peach and mint'?['#ffc9ab','#bfe4c9']:['#ffdc9f','#ffe5b0'];
}
function windowLights(kind){
    if(kind==='None')return;
    const colors=fairyPalette(kind);
    const pos=i=>{
        const x=-3.82+i*.4, height=isAttic()?Math.min(roofY(x)-.28,3.38):3.25;
        return [x,height-.12*Math.sin(i*Math.PI/5)**2,-3.78];
    };
    for(let i=0;i<20;i++){
        const p=pos(i);
        if(i<19)ribbonStem(p,pos(i+1),.008,'#9b8282');
        atticBulb(p[0],p[1]-.031,p[2],colors[i%2]);
    }
}
