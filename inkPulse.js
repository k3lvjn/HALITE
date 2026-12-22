import {slope,TAU} from './arena.js'
const {sin,cos}=Math
// Entire ridges rise in screen space while their feet follow the ground ellipse.
const peaks=[
 [[0,0],[.13,.24],[.22,.28],[.35,.63],[.4,.58],[.64,1],[.68,.85],[.77,.73],[.82,.44],[.98,.15],[1,0]],
 [[0,0],[.15,.25],[.29,.43],[.32,.73],[.44,.94],[.47,1],[.58,.71],[.7,.6],[.83,.25],[.95,.14],[1,0]],
 [[0,0],[.21,.28],[.33,.63],[.38,.82],[.46,.61],[.53,.65],[.68,.51],[.77,.55],[.86,.18],[1,0]]
]
// Angular intervals are intentionally uneven, leaving gaps for the mist.
const ranges=[
 [3.14,.61,35,0],[3.51,1.01,48,1],[4.34,.92,39,0],[5.12,.62,33,2],
 [5.53,.65,51,1],[.18,.74,37,1],[.76,.89,34,2],[1.81,.91,61,0],[2.57,.49,25,1]
]
function ridge(c,start,span,height,index,fade,lite,weight=1){
 const points=peaks[index]
 function trace(lift,from,to){
  c.beginPath()
  for(let i=from;i<to;i++){
   const [t,h]=points[i],a=start+t*span
   const d=236-16*h*(1-lift)
   c.lineTo(d*cos(a),d*slope*sin(a)-height*h*lift)
  }
 }
 const mid=start+span*.52,y=236*slope*sin(mid)
 const shade=c.createLinearGradient(0,y-height,0,y+8)
 shade.addColorStop(0,index===1?'#323047':'#293047')
 shade.addColorStop(.57,'#15182d')
 shade.addColorStop(1,'#0e1125a0')
 c.globalAlpha=fade
 trace(1,0,points.length)
 c.strokeStyle='#f3c079';c.lineWidth=1.25*weight;c.stroke()
 for(let j=14;j>=0;j--){
  const d=236-18*sin(Math.PI*j/14),a=start+span*j/14
  c.lineTo(d*cos(a),d*slope*sin(a))
 }
 c.closePath();c.fillStyle=shade;c.fill()
 c.globalAlpha=fade*.78;c.strokeStyle='#ffc779';c.lineWidth=1.05*weight
 trace(.7,1,points.length-2);c.stroke()
 if(!lite){
  c.globalAlpha=fade*.52
  trace(.43,3,points.length-1);c.stroke()
  c.strokeStyle='#7f87aa';c.lineWidth=1.6
  trace(.27,0,5);c.stroke()
 }
}
function mist(c,x,y,a,scale,opacity){
 c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale)
 c.globalAlpha=opacity
 const silk=c.createLinearGradient(-92,0,87,0)
 silk.addColorStop(0,'#c6cfff00');silk.addColorStop(.42,'#cfd5f7b0')
 silk.addColorStop(.74,'#f6faffdf');silk.addColorStop(1,'#a3c4da00')
 c.fillStyle=silk
 c.beginPath();c.moveTo(-92,13);c.bezierCurveTo(-22,12,100,-28,49,-23)
 c.bezierCurveTo(17,-20,26,-30,85,-39)
 c.bezierCurveTo(68,-31,29,-24,55,-27)
 c.bezierCurveTo(118,-32,3,15,-92,13);c.fill()
 c.restore()
}
function radiance(c,x,y,r,color){
 const bloom=c.createRadialGradient(x,y,0,x,y,r)
 bloom.addColorStop(0,color);bloom.addColorStop(1,color+'00')
 c.fillStyle=bloom;c.fillRect(x-r,y-r,r*2,r*2)
}
// Bake the two expensive layers once on phones. Expansion, rotation,
// lifetime, clipping and the combat radius are still evaluated every frame.
let phoneRim,phoneLight
export function preparePulse(){
 if(phoneRim)return
 function layer(w,h,draw){
  const tile=document.createElement('canvas')
  tile.width=w*1.25;tile.height=h*1.25
  const c=tile.getContext('2d')
  c.translate(tile.width/2,tile.height/2);c.scale(1.25,1.25)
  draw(c)
  return tile
 }
 phoneRim=layer(544,480,c=>waveBase(c,.5,1,1,true,false))
 phoneLight=layer(512,512,c=>waveLight(c,0))
}
function waveBase(c,age,rise,fade,lite,minor){
 c.save();c.scale(1,slope)
 const wash=c.createRadialGradient(0,0,0,0,0,270)
 for(const [stop,col] of [[0,'#0b0b1e00'],[.28,'#12133208'],[.63,'#1b1b3552'],[.78,'#161426cb'],[.85,'#431325db'],[.8889,'#f33126e8'],[.914,'#c41114a4'],[1,'#72112000']])wash.addColorStop(stop,col)
 c.globalAlpha=fade;c.fillStyle=wash;c.fillRect(-270,-270,540,540)
 c.restore()
 if(!lite&&!minor){
  for(let j=0;j<5;j++){
   const a=j*TAU/5+.6*age
   mist(c,207*cos(a),207*slope*sin(a),a+1.28,.97,.25*fade)
  }
 }
 for(const [a,span,h,i] of ranges)ridge(c,a,span,h*rise,i,fade,lite||minor)
 c.save();c.scale(1,slope)
 c.globalAlpha=fade;c.beginPath();c.arc(0,0,240,0,TAU)
 c.strokeStyle='#ff7161';c.lineWidth=2.2;c.stroke()
 c.restore()
}
function waveLight(c,age){
 c.lineCap='round'
 for(let j=0;j<4;j++){
  const a=j*TAU/4+age*1.22+.15
  for(const [length,color,width] of [[.45,'#f9431e6b',10],[.33,'#ffa370c7',4.6],[.23,'#fff2ce',2.3]]){
   c.beginPath();c.arc(0,0,240,a-length,a+length);c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
 }
}
export function wave(c,x,y,range,age,lite=false,minor=false){
 if(!(age>0&&age<1&&range>0))return
 const progress=1-(1-age)**2.6,r=range*progress
 if(r<2)return
 const fade=Math.min(1,age*9)*(1-Math.max(0,(age-.56)/.44)**1.45)*(minor?.65:1)
 const rise=Math.min(1,age*4)*Math.min(1,(1-age)*4.5)
 c.save();c.translate(x,y);c.scale(r/240,r/240)
 if(phoneRim&&(lite||minor)){
  c.globalAlpha=fade
  c.drawImage(phoneRim,-272,-240,544,480)
  c.save();c.scale(1,slope);c.rotate(age*1.22)
  c.drawImage(phoneLight,-256,-256,512,512);c.restore()
 }else{
  waveBase(c,age,rise,fade,lite,minor)
  c.save();c.scale(1,slope);c.globalAlpha=fade;waveLight(c,age);c.restore()
 }
 if(!lite){
  for(let i=0;i<5;i++){
   const a=i*TAU/5-.77*age
   mist(c,237*cos(a),237*slope*sin(a)-age*18,a+1.46,.94+.24*cos(i*15),fade*.63)
  }
  for(let j=0;j<31;j++){
   const a=j*2.4+.08*age,d=236+9*cos(j*57),u=d*cos(a),v=d*slope*sin(a)-age*(24+22*sin(j*9))
   c.globalAlpha=fade*(.67+.33*cos(18*j+age*9))
   if(j%3===0)radiance(c,u,v,7,'#ffa62d')
   c.fillStyle='#ffdfa1';c.fillRect(u,v,1.9,2.5)
  }
 }
 c.restore()
}

// The shield stays centred on the torso. Cache its ink contours at high resolution
// so zooming and running only require one texture draw plus the moving highlights.
let shell
function makeShell(){
 const tile=document.createElement('canvas')
 tile.width=tile.height=640
 const c=tile.getContext('2d')
 c.translate(320,320)
 const glass=c.createRadialGradient(0,0,150,0,0,284)
 for(const [f,col] of [[0,'#16112200'],[.34,'#1a132a16'],[.53,'#23132786'],[.62,'#7615289c'],[.675,'#ff4534de'],[.74,'#d517235a'],[1,'#cb1c1500']])glass.addColorStop(f,col)
 c.fillStyle=glass;c.fillRect(-284,-284,568,568)
 c.save();c.scale(1,1/slope)
 for(const [a,span,h,i] of ranges)ridge(c,a,span,h*.78,i,.91,true,2.9)
 c.restore()
 c.beginPath();c.arc(0,0,240,0,TAU)
 c.lineWidth=5;c.strokeStyle='#ff7f5c';c.stroke()
 c.lineWidth=2;c.strokeStyle='#ffe1a5';c.stroke()
 return tile
}

export function quartz(c,g,k,x,y){
 const rank=g.ranks?.armor||0
 if(!rank||g.hero.hp<=0||!(k>0))return
 const t=g.time,hit=Math.max(0,1-g.hero.motion.hitAge/.36)**2
 const radius=k*(1.115+.011*sin(t*1.8)+.052*hit)
 const alpha=.82+.02*rank
 shell??=makeShell()
 c.save();c.translate(x,y);c.scale(radius/240,radius/240)
 c.globalAlpha=Math.min(1,alpha+.25*hit)
 c.drawImage(shell,-320,-320)
 c.lineCap='round'
 for(let j=0;j<3;j++){
  const a=j*TAU/3+t*.47
  c.beginPath();c.arc(0,0,240,a-.25,a+.25)
  c.globalAlpha=.46+.35*hit;c.strokeStyle='#ff6036';c.lineWidth=13;c.stroke()
  c.beginPath();c.arc(0,0,240,a-.19,a+.11)
  c.globalAlpha=.9;c.strokeStyle='#fff4cb';c.lineWidth=5;c.stroke()
  if(!g.liteFX){
   const angle=j*TAU/3-.28*t
   mist(c,243*cos(angle),243*sin(angle),angle+1.43,1.07,.48)
  }
 }
 if(hit>0||g.inv>.12){
  // A brief warm rim on impact; the centre remains transparent during invulnerability.
  c.beginPath();c.arc(0,0,240,0,TAU)
  c.strokeStyle='#fb4125';c.globalAlpha=.36*hit;c.lineWidth=35;c.stroke()
  c.strokeStyle='#fff5c2';c.globalAlpha=Math.min(1,hit+.58*Math.min(1,g.inv*4))
  c.lineWidth=5+6*hit;c.stroke()
 }
 c.restore()
}
