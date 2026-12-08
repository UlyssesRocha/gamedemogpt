// Local game coordinates are unchanged; only the board parent rotates.
export function raceSeatTransform(seat,viewer){
  const relative=(seat-viewer+4)%4;
  const [x,z]=[[10.5,10.5],[10.5,-10.5],[-10.5,-10.5],[-10.5,10.5]][relative];
  return {x,z,angle:relative*Math.PI/2,relative};
}
