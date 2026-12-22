import {skillArt} from './skillArt.js'

// First rank gain, then the secondary gain unlocked every five ranks.
// Values are fractions unless the unit is a time or distance.
export const masteries={
 multi:[.03,'Sát thương mỗi tia','%',.08,'Thu hẹp góc bắn','%'],
 fire:[.08,'Sát thương đốt','%',.5,'Thời gian đốt',' s'],
 bolt:[.05,'Sát thương sét lan','%',.6,'Tầm sét lan',' m'],
 drone:[.05,'Sát thương drone','%',1,'Tầm bắn drone',' m'],
 nova:[.03,'Giảm hồi xung E và tự động','%',.45,'Bán kính xung',' m'],
 armor:[.02,'Giảm sát thương còn lại','%',.1,'Miễn thương sau khi trúng đòn',' s'],
 ice:[.1,'Thời gian làm chậm',' s',.05,'Làm chậm thêm','%'],
 venom:[.06,'Sát thương độc','%',.5,'Thời gian nhiễm độc',' s'],
 gem:[.05,'Sát thương nổ','%',.25,'Bán kính nổ',' m']
}
export function masteryAt(id,rank){
 const spec=masteries[id],tier=Math.floor(rank/5)
 // Bounded gains, even in very long runs. Never multiply a previous bonus.
 return {rank,bonus:spec[0]*10*rank/(9+rank),perk:spec[3]*2*tier/(1+tier)}
}
function value(n,unit){
 return String(+((unit==='%'?100:1)*n).toFixed(2)).replace('.',',')+unit
}
export function masteryText(id,rank){
 const [,main,u,,perk,v]=masteries[id],current=masteryAt(id,rank)
 return main+' +'+value(current.bonus,u)+(current.perk?' · '+perk+' +'+value(current.perk,v):'')
}
export function masteryPool(g,skills){
 return skills.filter(s=>masteries[s.id]&&g.ranks[s.id]>=s.max)
  .map(s=>({id:'mastery-'+s.id,mastery:s.id,name:s.name}))
}
export function masteryCard(g,s,i){
 const id=s.mastery,rank=g.mastery[id]?.rank||0
 const [,main,u,,perk,v]=masteries[id]
 const before=masteryAt(id,rank),after=masteryAt(id,rank+1)
 const milestone=5*(1+Math.floor(rank/5)),unlock=milestone===rank+1
 const tone=unlock?'#ffcd73':'#76e0ca'
 return '<div class="offer" style="--tone:'+tone+'"><button class="take" data-go="skill-'+s.id+'"><kbd>'+(i+1)+'</kbd>'+skillArt({id})+
  '<div><b>'+s.name+'<i class="rankStep">Tinh thông '+rank+' → '+(rank+1)+'</i></b>'+
  '<span>'+main+'<br>'+value(before.bonus,u)+' → '+value(after.bonus,u)+'</span>'+
  '<em>'+(unlock?'Mở ngay':'Mốc '+milestone)+' · '+perk+' +'+value(masteryAt(id,milestone).perk,v)+'</em></div></button></div>'
}
