// Two-tone glyphs keep their silhouettes at phone size.
const glyphs={
 blade:['#ff925c','<path d="M9 22 24 4l6-2-1 7-17 16z"/><path fill="#fff3ca" d="M10 22 30 2 24 5z"/><path stroke="#ffd784" stroke-width="3.5" d="m6 17 10 10M10 23l-6 6"/><circle cx="4" cy="28" r="3" fill="#ffc560"/>'],
 speed:['#ffce55','<path d="M20 2 8 18h8l-4 12L28 12h-9l6-10z"/><path d="m20 2-4 12h-5z" fill="#fff8cf"/><path stroke="currentColor" stroke-width="2.5" d="M3 9h7M2 14h4m-2 8h6"/>'],
 range:['#75dbff','<g fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="16" cy="16" r="11"/><path d="M16 2v7m0 14v7M2 16h7m14 0h7"/></g><circle cx="16" cy="16" r="3.8" fill="#e7faff"/>'],
 area:['#70f3c1','<ellipse cx="16" cy="22" rx="14" ry="7" opacity=".32"/><g fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="16" cy="22" rx="14" ry="7"/><ellipse cx="16" cy="22" rx="7" ry="3"/></g><path d="M16 22 8 8l8-6 8 6z"/><path fill="#efffff" d="M16 22 8 8l8 2z"/>'],
 push:['#dab0ff','<path d="M2 16 15 4v8l-5 4 5 4v8zm13 0L28 4v8l-5 4 5 4v8z"/><path fill="#fff" d="M2 16 15 4 6 16zm13 0L28 4l-9 12z"/>'],
 clock:['#9ebfff','<path d="M7 4h18c0 7-3 9-7 12 4 3 7 5 7 12H7c0-7 3-9 7-12-4-3-7-5-7-12Z" fill-opacity=".32" stroke="currentColor" stroke-width="2"/><path d="M10 9h12l-6 7zM9 27l7-7 7 7z" fill="#ffe2a0"/>'],
 allies:['#79efca','<circle cx="16" cy="16" r="13" opacity=".25"/><g stroke="currentColor" fill="none" stroke-width="2.4"><circle cx="16" cy="16" r="13"/><ellipse cx="16" cy="16" rx="6" ry="13"/><path d="M3 16h26"/></g>'],
 targets:['#bda4ff','<circle cx="7" cy="12" r="4"/><circle cx="25" cy="12" r="4"/><path d="M1 24v-4q6-7 12 0v4zm18 0v-4q6-7 12 0v4z"/><circle cx="16" cy="9" r="6" fill="#f7deff"/><path fill="#f7deff" stroke="#342750" stroke-width="2" d="M7 29v-7q9-12 18 0v7z"/>'],
 curse:['#ff8eaf','<path d="M16 2 29 7l-3 14-10 9L6 21 3 7z"/><path fill="#462242" d="m18 3-8 14h6l-3 12 10-16h-6z"/>'],
 boost:['#8ce992','<path d="m2 16 14-14 14 14h-8v13H10V16Z"/><path fill="#eaffc1" d="M16 2v27h-6V16H2z"/>']
};
const kinds={Interval:"speed","Attack rate":"speed",Range:"range",Detection:"range","Range boost":"range",Radius:"area",Impact:"area",Scope:"allies",Duration:"clock",Spawn:"clock",Pushback:"push",Summons:"targets","Max targets":"targets",Vulnerability:"curse","Damage boost":"boost",Overcharge:"boost","Crit chance":"boost"};
export function plannerIcon(label){
  const [color,art]=glyphs[kinds[label]||"blade"];
  const icon=document.createElement("span");
  icon.className="plannerGlyph";
  icon.setAttribute("aria-hidden","true");
  icon.style.color=color;
  icon.innerHTML='<svg viewBox="0 0 32 32" fill="currentColor" stroke-linecap="round" stroke-linejoin="round">'+art+'</svg>';
  return icon;
}
