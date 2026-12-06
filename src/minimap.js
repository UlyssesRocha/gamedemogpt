import {corruptionFraction,corruptionAt} from "./corruption-rules.js?v=41";
import { SIZE, STOPS, portalCells, routePassCounts, checkpointStates } from "./logic.js?v=atlas-trio";
import { INK_COLOR, inkOpacity } from "./heat-palette.js?v=30";
import { towerIdentity } from "./tower-identity.js?v=atlas100";

const CELL=16, PIXELS=SIZE*CELL;
const centre=n=>(n+.5)*CELL;
const colour=n=>"#"+n.toString(16).padStart(6,"0");
function circle(ctx,x,z,r,fill,stroke){
  ctx.beginPath();ctx.arc(centre(x),centre(z),r,0,Math.PI*2);
  ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.4;ctx.stroke();}
}
function square(ctx,x,z,inset,fill){
  ctx.fillStyle=fill;ctx.fillRect(x*CELL+inset,z*CELL+inset,CELL-2*inset,CELL-2*inset);
}
// Draw on a fixed map coordinate system, independent of the 3D camera.
export function minimapState(game,preview=null){
  const route=preview??game.route??[];
  return {
    route,counts:routePassCounts(route),
    walls:[...game.walls].map(k=>{const [x,z]=k.split(",").map(Number);return {x,z};}),
    towers:game.towers.map(t=>({...t,temporary:false})),
    placements:game.placements.map(t=>({...t,temporary:true})),
    corruption:corruptionFraction(game.lives),states:checkpointStates(game),enemies:game.enemies??[]
  };
}
export class AtlasMinimap{
  constructor(canvas,makeCanvas=()=>document.createElement("canvas")){
    this.canvas=canvas;this.ctx=canvas.getContext("2d");
    canvas.width=canvas.height=PIXELS;
    this.base=makeCanvas();this.base.width=this.base.height=PIXELS;
    this.background=this.base.getContext("2d");this.signature=null;this.route=null;this.game=null;
  }
  draw(game,preview=null,pending=null){
    if(!game||!this.ctx||!this.background)return;
    const route=preview??game.route;
    const signature=JSON.stringify([[...game.walls].sort(),game.towers.map(t=>[t.id,t.x,t.z,t.type,t.stage]),game.placements.map(t=>[t.id,t.x,t.z,t.type,t.stage]),checkpointStates(game),game.lives]);
    if(this.game!==game||this.route!==route||this.signature!==signature){
      this.game=game;this.route=route;this.signature=signature;
      this.drawBase(minimapState(game,preview));
    }
    const ctx=this.ctx;
    ctx.clearRect(0,0,PIXELS,PIXELS);ctx.drawImage(this.base,0,0);
    // Pending placement and selection overlays never modify the game state.
    if(pending){
      ctx.strokeStyle=pending.valid?"#31d9c4":"#ff5a57";ctx.lineWidth=2;
      ctx.strokeRect(pending.x*CELL+1,pending.z*CELL+1,CELL-2,CELL-2);
    }
    const selected=game.inspectedTile;
    if(selected){
      ctx.strokeStyle="#fff1ac";ctx.lineWidth=2;
      ctx.strokeRect(selected.x*CELL+1,selected.z*CELL+1,CELL-2,CELL-2);
    }
    for(const e of game.enemies??[]){
      if(e.escaped||e.hp<=0)continue;
      circle(ctx,e.x,e.z,e.boss?5.5:3.4,e.boss?"#ffcd66":"#c52749","#271e31");
      if(e.boss)circle(ctx,e.x,e.z,2,"#fff4bf");
    }
  }
  drawBase(state){
    const ctx=this.background;
    ctx.fillStyle="#d8c198";ctx.fillRect(0,0,PIXELS,PIXELS);
    for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++)
      square(ctx,x,z,.5,(x+z)%2?"#f0dfb7":"#e5d0a5");
    ctx.save();
    for(const [key,count] of state.counts){
      const [x,z]=key.split(",").map(Number);
      ctx.globalAlpha=inkOpacity(count);
      square(ctx,x,z,1,INK_COLOR);
    }
    ctx.restore();
    // A subtle charcoal guide connects the density tiles under landmarks.
    if(state.route.length){
      ctx.beginPath();
      state.route.forEach((p,i)=>i?ctx.lineTo(centre(p.x),centre(p.z)):ctx.moveTo(centre(p.x),centre(p.z)));
      ctx.lineJoin="round";ctx.lineCap="round";ctx.lineWidth=1.6;ctx.strokeStyle=INK_COLOR;ctx.globalAlpha=.12;ctx.stroke();ctx.globalAlpha=1;
    }
    for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++){const f=corruptionAt(x,z,state.corruption);if(f>0){ctx.globalAlpha=f*.65;square(ctx,x,z,.5,"#392347");}}ctx.globalAlpha=1;
    for(const p of state.walls)square(ctx,p.x,p.z,.65,"#765d42");
    for(const p of [...state.towers,...state.placements]){
      square(ctx,p.x,p.z,1,"#3c3442");
      circle(ctx,p.x,p.z,5.1,towerIdentity(p.type,p).color,p.temporary?"#66f2e1":"#fff0bf");if(!p.crafted){ctx.fillStyle="#30291f";ctx.font="bold 8px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(String(p.grade??1),centre(p.x),centre(p.z));}
    }
    for(const name of ["Start","Exit"]){
      const area=portalCells(name),fill=name==="Start"?"#30203e":`rgb(${Math.round(255-215*state.corruption)},${Math.round(252-227*state.corruption)},${Math.round(240-190*state.corruption)})`;
      for(const p of area)square(ctx,p.x,p.z,.7,fill);
      const first=name==="Start"?state.route[0]:state.route.at(-1);
      if(first)circle(ctx,first.x,first.z,4.8,name==="Start"?"#dcc5ff":"#ffe7a2","#3e2d42");
      ctx.fillStyle="#fff1da";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 12px system-ui";
      const label=area[0];ctx.fillText(name==="Start"?"S":"E",centre(label.x+.5),centre(label.z+.5));
    }
    STOPS.slice(1,-1).forEach((p,i)=>{
      const stateName=state.states[i+1];
      circle(ctx,p.x,p.z,6,stateName==="focus"?"#f1bf62":stateName==="reached"?"#69916d":"#8c443f","#f8e1a7");
      ctx.font="bold 9px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=stateName==="focus"?"#37273b":"#fff4de";
      ctx.fillText(String(i+1),centre(p.x),centre(p.z)+.3);
    });
  }
}
