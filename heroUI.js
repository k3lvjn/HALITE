import {heroRecovery,heroZone,heroSkillActiveTime} from './heroes.js'
import {tuning} from './weaponTuning.js'

const tiles={shield:0,stasis:1,overclock:2,surge:3,vortex:4,passive:5}
const number=n=>n.toLocaleString('vi',{maximumFractionDigits:2})
export function heroArt(id){
 const tile=tiles[id]
 return '<i class="skillArt" aria-hidden="true"><i class="heroArt" style="background-position:'+tile%3*50+'% '+Math.floor(tile/3)*100+'%"></i></i>'
}
export function heroCard(spec,game=null,open=true){
 const s=spec.skill,gear=tuning(game?.campaign)
 const cd=s.cd*gear.recovery*heroRecovery(spec)
 const radius=s.radius?number(s.radius*gear.zone*heroZone(spec))+' m':''
 const health=game?.hero.max
 const extra=radius||(!health?'':s.id==='shield'?Math.round(health*.45)+' khiên':s.id==='surge'?'+'+Math.round(health*.25)+' máu':'')
 const stats=['Hồi '+number(cd)+' s',number(s.duration)+' s hiệu lực',extra].filter(Boolean).join('  ·  ')
 const unlock='Qua '+spec.unlock.journey+' màn Đi cảnh hoặc '+spec.unlock.survival+' màn Sinh tồn'
 const tag=open?spec.role:unlock
 return '<div class="heroSheet" style="--hero-hue:'+spec.accent+'">'+
  '<div class="heroSheetHead"><strong>'+spec.name+'</strong><span>'+tag+'</span></div>'+
  heroArt(s.id)+'<div class="heroDetails"><div><kbd>X</kbd><b>'+s.name+'</b></div>'+
  '<small>'+stats+'</small><p>'+s.desc+'</p></div>'+
  '<div class="heroPassive">'+heroArt('passive')+'<b>Nội tại</b>'+spec.passiveText+'</div>'+
  (game?'':'<button class="heroTrial" aria-label="Thử '+s.name+' trong sân tập">Thử chiêu</button>')+'</div>'
}
export function setHeroButton(btn,spec){
 const s=spec.skill
 btn.style.setProperty('--hero-hue',spec.accent)
 btn.title=s.name+' (X) · '+s.desc
 btn.setAttribute('aria-label',btn.title)
 btn.innerHTML=heroArt(s.id)+'<span>'+s.short+'</span><kbd>X</kbd><b></b><i class="heroMeter"></i>'
 delete btn.dataset.state
}
export function updateHeroButton(btn,g){
 const remaining=heroSkillActiveTime(g),cooldown=Math.max(0,g.heroSkill)
 const state=remaining>0?'active':cooldown>0?'cooling':'ready'
 if(btn.dataset.state!==state)btn.dataset.state=state
 const seconds=remaining||cooldown
 const tenth=Math.ceil(seconds*10)/10
 const label=seconds?((remaining?g.heroShield>0?g.heroShield+' · ':'Còn ':'Hồi ')+tenth.toFixed(1).replace('.',',')+' s'):''
 const value=btn.children[3]
 if(value.textContent!==label)value.textContent=label
 const ratio=remaining?remaining/g.heroSpec.skill.duration:cooldown?1-cooldown/(g.heroCooldown||cooldown):1
 const step=String(Math.max(0,Math.min(100,Math.round(ratio*100))))
 if(btn.dataset.charge!==step){
  btn.dataset.charge=step
  btn.style.setProperty('--charge',String(Number(step)/100))
 }
}
