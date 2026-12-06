export const MAX_PURITY=20;
export const corruptionFraction=lives=>Math.max(0,Math.min(1,1-lives/MAX_PURITY));
export const worldCorruption=f=>Math.max(0,Math.min(1,(f-.25)/.75));
export function corruptionAt(x,z,f){
 const s=worldCorruption(f);if(s<=0)return 0;
 const d=Math.hypot(x-15.5,z-15.5),t=Math.max(0,Math.min(1,(1.5+s*24-d)/3));
 return t*t*(3-2*t)*Math.min(1,s*1.6);
}
export function stainPoint(loss){
 const i=Math.max(0,Math.min(19,loss-1)),j=(i*7+3)%20;
 return {x:15.5+((j%5)-2)*.31+Math.sin(i*7.1)*.035,z:15.5+(Math.floor(j/5)-1.5)*.40+Math.cos(i*5.3)*.035};
}
