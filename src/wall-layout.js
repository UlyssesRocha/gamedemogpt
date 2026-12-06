// Four-way connectivity; no changes to the logical occupancy of a tile.
export const WALL_DIRECTIONS=[[0,-1],[1,0],[0,1],[-1,0]];
export function wallMask(walls,x,z){
  return WALL_DIRECTIONS.reduce((mask,[dx,dz],i)=>mask|(walls.has((x+dx)+","+(z+dz))?1<<i:0),0);
}
// Clockwise perimeter in x/z, extending only to the edge of connected tiles.
export function wallOutline(mask,r=.36){
  const p=[[-r,-r]];
  if(mask&1)p.push([-r,-.5],[r,-.5]);
  p.push([r,-r]);
  if(mask&2)p.push([.5,-r],[.5,r]);
  p.push([r,r]);
  if(mask&4)p.push([r,.5],[-r,.5]);
  p.push([-r,r]);
  if(mask&8)p.push([-.5,r],[-.5,-r]);
  return p;
}
export function wallStyle(x,z){return ((Math.imul(x+19,73856093)^Math.imul(z+43,19349663))>>>0)%12;}
