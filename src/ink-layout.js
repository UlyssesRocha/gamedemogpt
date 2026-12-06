// Extract actual traversed edges and exact visit counts.
export const INK_DIRECTIONS=[[0,-1],[1,0],[0,1],[-1,0]];
export function inkCells(route){
  const cells=new Map();
  for(let i=0;i<(route?.length??0);i++){
    const p=route[i],k=p.x+","+p.z;
    if(!cells.has(k))cells.set(k,{x:p.x,z:p.z,count:0,mask:0,visits:[]});
    let mask=0;
    for(const neighbor of [route[i-1],route[i+1]]){
      if(!neighbor)continue;
      const d=INK_DIRECTIONS.findIndex(([dx,dz])=>p.x+dx===neighbor.x&&p.z+dz===neighbor.z);
      if(d>=0)mask|=1<<d;
    }
    const cell=cells.get(k);
    cell.count++;cell.mask|=mask;cell.visits.push(mask);
  }
  return cells;
}
export function edgeInkWidth(x,z,d){
  const [dx,dz]=INK_DIRECTIONS[d];
  const a=Math.min(x,x+dx),b=Math.min(z,z+dz);
  const hash=(Math.imul(a+97,73856093)^Math.imul(b+131,19349663)^Math.imul(d%2+1,83492791))>>>0;
  return .43+(hash%1000)/1000*.13;
}
