import {slope} from './arena.js'

const tau=2*Math.PI,{cos,sin}=Math
const clamp=n=>Math.max(0,Math.min(1,n))
function path(c,p,fill,edge,width=1){
 c.beginPath();c.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
 c.closePath()
 if(fill){c.fillStyle=fill;c.fill()}
 if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
}
function arc(c,r,ratio,a,b,w,color){
 c.beginPath();c.ellipse(0,0,r,r*ratio,0,a,b)
 c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
function mote(c,x,y,size,color){
 c.fillStyle=color;c.beginPath()
 c.moveTo(x,y-size);c.lineTo(x+size*.48,y);c.lineTo(x,y+size);c.lineTo(x-size*.48,y)
 c.fill()
}
function halo(c,r,ratio,stops){
 c.save();c.scale(1,ratio)
 const g=c.createRadialGradient(0,0,0,0,0,r)
 for(const [s,color] of stops)g.addColorStop(s,color)
 c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()
}
// Thin curved brushstroke. The tip fades into the direction of travel.
function ribbon(c,r,ratio,a,len,w,color){
 const p=[]
 for(let j=0;j<=16;j++){
  const t=j/16,b=a+t*len,d=r-w*(1-t)*.62
  p.push(cos(b)*d,sin(b)*d*ratio)
 }
 for(let j=15;j>0;j--){
  const t=j/16,b=a+t*len,d=r-w*((1-t)*.62+sin(t*Math.PI))
  p.push(cos(b)*d,sin(b)*d*ratio)
 }
 path(c,p,color)
}
function crystal(c,x,y,r,a,main,light){
 c.save();c.translate(x,y);c.rotate(a)
 path(c,[0,-r,r*.49,-r*.11,0,r,-r*.49,r*.07],main,light,.9)
 path(c,[0,-r,r*.49,-r*.11,0,r,-r*.09,-r*.14],light)
 c.restore()
}
function shield(c,g,k,t,lite){
 const hp=g.heroShield/g.heroShieldMax
 const r=k*.96*(.85+.15*clamp((3-g.heroShieldTime)*6))
 halo(c,r*1.13,1.04,[[0,'#ffaf3000'],[.6,'#ffac2706'],[.83,'#ffbf4c45'],[.885,'#ffe3a799'],[1,'#ff993300']])
 arc(c,r,1.04,0,tau,1.6,'#713817b3')
 arc(c,r,1.04,-tau*.25,tau*(hp-.25),2.5,'#fff1af')
 // Gold facets sit against the rim so the silhouette inside always stays readable.
 for(let i=0;i<10;i++){
  c.save();c.scale(1,1.04);c.rotate(i*tau/10)
  const n=i%5===0?1.18:1
  path(c,[-.29*r,-.93*r,0,-r*n,.29*r,-.93*r,.13*r,-.82*r,0,-.78*r,-.13*r,-.82*r],
    i<hp*10?'#ffa42e45':'#65310a33','#ffdc8bbf')
  if(i%5===0||(!lite&&i%2===0))crystal(c,0,-r*.99,r*(i%5===0?.16:.095),0,'#a65c1f','#fff4c8')
  c.restore()
 }
 if(!lite)for(let i=0;i<9;i++){
  const a=i*2.4+t*.42
  mote(c,r*1.06*cos(a),r*1.1*sin(a),r*(.025+.025*sin(t*3+i)),'#fff5c7')
 }
}
function stasis(c,r,age,lite){
 const sweep=age*.55
 halo(c,r*1.04,slope,[[0,'#61dfff08'],[.75,'#2bbde118'],[.94,'#08638f40'],[.97,'#8fe9ff58'],[1,'#66eaff00']])
 arc(c,r,slope,0,tau,3,'#17405e99');arc(c,r,slope,0,tau,1.35,'#aff6ff')
 arc(c,r*.87,slope,0,tau,1,'#92e8fa88')
 for(let i=0;i<12;i++){
  const a=i*tau/12
  arc(c,r*.93,slope,a+.08,a+.41,1.8,'#7eeaffaa')
  c.save();c.scale(1,slope);c.rotate(a)
  const h=i%3===0?.095:.055
  crystal(c,0,-.94*r,h*r,0,'#2d92be','#c0fbff')
  if(!lite)for(let j=1;j<4;j++){
   c.rotate(tau/48)
   path(c,[-.9,-r*.986,.9,-r*.986,0,-r*.945],'#a1f2ffcf')
  }
  c.restore()
 }
 ribbon(c,r*.84,slope,sweep,1.42,r*.023,'#b4f5ff98')
 ribbon(c,r*.84,slope,sweep+Math.PI,1.42,r*.023,'#b4f5ff98')
 if(!lite)for(let i=0;i<17;i++){
  const d=r*(.36+(i*17%27)/55),a=i*2.37
  mote(c,d*cos(a),d*sin(a)*slope-r*.03*sin(age*1.2+i),r*.018,'#cefbffbc')
 }
}
function focus(c,h,k,t,lite){
 const yaw=Math.PI*.5-(h.motion?.facing??h.yaw)
 const kick=clamp(1-(h.motion?.fireAge||0)*6)
 c.save();c.scale(1,slope);c.rotate(yaw)
 for(const side of [-1,1]){
  c.save();c.scale(1,side)
  const r=k*(.88+.025*kick)
  ribbon(c,r,1,.4,2.32,.15*k,'#5b1319c9')
  ribbon(c,r,1,.34,2.1,.105*k,'#ff4e35')
  ribbon(c,r,1,.45,1.45,.03*k,'#ffe3a8')
  for(let i=0;i<3;i++){
   const a=1.45+i*.29
   c.save();c.rotate(a)
   path(c,[r*.91,-k*.2,r*1.12,0,r*1.18,k*(.29-.035*i),r*.98,k*.11],i?'#df432edd':'#ff9b55','#ffc584cc')
   c.restore()
  }
  c.restore()
 }
 const x=k*(1.02+.05*kick)
 path(c,[x,-k*.15,x+k*.24,0,x,k*.15,x+k*.09,0],'#ff663b','#fff1b2')
 if(!lite)for(let i=0;i<8;i++){
  const p=(i*.37+t*.83)%1
  mote(c,k*(.64-1.57*p),k*(i%2?1:-1)*(.8+.26*p),k*.038*(1-p),'#ffb26f')
 }
 c.restore()
}
function spring(c,g,k,age,lite){
 for(let i=0;i<3;i++){
  c.save();c.translate(0,-k*(.1+i*.31));c.rotate(-.32)
  const a=age*2.6+i*2.16,r=k*(.94-i*.11)
  ribbon(c,r,.49,a,2.69,k*.113,'#0f765eae')
  ribbon(c,r,.49,a+.1,2.45,k*.064,'#6bffbf')
  ribbon(c,r*1.05,.49,a+.95,1.85,k*.026,'#ebffb6')
  c.restore()
 }
 const n=lite?5:11
 for(let i=0;i<n;i++){
  const f=(age*.52+i/n)%1,a=i*2.4+age*1.7
  const size=k*.119*sin(Math.PI*f)
  c.save();c.translate(cos(a)*k*.95,k*(.33*sin(a)-f*1.75));c.rotate(a*.84)
  c.beginPath();c.moveTo(-size,0);c.quadraticCurveTo(0,-size,size,0);c.quadraticCurveTo(0,size*.78,-size,0)
  c.fillStyle=i%2?'#a6ffc4':'#27e698';c.fill()
  path(c,[-size,0,size,0,0,size*.38],'#168460')
  c.restore()
 }
 if(age<1.1&&g.heroHeal){
  c.save();c.globalAlpha*=clamp((1.1-age)*3)
  c.font='bold '+Math.max(15,k*.33)+'px B';c.textAlign='center'
  c.lineWidth=3;c.strokeStyle='#0d452f';c.fillStyle='#adffca'
  const y=-k*(1.65+age*.46),text='+'+g.heroHeal
  c.strokeText(text,0,y);c.fillText(text,0,y);c.restore()
 }
}
function gravity(c,r,v,lite){
 const age=v.max-v.left,spin=age*2.8
 halo(c,r,slope,[[0,'#1f0926a2'],[.36,'#40176456'],[.76,'#7939a825'],[1,'#3c0a5100']])
 arc(c,r,slope,0,tau,1.6,'#e0adff82')
 arc(c,r*.75,slope,0,tau,1.1,'#ffc8ff8a')
 for(let i=0;i<3;i++){
  const a=i*tau/3+spin
  ribbon(c,r*.97,slope,a,1.84,r*.043,'#cb82f4aa')
  ribbon(c,r*.74,slope,a+.65,1.84,r*.023,'#ffe3fd9f')
 }
 for(let i=0;i<(lite?7:19);i++){
  const d=r*(1-(age*.55+i*.37)%1),a=i*2.4+spin
  crystal(c,cos(a)*d,sin(a)*d*slope,.025*r,a,'#3b215c','#dd93ff')
 }
 const core=r*.185*clamp(age*6+.2)*(.48+.52*clamp(v.left*5))
 c.save();c.rotate(-.34)
 halo(c,core*1.62,1,[[0,'#40075baf'],[.55,'#a635f6da'],[.65,'#fdb9fecd'],[1,'#9d15d500']])
 c.fillStyle='#13091eb5';c.beginPath();c.arc(0,0,core*.87,0,tau);c.fill()
 arc(c,core*.91,1,.2,5.54,2.1,'#ffc2ff')
 arc(c,core*1.84,.285,-.3,Math.PI+.38,Math.max(.1,core*.19),'#b340e8bc')
 arc(c,core*1.84,.285,-.24,Math.PI+.25,Math.max(.1,core*.055),'#ffecff')
 ribbon(c,core*1.92,.285,spin,2.8,core*.12,'#ffaae8')
 c.restore()
}
export function drawHeroSkill(c,g,cam,X,Y){
 const h=g.hero
 if(h.hp<=0||!(g.heroShield||g.stasisZone||g.overclock||g.bioSurge||g.vortex||g.heroBreak||g.heroBurst))return
 const k=cam.k,lite=!!(cam.calm||g.liteFX),duration=g.heroSpec.skill.duration
 c.save();c.lineJoin='round';c.lineCap='round'
 c.globalAlpha=cam.calm?.76:1
 if(g.heroShield||g.overclock||g.bioSurge){
  const left=g.heroShieldTime||g.overclock||g.bioSurge
  c.save();c.globalAlpha*=clamp(left*5)
  c.translate(X(h),Y(h,g.heroShield?.89:.04))
  if(g.heroShield)shield(c,g,k,g.time,lite)
  else if(g.overclock)focus(c,h,k,g.time,lite)
  else spring(c,g,k,duration-left,lite)
  c.restore()
 }
 const z=g.stasisZone||g.vortex
 if(z){
  c.save();c.translate(X(z),Y(z));c.globalAlpha*=Math.min(1,z.left*6,(z.max-z.left)*6+.18)
  if(g.stasisZone)stasis(c,z.r*k,z.max-z.left,lite)
  else{
   if(Math.hypot(X(z)-X(h),Y(z)-Y(h,.8))<k*1.65)c.globalAlpha*=.55
   gravity(c,z.r*k,z,lite)
  }
  c.restore()
 }
 const b=g.heroBreak||g.heroBurst
 if(b){
  const f=clamp((g.time-b.start)/.48),d=b.r*k*(1-(1-f)**3)
  c.translate(X(b),Y(b));c.globalAlpha*=1-f
  const edge=g.heroBreak?'#ffe291':'#d4a8ff'
  for(let i=0;i<12;i++){
   const a=i*tau/12
   crystal(c,d*cos(a),d*sin(a)*slope-k*.35*sin(f*Math.PI),k*.16*(1-f),a+1.57,'#77426a',edge)
  }
  arc(c,d,slope,0,tau,2,edge)
 }
 c.restore()
}
