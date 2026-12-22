export const traits=[
 ['Sức mạnh',1,2,3,5],['Tốc độ bắn',1,2,3,4],['Chí mạng',.5,1,1.5,2],
 ['Máu tối đa',2,4,6,10],['Tốc độ chạy',1,2,3,4],['Hút máu',.05,.1,.15,.2],['Giảm hồi lướt',1,2,3,5],
 ['Tầm bắn',3,5,7,10],['Tầm hút tinh thể',4,6,9,12],['Giảm hồi xung và tuyệt kỹ',1,2,3,4]
]
export const caps=[30,20,15,80,15,.5,20,30,50,15]
export const cost=t=>90*(1+t)
export const value=m=>traits[m.k][m.q+1]
export const label=m=>'+'+String(value(m)).replace('.',',')+(m.k===3?' ':'% ')+traits[m.k][0].toLowerCase()
export function randomTrait(random=Math.random){
 const k=Math.floor(random()*traits.length),n=random()
 return {k,q:n<.62?0:n<.88?1:n<.98?2:3}
}
export function legacy(n){
 return Array.from({length:n},(_,i)=>({k:[0,3,1,3,2][i%5],q:i%5===4?1:0}))
}
export function attributes(s,t,max=false){
 const n=t*15+(max?15:s.l.reduce((a,b)=>a+b,0))
 const list=max?s.finished?.[0]:s.mods
 if(!Array.isArray(list)||list.length!==n||list.some(m=>!m||!Number.isInteger(m.k)||!traits[m.k]||!Number.isInteger(m.q)||m.q<0||m.q>3))return legacy(n)
 return list
}
export function editTrait(p,id,t,max,i,action,random=Math.random){
 const s=p.gear[id-1]?.[t]
 if(!s||!(max?s.max:s.count))return
 const list=attributes(s,t,max),m=list[i]
 if(!Number.isInteger(i)||!m)return
 if(action==='lock')m.lock=!m.lock
 else if(action==='reroll'&&!m.lock&&p.wallet>=cost(t)){
  p.wallet-=cost(t)
  const next=randomTrait(random)
  // A paid reroll must visibly change the line, even with a deterministic RNG.
  if(next.k===m.k&&next.q===m.q)next.k=(m.k+1+Math.floor(random()*(traits.length-1)))%traits.length
  list[i]=next
 }else return
 if(max)(s.finished??=[])[0]=list
 else s.mods=list
 return list[i]
}
export function inherit(row,t,count){
 const s=row[t],dest=row[t+1]
 const copies=[]
 for(let j=0;j<count;j++){
  copies.push(attributes(s,t,true))
  s.finished?.shift()
 }
 // Copy the strongest line at each position. A manually locked line takes priority.
 const merged=copies[0].map((_,i)=>copies.map(a=>a[i]).sort((a,b)=>Number(!!b.lock)-Number(!!a.lock)||b.q-a.q)[0])
 if(dest.count)(dest.spares??=[]).push(merged)
 else dest.mods=merged
}
export function totals(list){
 const sums=caps.map(()=>0)
 for(const m of list)sums[m.k]=Math.min(caps[m.k],+(sums[m.k]+value(m)).toFixed(2))
 return sums
}
