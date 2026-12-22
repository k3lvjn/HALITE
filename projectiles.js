import {bakeElements} from './elementShots.js'
import {loadShotArt,previewShot,spriteShot} from './shotFX.js'
import {mobile,compact} from './mobile.js'
import {stream} from "./plasma.js"
// Source rectangles, focal point in atlas pixels, projected length and width.
const shots=[
 [90,67,820,282,754,213,1.46,.59],
 [130,359,1160,326,1130,519,2.1,.64],
 [967,794,433,66,1355,827,1.12,.255],
 [976,1121,334,85,1264,1161,.96,.30],
 [90,1361,1410,305,1392,1510,3.68,.85],
 [1000,1805,455,73,1421,1841,1.68,.405]
]
const energy=[
 [0,145,680,348,560,318,1.6,.69],
 [690,145,675,348,1260,322,1.89,.78],
 [1375,145,673,348,1900,316,2.04,1.04],
 [0,650,680,375,620,838,1.95,.64],
 [690,650,675,375,1282,837,1.18,.54],
 [1375,650,673,375,1890,838,1.33,.75]
]
const art=[],trails=[]

function tile(image,[x,y,w,h,hx,hy,l,d]){
 const c=document.createElement('canvas')
 c.width=Math.min(w,448);c.height=Math.round(h*c.width/w)
 const g=c.getContext('2d')
 g.drawImage(image,x,y,w,h,0,0,c.width,c.height)
 g.globalCompositeOperation='destination-in'
 for(const [dx,dy,t] of [[c.width,0,h < 100 ? .32 : .064],[0,c.height,.22]]){
  const mask=g.createLinearGradient(0,0,dx,dy)
  for(const p of [0,t,1-t,1])mask.addColorStop(p,p===0||p===1?'transparent':'black')
  g.fillStyle=mask;g.fillRect(0,0,c.width,c.height)
 }
 return {c,x:(hx-x)/w,y:(hy-y)/h,l,d}
}
export async function loadShots(){
 if(typeof Image==='undefined')return
 const fx=loadShotArt()
 await Promise.all(['bolts','energy'].map(async(name,i)=>{
  try{
   const im=new Image()
   im.src='./assets/'+(mobile||compact?'mobile/':'fx/')+name+'.webp'
   await im.decode()
   const dest=i?trails:art
   for(const row of i?energy:shots)dest.push(tile(im,row.map((v,j)=>j<6?v*im.width/(i?2048:1536):v)))

  }catch(err){console.warn('Fallback FX',name,err)}
 }))
 await fx
}
export function drawShot(ctx,a,u,v,dx,dy,k,cpu=false){
 const id=a.kind?.id
 const spr=a.own?art[id-1]:trails[a.originType==='boss'?2:5]
 const dist=Math.hypot(dx,dy)
 if((!spr&&!a.own)||dist<1)return false
 const scale=Math.max(28,k),pulse=1+.06*Math.sin(a.age*57)
 ctx.save()
 ctx.translate(u,v);ctx.rotate(Math.atan2(dy,dx))
 if(a.own&&!cpu){
  stream(ctx,a,k,dist,false,true)
 }
 function layer(t,opacity,blend){
  if(!t)return
  const w=Math.min(t.l*scale,dist/t.x),h=t.d*scale*pulse*Math.min(1,dist/(scale*.72))
  ctx.globalAlpha=opacity;ctx.globalCompositeOperation=blend
  ctx.drawImage(t.c,-t.x*w,-t.y*h,w,h)
 }
 if(a.own&&cpu)stream(ctx,a,scale,dist,false)
 if(a.own)layer(trails[[0,3,3,4,0,1][id-1]],id===3?.14:.24,'source-over')
 layer(spr,a.own?.56:1,'source-over')
 if(a.own)stream(ctx,a,cpu?scale:k,dist,true,!cpu)
 else layer(spr,.19,'lighter')
 ctx.restore()
 return true
}

// The weapon only determines gameplay. Each affinity owns one animated
// strip used by the HUD, level-up previews and every rendering backend.
const frames=24,unit=76,cached={}
export function bakeShots(){
 const h=Math.ceil(.26*unit),head=Math.ceil(.86*unit),atlas=document.createElement('canvas')
 atlas.width=head+h;atlas.height=2*h
 const c=atlas.getContext('2d'),light='#ffecc3',edge='#b38348'
 c.translate(head,h)
 const glow=c.createRadialGradient(0,0,0,0,0,h)
 glow.addColorStop(0,light);glow.addColorStop(.42,edge+'a0');glow.addColorStop(1,edge+'00')
 c.fillStyle=glow;c.fillRect(-h,-h,2*h,2*h)
 const tail=c.createLinearGradient(-head,0,0,0)
 tail.addColorStop(0,edge+'00');tail.addColorStop(.7,light+'9a');tail.addColorStop(1,'#fff')
 c.fillStyle=tail;c.beginPath();c.moveTo(-head,0);c.lineTo(0,-h*.23);c.lineTo(0,h*.23);c.fill()
 const r=8
   c.beginPath()
 c.moveTo(r*1.32,0);c.lineTo(-r*.24,-r*.79);c.lineTo(-1.6*r,-.36*r)
 c.lineTo(-1.6*r,.36*r);c.lineTo(-r*.24,r*.79);c.closePath()
 const core=c.createLinearGradient(0,-r,0,r)
 core.addColorStop(0,edge);core.addColorStop(.35,'#fff');core.addColorStop(.62,light);core.addColorStop(1,edge)
 c.fillStyle=core;c.fill();c.lineWidth=2;c.strokeStyle='#49341e';c.stroke()
 cached.normal={atlas,h,head}
 bakeElements(cached,unit,frames)
 previewAmmo('normal')
}
export function previewAmmo(id,canvas,time=0){
 const c=canvas||document.getElementById('ammoArt'),sprite=cached[id]
 if(!c||previewShot(id,c,time)||!sprite)return
 const {atlas,h}=sprite,ctx=c.getContext('2d')
 const scale=Math.min(c.width/atlas.width,c.height/(2*h))
 ctx.clearRect(0,0,c.width,c.height)
 const row=id==="normal"?0:Math.floor(time*36)%frames
 ctx.drawImage(atlas,0,row*2*h,atlas.width,2*h,(c.width-atlas.width*scale)/2,c.height/2-h*scale,atlas.width*scale,2*h*scale)
}
export function drawCachedShot(ctx,a,u,v,dx,dy,k){
 if(spriteShot(ctx,a,u,v,dx,dy,k))return true
 const sprite=cached[a.kind.element||'normal']
 if(!sprite)return false
 const {atlas,h,head}=sprite
 const frame=sprite===cached.normal?0:Math.floor(a.age*72+Math.abs(a.seed||0))%frames
 // Grow from the muzzle over 90 ms. Fragments originate at impacts.
 const t=a.fragment?1:Math.min(1,a.age/.09)
 if(t<=0)return true
 const visualScale=(sprite===cached.normal?1:0.65)*t*(2-t)
 const d=Math.hypot(dx,dy),scale=Math.max(28,k)*(a.kind.scale||1)*(a.fragment?.78:1)*visualScale/unit
 // Keep the lanes of a volley distinct, including when giant shots are active.
 const extra=sprite===cached.normal?0:Math.min(6,(a.kind.count||1)-1)
 const width=scale/(1+.16*extra)
 const length=scale/(1+.066*extra)
 const left=Math.min(head,Math.max(14,Math.ceil(d/length)))
 const w=left+h
 ctx.save()
 ctx.translate(u,v);ctx.rotate(d?Math.atan2(dy,dx):Math.atan2(a.vz,a.vx))
 ctx.drawImage(atlas,head-left,frame*2*h,w,2*h,-left*length,-h*width,w*length,2*h*width)
 ctx.restore()
 return true
}
