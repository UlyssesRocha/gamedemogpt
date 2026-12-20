import {signatureFor} from "./tower-signatures.js";

// The same motif drives the small painted portrait and the moving hardware on the board.
const motifs={
  folio:"pages", plume:"wings", bloom:"petals", lyre:"strings", dial:"wheels",
  seal:"wheels", tide:"waves", lantern:"lamps", sun:"rays", spire:"shards", bastion:"towers"
};
export function motif(art,level){
  if(art.id==="river-script")return ["","","waves","pages","trident","trident"][level];
  return motifs[art.shape];
}
const portraits=new Map();
export function evolutionPortrait(info){
  if(!info?.stage||info.stage<2||!info.design)return null;
  const key=info.sig?.key??(info.design+"-"+info.stage);
  if(portraits.has(key))return portraits.get(key);
  const art=signatureFor(info.design);
  if(!art||!info.stage)return null;
  const level=info.stage,kind=motif(art,level);
  const ink="#"+art.color.toString(16).padStart(6,"0");
  const jewel='<path d="M0 -10L6 0 0 10 -6 0Z" fill="url(#ink)" stroke="#ffdb84"/><path d="M0 -8L0 5 -4 0Z" fill="#fff" opacity=".7"/>';
  const flame='<path d="M0 10Q-13 5 -2 -6L1 -14Q2 -6 6 -3Q12 5 0 10Z" fill="url(#ink)"/>';
  const shapes={
    waves:'<path d="M10 22Q-10 19 -13 -2Q-16 -20 0 -21Q12 -20 7 -9Q4 -4 -2 -8Q6 -11 0 -14Q-8 -14 -5 -2Q-2 9 10 10Z" fill="url(#ink)" stroke="#cbfaff"/><path d="M-10 -2Q-9 9 6 16" fill="none" stroke="#fff"/>',
    pages:'<path d="M-13 -15L0 -9 13 -15V11L0 17 -13 11Z" fill="#542f5e" stroke="#ffd072" stroke-width="2"/><path d="M-12 -17L0 -11 12 -17V6L0 12 -12 6Z" fill="#fff2ce"/><path d="M0 -10V11M-10 -10L-3 -6M-10 -5L-3 -1M3 -6L10 -10M3 -1L10 -5" fill="none" stroke="#725344" stroke-width="1.6"/>',
    wings:[0,1,2].map(i=>'<path transform="translate(0 '+i*7+') rotate('+(-i*16)+')" d="M10 8Q-10 4 -13 -26Q-1 -18 8 -14L12 1Z" fill="url(#ink)" stroke="#fdf1cf"/>').join(""),
    petals:[-45,0,45].map(a=>'<path transform="rotate('+a+' 0 10)" d="M0 10Q-12 1 0 -19Q12 1 0 10" fill="url(#ink)" stroke="#ffe59b"/>').join("")+jewel,
    strings:'<path d="M-11 -20Q-16 8 3 18L11 10 -7 -7Z" fill="url(#ink)"/><path d="M-8 -15L8 -4M-9 -9L6 1M-7 0L5 6" stroke="#fff0bc" stroke-width="2"/>',
    wheels:'<circle r="12" fill="#291842" stroke="url(#gold)" stroke-width="4"/><circle r="9" fill="none" stroke="#fff1cb" stroke-dasharray="2 3"/>'+jewel,
    lamps:'<path d="M-8 14L-12 -9 0 -19 12 -9 8 14 0 19Z" fill="#40244d" stroke="url(#gold)" stroke-width="3"/>'+flame,
    towers:'<path d="M-8 19V-9H-11L-8 -15 0 -23 8 -15 11 -9H8V19Z" fill="#313761" stroke="url(#gold)" stroke-width="2"/>'+jewel,
    trident:'<path d="M0 20V-23M-10 -13Q-13 4 0 4T10 -13" fill="none" stroke="url(#gold)" stroke-width="4"/>'+flame,
    shards:'<path d="M0 -25L11 -4 5 17 0 22 -9 4Z" fill="url(#ink)" stroke="#f2fcff"/><path d="M0 -24L1 19 -6 0Z" fill="#fff" opacity=".63"/>',
    rays:'<path d="M0 -23L4 -4 13 0 4 4 0 23 -4 4 -13 0 -4 -4Z" fill="url(#gold)"/>'+jewel
  };
  const sides=[1,-1].map(s=>`<g transform="translate(${s===1?0:100} 0) scale(${s} 1)">
    <g transform="translate(16 ${level===2?59:50}) rotate(${level===2?-18:0}) scale(${level===2?.84:1})">${shapes[kind]}</g>
    ${level>=3?'<g transform="translate(25 24) scale(.69)">'+jewel+'</g>':""}
    ${level>=4?'<path d="M8 70Q14 94 44 91L31 86 33 81Q17 83 8 70" fill="url(#gold)"/>':""}
  </g>`).join("");
  const crown=level>=4?'<path d="M30 7L42 14 50 1 58 14 70 7 62 22Q50 18 38 22Z" fill="url(#gold)" stroke="#fff1bb"/><g transform="translate(50 13) scale(.68)">'+jewel+'</g>':"";
  const enamel={P:"#ffe6a2",V:"#9ee943",X:"#ff496c",T:"#2de5cc",C:"#ff692a",W:"#56bfff",S:"#e6a449",F:"#bb84ff",K:"#ff8041",G:"#ffdc42"};
  const diadem=info.sig?[...info.sig.key].map((letter,i)=>
    `<path transform="translate(50 48) rotate(${(i-2)*22})" d="M-4 -32L0 -46 4 -32 0 -28Z" fill="${enamel[letter]}" stroke="#ffe596" stroke-width="1.3"/>`).join(""):"";
  const halo=level===5?'<ellipse cx="50" cy="23" rx="41" ry="15" stroke="#9bffff" stroke-width="2.6" stroke-dasharray="8 3" fill="none"/>':level===3?'<ellipse cx="50" cy="22" rx="29" ry="9" fill="none" stroke="url(#gold)" stroke-width="1.8"/>':"";
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 100 100">
  <defs><linearGradient id="ink" x2=".3" y2="1"><stop stop-color="white"/><stop offset=".38" stop-color="${ink}"/><stop offset="1" stop-color="#272160"/></linearGradient>
  <linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fff8cd"/><stop offset=".55" stop-color="#ffcb68"/><stop offset="1" stop-color="#a45926"/></linearGradient></defs>
  <g stroke-linejoin="round">${halo}${sides}${crown}${diadem}</g></svg>`;
  const result={url:"data:image/svg+xml,"+encodeURIComponent(svg),scale:[1,1,.89,.82,.76][level]};
  portraits.set(key,result);
  return result;
}
