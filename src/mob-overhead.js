import * as THREE from "three";
import { STAT_ICONS } from "./stat-icons.js?v=inkskills1";
import { overheadState } from "./mob-overhead-state.js?v=1";

// One shared texture per status, with the exact same glyph and colour as the HUD.
// Per-mob meshes/materials are disposed by the existing mob lifecycle.
const iconTextures=new Map();
function statusTexture(id){
  if(iconTextures.has(id))return iconTextures.get(id);
  const {color,art}=STAT_ICONS[id];
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 32 32">'
    +'<rect x="1" y="1" width="30" height="30" rx="7" fill="#1c1b2c" stroke="'+color+'" stroke-width="1.5"/>'
    +'<g transform="translate(4 4)" fill="none" stroke="'+color+'" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'
    +art.replaceAll("currentColor",color)+'</g></svg>';
  const tex=new THREE.TextureLoader().load("data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg));
  tex.colorSpace=THREE.SRGBColorSpace;
  iconTextures.set(id,tex);
  return tex;
}
function plane(parent,w,h,color,order,map=null){
  const material=new THREE.MeshBasicMaterial({color,map,transparent:!!map,depthWrite:false,toneMapped:false});
  const obj=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
  obj.raycast=()=>{};obj.renderOrder=order;parent.add(obj);return obj;
}
export function makeMobOverhead(root,boss,size){
  const group=new THREE.Group();group.position.y=(boss?1.32:1.02)*size;root.add(group);
  const width=boss?.96:.70,height=boss?.087:.066,pad=.012;
  const health=new THREE.Group();group.add(health);
  plane(health,width,height,0x26212f,12);
  const inner=width-pad*2,fill=plane(health,inner,height-pad*2,0x68bd83,13);
  fill.position.z=.002;
  const icons=new THREE.Group();group.add(icons);
  group.userData={health,fill,inner,icons,badges:new Map(),iconSize:boss?.26:.23,height};
  group.visible=false;
  return group;
}
export function updateMobOverhead(root,enemy,cameraQuaternion,selected){
  const group=root.userData.healthBar;
  if(!group)return;
  group.quaternion.copy(cameraQuaternion);
  const {health,fill,inner,icons,badges,iconSize,height}=group.userData;
  const state=overheadState(enemy,selected);
  health.visible=state.showHealth;
  fill.scale.x=state.hp;fill.position.x=-inner*(1-state.hp)/2;fill.material.color.setHex(state.color);
  icons.visible=state.statuses.length>0&&state.hp>0;
  icons.position.y=state.showHealth?height/2+iconSize/2+.027:0;
  for(const badge of badges.values())badge.visible=false;
  const step=iconSize+.025;
  state.statuses.forEach((id,i)=>{
    let badge=badges.get(id);
    if(!badge){
      badge=plane(icons,iconSize,iconSize,0xffffff,14,statusTexture(id));
      badges.set(id,badge);
    }
    badge.visible=true;badge.position.x=(i-(state.statuses.length-1)/2)*step;
  });
}

