// The browser can deliver rAF ticks at 90, 120, 144, 165 or 240 Hz.
// Keep deadlines on a 60 Hz grid, skip missed slots after long stalls and
// let the simulation consume the actual interval between presented frames.
export const fpsCap=60
export function frameGate(limit=fpsCap){
 const step=1000/Math.min(limit,fpsCap)
 let due=-Infinity
 return (now,reset=false)=>{
  if(!reset&&now+.25<due)return false
  due=(reset||now-due>=step?now:due)+step
  return true
 }
}
