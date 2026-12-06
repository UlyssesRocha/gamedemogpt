import { PORTRAIT_PACK } from "./mob-portrait-manifest.js?v=1";
const asset=(id,suffix)=>new URL("../assets/mob-portraits-v2/"+id+suffix+".webp",import.meta.url).href;
export function enhanceMobPortrait(el,id,animated=false){
  if(!Object.hasOwn(PORTRAIT_PACK,id))return el;
  const picture=document.createElement("picture");picture.className="mob-portrait-picture";
  const img=document.createElement("img");img.className="mob-portrait-image";img.alt="";img.decoding="async";
  const still=asset(id,"");let triedStill=false;
  img.addEventListener("load",()=>{img.dataset.ready="true";});
  img.addEventListener("error",()=>{
    if(!triedStill&&picture.querySelector("source")){triedStill=true;picture.querySelector("source").remove();img.src=still;}
    else picture.remove();
  });
  if(animated&&PORTRAIT_PACK[id]){
    const source=document.createElement("source");source.media="(prefers-reduced-motion: no-preference)";source.type="image/webp";source.srcset=asset(id,"-loop");picture.append(source);
  }
  picture.append(img);img.src=still;el.append(picture);return el;
}
