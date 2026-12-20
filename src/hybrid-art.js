import {motif} from "./evolution-art.js";
// Each recipe is built around one named mechanism. Components share a material
// language with their parents. Dimensions are in tiles, Y is up and +Z faces out.
export function buildHybrid(g,art,stage,kit){
  const {node,cube,cyl,orb,gem,ring,beam,tube,blade,folded,turned,polished,shine,materials,brass,dark,ivory,gold}=kit;
  const {wax,thread,water,poison,feather}=materials;
  const c=art.color,ice=0xb7efff,ember=0xff7629,coal=0x2a2432,sand=0xedb657;
  const tau=2*Math.PI,L=stage-1;
  const pair=fn=>{for(const side of [-1,1])fn(side);};
  function radial(parent,n,y,fn){
    for(let i=0;i<n;i++){
      const p=node(parent,0,y,0);p.rotation.y=tau*i/n;fn(p,i);
    }
  }
  // Tracks specify independent idle amplitude, anticipation and release travel.
  function joint(parent,name,x,y,z,tracks,phase=0){
    const p=node(parent,x,y,z,"joint");p.name=name;
    Object.assign(p.userData,{tracks,phase});return p;
  }
  function outlet(parent,x=0,y=0,z=0){g.userData.source=node(parent,x,y,z);}
  function light(p,x,y,z,r=.074,tint=c){
    return gem(p,r,tint,x,y,z,shine(tint,.49));
  }
  function pane(p,x,y,z,h,w,color,tilt=0){
    const q=node(p,x,y,z);q.rotation.z=tilt;blade(q,h,w,color,.008);return q;
  }
  function droplet(p,x,y,z,r,tint=water){
    const q=node(p,x,y,z);q.scale.setScalar(r);
    turned(q,[[0,0],[.75,.29],[1,.86],[.9,1.44],[.39,2.14],[0,2.85]],tint,polished,12);return q;
  }
  function seal(p,x,y,z,r){
    const q=node(p,x,y,z);
    cyl(q,r,r*1.09,r*.49,wax,0,0,0,12).rotation.x=Math.PI/2;
    ring(q,r*.75,.012,gold,0,0,r*.27,true);
    gem(q,r*.47,gold,0,0,r*.29).scale.z=.31;return q;
  }
  function spool(p,x,y,z,r,h){
    const q=node(p,x,y,z);
    cyl(q,r,r,h,thread,0,0,0,12);
    for(const s of [-1,1])cyl(q,r*1.2,r*1.2,.034,brass,0,s*h*.5,0,12);
    for(let j=0;j<3;j++)ring(q,r,.009,0x64d6b2,0,h*(j-1)*.24,0);
    return q;
  }
  function firepot(p,y,r){
    cyl(p,r,r*.67,.132,coal,0,y,0,8);
    cyl(p,r*.93,r*.93,.031,ember,0,y+.068,0,10,shine(ember,.5));
    radial(p,5,y+.087,a=>{orb(a,r*.34,coal,r*.72,0,0).scale.y=1.28;});
  }
  function journal(p,x,y,z,size){
    const book=node(p,x,y,z);book.scale.setScalar(size);
    pair(s=>{
      const leaf=joint(book,"hinged leaf",0,0,0,{rz:[s*.06,s*.33,-s*.22]});
      leaf.rotation.z=s*.28;
      cube(leaf,.33,.048,.41,dark,s*.165,0,0);
      cube(leaf,.309,.063,.38,ivory,s*.16,.047,0);
      for(let j=-1;j<=1;j++)cube(leaf,.19,.009,.012,0x743835,s*.16,.081,j*.07);
    });return book;
  }
  function plume(p,x,y,z,h,lean,tint=feather){
    const q=node(p,x,y,z);q.rotation.z=lean;q.scale.setScalar(h);
    beam(q,[0,0,0],[.07,1,.012],.022,gold);
    for(let j=0;j<4;j++)pair(s=>{
      const w=s*.208*Math.sin((j+1)*.66),v=.13+j*.16;
      folded(q,[[v*.07,v,0],[w+.034,v+.19,-.036],[w*.61+.051,v+.31,0],[.069,v+.19,.02]],
        [[0,1,3],[1,2,3]],j===3?ivory:tint);
    });
    return q;
  }
  function post(p,y,h,r=.08,tint=brass){cyl(p,r,r*1.43,h,tint,0,y+h/2,0,10);}
  function arch(p,h,w=.29,tint=brass){
    tube(p,[[-w,.18,0],[-w,.81*h,0],[0,h,0],[w,.81*h,0],[w,.18,0]],.029,tint);
  }
  function clock(p,r){
    cyl(p,r,r+.024,.064,dark,0,0,0,24).rotation.x=Math.PI/2;
    ring(p,r,.022,brass,0,0,.035,true);
    for(let i=0;i<12;i++){
      const a=node(p);a.rotation.z=i*tau/12;
      cube(a,.016,i%3?.034:.068,.016,gold,0,r*.79,.044);
    }
  }
  function facets(p,r,n,tint){
    for(let i=0;i<n;i++){
      const a=node(p);a.rotation.z=i*tau/n;
      gem(a,.054,tint,0,r,0).scale.set(.75,1.65,.66);
    }
  }
  function bulb(p,y,r,tint){
    const o=orb(p,r,tint,0,y,0,{...polished,emissive:tint,emissiveIntensity:.21});
    o.scale.y=1.23;return o;
  }
  function stream(p,points,r=.033,tint=water){tube(p,points,r,tint,polished);}
  function crystal(p,x,y,z,h,r,tint,lean=0){
    const q=gem(p,r,tint,x,y,z,{...polished,flatShading:true});
    q.scale.y=h/(2*r);q.rotation.z=lean;return q;
  }
  function flame(p,x,y,z,size){
    const q=joint(p,"living flame",x,y,z,{rz:[.11,.12,-.15],y:[.024,-.055,.13]});
    crystal(q,0,0,0,size,size*.28,ember);
    light(q,0,-.024,size*.18,size*.158,0xffe285).scale.y=1.7;
    return q;
  }
  function fan(p,n,r,tint){
    for(let i=0;i<n;i++){
      const a=node(p);a.rotation.z=i*tau/n;
      pane(a,0,.05,0,r,.074,tint,-.25);
    }
  }
  // These bindings grow their own crests instead of the shared satellite rig.
  // The moving part that launches the attack owns its outlet.
  function eyes(p,y,z,spacing,tint){
    pair(s=>{
      orb(p,.046,dark,s*spacing,y,z);
      light(p,s*spacing,y,.034+z,.024,tint);
    });
  }
  function awaken(){
    const mature=stage>=3, regal=stage>=4;
    switch(art.id){
      case "living-manuscript":{
        journal(g,0,.26,0,1.1);
        const owl=joint(g,"bookmark owl",0,.65,0,{y:[.035,-.08,.08],rx:[.055,.13,-.18]});
        orb(owl,.215,0x83412a,0,-.04,0).scale.y=1.21;
        pair(s=>{
          orb(owl,.126,ivory,s*.091,.073,.121);
          pane(owl,s*.104,.13,0,regal?.27:.17,.067,brass,-s*.38);
          const leaf=joint(owl,"page wing",s*.145,.018,0,{rz:[s*.13,s*.38,-s*.47]});
          for(let i=0;i<L;i++)pane(leaf,0,0,-i*.032,.225,.069,i%2?gold:ivory,-s*(2.55-i*.32));
        });
        eyes(owl,.084,.224,.09,gold);
        gem(owl,.059,ember,0,.007,.244);
        outlet(owl,0,.007,.29);break;
      }
      case "venom-font":{
        cyl(g,.32,.26,.095,0x532862,0,.26,0,7);
        const cap=joint(g,"spore bell",-.036,.74,0,{rz:[.07,-.14,.16],y:[.025,-.1,.09]});
        beam(g,[0,.27,0],[-.065,.75,0],.105,ivory);
        cyl(cap,.07,.289,.26,0x812b96,0,.08,0,7);
        cyl(cap,.289,.235,.06,0xb0e72d,0,-.076,0,7);
        radial(cap,L+2,.047,p=>orb(p,.048,c,0,0,.22));
        if(mature)eyes(g,.535,.093,.05,c);
        pair(s=>{
          const h=s>0?.26:.145;
          cyl(g,.036,.056,h,ivory,s*.188,.306+h/2,.134);
          cyl(g,.02,.138,.128,poison,s*.188,.35+h,.134,6);
        });
        outlet(cap,0,.2,0);break;
      }
      case "viper-web":{
        const spider=joint(g,"silk hunter",0,.51,0,{y:[.027,-.08,.052],z:[.01,-.05,.06]});
        orb(spider,.226,0x16424d,0,.045,-.105);
        orb(spider,.161,thread,0,0,.126);
        eyes(spider,.045,.256,.069,c);
        for(let i=0;i<L;i++)gem(spider,.052,ivory,0,.255,-.21+i*.072);
        pair(s=>{
          for(let i=0;i<4;i++){
            const leg=joint(spider,"thread leg",s*.097,0,(i-1.5)*.085,{rx:[.092,.1,-.18]},i);
            const knee=[s*.196,.116,(i-1.5)*.055];
            beam(leg,[0,0,0],knee,.032,thread);
            beam(leg,knee,[s*.255,-.266,(i-1.5)*.074],.024,dark);
            orb(leg,.042,brass,...knee);
          }
          if(mature)pane(spider,s*.054,0,.23,.127,.036,ivory,s*2.89);
        });
        outlet(spider,0,0,.31);break;
      }
      case "sandstorm":{
        orb(g,.213,0xb46024,0,.415,0).scale.z=1.35;
        const tail=joint(g,"scorpion tail",0,.45,-.16,{rx:[.09,-.25,.32]});
        const arc=[[0,0,0],[0,.21,-.13],[0,.46,-.106],[0,.6,.052],[0,.55,.218]];
        for(let i=1;i<arc.length;i++){
          beam(tail,arc[i-1],arc[i],.071,sand,6);
          orb(tail,.084,i<=L?gold:dark,...arc[i]);
        }
        crystal(tail,0,.47,.25,.23,.067,coal).rotation.x=-.38;
        pair(s=>{
          beam(g,[0,.4,0],[s*.24,.45,.15],.063,brass);
          const claw=joint(g,"pincer",s*.236,.45,.15,{rz:[s*.1,s*.27,-s*.3]});
          pane(claw,0,0,0,.254,.082,sand,-s*.22);
          pane(claw,0,0,.038,.17,.047,ember,s*.55);
        });
        eyes(g,.48,.224,.076,c);
        outlet(tail,0,.365,.29);break;
      }
      case "frost-quill":{
        cyl(g,.274,.33,.13,0x204477,0,.268,0,6);
        const flake=joint(g,"snow quill",0,.755,0,{spinZ:.31,y:[.033,-.085,.1]});
        for(let i=0;i<6;i++){
          const arm=node(flake);arm.rotation.z=tau*i/6;
          pane(arm,0,0,0,.35,.073,i%2?water:ice);
          if(mature)pair(s=>pane(arm,0,.151,0,.153,.038,ivory,s*.72));
          if(regal)light(arm,0,.34,0,stage===5?.046:.03);
        }
        crystal(flake,0,0,.06,.26,.101,gold);
        outlet(flake,0,0,.15);break;
      }
      case "frost-seal":{
        pair(s=>{
          crystal(g,s*.226,.521,0,.655,.145,ice,-s*.16);
          if(mature)crystal(g,s*.28,.449,.1,.4,.09,water,-s*.29);
        });
        const crest=joint(g,"glacial shield",0,.595,.04,{ry:[.19,-.23,.32],y:[.025,-.067,.07]});
        cyl(crest,.27,.28,.133,0x215591,0,0,0,6).rotation.x=Math.PI/2;
        seal(crest,0,0,.091,.18);
        for(let i=0;i<L;i++)pane(crest,(i-(L-1)/2)*.1,.19,0,.24,.057,i%2?gold:ice);
        outlet(crest,0,0,.19);break;
      }
      case "ember-loom":{
        firepot(g,.25,.295);
        pair(s=>{
          beam(g,[s*.195,.29,0],[s*.26,.897,0],.049,coal);
          gem(g,.079,brass,s*.26,.897,0);
        });
        beam(g,[-.26,.88,0],[.26,.88,0],.032,brass);
        for(let i=-2;i<=2;i++)beam(g,[i*.09,.88,0],[-i*.09,.36,0],.014,i%2?wax:ember);
        const shuttle=joint(g,"burning shuttle",0,.615,.1,{x:[.096,-.1,.12],y:[.04,-.08,.085]});
        gem(shuttle,.116,coal,0,0,0).scale.x=1.7;
        flame(shuttle,0,.159,0,.25+.044*L);
        if(mature)pair(s=>pane(shuttle,s*.066,.02,0,.245,.067,ember,-s*.62));
        outlet(shuttle,0,.21,.055);break;
      }
      case "crane-fold":{
        pair(s=>beam(g,[s*.105,.22,0],[s*.061,.607,0],.022,brass));
        const bird=joint(g,"paper crane",0,.64,0,{rx:[.07,.16,-.22],y:[.023,-.04,.058]});
        gem(bird,.173,ivory,0,0,0).scale.z=1.52;
        beam(bird,[0,0,.097],[0,.32,.195],.049,ivory);
        orb(bird,.084,wax,0,.323,.194);
        gem(bird,.058,gold,0,.31,.257).scale.z=1.42;
        pair(s=>{
          const wing=joint(bird,"pleated fan",s*.056,0,0,{rz:[s*.155,s*.39,-s*.26]});
          for(let i=0;i<=L;i++)pane(wing,0,.015,.065-i*.049,.307-i*.019,.078,i%2?feather:ivory,-s*(.62+i*.254));
        });
        outlet(bird,0,.31,.35);break;
      }
      default:return false;
    }
    return true;
  }
  if(stage>=2&&awaken())return;
  switch(art.id){
    case "glass-prism": {
      // A coal-fired glassworks. The water lens and cut sand facets counter-rotate.
      firepot(g,.25,.29);
      pair(s=>beam(g,[s*.16,.30,0],[s*.275,.74,0],.032,coal));
      const wheel=joint(g,"facet wheel",0,.76,0,{spinZ:.52,ry:[.14,.29,-.14]});
      ring(wheel,.27,.023,brass,0,0,0,true);facets(wheel,.276,6+L,sand);
      pair(s=>droplet(wheel,s*.206,-.045,.024,.041,water));
      const lens=joint(wheel,"water lens",0,0,0,{spinZ:-1.21,z:[.012,-.05,.083]});
      crystal(lens,0,0,0,.48,.222,0x5adeff);light(lens,0,0,.166,.086,ice);
      outlet(lens,0,0,.21);break;
    }
    case "steam-geyser": {
      firepot(g,.24,.31);
      const bell=joint(g,"pressure bell",0,.51,0,{y:[.042,-.046,.13]});
      turned(bell,[[.25,-.12],[.24,.02],[.16,.13],[.088,.15],[.088,.25]],water,polished);
      seal(bell,0,0,.224,.1);
      radial(g,3+L,.28,(q,i)=>{
        stream(q,[[.201,0,0],[.31,.26,0],[.226,.46,.02]],.026,brass);
        const vapor=joint(q,"steam plume",.091,.6,0,{y:[.107,0,.2],x:[.043,0,0]},i*1.8);
        orb(vapor,.082,ice,0,.02,0,{transparent:true,opacity:.62,depthWrite:false});
      });outlet(bell,0,.25);break;
    }
    case "paper-lantern": {
      post(g,.18,.31,.058,coal);
      const shade=joint(g,"pleated shade",0,.72,0,{spinY:.37,y:[.043,-.09,.095]});
      for(const s of [-1,1])cyl(shade,.206,.229,.057,wax,0,s*.255,0,8);
      radial(shade,6+L,0,q=>{
        folded(q,[[.155,-.235,-.076],[.155,-.235,.076],[.155,.235,.076],[.155,.235,-.076],[.292,0,0]],
          [[0,1,4],[1,2,4],[2,3,4],[3,0,4]],ivory);
      });
      flame(shade,0,0,0,.36);seal(shade,0,-.24,.204,.075);outlet(shade,0,0,.235);break;
    }
    case "phoenix-fold": {
      firepot(g,.244,.267);
      const bird=joint(g,"rising phoenix",0,.735,0,{y:[.066,-.12,.18],rx:[.07,-.22,.42]});
      crystal(bird,0,0,0,.47,.152,ivory);flame(bird,0,.237,0,.24);
      for(let j=-1;j<=1;j++){
        const tail=joint(bird,"streamer",j*.049,-.088,-.07,{rz:[.23,.137,-.43]},j*.77);
        pane(tail,0,0,0,j===0?.37:.279,.064,j===0?ember:gold,Math.PI+j*.48);
      }
      pair(s=>{
        const wing=joint(bird,"fire fan",s*.08,.02,0,{rz:[s*.28,s*.72,-s*.92]},.3);
        for(let j=0;j<3+L;j++)plume(wing,0,0,-j*.024,.46-j*.041,-s*(.49+j*.29),j%2?ember:0xffbe62);
      });
      outlet(bird,0,.22,.118);break;
    }
    case "venom-tide": {
      cyl(g,.32,.243,.148,sand,0,.26,0,8);
      const breaker=joint(g,"breaking wave",0,.32,0,{spinY:1.65,rz:[.06,.09,-.15]});
      radial(breaker,2+L,0,q=>{
        stream(q,[[.11,0,0],[.298,.16,0],[.248,.43,.085],[.04,.584,.16],[-.09,.49,.156]],.081);
        droplet(q,-.084,.306,.166,.069,poison);
      });
      bulb(g,.564,.125,poison);outlet(breaker,0,.29);break;
    }
    case "venom-quill": {
      journal(g,0,.27,0,1);bulb(g,.48,.184,poison);
      const pen=joint(g,"dipping nib",0,.55,0,{rz:[.18,-.56,.78],y:[.026,-.141,.08]});
      plume(pen,0,0,0,.687+.053*L,.29);
      droplet(pen,0,-.099,.104,.071,poison);outlet(pen,0,.06,.1);break;
    }
    case "viper-web": {
      arch(g,1.08,.29,thread);
      for(let i=0;i<5+L;i++)beam(g,[-.29,.35+i*.088,0],[.29,.81-i*.084,0],.011,thread);
      const snake=joint(g,"web serpent",0,.24,.113,{ry:[.27,-.4,.65],z:[.022,-.094,.142]});
      stream(snake,[[0,0,0],[-.21,.135,0],[.178,.434,.032],[.022,.626,.028]],.056,0x508231);
      bulb(snake,.664,.101,poison);pair(s=>plume(snake,s*.063,.684,0,.25,-s*.77));
      outlet(snake,0,.699,.098);break;
    }
    case "cursed-seal": {
      const jaws=joint(g,"folding snare",0,.28,0,{spinY:.32});
      radial(jaws,4+L,0,q=>{
        const jaw=joint(q,"paper jaw",.209,0,0,{rz:[.091,-.54,.72]});
        pane(jaw,0,0,0,.55,.124,ivory,-.2);
        crystal(jaw,.081,.43,.018,.218,.058,poison);
      });
      const eye=joint(g,"cursed eye",0,.698,0,{y:[.056,.125,-.254]});
      seal(eye,0,0,0,.189);light(eye,0,0,.067,.07,poison);outlet(eye);break;
    }
    case "sandstorm": {
      spool(g,0,.319,0,.192,.231);
      const twister=joint(g,"sand funnel",0,.38,0,{spinY:2.6,y:[.026,-.067,.11]});
      const points=[];
      for(let j=0;j<=28;j++){const t=j/28,r=.064+t*.227;points.push([Math.sin(t*15)*r,t*.616,Math.cos(t*15)*r]);}
      tube(twister,points,.034,sand);
      radial(twister,3+L,.41,q=>plume(q,.19,0,0,.36,-.393));
      outlet(twister,0,.609);break;
    }
    case "crane-fold": {
      spool(g,0,.286,0,.13,.174);
      const kite=joint(g,"tethered crane",0,.836,0,{y:[.075,-.092,.12],rz:[.13,.2,-.31]});
      beam(g,[0,.34,0],[0,.853,0],.014,thread);
      pair(s=>{
        const wing=joint(kite,"folded wing",0,0,0,{rz:[s*.39,s*.45,-s*.7]});
        folded(wing,[[0,0,.2],[s*.456,.17,0],[0,.09,-.22],[s*.221,-.04,0]],[[0,1,3],[1,2,3],[2,0,3]],ivory);
        plume(wing,s*.118,.012,-.101,.248+L*.026,-s*1.05);
      });
      beam(kite,[0,0,.15],[0,.26,.26],.046,ivory);crystal(kite,0,.246,.303,.175,.054,gold,-.8);
      outlet(kite,0,.243,.3);break;
    }
    case "seal-press": {
      journal(g,0,.237,0,.93);arch(g,1.096,.282,sand);
      const die=joint(g,"embossing press",0,.638,0,{y:[.034,.183,-.186]});
      post(die,0,.452,.054);cyl(die,.146,.242,.11,wax,0,0,0,10);
      seal(die,0,.116,.072,.104);facets(die,.207,3+L,gold);outlet(die);break;
    }
    case "living-manuscript": {
      spool(g,0,.33,0,.136,.224);
      const book=joint(g,"flying book",0,.613,0,{y:[.066,-.12,.105],rx:[.086,-.14,.265]});
      journal(book,0,0,0,1.13);seal(book,0,0,.234,.092);
      for(let i=0;i<2+L;i++){
        const page=joint(book,"turning page",0,.078,-i*.034,{rz:[.74,.4,-.91]},i*1.6);
        cube(page,.271,.014,.231,ivory,.139,0,0);page.rotation.z=1.41;
      }
      outlet(book,0,.299,0);break;
    }
    case "clay-sentinel": {
      cyl(g,.196,.274,.26,sand,0,.32,0,6);
      const golem=joint(g,"clay torso",0,.621,0,{ry:[.21,-.5,.423],y:[.025,-.076,.054]});
      cube(golem,.37,.347,.251,0xb16f4e,0,0,0);
      cyl(golem,.155,.123,.194,sand,0,.27,0,6);
      cube(golem,.211,.048,.027,water,0,.294,.127);
      pair(s=>{
        const arm=joint(golem,"scroll gauntlet",s*.252,.092,0,{rx:[s*.19,.7,-1.26]});
        cyl(arm,.094,.123,.311,ivory,0,-.129,0,8);
        ring(arm,.103,.019,brass,0,-.18,0);
      });
      light(golem,0,0,.145,.103,water);outlet(golem,0,0,.206);break;
    }
    case "wind-kite": {
      spool(g,0,.274,0,.155,.171);
      const kite=joint(g,"diamond kite",0,.844,0,{rz:[.325,.42,-.578],ry:[.41,.3,-.24]});
      folded(kite,[[0,.35,0],[-.282,.067,0],[0,-.345,0],[.282,.067,0],[0,0,.12]],
        [[0,1,4],[1,2,4],[2,3,4],[3,0,4]],thread);
      pair(s=>plume(kite,s*.229,0,0,.25,-s*.485));
      tube(g,[[0,.325,0],[-.11,.45,0],[0,.698,0]],.018,thread);
      droplet(kite,0,-.098,.107,.079);outlet(kite,0,0,.17);break;
    }
    case "frost-quill": {
      cyl(g,.174,.301,.256,sand,0,.321,0,6);
      const bud=joint(g,"ice flower",0,.394,0,{spinY:.54,y:[.023,-.086,.154]});
      radial(bud,4+L,0,q=>crystal(q,.176,.279,0,.658,.099,ice,-.367));
      plume(bud,0,.076,0,.819,.18,water);outlet(bud,0,.69,0);break;
    }
    case "toxic-furnace": {
      firepot(g,.26,.322);
      const hood=joint(g,"smoking chimney",0,.38,0,{y:[.039,-.093,.1]});
      turned(hood,[[.29,0],[.272,.24],[.148,.376],[.139,.554],[.193,.59]],coal,{},8);
      seal(hood,0,.19,.256,.11);
      radial(hood,3+L,.59,(q,i)=>bulb(joint(q,"fumes",.084,0,0,{y:[.093,.02,.164]},i*2),.087,.088,poison));
      outlet(hood,0,.66);break;
    }
    case "ember-loom": {
      firepot(g,.26,.304);pair(s=>post(node(g,s*.265,.31,0),0,.681,.037,thread));
      for(let j=0;j<5+L;j++)beam(g,[-.267,.425+j*.083,0],[.267,.425+j*.083,0],.014,j%2?thread:ember);
      const shuttle=joint(g,"burning shuttle",0,.67,.094,{x:[.179,-.14,.21],rz:[.14,.3,-.32]});
      crystal(shuttle,0,0,0,.366,.086,poison);flame(shuttle,0,.215,0,.235);outlet(shuttle);break;
    }
    case "cinder-stamp": {
      firepot(g,.278,.29);
      const pendulum=joint(g,"suspended brand",0,1.11,0,{rz:[.24,-.43,.52]});
      arch(g,1.111);pair(s=>beam(pendulum,[s*.077,0,0],[s*.161,-.355,0],.024,thread));
      seal(pendulum,0,-.42,0,.207);light(pendulum,0,-.42,.088,.087,ember);
      outlet(pendulum,0,-.42,.1);break;
    }
    case "venom-script": {
      firepot(g,.266,.274);
      const scroll=joint(g,"unrolling curse",0,.707,0,{ry:[.22,.39,-.34],y:[.036,.09,-.13]});
      cube(scroll,.4,.571,.03,ivory,0,0,0);
      pair(s=>cyl(scroll,.055,.055,.531,coal,0,s*.291,0,10).rotation.z=Math.PI/2);
      tube(scroll,[[-.11,.186,.031],[.13,.121,.031],[-.123,-.044,.031],[.068,-.145,.031]],.026,poison);
      droplet(scroll,.064,-.24,.045,.041,poison);outlet(scroll,0,0,.032);break;
    }
    case "blight-loom": {
      cyl(g,.122,.293,.26,sand,0,.305,0,6);
      const sieve=joint(g,"rotating sieve",0,.718,0,{spinZ:.76,rx:[.12,.23,-.27]});
      ring(sieve,.314,.038,thread,0,0,0,true);
      for(let j=-2;j<=2;j++)for(const sign of [-1,1]){
        const x=j*.087,y=Math.sqrt(.31**2-x*x);
        beam(sieve,[x,-y,0],[sign*x,y,0],.009,thread);
      }
      bulb(sieve,0,.141,poison);outlet(sieve);break;
    }
    case "venom-stamp": {
      post(g,.18,.48,.098,poison);
      const mask=joint(g,"feathered mask",0,.75,0,{rx:[.113,-.39,.54],z:[.018,-.045,.104]});
      seal(mask,0,0,0,.237);
      pair(s=>{plume(mask,s*.128,.105,0,.421,-s*.52);droplet(mask,s*.126,-.213,.077,.065,poison);});
      outlet(mask,0,0,.13);break;
    }
    case "river-script": {
      spool(g,0,.306,0,.137,.211);journal(g,0,.51,0,.94);
      const river=joint(g,"fountain script",0,.524,0,{ry:[.49,.21,-.53]});
      pair(s=>stream(river,[[0,0,0],[s*.284,.272,0],[s*.212,.473,.057],[0,.539,0]],.047));
      droplet(river,0,.157,0,.092);outlet(river,0,.47);break;
    }
    case "steam-folio": {
      firepot(g,.237,.229);journal(g,0,.437,0,.96);
      const vapor=joint(g,"scroll telescope",0,.815,0,{rx:[.153,-.256,.345]});
      cyl(vapor,.138,.166,.501,ivory,0,0,0,12).rotation.x=Math.PI/2;
      for(const z of [-.242,.169,.244])ring(vapor,.151,.024,brass,0,0,z,true);
      crystal(vapor,0,0,.255,.22,.13,water);outlet(vapor,0,0,.319);break;
    }
    case "venom-font": {
      post(g,.18,.482,.103,wax);
      const layers=joint(g,"overflowing cups",0,.4,0,{spinY:.852});
      for(let i=0;i<2+L;i++){
        const r=.283-.032*i,h=i*.147;
        cyl(layers,r,r*.6,.089,water,0,h,0,12);
        droplet(layers,(i%2?-1:1)*r,h-.126,0,.052,poison);
      }
      bulb(layers,.255+L*.147,.11,poison);outlet(layers,0,.26);break;
    }
    case "frost-seal": {
      crystal(g,0,.43,0,.563,.214,water);
      const snow=joint(g,"snowflake",0,.815,0,{spinZ:-.378,ry:[.11,.26,-.43]});
      for(let j=0;j<6;j++){
        const arm=node(snow);arm.rotation.z=j*tau/6;plume(arm,0,.08,0,.278,0,ice);
      }
      seal(snow,0,0,.053,.151);outlet(snow,0,0,.121);break;
    }
    case "ash-kite": {
      cyl(g,.17,.312,.28,sand,0,.323,0,6);
      const glider=joint(g,"ash glider",0,.808,0,{rz:[.225,.373,-.644],y:[.06,-.18,.16]});
      crystal(glider,0,0,0,.55,.138,coal);
      pair(s=>{
        folded(glider,[[0,.248,0],[s*.447,-.138,0],[s*.11,-.043,.139],[0,-.196,0]],
          [[0,1,2],[0,2,3]],0x66506c);
        plume(glider,s*.106,-.106,0,.322,-s*1.87);
      });
      flame(glider,0,.26,0,.185);outlet(glider,0,.25);break;
    }
    case "solar-bombard": {
      firepot(g,.264,.288);
      const eclipse=joint(g,"paper sun",0,.819,0,{spinZ:.67,y:[.025,-.144,.227]});
      fan(eclipse,7+L,.317,ivory);facets(eclipse,.22,7+L,sand);
      bulb(eclipse,0,.166,ember);outlet(eclipse);break;
    }
    case "puppet-master": {
      arch(g,1.128,.331);
      const puppet=joint(g,"marionette",0,.951,0,{rz:[.193,.35,-.47],y:[.047,.084,-.127]});
      cube(puppet,.555,.042,.064,thread,0,0,0);
      pair(s=>{
        beam(puppet,[s*.228,0,0],[s*.183,-.39,0],.014,thread);
        beam(puppet,[0,-.359,0],[s*.183,-.39,0],.032,wax);
      });
      seal(puppet,0,-.271,0,.128);droplet(puppet,0,-.633,0,.097,poison);outlet(puppet,0,-.338);break;
    }
    case "chronos-engine": {
      spool(g,0,.333,0,.158,.28);const face=node(g,0,.79,0);clock(face,.327);
      const back=joint(face,"rewind",0,0,.061,{spinZ:.69,rz:[.06,-.65,1.75]});
      crystal(back,0,.1,0,.34,.051,sand);ring(back,.233,.016,water,0,0,0,true);
      droplet(back,0,-.203,.025,.059);outlet(back);break;
    }
    case "patient-zero": {
      spool(g,0,.309,0,.184,.22);
      const helix=joint(g,"twin helix",0,.393,0,{spinY:1.37,rz:[.093,.16,-.19]});
      pair(s=>{
        const points=[];
        for(let j=0;j<10;j++){
          const a=j*.68,v=[s*.21*Math.cos(a),j*.072,s*.21*Math.sin(a)];
          points.push(v);if(j%2===0)beam(helix,v,[0,j*.072,0],.015,thread);
        }
        stream(helix,points,.044,s===1?poison:water);
      });bulb(helix,.664,.101,poison);outlet(helix,0,.66);break;
    }
    case "stasis-sanctuary": {
      cyl(g,.268,.304,.153,wax,0,.253,0,8);
      pair(s=>{
        const door=joint(g,"folding sanctuary",s*.214,.3,0,{rz:[s*.108,s*.294,-s*.524]});
        pane(door,0,0,0,.774,.144,ivory,-s*.103);
        crystal(door,0,.331,.086,.414,.069,ice);
      });
      const blizzard=joint(g,"frozen heart",0,.733,0,{spinY:.96,y:[.06,-.09,.131]});
      crystal(blizzard,0,0,0,.494,.155,water);outlet(blizzard);break;
    }
    case "tempest-engine": {
      firepot(g,.265,.31);post(g,.325,.47,.056,water);
      const wind=joint(g,"windmill",0,.786,0,{spinZ:2.17,rz:[0,-.29,.49]});
      ring(wind,.319,.021,water,0,0,0,true);
      for(let i=0;i<4+L;i++){const q=node(wind);q.rotation.z=i*tau/(4+L);plume(q,0,.043,0,.325,-.498);}
      light(wind,0,0,.06,.111,ember);outlet(wind);break;
    }
    case "sealbolt-ballista": {
      journal(g,0,.265,0,.97);post(g,.33,.383,.065,wax);
      const herald=joint(g,"winged crest",0,.751,0,{z:[.026,-.135,.171],rx:[.116,-.285,.19]});
      pair(s=>{
        const wing=joint(herald,"herald wing",s*.1,0,0,{ry:[.185*s,.65*s,-.855*s]});
        for(let i=0;i<3;i++)plume(wing,0,i*.044,0,.309,-s*(.53+i*.451));
      });
      seal(herald,0,0,.05,.172);outlet(herald,0,0,.133);break;
    }
    case "silk-sluice": {
      pair(s=>spool(g,s*.217,.502,0,.088,.556));
      const gate=joint(g,"sluice gate",0,.644,0,{y:[.068,-.102,.191]});
      cube(gate,.408,.372,.055,water,0,0,0);
      for(let i=-2;i<=2;i++)stream(gate,[[i*.065,-.377,0],[i*.068,-.186,.074],[i*.065,.18,.058]],.016,ice);
      seal(gate,0,.21,0,.118);outlet(gate,0,-.061,.082);break;
    }
    case "incandescent-loom": {
      firepot(g,.258,.233);
      const shuttle=joint(g,"radiant loom",0,.764,0,{spinZ:.32,ry:[.146,-.219,.351]});
      for(let i=0;i<4;i++){
        const rail=node(shuttle);rail.rotation.z=Math.PI*.25+i*Math.PI/2;
        cube(rail,.476,.048,.062,sand,0,.227,0);
        for(const x of [-.134,0,.134])beam(rail,[x,.218,0],[0,0,.145],.012,thread);
      }
      light(shuttle,0,0,.149,.115,ember);outlet(shuttle,0,0,.185);break;
    }
    case "suture-quill": {
      journal(g,0,.394,0,.922);
      const stitch=joint(g,"stitching needle",0,.53,0,{x:[.167,-.12,.13],y:[.064,.116,-.138]});
      crystal(stitch,0,.204,0,.623,.05,poison,-.276);
      stream(stitch,[[.02,.432,0],[.269,.435,0],[.189,.174,.07],[0,.08,.147],[-.208,-.102,.106]],.019,thread);
      outlet(stitch,0,.42);break;
    }
    case "skipping-droplet": {
      bulb(g,.323,.145,poison);
      const rise=joint(g,"skipping fountain",0,.422,0,{spinY:1.74});
      radial(rise,3+L,0,(q,i)=>{
        const bud=joint(q,"leaping pearl",.227,.209,0,{y:[.149,-.125,.217]},i*2);
        droplet(bud,0,0,0,.081);plume(bud,0,.095,0,.223,-.51);
      });outlet(rise,0,.338);break;
    }
    case "steam-coil": {
      firepot(g,.255,.277);post(g,.328,.658,.112,water);
      const coil=joint(g,"steam spiral",0,.347,0,{spinY:1.98,y:[.027,-.055,.082]});
      const points=[];for(let i=0;i<=36;i++)points.push([.205*Math.cos(i*.54),i*.017,.205*Math.sin(i*.54)]);
      tube(coil,points,.034,thread);bulb(coil,.681,.104,ice);outlet(coil,0,.688);break;
    }
    case "venom-ricochet": {
      post(g,.18,.47,.132,sand);
      const rotor=joint(g,"three vanes",0,.761,0,{spinZ:1.92,ry:[.128,-.4,.53]});
      for(let i=0;i<3;i++){
        const q=node(rotor);q.rotation.z=i*tau/3;
        plume(q,0,0,0,.357,-.68);crystal(q,.161,.205,0,.164,.086,poison,-.71);
      }
      gem(rotor,.115,sand,0,0,.042);outlet(rotor);break;
    }
    case "blot-garden": {
      cyl(g,.308,.219,.161,water,0,.282,0,8);
      radial(g,4+L,.35,(q,i)=>{
        const stem=joint(q,"paper lily",.142,i%2*.171,0,{rz:[.15,-.18,.26]},i*1.58);
        stream(stem,[[0,-.179,0],[.038,.13,0],[.121,.304,0]],.023,poison);
        pair(s=>pane(stem,.12,.26,0,.208,.071,ivory,s*.62));bulb(stem,.412,.072,poison).position.x=.121;
      });outlet(g,0,.75);break;
    }
    case "kiln-mortar": {
      firepot(g,.27,.316);
      const kiln=joint(g,"kiln bellows",0,.317,0,{y:[.028,-.078,.129],ry:[.142,.21,-.33]});
      turned(kiln,[[.24,0],[.285,.152],[.22,.317],[.123,.421],[.137,.47]],sand,{},8);
      for(const h of [.084,.22])ring(kiln,.262,.025,coal,0,h,0);
      seal(kiln,0,.162,.272,.113);flame(kiln,0,.536,0,.301);outlet(kiln,0,.583);break;
    }
    case "signal-rocket": {
      firepot(g,.289,.289);
      const beacon=joint(g,"signal plume",0,.427,0,{y:[.042,-.139,.218],spinY:.63});
      crystal(beacon,0,.235,0,.597,.136,wax);
      radial(beacon,3+L,0,q=>plume(q,.086,0,0,.398,-.543));
      flame(beacon,0,.56,0,.286);outlet(beacon,0,.59);break;
    }
    case "tide-stamp": {
      cyl(g,.296,.267,.142,water,0,.24,0,16);
      const tide=joint(g,"tidal pestle",0,.604,0,{y:[.056,.19,-.177],spinY:.531});
      cyl(tide,.162,.254,.171,wax,0,0,0,8);
      pair(s=>stream(tide,[[s*.094,.066,0],[s*.222,.22,0],[0,.411,0]],.033,sand));
      droplet(tide,0,.084,0,.081);outlet(tide);break;
    }
    case "spore-rocket": {
      firepot(g,.255,.214);
      const cap=joint(g,"spore cap",0,.683,0,{y:[.041,-.108,.157],rz:[.096,-.28,.394]});
      post(cap,-.327,.324,.074,poison);
      turned(cap,[[.311,0],[.284,.123],[.179,.227],[0,.285]],poison,polished);
      radial(cap,5+L,0,q=>{plume(q,.152,-.241,0,.273,-.508);gem(q,.051,ivory,.224,.191,0);});
      outlet(cap,0,.271);break;
    }
    case "silt-snare": {
      const bowl=joint(g,"folded pit",0,.354,0,{spinY:-.7,y:[.033,-.076,.142]});
      cyl(bowl,.285,.164,.277,sand,0,0,0,6);
      radial(bowl,5+L,.063,q=>{
        const flap=joint(q,"trap fold",.208,0,0,{rz:[.106,-.41,.64]});
        pane(flap,0,0,0,.368,.113,ivory,-.25);plume(flap,0,.24,0,.253,-.312);
      });
      outlet(bowl,0,.239);break;
    }
    case "solar-codex": {
      firepot(g,.271,.258);journal(g,0,.464,0,.946);
      const sunrise=joint(g,"sunrise",0,.824,0,{y:[.074,0,0],spinZ:.496});
      ring(sunrise,.197,.019,thread,0,0,0,true);facets(sunrise,.242,7+L,ember);
      light(sunrise,0,0,0,.142);outlet(sunrise);break;
    }
    case "overcharge-spindle": {
      firepot(g,.253,.223);
      const wheel=joint(g,"winged spindle",0,.72,0,{spinY:2.33,y:[.038,0,0]});
      spool(wheel,0,0,0,.133,.594);
      radial(wheel,3+L,.023,q=>plume(q,.114,0,0,.318,-1.028));
      flame(wheel,0,.348,0,.184);outlet(wheel,0,.318);break;
    }
    case "fortune-seal": {
      spool(g,0,.327,0,.157,.231);
      const scales=joint(g,"balance of fortune",0,.91,0,{rz:[.277,0,0]});
      post(g,.352,.583,.041);cube(scales,.647,.038,.044,gold,0,0,0);
      pair(s=>{
        const tray=joint(scales,"scale pan",s*.272,0,0,{rz:[-.277,0,0]});
        beam(tray,[0,0,0],[0,-.28,0],.014,thread);seal(tray,0,-.286,0,.093);
        plume(tray,0,0,0,.229,-s*.287);
      });outlet(scales);break;
    }
    case "far-reaching-quill": {
      journal(g,0,.272,0,.83);plume(g,-.045,.316,-.147,.826,.267);
      const spy=joint(g,"scrying drop",.109,.805,0,{ry:[.65,0,0],y:[.054,0,0]});
      ring(spy,.232,.027,brass,0,0,0,true);
      const glass=bulb(spy,0,.185,water);glass.scale.set(1,1,.496);
      light(spy,-.07,.068,.091,.044,ice);outlet(spy);break;
    }
    case "catalytic-reactor": {
      firepot(g,.251,.245);bulb(g,.693,.179,poison);
      const atom=joint(g,"distillation orbit",0,.692,0,{spinY:.896});
      pair(s=>{
        const path=joint(atom,"sand orbit",0,0,0,{spinZ:s*1.166});
        path.rotation.y=s*.785;ring(path,.339,.017,sand,0,0,0,true);
        gem(path,.078,coal,0,.33,0);
      });outlet(atom);break;
    }
    case "enduring-script": {
      cyl(g,.176,.289,.227,sand,0,.281,0,6);
      const scrolls=joint(g,"evergreen scrolls",0,.34,0,{spinY:.466});
      radial(scrolls,3+L,0,(q,i)=>{
        const roll=joint(q,"breathing scroll",.182,0,0,{y:[.048,0,0]},i*1.71);
        cyl(roll,.09,.089,.49,ivory,0,.253,0,10);ring(roll,.094,.022,sand,0,.21,0);
        pane(roll,0,.463,0,.218,.091,poison,-.52);
      });outlet(scrolls,0,.62);break;
    }
    case "mark-of-ruin": {
      post(g,.19,.393,.092,sand);
      const eye=joint(g,"ruin eye",0,.736,0,{ry:[.409,-.39,.607]});
      pair(s=>tube(eye,[[-.347,0,0],[0,s*.198,0],[.347,0,0]],.04,wax));
      const iris=joint(eye,"watching pupil",0,0,0,{x:[.074,0,0],z:[0,-.062,.143]});
      bulb(iris,0,.115,poison);crystal(iris,0,0,.115,.196,.034,coal);
      outlet(iris,0,0,.145);break;
    }
    case "binding-testament": {
      cyl(g,.252,.306,.119,sand,0,.268,0,8);
      const codex=joint(g,"bound volume",0,.714,0,{ry:[.28,-.68,.52],y:[.035,.096,-.113]});
      cube(codex,.382,.549,.194,ivory,0,0,0);
      pair(s=>{
        cube(codex,.418,.596,.032,0x633439,0,0,s*.104);
        beam(codex,[s*.176,-.267,.138],[-s*.176,.267,.138],.023,thread);
      });
      gem(codex,.091,sand,0,0,.166);outlet(codex,0,0,.199);break;
    }
    case "miasma-crucible": {
      firepot(g,.224,.287);
      const cauldron=joint(g,"boiling crucible",0,.509,0,{rz:[.082,-.15,.238]});
      turned(cauldron,[[.178,-.154],[.272,-.079],[.296,.097],[.26,.138],[.32,.182]],coal,{},12);
      cyl(cauldron,.294,.226,.046,water,0,.148,0,16);
      pair(s=>ring(cauldron,.087,.019,gold,s*.306,.088,0,true));
      radial(cauldron,4+L,.233,(q,i)=>bulb(joint(q,"boiling bubble",.152,0,0,{y:[.114,.03,.128]},i*2),.046,.067,poison));
      outlet(cauldron,0,.256);break;
    }
    case "tension-clock": {
      arch(g,1.167,.281,thread);const face=node(g,0,.877,0);clock(face,.239);
      const hand=joint(face,"ticking hand",0,0,.068,{tick:1});
      cube(hand,.021,.162,.026,sand,0,.068,0);
      const pendulum=joint(g,"wax pendulum",0,.723,.017,{rz:[.614,0,0]});
      beam(pendulum,[0,0,0],[0,-.347,0],.018,thread);
      seal(pendulum,0,-.342,0,.097);outlet(face);break;
    }
    case "dune-harrier": {
      cyl(g,.084,.29,.383,sand,0,.373,0,6);
      const raptor=joint(g,"diving harrier",0,.836,0,{rx:[.162,-.427,.592],y:[.064,.076,-.129]});
      crystal(raptor,0,0,0,.367,.127,wax).rotation.x=1.21;
      seal(raptor,0,.078,.106,.091);
      crystal(raptor,0,.061,.218,.146,.056,sand).rotation.x=1.98;
      pair(s=>{
        const wing=joint(raptor,"swept wing",s*.069,.036,0,{rz:[s*.088,s*.212,-s*.138],ry:[.14*s,-.2*s,.75*s]});
        folded(wing,[[0,.043,.162],[s*.221,.105,0],[s*.434,-.083,-.22],[s*.227,-.014,-.122],[0,-.047,-.112]],
          [[0,1,3],[1,2,3],[3,4,0]],feather);
        for(let j=0;j<3+L;j++)plume(wing,s*.065*j,-.03,-.099,.209-j*.019,-s*2.18,ivory);
      });
      outlet(raptor,0,.13,.158);break;
    }
    default:throw new Error("Missing hybrid design: "+art.id);
  }
  // Keep the emitter on the original mechanism. The satellites use the same
  // pose tracks as its moving parts so charge, recoil and reduced motion agree.
  if(stage<2)return;
  const kind=motif(art,stage);
  const radius=stage===2?.313:.343;
  const height=stage===2?.49:.71;
  const orbit=stage===3?joint(g,"satellite orbit",0,0,0,{spinY:.52}):g;
  pair(s=>{
    const part=joint(orbit,kind+" satellite",s*radius,height,0,
      {y:[stage===2?.028:.055,-.04,.086],rz:[s*.105,-s*.19,s*.18]},s*1.5);
    part.scale.setScalar(stage===2?.82:1);
    switch(kind){
      case "waves":
        stream(part,[[0,-.22,0],[s*.08,-.035,0],[s*.06,.18,0],[-s*.045,.2,0],[-s*.05,.1,0]],.028,c);
        droplet(part,-s*.045,.018,0,.035,ice);break;
      case "pages":{
        const leaf=joint(part,"floating volume",0,0,0,{rx:[.25,.13,-.26]});
        leaf.rotation.x=.62;leaf.rotation.y=s*.44;
        cube(leaf,.24,.037,.18,brass,0,0,0);
        for(const j of [-1,1])cube(leaf,.11,.038,.165,ivory,j*.058,.029,0).rotation.z=j*.23;
        break;
      }
      case "trident":
        beam(part,[0,-.215,0],[0,.25,0],.018,gold);
        tube(part,[[-.085,.18,0],[0,.035,0],[.085,.18,0]],.014,brass);
        crystal(part,0,.24,0,.16,.048,ice);break;
      case "wheels":{
        const wheel=joint(part,"clock escapement",0,0,0,{tick:s*.62});
        ring(wheel,.121,.019,gold,0,0,0,true);
        beam(wheel,[0,-.12,0],[0,.12,0],.012,brass);
        light(wheel,0,0,0,.055);break;
      }
      case "wings":case "petals":
        for(let j=0;j<3;j++)pane(part,0,-.13,j*.025,.37-j*.06,.058,j===1?ivory:c,-s*(.08+j*.35));
        break;
      case "lamps":
        ring(part,.11,.016,brass,0,0,0,true);flame(part,0,0,0,.186);break;
      case "strings":
        tube(part,[[0,-.185,0],[s*.079,0,0],[0,.19,0]],.021,brass);
        for(const x of [0,.038])beam(part,[s*x,-.135,0],[s*x,.14,0],.009,c);
        break;
      case "towers":
        cyl(part,.073,.091,.31,dark,0,0,0,6);
        cyl(part,0,.108,.15,brass,0,.222,0,6);
        crystal(part,0,0,.082,.17,.034,c);break;
      case "rays":
        for(const angle of [0,Math.PI/2])crystal(part,0,0,0,.32,.039,gold,angle);
        light(part,0,0,.025,.06);break;
      case "shards":
        crystal(part,0,0,0,.44,.086,c,-s*.23);ring(part,.099,.013,gold,0,-.052,0);break;
    }
  });
  if(stage===3){
    const halo=joint(g,"suspended arc",0,1.02,0,{y:[.036,-.09,.085]});
    ring(halo,.24,.014,gold,0,0,0);
    pair(s=>light(halo,s*.24,0,0,.048));
  }
  if(stage>=4){
    if(stage===5){
      const outer=joint(g,"command halo",0,1.12,0,{spinY:-.95,y:[.03,-.06,.06]});
      ring(outer,.335,.012,ice,0,0,0);
      radial(outer,5,0,p=>light(p,0,0,.335,.047,c));
    }
    const diadem=joint(g,"sovereign diadem",0,1.17,0,{spinY:.72,y:[.046,-.08,.107]});
    ring(diadem,.198,.023,gold,0,0,0);
    radial(diadem,5,0,(socket,i)=>crystal(socket,0,.052,.194,i%2?.144:.213,.047,i%2?gold:c));
    if(kind==="trident"){
      const vortex=joint(g,"codex whirlpool",0,.45,0,{spinY:-1.34});
      pair(s=>stream(vortex,Array.from({length:13},(_,i)=>{
        const a=i*.38,r=.21+i*.014;
        return [s*r*Math.cos(a),i*.044,s*r*Math.sin(a)];
      }),.021,c));
    }
  }
}
