// Survival roles reuse the existing rigs. A role replaces a walker, never an extra spawn.
const roles={
 guard:['⬟','#bedbea',1.6,.90],brood:['∴','#fbc083',.84,1.06],
 runner:['›','#ffeab2',.82,1.28],tank:['▣','#b7c5ed',2.5,.69],
 bomb:['!','#ff7967',.82,1.08],charger:['»','#ffaf62',1.25,.95],
 healer:['+','#68ffb9',1.15,.8],elite:['◆','#df9fff',2.3,1.06],
 treasure:['◆','#ffdb53',1.6,1.3]
}
export function assignRole(e,t,n,challenge=null){
 if(e.type!=='hound')return
 const role=t>=480&&n%41===0?'elite':t>=420&&n%53===0?'healer':t>=360&&n%31===0?'charger':t>=210&&n%23===0?'bomb':t>=120&&n%12===0?'tank':t>=60&&n%7===0?'runner':
  challenge&&t>=30&&n%challenge.every===1?challenge.role:null
 if(!role)return
 e.role=role
 const [,,hp,pace]=roles[role]
 e.hp=e.max=Math.round(e.max*hp)
 e.speed*=pace
 if(role==='tank'||role==='elite'){e.s*=1.22;e.r*=1.18}
 if(role==='elite')e.affix=n%2?'swift':'heavy'
}
// At capacity, specialize a few existing walkers on the unlock wave.
export function specialize(g){
 const rule={8:[23,6],9:[0,8],13:[31,6],15:[53,4],17:[41,6],19:[41,10]}[g.wave]
 if(!rule||g.enemies.length<950)return
 let [n,count]=rule
 for(const e of g.enemies){
  if(e.type!=='hound'||e.role||e.hp<=0||e.wind>0||Math.hypot(e.x-g.hero.x,e.z-g.hero.z)<5)continue
  if(!n){e.type='spitter';e.baseSpeed=1.72;e.s=1.14}
  else{
   const ratio=e.hp/e.max
   assignRole(e,g.elapsed,n*(count%2+1))
   e.baseHP*=roles[e.role][2]
   e.baseSpeed*=roles[e.role][3]
   e.hp=e.max*ratio
  }
  if(!--count)break
 }
}
// One shared damage allowance per boss, measured in fractions of max HP so
// wave scaling preserves it. Only a short burst can build up while dodging.
export const bossDuration=90
const burst=.025,perHit=.015,drain=(1-burst)/bossDuration
function available(guard,time){
 return Math.min(burst,guard.left+(time-guard.last)*drain)
}
export function bossDamage(e,damage,time){
 if(!(damage>0))return 0
 const guard=e.guard??={start:time,last:time,left:burst}
 const credit=available(guard,time)
 // Integer HP can round down when a new wave rescales the boss.
 const remaining=time-guard.start<bossDuration?Math.max(0,e.hp-1):e.hp
 const dealt=Math.min(damage,remaining,Math.floor(e.max*Math.min(credit,perHit)+1e-8))
 guard.last=time
 guard.left=Math.max(0,credit-dealt/e.max)
 return dealt
}
export function bossSecondsLeft(e,time){
 if(!e.guard)return bossDuration
 const byHealth=(e.hp/e.max-available(e.guard,time))/drain
 return Math.ceil(Math.max(0,bossDuration-(time-e.guard.start),byHealth)-1e-8)
}

export function milestone(g,event){
 if(!g.surge)return
 const t=g.elapsed
 const kind=t>=600&&!g.finalSpawned?'final':t>=300&&t<600&&!g.miniSpawned?'mini':t>=180&&t<300&&!g.lootSpawned?'loot':''
 if(!kind||kind!=='loot'&&g.ring&&!(kind==='final'&&g.ring.boss.role==='mini'))return
 const existing=g.enemies.find(e=>e.type==='boss')
 if(kind!=='loot'&&existing&&!(existing.role==='mini'&&kind==='final'))return
 let best=Infinity,a
 for(const e of g.enemies){
  if(e.type!=='hound'||e.role||e.hp<=0||e.wind>0)continue
  const d=Math.abs(Math.hypot(e.x-g.hero.x,e.z-g.hero.z)-8)
  if(d<best){best=d;a=e}
 }
 if(kind==='final'&&existing?.role==='mini')a=existing
 if(!a)return
 g[kind+'Spawned']=true
 if(kind==='loot'){
  a.role='treasure';a.baseSpeed*=1.3;a.speed*=1.3
  event('found',a,'Săn quái vàng · +60 linh hồn khi nhặt')
  return
 }
 const final=kind==='final'
 Object.assign(a,{type:'boss',role:kind,guard:null,salvo:null,castIndex:0,wind:0,enraged:false,stun:0,variant:final?'dragon':'boss',s:final?2.1:1.65,r:1,baseHP:final?460:240,baseSpeed:1.45,speed:2.35,blast:2,wait:1,delay:.7})
 a.hp=a.max=a.baseHP
 return a
}
export function specialMove(g,e,d,x,z,dt,steer,confine,hurt,event){
 if(e.role==='treasure'){
  if(d<10){steer(e,-x,-z,dt);confine(e);e.run=1;e.step+=dt*9}
  return true
 }
 if(e.role==='healer'&&g.time>=(e.healAt||0)){
  e.healAt=g.time+4
  let budget=4
  for(const a of g.enemies){
   if(a===e||a.hp<=0||a.hp>=a.max||a.type==='boss'||(a.x-e.x)**2+(a.z-e.z)**2>16)continue
   a.hp=Math.min(a.max,a.hp+Math.ceil(a.max*.05))
   if(!--budget)break
  }
 }
 if(e.role==='bomb'&&!e.disarmed&&(d<2.2||e.fuse>0)){
  e.fuse=(e.fuse??1.3)-dt
  if(e.fuse<=0){
   if(d<2.65)hurt(16*e.strength)
   event('slam',e,2.65);e.hp=0;g.detonations=(g.detonations||0)+1
  }
  return true
 }
 if(e.role==='charger'){
  if(e.chargeTime>0){
   e.chargeTime-=dt
   if(e.chargeTime<.38){
    e.x+=e.cx*dt*16;e.z+=e.cz*dt*16;confine(e)
    if(d<1.1){hurt(16*e.strength);e.chargeTime=0}
   }
   return true
  }
  if(d>3&&d<7&&!(e.chargeAt>g.time)){
   e.cx=x;e.cz=z;e.chargeTime=1.25;e.chargeAt=g.time+5
   return true
  }
 }
 return false
}
// A few fixed symbols repeat hundreds of times per frame in a large wave.
const symbols=new Map()
function symbol(ctx,tag,color,x,y){
 ctx.fillStyle=color;ctx.font='bold 15px sans-serif';ctx.textAlign='center'
 ctx.lineWidth=3;ctx.strokeStyle='#211928'
 ctx.strokeText(tag,x,y);ctx.fillText(tag,x,y)
}
export function markRole(c,e,x,y,k,cache=false){
 const role=roles[e.role]
 if(!role)return
 c.save()
 const tag=e.disarmed?'×':e.affix?(e.affix==='swift'?'⚡':'◆') :role[0]
 if(cache){
  const key=role[1]+tag
  let icon=symbols.get(key)
  if(!icon){
   icon=document.createElement('canvas');icon.width=icon.height=64
   const ctx=icon.getContext('2d');ctx.scale(2,2);symbol(ctx,tag,role[1],16,21)
   symbols.set(key,icon)
  }
  c.drawImage(icon,x-16,y-39,32,32)
 }else symbol(c,tag,role[1],x,y-18)
 if(e.fuse>0||e.chargeTime>0){
  c.strokeStyle=role[1];c.lineWidth=2;c.beginPath()
  if(e.fuse>0)c.ellipse(x,y,2.65*k,1.95*k,0,0,2*Math.PI)
  else{c.moveTo(x,y);c.lineTo(x+e.cx*6*k,y+e.cz*4.41*k)}
  c.stroke()
 }
 c.restore()
}
