import {loadout} from './ammo.js'
import {tuning} from './weaponTuning.js'

// Called once per input frame. All attacks still go through the normal combat cooldowns.
export function autoCombat(game){
 const tune=tuning(game.campaign)
 let locked=null,nextScan=0,aligned=null
 const lanes=new Uint16Array(64),nearest=new Array(64),depth=new Float64Array(64)
 return function assist(input,settings){
  const shoot=settings.autoFire&&!input.fire
  const pulse=settings.autoPulse&&!input.pulse&&game.pulse<=0
  const id=game.build?.id,sticky=id==='lock'||id==='heat'
  if(!shoot||input.aim||(!settings.calm&&!sticky))locked=null
  if(!shoot&&!pulse)return input
  const hero=game.hero,gun=loadout(hero.motion)
  const range=(gun.speed*gun.life*tune.rangeFor(gun.id)*(id==='breach'?.85:1)*(game.specialties?.boomerang==='short'?.5:1))**2
  const direct=shoot&&!input.aim
  const scan=direct&&(id==='line'||id==='mines')&&game.time>=nextScan
  if(scan){nextScan=game.time+.18;lanes.fill(0);depth.fill(Infinity);aligned=null}
  let elite=null,priority=Infinity
  const front=game.specialties?.nova==='front'
  const radius=(5.4*tune.zone*(1+(game.heroSpec?.passive?.zone||0)/100)+(game.mastery?.nova?.perk||0))*(front?1.5:1)
  const facing=e=>!front||(e.x-hero.x)*Math.sin(input.yaw)+(e.z-hero.z)*Math.cos(input.yaw)>=.45*Math.hypot(e.x-hero.x,e.z-hero.z)
  const cautious=id==='counter'||id==='paint'||id==='mines'
  if(pulse&&id==='counter')input.pulse=game.bolts.some(b=>!b.own&&(b.x-hero.x)**2+(b.z-hero.z)**2<radius**2&&facing(b)&&
   (b.x-hero.x)*b.vx+(b.z-hero.z)*b.vz<0)
  if(pulse&&(id==='paint'&&game.tech.marks.length>=2||id==='mines'&&game.tech.mines.length>=2))input.pulse=true
  let best=range,target=null,prior=Infinity
  for(const e of game.enemies){
   if(e.hp<=0||e.delay>0)continue
   const d=(e.x-hero.x)**2+(e.z-hero.z)**2
   if(e===locked)prior=d
   if(direct&&d<=range){
    if(scan){
     const bin=Math.round(Math.atan2(e.x-hero.x,e.z-hero.z)*32/Math.PI)&63
     lanes[bin]++
     if(d<depth[bin]){depth[bin]=d;nearest[bin]=e}
    }
    if(id==='hunt'&&(e.type==='boss'||e.role==='elite')&&d<priority){priority=d;elite=e}
   }
   if(pulse&&!input.pulse&&d<=((cautious?1.6:radius)+e.r)**2&&(direct||facing(e))){
    input.pulse=true
    if(!shoot)break
   }
   if(shoot&&d<=best){target=e;best=d}
  }
  // Ignore small distance changes between neighbours. A closer threat,
  // a dead target or a target beyond the gun's reach still switches immediately.
  if(locked&&prior<=range&&(sticky&&best>2.25||prior<=best*1.32)){target=locked;best=prior}
  if(scan){
   let count=1
   for(let i=0;i<64;i++)if(lanes[i]>count){aligned=nearest[i];count=lanes[i]}
  }
  const preferred=elite||(direct&&(id==='line'||id==='mines')&&aligned)
  if(preferred?.hp>0&&best>3){
   const d=(preferred.x-hero.x)**2+(preferred.z-hero.z)**2
   if(d<=range){target=preferred;best=d}
  }
  if(direct&&(settings.calm||sticky))locked=target
  // Between automatic volleys with no target, ignore the parked mouse.
  // Manual aim and actual shots always own the facing direction.
  if(direct&&!target){
   input.yaw=input.x*input.x+input.z*input.z>.04**2?Math.atan2(input.x,input.z):hero.yaw
  }
  if(target){
   input.fire=true
   if(!input.aim){
    input.yaw=Math.atan2(target.x-hero.x,target.z-hero.z)
    input.reach=Math.sqrt(best)
    if(id){input.auto=true;input.range=Math.sqrt(range)}
   }
  }
  return input
 }
}
