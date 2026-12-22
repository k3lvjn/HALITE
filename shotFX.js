import {makeSpellArt} from './spellArt.js'
import {fusions} from './skills.js'
import {elevation} from './ammo.js'

// Giữ nguyên bộ FX hoạt họa gốc ./assets/fx/shots/*.webp (sắc nét như ver 12/19),
// phân biệt 6 khẩu súng bằng đúng texture WebP + xoay sắc nhẹ + tỉ lệ riêng,
// đồng thời giảm nhấp nháy và chống chồng nổ để bắn lâu không mỏi mắt.
const mixes=new Map(fusions.map(f=>[f.id,f]))
const ids=new WeakMap(),native=new WeakSet(),atlases={}
const gunLength=[1,.78,1,.68,.72,1.42,.92]
const gunWidth=[1,.94,1,.78,1.02,.84,1.12]
let serial=0,enabled=false
const hits=[],splashes=[]
function artwork(id,hit=false){
 const key=id+(hit?'Hit':'')
 if(atlases[key])return atlases[key]
 if(mixes.has(id))return atlases[key]=makeSpellArt(id,hit)
 return null
}
export function enableNativeShots(value){enabled=!!value}
export function isNative(a){return native.has(a)}
export function shotFrame(game,cam){
 const shots=[]
 // Khi bật "Bắn dịu mắt", không chồng thêm lớp 3D particle lên sprite để tránh lóa.
 if(enabled&&!cam.calm){
  let available=game.liteFX?4:12
  for(const b of game.bolts)if(native.has(b))available--
  for(const b of game.bolts){
   if(!b.own||!b.kind||b.showRay===false)continue
   if(!ids.has(b)){
    ids.set(b,++serial)
    if(available>0&&!mixes.has(b.kind.element)&&!b.fragment&&((b.kind.count||1)<=3||Math.abs(b.lane||0)<=.5)){native.add(b);available--}
   }
   if(!native.has(b))continue
   const size=(b.kind.scale||1)/(1+.045*Math.min(6,(b.kind.count||1)-1))
   shots.push([ids.get(b),b.kind.element||'normal',b.x,elevation(b,b.age),b.z,b.vx,b.vz,b.age,size,b.kind.speed])
  }
 }
 if(cam.calm)hits.length=0
 return {shots,hits:hits.splice(0)}
}
// Giữ đúng tạo hình và chi tiết gốc của finishShot 12/19, chỉ dịu nhẹ aura và lõi trắng.
const heads={
 fire:['#ff4e1c','#ffb233','M-48 -4 Q-27 0 -34 -12 Q-14 -4 -3 -9 Q19 -7 14 2 Q9 15 -17 8 L-37 11 L-25 5Z'],
 bolt:['#7c56f5','#bca0ff','M-56 4 L-13 -13 L-17 -5 L25 -1 L-21 13 L-15 5Z'],
 gem:['#d9338f','#ff99de','M-36 0 L-9 -13 L7 -10 L23 0 L7 10 L-9 13Z'],
 ice:['#148ff0','#75f0ff','M-49 0 L-18 -4 L-27 -11 L-1 -7 L25 0 L-1 7 L-27 11 L-18 4Z'],
 venom:['#50bd17','#b8f249','M-38 -6 Q-23 1 -9 -10 C21 -22 18 18 -4 12 Q-12 7 -26 10 L-19 4Z'],
 normal:['#14b0f5','#85f2ff','M-45 0 L-7 -8 Q16 -8 16 0 Q16 8 -7 8Z']
}
function finishShot(id,image){
 const c=document.createElement('canvas')
 c.width=1280;c.height=800
 const g=c.getContext('2d'),[rim,tint,path]=heads[id],shape=new Path2D(path)
 for(let f=0;f<20;f++){
  const x=f%4*320,y=Math.floor(f/4)*160
  g.save();g.translate(x+247,y+80)
  g.beginPath();g.rect(-247,-80,320,160);g.clip()
  g.globalAlpha=id==='fire'?.72:.90
  g.drawImage(image,x,y,320,160,-247,-80,320,160)
  g.globalAlpha=1
  if(id==='bolt'){
   g.globalCompositeOperation='destination-in'
   const fade=g.createLinearGradient(0,-80,0,80)
   for(const [t,a] of [[0,0],[.38,1],[.62,1],[1,0]])fade.addColorStop(t,'rgba(0,0,0,'+a+')')
   g.fillStyle=fade;g.fillRect(-247,-80,320,160)
   g.globalCompositeOperation='source-over'
  }
  const tail=g.createLinearGradient(-156,0,0,0)
  tail.addColorStop(0,rim+'00');tail.addColorStop(.74,rim+'b3');tail.addColorStop(1,tint)
  g.fillStyle=tail;g.fill(new Path2D('M-162 0 Q-55 -3 -3 -10 L-3 10 Q-55 3 -162 0Z'))
  const aura=g.createRadialGradient(-4,0,2,-4,0,44)
  aura.addColorStop(0,tint+'b8');aura.addColorStop(.36,rim+'66');aura.addColorStop(1,rim+'00')
  g.fillStyle=aura;g.fillRect(-48,-44,88,88)
  g.scale(1,1+.07*Math.sin(f*Math.PI/5))
  g.fillStyle=rim;g.fill(shape)
  g.scale(.88,.78);g.fillStyle=tint;g.fill(shape)
  if(id==='gem'){
   g.fillStyle='#fff6';g.fill(new Path2D('M-36 0L-9 -13L7 -10L23 0L-4 -4Z'))
  }
  g.scale(.84,.60);g.fillStyle='#fff9eb';g.fill(shape)
  g.restore()
 }
 return c
}
// Biến thể sắc độ đẹp từ chính atlas WebP gốc cho 6 loại súng (không vẽ đè hình giả).
function tintAtlas(source,filter){
 if(!filter)return source
 const c=document.createElement('canvas')
 c.width=source.width;c.height=source.height
 const g=c.getContext('2d')
 g.filter=filter
 g.drawImage(source,0,0)
 return c
}
const gunArtSpec=[null,
 ['normal','hue-rotate(-32deg) saturate(.92)'], // 1. Pistol — Ngọc sáng
 ['normal',''],                                // 2. Rifle — Xung lam (nguyên bản đẹp nhất)
 ['normal','hue-rotate(16deg) saturate(.88)'], // 3. SMG — Tia chớp
 ['fire','saturate(.88) brightness(.96)'],     // 4. Shotgun — Chùm lửa (dùng fire.webp thật)
 ['normal','hue-rotate(48deg) saturate(.94)'], // 5. Sniper — Tia xuyên tím
 ['fire','hue-rotate(28deg) saturate(.85)']    // 6. LMG — Lõi mặt trời vàng (dùng fire.webp thật)
]
function buildGunAtlases(){
 if(!atlases.normal||!atlases.fire)return
 for(let i=1;i<=6;i++){
  const [base,filter]=gunArtSpec[i]
  atlases['normal-'+i]=tintAtlas(atlases[base],filter)
 }
}
export async function loadShotArt(){
 await Promise.all(['normal','fire','ice','venom','gem','bolt','cascade'].flatMap(id=>
  (id==='cascade'?['Hit']:['','Hit']).map(async suffix=>{
   const name=id+suffix,image=new Image()
   image.src='./assets/fx/shots/'+name+'.webp'
   try{await image.decode();atlases[name]=suffix?image:finishShot(id,image)}catch{console.warn('Missing shot FX',name)}
  })))
 buildGunAtlases()
}
export function previewShot(id,c,time,gunId=2){
 const image=id==='normal'?(atlases['normal-'+gunId]||artwork(id)):artwork(id)
 if(!image)return false
 const ctx=c.getContext('2d'),frame=Math.floor(time*28)%20
 ctx.clearRect(0,0,c.width,c.height)
 ctx.drawImage(image,frame%4*320,Math.floor(frame/4)*160,320,160,0,-c.height*.25,c.width,c.height*1.5)
 return true
}
export function spriteShot(ctx,b,u,v,dx,dy,k){
 const el=b.kind.element||'normal',gunId=b.kind.id||2
 const image=el==='normal'?(atlases['normal-'+gunId]||artwork('normal')):artwork(el)
 if(!image)return false
 // Nhịp lật khung 32 FPS mượt mà, dịu hơn 60 FPS gốc mà vẫn giữ trọn hoạt ảnh.
 const frame=Math.floor(b.age*32+Math.abs(b.seed||0))%20
 const count=b.kind.count||1,lane=Math.abs(b.lane||0)
 const density=Math.min(1,(count-1)/7)
 const side=b.fragment?1:lane<=.5?0:density
 const scale=Math.min(b.kind.scale||1,2.4-density*.8)
 const s=Math.max(28,k)*scale*(b.fragment?.7:1)/82
 const gap=(b.volley?.interval||.18)*(b.kind.speed||23)
 const pace=Math.min(1,Math.max(.56,gap/(3.1*scale)))
 const sx=s*(gunLength[gunId]||1)*pace*(1-.16*density-.30*side)
 const sy=s*(gunWidth[gunId]||1)*Math.sqrt(pace)*(1-.22*density-.18*side)
 const dist=Math.hypot(dx,dy),left=Math.min(247,dist/sx)
 ctx.save()
 const spread=Math.min(1,b.age*(b.kind.speed||20)/4.5)
 const sideFade=gunId===4&&!b.fragment?side*.25:side
 ctx.globalAlpha*=1-sideFade*(.18+.66*(1-spread)**1.5)
 ctx.translate(u,v);ctx.rotate(Math.atan2(dy,dx))
 if(gunId===5&&dist>6){
  const beam=Math.min(dist*1.12,Math.max(18,k)*3.8)
  const rayColor=el==='normal'?'#c9a6ff':(heads[el]?.[1]||'#c9a6ff')
  ctx.save()
  ctx.globalAlpha*=.40
  const grad=ctx.createLinearGradient(-beam,0,0,0)
  grad.addColorStop(0,rayColor+'00');grad.addColorStop(1,rayColor)
  ctx.strokeStyle=grad;ctx.lineWidth=1.8;ctx.lineCap='round'
  ctx.beginPath();ctx.moveTo(-beam,0);ctx.lineTo(-10,0);ctx.stroke()
  ctx.restore()
 }
 ctx.drawImage(image,frame%4*320+247-left,Math.floor(frame/4)*160,left+73,160,-left*sx,-80*sy,(left+73)*sx,160*sy)
 ctx.restore()
 return true
}
export function shotEvent(type,b,kind,lite,calm=false){
 if(type==='wave'){hits.length=splashes.length=0;return false}
 if(type!=='impact'&&type!=='cascade')return false
 const id=type==='cascade'?'cascade':kind.element||'normal'
 const y=b.height??.04
 const small=type!=='cascade'&&(b.fragment||kind.count>3&&Math.abs(b.lane||0)>.5)
 if(type!=='cascade'&&splashes.some(p=>p.age<(calm?.095:.055)&&p.id===id&&(p.x-b.x)**2+(p.z-b.z)**2<(calm?.82:.36)))return true
 if(enabled&&!calm&&(type==='cascade'||native.has(b))&&hits.length<5){
  hits.push([id,b.x,y,b.z]);return true
 }
 const image=artwork(id,true)
 if(!image)return false
 const baseLife=id==='cascade'?.65:id==='normal'?.24:.38
 if(splashes.length<(lite?7:calm?12:18))splashes.push({x:b.x,z:b.z,y,id,small,image,age:0,life:calm?baseLife*.9:baseLife})
 return true
}
export function drawShotHits(ctx,X,Y,k,dt,calm=false){
 for(let i=splashes.length-1;i>=0;i--){
  const p=splashes[i]
  if((p.age+=dt)>=p.life){splashes.splice(i,1);continue}
  const frame=Math.floor(p.age/p.life*20)
  const d=k*(p.small?1.32:p.id==='cascade'?4:p.id==='normal'?1.85:2.55)*(calm?.8:1)
  const alpha=ctx.globalAlpha
  if(calm)ctx.globalAlpha*=.72*Math.min(1,p.age/.04,(p.life-p.age)/.07)
  if(p.small)ctx.globalAlpha*=.66
  ctx.drawImage(p.image,frame%4*192,Math.floor(frame/4)*192,192,192,X(p)-d*.5,Y(p,p.y)-d*.5,d,d)
  ctx.globalAlpha=alpha
 }
}
