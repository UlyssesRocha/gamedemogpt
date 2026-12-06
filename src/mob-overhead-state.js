// Pure presentation state; no gameplay values are changed.
import { activeMobStatuses } from "./mob-status.js?v=40";

export const STATUS_ORDER=Object.freeze(["freeze","stun","slow","burn","corrosion"]);
export function overheadState(enemy,selected=false){
  const hp=enemy.maxHp>0?Math.min(1,Math.max(0,enemy.hp/enemy.maxHp)):0;
  const active=activeMobStatuses(enemy);
  const statuses=STATUS_ORDER.filter(id=>active.includes(id));
  return {hp,showHealth:hp>0&&(!!enemy.boss||selected||hp<1),
    color:hp<.2?0xe45d65:hp<=.5?0xe5b34f:0x68bd83,statuses};
}
