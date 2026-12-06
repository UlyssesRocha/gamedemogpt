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

// Ordered visits preserve travel direction even when a cell is revisited.
export function orderedInkVisits(route){
  const direction=(p,q)=>q?INK_DIRECTIONS.findIndex(([dx,dz])=>p.x+dx===q.x&&p.z+dz===q.z):-1;
  return (route??[]).map((p,i)=>({x:p.x,z:p.z,entry:direction(p,route[i-1]),exit:direction(p,route[i+1])}));
}
export function brushSamples({x,z,entry,exit}){
  if(entry<0&&exit<0)return [];
  // Local 96px cell coordinates, shared endpoints and widths on both sides of every edge.
  const edge=d=>d<0?[48,48]:INK_DIRECTIONS[d].map(n=>48+n*48);
  const turnBack=entry>=0&&entry===exit;
  const end=turnBack?-1:exit;
  const a=edge(entry),b=edge(end);
  const w=d=>d<0?2.5:10+(edgeInkWidth(x,z,d)-.43)*23;
  const wa=w(entry),wb=turnBack?12:w(end);
  // The first half is heavier; the final half thins towards the next tile.
  const result=[];
  for(let i=0;i<=24;i++){
    const t=i/24,u=1-t;
    const px=u*u*u*a[0]+3*u*t*48+t*t*t*b[0];
    const py=u*u*u*a[1]+3*u*t*48+t*t*t*b[1];
    let dx=3*u*u*(48-a[0])+3*t*t*(b[0]-48),dy=3*u*u*(48-a[1])+3*t*t*(b[1]-48);
    if(Math.hypot(dx,dy)<1e-8){dx=b[0]-a[0];dy=b[1]-a[1];}
    const length=Math.hypot(dx,dy)||1,tx=dx/length,ty=dy/length;
    const envelope=Math.sin(Math.PI*t);
    const wobble=envelope*Math.sin(t*9+x*1.7+z*2.3)*1.6;
    const half=wa*u+wb*t+envelope*(3+4*Math.sin(2*Math.PI*t));
    result.push({x:px-ty*wobble,y:py+tx*wobble,tx,ty,half});
  }
  return result;
}
