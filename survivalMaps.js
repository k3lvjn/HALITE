export const worldCount=9,rooms=5,lastStage=worldCount*rooms
export const worldOf=n=>Math.ceil(n/rooms)
export const roomOf=n=>(n-1)%rooms+1
export const firstRoom=world=>(world-1)*rooms+1
export const stageLabel=n=>'Map '+worldOf(n)+' · Màn '+roomOf(n)+'/5'
export function unlocked(p){
 // Old saves tracked the highest open map, not individual rooms.
 return Number.isInteger(p.survivalOpen)&&p.survivalOpen>=1&&p.survivalOpen<=lastStage?p.survivalOpen:firstRoom(p.open)
}
export function completeRoom(p,n){
 if(n!==unlocked(p))return false
 if(n===lastStage){p.survivalComplete=true;return false}
 p.survivalOpen=n+1
 return true
}
export function difficulty(n){
 const progress=(n-1)/(lastStage-1)
 const factor=base=>Math.round(100*Math.pow(base,progress))/100
 return {hp:factor(3.5),dmg:factor(2.9),rate:factor(12)}
}
