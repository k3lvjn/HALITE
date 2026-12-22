import {ammo} from './ammo.js'

// Multipliers apply after flat gear bonuses. Each gun keeps its own setting.
export const profiles=[
 {name:'Cân bằng',damage:1,rate:1,range:1,spread:1},
 {name:'Liên thanh',damage:.78,rate:1.28,range:.88,spread:1.1},
 {name:'Hạng nặng',damage:1.35,rate:.74,range:1,spread:1.12},
 {name:'Tầm xa',damage:1.1,rate:.86,range:1.32,spread:.78},
 {name:'Cận chiến',damage:1.16,rate:.94,range:.72,spread:1.16}
]
export function selectProfile(p,id,index){
 if(!Number.isInteger(id)||!ammo[id]||!Number.isInteger(index)||!profiles[index])return false
 if(!Array.isArray(p.tuning))p.tuning=[]
 p.tuning[id-1]=index
 return true
}
export function tuningFor(p,id){
 const index=p.tuning?.[id-1]
 return Number.isInteger(index)&&profiles[index]?index:0
}
export function tuning(gear){
 const b=gear?.passive||{}
 const profile=profiles[gear?.profile]||profiles[0],stats=gear?.stats||[]
 return {
  damage:profile.damage*(1+(b.power||0)/100)*(gear?.roomBoost||1),rate:profile.rate*(1+(b.rate||0)/100),spread:profile.spread*(b.precision?.88:1),
  rateFor(id){return this.rate*(id===1&&b.sidearm?1.12:1)},
  rangeFor(id){return this.range*(id===3&&b.burstFire?1.12:id===4&&b.buckshot?1.15:1)},
  crit:((stats[2]||0)+(b.crit||0))/100,zone:1+(b.zone||0)/100,
  range:profile.range*(1+((stats[7]||0)+(b.reach||0))/100),
  magnet:2.55*(1+((stats[8]||0)+(b.pull||0))/100),
  recovery:Math.max(.5,1-((stats[9]||0)+(b.spell||0))/100)
 }
}
export const weaponPower=kind=>kind.power*(kind.id===4?4.1:1)
export function preview(gear,id){
 const gun=ammo[id],m=tuning(gear),stats=gear.stats
 const damage=Math.round(28*weaponPower(gun)*(1+stats[0]/100)*m.damage)
 const rate=m.rateFor(id)*(1+stats[1]/100)/(.12*gun.rate)
 const range=gun.speed*gun.life*m.rangeFor(id)
 return {damage,rate,range,dps:Math.round(damage*rate*(1+Math.min(1,m.crit)*(gear.passive?.lethal?1.12:1)))}
}
const names={damage:'sát thương',rate:'tốc bắn',range:'tầm bắn',spread:'độ tản'}
export function profilePanel(gear,id){
 const current=profiles[gear.profile],base=preview({...gear,profile:0},id)
 const choices=profiles.map((p,index)=>'<button data-go="tune-'+index+'" aria-pressed="'+(gear.profile===index)+'">'+p.name+'</button>').join('')
 const values=preview(gear,id)
 const metrics=['Sát thương','Phát/giây','Tầm bắn','DPS dự kiến']
 const notes=Object.keys(names).filter(k=>current[k]!==1).map(k=>(current[k]>1?'+':'−')+Math.round(Math.abs(current[k]-1)*100)+'% '+names[k]).join(' · ')
 const cells=['damage','rate','range','dps'].map((key,i)=>{
  const value=values[key],better=+(value-base[key]).toFixed(2)
  return '<span>'+metrics[i]+'<b class="'+(better>0?'more':better<0?'less':'')+'">'+(i===1||i===2?value.toFixed(1).replace('.',','):value)+(i===2?' m':'')+'</b></span>'
 }).join('')
 return '<div role="group" class="tuning" aria-label="Chỉnh súng"><div class="modes">'+choices+'</div><div class="numbers">'+cells+'</div><small>'+(notes||'Thông số gốc của súng đang trang bị. Đổi miễn phí, lưu riêng từng súng.')+'</small><small>DPS tính cả chí mạng và cây vĩnh viễn, chưa tính kỹ năng trong trận.</small></div>'
}
