// One charcoal pigment; source-over compositing accumulates opacity per passage.
export const INK_COLOR="#202020";
export const INK_LAYERS=Object.freeze([[5,.025],[2,.045],[0,.16]].map(Object.freeze));
export const INK_PASS_ALPHA=1-INK_LAYERS.reduce((remaining,[,alpha])=>remaining*(1-alpha),1);
export function inkOpacity(count){
  if(!Number.isFinite(count)||count<1)return 0;
  return 1-Math.pow(1-INK_PASS_ALPHA,Math.floor(count));
}
