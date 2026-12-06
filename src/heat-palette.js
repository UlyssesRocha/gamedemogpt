// Stable, discrete pass-count palette. The HUD and scene share this source.
export const HEAT_COLORS=Object.freeze([
  "#f4d36d", // 1 gold
  "#ee9a36", // 2 orange
  "#d94b39", // 3 red
  "#d74b99", // 4 magenta
  "#9256cc", // 5 violet
  "#4948b6", // 6 indigo
  "#2889d0", // 7 blue
  "#26c5d0", // 8 cyan
  "#46a66b", // 9 green
  "#253347", // 10+ midnight
]);
export function heatColor(count){
  if(!Number.isFinite(count)||count<1)return null;
  return HEAT_COLORS[Math.min(Math.floor(count),HEAT_COLORS.length)-1];
}
export function heatLabel(index){
  return index===HEAT_COLORS.length-1?(index+1)+"+":String(index+1);
}
