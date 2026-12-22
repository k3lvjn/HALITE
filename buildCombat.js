import {paired} from './builds.js'

const dist2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2
const alive=e=>e?.hp>0&&!(e.delay>0)
const point=(a,end)=>({x:a.x,z:a.z,end})
function shove(e,x,z,speed){
 if(e.type==='boss'||e.dummy)return
 const f=speed/(Math.hypot(x,z)||1)
 e.vx=x*f;e.vz=z*f;e.stun=Math.max(e.stun||0,.24)
}
function backTarget(g){
 const h=g.hero,m=h.motion
 let target,score=Infinity
 for(const e of g.enemies){
  if(!alive(e))continue
  const x=e.x-h.x,z=e.z-h.z,d=-(x*m.dashX+z*m.dashZ)
  if(d<=0||d>12)continue
  const marked=paired(g)&&e.lastDash===m.dashSerial
  const side=Math.abs(x*m.dashZ-z*m.dashX)
  if(!marked&&side>1.25)continue
  const n=d+side*2-(marked?20:0)
  if(n<score){score=n;target=e}
 }
 return target
}
// Only modify the per-volley copy. Base ammo and weapon rolls survive retrying.
export function prepareShot(g,k,input){
 const b=g.build.id,h=g.hero,m=h.motion,t=g.tech,combo=paired(g)
 let aim
 if((b==='backshot'||b==='breach')&&m.dashSerial&&m.dashAge<=1&&t.spent!==m.dashSerial){
  t.spent=m.dashSerial
  if(b==='backshot'){
   aim=backTarget(g)
   if(aim)k.power*=1.35
  }else{
   const x=Math.sin(input.yaw),z=Math.cos(input.yaw)
   for(const e of g.enemies){
    if(!alive(e)||dist2(e,h)>25)continue
    const dx=e.x-h.x,dz=e.z-h.z,side=dx*z-dz*x
    if(dx*x+dz*z<Math.abs(side)*.6)continue
    if(combo&&e.type==='boss')e.breachUntil=g.time+2
    if(combo)shove(e,z*(Math.sign(side)||1),-x*(Math.sign(side)||1),17)
    else shove(e,dx,dz,14)
   }
   k.breach=true
  }
 }
 if(b==='slug'&&m.shotStance==='crouch'){
  k.power*=k.count;k.count=1;k.pierce+=2;k.size*=1.7;k.scale*=1.32;k.slug=true
  k.directReturn=combo
 }
 if(b==='lock'&&t.lock>=3&&alive(t.last)){
  k.power*=1.30;k.pierce+=2;k.locked=true;t.lock=0
 }
 if(b==='command')k.power*=.88
 if(b==='counter'&&t.counter){k.power*=1.5;k.counter=true;t.counter=false}
 if(b==='line'&&t.aligned){
  k.power*=1.42;t.aligned=false
  if(combo&&input.auto){
   for(const e of g.enemies)if(alive(e)&&dist2(h,e)<=input.range**2&&(!aim||e.hp>aim.hp))aim=e
  }
 }
 if(b==='hunt'){
  k.hunt=t.charge>=.5
  if(combo&&t.markEnd>g.time&&alive(t.mark)&&!input.aim)k.home=t.mark
 }
 if(b==='heat'){
  if(t.primed){k.home=alive(t.heated)?t.heated:null;k.steady=true;t.primed=false}
  t.heat++
  if(t.heat>=10){t.hot=g.time+.8;t.heat=0}
 }
 if(aim)return {...input,yaw:Math.atan2(aim.x-h.x,aim.z-h.z),reach:Math.sqrt(dist2(aim,h))}
 return input
}
export function markImpact(g,b,e){
 const t=g.tech,id=g.build.id,v=b.volley,combo=paired(g)
 if(!v||b.returning)return
 if(id==='paint'&&(!b.fragment||combo)){
  if(!t.marks.includes(e)){
   if(t.marks.length>=4)t.marks.shift()
   t.marks.push(e)
  }
  e.paintEnd=g.time+1
 }
 if(b.fragment)return
 if(id==='line'&&v.first&&v.first!==e)t.aligned=true
 if(id==='lock'&&v.first&&v.first!==e&&b.kind.locked&&combo&&!v.transfer){
  t.last=e;t.lock=1;v.transfer=true
 }
 if(v.first)return
 v.first=e
 if(id==='lock'&&!b.kind.locked){t.lock=t.last===e?Math.min(3,t.lock+1):1;t.last=e}
 if(g.specialties.drone==='swarm'){t.droneMark=e;t.droneEnd=g.time+3}
 if(id==='command'||(id==='hunt'&&b.kind.hunt&&dist2(g.hero,e)>=64)){
  t.mark=e;t.markEnd=g.time+3
 }
 if(id==='heat')t.heated=e
 if(id==='counter'&&b.kind.counter&&combo)
  for(const a of g.enemies)if(alive(a)&&dist2(a,e)<6.25)shove(a,a.x-e.x,a.z-e.z,11)
 if(id==='mines'){
  if(t.mines.length===3)t.mines.shift()
  t.mines.push({...point(e,g.time+8),damage:Math.round(g.power*1.7)})
 }
 if(id==='wall'&&v.stance==='walk'){
  if(t.wall.length===3)t.wall.shift()
  t.wall.push(point(e,g.time+4))
 }
}
export function advanceBuild(g,input,hit){
 const t=g.tech,m=g.hero.motion,id=g.build.id
 if(id==='lock'&&t.lock&&!alive(t.last))t.lock=0
 if(m.dashAge===0){
  if(id==='wall')t.wall.length=0
  if(id==='command')t.mark=null
 }
 if(id==='hunt'){
  if(m.shotStance!=='crouch')t.kneel=null
  else t.kneel??=g.time
  t.charge=t.kneel==null?0:g.time-t.kneel
 }
 if(id==='heat'&&t.heat&&(!input.fire||m.inDash||input.auto&&t.heat>=8)){
  if(alive(t.heated)){
   hit(t.heated,Math.round(g.power*t.heat*.29),'Xả nhiệt')
   if(paired(g))t.primed=true
  }
  t.heat=0
 }
 if(id==='paint')for(let i=t.marks.length-1;i>=0;i--){
  if(!alive(t.marks[i])||t.marks[i].paintEnd<=g.time)t.marks.splice(i,1)
 }
 const wall=t.wall
 while(t.mines[0]?.end<=g.time)t.mines.shift()
 while(wall[0]?.end<=g.time)wall.shift()
 if(wall.length<2||t.next>g.time)return
 t.next=g.time+.16
 for(let i=1;i<wall.length;i++){
  const a=wall[i-1],b=wall[i],dx=b.x-a.x,dz=b.z-a.z,den=dx*dx+dz*dz||1
  const touches=(e,r)=>{
   const x=e.x-a.x,z=e.z-a.z,k=Math.max(0,Math.min(1,(x*dx+z*dz)/den))
   return (x-k*dx)**2+(z-k*dz)**2<r*r
  }
  const repel=paired(g)&&!(t.repel>g.time)&&g.companions.some(p=>!p.drone&&touches(p,.65))
  for(const e of g.enemies)if(alive(e)&&touches(e,e.r+.5)){
   e.trailSlow=g.time+.42
   if(repel&&e.type!=='boss'&&!(t.repel>g.time)){
    shove(e,e.x-g.hero.x,e.z-g.hero.z,12);t.repel=g.time+1
   }
  }
 }
}
export function detonate(g,area,center,radius){
 const mines=g.tech.mines
 for(let i=mines.length-1;i>=0;i--){
  const m=mines[i]
  if(center&&dist2(center,m)>radius*radius)continue
  mines.splice(i,1)
  area(m,2.25,m.damage,'#fbb35e','Gài mìn')
 }
}
export function buildPulse(g,area,hit,link){
 const t=g.tech
 if(g.build.id==='mines')detonate(g,area)
 if(g.build.id!=='paint'||t.marks.length<2)return
 const list=t.marks
 const burn=list.some(e=>e.burn>g.time),chill=list.some(e=>e.chill>g.time),venom=list.some(e=>e.poison>g.time)
 for(let i=0;i<list.length;i++){
  const e=list[i]
  if(burn)e.burn=Math.max(e.burn||0,g.time+2)
  if(chill)e.chill=Math.max(e.chill||0,g.time+1.6)
  if(venom){e.stacks=Math.max(1,e.stacks||0);e.poison=g.time+4}
  if(i)link(list[i-1],e,'#66e1d4')
  hit(e,Math.round(g.power*1.2),'Rải dấu')
 }
 list.length=0
}
export function techStatus(g){
 const t=g.tech
 switch(g.build.id){
  case 'heat':return t.hot>g.time?'Quá nhiệt':t.primed?'Đã xả nhiệt':'Nhiệt '+t.heat+'/10'
  case 'lock':return t.lock===3?'Đã khóa':'Dấu '+t.lock+'/3'
  case 'mines':return 'Mìn '+t.mines.length+'/3'
  case 'wall':return 'Tuyến '+t.wall.length+'/3'
  case 'paint':return 'Dấu '+t.marks.length+'/4'
  case 'counter':return t.counter?'Phản kích sẵn sàng':'Tụ lực'
  case 'hunt':return t.charge>=.5?'Đã lấy đà · ≥ 8 m':'Săn thủ lĩnh'
  case 'backshot':case 'breach':
   return g.hero.motion.dashAge<=1&&t.spent!==g.hero.motion.dashSerial?'Sẵn sàng · '+g.build.name:g.build.name
  case 'line':return t.aligned?'Đã xuyên hàng':'Xếp hàng'
  case 'slug':return g.hero.motion.shotStance==='crouch'?'Đạn đặc':'Đạn chùm'
  default:return g.build.name
 }
}
export function paintBuild(c,g,k,X,Y){
 if(!g.build)return
 const t=g.tech
 c.save()
 c.lineWidth=1.7
 for(const p of t.mines){
  const x=X(p),y=Y(p)
  c.strokeStyle='#ffc778';c.fillStyle='#372332'
  c.beginPath();c.ellipse(x,y,.31*k,.21*k,0,0,Math.PI*2);c.fill();c.stroke()
  c.fillStyle='#ff9955';c.fillRect(x-3,y-3,6,6)
 }
 if(t.wall.length){
  c.strokeStyle='#ffbd74aa';c.lineWidth=.12*k;c.beginPath()
  c.fillStyle='#ffcb82'
  for(const p of t.wall){c.lineTo(X(p),Y(p));c.fillRect(X(p)-3,Y(p)-3,6,6)}
  c.stroke()
 }
 function mark(e){
  const x=X(e),y=Y(e,e.s*1.9)
  c.strokeStyle='#211725';c.lineWidth=2;c.fillStyle='#9ffff0'
  c.beginPath();c.moveTo(x-6,y-6);c.lineTo(x,y+2);c.lineTo(x+6,y-6);c.closePath();c.fill();c.stroke()
 }
 for(const e of t.marks)mark(e)
 if(t.markEnd>g.time&&alive(t.mark))mark(t.mark)
 if(t.droneMark!==t.mark&&t.droneEnd>g.time&&alive(t.droneMark))mark(t.droneMark)
 c.restore()
}
