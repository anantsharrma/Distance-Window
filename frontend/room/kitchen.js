function livingKitchen(d){
    const paint={Sage:'#93a590',Ivory:'#e8ceab',Blueberry:'#727a9c'}[d.kitchen]||'#93a590';
    const trim=mix(paint,'#fff5d6',.21),brass='#deae66',oak='#aa7955';
    const counter='#f0d7ae';
    partMesh('kitchen',()=>{
    // Tiled backsplash and recessed panel doors.
    for(let row=0;row<5;row++)for(let i=0;i<12;i++){
        box(.013+i*.321,1.09+row*.169,3.917,.311,.159,.026,(i+3*row)%7?'#eac6ac':'#f2d4bf');
    }
    for(const upper of [false,true]){
        const y=upper?2.30:.47,h=upper?.84:.89,z=upper?3.702:3.563,front=upper?3.49:3.173;
        box(1.545,y,z,3.25,h,upper?.4:.75,paint);
        for(let i=0;i<5;i++){
            const x=.26+i*.644;
            box(x,y,front,.62,h-.036,.049,trim);
            box(x,y,front-.026,.513,h-.164,.028,paint);
            box(x,y+(upper?-.29:.29),front-.06,.172,.03,.045,brass);
        }
    }
    box(1.54,.952,3.552,3.31,.087,.826,counter);
    box(1.54,1.829,3.662,3.26,.068,.48,oak);
    box(1.54,1.786,3.635,3.20,.014,.15,'#ffe8b9');
    // Enamel hob, saucepan, sink and arched faucet.
    roundBox(2.56,1.006,3.53,.83,.031,.55,.013,'#443946',3);
    for(const x of [2.35,2.76]){
        ellipsoid(x,1.028,3.52,.179,.012,.178,'#9f7c68',18,4);
        ellipsoid(x,1.033,3.52,.15,.012,.15,'#4e4446',18,4);
    }
    const roles=kitchenRoles(),potZ=roles?3.33:3.50;
    porcelain(2.36,1.036,potZ,.17,.175,'#bf6958');
    box(2.06,1.18,potZ,.30,.049,.072,oak);
    if(roles){
        // Pull-out oak plinth brings both cooks up to counter height.
        const middle=roles===2?1.905:2.36,width=roles===2?1.68:.77;
        roundBox(middle,cookStep/2,2.89,width,cookStep,.50,.033,oak,3);
        roundBox(middle,cookStep-.024,2.89,width+.029,.049,.51,.019,'#e1ac72',3);
        box(middle,.113,2.63,.207,.026,.034,brass);
        ellipsoid(2.36,1.187,potZ,.155,.012,.155,'#ecaa55',16,6);
        for(let i=0;i<9;i++)ellipsoid(2.36+.109*Math.sin(i*2.4),1.194,potZ+.105*Math.cos(i*2.4),.023,.011,.018,i%2?'#719654':'#e46d46',8,4);
    }else{
        ellipsoid(2.36,1.21,potZ,.174,.052,.174,'#f3c496',16,6);
        box(2.36,1.27,potZ,.076,.059,.076,brass);
    }
    if(roles===2){
        roundBox(1.45,1.016,3.31,.62,.04,.34,.018,'#c18b58',3);
        ellipsoid(1.45,1.044,3.31,.182,.024,.139,'#f4d4a2',16,6);
        for(const x of [1.21,1.69])ellipsoid(x,1.069,3.41,.043,.042,.052,'#ffe1ab',9,5);
    }
    roundBox(.58,1.001,3.52,.79,.022,.55,.01,'#d6b696',2);
    roundBox(.58,1.014,3.52,.69,.019,.45,.008,'#7d7e80',3);
    const faucet=i=>[.58,1.23+.145*Math.sin(i*Math.PI/12),3.696+.127*Math.cos(i*Math.PI/12)];
    box(.58,1.116,3.823,.044,.23,.044,brass);
    for(let i=0;i<12;i++)atticBeam(faucet(i),faucet(i+1),.041,.042,brass);
    livingPlant(1.1,1.0,3.76,.094,'#a75b46');
    });
    partMesh('fridge',()=>{
    // Rounded mint refrigerator, grocery notes and brass handles.
    roundBox(3.50,1.18,2.88,.819,2.36,1.13,.11,paint,5);
    for(const [y,h] of [[.44,.81],[1.62,1.49]]){
        roundBox(3.107,y,2.88,.172,h,1.091,.079,trim,4);
        roundBox(3.004,y,2.459,.059,h*.57,.061,.027,brass,3);
    }
    for(let i=0;i<3;i++){
        box(3.013,1.39+.16*i,2.78+i*.125,.018,.215,.182,i?'#ffe6b0':'#eda6a2');
        ellipsoid(2.99,1.48+.16*i,2.78+i*.125,.022,.037,.037,i?'#bc6859':'#95a389',8,5);
    }
    });
    partMesh('coffee',()=>{
    box(3.52,.48,1.71,.75,.93,1.08,paint);
    box(3.52,.97,1.71,.82,.077,1.14,counter);
    roundBox(3.42,1.21,1.55,.39,.427,.49,.084,'#c47b67',4);
    box(3.219,1.206,1.55,.038,.24,.33,'#4e4149');
    box(3.14,1.045,1.55,.208,.04,.37,oak);
    porcelain(3.129,1.065,1.55,.073,.11,'#ffdbac');
    });
    partMesh('dining',()=>{
    // Dining table and pendant.
    roundBox(-2.21,.896,2.71,1.25,.104,1.31,.049,'#c99163',5);
    roundBox(-2.21,.471,2.71,.244,.86,.244,.09,oak);
    roundBox(-2.21,.086,2.71,.71,.12,.75,.056,oak);
    box(-2.21,.951,2.71,.24,.006,1.305,'#cb8d82');
    livingPlant(-2.21,.96,2.965,.115,'#edd5a8',true);
    if(activePair()==='Dinner for two'){
        porcelain(-2.21,.96,2.44,.056,.116,'#f9c891');
        ellipsoid(-2.21,1.103,2.44,.016,.037,.016,'#ffe495',10,5);
        for(const x of [-2.58,-1.84])porcelain(x,.95,2.98,.062,.116,'#bc8295');
    }
    for(let i=0;i<2;i++){
        const [x,z]=diningChairs[i],sign=i?1:-1;
        for(const a of [-1,1])for(const b of [-1,1])box(x+.206*a,.25,z+.23*b,.054,.49,.054,oak);
        box(x-sign*.206,.193,z,.051,.055,.49,oak);
        roundBox(x,.488,z,.55,.127,.63,.054,oak,4);
        roundBox(x,.641,z,.54,.198,.59,.04,trim,4);
        roundBox(x+sign*.241,.969,z,.091,.74,.58,.042,oak,4);
        ellipsoid(x-sign*.49,.958,z,.184,.012,.201,trim,16,4);
        ellipsoid(x-sign*.49,.966,z,.153,.013,.174,'#fae1b8',16,4);
    }
    box(-2.21,2.97,2.71,.023,1, .023,oak);
    linenShade(-2.21,2.17,2.71,.366,.36,'#f3c381');
    });
}
