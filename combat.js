import {assignResistance,resistedDamage} from './resistance.js'
import {pursuit} from './enemyPaths.js'
import {prepareAttack,releaseAttack} from './enemyAttacks.js'
import {empower} from './loot.js'
import {heroById,heroRecovery,heroZone,resetHeroSkill,castHeroSkill,tickHeroSkill,absorbHeroShield} from './heroes.js'
import {tuning} from './weaponTuning.js'
import {bossDamage,milestone,specialMove} from './threats.js'
import {openGate,enteredGate} from './gates.js'
import {missions} from './missions.js'
import {closeRing,contain} from './field.js'
import {rotation} from './variants.js'
import {training} from './practice.js'
import {powers,shotCritical,criticalDamage} from './powers.js'
import {encounters} from './encounters.js'
import {survival} from './survival.js'
import {loadout,elevation,impactDamage} from './ammo.js'
import {counterShot} from './matchups.js'
import {advanceManny} from './manny.js'
import {prepareShot,advanceBuild} from './buildCombat.js'
import {resetMotion,moveHero,footprint} from './locomotion.js'
import {wet} from './surface.js'
import {resetArena,breakArena,stageStart,insideIsland,confineIsland,nearby,sin,cos} from './arena.js'
const clamp=(n,m)=>Math.min(m,Math.max(-m,n)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// Each group arrives in a short stagger, with a lull between groups.
const swarm=[48,72,96].map((limit,i)=>({
 packs:Array.from({length:8+i*4},(_,j)=>(i===2&&!j?'b':'h')+'hhhshhh'),limit,rest:.22
}))
export const totals=swarm.map(w=>w.packs.join('').length)
function actor(type,x,z,s,r,hp){
 return {type,x,z,s,r,hp,max:hp,yaw:2.45,step:0,run:0,flash:0,wind:0,kick:0,rush:0,stride:0,wait:1.3,stun:0,vx:0,vz:0,
  role:null,affix:null,variant:undefined,baseHP:undefined,baseSpeed:undefined,strength:1,haste:1,delay:0,blast:Infinity,
  trailSlow:0,side:1,order:0,deferred:0,special:false,zone:0,maxWind:0,fromZone:false,chill:0,frozen:0,poison:0,burn:0,
  followPath:false,pathMap:null,pathX:0,pathZ:0,pathAt:0,sightAt:0,chargeTime:0,chargeAt:0,cx:0,cz:0,healAt:0,fuse:undefined}
}
function confine(a){
 confineIsland(a)
 for(const b of nearby(a.x,a.z,4,4,true)){
  const dx=a.x-b.x,dz=a.z-b.z,r=b.r+a.r,dd=dx*dx+dz*dz
  if(dd>=r*r)continue
  if(!dd){a.x+=r;continue}
  const u=r/Math.sqrt(dd)-1
  a.x+=dx*u;a.z+=dz*u
 }
}
export function play(event=()=>{},practice=false,horde=false,campaign=null,heroId=campaign?.hero||'main'){
 const endless=!practice&&!horde
 const tune=tuning(campaign),passive=campaign?.passive||{}
 const salvos={shots:0}
 let shieldAt=0
 const grid=new Map(),cells=[],large=[]
 let scale=.5
 function spatialIndex(tight=false){
  // A walker or tank is under 0.61 m in radius. Smaller cells keep the
  // 3x3 separation query local even when the entire wave piles up.
  scale=tight?.8:.5
  grid.clear();large.length=0
  for(const e of g.enemies)insert(e)
 }
 function insert(e){
   const key=Math.floor(e.x*scale)+Math.floor(e.z*scale)*65536
   if(scale>.5&&e.r>.61)large.push(e)
   let list=grid.get(key)
   if(!list){
    list=cells[grid.size]??=[];list.length=0;grid.set(key,list)
   }
   list.push(e)
 }
 function separate(e,b){
  if(b===e)return
  const dx=e.x-b.x,dz=e.z-b.z,R=e.r+b.r,dd=dx*dx+dz*dz
  if(dd>=R*R)return
  if(dd<1e-10){e.x+=.05;return}
  const w=(R/Math.sqrt(dd)-1)*.38;e.x+=dx*w;e.z+=dz*w
 }

 if(resetArena())event('resetArena')
 const [spawnX,spawnZ]=stageStart(campaign?.stage)
 const hero=actor('hero',spawnX,spawnZ,1,.39,100)
 resetMotion(hero)
 const heroSpec=heroById(heroId)
 const g={heroSpec,campaign,stamina:100,tired:false,rest:0,endless,horde,practice,hero,enemies:[],bolts:[],time:0,score:0,wave:0,kills:0,dash:0,pulse:0,heroSkill:0,power:19,interval:.137,inv:0,armor:1,ended:false}
 resetHeroSkill(g)
 if(horde){g.power=40;g.interval=.102;g.armor=.66}
 const detour=pursuit(g)
 const objectives=endless?missions(g,event):null
 g.surge=!!(endless&&!campaign?.chapter&&!campaign?.enemyZones?.length&&!campaign?.editorPreview)
 const run=endless?survival(g,event):null
 // Each run owns its trigger state. A retry starts with every zone armed.
 const zones=endless&&campaign?.enemyZones?.length?campaign.enemyZones.map(z=>({...z,sent:0,retry:0})):null
 const packs=endless&&!zones?encounters(g):null
 let fx=endless?powers(g,hit):null
 if(run)g.choose=run.choose
 let volleyAt=0,relocations=0
 let queued=null,promote=false,dodge=null,pulseUntil=-1
 function cancelActions(){queued=dodge=null;pulseUntil=-1}
 let pack=0,next=0,spawn=0,shot=0,serial=0,end=0
 if(practice)g.enableLab=()=>{
  training(g,actor,hit,()=>{cancelActions();shot=0},nextFx=>{fx=nextFx})
 }
 function containHero(a){
  // Step through overlapping banks so a long dash cannot cross a thin wall.
  const dx=a.x-a.motion.oldX,dz=a.z-a.motion.oldZ
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.24))
  a.x=a.motion.oldX;a.z=a.motion.oldZ
  for(let i=0;i<n;i++){
   const x=a.x,z=a.z
   a.x+=dx/n;a.z+=dz/n
   confine(a)
   if(g.ring)contain(g.ring,a,x,z)
   if(nearby(a.x,a.z).some(b=>(b.x-a.x)**2+(b.z-a.z)**2<(b.r+a.r-.001)**2)){
    a.x=x;a.z=z
    break
   }
  }
 }
 function begin(up){
  cancelActions();shot=0
  if(up==='speed')g.interval*=.76
  if(up==='power')g.power+=8
  if(up==='armor')g.armor*=.66
  if(!g.wave&&!endless){
   const hpBonus=heroSpec.passive?.hp||0
   if(hpBonus)hero.max+=hpBonus
  }
  resetHeroSkill(g)
  hero.hp=g.wave?Math.min(hero.max,hero.hp+32):hero.max
  g.stamina=100;g.tired=false;g.rest=0
  g.wave++;g.elapsed=0;g.pending=practice||endless?0:swarm[g.wave-1].packs.join('').length;pack=next=0;spawn=0;g.inv=.9;g.dash=g.pulse=0;g.bolts=[];end=0;g.ended=false
  event('wave',hero,g.wave)
 }
 // A pack can follow a long sprint without creating extra enemies,
 // resetting boss health or leaving the last target behind on the map.
 function arrival(distance,formation=null){
  for(let i=0;i<64;i++){
   serial++
   const a=formation&&i<24?formation.angle+Math.ceil(i/2)*(i%2?1:-1)*.105:1.25+(serial-1)*2.39996
   let d=formation?Math.max(distance,Math.min(22,(g.viewRadius||0)+.8))+formation.back+i%3*.55:distance+(horde?3.65:1.35)*sin(serial*1.2+i*.71)
   if(g.surge&&g.population>=60){
    // Spread arrivals across an annulus instead of fighting over one rim.
    d+=((serial*37)%101)/101*Math.min(13,2+g.population*.025)
   }
   if(formation&&g.gate&&(g.gate.x-hero.x)*sin(a)+(g.gate.z-hero.z)*cos(a)>.78*dist(hero,g.gate))continue
   const x=hero.x+sin(a)*d,z=hero.z+cos(a)*d
   if(!insideIsland(x,z,1.5))continue
   if(nearby(x,z,4,4,true).some(b=>(x-b.x)**2+(z-b.z)**2<(b.r+1.44)**2))continue
   if(g.surge&&g.population>=60?occupied({x,z},.64):g.enemies.some(e=>(x-e.x)**2+(z-e.z)**2<(e.r+(horde?.81:1.65))**2))continue
   return {x,z}
  }
 }
 function occupied(p,r){
  const center=Math.floor(p.x*scale)+Math.floor(p.z*scale)*65536
  const reach=scale>.5||r>.81?2:1
  for(let i=-reach;i<=reach;i++)for(let j=-reach;j<=reach;j++){
   const list=grid.get(center+i+j*65536)
   if(list)for(const e of list)if((e.x-p.x)**2+(e.z-p.z)**2<(e.r+r+.12)**2)return true
  }
  return false
 }
 function zonePoint(zone,r){
  // Sample inside the circle, keeping enemies away from the player and solids.
  for(let j=0;j<96;j++){
   const a=(zone.sent+j)*2.399963+zone.retry
   const d=(zone.r-r)*Math.sqrt(zone.count>32?1-((zone.sent*37+j*53)%96)/96:1-j/96)
   const p={x:zone.x+sin(a)*d,z:zone.z+cos(a)*d}
   if(dist(hero,p)<r+1.6||!insideIsland(p.x,p.z,r+.12))continue
   if(nearby(p.x,p.z).some(b=>dist(b,p)<b.r+r+.1))continue
   if(occupied(p,r))continue
   return p
  }
 }
 function triggerZones(){
  let budget=12,ready=false
  const site=g.quest?.target
  const limit=site&&!site.done&&!g.quest.active&&site.guard>=0&&!site.boss&&dist(hero,site)<=(site.radius??2.85)?999:1000
  for(const zone of zones){
   if(zone.sent>=zone.count||zone.retry>g.time||dist(hero,zone)>zone.r)continue
   if(g.enemies.length>=limit)return
   if(!ready){spatialIndex();ready=true}
   while(zone.sent<zone.count&&g.enemies.length<limit){
    const kind=zone.kind==='mix'?(zone.sent%3===2?'spitter':'hound'):zone.kind
    const key=kind==='hound'?'h':kind==='spitter'?'s':'b'
    const pos=zonePoint(zone,key==='b'?1.07:.51)
    if(!pos){zone.retry=g.time+.25;break}
    serial++
    insert(summon(null,{key,kind,pos}))
    zone.sent++
    if(--budget===0)return
   }
  }
 }
 function clearRing(){
  const ids=breakArena(g.ring)
  if(ids.length)event('clearArena',g.ring,ids)
 }
 function summon(site=null,zoneSpawn=null){
  if(g.enemies.length>=1000){
   if(!site||!g.surge)return
   // A mission boss can replace the most distant walker at the hard cap.
   let far=-1,best=-1
   for(let i=0;i<g.enemies.length;i++){
    const e=g.enemies[i],d=(e.x-hero.x)**2+(e.z-hero.z)**2
    if(e.type!=='boss'&&d>best){far=i;best=d}
   }
   if(far<0)return
   g.enemies.splice(far,1)
   g.queuedEnemies++
  }
  const wave=swarm[g.wave-1]
  let key=zoneSpawn?.key??(site?"b":endless?run.spawn():wave.packs[pack][next])
  if(!key){spawn=.1;return}
  if(!endless&&g.enemies.length>=wave.limit)return
  const formation=packs&&!site&&key!=='b'?packs.next():null
  if(formation)key=formation.key
  if(g.surge&&g.elapsed<240&&key==='s')key='h'
  const group=wave?.packs[pack],boss=key==='b',range=key==='s'
  if(g.surge&&!site&&g.population>=60)spatialIndex()
  const pos=zoneSpawn?.pos??(site?{x:site.x+(site.x>hero.x?4.3:-4.3),z:site.z}:arrival(endless?9.8:horde?10.4:pack===0?7.7:9.4,formation))
  if(!pos){spawn=.12;return}
  const {x,z}=pos
  const e=boss?actor('boss',x,z,2.05,1.07,1740):range?actor('spitter',x,z,1,.51,86):actor('hound',x,z,.93,.475,50+(endless?1:g.wave)*5)
  if(boss&&endless){
   const kind=zoneSpawn?.kind??rotation[site?site.guard:g.bosses%rotation.length]
   if(kind!=='boss')e.variant=kind
   if(kind==='worm'){e.s=1.85;e.hp=e.max=2090}
   if(kind==='dragon'){e.s=1.82;e.hp=e.max=1580}
  }
  e.speed=e.variant==='dragon'?2.03:e.variant==='worm'?1.34:boss?1.66:range?1.9:1.72+.27*(endless?1:g.wave)+.17*sin(serial)
  e.side=serial%2?1:-1;e.yaw=Math.atan2(hero.x-x,hero.z-z);e.delay=.48;e.blast=boss?2.1:Infinity
  if(zoneSpawn)e.fromZone=true
  confine(e);g.enemies.push(e)
  if(boss&&!zoneSpawn&&!g.gate)closeRing(g,e,site)
  if(boss&&g.ring?.boss===e)clearRing()
  assignResistance(e)
  event('spawn',e)
  if(endless){
   const delay=run.arrive(e)
   spawn=formation?packs.arrived(delay):delay
   return e
  }
  g.pending--
  if(++next===group.length){next=0;pack++;spawn=wave.rest}
  else spawn=horde?.045:.32
 }
 function hurt(damage){
  if(hero.hp<=0)return
  if(g.inv>0){
   const m=hero.motion
   // Reward an intercepted attack once per dash, never a pre-existing shield.
   if(m.preciseDodge&&m.inDash&&m.dashAge<.18){
    m.preciseDodge=false
    g.dash=Math.max(0,g.dash-.55)
    g.stamina=Math.min(100,g.stamina+12+(passive.evade?15:0))
    if(g.stamina>=35)g.tired=false
    event('evade',hero)
   }
   return
  }

  if(passive.barrier&&g.time>=shieldAt&&!g.previewImmortal){
   shieldAt=g.time+12;g.inv=.73
   event('evade',hero)
   return
  }
  const resolve=passive.lastStand&&hero.hp<.35*hero.max?.88:1
  let n=Math.ceil(damage*g.armor*resolve*(1-(passive.guard||0)/100)*(1-(g.mastery?.armor?.bonus||0)))
  if(g.heroShield>0){
   n=absorbHeroShield(g,n,event)
   if(n<=0){g.inv=.22;hero.motion.hitAge=0;return}
  }
  if(!g.previewImmortal)hero.hp=Math.max(0,hero.hp-n)
  g.inv=.73+(passive.grace?.15:0)+(g.mastery?.armor?.perk||0);hero.motion.hitAge=0;hero.motion.impact=1;hero.flash=.12;event('hurt',hero,n)
 }
 function hit(e,d,source='Đạn nổ',crit=0,element){
  if(e.hp<=0)return
  if(e.resist)d=resistedDamage(e,d,element,g.fusion)
  const flash=g.calm?.026:.085
  if(e.dummy){
   g.lab.record(d)
   if(crit)event('hit',e,d,crit)
   e.flash=flash;e.sum=(e.sum||0)+d
   return
  }
  if(e.type==='boss'){
   d=bossDamage(e,d,g.time)
   if(!d)return
  }
  if(g.damageLog)g.damageLog[source]=(g.damageLog[source]||0)+Math.min(d,e.hp)
  e.hp-=d;e.flash=flash
  if(e.type==='boss'&&!e.enraged&&e.hp<e.max*.5&&e.hp>0){
   e.enraged=true;e.speed=endless?2.18*e.speed/e.baseSpeed:2.18;e.blast=Math.min(e.blast,1.5);event('rage',e)
  }
  event('hit',e,d,crit)
  if(e.hp<=0){
   g.kills++;g.score+=e.type==='boss'?2400:e.type==='spitter'?220:120
   if(g.ring?.boss===e){g.ring=null;event('opened',e)}
   if(run&&e.type==='boss')promote=true
   run?.drop(e)
   event('kill',e)
  }
 }
 function launch(input,kind){
  if(fx)kind=fx.modify(kind)
  if(g.build)input=prepareShot(g,kind,input)
  const {yaw,reach}=input
  // The headless round simulator runs before Manny assets have loaded.
  const p=hero.tip||{x:hero.x+sin(yaw)*.99,z:hero.z+cos(yaw)*.99,y:hero.motion.height}
  const range=Math.max(1.7,reach||9)
  const dx=hero.x+sin(yaw)*range-p.x,dz=hero.z+cos(yaw)*range-p.z
  const heading=Math.atan2(dx,dz),travelTime=Math.max(.06,Math.hypot(dx,dz)/kind.speed)
  const count=kind.count||1
  const mod=empower(salvos,campaign,hero.motion)
  const total=Math.round(g.power*kind.power*count*mod.power*tune.damage*(1+(g.runes?.[0]?.05:0)+(g.campaign?.stats[0]||0)/100))
  const volley={targets:new WeakSet(),freeze:mod.freeze,stance:hero.motion.shotStance,interval:shot}
  const piercing=mod.pierce+(passive.heavyRound&&salvos.shots%5===0?1:0)
  // Độ rải tự nhiên riêng cho SMG (xả nhanh) và LMG (hỏa lực nặng), không làm lệch tầm/tốc độ.
  const jitterAmp=kind.steady?0:kind.id===3?.072:kind.id===6?.045:0
  const jitter=jitterAmp?sin(salvos.shots*2.399963)*jitterAmp*tune.spread*(1-(g.mastery?.multi?.perk||0)):0
  for(let i=0;i<count;i++){
   // Always show the spread boundaries and a symmetric inner group.
   const lane=i-(count-1)*.5,edge=(count-1)*.5
   const showRay=count<=5||Math.abs(lane)===edge||lane===0||
    Math.abs(lane)===(count%2?Math.round(edge/2):Math.floor(edge/2)+.5)
   const spacing=fx?Math.min(kind.id===4?.13:.082,1.08/Math.max(1,count-1)):.104
   const a=heading+jitter+(i-(count-1)*.5)*spacing*tune.spread*(1-(g.mastery?.multi?.perk||0))
   g.bolts.push({kind,lane,volley,showRay,seed:g.time*13+i*1.83,own:true,fresh:true,age:0,x:p.x,z:p.z,height:p.y,start:p,travelTime,
    vx:sin(a)*kind.speed,vz:cos(a)*kind.speed,damage:Math.round(total*(i+1)/count)-Math.round(total*i/count),
    bounces:kind.hunt||kind.directReturn?0:(kind.bounce||0)+(g.ranks?.bounce||0)+mod.bounce,
    life:kind.life*tune.rangeFor(kind.id)*(g.build?.id==='breach'?.85:1)*(g.specialties?.boomerang==='short'?.5:1),
    anchor:g.specialties?.boomerang==='fixed'?{x:hero.x,z:hero.z}:null,remaining:(kind.pierce||1)+piercing,seen:fx||kind.pierce||kind.bounce?new Set():null})
  }
  hero.flashKind=kind
  event('fire',hero,kind)
 }
 // Rebuild after movement so a fast crossing or a reposition cannot miss.
 const candidates=[]
 let stagger=0,indexed=false
 function swept(b,x,z){
  if(!indexed)return g.enemies
  const pad=1.07+.16+b.kind.size
  const left=Math.floor((Math.min(x,b.x)-pad)*.5),right=Math.floor((Math.max(x,b.x)+pad)*.5)
  const top=Math.floor((Math.min(z,b.z)-pad)*.5),bottom=Math.floor((Math.max(z,b.z)+pad)*.5)
  candidates.length=0
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
   const cell=grid.get(i+j*65536)
   if(cell)for(const e of cell)candidates.push(e)
  }
  if(candidates.length>1)candidates.sort((a,b)=>a.order-b.order)
  return candidates
 }
 function pushBack(e,dx,dz,amount){
  if(!amount||e.dummy||e.type==='boss')return
  const len=Math.hypot(dx,dz)
  if(!len)return
  const nx=e.x+dx/len*amount,nz=e.z+dz/len*amount
  if(!insideIsland(nx,nz,e.r+.1))return
  if(nearby(nx,nz).some(o=>dist(o,{x:nx,z:nz})<o.r+e.r+.05))return
  e.x=nx;e.z=nz
  if(g.ring?.boss===e)contain(g.ring,e,e.x,e.z)
 }
 function contact(b,x,z){
  const dx=b.x-x,dz=b.z-z,len=dx*dx+dz*dz
  for(const e of swept(b,x,z)){
   const radius=e.r+.16+b.kind.size
   if(e.hp<=0||Math.abs(e.x-x)>radius+Math.abs(dx)||Math.abs(e.z-z)>radius+Math.abs(dz)||b.seen?.has(e))continue
   const u=len?Math.max(0,Math.min(1,((e.x-x)*dx+(e.z-z)*dz)/len)):0
   if((e.x-x-u*dx)**2+(e.z-z-u*dz)**2>radius*radius)continue
   if(!(e.nextFX>g.time)){
    e.nextFX=g.time+(g.liteFX?.105:.05)
    e.strike=g.time;e.hue=b.kind.color
    event('impact',b,b.kind)
   }
   const damage=Math.round(impactDamage(b,e,hero)*(g.surge&&e.role?counterShot(e,b.kind.id,g.time):1))
   if(fx){
    const before=e.shatter
    fx.impact(b,e,damage)
    if(e.shatter!==before)event('cascade',e,b.kind)
   }
   else{
    const crit=shotCritical(b,(heroSpec.passive?.crit||0)/100)
    hit(e,crit?criticalDamage(b,damage,g.overclock>0?.25:0):damage,'Đạn chính',crit)
   }
   // Đẩy lùi riêng cho Rifle (ổn định tầm) và Shotgun (ngắt áp sát tầm gần).
   if(!b.kind.breach&&(b.vx||b.vz)){
    if(b.kind.id===2)pushBack(e,b.vx,b.vz,.22)
    else if(b.kind.id===4)pushBack(e,b.vx,b.vz,dist(hero,e)<=4.5?.55:.18)
   }
   b.seen?.add(e)
   if(b.kind.splash){
    const brood=g.surge&&e.role==='brood'&&b.kind.id===6
    const splash=b.kind.splash*(brood?1.4:1)
    if(!(e.nextRing>g.time)){event('corona',e,brood?{...b.kind,splash}:b.kind);e.nextRing=g.time+.14}
    for(const other of g.enemies)if(other!==e&&other.hp>0&&(other.x-e.x)**2+(other.z-e.z)**2<(splash+other.r)**2){
     hit(other,Math.round((brood?.84:.42)*b.damage*(g.build?.id==='mines'?.5:1)),undefined,0,b.kind.element)
     if(b.kind.id===6)pushBack(other,other.x-e.x,other.z-e.z,.16)
    }
   }
   if(g.build?.id==='relay'&&b.volley?.stance==='walk'&&!b.fragment&&!b.returning&&b.seen.size>=2){
    b.relay=true
    if(fx.recall(b))break
   }
   if(--b.remaining===0){if(!fx?.bounce(b)&&!fx?.recall(b))b.life=0;break}
  }
 }
 function steer(e,x,z,dt,chase=0){
  // Keep the direct pursuit fast on open ground. Route around clusters
  // before making contact, with the tangent as a fallback for narrow gaps.
  const routing=chase>1.3&&e.followPath
  if(routing&&detour(e,dt))return
  let obstacle,near=Infinity
  for(const b of nearby(e.x,e.z,6,6,true)){
   const bx=b.x-e.x,bz=b.z-e.z,along=bx*x+bz*z,side=bx*z-bz*x,r=b.r+e.r+.1
   if(along>0&&along<r+(chase?1.7:.72)&&Math.abs(side)<r&&along<near){near=along;obstacle=b}
  }
  if(!routing&&chase>1.3&&obstacle){
   e.followPath=true
   if(detour(e,dt))return
  }
  if(obstacle){
   const b=obstacle,bx=b.x-e.x,bz=b.z-e.z,d=Math.hypot(bx,bz)||1
   const side=bx*z-bz*x>0?1:-1
   const w=clamp((d-b.r-e.r-.09)*1.9,.86),u=Math.sqrt(1-w*w)
   x=(bx*w-side*bz*u)/d;z=(bz*w+side*bx*u)/d
  }
  e.x+=x*dt*e.speed;e.z+=z*dt*e.speed
 }
 function move(e,dt){
  if(!e.fromZone&&(!g.surge||relocations>0)&&dist(hero,e)>Math.max(36,(g.viewRadius||0)+(g.surge?20:10))){
   if(g.surge)relocations--
   const pos=arrival(Math.max(16,(g.viewRadius||0)+3))
   if(pos){
    Object.assign(e,pos,{followPath:false,pathAt:0,salvo:null,delay:.48,wind:0,wait:1.3,stun:0,vx:0,vz:0})
    if(e.type==='boss')e.blast=Math.max(e.blast,2)
    e.yaw=Math.atan2(hero.x-e.x,hero.z-e.z)
   }
  }
  const d=dist(hero,e)||.001,x=(hero.x-e.x)/d,z=(hero.z-e.z)/d
  const boss=e.type==='boss',range=e.type==='spitter'
  e.kick=Math.max(0,e.kick-4.8*dt);e.rush=Math.max(0,e.rush-4*dt);e.wait-=dt;e.delay-=dt;e.stun-=dt;e.blast-=dt;e.run=0
  if(e.delay>0)return
  if(e.stun>0){
   e.x+=e.vx*dt;e.z+=e.vz*dt;e.vx*=.94;e.vz*=.94;confine(e);return
  }
  if(e.role&&specialMove(g,e,d,x,z,dt,steer,confine,hurt,event))return
  if(e.salvo?.next){
   releaseAttack(g,e,dt)
   return
  }
  if(e.wind>0){
   e.wind-=dt
   if(e.wind<=0){
    if(e.salvo)releaseAttack(g,e,-e.wind)
    if(e.special){
     event('burst',e);e.blast=endless?(e.enraged?2.25:3.5):(e.enraged?2.7:4.1)
    }else if(range){
     event('shoot',e)
    }else{
     if(d<e.zone+.14)hurt((boss?24:13)*(e.strength||1))
     event('slam',e,e.zone)
    }
    e.wait=(boss?.85:range?2:1.12)/(e.haste||1);e.kick=1;e.rush=range?0:1
   }
   return
  }
  e.yaw=Math.atan2(x,z)
  if(e.blast<=0||e.wait<=0&&(range?d<8.4:d<e.r+.85)){
   if(range&&g.surge){
    if(g.time<volleyAt){e.wait=.13;return}
    volleyAt=g.time+Math.max(.23,.51-.015*g.wave)
   }
   e.special=e.blast<=0;e.zone=e.variant==='worm'?3.26:boss?2.78:1.69;e.wind=e.special?1.04:range?.54:boss?.63:.39;e.maxWind=e.wind
   if(range||e.special)prepareAttack(e)
   event('charge',e);return
  }
  if(d>(range?5.7:e.r+.39)){
   steer(e,x,z,dt,d);e.run=1
  }else if(range){
   const u=d<4?-.8:0
   steer(e,x*u+z*.63*e.side,z*u-x*.63*e.side,dt);e.run=.59
  }
  e.step+=dt*9*e.run
  if(horde||endless){
   const center=Math.floor(e.x*scale)+Math.floor(e.z*scale)*65536
   let reach=1
   if(scale>.5){
    // Expand around bosses, including the boss's own query.
    for(const b of large)if(Math.abs(b.x-e.x)<3&&Math.abs(b.z-e.z)<3){reach=2;break}
   }
   for(let i=-reach;i<=reach;i++)for(let j=-reach;j<=reach;j++){
    const list=grid.get(center+i+j*65536)
    if(list)for(let n=0;n<list.length;n++)separate(e,list[n])
   }
  }else for(const b of g.enemies)if(b!==e){
   const q=dist(e,b)||1,R=e.r+b.r
   if(q<R){const w=(R-q)/q*.38;e.x+=(e.x-b.x)*w;e.z+=(e.z-b.z)*w}
  }
  confine(e)
 }
 function simulate(dt,input){
  if(g.ended||g.choices?.length)return
  if(hero.hp<=0){
   g.time+=dt;hero.motion.death+=dt;hero.flash-=dt
   advanceManny(hero,g.time,dt)
   if(hero.motion.death>=1.1){g.ended=true;event('lose',hero)}
   return
  }
  g.time+=dt;g.elapsed+=dt;spawn-=dt;shot-=dt;g.inv-=dt;hero.flash-=dt;g.dash-=dt;g.pulse-=dt;g.heroSkill-=dt
  tickHeroSkill(g,dt,hit,event)
  if(input.heroSkill)castHeroSkill(g,input,tune.recovery,tune.zone,event)
  run?.advance()
  if(packs&&packs.resting())spawn=Math.max(spawn,.2)
  if(g.surge){
   // Carry fractional spawn time across frames, never bank time at the cap.
   for(let budget=3;budget>0&&spawn<=0;budget--){
    if(g.enemies.length>=1000){spawn=0;break}
    const debt=spawn
    if(!summon())break
    spawn+=debt
   }
  }else if(!zones&&(endless||g.pending)&&spawn<=0)summon()
  if(g.surge&&g.elapsed>=180){
   const boss=milestone(g,event)
   if(boss){
    run.scale(boss)
    if(!g.gate){closeRing(g,boss);clearRing()}
    event('spawn',boss)
   }
  }
  const {yaw,fire,pulse}=input
  // Only buffer the press, never the cooldown. Spending a charge stays in moveHero.
  if(input.dash)dodge={until:g.time+.14,x:input.x,z:input.z,yaw}
  if(dodge&&g.time>dodge.until)dodge=null
  if(pulse)pulseUntil=g.time+.14
  const moveInput=dodge&&!input.dash?{...input,dash:true}:input
  const vulnerable=g.inv<=0&&!g.previewImmortal
  moveHero(g,moveInput,dt,containHero,event,dodge)
  if(g.build)advanceBuild(g,input,hit)
  if(hero.motion.dashAge===0){
   hero.motion.preciseDodge=vulnerable
   if(passive.afterDash)g.pulse=Math.max(0,g.pulse-1)
   dodge=null
  }
  if(zones)triggerZones()
  if(g.gate&&enteredGate(g)){
   g.ended=true;event('win',hero);return
  }
  const motion=hero.motion
  if(motion.inDash&&g.ranks?.dashHit){
   // Sweep the travelled segment so a low frame rate cannot skip a target.
   const dx=hero.x-motion.oldX,dz=hero.z-motion.oldZ,len2=dx*dx+dz*dz
   for(const e of g.enemies){
    if(e.hp<=0||e.delay>0||e.lastDash===motion.dashSerial)continue
    const x=e.x-motion.oldX,z=e.z-motion.oldZ
    const t=len2?Math.max(0,Math.min(1,(x*dx+z*dz)/len2)):0
    if((x-t*dx)**2+(z-t*dz)**2<=(e.r+.45)**2){
     e.lastDash=motion.dashSerial
     hit(e,35*g.ranks.dashHit,'Lướt xung kích')
    }
   }
  }
  if(pulseUntil>=g.time&&g.pulse<=0){
   pulseUntil=-1
   let affected=0
   const front=g.specialties?.nova==='front',pull=g.specialties?.nova==='pull'
   const radius=(5.4*tune.zone*heroZone(heroSpec)+(g.mastery?.nova?.perk||0))*(front?1.5:1)
   const inside=a=>!front||(a.x-hero.x)*sin(yaw)+(a.z-hero.z)*cos(yaw)>=dist(a,hero)*.45
   const force=pull?-12:g.build?.id==='counter'?7.5:15
   hero.pulseArc=front?yaw:null
   hero.pulsePull=pull
   hero.motion.pulseAge=0;hero.motion.thrust=1;g.pulse=(g.runes?.[8]?5.4:6)*tune.recovery*heroRecovery(heroSpec)*(1-(g.mastery?.nova?.bonus||0));g.inv=Math.max(.28,g.inv);event('pulse',hero,radius)
   const n=g.bolts.length
   g.bolts=g.bolts.filter(b=>b.own||dist(b,hero)>radius||!inside(b))
   if(g.build?.id==='counter'&&n>g.bolts.length)g.tech.counter=true
   if(g.build)fx.pulseBuild()
   for(const e of g.enemies){
    const d=dist(hero,e)||.01
    if(d<=radius+e.r&&e.hp>0&&inside(e)){
     affected++
     hit(e,passive.shockwave?93:78,'Xung đẩy')
     if(e.type!=='boss'){e.salvo=null;e.wind=0;e.wait=.85;e.stun=.49;e.vx=force*(e.x-hero.x)/d;e.vz=force*(e.z-hero.z)/d}
    }
   }
   if(passive.resonance&&affected>=3)g.ultimateAt=Math.max(0,g.ultimateAt-2)
  }
  const s=hero.motion,kind=loadout(s)
  // Buffer a tap during the initial raise. A dash hides the prop entirely.
  if(queued&&(queued.kind!==kind||g.time>queued.until||s.dashAge===0))queued=null
  if(fire&&((shot<=0&&!s.inDash)||(input.firePressed&&shot<=.12&&s.dashLeft<=.12))){
   queued={kind,yaw,auto:input.auto,range:input.range,aim:input.aim,reach:input.reach,until:g.time+.17}
  }
  const emit=queued&&!(g.tech?.hot>g.time)&&shot<=0&&!s.inDash&&s.aim>.91&&s.pulseAge>.38
  if(emit){
   shot=g.interval*kind.rate*(g.build?.id==='line'?1.1:1)/tune.rateFor(kind.id)/(1+(g.runes?.[2]?.05:0)+(g.campaign?.stats[1]||0)/100)/(g.overclock>0?1.4:1);hero.kick=1;s.previousFireAge=s.fireAge;s.fireAge=0
  }
  advanceManny(hero,g.time,dt,f=>footprint(f,event))
  if(emit){launch(queued,kind);queued=null}
  fx?.tick()
  relocations=2
  const dense=g.enemies.length>240
  const amortize=g.handheld&&dense
  if(horde||endless)spatialIndex(amortize)
  stagger=(stagger+1)%6
  for(let i=0;i<g.enemies.length;i++){
   const e=g.enemies[i]
   if(e.hp<=0)continue
   // Batch only free movement outside attack range. Consume the accumulated
   // time on the next update, including when the walker becomes a threat.
   if(dense&&e.type!=='boss'&&!e.dummy&&e.wind<=0&&e.stun<=0&&
      !(e.frozen>g.time)&&!(e.chill>g.time)){
    const d2=(hero.x-e.x)**2+(hero.z-e.z)**2
    if(amortize){
     const distant=d2>100
     const walking=!e.kick&&!e.salvo&&!e.chargeTime&&!e.fuse&&e.role!=='charger'&&e.role!=='healer'&&e.role!=='treasure'
     const batch=distant?3:2
     if(walking&&(distant||e.type==='hound'&&d2>16)&&
        i%batch!==stagger%batch&&e.deferred+dt<=.037){
      e.deferred+=dt
      continue
     }
    }else if((i&1)===(stagger&1)&&dt<=.012&&!e.deferred&&d2>169){
     e.deferred=dt
     continue
    }
   }
   const elapsed=dt+(e.deferred||0)
   e.deferred=0
   // Fade on the game clock, including frozen targets. A dim hit should
   // last several frames rather than flicker for a single refresh.
   if(e.flash>0)e.flash=Math.max(0,e.flash-elapsed*(g.calm?.2:1))
   const oldX=e.x,oldZ=e.z,step=Math.floor(e.step/Math.PI)
   const stasis=g.stasisZone&&(e.x-g.stasisZone.x)**2+(e.z-g.stasisZone.z)**2<=g.stasisZone.r**2?(e.type==='boss'?.65:.4):1
   if(!e.dummy&&!(e.frozen>g.time))move(e,elapsed*stasis*(e.chill>g.time?Math.max(.15,1-.1*g.ranks.ice-(g.mastery?.ice?.perk||0)):1)*(g.runes?.[1]?.95:1)*(e.trailSlow>g.time?.7:1))
   if(g.ring?.boss===e)contain(g.ring,e,oldX,oldZ)
   if(step!==Math.floor(e.step/Math.PI)&&wet(e.x,e.z))event('splash',e,0)
  }
  indexed=g.enemies.length>=24&&g.bolts.length>=16&&g.bolts.some(b=>b.own)
  if(indexed){
   for(let i=0;i<g.enemies.length;i++)g.enemies[i].order=i
   spatialIndex()
  }
  for(const b of g.bolts){
   if(b.fresh){
    // Resolve overlaps in the tiny gap behind the tip, without ever drawing
    // a streak through the avatar or skipping a close target.
    b.fresh=false;contact(b,hero.x,hero.z);continue
   }
   if(b.own){fx?.guide(b,dt);if(b.life<=0)continue}
   const x=b.x,z=b.z
   const stepDt=!b.own&&g.stasisZone&&(b.x-g.stasisZone.x)**2+(b.z-g.stasisZone.z)**2<=g.stasisZone.r**2?dt*.4:dt
   b.x+=b.vx*stepDt;b.z+=b.vz*stepDt;b.life-=dt;b.age+=dt
   if(b.own)b.height=elevation(b,b.age)
   if(b.own){contact(b,x,z);if(b.life<=0)fx?.recall(b)}
   else if(dist(b,hero)<.49){
    if(b.trial&&g.heroTrial)absorbHeroShield(g,b.damage,event)
    else hurt(b.damage)
    b.life=0
   }
  }
  if(promote){promote=false;run.promote()}
  if(g.lab){
   g.lab.tick()
   for(const e of g.enemies)if(e.sum&&!(e.nextLabel>g.time)){
    event('hit',e,e.sum);e.sum=0;e.nextLabel=g.time+.15
   }
  }
  g.bolts=g.bolts.filter(b=>b.life>0)
  if(!amortize||g.enemies.some(e=>e.hp<=0))g.enemies=g.enemies.filter(e=>e.hp>0)
  if(hero.hp<=0){hero.motion.death=.001;hero.kick=0;g.bolts=[]}
  else if(endless){
   objectives?.update(dt,summon)
   if(!g.gate&&(g.siteGoal?g.quest.cleared===g.siteGoal:g.elapsed>=g.limit)){
    openGate(g)
    event('portal',hero)
   }
   run.collect(dt)
  }
  else if(!practice&&!g.enemies.length&&!g.pending){
   g.bolts=[];end+=dt
   if(end>.74){
    g.score+=hero.hp*5;g.ended=true;event(g.wave===swarm.length?'win':'upgrade',hero)
   }
  }
 }
 function tick(dt,input){
  if(g.ended||g.choices?.length)return
  simulate(dt,input)
 }
 return Object.assign(g,{begin,tick,cancelActions})
}
