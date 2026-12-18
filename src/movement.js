// Reach counts the landing tile. Rest starts on landing.
const jump=rest=>({style:'Jumper',icon:'leap',reach:2,rest});
const dig=(reach,rest)=>({style:'Burrower',icon:'tunnel',reach,rest});
const phase=(reach,rest)=>({style:'Phasewalker',icon:'phase',reach,rest});
const air={style:'Skyborne',icon:'sky'};
const ground={style:'Pathwalker'};
const profiles={
  scribe:phase(4,3),spider:{style:'Climber',icon:'climb',reach:4,rest:8},
  hopper:jump(5),mantis:jump(6),hare:jump(4),ram:jump(9),cricket:jump(3),
  burrower:dig(3,7),worm:dig(4,10),mole:dig(2,5),pangolin:dig(3,9),squid:dig(4,8),
  wisp:phase(4,8),mirror:phase(4,8),fox:phase(3,5),mask:phase(4,11),jelly:phase(3,7),
  bat:air,raven:air,moth:air,dragonfly:air,ray:air
};
export const movement=id=>profiles[id]??ground;
export function movementTraits(id){
  const {style:label,icon,reach,rest}=movement(id);
  if(!icon||id==="scribe")return [];
  const detail={
    Climber:'Climbs across up to three connected walls every 8 seconds. Remains targetable.',
    Jumper:'Vaults one wall tile. Recovers for '+rest+' seconds.',
    Burrower:'Tunnels up to '+reach+' tiles. Takes 40% less direct attack damage underground. Recovers for '+rest+' seconds.',
    Phasewalker:'Phases up to '+reach+' tiles and stays targetable. Recovers for '+rest+' seconds.',
    Skyborne:'Flies directly between seals. Paper, Thread, Coal and Feather basics can hit it.'
  }[label];
  return [{label,icon,detail}];
}
