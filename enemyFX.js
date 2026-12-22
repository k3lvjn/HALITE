import {enemySheet,enemyStyles,enemyStyle} from './spellArt.js'
import {slope,rise,TAU} from './arena.js'
const atlas={}
export function bakeEnemyFX(){
 for(const id in enemyStyles)if(id!=='hound')atlas[id]??=enemySheet(id)
}
export function drawEnemyBolt(c,b,x,y,k,lite){
 const sheet=atlas[b.style]??=enemySheet(b.style)
 const frame=Math.floor(24*b.age)%16
 const vx=b.vx,vz=b.vz*slope
 const s=Math.max(30,k)*b.size*(b.style==='spitter'?.0087:b.style==='dragon'?.0104:.0113)
 const sx=s*(lite?.69:1),sy=s*(b.style==='worm'?.82:b.style==='dragon'?.77:.94)
 const tail=Math.min(173,22+b.age*k*Math.hypot(vx,vz)/sx)
 c.save()
 if(!lite){
  // Cast a small shadow directly below the hit point in world space.
  c.fillStyle='#1d0b29a6'
  c.beginPath();c.ellipse(x,y+k*b.height*rise,21*s,11*s,0,0,TAU);c.fill()
 }
 c.translate(x,y);c.rotate(Math.atan2(vz,vx))
 c.globalAlpha*=Math.min(1,.4+6*b.life)
 c.drawImage(sheet,frame%4*224+173-tail,(frame>>2)*112,tail+51,112,-tail*sx,-56*sy,(tail+51)*sx,112*sy)
 c.restore()
}

function arc(c,r,a,b,tone,width){
 c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=tone;c.lineWidth=width;c.stroke()
}
function tip(c,x,w,h,color){
 c.beginPath();c.moveTo(x,0);c.lineTo(x-w,-h);c.lineTo(x-w*.68,0);c.lineTo(x-w,h)
 c.closePath();c.fillStyle=color;c.fill()
}
// Uneven claw marks replace the caster's ornamental rings.
function scratches(c,r,t,style){
 const {ink,rim}=enemyStyles[style]
 c.save()
 for(let i=0;i<5;i++){
  const angle=i*TAU/5+.11*Math.sin(6*t+i*3.4),span=.44+.17*Math.sin(i*17)+t*.32
  const d=r*(1+.071*Math.cos(i*5))
  arc(c,d,angle,angle+span,ink+'d9',r*.087)
  arc(c,d,angle,angle+span*.82,rim,1.9)
  arc(c,d*.89,angle+.12,angle+span*.76,ink,2)
 }
 c.restore()
}
// Small arrowheads mark the real firing lanes. Leave the space between them clear.
export function drawWindup(c,e,x,y,k,lite,rush=false){
 const p=e.salvo,boss=e.type==='boss',f=p?.next?1:1-e.wind/e.maxWind
 c.save();c.translate(x,y);c.scale(1,slope)
 if(p){
  const {ink,rim:edge,tip:hot}=enemyStyles[p.style]
  const r=(boss?1.45:.72)*k
  if(boss)scratches(c,r*(1.23-.23*f),f,p.style)
  for(let i=p.next;i<p.lanes.length;i++){
   const l=p.lanes[i],delay=l.at-p.age
   const near=Math.max(0,1-delay*2)
   const length=r+k*((boss?1.18:1.48)*(.65+.35*f)+.45*near)
   c.save();c.rotate(Math.atan2(l.dz,l.dx))
   c.globalAlpha=(.46+.54*f)*(.54+.46*near)
   c.fillStyle=ink+'c7';c.fillRect(r,-2,length-r,4)
   c.fillStyle=near>.8?hot:edge;c.fillRect(r,-.84,length-r,1.68)
   tip(c,length,.49*k,.157*k,ink)
   tip(c,length-1,.42*k,.126*k,edge)
   tip(c,length-2,.31*k,.075*k,hot)
   c.restore()
  }
  if(!p.next){
   arc(c,r*.76,0,TAU,ink+'a6',4)
   arc(c,r*.76,-Math.PI/2,f*TAU-Math.PI/2,hot,2.4)
  }
 }else{
  const {ink,rim,tip:core}=enemyStyle(e)
  const r=k*(e.zone+.14)
  if(rush&&!boss&&!e.role){
   // Retain each strike's extent and countdown without stacking translucent disks.
   arc(c,r,0,TAU,rim,2)
   arc(c,r,-Math.PI/2,f*TAU-Math.PI/2,core,2.5)
   c.restore();return
  }
  c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle=rim+'29';c.fill()
  arc(c,r,0,TAU,ink+'d9',4)
  arc(c,r,0,TAU,rim,1.9)
  arc(c,r*(.21+.79*f),0,TAU,core,1.8)
  if(boss)scratches(c,r*.89,f,e.variant||'boss')
  if(!lite||boss)for(let j=0;j<4;j++){
   c.rotate(Math.PI/2);tip(c,r-.25*k,.32*k,.09*k,core)
  }
 }
 c.restore()
}

export function drawRelease(c,p,x,y,k){
 const f=1-p.life/p.total,r=k*p.size
 const {ink,rim:edge,tip:hot}=enemyStyles[p.style]
 c.save();c.translate(x,y);c.scale(1,slope)
 c.globalAlpha=(1-f)**1.4
 if(p.melee){
  c.rotate(Math.PI*.5-p.yaw)
  const w=r*(.55+.45*(1-(1-f)**4))
  c.scale(w,w)
  for(let i=-1;i<=1;i++){
   c.save();c.translate(0,i*.23);c.rotate(i*.085)
   c.fillStyle=ink;c.beginPath();c.moveTo(-.83,.15);c.quadraticCurveTo(.44,-.47,.98,.04)
   c.quadraticCurveTo(.6,-.2,-.83,.15);c.fill()
   c.strokeStyle=edge;c.lineWidth=.044;c.stroke()
   c.strokeStyle=hot;c.lineWidth=.016;c.stroke()
   c.restore()
  }
 }else{
  scratches(c,r*(.48+.64*Math.sqrt(f)),1+f,p.style)
  c.rotate(1.2*f)
  for(let i=0;i<12;i++){
   c.rotate(TAU/12)
   tip(c,r*(.65+.76*f)*(.86+.14*Math.sin(i*9)),r*.23*(1-f),r*.055,i%3?ink:edge)
  }
 }
 c.restore()
}
