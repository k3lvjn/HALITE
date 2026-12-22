import {shades,grades} from './forge.js'
import {runPoses} from './runPoses.js'
import {insideIsland,nearby,missionLand,clearScenery,skillProps,propFallen,TAU,slope} from './arena.js'
import {skills} from './skills.js'
import {skillLimit,paired} from './builds.js'
import {tiles,pickupArt} from './skillArt.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const clear=(p,r)=>insideIsland(p.x,p.z,r)&&!nearby(p.x,p.z,5,5,true).some(b=>dist(b,p)<b.r+r)
const inside=(ring,p)=>!ring||dist(ring,p)<ring.r-.7
const ringScale=2.5
const sun={name:'Tượng Mặt Trời',time:4,r:1.85,h:2.38,color:'#ffc478',art:'Sun'}
const moon={name:'Tượng Nữ Thần',time:7,r:2.28,h:3.15,color:'#86f4ef',art:'Moon'}
const shrineFor=skill=>skill.group===0?sun:moon
export function closeRing(g,boss,site=null){
 const h=g.hero,r=ringScale*(site?6.8:Math.max(8.6,dist(h,boss)/2+1.65))
 const ring=g.ring={x:site?.x??(h.x+boss.x)/2,z:site?.z??(h.z+boss.z)/2,r,boss}
 // Near the coast, move the centre inland until the rim fits. Keep the
 // participants and the guarded pad inside, without teleporting anyone.
 const origin=Math.hypot(ring.x,ring.z)
 if(origin<1)return
 const dx=ring.x/origin,dz=ring.z/origin
 const anchors=[h,boss]
 if(site)anchors.push(site)
 for(let i=0;i<Math.min(origin,r);i++){
  let fits=true
  for(let j=0;j<40;j++){
   const angle=j*TAU/40
   if(!insideIsland(ring.x+r*Math.cos(angle),ring.z+r*Math.sin(angle),.45)){fits=false;break}
  }
  if(fits)break
  const next={x:ring.x-dx,z:ring.z-dz}
  if(anchors.some(a=>dist(a,next)>r-(a.r??a.radius??2.85)-1.5))break
  ring.x=next.x;ring.z=next.z
 }
}
// Stay inside the circle even at the end of a dash. Don't push through rocks.
export function contain(ring,a,oldX,oldZ){
 const d=dist(ring,a),limit=ring.r-a.r
 if(d<=limit)return
 const f=limit/d
 a.x=ring.x+(a.x-ring.x)*f;a.z=ring.z+(a.z-ring.z)*f
 if(!clear(a,a.r-.001)){a.x=oldX;a.z=oldZ}
}
export function field(g,deck,event){
 const drops=g.drops=[]
 let nextSkill=6,nextMagnet=35,land,anchors
 const used=new Set()
 function light(p,value){
  if(!p.prop)return
  const step=Math.floor(value*32)
  if(p.step===step)return
  p.step=step
  event('propLight',p.prop.id,step/32)
 }
 function remove(i){
  light(drops[i],-1)
  drops.splice(i,1)
 }
 function available(s){
  return s.group!==1&&(g.ranks[s.id]||0)<skillLimit(g,s)
 }
 function outsideRune(p,r){
  return !g.quest?.list?.some(b=>dist(p,b)<(b.radius??2.85)+r+1)
 }
 // The prop itself can be solid. Cache a walkable point at its foot, on
 // the same connected land as the player, instead of targeting its pivot.
 function propSites(){
  if(!skillProps.length)return []
  const grid=new Map(land.map(p=>[p.x+256*p.z,p]))
  const result=[]
  for(const prop of skillProps){
   const shrine=Math.max(prop.w,prop.h)>=3?moon:sun
   let spot,best=Infinity
   for(let z=Math.ceil(prop.z+.7);z<=prop.z+4;z++){
    for(let x=Math.round(prop.x)-3;x<=Math.round(prop.x)+3;x++){
     const p=grid.get(x+256*z)
     if(!p||p.space<1.05||!insideIsland(x,z,shrine.r+.3)||!outsideRune(p,shrine.r))continue
     const score=Math.abs(z-prop.z-shrine.r)+1.3*Math.abs(x-prop.x)+2.1*Math.max(0,shrine.r-p.space)
     if(score<best){best=score;spot=p}
    }
   }
   if(spot)result.push({x:spot.x,z:spot.z,shrine,prop})
  }
  return result
 }
 function farPoint(shrine){
  if(g.ring)return
  land??=missionLand(g.hero)
  anchors??=propSites()
  const choices=anchors.filter(p=>!propFallen(p.prop)&&dist(p,g.hero)>100&&dist(p.prop,g.hero)>100&&
   !drops.some(d=>d.prop===p.prop||dist(d,p)<6))
  if(choices.length){
   const fresh=choices.filter(p=>!used.has(p.prop))
   const pool=fresh.length?fresh:choices
   const spot=pool[Math.floor(Math.random()*pool.length)]
   used.add(spot.prop)
   return {...spot,charge:0,lit:false}
  }
  // A barren map or a distant shore may have no eligible structure.
  const start=Math.floor(Math.random()*land.length)
  for(let i=0;i<land.length;i++){
   const p=land[(start+i)%land.length]
   if(p.space<shrine.r+.18||(p.x-g.hero.x)**2+(p.z-g.hero.z)**2<=100**2)continue
   if(!insideIsland(p.x,p.z,shrine.r+.55)||drops.some(b=>dist(p,b)<6))continue
   if(!outsideRune(p,shrine.r))continue
   if(!clearScenery(p,shrine.r+.45))continue
   return {x:p.x,z:p.z,shrine,charge:0,lit:false}
  }
 }
 function nearPoint(){
  const h=g.hero,ring=g.ring,angle=Math.random()*TAU
  for(let i=0;i<32;i++){
   const a=angle+i*2.39996,r=ring?4+Math.random()*3:10+Math.random()*6
   const p={x:h.x+Math.cos(a)*r,z:h.z+Math.sin(a)*r}
   if(!inside(ring,p)||!clear(p,1)||drops.some(b=>dist(p,b)<4))continue
   return p
  }
 }
 function place(wantSkill){
  const pool=wantSkill?skills.filter(s=>available(s)&&!drops.some(d=>d.skill===s)):[]
  const skill=pool.length?pool[Math.floor(Math.random()*pool.length)]:null
  if(wantSkill&&!skill)return true
  const p=skill?farPoint(shrineFor(skill)):nearPoint()
  if(!p)return false
  drops.push({...p,skill,life:skill?80:58})
  if(p.prop)light(p,0)
  event('beacon',p,skill?(p.prop?'Điểm kỹ năng':p.shrine.name)+' · '+skill.name:'Hút toàn bản đồ')
  return true
 }
 return function tick(dt){
  let sweep=false
  for(let i=drops.length-1;i>=0;i--){
   const p=drops[i]
   if(p.prop&&propFallen(p.prop)){
    light(p,-1)
    p.prop=null
   }
   if(!inside(g.ring,p))continue
   const distance=dist(p,g.hero)
   const charging=p.shrine&&!p.lit&&distance<=p.shrine.r
   if(!charging)p.life-=dt
   if(p.life<=0||(!p.skill&&distance>72)){remove(i);continue}
   if(p.skill&&!available(p.skill)){
    const pool=skills.filter(s=>available(s)&&!drops.some(d=>d.skill===s))
    const replacement=pool.find(s=>shrineFor(s)===p.shrine)||pool[0]
    if(!replacement){remove(i);continue}
    p.skill=replacement
   }
   if(p.shrine){
    if(!p.lit){
     p.charge=charging?Math.min(p.shrine.time,p.charge+dt):0
     if(p.charge+1e-7<p.shrine.time){light(p,p.charge/p.shrine.time);continue}
     p.charge=p.shrine.time
     light(p,1)
     p.lit=true;p.age=0;p.life=30
     event('shrineLit',p,p.skill.name)
     continue
    }
    p.age+=dt
    if(p.age<.72)continue
   }
   if(distance>.98)continue
   remove(i)
   if(p.skill){
    const pair=paired(g)
    deck.apply({...p.skill,gain:1})
    event('found',p,p.skill.name+' +1'+(!pair&&paired(g)?' · Kết hợp '+g.build.name:''))
   }else sweep=true
  }
  // A skill reaching MAX must never create an extra map-wide magnet.
  if(g.time>=nextMagnet&&drops.length<3)
   nextMagnet=g.time+(place(false)?135+Math.random()*30:2)
  if(g.time>=nextSkill&&drops.length<3)
   nextSkill=g.time+(place(true)?32+Math.random()*12:2)
  return sweep
 }
}
let sheet
const pickupSprite=typeof Image==='undefined'?null:new Image()
if(pickupSprite)pickupSprite.src=pickupArt
function icon(ctx,p,x,y,r,color){
 if(p.reward){
  ctx.save();ctx.translate(x,y);ctx.scale(r/16,r/16)
  ctx.fillStyle=color
  ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(4,-4);ctx.lineTo(12,0);ctx.lineTo(4,4);ctx.lineTo(0,14);ctx.lineTo(-4,4);ctx.lineTo(-12,0);ctx.lineTo(-4,-4);ctx.closePath();ctx.fill()
  ctx.fillStyle='#fff9d6';ctx.fillRect(7,-11,4,4);ctx.fillRect(-11,7,3,3)
  ctx.restore();return
 }
 if(p.item){
  ctx.save();ctx.translate(x,y);ctx.rotate(-.52);ctx.scale(r/15,r/15)
  ctx.fillStyle=color
  ctx.fillRect(-11,-5,19,7);ctx.fillRect(8,-4,5,3);ctx.fillRect(-9,0,5,8);ctx.fillRect(-2,-8,7,2)
  ctx.restore();return
 }
 if(p.skill?.id==='pickup'){
  if(pickupSprite?.naturalWidth){
   ctx.drawImage(pickupSprite,x-r,y-r,2*r,2*r)
   return
  }
  // Use the magnet silhouette while the full icon is decoding.
 }else if(p.skill){
  if(!sheet&&typeof Image!=='undefined'){sheet=new Image();sheet.src='./assets/skills.webp'}
  if(sheet?.naturalWidth){
   const i=tiles[p.skill.id],w=sheet.width/6,h=sheet.height/4
   ctx.drawImage(sheet,(i%6)*w,Math.floor(i/6)*h,w,h,x-r,y-r,2*r,2*r)
   return
  }
  ctx.fillStyle=color;ctx.font='bold 16px sans-serif';ctx.fillText('+',x,y+5);return
 }
 ctx.strokeStyle=color;ctx.lineWidth=r*.34;ctx.beginPath()
 ctx.moveTo(x-r*.52,y-r*.64);ctx.arc(x,y,r*.52,Math.PI,0,true);ctx.lineTo(x+r*.52,y-r*.64);ctx.stroke()
 ctx.strokeStyle='white';ctx.beginPath()
 for(const side of [-1,1]){ctx.moveTo(x+side*r*.52,y-r*.88);ctx.lineTo(x+side*r*.52,y-r*.55)}
 ctx.stroke()
}
export {drawRing} from './bossRim.js'
function drawShrine(c,p,x,y,k,time){
 const s=p.shrine,r=s.r*k,ratio=p.charge/s.time
 const pulse=p.lit?Math.max(0,1-p.age):0
 const glow=(u,v,size,alpha)=>{
  const g=c.createRadialGradient(u,v,0,u,v,size)
  g.addColorStop(0,s.color+'cc');g.addColorStop(.32,s.color+'55');g.addColorStop(1,s.color+'00')
  c.save();c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(u-size,v-size,size*2,size*2);c.restore()
 }
 c.save()
 c.translate(x,y)
 const base=p.prop?(p.prop.z-p.z)*slope*k:-r*.69*slope
 const offset=p.prop?(p.prop.x-p.x)*k:0
 const lamp=p.prop?[offset,base-.42*k*p.prop.h]:s===sun?[-.087*k*s.h,base-.56*k*s.h]:[-.02*k*s.h,base-.54*k*s.h]
 glow(lamp[0],lamp[1],k*(.48+.31*ratio+.44*pulse),.16+.76*ratio)
 glow(offset,base,k*s.h*.65,.22*ratio+.34*pulse)
 if(ratio>0){
  c.fillStyle='#fffbd4'
  for(let i=0;i<14;i++){
   const f=(time*.44+i*.618)%1
   const u=offset+Math.sin(i*9+f)*r*.41,v=base-f*k*(p.prop?.h??s.h)*.87
   c.globalAlpha=ratio*Math.sin(Math.PI*f)
   c.fillRect(u,v,1.5,3)
  }
 }
 c.globalAlpha=1
 c.scale(1,slope)
 function rim(size,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,size,0,TAU);c.stroke()
 }
 rim(r,'#0b121899',4)
 rim(r,s.color+'99',1.6)
 rim(r-5,s.color+'55',1)
 if(ratio>0){
  c.shadowColor=s.color;c.shadowBlur=10
  rim(r,s.color,ratio*2.3)
  if(pulse)rim(r*(1+.19*(1-pulse)),s.color+'77',pulse*3)
 }
 for(let i=0;i<8;i++){
  c.rotate(TAU/8)
  const a=i%2?3:5
  c.fillStyle=i%2?s.color:'#ffefc1'
  c.beginPath();c.moveTo(0,r-1.6*a);c.lineTo(a,r);c.lineTo(0,r+1.6*a);c.lineTo(-a,r);c.fill()
 }
 c.restore()
}
export function drawDrops(c,g,cam,X,Y){
 const prizes=g.quest?.prizes
 if(cam.clean||!g.drops?.length&&!g.gunDrops?.length&&!prizes?.length)return
 const {w,h}=cam,cx=w/2,cy=h/2
 const markers=[]
 c.save();c.textAlign='center'
 const items=g.gunDrops?.length?g.gunDrops.concat(g.drops):g.drops
 for(const p of (prizes?.length?items.concat(prizes):items)){
  if(!inside(g.ring,p))continue
  const dx=X(p)-cx,dy=Y(p)-cy,d=dist(p,g.hero)
  const f=Math.min(1,(cx-51)/Math.max(1,Math.abs(dx)),(cy-Math.min(118,h*.31))/Math.max(1,Math.abs(dy)))
  const out=f<1
  let x=cx+dx*f,y=cy+dy*f-(out?0:24+3*Math.sin(g.time*4))
  const shrine=p.shrine
  if(shrine&&!out){
   drawShrine(c,p,x,cy+dy,cam.k,g.time)
   if(!p.lit){
    const seconds=(Math.floor(p.charge*10)/10).toFixed(1).replace('.',',')
    const text=p.skill.name+'  ·  '+(p.charge>0?seconds+' / ':'Đứng trong vòng ')+shrine.time+'s'
    c.font='bold 16px B,sans-serif'
    const width=c.measureText(text).width+46
    const left=Math.max(4,Math.min(w-4-width,x-width/2))
    const top=Math.min(h-48,cy+dy+shrine.r*cam.k*slope+12)
    c.fillStyle='#101427ec';c.fillRect(left,top,width,35)
    c.fillStyle=shrine.color
    c.fillRect(left,top+32,width*p.charge/shrine.time,3)
    icon(c,p,left+17,top+16,13,shrine.color)
    c.fillText(text,left+width/2+11,top+22)
    continue
   }
   const f=Math.min(1,p.age/.72)
   if(p.prop)x+=(X(p.prop)-x)*(1-f)
   const lift=p.prop?(p.z-p.prop.z)*slope+.42*p.prop.h:shrine.h*.7
   y-=(1-f)*cam.k*lift+Math.sin(f*Math.PI)*cam.k*.46
  }
  if(p.reward&&!out&&p.age<.65){
   const t=p.age/.65
   x+=(X(p.site)-X(p))*(1-t)
   y+=(Y(p.site)-Y(p))*(1-t)-52*4*t*(1-t)
  }
  if(out){
   const horizontal=Math.abs(x-cx)<cx-52
   for(const shift of [0,46,-46,92,-92]){
    const u=x+(horizontal?shift:0),v=y+(horizontal?0:shift)
    if(u<35||u>w-35||v<36||v>h-44||markers.some(m=>Math.abs(m.x-u)<40&&Math.abs(m.y-v)<45))continue
    x=u;y=v;break
   }
   markers.push({x,y})
  }
  const r=out?14:20,color=p.item?shades[p.item.t]:p.skill||p.reward?'#ffd478':'#60faff'
  c.globalAlpha=p.life<8?.76+.24*Math.sin(g.time*8):1
  if(out){
   c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.beginPath();c.moveTo(25,0);c.lineTo(16,-6);c.lineTo(16,6);c.closePath()
   c.fillStyle=color;c.fill();c.restore()
  }else{
   c.beginPath();c.ellipse(x,cy+dy,20,7,0,0,TAU);c.fillStyle='#19152ed9';c.fill()
   c.lineWidth=2;c.strokeStyle=color;c.stroke()
  }
  c.fillStyle='#16182af5';c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  c.strokeStyle=color;c.lineWidth=2;c.stroke();icon(c,p,x,y,r*.9,color)
  c.font='bold 14px B,sans-serif'
  const label=out?Math.ceil(d)+' m':p.reward?'Kỹ năng +1':p.item?runPoses[p.item.id]+' · '+grades[p.item.t]:p.skill?p.skill.name:'Hút toàn bản đồ'
  const b=c.measureText(label).width/2+6
  const u=Math.max(b,Math.min(w-b,x)),v=out?y+r+14:y-r-8
  c.fillStyle='#141321ed';c.fillRect(u-b,v-14,b*2,19)
  c.fillStyle=color;c.fillText(label,u,v)
 }
 c.restore()
}
