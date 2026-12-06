import { MOB_LORE, FORM_LABELS, liveMobs, selectedMob, healthFraction, mobTraits, inspectionStats } from "./mob-inspection.js?v=46";
import { statControl, closeStatInfo, statusDescription } from "./stat-icons.js?v=46";

function node(tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text!=null)el.textContent=text;
  return el;
}
function colour(mob){return "#"+(mob.categoryColor??0xe3c182).toString(16).padStart(6,"0");}
function bar(cls,label){
  const track=node("div","combat-bar "+cls),fill=node("span","combat-bar-fill");
  track.setAttribute("role","progressbar");
  track.setAttribute("aria-label",label);
  track.setAttribute("aria-valuemin","0");track.setAttribute("aria-valuemax","100");
  track.append(fill);return {track,fill};
}
function setBar(b,fraction){
  b.fill.style.width=(fraction*100)+"%";
  b.track.setAttribute("aria-valuenow",String(Math.round(fraction*100)));
  b.track.dataset.critical=String(fraction<=.25);
}
function metric(id,label){
  const item=node("div","combat-metric"),control=statControl(id,{label});
  item.append(control.button);return {item,control};
}

export class CombatHud{
  constructor(root,portrait,select){
    this.root=root;this.portrait=portrait;this.select=select;this.cards=new Map();
    this.title=node("b","combat-title");this.summary=node("span","combat-summary");
    this.back=node("button","combat-back","←");this.back.type="button";this.back.setAttribute("aria-label","Back to all mobs");this.back.title="All mobs";
    this.back.addEventListener("click",()=>this.select(null));
    const head=node("div","combat-header");head.append(this.title,this.summary,this.back);
    this.roster=node("div","combat-roster");this.roster.setAttribute("aria-label","Living creatures on the map");
    this.empty=node("p","combat-empty","Waiting for creatures to emerge from the ink pool…");
    this.overview=node("div","combat-overview");this.overview.append(this.roster,this.empty);
    this.detail=node("div","combat-detail");this.detail.hidden=true;
    this.root.append(head,this.overview,this.detail);this.detailId=null;
  }
  hide(){
    if(!this.root.hidden)closeStatInfo();
    this.root.hidden=true;
    this.root.parentElement.removeAttribute("data-combat-view");
    this.cards.clear();this.roster.replaceChildren();this.detail.replaceChildren();this.detailId=null;
  }
  makeCard(mob){
    const button=node("button","combat-mob-card");button.type="button";
    const portrait=this.portrait(mob.variant,mob.tier),health=bar("combat-card-health","Health");
    // The button supplies accessible health text; the nested visual is decorative.
    health.track.removeAttribute("role");health.track.setAttribute("aria-hidden","true");
    button.style.setProperty("--mob-accent",colour(mob));
    button.append(portrait,health.track);
    button.addEventListener("click",()=>this.select(mob.id));
    return {button,health};
  }
  updateRoster(mobs){
    const ids=new Set(mobs.map(m=>m.id));
    for(const [id,card] of this.cards)if(!ids.has(id)){card.button.remove();this.cards.delete(id);}
    // Stable spawn order, stable DOM and scroll position while health changes.
    for(const mob of mobs){
      let card=this.cards.get(mob.id);
      if(!card){card=this.makeCard(mob);this.cards.set(mob.id,card);this.roster.append(card.button);}
      setBar(card.health,healthFraction(mob));
      const label=mob.name+" · "+Math.max(0,Math.ceil(mob.hp))+"/"+mob.maxHp+" HP";
      card.button.title=label;card.button.setAttribute("aria-label","Inspect "+label);
    }
    this.empty.hidden=mobs.length>0;this.roster.hidden=mobs.length===0;
  }
  buildDetail(mob){
    closeStatInfo();this.detailId=mob.id;
    const identity=node("div","combat-identity"),portrait=this.portrait(mob.variant,mob.tier);
    const form=mob.category+" · "+(FORM_LABELS[mob.tier??1]??"Base");
    const lore=MOB_LORE[mob.variant]??"A forgotten stroke of living ink.";
    const portraitControl=statControl("hp",{label:mob.name,description:form+" — "+lore,iconOnly:true,content:portrait});
    portraitControl.button.classList.add("combat-portrait-button");identity.append(portraitControl.button);
    this.hp=metric("hp","Health");this.speed=metric("speed","Movement speed");
    this.route=metric("route","Route progress");this.purity=metric("corruption","Purity lost on escape");
    this.purity.control.update("−5%");
    this.hpBar=bar("combat-detail-health","Creature health");this.hp.item.append(this.hpBar.track);
    const stats=node("div","combat-metrics");stats.append(this.hp.item,this.speed.item,this.route.item,this.purity.item);
    const traits=node("div","combat-traits");traits.setAttribute("aria-label","Innate traits and abilities");
    for(const trait of mobTraits(mob)){
      const control=statControl(trait.icon,{label:trait.label,description:trait.detail,iconOnly:true});
      traits.append(control.button);
    }
    this.effects=node("div","combat-effects");this.effects.setAttribute("aria-label","Active effects");
    this.effectControls=new Map();
    const abilities=node("div","combat-abilities");abilities.append(traits,this.effects);
    const right=node("div","combat-compact-main");right.append(stats,abilities);
    this.detail.replaceChildren(identity,right);
  }
  updateDetail(mob,game){
    if(this.detailId!==mob.id)this.buildDetail(mob);
    const s=inspectionStats(mob,game.route);
    this.hp.control.update(s.hp.toLocaleString()+"/"+s.maxHp.toLocaleString());
    this.speed.control.update(s.speed.toFixed(2),"Base speed: "+s.baseSpeed.toFixed(2)+" tiles/s.");
    this.route.control.update(Math.floor(s.route*100)+"%");
    setBar(this.hpBar,s.health);
    const effects=s.effects.map(effect=>({id:effect.id,icon:effect.id,label:effect.label,description:statusDescription(effect.id),time:effect.time}));
    if(s.recovery>0)effects.push({id:"control-lock",icon:"resistance",label:"Control lock",description:"Freeze and stun cannot be reapplied until this timer expires.",time:s.recovery});
    const ids=new Set(effects.map(e=>e.id));
    for(const [id,control] of this.effectControls)if(!ids.has(id)){
      if(control.button.getAttribute("aria-expanded")==="true")closeStatInfo();
      control.button.remove();this.effectControls.delete(id);
    }
    for(const effect of effects){
      let control=this.effectControls.get(effect.id);
      if(!control){
        control=statControl(effect.icon,{label:effect.label,description:effect.description});
        this.effectControls.set(effect.id,control);this.effects.append(control.button);
      }
      control.update(effect.time.toFixed(1)+"s");
    }
    this.effects.hidden=effects.length===0;
  }
  render(game){
    this.root.hidden=false;
    const mobs=liveMobs(game),mob=selectedMob(game);
    if(!mob)game.inspectedMob=null;
    this.root.parentElement.dataset.combatView=mob?"detail":"roster";
    this.title.textContent=mob?mob.name:"Wave "+String(game.wave).padStart(2,"0")+" · Live mobs";
    this.title.style.color=mob?colour(mob):"";
    this.summary.textContent=mob?mob.category+" · "+(FORM_LABELS[mob.tier??1]??"Base"):mobs.length+" active · "+(game.spawned-mobs.length)+"/"+game.spawnTotal+" resolved";
    this.back.hidden=!mob;this.overview.hidden=!!mob;this.detail.hidden=!mob;
    this.updateRoster(mobs);
    if(mob)this.updateDetail(mob,game);else {if(this.detailId!=null)closeStatInfo();this.detailId=null;}
  }
}
