// Four-way edge connectivity over walls, towers and placed elements.
// Corner connectivity also reflects the four-directional movement rule;
// none of this changes the logical occupancy of a tile.
export const WALL_DIRECTIONS=[[0,-1],[1,0],[0,1],[-1,0]];
export function wallMask(walls,x,z){
  return WALL_DIRECTIONS.reduce((mask,[dx,dz],i)=>mask|(walls.has((x+dx)+","+(z+dz))?1<<i:0),0);
}
// A diagonal pair needs a corner joint only when neither shared cardinal
// neighbour is occupied. Otherwise an existing edge connection joins them.
export const WALL_CORNERS=[[-1,-1],[1,-1],[1,1],[-1,1]];
export function wallCornerMask(walls,x,z){
  return WALL_CORNERS.reduce((mask,[dx,dz],i)=>{
    const touches=walls.has((x+dx)+","+(z+dz));
    const viaEdge=walls.has((x+dx)+","+z)||walls.has(x+","+(z+dz));
    return mask|(touches&&!viaEdge?1<<i:0);
  },0);
}
// Clockwise perimeter; all solid geometry stays inside its logical tile.
// Diagonal joints extend the corresponding corner to the exact grid vertex.
export function wallOutline(mask,r=.36,corners=0){
  const p=[];
  for(let i=0;i<4;i++){
    const turn=([x,z])=>{for(let j=0;j<i;j++)[x,z]=[-z,x];return [x,z];};
    const corner=corners&(1<<i)?[[-r,-r],[-.5,-r],[-.5,-.5],[-r,-.5],[-r,-r]]:[[-r,-r]];
    // For a connected corner, replace the original vertex with an outward
    // square shoulder, traversed from the previous edge to the next.
    const points=corners&(1<<i)?corner.slice(1,-1):corner;
    p.push(...points.map(turn));
    if(mask&(1<<i))p.push(...[[-r,-.5],[r,-.5]].map(turn));
  }
  return p;
}
export function wallStyle(x,z){return ((Math.imul(x+19,73856093)^Math.imul(z+43,19349663))>>>0)%12;}
