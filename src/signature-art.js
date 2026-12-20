import * as THREE from "three";

// One faceted mesh for the five folded leaves, their gold seams and gemstones.
// Angles match the ten sockets of the Atlas seal, including its five gaps.
const stones={P:0xffe5a2,V:0x9ee943,X:0xf63860,T:0x2de5cc,C:0xff692a,W:0x329fff,S:0xe6a449,F:0xbb84ff,K:0xff8041,G:0xffdc42};
const gold=new THREE.Color(0xffcf70),violet=new THREE.Color(0x6047bd);
const tau=2*Math.PI;
// Fold profiles follow the catalogue, from the Cinder Court to the Tempest Weave.
// Each row is rise, tangential sweep, half-width, spoke radius, spin, tilt.
const forms={
 spire:[.31,0,.088,.37,.32,.10],
 lotus:[.105,.035,.145,.54,.29,.06],
 fan:[.23,-.155,.092,.455,-.56,.28],
 tide:[-.14,.16,.115,.52,.44,.26],
 prism:[.145,0,.105,.42,-.28,.69],
 sun:[.02,.02,.075,.56,.37,.12],
 comet:[.16,.19,.065,.435,.91,.36],
 dial:[.065,0,.095,.405,-.32,.47]
};
const patterns=`
 spire dial lotus comet prism lotus dial spire prism sun fan tide
 dial dial fan spire sun tide prism lotus spire dial fan comet
 fan spire tide fan spire prism fan sun comet sun tide dial
 prism fan sun spire comet fan spire sun lotus comet
 tide prism lotus dial prism tide sun lotus tide prism`.trim().split(/\s+/);
function enamel(key,shape,form){
 const positions=[],colors=[];
 function face(a,b,c,tint){
   positions.push(...a,...b,...c);
   for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b);
 }
 for(const [i,letter] of Object.keys(stones).entries()){
   const angle=i*tau/10,s=Math.sin(angle),c=Math.cos(angle);
   const point=(r,h,x=0)=>[s*r+c*x,h,c*r-s*x];
   const tint=new THREE.Color(stones[letter]);
   const lit=key.includes(letter);
   const [rise,sweep,width,radius]=shape;
   const reach=form==="sun"&&i%2?.435:radius;
   const base=point(.29,-.035),tip=point(lit?reach:.4,lit?rise:.07,lit?sweep:0);
   const l=point(.36,.02,-width),r=point(.36,.02,width),fold=point(.41,rise*.42+.027,sweep*.3);
   face(base,l,fold,violet);face(base,fold,r,gold);
   face(l,tip,fold,lit?tint:gold);face(fold,tip,r,lit?tint.clone().multiplyScalar(.46):violet);
   face(l,tip,point(.365,.024,-width+.015),gold);
   if(!lit)continue;
   const y=rise+.038,top=point(reach,y+.067,sweep),bottom=point(reach,y-.047,sweep);
   const rim=[point(reach+.057,y,sweep),point(reach,y,sweep+.05),point(reach-.057,y,sweep),point(reach,y,sweep-.05)];
   rim.forEach((p,j)=>{
     const q=rim[(j+1)%4];
     face(p,q,top,tint.clone().lerp(new THREE.Color(0xffffff),j%2?.55:.08));
     face(q,p,bottom,tint.clone().multiplyScalar(.65));
   });
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
 geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
 geo.computeVertexNormals();
 return new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,
   flatShading:true,metalness:.28,roughness:.32,emissive:0x4b2290,emissiveIntensity:.24}));
}
export function crownTower(root,t){
 const {key,index}=t.sig;
 const core=root.userData.motionCore;
 core.scale.multiplyScalar(1.11);
 const top=new THREE.Box3().setFromObject(core).max.y;
 const form=patterns[index%patterns.length],shape=forms[form];
 const crown=enamel(key,shape,form);
 const height=Math.max(.8,Math.min(1.5,top*.90))+(form==="tide"?.16:0);
 crown.position.y=height;
 const ring=(radius,tube,color,arc=tau)=>{
   const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,6,48,arc),new THREE.MeshBasicMaterial({color}));
   mesh.rotation.x=Math.PI/2;
   return mesh;
 };
 const rim=ring(.335,.012,0xffd786);
 crown.add(rim);
 const orbit=new THREE.Group();
 const arc=ring(.49,.012,0xffedaf,tau*.34),echo=ring(.49,.009,0xc193ff,tau*.34);
 echo.rotation.z=Math.PI;
 orbit.add(arc,echo);
 orbit.position.y=height;
 const seal=ring(.46,.014,0xe9b761);
 seal.position.y=.132;
 root.add(crown,orbit,seal);
 root.userData.regalia={crown,orbit,seal,height,phase:index*2.4,form,rate:shape[4],tilt:shape[5]};
}
export function animateCrown(root,now,reduced,state){
 const {crown,orbit,seal,height,phase,rate,form,tilt}=root.userData.regalia;
 const t=reduced?0:now*.001;
 const enter=reduced?1:Math.min(1,Math.max(0,(now-(root.userData.boundAt??-Infinity))/850));
 const ease=1-(1-enter)**3;
 const elapsed=state?.sig?.period-(state?.skillWait??0);
 const cast=!reduced&&elapsed>=0&&elapsed<.7?Math.sin(Math.PI*elapsed/.7):0;
 const shot=reduced?0:Math.exp(-Math.max(0,now-(root.userData.firedAt??-Infinity))/230);
 const charge=reduced?0:Math.max(0,1-(state?.cooldown??1)/(state?.interval||1));
 const lift=reduced?0:.035*Math.sin(2.1*t+phase);
 const beat=Math.sin(phase+2*t);
 crown.rotation.y=phase+t*rate+(1-ease)*Math.PI;
 crown.rotation.z=form==="prism"?.52:form==="dial"?.31:0;
 if(form==="dial"){
   const tick=t*2,advance=Math.min(1,(tick%1)*5);
   crown.rotation.y=phase+(Math.floor(tick)+advance*advance*(3-2*advance))*rate*.5;
 }
 if(form==="fan")crown.rotation.x=.19*beat;

 crown.position.y=.19+(height-.19)*ease+lift+.075*shot+.14*cast;
 crown.scale.setScalar((.18+.82*ease)*(1+.09*shot));
 if(form==="lotus"||form==="tide")crown.scale.y*=1+.25*beat+.4*shot;
 crown.material.emissiveIntensity=.24+shot*.9+.12*charge+cast*1.45;
 orbit.rotation.set(tilt*Math.sin(t+phase),phase-t*rate*1.6,tilt*Math.cos(t+phase));
 orbit.position.y=crown.position.y+.045;
 orbit.scale.setScalar(ease*(1+.08*shot+.34*cast));
 seal.scale.setScalar(1+.42*Math.sin(Math.PI*enter));
 seal.material.color.setRGB(1,.65+.28*shot,.25+.55*(1-enter));
}
