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
    fairyLights:['Window fairy lights','Warm white','Lavender','Peach and mint','None']
};
function furnishingOptions(d){
    return '<h3>Room objects</h3>'+Object.entries(roomOptions()).map(([key,[label,...choices]])=>
        '<label for="item-'+key+'">'+label+'</label><select id="item-'+key+'" data-furnishing="'+key+'">'+
        choices.map(choice=>'<option'+((d[key]||choices[0])===choice?' selected':'')+'>'+choice+'</option>').join('')+'</select>').join('');
}
function plush(kind,x,y,z,scale=1){
    if(kind==='None')return;
    if(kind==='Sleepy cat'){sofaCat();return}
    const rabbit=kind==='Rose rabbit',fur=rabbit?'#d9a8ac':'#c3986a',cream=rabbit?'#f2d7cf':'#e9cb9d';
    function puff(dx,dy,dz,w,h,d,c,roll=0){
        ellipsoid(x+dx*scale,y+dy*scale,z+dz*scale,w*scale,h*scale,d*scale,c,14,9,roll);
    }
    puff(0,.16,0,.16,.17,.13,fur);puff(0,.33,.018,.156,.136,.129,fur);
    for(const k of [-1,1]){
        puff(k*.100,.447,.010,rabbit?.045:.061,rabbit?.128:.058,.042,fur,-k*.17);
        puff(k*.100,.449,.043,rabbit?.024:.036,rabbit?.094:.032,.012,cream,-k*.17);
        puff(k*.060,.354,.131,.012,.014,.009,'#513d43');
        puff(k*.147,.204,.024,.058,.091,.063,fur,-k*.30);
        puff(k*.099,.043,.079,.069,.052,.075,cream);
    }
    puff(0,.298,.137,.055,.036,.026,cream);puff(0,.318,.160,.020,.013,.010,'#75515a');
    puff(0,.229,.108,.109,.020,.034,rabbit?'#a48ab1':'#a5b7a2');
}
function sofaPillows(kind){
    if(kind==='None')return;
    for(const [x,color] of [[-3.17,'#ebc1a7'],[-2.16,'#afa0c4']]){
        if(kind==='Daisy cushions'){
            for(let j=0;j<6;j++){let a=j*Math.PI/3;ellipsoid(x+.13*Math.cos(a),.99+.13*Math.sin(a),-3.02,.105,.102,.10,'#f2d8bd',12,8)}
            ellipsoid(x,.99,-2.95,.098,.095,.07,'#e7b770',12,8);
        }else if(kind==='Cloud cushions'){
            for(const [dx,dy,r] of [[-.15,0,.12],[0,.045,.16],[.15,0,.12]])ellipsoid(x+dx,.97+dy,-2.99,r,r,.14,'#eee1d3',14,9);
        }else if(x<-3)ellipsoid(x,.98,-2.99,.33,.32,.17,color);
        else roundBox(x,.94,-2.97,.44,.44,.23,.11,color);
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
    roundBox(.57,.76,-.84,.35,.05,.27,.02,'#ebc5ab');
    for(let i=0;i<3;i++){
        const x=.47+i*.097,z=-.84+.040*(i%2);
        if(snack==='Macarons'){
            const c=['#c396ad','#a5b58b','#dbb18a'][i];
            for(const [y,h,col] of [[.803,.019,c],[.824,.013,'#efcfb6'],[.844,.021,c]])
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
        if(isAttic())atticBulb(p[0],p[1]-.031,p[2],colors[i%2]);
        else ellipsoid(p[0],p[1]-.031,p[2],.036,.049,.036,colors[i%2],10,6);
    }
}
