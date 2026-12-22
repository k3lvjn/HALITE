import {assignResistance} from './resistance.js'
import {drops} from './loot.js'
import {tuning} from './weaponTuning.js'
import {assignRole,specialize} from './threats.js'
import {challenge} from './matchups.js'
import {initSkills} from './skills.js'
import {field} from './field.js'
import {maps} from './forge.js'
import {difficulty,worldOf} from './survivalMaps.js'
// Per-wave arrivals, independent of survivors still alive.
export const population=[40,65,95,130,170,215,265,320,380,445,510,575,640,705,765,820,870,920,965,1000]
export function xpGoal(level,survivalMode=true){
 const base=10+6*(level-1)+Math.round(.075*(level-1)**2)
 // The level 99 bar still has the old cost. Only the next bar gets harder.
 return !survivalMode||level<100?base:Math.round(base*Math.min(4,2.5+.05*(level-100)))
}
function wavePlan(world,wave){
 const ease=([0,1,.75,.5][world]||0)*Math.min(1,Math.max(0,(11-wave)/6))
 const seconds=world&&wave<=5?([0,40,38,36][world]||35):30
 const count=Math.round(population[Math.min(wave,population.length)-1]*(1-.2*ease))
 return {ease,seconds,count}
}
// Cumulative rounding makes a magnet sweep pay exactly as much as single pickups.
export function soulTotal(base){
 return base+Math.floor((3*Math.min(base,200)+base)/20)
}
export function survival(g,event){
 Object.assign(g,{bosses:0,orbs:[],energy:0,goal:xpGoal(1),level:1,choices:[],ranks:{},power:28,interval:.12})
 const stage=g.campaign?.stage||5,map=g.campaign?.step?difficulty(g.campaign.step):maps[g.campaign?stage-1:0]
 const world=g.surge&&g.campaign?.step?worldOf(g.campaign.step):0
 let plan=wavePlan(world,1),nextWave=plan.seconds,announced=false
 g.limit=600;g.souls=0;g.gateWaves=0
 if(g.surge){
  g.challenge=challenge(g.campaign?.step)
  g.population=plan.count
  g.waveSeconds=plan.seconds
  g.queuedEnemies=g.population
 }
 const guns=drops(g,event)
 const tune=tuning(g.campaign)
 let units=0,nextSweep=100
 const deck=initSkills(g),pickup=field(g,deck,event)
 let bossAt=g.surge?690:90,serial=0
 function scale(e){
  assignResistance(e)
  const n=g.wave-1
  e.baseHP??=e.max
  e.baseSpeed??=e.speed
  const ratio=e.hp/e.max,boss=e.type==='boss'
  // Increase boss endurance without multiplying the bonus again on wave changes.
  const durability=boss?2.2+Math.min(.66,.22*g.bosses):1.18
  // Ordinary enemies scale mostly in numbers. Boss endurance stays independent.
  const factor=g.surge&&(!boss||e.role==='mini'||e.role==='final')?1+.2*n+.005*n*n:1+.18*n+.022*n*n
  // Derive from the original stats, so promotions don't compound the gate bonus.
  const relief=boss?0:plan.ease
  e.max=Math.round(map.hp*e.baseHP*durability*factor*(1+.25*g.bosses)*(1-.12*relief)*(1+.12*g.gateWaves))
  e.hp=Math.max(1,Math.round(e.max*ratio))
  e.speed=(e.enraged?2.18:e.baseSpeed)*(boss?1.03:1.06)*(1+Math.min(.82,.045*n))
  e.strength=map.dmg*(boss?1.06:1.10)*(1+.08*n+.1*g.bosses)*(1-.14*relief)*(1+.06*g.gateWaves)
  if(e.affix==='heavy')e.strength*=1.18
  if(e.affix==='swift')e.speed*=1.18
  e.haste=1+Math.min(1,.055*n)
 }
 function promote(){
  g.bosses++
  bossAt=Math.max(bossAt,g.elapsed+12)
  for(const e of g.enemies)if(e.hp>0)scale(e)
  event('promote',g.hero,g.bosses)
 }
 function advance(){
  // The ten-minute milestone is independent of the opening wave cadence.
  const reminder=!announced&&g.elapsed>=g.limit&&g.surge&&!g.gate&&g.siteGoal>g.quest?.cleared
  if(reminder)announced=true
  if(g.elapsed<nextWave){
   if(reminder)event('timeLimit',g.hero)
   return
  }
  while(g.elapsed>=nextWave){
   g.wave++
   plan=wavePlan(world,g.wave)
   if(g.surge){
    if(world&&g.gate&&nextWave>g.gate.opened)g.gateWaves++
    g.population=plan.count
    g.queuedEnemies+=g.population
    g.waveSeconds=g.gateWaves?30:plan.seconds
   }
   nextWave+=g.waveSeconds||30
  }
  if(g.surge)specialize(g)
  for(const e of g.enemies)if(e.hp>0)scale(e)
  event(reminder?'timeLimit':'threat',g.hero,g.wave)
 }
 function spawn(){
  const limit=g.surge?1000:Math.min(96,14+6*g.wave)
  if(g.gate)bossAt=Math.max(bossAt,g.gate.opened+12)
  const boss=(g.gate||!g.quest||g.quest.count===g.quest.list.length)&&g.elapsed>=bossAt&&!g.enemies.some(e=>e.type==='boss')
  if(g.enemies.length>=limit-(boss||g.surge?0:1))return
  if(g.surge&&!boss&&!g.queuedEnemies)return
  return boss?'b':serial%6===4?'s':'h'
 }
 function arrive(e){
  serial++
  if(e.type==='boss')bossAt=g.elapsed+90
  else if(g.surge){
   g.queuedEnemies--
   assignRole(e,g.elapsed,serial,g.ring?null:g.challenge)
  }
  scale(e)
  return Math.max(.1,.83/(1+.18*(g.wave-1)))
 }
 function drop(e){
  guns.drop(e)
  // Keep late-wave bonuses for reaching ultimate tiers in dense waves.
  const multiplier=g.surge?(g.level>=60?5:g.level>=40?3:1):1
  const value=(e.type==='boss'?12:e.type==='spitter'?3:1)*multiplier
  const a={x:e.x,z:e.z,value,age:0,seed:serial+g.kills,magnet:false}
  a.units=e.type==='boss'?24:e.type==='spitter'?2:1
  if(e.role==='treasure')a.units+=60
  if(g.campaign?.passive?.bounty&&(e.type==='boss'||e.role==='elite'))a.units*=2
  a.units*=1+(g.runes[4]?.15:0)+(g.campaign?.passive?.gold||0)/100
  if(g.orbs.length>=240){
   // Never evict a crystal already travelling to the player.
   const i=g.orbs.findIndex(o=>!o.flight)
   if(i<0){
    g.orbs[0].value+=a.value;g.orbs[0].units+=a.units;g.pull.total+=a.value
    return
   }
   const old=g.orbs.splice(i,1)[0]
   a.value+=old.value;a.units+=old.units||0
  }
  g.orbs.push(a)
 }
 function levelUp(){
  if(g.pull||g.hero.hp<=0||g.choices.length)return
  // Resolve XP and element milestones first. Mission picks never spend XP.
  g.rewardSite=null
  if(g.energy>=g.goal){
   g.energy-=g.goal;g.level++;g.goal=xpGoal(g.level,!!g.surge)
   if(g.campaign?.passive?.recover)g.hero.hp=Math.min(g.hero.max,g.hero.hp+3)
  }else if(g.quest?.rewards.length){
   g.rewardSite=g.quest.rewards.shift()
  }else return
  deck.draw()
  event('level',g.hero,g.level)
 }
 function choose(id){
  const skill=g.choices.find(s=>s.id===id)
  if(!skill)return false
  if(g.choices[0].special){
   g.nextVariant=g.level+3
   g.skippedVariant=skill.special?null:g.choices[0].key
  }
  deck.apply(skill)
  g.choices=[];g.inv=Math.max(g.inv,.65)
  levelUp()
  return true
 }
 function collect(dt){
  guns.tick(dt)
  let sweep=pickup(dt)
  if(g.campaign?.passive?.collector&&g.kills>=nextSweep){
   nextSweep=100*(1+Math.floor(g.kills/100))
   sweep=true
  }
  if(sweep){
   if(!g.orbs.length&&!g.pull)event('found',g.hero,'Không còn tinh thể')
   if(g.orbs.length){
    g.pull??={age:0,total:0,rest:0}
    g.pull.rest=0
    for(const a of g.orbs){
     if(a.flight)continue
     const d=Math.hypot(a.x-g.hero.x,a.z-g.hero.z)
     const phase=((a.seed??0)*.618034)%1
     a.flight={distance:d,age:-phase*.21,duration:.42+.58*d/(d+12),bend:(phase-.5)*1.5,trail:[]}
     g.pull.total+=a.value
    }
   }
  }
  if(g.pull)g.pull.age+=dt
  const pickupRange=tune.magnet*(1+.2*(g.ranks.pickup||0))*(g.bioSurge>0?2:1)
  let gained=0, flying=false
  for(let i=g.orbs.length-1;i>=0;i--){
   const a=g.orbs[i],dx=g.hero.x-a.x,dz=g.hero.z-a.z
   const f=a.flight
   if(f){
    f.age+=dt
    if(f.age<f.duration){
     flying=true
     if(f.age<=0)continue
     const t=f.age/f.duration,prev=Math.max(0,(f.age-dt)/f.duration)
     // Shrink the remaining radius relative to the moving hero. Far drops
     // cross offscreen space quickly, then curl into view at readable speed.
     const radius=u=>(1-u*u)/(1+f.distance*.22*u*u)
     const factor=radius(t)/radius(prev),angle=f.bend*(t-prev)
     const c=Math.cos(angle)*factor,s=Math.sin(angle)*factor
     f.trail.push({x:a.x,z:a.z,h:f.height??.29,age:f.age})
     while(f.trail[0].age<f.age-.105)f.trail.shift()
     a.x=g.hero.x-dx*c+dz*s;a.z=g.hero.z-dz*c-dx*s
     f.height=.29+.54*t+.54*Math.sin(Math.PI*t)
     continue
    }
   }
   if(f){gained+=a.value;units+=a.units||0;g.orbs.splice(i,1);continue}
   a.age+=dt
   if(a.age<.23)continue
   const dd=dx*dx+dz*dz
   if(dd<pickupRange*pickupRange)a.magnet=true
   if(!a.magnet)continue
   const d=Math.sqrt(dd)
   if(d<.48){gained+=a.value;units+=a.units||0;g.orbs.splice(i,1);continue}
   const step=Math.min(1,dt*13*(g.campaign?.passive?.scavenge?1.3:1)/d)
   a.x+=dx*step;a.z+=dz*step
  }
  if(gained&&g.campaign){
   const base=Math.floor(units*map.rate+1e-6)
   const total=g.surge&&g.campaign.step?soulTotal(base):base,delta=total-g.souls
   g.soulBonus=total-base
   g.souls=total
   if(delta)event('souls',g.hero,delta)
  }
  if(gained){
   g.energy+=gained
   if(!g.pull||g.pull.age>=(g.pull.nextTone||0)){
    event('collect',g.hero,gained)
    if(g.pull)g.pull.nextTone=g.pull.age+.075
   }
  }
  if(g.pull){
   if(flying)return
   g.pull.rest+=dt
   if(g.pull.rest<.14)return
   event('found',g.hero,'Hút toàn bản đồ · +'+g.pull.total+' XP')
   g.pull=null
  }
  if(gained||g.energy>=g.goal||g.quest?.rewards.length)levelUp()
 }
 return {promote,advance,spawn,arrive,drop,choose,collect,scale}
}
// Reuse four small crystal sprites instead of issuing paths and gradients
// for every drop during a full-map pull. Motion and pickup stay independent.
const crystals=new Map()
function crystal(color){
 let tile=crystals.get(color)
 if(tile)return tile
 tile=document.createElement('canvas')
 tile.width=tile.height=48
 const c=tile.getContext('2d')
 c.translate(24,24)
 const halo=c.createRadialGradient(0,0,4,0,0,24)
 halo.addColorStop(0,color+'77');halo.addColorStop(1,color+'00')
 c.fillStyle=halo;c.fillRect(-24,-24,48,48)
 c.beginPath();c.moveTo(0,-18);c.lineTo(10,0);c.lineTo(0,18);c.lineTo(-10,0);c.closePath()
 c.fillStyle=color;c.fill();c.strokeStyle='#192243';c.lineWidth=3.5;c.stroke()
 c.beginPath();c.moveTo(0,-13);c.lineTo(3.3,0);c.lineTo(0,7);c.lineTo(-7,0)
 c.fillStyle='white';c.fill()
 crystals.set(color,tile)
 return tile
}
export function drawEnergy(ctx,g,cam,X,Y){
 if(!g.endless)return
 ctx.save()
 if(g.pull){
  const x=X(g.hero),y=Y(g.hero,.15),t=g.pull.age
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  for(let i=0;i<2;i++){
   const p=(t*1.95+i*.5)%1,r=cam.k*(.32+2.1*(1-p)**2)
   ctx.globalAlpha=.68*Math.sin(Math.PI*p)
   ctx.strokeStyle=i?'#4effed':'#84caff';ctx.lineWidth=1.8
   ctx.beginPath();ctx.ellipse(x,y,r,r*.57,0,0,Math.PI*2);ctx.stroke()
  }
  ctx.restore()
 }
 ctx.imageSmoothingEnabled=true
 for(const a of g.orbs){
  const u=X(a),v=Y(a),t=g.time*2.1+(a.seed??0)
  if(u< -50||v< -50||u>cam.w+50||v>cam.h+80)continue
  const r=Math.max(4,cam.k*.101)*(a.value>=10?1.86:a.value>=3?1.34:1)
  const y=Y(a,a.flight?.height??.29+.035*Math.sin(t)+.56*Math.sin(Math.min(1,a.age/.43)*Math.PI))
  const color=a.value>=10?'#ffbb26':a.value>=3?'#bc71ff':g.campaign?'#75edff':'#00ffd9'
  const trail=a.flight?.trail
  if(trail?.length){
   ctx.save()
   ctx.globalCompositeOperation='lighter'
   ctx.lineCap='round'
   let x0=u,y0=y
   for(let j=trail.length-1;j>=0;j-=g.liteFX?3:1){
    const b=trail[j],x1=X(b),y1=Y(b,b.h),p=(j+1)/trail.length
    ctx.strokeStyle=color;ctx.lineWidth=r*p;ctx.globalAlpha=.68*p
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke()
    x0=x1;y0=y1
   }
   ctx.restore()
  }
  // Keep the same silhouette and halo across FX budgets and orb counts.
  const size=Math.round(r*1.86)
  ctx.drawImage(crystal(color),Math.round(u)-size,Math.round(y)-size,size*2,size*2)
 }
 ctx.restore()
}
