// Extract actual traversed edges and exact visit counts.
export const INK_DIRECTIONS=[[0,-1],[1,0],[0,1],[-1,0]];
export function inkCells(route){
  const cells=new Map();
  for(const p of route??[]){
    const k=p.x+","+p.z;
    if(!cells.has(k))cells.set(k,{x:p.x,z:p.z,count:0,mask:0});
    cells.get(k).count++;
  }
  for(let i=1;i<(route?.length??0);i++){
    const a=route[i-1],b=route[i];
    const d=INK_DIRECTIONS.findIndex(([dx,dz])=>a.x+dx===b.x&&a.z+dz===b.z);
    if(d<0)continue;
    cells.get(a.x+","+a.z).mask|=1<<d;
    cells.get(b.x+","+b.z).mask|=1<<((d+2)%4);
  }
  return cells;
}
export function edgeInkWidth(x,z,d){
  const [dx,dz]=INK_DIRECTIONS[d];
  const a=Math.min(x,x+dx),b=Math.min(z,z+dz);
  const hash=(Math.imul(a+97,73856093)^Math.imul(b+131,19349663)^Math.imul(d%2+1,83492791))>>>0;
  return .43+(hash%1000)/1000*.13;
}
