import {resistanceBadge} from './resistance.js'
import {paired} from './builds.js'
import {markImpact,detonate,buildPulse,paintBuild} from './buildCombat.js'
import {quartz,companion,droneShot,wave,arcLink} from './guardianFX.js'
import {signatureTier} from './loot.js'
import {tuning,weaponPower} from './weaponTuning.js'
import {markRole} from './threats.js'
import {drawStatus} from './elementFX.js'
import {rayPower,hues} from './skills.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),tau=2*Math.PI
const linkDuration=.29
const tint={fire:'#ff6e26',ice:'#82faff',bolt:'#9f93ff',venom:'#abff38',gem:'#ff78ba'}
// Critical chance and damage belong to the firing stance, even after a long flight.
export const critColors=['#fff5cf','#ffe466','#ff9a46','#ff79ec','#ff526c']
export function critTier(rate){
 return rate>=.75?4:rate>=.50?3:rate>=.25?2:1
}
export function shotCritical(b,chance,random=Math.random){
 const total=Math.min(1,chance+(b.volley?.stance==='walk'?.15:0))
 return total>0&&random()<total?critTier(total):0
}
export function criticalDamage(b,damage,extra=0){
 return Math.round(damage*((b.volley?.stance==='crouch'?2.30:2)+extra))
}

export function powers(g,hit){
 const r=g.ranks,h=g.hero,tune=tuning(g.campaign)
 const mastery=g.mastery||{}
 const passive=g.campaign?.passive||{}
 const drones=[]
 let burst=0,trail=null,trailTick=0,lastHeal=0,leech=0,nextDrone=0,nextOrbit=0,previous=0
 function link(a,b,color,radius=0){
  const limit=g.liteFX?20:90
  if(g.links.length>=limit)g.links.splice(0,g.links.length-limit+1)
  g.links.push({x:a.x,z:a.z,y:a.y??.85,to:{x:b.x,z:b.z},color,radius,start:g.time})
 }
 function near(p,range,skip,forward=false){
  let target,best=range*range
  for(const e of g.enemies){
   if(e.hp<=0||skip?.has(e)||e.delay>0)continue
   const d=(p.x-e.x)**2+(p.z-e.z)**2
   if(d<best&&(!forward||(e.x-p.x)*p.vx+(e.z-p.z)*p.vz>0)){best=d;target=e}
  }
  return target
 }
 function area(e,radius,power,color,source='Nổ nguyên tố',element){
  if(source!=='Sóng xung kích')link(e,e,color,radius)
  for(const a of g.enemies)if(a.hp>0&&dist(a,e)<radius+a.r)hit(a,power,source,0,element)
 }
 function poison(e,n=1){
  e.stacks=Math.min(2+r.venom,(e.poison>g.time?e.stacks:0)+n)
  e.poison=g.time+4+(mastery.venom?.perk||0)
 }
 function freeze(e,seconds){
  if(e.freezeWait>g.time)return
  e.frozen=g.time+seconds*(e.type==='boss'?.3:1)
  e.freezeWait=g.time+3
 }
 function chain(e,n,damage){
  damage=Math.round(damage*(1+(mastery.bolt?.bonus||0)))
  const skip=new Set([e])
  for(let i=0;i<n;i++){
   const b=near(e,4.4+(mastery.bolt?.perk||0),skip)
   if(!b)break
   b.electric=g.time+.42;link(e,b,tint.bolt);skip.add(b);hit(b,damage,'Sét nối',0,'bolt')
   if(r.plasma)b.burn=g.time+2+(mastery.fire?.perk||0)
   if(r.storm)b.chill=g.time+1.6+(mastery.ice?.bonus||0)
   if(r.shock)poison(b)
   e=b
  }
 }
 function modify(kind){
  // Cấp 1..5 giữ nguyên +20%/cấp; từ cấp 6 tăng chậm hơn để đạn không che kín màn hình.
  const gRank=r.giant||0,scale=1+Math.min(gRank,5)*.2+Math.max(0,gRank-5)*.03
  const elements=Object.keys(tint).filter(k=>r[k])
  const element=g.fusion?.id||g.element||elements[Math.floor(g.time*5)%elements.length]||'normal'
  // Giữ nguyên 5 tia cơ bản của Shotgun (id=4) và chia đều sát thương theo số tia.
  const extra=r.multi||0,count=(kind.id===4?(kind.count||5):1)+extra
  return {...kind,scale,size:kind.size*scale,power:weaponPower(kind)*rayPower(extra)*(1+extra)/count*(1+(mastery.multi?.bonus||0)),count,
   pierce:(kind.pierce||1)+(r.pierce||0)+(kind.id===5&&passive.sniper?1:0),
   splash:kind.splash?kind.splash*(passive.blast?1.15:1):0,

   element,color:hues[element],enchanted:element!=='normal'}
 }
 function aim(b,e,turn=1){
  const u=Math.atan2(e.z-b.z,e.x-b.x),v=Math.atan2(b.vz,b.vx),d=Math.atan2(Math.sin(u-v),Math.cos(u-v))
  const a=v+Math.sign(d)*Math.min(Math.abs(d),turn)
  b.vx=b.kind.speed*Math.cos(a);b.vz=b.kind.speed*Math.sin(a)
 }
 function recall(b){
  const rank=r.boomerang||(b.relay?2:0)
  if(!rank||b.returning||b.fragment)return false
  b.returning=true;b.target=null;b.bounces=0;b.life=1.45
  b.seen.clear();b.remaining=b.kind.pierce+(b.kind.directReturn?2:0)
  b.damage=Math.max(1,Math.round(b.damage*.12*rank))
  b.age=0;b.start={y:b.height}
  return true
 }
 function guide(b,dt){
  if(b.returning){
   const anchor=b.anchor||h
   const x=anchor.x-b.x,z=anchor.z-b.z,d=Math.hypot(x,z)
   if(d<.4){
    if(b.relay&&paired(g)&&!(g.tech.staminaAt>g.time)){
     g.stamina=Math.min(100,g.stamina+8);g.tech.staminaAt=g.time+1
    }
    b.life=0;return
   }
   const f=Math.min(b.kind.speed*1.65,d/dt)/d
   b.vx=x*f;b.vz=z*f;return
  }
  if(b.kind?.home?.hp>0&&!b.seen?.has(b.kind.home)){aim(b,b.kind.home,dt*8);return}
  if(!r.seek)return
  if(!b.target||b.target.hp<=0){
   if(b.scan>g.time)return
   b.scan=g.time+.1;b.target=near(b,6,b.seen,true)
  }
  if(b.target)aim(b,b.target,dt*2*r.seek)
 }
 function impact(b,e,damage=b.damage){
  const chance=(g.runes?.[6]?.03:0)+.05*(r.crit||0)+tune.crit+(g.heroSpec?.passive?.crit||0)/100
  let extra=0
  if(b.kind?.hunt&&(e.x-h.x)**2+(e.z-h.z)**2>=64)extra+=.35
  if(e.breachUntil>g.time)extra+=.15
  if(passive.close&&(e.x-h.x)**2+(e.z-h.z)**2<=16)extra+=.08
  if(passive.execute&&e.hp<e.max*.25)extra+=.12
  if(passive.opener&&e.hp===e.max)extra+=.12
  if(passive.hunter&&e.type==='spitter')extra+=.10
  if(passive.rifle&&b.kind?.id===2&&(e.type==='boss'||e.role==='elite'))extra+=.10
  if(extra)damage=Math.round(damage*(1+extra))
  if(g.campaign?.passive?.marksman&&!b.fragment&&!b.returning&&(e.x-h.x)**2+(e.z-h.z)**2>=64)damage=Math.round(damage*1.15)
  if(g.campaign?.signature===4&&e.hp<e.max*.3)damage=Math.round(damage*(1.18+.06*signatureTier(g.campaign.rank)))
  const focus=g.branches?.includes('focus')&&(e.type==='boss'||e.role==='elite')
  if(g.campaign?.passive?.boss&&(e.type==='boss'||e.role==='elite'))damage=Math.round(damage*(1+g.campaign.passive.boss/100))
  if(focus)damage=Math.round(damage*(g.branches.length===2&&!g.branches.includes('trail')?1.25:1.15))
  const t=g.time,crit=shotCritical(b,chance),d=crit?criticalDamage(b,damage,(passive.lethal?.12:0)+(g.overclock>0?.25:0)):damage
  if(crit&&!g.liteFX)link(e,e,critColors[crit],.42)
  const rate=Math.min(.01,.0015*(r.leech||0)+(g.campaign?.stats?.[5]||0)/100)
  if(g.build&&!b.volley?.targets.has(e))markImpact(g,b,e)
  const before=e.hp
  hit(e,d,b.fragment?'Vỡ mảnh':b.returning?'Đạn hồi':'Đạn chính',crit,b.kind?.element)
  if(rate&&h.hp>0&&h.hp<h.max&&!b.fragment&&!b.returning&&!e.dummy)
   leech=Math.min(1,leech+rate*Math.max(0,before-Math.max(0,e.hp)))
  if(g.branches?.includes('burst')&&b.volley&&!b.volley.burst){
   b.volley.burst=true
   if(++burst%4===0)area(e,g.branches.includes('trail')?3:1.8,Math.round(g.power*.35),hues[g.element],'Dư chấn',b.kind?.element)
  }
  // The whole volley, including its fragments and return pass, shares one proc per victim.
  if(!b.volley?.targets.has(e)){
   b.volley?.targets.add(e)
   if(r.fire)e.burn=t+2+(mastery.fire?.perk||0)
   if(r.ice)e.chill=t+1.6+(mastery.ice?.bonus||0)
   if(r.frost||b.volley?.freeze)freeze(e,r.frost?.7:b.volley.freeze)
   if(r.venom){
    poison(e)
    if(r.blight&&e.stacks>=3)freeze(e,.5)
    if(r.toxic&&e.stacks>=3){e.stacks=0;area(e,1.9,32,'#c5f747',undefined,'venom')}
   }
   if(r.gem){
    e.gems=((e.gems||0)+1)%3
    if(!e.gems){
     e.shatter=t+.28
     const radius=(r.magma?2:1.65)+(mastery.gem?.perk||0)
     area(e,radius,Math.round(14*r.gem*(1+(mastery.gem?.bonus||0))),g.fusion?.color||tint.gem,undefined,'gem')
     if(r.prism)chain(e,3,22)
     if(r.magma||r.glacier||r.spore){
      for(const a of g.enemies)if(a.hp>0&&dist(a,e)<radius+a.r){
       if(r.magma)a.burn=t+2+(mastery.fire?.perk||0)
       if(r.glacier)freeze(a,.5)
       if(r.spore)poison(a,2)
      }
     }
    }
   }
   if(r.bolt){e.electric=t+.42;chain(e,r.bolt,Math.max(1,Math.round(.18*d)))}
  }
  if(r.split&&!b.returning&&!b.fragment&&!b.split){
   b.split=true
   for(let j=0;j<r.split&&g.bolts.length<160;j++){
    const angle=Math.atan2(b.vz,b.vx)+(j%2?1:-1)*(.42+.32*Math.floor(j/2))
    g.bolts.push({...b,age:0,seed:b.seed+j+1,fragment:true,seen:new Set([e]),remaining:1,bounces:0,target:null,start:{y:b.height},life:.32,damage:Math.max(1,Math.round(.20*b.damage)),vx:b.kind.speed*Math.cos(angle),vz:b.kind.speed*Math.sin(angle)})
   }
  }
  b.target=null
 }
 function bounce(b){
  if(!b.bounces)return false
  const e=near(b,6,b.seen)
  if(!e)return false
  b.bounces--;b.remaining=1;b.target=e;aim(b,e,tau)
  b.age=0;b.start={y:b.height};b.life=Math.max(b.life,.37)
  return true
 }
 function tick(){
  const t=g.time
  if(h.hp<=0)return
  if(t-lastHeal>=1){lastHeal=t;h.hp=Math.min(h.max,h.hp+(r.regen||0)+Math.floor(leech));leech-=Math.floor(leech)}
  if(g.castUltimate){
   g.castUltimate=false
   if(g.level>=60&&g.fusion&&t>=g.ultimateAt){
    const awake=g.level>=80,radius=(awake?8:6)*tune.zone*(1+(g.heroSpec?.passive?.zone||0)/100)
    g.ultimateAt=t+(awake?14:20)*tune.recovery*Math.max(.5,1-(g.heroSpec?.passive?.spell||0)/100)
    area(h,radius,Math.round(g.power*(awake?4:2.5)*(passive.cataclysm?1.2:1)),g.fusion.color,'Tuyệt kỹ',g.fusion.id)
    for(const e of g.enemies)if(e.hp>0&&dist(h,e)<radius+e.r){
     if(r.fire)e.burn=t+3+(mastery.fire?.perk||0)
     if(r.ice)freeze(e,1)
     if(r.venom)poison(e,2)
     if(r.gem)e.gems=2
     if(r.bolt){e.electric=t+.45;e.wait+=.45}
    }
   }
  }
  if(g.branches?.includes('trail')){
   const m=h.motion
   if(m.inDash&&trail?.id!==m.dashSerial)trail={id:m.dashSerial,x:m.oldX,z:m.oldZ,end:t+2}
   if(m.inDash){trail.u=h.x;trail.v=h.z}
   if(trail&&t<trail.end&&t>=trailTick){
    trailTick=t+.3
    const dx=trail.u-trail.x,dz=trail.v-trail.z
    link({...trail,y:.12},{x:trail.u,z:trail.v},hues[g.element])
    for(const e of g.enemies){
     const x=e.x-trail.x,z=e.z-trail.z
     const f=Math.min(1,Math.max(0,(x*dx+z*dz)/(dx*dx+dz*dz||1)))
     if((x-f*dx)**2+(z-f*dz)**2<(e.r+.65)**2){
      e.trailSlow=t+.4
      hit(e,g.branches.includes('focus')?12:6,'Vệt lướt',0,g.fusion?.id||g.element)
     }
    }
   }
  }
  g.links=g.links.filter(l=>t-l.start<linkDuration)
  if(t-previous>=.5){
   previous=t
   for(const e of g.enemies){
    if(e.burn>t&&e.hp>0)hit(e,Math.round(3*r.fire*(1+(mastery.fire?.bonus||0))),'Thiêu đốt',0,'fire')
    if(e.poison>t&&e.hp>0)hit(e,Math.round(3*e.stacks*(1+(mastery.venom?.bonus||0))),'Độc tố',0,'venom')
   }
  }
  if(r.nova&&t>=g.nextPulse){g.novaWave={x:h.x,z:h.z,start:t,radius:Math.min(12,2.6+.45*r.nova+(mastery.nova?.perk||0))};area(h,g.novaWave.radius,17*r.nova,'#69fff0','Sóng xung kích')
   if(g.build?.id==='mines'&&paired(g))detonate(g,area,h,g.novaWave.radius)
   g.nextPulse=t+4*(1-(mastery.nova?.bonus||0))}
  g.companions.length=0
  const command=g.build?.id==='command',coordinated=command&&paired(g),patrol=g.specialties?.drone==='patrol'
  const assigned=t>=nextDrone&&(patrol||coordinated)?new Set():null
  for(const type of ['drone','orbit']){
   const drone=type==='drone',n=drone&&command?Math.min(5,1+(r.drone||0)):r[type]||0
   for(let i=0;i<n;i++){
    const a=t*(drone?1.4:3.7)+tau*i/n,d=drone?1.17:2.05
    const p=drone?(drones[i]??={}):{}
    p.x=h.x+Math.cos(a)*d;p.z=h.z+Math.sin(a)*d
    p.y=drone?1.48-.48*Math.max(0,Math.sin(a))**3+.075*Math.sin(t*3+i*2.4):.8
    p.drone=drone;p.angle=a
    g.companions.push(p)
    if(drone&&t>=nextDrone){
     const range=8+(mastery.drone?.perk||0)+(patrol?3:0)
     const follow=command&&(i===0||coordinated)&&g.tech.markEnd>t?g.tech.mark:
      g.specialties?.drone==='swarm'&&g.tech.droneEnd>t?g.tech.droneMark:null
     const mark=follow?.hp>0&&dist(p,follow)<=range?follow:null
     const e=mark||near(p,range,assigned)
     if(e)assigned?.add(e)
     if(e){
      p.fired=t;p.target={x:e.x,z:e.z}
      link(p,e,'#62cebc');g.links.at(-1).drone=true
      hit(e,Math.round(g.power*.75*(1+(mastery.drone?.bonus||0))*(passive.sentinel?1.15:1)),'Drone')
     }
    }else if(!drone&&t>=nextOrbit){
     for(const e of g.enemies)if(e.hp>0&&dist(e,p)<e.r+.42){link(p,e,tint.gem);hit(e,Math.round(.4*g.power*(passive.sentinel?1.15:1)),'Quỹ đạo')}
    }
   }
  }
  if(t>=nextDrone&&(r.drone||command))nextDrone=t+.85
  if(t>=nextOrbit)nextOrbit=t+.16
 }
 return {recall,tick,modify,impact,bounce,guide,pulseBuild:()=>buildPulse(g,area,hit,link)}
}
const statusTypes={burn:'fire',chill:'ice',electric:'bolt',poison:'venom',gems:'gem'},statusKeys=Object.keys(statusTypes)
export function paintPowers(c,g,cam,X,Y){
 if(!g.endless&&!g.lab)return
 const k=cam.k,t=g.time
 c.save()
 paintBuild(c,g,k,X,Y)
 const nova=g.novaWave
 if(nova&&g.ranks?.nova)wave(c,X(nova),Y(nova),nova.radius*k,(t-nova.start)/.63,g.liteFX,true)
 for(const l of g.links){
  // The death animation advances the clock while the power simulation is paused.
  const a=(t-l.start)/linkDuration
  if(!(a>=0&&a<1))continue
  const x=X(l),y=Y(l,l.y),u=X(l.to),v=Y(l.to,.85)
  if(l.drone){droneShot(c,x,y,u,v,a);continue}
  if(!l.radius){arcLink(c,x,y,u,v,a,l.color,g.liteFX);continue}
  c.globalAlpha=(1-a)*.68
  c.beginPath()
  const r=k*l.radius*Math.sqrt(a)
  c.ellipse(x,y,r,r*.75,0,0,tau)
  c.strokeStyle=l.color;c.lineWidth=4;c.stroke();c.strokeStyle='#fff';c.lineWidth=1.25;c.stroke()
 }
 c.globalAlpha=1
 for(const e of g.enemies){
  const x=X(e),y=Y(e,.85*e.s)
  if(x< -80||y< -80||x>cam.w+80||y>cam.h+80)continue
  if(e.role)markRole(c,e,x,y,k,!!cam.pads)
  if(e.resist)resistanceBadge(c,e,x,y-44,hues[e.resist])
  const age=t-e.strike
  if(age<.14){
   const r=Math.max(11,k*e.r)*(.84+age*3)
   c.globalAlpha=1-age/.14
   c.beginPath()
   for(let i=0;i<4;i++){
    const u=i*Math.PI/2+.3
    c.moveTo(x+r*Math.cos(u),y+r*Math.sin(u));c.arc(x,y,r,u,u+.94)
   }
   c.strokeStyle=e.hue;c.lineWidth=5;c.stroke()
   c.strokeStyle='#fff';c.lineWidth=1.8;c.stroke()
   c.globalAlpha=1
  }
  if(!(e.burn>t||e.chill>t||e.electric>t||e.poison>t||e.gems||e.shatter>t||e.frozen>t))continue
  const size=Math.max(20,k*e.r*1.75)
  for(const key of statusKeys){
   if(key==='gems'?!e.gems&&!(e.shatter>t):!(e[key]>t))continue
   const id=statusTypes[key]
   const factor=key==='gems'?(e.shatter>t?1.38:e.gems===2?1:.77):1
   drawStatus(c,id,x,y,size*factor,t)
   if(key==='gems'||key==='poison'){
    const count=key==='gems'?e.gems:e.stacks
    const v=Y(e,e.s*1.51)-(e.dummy?27:20)
    if(count>6){
     c.font='bold 10px sans-serif';c.textAlign='center'
     c.fillStyle='#27152fe6';c.fillRect(x-13,v-6,26,12)
     c.fillStyle=tint[id];c.fillText('×'+count,x,v+3)
    }else for(let j=0;j<count;j++){
     const u=x+(j-(count-1)/2)*6
     c.fillStyle='#27152f';c.fillRect(u-3,v-3,6,7)
     c.fillStyle=tint[id];c.fillRect(u-2,v-2,4,5)
    }
   }
  }
  if(e.frozen>t){
   c.strokeStyle='#bfffff';c.lineWidth=2;c.beginPath()
   c.arc(x,y,Math.max(11,k*e.r),0,tau);c.stroke()
  }
 }
 quartz(c,g,k,X(g.hero),Y(g.hero,g.hero.motion.height*.59))
 for(const p of g.companions)companion(c,p,g,k,X,Y)
 c.restore()
}
