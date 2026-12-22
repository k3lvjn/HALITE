import {randomTrait,totals,traits} from './traits.js'
import {runPoses} from './runPoses.js'
// A signature belongs to the individual drop. Affix rerolls never change it.
export const signatures=[
 ['Hỏa lực dồn',v=>'Mỗi loạt thứ 4 gây thêm '+(30+v*10)+'% sát thương.'],
 ['Phục kích',v=>'Loạt đầu trong 2 giây sau khi lướt gây thêm '+(40+v*15)+'% sát thương.'],
 ['Sương muối',v=>'Mỗi loạt thứ 5 đóng băng mục tiêu trong '+(.4+.1*v).toFixed(1).replace('.',',')+' giây.'],
 ['Đạn dội',v=>'Mỗi loạt thứ '+(5-v)+' nảy thêm một lần.'],
 ['Kết liễu',v=>'Thêm '+(18+v*6)+'% sát thương đạn lên mục tiêu dưới 30% máu.'],
 ['Xuyên giáp',v=>'Mỗi loạt thứ '+(5-v)+' xuyên thêm một mục tiêu.']
]
export const signatureTier=rank=>Math.floor((rank||0)/5)
export function empower(state,weapon,motion){
 const tier=signatureTier(weapon?.rank)
 const mod={power:1,bounce:0,pierce:0,freeze:0}
 state.shots++
 switch(weapon?.signature){
  case 0: if(state.shots%4===0)mod.power=1.3+tier*.1;break
  case 1:
   if(motion.dashSerial&&state.dash!==motion.dashSerial&&motion.dashAge<=2){
    mod.power=1.4+tier*.15;state.dash=motion.dashSerial
   }
   break
  case 2: if(state.shots%5===0)mod.freeze=.4+tier*.1;break
  case 3: if(state.shots%(5-tier)===0)mod.bounce=1;break
  case 5: if(state.shots%(5-tier)===0)mod.pierce=1;break
 }
 return mod
}
export const chances=[100,100,88,60,45,35,28,23,20,17]
export const upgradeCost=w=>Math.round((120+70*w.rank+20*w.rank*w.rank)*(1+.65*w.t))
export const salvage=w=>(w.t+1)*55+w.rank*35
export const rerollCost=(w,m)=>Math.round((90+45*w.t+30*w.rank)*(1+.25*Math.min(m.tries||0,12)))
export const title=w=>runPoses[w.id]+' +'+w.rank
function dropTier(stage,boss,random,world){
 if(world)return Math.max(0,Math.min(8,world-1))
 const luck=1+.22*(Math.min(5,stage)-1)
 const u=random()/luck
 // Giảm mạnh tỉ lệ rơi Legendary (t=3) và Mythic (t=4) để đồ hiếm giá trị hơn; boss vẫn tối thiểu Rare.
 return boss?(u<.0025?4:u<.032?3:u<.36?2:1):(u<.0002?4:u<.004?3:u<.06?2:u<.34?1:0)
}
export function treasure(stage,boss=false,random=Math.random,world=0){
 const t=dropTier(stage,boss,random,world)
 const id=1+Math.floor(random()*6)
 const rolls=[0,0,0]
 for(let i=0;i<3+t;i++)rolls[Math.floor(random()*3)]++
 const mods=Array.from({length:2+t},()=>randomTrait(random))
 return {id,t,rank:0,rolls,mods,signature:Math.floor(random()*signatures.length)}
}
export function picked(p,id){
 const uid=p.equipped?.[id-1]
 return uid&&p.loot?.find(w=>w.uid===uid&&w.id===id)
}
export function stash(p,w){
 p.loot??=[]
 p.serial=(p.serial||0)+1
 p.loot.unshift({...w,uid:p.serial})
}
export function chooseGun(p,id,uid){
 if(!Number.isInteger(id)||id<1||id>6)return false
 if(uid&&!p.loot?.some(w=>w.uid===uid&&w.id===id))return false
 p.equipped??=[]
 p.equipped[id-1]=uid
 return true
}
export function gunStats(w){
 const main=[6,2,1].map((step,i)=>(w.t*4+w.rolls[i])*step)
 return totals(w.mods).map((v,k)=>v+(main[k]||0))
}
export const focusCost=w=>Math.ceil(upgradeCost(w)*1.5)
export function improve(p,w,random=Math.random,stat=null){
 if(stat!==null&&![0,1,2].includes(stat))return null
 const cost=stat===null?upgradeCost(w):focusCost(w)
 if(!p.loot?.includes(w)||w.rank>=10||p.wallet<cost)return null
 p.wallet-=cost
 if(random()*100>=chances[w.rank])return {cost,ok:false}
 const k=stat??Math.floor(random()*3),m=randomTrait(random)
 w.rank++;w.rolls[k]++;w.mods.push(m)
 return {cost,ok:true,k,m}
}
export function recast(p,w,i,random=Math.random){
 const old=w.mods[i]
 if(!p.loot?.includes(w)||!old||old.lock)return false
 const cost=rerollCost(w,old)
 if(p.wallet<cost)return false
 const next=randomTrait(random)
 if(next.k===old.k&&next.q===old.q)next.k=(next.k+1+Math.floor(random()*(traits.length-1)))%traits.length
 next.tries=(old.tries||0)+1
 w.mods[i]=next;p.wallet-=cost
 return {old,next,cost}
}
export const fusionTotal=10,materialCount=fusionTotal-1
export const infusionCost=w=>[250,350,500,650,850,1100,1400,1800][w.t]
export const confirmSalvage=w=>w.t>=2||w.rank>0||w.mods.some(m=>m.q>=3)
export const protectedGun=(p,w)=>w.keep||picked(p,w.id)===w||w.mods.some(m=>m.lock)||!w.mods.length
export const canFeed=(p,w,a)=>a!==w&&a.t===w.t&&!protectedGun(p,a)
// Rank a separate list so opening the picker never changes inventory order.
export function fusionCandidates(p,w){
 if(!infusionCost(w)||!w.mods.length||!p.loot?.includes(w))return []
 return p.loot.filter(a=>canFeed(p,w,a)).map(gun=>({
  gun,valuable:confirmSalvage(gun),quality:gun.mods.reduce((sum,m)=>sum+m.q,0)
 })).sort((a,b)=>a.valuable-b.valuable||a.gun.t-b.gun.t||a.gun.rank-b.gun.rank||
  a.quality-b.quality||a.gun.uid-b.gun.uid).map(entry=>entry.gun)
}
function replaceMissingBase(p,id){
 if(p.weaponsVersion===2&&!p.loot.some(a=>a.factory&&a.id===id))
  p.loot.push({id,t:0,uid:++p.serial,factory:true,rank:0,rolls:[0,0,0],mods:[]})
}
export function infuse(p,w,materials,random=Math.random){
 const cost=infusionCost(w)
 if(!cost||!w.mods.length||p.wallet<cost||!p.loot?.includes(w)||materials.length!==materialCount||new Set(materials).size!==materialCount)return false
 for(const a of materials)if(!p.loot.includes(a)||!canFeed(p,w,a))return false
 const k=Math.floor(random()*3),m=randomTrait(random)
 p.loot=p.loot.filter(a=>!materials.includes(a))
 for(const a of materials)replaceMissingBase(p,a.id)
 p.wallet-=cost;w.t++;w.rolls[k]++;w.mods.push(m)
 return {cost,k,m}
}
export function recycle(p,w){
 if(!p.loot?.includes(w)||protectedGun(p,w))return false
 p.loot.splice(p.loot.indexOf(w),1)
 replaceMissingBase(p,w.id)
 p.wallet+=salvage(w)
 return true
}
export function recycleMany(p,guns){
 if(!p.loot?.length||!guns?.length)return {count:0,gained:0,guns:[]}
 const targets=[...new Set(guns)].filter(w=>p.loot.includes(w)&&!protectedGun(p,w))
 if(!targets.length)return {count:0,gained:0,guns:[]}
 const dropSet=new Set(targets)
 let gained=0
 p.loot=p.loot.filter(w=>!dropSet.has(w))
 for(const w of targets){
  replaceMissingBase(p,w.id)
  gained+=salvage(w)
 }
 p.wallet+=gained
 return {count:targets.length,gained,guns:targets}
}
export function drops(g,event){
 const list=g.gunDrops=[]
 g.foundGuns=0
 let next=0,miss=0
 function drop(e){
  if(!g.campaign||g.campaign.editorPreview||g.crowdTest)return
  const boss=e.type==='boss'||e.role==='treasure'
  if(!boss){
   if(g.time<next)return
   const chance=e.role==='elite'?.22:.012
   if(++miss<(g.foundGuns?135:36)&&Math.random()>=chance)return
  }
  miss=0;next=g.time+18
  const item=treasure(g.campaign.stage||1,boss,Math.random,g.campaign.world)
  list.push({x:e.x,z:e.z,item,life:70})
  event('weaponDrop',e,item)
 }
 function tick(dt){
  for(let i=list.length-1;i>=0;i--){
   const b=list[i]
   if(g.ring&&Math.hypot(g.ring.x-b.x,g.ring.z-b.z)>g.ring.r)continue
   b.life-=dt
   if(b.life<0){list.splice(i,1);continue}
   if(Math.hypot(g.hero.x-b.x,g.hero.z-b.z)>1.65)continue
   list.splice(i,1);g.foundGuns++
   event('weaponPickup',b,b.item)
  }
 }
 return {drop,tick}
}
