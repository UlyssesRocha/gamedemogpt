import * as THREE from "three";
function markerTexture(kind){
  const c=document.createElement("canvas");c.width=c.height=192;const g=c.getContext("2d"),color=kind==="invalid"?"#ef796d":kind==="valid"?"#65e9cb":"#ffdb82",active=kind!=="hover",p=12,e=180;
  g.fillStyle=kind==="invalid"?"#b8293228":kind==="valid"?"#159d8d22":"#dca34218";if(active){g.beginPath();g.roundRect(p,p,e-p,e-p,7);g.fill();}
  g.strokeStyle=color;g.lineWidth=active?3:2;g.shadowColor=color;g.shadowBlur=active?12:5;g.beginPath();g.roundRect(p,p,e-p,e-p,7);g.stroke();
  if(active){g.lineWidth=6;g.lineCap="round";for(const [x,y,dx,dy] of [[p,p,1,1],[e,p,-1,1],[p,e,1,-1],[e,e,-1,-1]]){g.beginPath();g.moveTo(x+dx*30,y);g.lineTo(x,y);g.lineTo(x,y+dy*30);g.stroke();}
    g.lineWidth=3;g.beginPath();if(kind==="invalid"){g.moveTo(76,76);g.lineTo(116,116);g.moveTo(116,76);g.lineTo(76,116);}else if(kind==="valid"){g.moveTo(96,78);g.lineTo(96,114);g.moveTo(78,96);g.lineTo(114,96);}else{g.arc(96,96,20,0,Math.PI*2);g.moveTo(96,83);g.lineTo(96,109);g.moveTo(83,96);g.lineTo(109,96);}g.stroke();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
export function makeTileHighlights(){
  const root=new THREE.Group(),markers={};
  for(const kind of ["hover","valid","invalid","selected"]){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:markerTexture(kind),transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.visible=false;m.renderOrder=4;root.add(m);markers[kind]=m;}
  const set=(kind,tile)=>{const m=markers[kind];m.visible=!!tile;if(tile)m.position.set(tile.x-8,kind==="hover"?.129:.137,tile.z-8);};
  return {root,hover(tile){set("hover",tile);},preview(tile,valid){set("valid",tile&&valid?tile:null);set("invalid",tile&&!valid?tile:null);if(tile)set("hover",null);},selection(tile){set("selected",tile);},animate(t,reduced){for(const kind of ["valid","invalid","selected"]){markers[kind].material.opacity=reduced?1:.85+.15*Math.sin(t*.004);}}};
}
