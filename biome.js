import {art} from './maps.js'
import {slope,TAU,coverRevision} from './arena.js'
import {drawMapLights} from './mapLights.js'
const glow=['b9baff','73ffe0','ff8b68','99eaff','ffb9a4','ffc47a','d799ff','aeed9f','77c4ff']
const mist=[.18,.20,.14,.24,.18,.12,.25,.28,.19]
export const rgb=hex=>hex.match(/../g).map(n=>parseInt(n,16))
const rnd=Math.random
function sampler(pool){
 let bag=[]
 return ()=>{
  if(!bag.length)bag=pool.slice()
  return bag.splice(Math.floor(rnd()*bag.length),1)[0]
 }
}
// Native layouts store collision indices. Keep the same indices in the cover,
// pickup and collision lists so that the boss can clear and restore its arena.
export function populate(data,worlds,index,world,layout){
 const j=world-1,light=worlds.palette[j][1]
 const tint=rgb(light).map(v=>Math.round(v*.76+.24*255).toString(16).padStart(2,'0')).join('')
 const pool=worlds.pools[j],pick={}
 for(const [kind,ids] of Object.entries(pool))pick[kind]=sampler(ids)
 const lakes=new Set(data.ponds.map(a=>a.join()))
 const map={phase:data.phase,radius:76,starts:[],sites:[],randomSites:true,runeSet:true,solids:data.solids,
  ponds:data.solids.filter(s=>lakes.has(s.join())),cover:[],clearable:[],scenery:[],skillProps:[],
  fog:data.fog.map(([x,z,r,p])=>({x,z,r,power:p*mist[j]/mist[layout-1],color:tint})),
  lamps:data.lamps.map(([x,z,r,power],i)=>({x,z,r,power,color:i%4===3?'ffcb82':glow[j]}))}
 const props=[],ids=[...new Set(data.decor.flatMap(([kind])=>pool[kind]))],side=Math.ceil(Math.sqrt(ids.length))
 const occupied=new Set()
 function tuft(x,z,flat=false){
  const cell=Math.floor(x*1.6)+512*Math.floor(z*1.6)
  if(occupied.has(cell)||map.ponds.some(([a,b,r])=>(x-a)**2+(z-b)**2<(r+.12)**2))return
  occupied.add(cell)
  const id=flat?pick.LA():pick.CO(),w=flat?.8+rnd()*.77:.44+rnd()*.54
  props.push({x,z,w,h:w*index[id][1],id,flat,small:true,flip:rnd()<.5})
 }
 for(const [kind,x,z,span,solid] of data.decor){
  const id=pick[kind](),aspect=index[id][1],w=span*Math.min(1,1.6/aspect),h=w*aspect
  const cell=ids.indexOf(id),flip=rnd()<.5
  const row=[8,x,z,w,h,+flip,cell%side/side,Math.floor(cell/side)/side,1/side,1/side,h*.41+.024]
  const mask=map.cover.push(row)-1
  if(w>=1.5)map.scenery.push([x,z,w*.5])
  const tree=kind==='CAY',r=Math.max(tree?w*.36:0,map.solids[solid]?.[2]||0)
  const breakId=tree||solid>=0?map.clearable.push([x,z,r,solid,mask])-1:-1
  const anchor=kind==='PROP'||kind==='RUIN'||id===4||id===117?map.skillProps.push([x,z,w,h,breakId])-1:-1
  props.push({x,z,w,h,id,flip,row,anchor})
  const count=tree?5:w>1.5?3:1,angle=rnd()*TAU
  for(let n=0;n<count;n++){
   const a=angle+n*2.4,d=w*(.22+rnd()*.28)
   tuft(x+Math.cos(a)*d,z+Math.sin(a)*d*.68,rnd()<.23)
  }
 }
 for(let n=0;n<410;n++){
  const a=rnd()*TAU,d=68*Math.sqrt(rnd())
  tuft(d*Math.cos(a),d*Math.sin(a),rnd()<.28)
 }
 props.sort((a,b)=>Number(!!b.flat)-Number(!!a.flat)||a.z-b.z)
 return {map,props,ids,side,light,pool}
}
function canvas(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c.getContext('2d')
}
function atlas(ids,images,side){
 const size=96,n=size*side,c=canvas(n,n)
 ids.forEach((id,i)=>c.drawImage(images.get(id),i%side*size,Math.floor(i/side)*size,size,size))
 const data=c.getImageData(0,0,n,n),d=data.data
 for(let i=0;i<d.length;i+=4){d[i]=d[i+1]=d[i+2]=d[i+3];d[i+3]=255}
 c.putImageData(data,0,0)
 return c.canvas.toDataURL().split(',')[1]
}
function shaded(im){
 const c=canvas(im.naturalWidth,im.naturalHeight)
 c.drawImage(im,0,0)
 c.globalCompositeOperation='source-atop'
 c.fillStyle='#0b101e9c'
 c.fillRect(0,0,c.canvas.width,c.canvas.height)
 return c.canvas
}
const runeIds=Array.from({length:9},(_,i)=>701+i)
export async function sceneryLayer(map,index,hd,forest){
 const pool=forest?.pool.CO||[301,310,319,346,355]
 const props=forest?.props||[],images=new Map(),shadows=new Map()
 const ids=new Set([...runeIds,...pool,...(forest?.ids||[]),...props.map(p=>p.id)])
 await Promise.all([...ids].map(async id=>{
  const im=new Image()
  im.src=art(id,hd);await im.decode()
  images.set(id,im)
  if(id>=701)shadows.set(id,shaded(im))
 }))
 if(forest)map.biomeMask=atlas(forest.ids,images,forest.side)
 const lights=new Map()
 let pads=[],revision=0,last
 let candidates=[],bounds
 // Rebuild a short, depth-sorted draw list only after leaving the padded view.
 function visible(x,z,rx,rz){
  if(!bounds||Math.abs(bounds.x-x)+rx>bounds.rx||Math.abs(bounds.z-z)+rz>bounds.rz){
   bounds={x,z,rx:rx+4,rz:rz+4}
   candidates=props.filter(p=>Math.abs(p.x-x)<=bounds.rx+p.w*.5&&Math.abs(p.z-z)<=bounds.rz+p.h/slope)
  }
  return candidates
 }
 function command(msg){
  revision++
  if(msg==='runesOff'){pads=[];lights.clear();return}
  if(msg.startsWith('runeLayout:')){
   lights.clear()
   pads=JSON.parse(msg.slice(11)).map(([x,z,source],i)=>{
    const id=701+i,w=2*(map.sites[source]?.radius??2.85),h=w*index[id][1]
    const tufts=Array.from({length:28},(_,n)=>{
     const a=(n+.38*rnd())*TAU/28,g=pool[Math.floor(rnd()*pool.length)],size=.32+.4*rnd()
     return {x:Math.cos(a)*w*(.43+rnd()*.09),y:Math.sin(a)*h*(.42+rnd()*.09),w:size,h:size*index[g][1],im:images.get(g)}
    })
    return {x,z,id,w,h,level:0,tufts}
   })
   return
  }
  const [name,id,value]=msg.split(':')
  if(name==='runeLight'&&pads[id])pads[id].level=Math.max(0,Math.min(1,+value))
  if(name==='propLight')+value<0?lights.delete(+id):lights.set(+id,+value)
 }
 function aura(c,r,level){
  if(!level)return
  const grad=c.createRadialGradient(0,0,0,0,0,r)
  grad.addColorStop(0,'#bfffeeaa');grad.addColorStop(.66,'#61eed944');grad.addColorStop(1,'#74fff200')
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=level*.69
  c.fillStyle=grad;c.fillRect(-r,-r,2*r,2*r);c.restore()
 }
 function draw(c,cam){
  const {x,z,k,d,w,h}=cam
  c.save()
  c.setTransform(d,0,0,d,0,0)
  for(const p of pads){
   const u=w/2+(p.x-x)*k,v=h/2+(p.z-z)*slope*k
   if(u< -p.w*k||u>w+p.w*k||v< -p.h*k||v>h+p.h*k)continue
   c.save();c.translate(u,v);c.scale(k,k)
   c.drawImage(shadows.get(p.id),-p.w/2,-p.h/2,p.w,p.h)
   if(p.level){
    c.globalAlpha=p.level
    c.drawImage(images.get(p.id),-p.w/2,-p.h/2,p.w,p.h)
    c.globalAlpha=1
   }
   for(const t of p.tufts)c.drawImage(t.im,t.x-t.w*.5,t.y-t.h*.76,t.w,t.h)
   c.scale(1,.7);aura(c,p.w*.62,p.level)
   c.restore()
  }
  for(const p of visible(x,z,w/(2*k),h/(2*k*slope))){
   const dx=p.x-x,dz=p.z-z,u=w/2+dx*k,v=h/2+dz*slope*k
   if(u< -p.w*k*.5||u>w+p.w*k*.5||v< -p.h*k*.5||v>h+p.h*k||p.row?.broken)continue
   const a=p.w*k,b=p.h*k
   c.save();c.translate(u,v)
   if(p.flip)c.scale(-1,1)
   if(!p.small){
    const level=lights.get(p.anchor)
    c.globalAlpha=level==null?1-cam.scenery*.60*Math.min(1,Math.max(0,(6.4-Math.hypot(dx,dz))/4.8)):1
    c.beginPath();c.ellipse(0,0,a*.32,a*.09,0,0,TAU);c.fillStyle='#060a1760';c.fill()
    if(level!=null)c.globalAlpha=.57+.43*level
   }
   const im=images.get(p.id)
   c.drawImage(im,-a*.5,-b*(p.flat?.5:.91),a,b)
   if(p.anchor>=0&&lights.has(p.anchor)){
    c.translate(0,-b*.43)
    aura(c,Math.max(a,b)*.87,lights.get(p.anchor))
   }
   c.restore()
  }
  c.globalCompositeOperation='lighter'
  drawMapLights(c,cam,.55)
  c.restore()
 }
 function overlay(c,cam){
  const {x,z,k,d,w,h,scenery}=cam
  if(last&&last.x===x&&last.z===z&&last.k===k&&last.d===d&&last.w===w&&last.h===h&&last.scenery===scenery&&last.rev===revision&&last.cover===coverRevision)return
  last={x,z,k,d,w,h,scenery,rev:revision,cover:coverRevision}
  c.clearRect(0,0,c.canvas.width,c.canvas.height)
  draw(c,cam)
 }
 return {draw,overlay,command}
}
