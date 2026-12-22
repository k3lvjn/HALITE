import {fusionTotal,picked,gunStats} from './loot.js'
import {constellation,bonuses} from './passives.js'
import {preview,tuningFor} from './weaponTuning.js'
import {challenge} from './matchups.js'
import {attributes,label,randomTrait,inherit,totals} from './traits.js'
// Each stack holds maxed copies, one set of active lines and any spare blank copies.
export const grades=['Common','Rare','Epic','Legendary','Mythic','Ancient','Celestial','Divine','Eternal']
export const shades=['#ded9dc','#6dcaff','#cc98ff','#ffb453','#ff788f','#78edb4','#74f6ff','#ffe384','#ff94dd']
export const lines=['Sát thương','Tốc độ bắn','Chí mạng']
export const steps=[6,2,1]
export const maps=[
 {hp:1,dmg:1,rate:1},{hp:1.28,dmg:1.12,rate:1.6},{hp:1.65,dmg:1.26,rate:2.8},
 {hp:2.1,dmg:1.42,rate:5},{hp:2.7,dmg:1.6,rate:9}
]
const blank=()=>[0,0,0]
function stack(i){return {max:0,count:i?0:1,l:blank()}}
export function fresh(){
 return {wallet:0,open:1,gear:Array.from({length:6},()=>grades.slice(0,5).map((_,i)=>stack(i)))}
}
export function price(t,n){return Math.round([55,100,175,290,450][n]*(1+t*.75))}
export const risk=[0,0,16,24,32]
export function roll(p,id,t,k,random=Math.random){
 const s=p.gear[id-1]?.[t],n=s?.l[k]
 if(!s?.count||!Number.isInteger(n)||n>=5)return false
 const cost=price(t,n)
 if(p.wallet<cost)return false
 p.wallet-=cost
 const mods=attributes(s,t)
 const down=random()*100<risk[n]
 s.l[k]+=down?-1:1
 const value=s.l[k],done=s.l.every(x=>x===5)
 const changed=down?mods.pop():randomTrait(random)
 if(!down)mods.push(changed)
 s.mods=mods
 if(done){
  s.max++;s.l=blank();if(t)s.count--
  s.finished??=[]
  s.finished.unshift(mods)
  s.mods=s.spares?.shift()||[]
 }
 return {value,done,down,cost,label:label(changed)}
}
export function fuse(p,id,t){
 const row=p.gear[id-1],s=row?.[t]
 if(!s||!row[t+1]||s.max<fusionTotal)return false
 inherit(row,t,fusionTotal)
 s.max-=fusionTotal;row[t+1].count++
 return true
}
// Convert each owned stack entry once. Keep the original stacks as a legacy snapshot.
// The +2*t adjustment offsets the old 6*t base versus 4*t on individual weapons.
export function unifyWeapons(p){
 if(p.weaponsVersion===2)return
 const all=[...(p.loot||[])],equipped=[...(p.equipped||[])]
 let serial=all.reduce((n,a)=>Math.max(n,a.uid),p.serial||0)
 for(let id=1;id<=6;id++){
  let best=null
  for(let t=4;t>=0;t--){
   const s=p.gear[id-1][t]
   function make(levels,mods){
    const a={id,t,uid:++serial,factory:true,rank:0,rolls:levels.map(n=>n+2*t),mods:mods.map(m=>({...m}))}
    best??=a;all.push(a)
   }
   for(let i=0;i<s.max;i++)make([5,5,5],attributes({...s,finished:[s.finished?.[i]]},t,true))
   if(s.count)make(s.l,attributes(s,t))
   for(let i=1;i<s.count;i++)make(blank(),attributes({l:blank(),mods:s.spares?.[i-1]},t))
  }
  if(!picked(p,id))equipped[id-1]=best.uid
 }
 Object.assign(p,{loot:all,equipped,serial,weaponsVersion:2})
}
export function baseGear(p,id){
 if(p.weaponsVersion===2)return {t:0,passive:bonuses(constellation(p).ids),profile:tuningFor(p,id),stats:totals([])}
 const row=p.gear[id-1]
 const t=row.findLastIndex(s=>s.count||s.max),s=row[t]
 const levels=s.max?[5,5,5]:s.l
 const stats=levels.map((x,k)=>(t*6+x)*steps[k])
 const extra=totals(attributes(s,t,!!s.max))
 return {t,passive:bonuses(constellation(p).ids),profile:tuningFor(p,id),stats:extra.map((v,k)=>v+(stats[k]||0))}
}
export function bestGear(p,id){
 const w=picked(p,id)
 return w?{...baseGear(p,id),uid:w.uid,profile:w.profile??tuningFor(p,id),signature:w.signature,t:w.t,stats:gunStats(w),rank:w.rank}:baseGear(p,id)
}
// Assist only the recommended loadout in this room. No upgrades, signatures
// or affixes are copied, and the vault never receives the temporary bonus.
export function roomGear(p,id,step){
 const gear=bestGear(p,id)
 if(challenge(step)?.gun!==id)return gear
 const own=preview(gear,id)
 let best=own.dps
 for(let other=1;other<=6;other++){
  if(other!==id)best=Math.max(best,preview(bestGear(p,other),other).dps)
 }
 if(own.dps>0&&own.dps<best*.85)gear.roomBoost=best*.85/own.dps
 return gear
}
export function bank(storage){
 const key='halite.souls.v1'
 let raw=null,warning='',timer
 let p=fresh()
 try{
  raw=storage.getItem(key)
  if(raw!==null){
   const a=JSON.parse(raw)
   if(!Number.isSafeInteger(a.wallet)||a.wallet<0||!Number.isInteger(a.open)||!maps[a.open-1]||a.gear.length!==6||!a.gear.every(row=>row.length===5&&row[0].count&&row.every(s=>[s.max,s.count].every(x=>Number.isSafeInteger(x)&&x>=0)&&s.l.length===3&&s.l.every(n=>Number.isInteger(n)&&n>=0&&n<=5))))throw Error()
   if(a.training!==undefined&&(!Array.isArray(a.training)||a.training.length!==3||a.training.some(n=>!Number.isInteger(n)||n<0||n>3)))delete a.training
   p=a
  }
 }catch{warning='Không đọc được bộ nhớ. Tiến trình chỉ giữ trong phiên này.'}
 function save(){
  clearTimeout(timer);timer=null
  if(warning)return
  try{
   if(storage.getItem(key)!==raw){warning='Dữ liệu đã đổi ở tab khác. Tải lại để đồng bộ. Phiên này không lưu.';return}
   const next=JSON.stringify(p)
   storage.setItem(key,next);raw=next
  }catch{warning='Không lưu được trên máy. Tiến trình chỉ giữ trong phiên này.'}
 }
 return {p,save,get warning(){return warning},credit(n){
  p.wallet+=n
  if(!timer)timer=setTimeout(()=>{timer=null;save()},900)
 },flush:save}
}
