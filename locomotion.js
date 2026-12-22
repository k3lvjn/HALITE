// World XZ is the ground plane. Positive local Z is forward. Rotation is in radians.
import {sin,cos,TAU} from './arena.js'
import {planMotion} from './manny.js'
import {wet} from './surface.js'
const sat=x=>Math.min(1,Math.max(0,x))
const mix=(a,b,k)=>a+(b-a)*k
const ease=x=>sat(x)**2*(3-2*sat(x))
const follow=(a,b,rate,dt)=>mix(a,b,1-Math.exp(-rate*dt))
const delta=(a,b)=>Math.atan2(sin(b-a),cos(b-a))
const rotate=(a,b,rate,dt)=>a+delta(a,b)*(1-Math.exp(-rate*dt))
const hypot=Math.hypot
const sprintSpeed=6.65,baseSpeed=4.7,slideDuration=.49,dashDuration=.18
function at(a,angle,x,z){
 return {x:a.x+x*cos(angle)+z*sin(angle),z:a.z-x*sin(angle)+z*cos(angle)}
}
export function resetMotion(a){
 const m=a.motion={
  intent:a.yaw,lower:a.yaw,counter:0,bearing:0,gait:0,jog:0,style:'Unarmed',styleAge:10,dashYaw:0,dashAge:10,hitAge:10,pulseAge:10,fireAge:10,death:0,facing:a.yaw,hips:a.yaw,head:a.yaw,turn:0,phase:.19,speed:0,travel:0,
  moveX:0,moveZ:0,leanX:0,leanZ:0,bank:0,sprint:0,crouch:0,brake:0,
  slide:0,slideLeft:0,slideLock:0,dashLeft:0,dashX:0,dashZ:0,
  launch:0,landing:0,impact:0,thrust:0,aim:0,aimHold:0,still:0,pivot:0,twist:0,
  weight:0,breath:0,wind:0,localX:0,localZ:0,feet:[],height:1.11,label:'Đứng nghỉ'
 }
 a.vx=a.vz=a.run=a.rush=a.step=a.stride=a.kick=0
 for(const side of [-1,1]){
  const base=at(a,m.hips,side*.148,side*.081)
  m.feet.push({...base,side,ground:true,y:0,pitch:0,yaw:m.hips+side*.1,timer:0,age:0})
 }
 return m
}
export function footprint(f,event){
 const wetStep=wet(f.x,f.z)
 event(wetStep?'splash':'step',{x:f.x,z:f.z,yaw:f.yaw,stride:0,footContact:true},0)
}
// Stance contacts are world-space anchors. Each swing predicts its landing based on
// the current heading. A reversal releases the rear foot instead of stretching a leg.
function updateFeet(a,m,dt,distance,event){
 const jog=m.jog,sideways=Math.abs(m.localX),yaw=m.lower
 const stride=(1.13+.44*ease(m.speed/2.2)+.92*jog+.46*m.sprint-.21*m.crouch)*(1-.12*sideways)
 // A cycle is one left-to-left stride. Center each support window on
 // the original clip's loaded foot. Running includes a short flight.
 const half=.197-.093*jog-.016*m.sprint+.018*m.crouch
 const running=m.speed>.17&&!m.inSlide&&!m.inDash
 const spread=.148-.064*m.gait+.036*m.crouch+.055*sideways
 const idle=f=>at(a,yaw,f.side*spread,f.side*(.081*(1-m.gait)+.057*sideways))
 if(running&&!m.cycling){
  const support=m.feet.reduce((l,r)=>l.y<r.y||l.y===r.y&&(l.x-r.x)*m.moveX+(l.z-r.z)*m.moveZ>0?l:r)
  m.phase=Math.round(m.phase)+(support.side===1?0:.5)
  for(const f of m.feet){f.swing=false;f.timer=0}
 }
 m.cycling=running
 if(running)m.phase+=distance/stride
 a.step=m.phase*TAU
 let next=null,worst=.068
 if(!running&&!m.feet.some(f=>f.timer>0)){
  for(const f of m.feet){
   const p=idle(f),error=hypot(f.x-p.x,f.z-p.z)+.092*Math.abs(delta(f.yaw,yaw+.075*f.side))+(f.ground?0:1)
   if(error>worst){worst=error;next=f}
  }
 }
 for(const f of m.feet){
  const side=f.side,p=idle(f),u=(m.phase+(side===1?0:.5))%1
  const toe=yaw+.075*side+.19*m.localX
  const remember=()=>{f.sx=f.x;f.sz=f.z;f.sy=f.y;f.sp=f.pitch;f.sa=f.yaw}
  const settle=()=>{
   if(!f.ground&&f.age>.115&&m.speed>.55)footprint(f,event)
   if(!f.ground)f.age=0
   f.ground=true;f.swing=false;f.y=0;f.pitch=0;f.arc=0
  }
  f.age+=dt
  if(m.inDash||m.inSlide){
   const dx=m.inDash?m.dashX:m.slideX,dz=m.inDash?m.dashZ:m.slideZ
   const lead=side===m.lead,d=m.inDash?(lead?.257:-.272):(lead?.56:-.27)
   f.x=follow(f.x+a.x-m.oldX,p.x+dx*d,26,dt)
   f.z=follow(f.z+a.z-m.oldZ,p.z+dz*d,26,dt)
   f.y=follow(f.y,m.inDash?(lead?.09:.19):0,31,dt)
   f.pitch=follow(f.pitch,lead?-.16:.43,28,dt)
   f.yaw=rotate(f.yaw,Math.atan2(dx,dz),22,dt)
   f.ground=false;f.swing=false;f.timer=0;f.arc=0
  }else if(running){
   f.timer=0
   if(u>=half&&u<1-half){
    if(!f.swing){remember();f.begin=u;f.swing=true;f.ground=false}
    const t=sat((u-f.begin)/Math.max(.001,1-half-f.begin)),k=ease(t)
    const arc=Math.sin(Math.PI*t),lift=arc**1.45
    const reach=(1-u)*stride,wide=side*(.035+.06*sideways)*arc
    const tx=p.x+reach*m.moveX,tz=p.z+reach*m.moveZ
    // Smoothly redirect an in-flight foot when the input reverses.
    const x=mix(f.sx,tx,k)+cos(yaw)*wide,z=mix(f.sz,tz,k)-sin(yaw)*wide
    const w=Math.min(1,(m.speed+9.7)*dt/Math.max(.001,hypot(x-f.x,z-f.z)))
    f.x=mix(f.x,x,w);f.z=mix(f.z,z,w)
    f.arc=lift
    f.y=f.sy*(1-k)+(.12+.221*jog+.052*m.sprint-.041*m.crouch)*lift*(1-.33*sideways)*(1+.23*cos(Math.PI*t))
    f.pitch=(1-k)*f.sp+arc*(.87-1.17*t)*(.57+.68*jog)
    f.yaw=f.sa+delta(f.sa,toe)*k
   }else settle()
  }else{
   f.swing=false;f.arc=0
   if((next===f||!f.ground)&&!f.timer){
    remember();f.timer=f.duration=f.y>.12?.195:.145;f.ground=false
   }
   if(f.timer>0){
    f.timer=Math.max(0,f.timer-dt)
    const k=ease(1-f.timer/f.duration)
    f.x=mix(f.sx,p.x,k);f.z=mix(f.sz,p.z,k)
    f.y=(1-k)*f.sy+.055*sin(Math.PI*k)
    f.yaw=f.sa+delta(f.sa,toe)*k;f.pitch=f.sp*(1-k)
    if(!f.timer)settle()
   }
  }
  const h=at(a,yaw,side*.112,0),d=hypot(f.x-h.x,f.z-h.z)
  const limit=m.inSlide||m.inDash?.62:.394+.22*m.slide
  if(d>limit){
   f.x=h.x+(f.x-h.x)*limit/d;f.z=h.z+(f.z-h.z)*limit/d
   f.ground=false
  }
 }
}
function locomotionName(a,m){
 if(m.dashLeft>0)return 'Lướt né'
 if(m.slideLeft>0)return 'Trượt thấp'
 if(m.landing>.52)return 'Tiếp đất'
 if(m.brake>.52)return m.pivot>.28?'Đảo hướng':'Hãm bước'
 if(m.crouch>.58)return m.speed>.18?'Đi khom':'Ngồi'
 if(m.speed<.16)return Math.abs(m.turn)>1.15?'Xoay tại chỗ':m.aim>.5?'Giữ ngắm':'Đứng nghỉ'
 if(m.sprint>.52)return 'Chạy nước rút'
 if(m.launch>.55)return 'Lấy đà'
 if(m.walk||m.speed<2.72)return 'Đi bộ'
 if(Math.abs(m.localX)>.65)return m.localX>0?'Bước ngang phải':'Bước ngang trái'
 if(m.localZ<-.51)return 'Chạy lùi'
 return m.aim>.55?'Di chuyển ngắm':'Chạy'
}
export function moveHero(game,input,dt,confine,event,dodge){
 const a=game.hero,m=a.motion||resetMotion(a)
 m.styleAge+=dt;m.dashAge+=dt;m.hitAge+=dt;m.pulseAge+=dt;m.fireAge+=dt
 const yaw=input.yaw??a.yaw
 const raw=hypot(input.x,input.z),strength=sat(raw)
 const x=raw>0?input.x/raw:0,z=raw>0?input.z/raw:0
 const moving=strength>.04,duck=!!input.crouch
 const vx=a.vx,vz=a.vz,old=hypot(vx,vz)
 const align=old>.1?(vx*x+vz*z)/old:0
 const wantsRun=moving&&input.sprint&&!duck
 const sprint=wantsRun&&(input.mobile||!game.tired)
 const mv=game.ranks?.moveSpeed||0
 const pace=(1+(game.runes?.[5]?.05:0)+(game.campaign?.passive?.move||0)*.01+(game.heroSpec?.passive?.move||0)*.01+(game.campaign?.stats?.[4]||0)*.01+Math.min(mv,5)*.06+Math.max(0,mv-5)*.015)*(m.runPose===1?1.12:1)*(game.bioSurge>0?1.3:1)
 const maxSpeed=(duck?2.18:sprint?sprintSpeed:baseSpeed)*pace
 m.oldX=a.x;m.oldZ=a.z
 m.slideLock=Math.max(0,m.slideLock-dt)
 m.aimHold=input.aim||input.fire?.23:Math.max(0,m.aimHold-dt)
 const free=m.style==='Unarmed'&&!input.aim&&!input.fire&&m.aimHold<=0
 const plan=planMotion(m,input,dt,strength,free,sprint)
 m.walk=!!plan?.walk
 m.aim=follow(m.aim,m.aimHold>0?1:0,m.aimHold?36:8,dt)
 for(const [key,rate] of [['landing',13],['thrust',8],['impact',11],['brake',11],['pivot',9],['launch',10]])m[key]*=Math.exp(-dt*rate)
 a.kick=Math.max(0,a.kick-8.75*dt)
 a.yaw=yaw
 const cooldown=2.1*Math.max(.45,1-(game.campaign?.passive?.dash||0)*.01-(game.campaign?.stats?.[6]||0)*.01-(game.runes?.[8]?.1:0))
 const capacity=1+(game.ranks?.dash||0)
 if(capacity>1&&game.dashStock<capacity&&game.dash<=0){
  game.dashStock++
  if(game.dashStock<capacity)game.dash=cooldown
 }
 if(input.dash&&!m.dashLeft&&(capacity>1?game.dashStock>0:game.dash<=0)){
  if(capacity>1)game.dashStock--
  const held=dodge?hypot(dodge.x,dodge.z):0
  m.dashX=moving?x:held>.04?dodge.x/held:sin(dodge?.yaw??yaw)
  m.dashZ=moving?z:held>.04?dodge.z/held:cos(dodge?.yaw??yaw)
  m.lead=cos(m.phase*TAU)>0?-1:1;m.slideLeft=0
  m.dashAge=0;m.dashYaw=Math.atan2(m.dashX,m.dashZ);m.dashLeft=dashDuration;if(game.dash<=0)game.dash=cooldown;game.inv=Math.max(.36,game.inv)
  m.dashSerial=(m.dashSerial||0)+1
  event('dash',a)
 }else if(input.slide&&old>5.18&&m.sprint>.38&&!m.dashLeft&&!m.slideLock&&!m.slideLeft){
  m.slideX=vx/old;m.slideZ=vz/old;m.slideLeft=slideDuration;m.slideLock=1.15
  m.lead=sin(m.phase*TAU)>0?1:-1
  event('slide',a)
 }
 const dashing=m.inDash=m.dashLeft>0,sliding=m.inSlide=m.slideLeft>0
 if(dashing){
  const p=1-m.dashLeft/dashDuration
  m.dashLeft=Math.max(0,m.dashLeft-dt)
  const q=1-m.dashLeft/dashDuration
  // Integral of the speed curve keeps the dodge distance invariant across refresh rates.
  const dr=game.ranks?.dashRange||0
  const d=3.78*(game.campaign?.passive?.stride?1.1:1)*(1+Math.min(dr,3)*.15+Math.max(0,dr-3)*.03)*(q-p+.23*(sin(Math.PI*q)-sin(Math.PI*p)))
  a.x+=m.dashX*d;a.z+=m.dashZ*d
  a.vx=x*maxSpeed*strength;a.vz=z*maxSpeed*strength
  a.rush=Math.min(1,.49+sin(Math.PI*q))
 }else if(sliding){
  m.slideLeft=Math.max(0,m.slideLeft-dt)
  const u=m.slideLeft/slideDuration,speed=1.48+6.55*u*u
  a.vx=m.slideX*speed;a.vz=m.slideZ*speed
  a.x+=dt*a.vx;a.z+=dt*a.vz
 }else{
  if(moving&&!m.wasMoving&&old<.6)m.launch=1
  if(old>1.8&&(moving?align<-.42:m.wasMoving)&&m.brake<.29){
   m.pivot=moving?1:0;m.brake=sat(old/baseSpeed)
  }
  const speed=moving?(plan?plan.speed*pace:strength*maxSpeed):0
  const response=!moving?34:align<0?23:speed<old?20:17
  a.vx=follow(a.vx,x*speed,response,dt)
  a.vz=follow(a.vz,z*speed,response,dt)
  if(!moving&&hypot(a.vx,a.vz)<.04){a.vx=0;a.vz=0}
  a.x+=a.vx*dt;a.z+=a.vz*dt
 }
 m.wasMoving=moving
 confine(a)
 const dx=a.x-m.oldX,dz=a.z-m.oldZ,d=hypot(dx,dz)
 if(sprint&&!input.mobile&&!dashing&&!sliding&&d>dt*.1){
  game.stamina=Math.max(0,(game.stamina??100)-20*dt*(1-(game.campaign?.passive?.stamina||0)*.01))
  game.rest=.6
  if(game.stamina<.001){game.stamina=0;game.tired=true}
 }else{
  game.rest=Math.max(0,(game.rest||0)-dt)
  if(!game.rest)game.stamina=Math.min(100,(game.stamina??100)+25*dt*(game.campaign?.passive?.breath?1.15:1))
  if(game.stamina>=35)game.tired=false
 }
 if(!dashing){
  a.vx=dx/dt;a.vz=dz/dt
  a.rush=follow(a.rush,0,18,dt)
 }
 if(dashing){
  event('trail',a)
  if(d<dt*1.1)m.dashLeft=0
 }else if(sliding){
  if(d<dt*.55)m.slideLeft=0
  if(Math.floor((m.slideLeft+dt)*24)!==Math.floor(m.slideLeft*24))event(wet(a.x,a.z)?'splash':'skid',a,0)
 }
 if((dashing&&!m.dashLeft)||(sliding&&!m.slideLeft)){
  m.landing=1;event(wet(a.x,a.z)?'splash':'land',a,0)
 }
 m.slide=follow(m.slide,sliding?1:0,sliding?21:14,dt)
 m.speed=d/dt;m.travel+=d
 if(d>1e-6){m.moveX=dx/d;m.moveZ=dz/d}
 m.still=m.speed<.1?m.still+dt:0
 m.sprint=follow(m.sprint,sprint&&!dashing&&!sliding?sat((m.speed-4.35)/2):0,14,dt)
 m.duckPhase=sat((m.duckPhase||0)+dt*(duck?3.65:-3.16))
 m.crouch=ease(m.duckPhase)
 // Grant the walking bonus only for intentional movement, never idle, slide or dash.
 m.shotStance=dashing||sliding?'':duck&&m.crouch>.58?'crouch':
  input.walk&&moving&&!duck&&!sprint&&m.speed>.1&&m.crouch<.2?'walk':'' 
 a.run=follow(a.run,sat(m.speed/4.35),19,dt)
 const travel=Math.atan2(m.moveX,m.moveZ)
 if(!free||(!moving&&input.look))m.intent=yaw
 else if(moving)m.intent=Math.atan2(x,z)
 const desired=m.intent
 const steer=(v,target,rate,max)=>v+Math.max(-max*dt,Math.min(max*dt,delta(v,target)*(1-Math.exp(-rate*dt))))
 m.facing=steer(m.facing,desired,input.fire?49:20,input.fire?30:14)
 m.head=steer(m.head,desired,28,17)
 const before=m.lower
 const target=free?desired:m.facing
 const gap=delta(m.lower,target)
 if(m.speed>.1||Math.abs(gap)>.51||m.turning||!free){
  m.turning=Math.abs(gap)>.048
  m.lower=steer(m.lower,target,16,11.2)
 }
 m.hips=m.lower
 m.turn=follow(m.turn,(m.lower-before)/dt,12,dt)
 a.stride=delta(m.facing,m.lower)
 m.counter=follow(m.counter,Math.max(-.91,Math.min(.91,delta(m.lower,m.facing))),19,dt)
 const axis=delta(m.lower,travel)
 const relative=free?.38*sin(axis):axis
 if(m.speed>.1)m.bearing=rotate(m.bearing,relative,19,dt)
 m.localX=sin(m.bearing)*a.run;m.localZ=cos(m.bearing)*a.run
 m.gait=follow(m.gait,ease(m.speed/1.92),moving?23:15,dt)
 m.jog=follow(m.jog,ease((m.speed-2.28)/2.05),moving?17:12,dt)
 const right=cos(m.facing),front=sin(m.facing)
 const ax=(a.vx-vx)/dt,az=(a.vz-vz)/dt
 m.leanX=follow(m.leanX,Math.tanh((ax*right-az*front)/39),14,dt)
 m.leanZ=follow(m.leanZ,Math.tanh((ax*front+az*right)/42),14,dt)
 m.bank=follow(m.bank,Math.tanh(m.turn*.15),9,dt)
 m.twist=follow(m.twist,a.stride,12,dt)
 m.wind=follow(m.wind,m.localX+.73*m.bank,7,dt)
 const t=game.time
 m.breath=sin(3.15*t+.22*sin(t*1.16))+.18*sin(6.3*t-.8)
 m.weight=follow(m.weight,ease((m.still-.32)/.9)*Math.tanh(1.7*sin(t*1.34+.48*sin(t*.8))),5,dt)
 if(plan){
  m.blocked=moving&&m.speed<.12&&!dashing&&!sliding
  if(!sliding&&!dashing&&(moving&&!m.blocked||m.gait>.002)){
   m.phase+=plan.step
   a.step=m.phase*TAU
  }
 }else updateFeet(a,m,dt,d,event)
 m.height=1.45-.32*m.crouch*(1-m.slide)-.31*m.slide-.12*a.rush-.052*a.run
 m.label=locomotionName(a,m)
}
