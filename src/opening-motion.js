// The board and the offline HUD renderer use the same joint poses. Locomotion
// runs on distance travelled, expressions and breathing run on character time.
export const LOOP_SECONDS=3;
const tau=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>x*x*(3-2*x);
export function eyelid(seconds){
  const t=seconds/LOOP_SECONDS%1;
  const blink=clamp(1-Math.abs(t-.71)/.032);
  return 1-.94*ease(blink);
}
export function tripod(phase,index,side){
  const angle=phase+(index+(side>0?1:0))*Math.PI;
  const swing=Math.sin(angle);
  return {lift:Math.max(0,swing)**2,sweep:Math.cos(angle)};
}
export function poseOpeningMob(data,seconds,distance,drive,still=false){
  const clock=still?0:seconds*tau/LOOP_SECONDS;
  const wave=still?0:Math.sin(clock),breath=still?0:Math.sin(clock*2);
  const phase=distance*tau/(data.variant==="blot"?1.94:1.47);
  const stride=Math.sin(phase)*drive,reach=Math.cos(phase)*drive;
  const bounce=stride*stride,hover=breath*.066;
  const blink=still?1:eyelid(seconds);
  // A short compression before takeoff, followed by a rounded crest and
  // a softer second compression on landing. Preserve the volume of the drop.
  const flight=drive*((1-Math.cos(phase))*.5)**1.55;
  const stretch=1+.023*breath+.085*stride-.122*Math.max(0,reach)**3;
  const flutter=still?0:Math.sin(clock*4);
  for(const p of data.parts){
    const {o,kind,x,y,z,rx,ry,rz}=p,{side,index}=o.userData;
    o.position.set(x,y,z);o.rotation.set(rx,ry,rz);
    switch(kind){
      case "blink":
        o.visible=blink>.21;
        o.scale.y=blink;
        o.position.y-=.01*(1-blink);
        break;
      case "closedLid":
        o.visible=blink<=.21;
        break;
      case "expression":
        o.rotation.y+=wave*.095;
        o.rotation.x+=breath*.041;
        break;
      case "jelly":{
        const width=1/Math.sqrt(stretch);
        o.scale.set(width,stretch,width);
        o.position.y=y*stretch+.115*flight+.004;
        data.lift=o.position.y-y;
        o.rotation.x=-.083*stride;
        o.rotation.z=.044*wave+.045*stride;
        break;
      }
      case "flipper":
        o.rotation.x=.38*stride;
        o.rotation.z=side*(.17*breath+.57*flight-.22*reach);
        break;
      case "curl":
        o.rotation.x=.13*breath+.31*reach;
        o.rotation.z=.14*wave-.22*stride;
        break;
      case "dewdrop":
        o.position.y+=.024*breath+.054*flight-.01*stride;
        o.scale.y=1+.11*stride+.07*flutter;
        break;
      case "boot":{
        // On the stance half-cycle, the foot travels backwards relative to
        // the body. The other three feet swing forward past the planted feet.
        const {lift,sweep}=tripod(phase,index,side);
        o.position.y+=.066*lift*drive+.003;
        o.position.z+=.095*sweep*drive;
        o.rotation.y=side*sweep*drive*.13;
        o.rotation.x=.12*lift*drive;
        break;
      }
      case "carapace":
        o.position.y+=.02*bounce+.006*breath;
        o.rotation.z=.08*stride;
        break;
      case "shellPlate":
        o.position.y+=.012*(Math.sin(phase*2-index*.59)*drive+breath);
        o.rotation.x=.055*reach;
        break;
      case "scout":
        o.position.y+=.018*(1-bounce)*drive+.008*breath;
        o.rotation.z=-.079*stride+.048*wave;
        o.rotation.y=.063*wave+.036*stride;
        break;
      case "feeler":
        o.rotation.x=.19*flutter+.23*(reach+side*stride);
        o.rotation.z=side*(.13*breath-.17*bounce)+.088*wave;
        break;
      case "spirit":
        o.position.y+=hover;
        data.lift=hover;
        o.position.x=.034*wave;
        o.rotation.z=.11*wave;
        o.rotation.x=-.025*drive+.044*breath;
        break;
      case "winglet":
        o.rotation.z=side*(.49*breath+.15*flutter);
        o.rotation.y=side*.18*wave;
        break;
      case "tuft":
        o.rotation.x=.12*breath+.16*drive;
        o.rotation.z=side*.083*flutter;
        break;
      case "wish":
        o.rotation.y=clock*2;
        o.position.y+=.032*flutter-.014*breath;
        o.position.x=.023*wave;
        break;
      case "veil":{
        const lag=still?0:Math.sin(clock*3-index*.62);
        o.rotation.x=-.10*drive+.17*lag;
        o.rotation.z=.19*wave+.13*lag+.05*side;
        o.rotation.y=.16*lag;
        break;
      }
    }
  }
}

// Between race snapshots the authoritative progress can stay unchanged for
// several frames. Ease towards it rather than repeatedly switching to idle.
export function animateOpeningMob(data,e,time,reduced,stopped){
  const state=data.walk??={last:time,distance:e.progress,progress:e.progress,drive:0,seconds:((e.id??0)%31)*.337};
  const dt=Math.min(.1,Math.max(0,(time-state.last)/1000));state.last=time;
  if(reduced){
    state.drive=0;state.progress=state.distance=e.progress;
    poseOpeningMob(data,0,0,0,true);
    return;
  }
  if(stopped){state.progress=e.progress;return;}
  state.seconds+=dt;
  const moving=e.progress>state.progress+.00001;
  state.progress=e.progress;
  state.drive+=((moving?1:0)-state.drive)*(1-Math.exp(-dt*(moving?22:5)));
  state.distance+=(e.progress-state.distance)*(1-Math.exp(-dt*26));
  poseOpeningMob(data,state.seconds,state.distance,state.drive);
}
