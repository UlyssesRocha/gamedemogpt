// Shared, original SVG emblems. Family motif + stage marks identify all 55 types.
const motifs={
paper:['#e9d9ad','<path d="M7 5h16l6 6v20H7z" fill="currentColor" fill-opacity=".2"/><path d="M23 5v7h6M12 16h12M12 21h10M12 26h8"/>'],
ink:['#b3a4ff','<path d="M12 6h12v5l5 7v11H7V18l5-7z" fill="currentColor" fill-opacity=".25"/><path d="M12 11h12M7 20h22"/><path d="M18 15l4 6-4 5-4-5z" fill="currentColor"/>'],
ember:['#ffb15e','<path d="M19 3c2 9 10 12 10 20a11 11 0 0 1-22 0c0-6 4-10 7-13l1 7z" fill="currentColor" fill-opacity=".3"/><path d="M18 19c-6 6-4 11 1 11s6-6-1-11z" fill="currentColor"/>'],
wax:['#f18d98','<path d="M14 7h8l3 5-3 8v4h7v6H7v-6h7v-4l-3-8z" fill="currentColor" fill-opacity=".25"/><path d="M7 26h22M14 12h8"/>'],
compass:['#e9c67e','<circle cx="18" cy="18" r="13"/><path d="M18 7l5 11-5 11-5-11z" fill="currentColor" fill-opacity=".45" transform="rotate(38 18 18)"/><path d="M18 3v4M18 29v4M3 18h4M29 18h4"/>'],
thread:['#8cddb0','<path d="M8 7h20v5H8zM8 24h20v5H8z" fill="currentColor" fill-opacity=".3"/><path d="M12 12v12M24 12v12M12 15l12 2M12 19l12 2M24 21q10 0 8 9"/>'],
glass:['#8de3ea','<path d="M18 4l11 12-11 16L7 16z" fill="currentColor" fill-opacity=".25"/><path d="M7 16h22M18 4l-4 12 4 16 4-16z"/>'],
feather:['#d6b9f0','<path d="M8 30L27 5Q11 2 9 14l5 1-6 6 5 1z" fill="currentColor" fill-opacity=".28"/><path d="M8 30L26 6M14 22l8-1M18 16l8-2"/>'],
"quill-stand":['#b7a1f6','<path d="M7 22h17l3 9H4z" fill="currentColor" fill-opacity=".2"/><path d="M12 22L29 4Q13 3 14 15l5-1-4 6z" fill="currentColor" fill-opacity=".35"/><path d="M12 22L29 4M7 27h17"/>'],
"paper-lantern":['#ffd076','<path d="M18 4l12 8H6zM8 29h20v3H8z" fill="currentColor" fill-opacity=".25"/><path d="M10 12v17M26 12v17M18 15l5 8-5 4-5-4z" fill="currentColor" fill-opacity=".45"/>'],
"seal-press":['#f0aa8e','<path d="M8 5h20v5H8zM12 10v11M24 10v11M18 10v10M11 21h14v5H11zM5 28h26v4H5z" fill="currentColor" fill-opacity=".25"/>'],
"crane-fold":['#f3ead3','<path d="M3 10l14 7 10-8 6 3-8 3-3 13-5-6-5 6z" fill="currentColor" fill-opacity=".3"/><path d="M3 10l14 12 10-13M17 17v5"/>'],
"map-marker":['#e2c58d','<path d="M4 10l9-4 10 4 9-4v23l-9 4-10-4-9 4z" fill="currentColor" fill-opacity=".2"/><path d="M13 6v23M23 10v23"/><path d="M19 13a4 4 0 0 1 8 0c0 3-4 7-4 7s-4-4-4-7z" fill="currentColor"/>'],
"binding-spool":['#a4e6bd','<path d="M6 9h24v5H6zM6 23h24v5H6z" fill="currentColor" fill-opacity=".3"/><path d="M11 14v9M25 14v9M11 17l14 3M11 20l14-3M25 20q10 0 6 11"/>'],
"light-lens":['#8df4df','<circle cx="18" cy="14" r="11" fill="currentColor" fill-opacity=".2"/><circle cx="18" cy="14" r="7"/><path d="M18 5l3 9-3 9-3-9z" fill="currentColor"/><path d="M18 25v6M9 31h18"/>'],
"tracing-needle":['#c1afff','<circle cx="18" cy="18" r="12" stroke-dasharray="3 3"/><path d="M7 29L28 7M12 12l16-5-5 16-4-7z" fill="currentColor" fill-opacity=".4"/>'],
"black-seal":['#c49bdc','<path d="M18 4l5 5 7 1 1 8-4 6-1 7-8-3-8 3-1-7-4-6 1-8 7-1z" fill="currentColor" fill-opacity=".2"/><path d="M12 13l12 12M24 13L12 25" stroke-width="3"/>'],
"cinder-script":['#ff956d','<path d="M5 8h20v23H5z" fill="currentColor" fill-opacity=".2"/><path d="M9 13h11M9 19h9M9 25h7"/><path d="M26 4l5 11-5 7-4-7z" fill="currentColor"/>'],
"wind-kite":['#a0e5d1','<path d="M18 4l13 12-13 10L5 16z" fill="currentColor" fill-opacity=".25"/><path d="M18 4v22q-8 4-3 8M5 16h26"/>'],
"ink-mirror":['#ad9ce8','<ellipse cx="18" cy="14" rx="10" ry="12" fill="currentColor" fill-opacity=".25"/><ellipse cx="18" cy="14" rx="6" ry="8"/><path d="M18 26v6M11 32h14M14 12l6-4"/>'],
"string-prism":['#a4edc2','<path d="M18 4l12 14-12 14L6 18z" fill="currentColor" fill-opacity=".2"/><path d="M9 13h18M6 18h24M10 23h16M18 4v28"/>'],
"eternal-codex":['#ffcf82','<path d="M18 11Q10 4 3 8v22q8-4 15 2 7-6 15-2V8q-7-4-15 3z" fill="currentColor" fill-opacity=".25"/><path d="M18 11v21M9 15l5 2M22 17l5-2M9 21l5 2M22 23l5-2"/>'],
"folded-citadel":['#ffab8b','<path d="M5 31V11h5v5h5V6h6v10h5v-5h5v20z" fill="currentColor" fill-opacity=".25"/><path d="M14 31V21h8v10"/>'],
"skybound-scribe":['#e9d6ff','<path d="M18 19L3 7l4 15 11 7 11-7 4-15z" fill="currentColor" fill-opacity=".25"/><path d="M18 29V8l5-5-1 12M7 22l11-3 11 3"/>'],
"meridian-engine":['#ffdf97','<circle cx="18" cy="18" r="13"/><ellipse cx="18" cy="18" rx="6" ry="13"/><path d="M5 18h26M8 10h20M8 26h20M18 5v26"/>'],
"solar-palimpsest":['#ffc76e','<circle cx="18" cy="18" r="8" fill="currentColor" fill-opacity=".45"/><path d="M18 2v6M18 28v6M2 18h6M28 18h6M7 7l4 4M25 25l4 4M7 29l4-4M25 11l4-4"/>'],
"erasure-engine":['#d4a3f2','<path d="M4 20l15-15 13 13-15 15z" fill="currentColor" fill-opacity=".25"/><path d="M11 13l13 13M17 33h15"/>'],
"storm-loom":['#9bedf1','<path d="M5 7h26v24H5zM10 7v24M17 7v24M24 7v24" fill="currentColor" fill-opacity=".15"/><path d="M22 3L9 20h10l-5 14 15-19H18z" fill="currentColor"/>'],
"keepers-atlas":['#a8e9b0','<path d="M18 3l14 6v12L18 33 4 21V9z" fill="currentColor" fill-opacity=".2"/><path d="M18 10l3 5 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="currentColor"/>']
};
export function towerIdentity(type,info){
  const stage=info?.stage??0;
  const key=stage===4?type:info?.family??type;
  const [color,shape]=motifs[key]??motifs[type]??motifs.paper;
  const pips=stage===4?'<path d="M11 40l2-4 5 3 5-3 2 4z" fill="currentColor"/>':Array.from({length:stage},(_,i)=>'<path d="M'+(18+(i-(stage-1)/2)*7)+' 35l2.5 3-2.5 3-2.5-3z" fill="currentColor" stroke="none"/>').join("");
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 43" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shape+pips+'</svg>';
  return {color,svg,stage,key};
}
