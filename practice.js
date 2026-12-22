import {masteries,masteryAt,masteryText} from './mastery.js'
import {skillArt} from './skillArt.js'
import {catalog,initSkills,elements,fusionFor,rayPower} from './skills.js'
import {styleChoices,weaponOf,skillLimit,equipBuild,buildInfo,buildIcon} from './builds.js'
import {powers} from './powers.js'
import {resetHeroSkill} from './heroes.js'

export function training(g,actor,hit,resetFire,setFx){
 const samples=[]
 let sum=0
 const lab={count:1,last:0,peak:0,total:0,hits:0,dps:0}
 function record(d){
  if(samples.at(-1)?.[0]===g.time)samples.at(-1)[1]+=d
  else samples.push([g.time,d])
  sum+=d
  lab.total+=d;lab.last=d;lab.peak=Math.max(lab.peak,d);lab.hits++
 }
 function tick(){
  while(samples.length&&samples[0][0]<=g.time-3)sum-=samples.shift()[1]
  lab.dps=sum/3
  if(!g.heroTrial||!g.enemies.length||!(g.heroShield||g.stasisZone))return
  // The test range fires three harmless bolts when testing either defensive skill.
  const cast=g.heroCooldown-g.heroSkill
  if(lab.lastCast==null||cast<lab.lastCast)lab.fired=0
  lab.lastCast=cast
  if(lab.fired>=3||cast<.18+lab.fired*.64)return
  const src=g.enemies[lab.fired++%g.enemies.length],h=g.hero
  const speed=5.2/(Math.hypot(h.x-src.x,h.z-src.z)||1)
  g.bolts.push({own:false,trial:true,style:'spitter',originType:'spitter',height:.83,age:0,size:1,
   x:src.x,z:src.z,vx:(h.x-src.x)*speed,vz:(h.z-src.z)*speed,life:3,damage:Math.ceil(h.max*.16)})
 }
 function reset(count=lab.count){
  samples.length=0;sum=0
  Object.assign(lab,{count,last:0,peak:0,total:0,hits:0,dps:0,lastCast:null,fired:0})
  resetFire()
  resetHeroSkill(g)
  g.bolts=[];g.enemies=[];g.pulse=0
  const ranks=g.ranks||{},prior=g.mastery||{}
  g.ranks={}
  const deck=initSkills(g)
  if(lab.style)equipBuild(g,lab.style)
  g.stamina=100;g.tired=false;g.rest=0
  g.hero.hp=g.hero.max;g.hero.motion.dashLeft=0;g.power=28;g.interval=.12;g.armor=1
  for(const s of catalog)if(ranks[s.id]&&!s.a)deck.apply({...s,gain:ranks[s.id]})
  if(g.heroTrial&&g.heroSpec.skill.id==='surge')g.hero.hp=Math.ceil(g.hero.max*.6)
  for(const s of catalog)if(prior[s.id]&&g.ranks[s.id]===skillLimit(g,s))g.mastery[s.id]=prior[s.id]
  const active=elements.filter(s=>g.ranks[s.id])
  if(active.length===2){
   g.fusion=fusionFor(active[0].id,active[1].id)
   g.ranks[g.fusion.id]=1
  }
  setFx(powers(g,hit))
  for(let i=0;i<count;i++){
   const [dx,dz]=[[0,0],[-1.38,0],[1.38,0],[0,-1.48],[0,1.46]][i]
   const a=actor('hound',g.hero.x+dx,g.hero.z-3.5+dz,.93,.475,100)
   Object.assign(a,{dummy:true,trialTarget:!!g.heroTrial,delay:0,blast:Infinity,yaw:0,index:i+1})
   g.enemies.push(a)
  }
 }
 function change(id,n){
  const s=catalog.find(x=>x.id===id)
  if(!s)return
  if(s.a){
   for(const e of elements)g.ranks[e.id]=n>0&&[s.a,s.b].includes(e.id)?g.ranks[e.id]||1:0
   reset();return
  }
  if(masteries[id]&&g.ranks[id]===skillLimit(g,s)&&(n>0||g.mastery[id])){
   const rank=(g.mastery[id]?.rank||0)+n
   if(rank>0)g.mastery[id]=masteryAt(id,rank)
   else delete g.mastery[id]
   reset();return
  }
  g.ranks[id]=Math.min(skillLimit(g,s),Math.max(0,(g.ranks[id]||0)+n))
  reset()
 }
 function setStyle(key){
  lab.style=styleChoices(weaponOf(g)).find(s=>s.id===key&&s!==lab.style)
  reset()
 }
 function clear(){g.ranks={};setStyle(null)}
 Object.assign(lab,{record,tick,reset,change,clear,setStyle})
 g.lab=lab
 reset()
}
export function labPanel(g){
 let group=-1
 const styles='<h3>Lối chơi cấp 5 · Chọn lại để tắt</h3><div class="labModes stylesLab">'+styleChoices(weaponOf(g)).map(s=>'<button data-go="style-'+s.id+'" aria-pressed="'+(s===g.build)+'">'+buildIcon(s.icon)+s.name+'</button>').join('')+'</div>'+buildInfo(g,catalog)
 const rows=catalog.map(s=>{
  const rank=g.ranks[s.id]||0
  const header=group===s.group?'':'<h3>'+['Đường đạn','Nguyên tố','Sinh lực','Đồng hành','Dung hợp'][s.group]+'</h3>'
  group=s.group
  const desc=s.a?[s.a,s.b].map(id=>catalog.find(v=>v.id===id).name).join(' + ')+' · '+s.desc:s.desc
  const max=skillLimit(g,s),ready=rank===max&&masteries[s.id],level=g.mastery[s.id]?.rank||0
  const detail=ready?'<small class="labMastery">'+(level?'Tinh thông '+level+' · '+masteryText(s.id,level):'MAX · Bấm + để thử Tinh thông')+'</small>':''
  return header+'<div class="labRow">'+skillArt(s)+'<div><b>'+s.name+'</b><small>'+desc+'</small>'+detail+'</div><button data-go="minus-'+s.id+'" aria-label="Giảm '+s.name+'" '+(!rank?'disabled':'')+'>−</button><span>'+rank+'/'+max+'</span><button data-go="plus-'+s.id+'" aria-label="Tăng '+s.name+'" '+(rank===max&&!ready?'disabled':'')+'>+</button></div>'
 }).join('')
 return '<div class="labModes">'+[0,1,5].map(n=>'<button data-go="targets-'+n+'" aria-pressed="'+(n===g.lab.count)+'">'+(n?n+' bia':'Sân trống')+'</button>').join('')+'</div><div class="labList">'+styles+'<p>Mỗi tia gây '+Math.round(100*rayPower(g.ranks.multi||0))+'% sát thương. Chọn + ở mục Dung hợp để thử ngay một cặp. Bia đứng yên, máu vô hạn. DPS tính tổng sát thương lên mọi bia trong 3 giây game gần nhất chia 3. Đổi súng hoặc kỹ năng sẽ đo lại.</p>'+rows+'</div><div class="labFooter"><button data-go="wipe">Xóa skill</button><button class="primary" data-go="resume">Thử ngay</button></div>'
}
