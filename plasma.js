import {preset} from './mobile.js'
import {slope} from './arena.js'
// Saturated penumbra keeps the bright filament readable against sunlit salt.
const looks=[null,
 ['#1138a9','#00caff','#adffff',1.85,.133],
 ['#15118c','#196fff','#94faff',2.65,.077],
 ['#005766','#00ecc2','#bbffef',1.35,.056],
 ['#941634','#ff500b','#ffec90',1.31,.068],
 ['#45109d','#cb44ff','#ffbff7',5.7,.112],
 ['#a23209','#ff9700','#fff284',2.24,.117],
 ['#84132c','#ff3d19','#ffcb4d',1.36,.122]]
const tau=2*Math.PI, {sin,cos}=Math
const stamps=new Map()
function flare(c,color,x,y,w,h,opacity){
 if(!stamps.has(color)){
  const stamp=document.createElement('canvas');stamp.width=stamp.height=160
  const g=stamp.getContext('2d'),r=g.createRadialGradient(80,80,0,80,80,80)
  for(const [p,a] of [[0,'ff'],[.15,'c0'],[.37,'62'],[.68,'17'],[1,'00']])r.addColorStop(p,color+a)
  g.fillStyle=r;g.fillRect(0,0,160,160);stamps.set(color,stamp)
 }
 c.globalAlpha=opacity;c.drawImage(stamps.get(color),x-w,y-h,2*w,2*h)
}
function streak(c,x,y,dx,dy,w,color,alpha){
 const l=Math.hypot(dx,dy)||1,nx=-dy*w/l,ny=dx*w/l
 c.globalAlpha=alpha;c.fillStyle=color;c.beginPath()
 c.moveTo(x+dx*.16,y+dy*.16);c.lineTo(x+nx,y+ny);c.lineTo(x-dx,y-dy);c.lineTo(x-nx,y-ny);c.fill()
}
export function stream(c,a,k,dist,front,mesh=false){
 const id=a.kind?.id||7,[edge,hue,ice,len,size]=looks[id]
 const L=Math.min(len*k,dist),r=k*size,t=a.age*24+(a.seed||0),hot=id===4||id===6||id===7
 const high=preset==='Ultra'||preset==='High',n=high?26:14
 if(!front){
  if(mesh){
   flare(c,edge,-L*.39,0,L*.66,r*3.2,.36)
   flare(c,hue,-L*.36,0,L*.53,r*2.45,.52)
   flare(c,hue,0,0,r*4,r*3,.58)
   return
  }
  flare(c,edge,-L*.36,0,L*.72,r*3.15,.72)
  flare(c,hue,0,0,r*4.3,r*3.7,.87)
  streak(c,0,0,L,0,r*1.15,edge,.74)
  return
 }
 const loops=id===5?3:id===1?1.35:2,amp=id===5?1.46:id===2?.88:1.19
 const count=mesh?0:id===7?1:id===5?2:high?3:2
 for(let j=0;j<count;j++){
  c.beginPath()
  for(let i=0;i<=n;i++){
   const f=i/n,p=tau*f*loops+t+j*(id===5?Math.PI:2.1)
   const wave=sin(p)+(id===5?0:sin(2.7*p+t)*.33+cos(f*39+j+t)*.17)
   const y=r*amp*wave*Math.min(1,f*6)*(1-f*f)
   c.lineTo(-L*f,y)
  }
  c.strokeStyle=j?hue:edge;c.lineWidth=r*.48;c.globalAlpha=.59;c.stroke()
  c.strokeStyle=j?ice:'#ffffff';c.lineWidth=Math.max(.66,r*.175);c.globalAlpha=.88;c.stroke()
 }
 if(id===2||id===5){
  for(let j=0;j<(id===5?3:1);j++){
   const f=.16+j*.239+.06*sin(t*.8+j),h=r*(1.47+.27*sin(t+j))
   c.beginPath();c.ellipse(-L*f,0,h*.29,h,-.1,0,tau)
   c.globalAlpha=.61;c.strokeStyle=ice;c.lineWidth=Math.max(1,r*.21);c.stroke()
  }
 }
 if(!mesh)streak(c,0,0,L,0,r*.64,hue,.94)
 if(!mesh)streak(c,0,0,L*.86,0,r*.31,ice,1)
 streak(c,0,0,L*(mesh?.23:.71),0,r*.16,'#ffffff',1)
 if(high&&id!==7)for(let i=0;i<(hot?11:6);i++){
  const f=(a.age*(hot?2.6:3.8)+i*.618)%1
  const y=r*(.6+2.6*f)*sin(i*74.38+(a.seed||0))
  streak(c,-L*f,y,k*(.04+.16*f),-y*.21,Math.max(.68,r*.15),i%3?ice:hue,1-f*f)
 }
 c.globalCompositeOperation='lighter'
 flare(c,hue,0,0,r*2.3,r*1.67,.48)
 flare(c,ice,0,0,r*(id===1?1.32:2),r*1.09,1)
 flare(c,'#ffffff',0,0,r*1.09,r*.78,1)
 if(id===5||id===1)flare(c,ice,0,0,r*.14,r*3,.84)
}
// Each flash and particle fan is anchored to the event in world space.
export function bursts(){
 const events=[]
 function add(type,a,n){
  if(type==='wave')events.length=0
  if(type!=='impact'&&type!=='fire')return
  const hit=type==='impact',p=hit?a:a.tip
  if(!p)return
  const angle=hit?Math.atan2(a.vz*slope,a.vx):Math.atan2(cos(a.yaw)*slope,sin(a.yaw))
  events.push({x:p.x,z:p.z,y:hit?a.height:p.y,id:n.id,color:n.color,angle,hit,seed:Math.random()*tau,age:0,life:hit?.36:.128})
  if(events.length>36)events.shift()
 }
 function tick(dt){
  for(let i=events.length-1;i>=0;i--)if((events[i].age+=dt)>=events[i].life)events.splice(i,1)
 }
 function draw(c,X,Y,k){
  for(const e of events){
   const {id,hit,angle,seed,color}=e,edge=color,hue=color,ice='#fffafa',f=e.age/e.life,q=1-f
   const s=Math.max(28,k)*[0,.88,.77,.57,.74,1.29,1.11][id]*(hit?1:id===4?1.28:.73)
   c.save();c.translate(X(e),Y(e,e.y))
   flare(c,edge,0,0,s*.84,s*.64,q*q*.87)
   flare(c,hue,0,0,s*.78,s*.64,q*.95)
   if(hit&&f<.68){
    const R=s*(.14+.74*(1-q**3))
    for(let j=0;j<4;j++){
     c.beginPath();c.ellipse(0,0,R,R*.76,angle,seed+j*1.57+f,seed+j*1.57+f+.71+.44*sin(j*2+seed))
     c.strokeStyle=j%2?hue:ice;c.globalAlpha=(1-f/.68)*.55;c.lineWidth=Math.max(.7,s*.027*q);c.stroke()
    }
   }
   const count=(preset==='Low'?5:hit?16:9)
   for(let i=0;i<count;i++){
    const p=angle+(hit?i*2.399+seed:sin(i*54+seed)*(id===4?.85:.48))
    const d=s*(.23+.78*(.5+.5*sin(seed+i*17)))*(1-q**3)
    const x=d*cos(p),y=d*sin(p)+(hit?s*.39*f*f:0),w=s*(i%3?.010:.021)*q
    const l=s*(.04+.25*q)*q*(.72+.36*sin(i*52+seed))
    streak(c,x,y,l*cos(p),l*sin(p),w*1.85,edge,q*.65)
    streak(c,x,y,l*cos(p),l*sin(p),w,i%3?ice:hue,q)
   }
   c.globalCompositeOperation='lighter'
   flare(c,ice,0,0,s*.97*q,s*.045,q*q)
   flare(c,'#ffffff',0,0,s*.38*q,s*.33*q,Math.min(1,2*q*q))
   c.restore()
  }
 }
 return {add,tick,draw}
}
