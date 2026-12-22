import {insideIsland,nearby,sites,slope,TAU} from './arena.js'

// Same region order as the map and quest markers.
export const gates=[
 ['gate05_elven_shrine','#b5afff'],['gate01_white_arch_cyan','#48fffc'],
 ['gate03_crystal_ring','#ff5378'],['gate09_v2_crystal_waterfall','#69ffdc'],
 ['gate07_cherry_blossom','#ffbd77'],['gate06_nomad_tent','#ffa245'],
 ['gate02_dead_tree_violet','#d780ff'],['gate04_v2_swamp_ruin','#56ffbd'],
 ['gate08_black_monolith','#62bdff']
]
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function clear(p,r){
 return insideIsland(p.x,p.z,r)&&!nearby(p.x,p.z).some(b=>dist(p,b)<b.r+r)
}
function landing(h,home){
 // Check the approach as well as the destination, including painted ponds.
 for(const range of [5.6,4.2,7,3.2]){
  for(let i=0;i<32;i++){
   const angle=-.32+Math.ceil(i/2)*(i%2?-1:1)*TAU/32
   const dx=Math.cos(angle),dz=Math.sin(angle)
   const p={x:h.x+dx*range,z:h.z+dz*range}
   if(!clear(p,1.95)||sites.some(s=>dist(p,s)<3.95))continue
   let d=.18
   for(;d<range;d+=.18)if(!clear({x:h.x+dx*d,z:h.z+dz*d},.41))break
   if(d>=range)return p
  }
 }
 // The editor reserves open ground at every objective.
 return {x:home.x,z:home.z+4.6}
}
export function openGate(g){
 const h=g.hero
 let region=0
 for(let i=1;i<sites.length;i++)if(dist(h,sites[i])<dist(h,sites[region]))region=i
 const home=sites[region]||h
 const exit=g.campaign?.customExit
 const p=exit||landing(h,home)
 const [name,color]=gates[exit?.skin??(g.campaign?.world?g.campaign.world-1:g.campaign?.chapter?g.campaign.chapter-1:region%gates.length)]
 const image=typeof Image==='undefined'?null:new Image()
 if(image)image.src='./assets/gates/'+name+'.webp'
 g.gate={...p,region,color,image,opened:g.elapsed,armed:dist(p,h)>1.6}
 // A boss encounter must never make the exit inaccessible.
 g.ring=null
}
export function enteredGate(g){
 const gate=g.gate
 if(!gate)return false
 const d=dist(g.hero,gate)
 if(d>1.55)gate.armed=true
 return gate.armed&&d<1.05&&g.elapsed-gate.opened>.48
}
export function drawGate(c,g,cam,X,Y){
 const a=g.gate
 if(!a)return
 const x=X(a),y=Y(a),k=cam.k,t=g.time,age=g.elapsed-a.opened
 const {w,h}=cam,dx=x-w/2,dy=y-h/2,d=dist(a,g.hero)
 const color=a.color
 c.save()
 c.font='bold 15px B,sans-serif';c.textAlign='center';c.lineJoin='round'
 if(x<68||x>w-68||y<85||y>h-56){
  if(!cam.clean){
   const r=Math.min((w/2-82)/Math.max(.01,Math.abs(dx)),(h/2-94)/Math.max(.01,Math.abs(dy)))
   c.translate(w/2+r*dx,h/2+r*dy)
   c.fillStyle='#0d1526ed';c.fillRect(-57,-14,114,28)
   c.fillStyle=color;c.fillText('CỔNG · '+Math.ceil(d)+' m',0,5)
   c.rotate(Math.atan2(dy,dx))
   c.beginPath();c.moveTo(70,0);c.lineTo(60,-7);c.lineTo(60,7);c.closePath();c.fill()
  }
 }else{
  c.translate(x,y)
  const grow=1-Math.pow(1-Math.min(1,age/.48),3)
  const size=k*4.45*grow
  c.fillStyle='#0a102ac9';c.beginPath();c.ellipse(0,0,size*.42,size*.137,0,0,TAU);c.fill()
  c.globalAlpha=d<1.8?.56:1
  if(a.image?.naturalWidth)c.drawImage(a.image,-size/2,-size*.76,size,size)
  c.globalCompositeOperation='lighter'
  const glow=c.createRadialGradient(0,-size*.29,0,0,-size*.29,Math.max(1,size*.34))
  glow.addColorStop(0,color+'69');glow.addColorStop(1,color+'00')
  c.fillStyle=glow;c.globalAlpha=.6+.22*Math.sin(t*3)
  c.fillRect(-size*.5,-size*.73,size,size)
  c.globalAlpha=.88;c.strokeStyle=color;c.lineWidth=2
  c.beginPath();c.ellipse(0,0,k*1.05,k*1.05*slope,0,0,TAU);c.stroke()
  c.fillStyle=color
  for(let i=0;i<16;i++){
   const u=(i*.618+t*.45)%1
   c.globalAlpha=Math.sin(u*Math.PI)
   c.beginPath();c.arc(Math.cos(i*9+t)*size*.26,-size*u*.55,k*.032,0,TAU);c.fill()
  }
  if(!cam.clean){
   c.globalCompositeOperation='source-over';c.globalAlpha=1
   const last=g.campaign?.step?g.campaign.step===45:g.campaign?.chapter?g.campaign.chapter===9:g.campaign?.stage===5
   const label=last?'Vào cổng kết thúc trận':'Vào cổng qua màn'
   c.lineWidth=4;c.strokeStyle='#101023';c.strokeText(label,0,k+15)
   c.fillStyle='#fff5ce';c.fillText(label,0,k+15)
  }
 }
 c.restore()
}
