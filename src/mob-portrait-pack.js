import { PORTRAIT_PACK } from "./mob-portrait-manifest.js?v=opening1";
const asset=(id,suffix)=>new URL("../assets/mob-portraits-v2/"+id+suffix+".webp",import.meta.url).href;
export function enhanceMobPortrait(el,id,animated=false){
  // Compact wave, roster and inspector views share a cached animated image.
  // A picture source handles live changes to the OS reduced-motion preference.
  const entry=Object.hasOwn(PORTRAIT_PACK,id)?PORTRAIT_PACK[id]:null;
  if(entry===true||animated){
    el.dataset.portraitMotion=entry===true?"still":"ambient";
    el.dataset.portraitId=id;
  }
  if(entry===null)return el;
  if(entry?.kind==="atlas"){
    const url=new URL("../assets/mob-portraits-v2/roster-"+entry.row+".webp",import.meta.url).href;
    const layer=document.createElement("span");layer.className="mob-portrait-strip mob-portrait-atlas";
    layer.style.backgroundSize=(entry.count*100)+"% 100%";
    layer.style.backgroundPosition=(entry.index/(entry.count-1)*100)+"% 0";
    const loader=new Image();
    loader.onload=()=>{layer.style.backgroundImage="url("+JSON.stringify(url)+")";el.append(layer);if(animated)el.dataset.portraitMotion="atlas";};
    loader.src=url;
    return el;
  }
  if(entry==="strip"){
    const url=new URL("../assets/mob-portraits-v2/"+id+"-strip.webp",import.meta.url).href;
    const strip=document.createElement("span");strip.className="mob-portrait-strip";
    const loader=new Image();
    loader.onload=()=>{strip.style.backgroundImage="url("+JSON.stringify(url)+")";el.append(strip);if(animated)el.dataset.portraitMotion="frames";};
    loader.src=url;
    return el;
  }
  const picture=document.createElement("picture");picture.className="mob-portrait-picture";
  const img=document.createElement("img");img.className="mob-portrait-image";img.alt="";img.decoding="async";
  const still=asset(id,"");let triedStill=false;
  img.addEventListener("load",()=>{img.dataset.ready="true";el.dataset.portraitMotion=img.currentSrc.endsWith("-loop.webp")?"webp":"still";});
  img.addEventListener("error",()=>{
    if(!triedStill&&picture.querySelector("source")){triedStill=true;picture.querySelector("source").remove();img.src=still;}
    else picture.remove();
  });
  if(entry===true){
    const source=document.createElement("source");source.media="(prefers-reduced-motion: no-preference)";source.type="image/webp";source.srcset=asset(id,"-loop");picture.append(source);
  }
  picture.append(img);img.src=still;el.append(picture);return el;
}
