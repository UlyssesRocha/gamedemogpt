import { MOB_LORE, FORM_LABELS, liveMobs, selectedMob, healthFraction, mobTraits, inspectionStats } from "./mob-inspection.js?v=44";
import { statIcon } from "./stat-icons.js?v=44";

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
  const item=node("div","combat-metric"),value=node("b"),heading=node("small","stat-heading");
  heading.append(statIcon(id),node("span","",label));item.append(heading,value);return {item,value};
}

export class CombatHud{
  constructor(root,portrait,select){
    this.root=root;this.portrait=portrait;this.select=select;this.cards=new Map();
    this.title=node("b","combat-title");this.summary=node("span","combat-summary");
    this.back=node("button","combat-back","← All mobs");this.back.type="button";
    this.back.addEventListener("click",()=>this.select(null));
    const head=node("div","combat-header");head.append(this.title,this.summary,this.back);
    this.roster=node("div","combat-roster");this.roster.setAttribute("aria-label","Living creatures on the map");
    this.empty=node("p","combat-empty","Waiting for creatures to emerge from the ink pool…");
    this.overview=node("div","combat-overview");this.overview.append(this.roster,this.empty);
    this.detail=node("div","combat-detail");this.detail.hidden=true;
    this.root.append(head,this.overview,this.detail);this.detailId=null;
  }
  hide(){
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
    this.detailId=mob.id;
    const identity=node("div","combat-identity"),copy=node("div","combat-identity-copy");
    const name=node("b","combat-mob-name",mob.name);name.style.color=colour(mob);
    const form=node("small","combat-form",mob.category+" · "+(FORM_LABELS[mob.tier??1]??"Base"));
    const lore=node("p","combat-lore",MOB_LORE[mob.variant]??"A forgotten stroke of living ink.");
    copy.append(name,form,lore);identity.append(this.portrait(mob.variant,mob.tier),copy);
    this.hp=metric("hp","Health");this.speed=metric("speed","Speed (tiles/s)");this.route=metric("route","Route travelled");this.purity=metric("corruption","Purity on escape");this.purity.value.textContent="−5%";
    this.hpBar=bar("combat-detail-health","Creature health");this.hp.item.append(this.hpBar.track);
    this.routeBar=bar("combat-route-progress","Route travelled");this.route.item.append(this.routeBar.track);
    const stats=node("div","combat-metrics");stats.append(this.hp.item,this.speed.item,this.route.item,this.purity.item);
    const traits=node("div","combat-traits");
    for(const trait of mobTraits(mob)){
      const label=node("span","combat-trait");label.title=trait.detail;
      const heading=node("span","stat-heading");heading.append(statIcon(trait.icon),node("span","",trait.label));label.append(heading);
      const description=node("small","combat-trait-description",trait.detail);label.append(description);traits.append(label);
    }
    this.effects=node("div","combat-effects");
    const section=node("div","combat-section");section.append(node("b","combat-section-title","Traits & abilities"),traits,node("b","combat-section-title","Active effects"),this.effects);
    this.detail.replaceChildren(identity,stats,section);
    this.detail.scrollTop=0;
  }
  updateDetail(mob,game){
    if(this.detailId!==mob.id)this.buildDetail(mob);
    const s=inspectionStats(mob,game.route);
    this.hp.value.textContent=s.hp.toLocaleString()+" / "+s.maxHp.toLocaleString();
    this.speed.value.textContent=s.speed.toFixed(2)+" / "+s.baseSpeed.toFixed(2);
    this.route.value.textContent=Math.floor(s.route*100)+"%";
    setBar(this.hpBar,s.health);setBar(this.routeBar,s.route);
    const labels=s.effects.map(effect=>{
      const el=node("span","combat-effect stat-heading");el.append(statIcon(effect.id),node("span","",effect.label+" "+effect.time.toFixed(1)+"s"));
      el.style.color="#"+effect.color.toString(16).padStart(6,"0");return el;
    });
    if(s.recovery>0){const lock=node("span","combat-effect stat-heading");lock.append(statIcon("resistance"),node("span","","Control lock "+s.recovery.toFixed(1)+"s"));labels.push(lock);}
    if(!labels.length)labels.push(node("span","combat-no-effects","No active effects"));
    this.effects.replaceChildren(...labels);
  }
  render(game){
    this.root.hidden=false;
    const mobs=liveMobs(game),mob=selectedMob(game);
    if(!mob)game.inspectedMob=null;
    this.root.parentElement.dataset.combatView=mob?"detail":"roster";
    this.title.textContent=mob?"Creature dossier":"Wave "+String(game.wave).padStart(2,"0")+" · Live mobs";
    this.summary.textContent=mobs.length+" active · "+(game.spawned-mobs.length)+"/"+game.spawnTotal+" resolved";
    this.back.hidden=!mob;this.overview.hidden=!!mob;this.detail.hidden=!mob;
    this.updateRoster(mobs);
    if(mob)this.updateDetail(mob,game);else this.detailId=null;
  }
}
