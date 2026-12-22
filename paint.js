import {insideIsland,slope} from './arena.js'

export const materials={moss:'Rêu xanh',soil:'Đất nâu',stone:'Đá lát',violet:'Cỏ tím',ochre:'Cỏ vàng',fall:'Lá thu',pink:'Cánh hoa',water:'Hồ nước',clear:'Khôi phục nền'}
const textures=new Map()
const density=16,size=192*density
export function validStroke(p){
 return typeof p.material==='string'&&Object.hasOwn(materials,p.material)&&Number.isFinite(p.r)&&p.r>=.5&&p.r<=12&&
 Number.isFinite(p.opacity)&&p.opacity>=.1&&p.opacity<=1&&Array.isArray(p.points)&&p.points.length>=1&&p.points.length<=1024&&
 p.points.every(q=>Array.isArray(q)&&q.length===2&&q.every(n=>Number.isFinite(n)&&Math.abs(n)<=92))
}
export function waterCircles(items){
 const out=[]
 for(const p of items)if(p.type==='stroke'&&p.material==='water'){
  for(const [x,z] of p.points)out.push([x,z,p.r*.91])
 }
 return out
}
export function canPaint(x,z,p){
 return insideIsland(x,z,p.r+.25)
}
export async function loadMaterials(names){
 await Promise.all([...new Set(names)].map(async n=>{
  if(n==='water'||n==='clear'||textures.has(n))return
  const im=new Image();im.src='assets/ground/'+n+'.webp'
  await im.decode();textures.set(n,im)
 }))
}
// Cache completed strokes at world coordinates. During a drag only the new
// points are stamped. Replaying a map never runs in the game render loop.
export class PaintLayer{
 constructor(){
  this.canvas=document.createElement('canvas')
  this.canvas.width=size;this.canvas.height=Math.ceil(size*slope)
  this.ctx=this.canvas.getContext('2d')
  this.ctx.setTransform(density,0,0,density*slope,size/2,this.canvas.height/2)
  this.patterns=new Map()
 }
 stamp(p,x,z){
  const c=this.ctx,r=p.r
  c.save()
  c.globalAlpha=p.opacity
  if(p.material==='water'){
   const g=c.createRadialGradient(x,z,0,x,z,r)
   for(const [t,color] of [[0,'#082042'],[.69,'#0a3655'],[.84,'#095970'],[.9,'#43b6ac'],[.945,'#236464'],[1,'#12253600']])g.addColorStop(t,color)
   c.fillStyle=g
  }else if(p.material==='clear'){
   c.globalCompositeOperation='destination-out';c.fillStyle='#fff'
  }else{
   if(!this.patterns.has(p.material)){
    const tex=textures.get(p.material)
    if(!tex){c.restore();return}
    const pattern=c.createPattern(tex,'repeat')
    pattern.setTransform(new DOMMatrix().scale(7/tex.width,7/tex.height))
    this.patterns.set(p.material,pattern)
   }
   c.fillStyle=this.patterns.get(p.material)
   // A feathered rim blends adjacent marks without seams in the texture.
   c.globalAlpha=p.opacity*.22
   for(const f of [1,.94,.88,.82]){
    c.beginPath();c.arc(x,z,r*f,0,Math.PI*2);c.fill()
   }
   c.globalAlpha=p.opacity*.75
  }
  c.beginPath();c.arc(x,z,r*(p.material==='water'||p.material==='clear'?1:.76),0,Math.PI*2);c.fill()
  c.restore()
 }
 rebuild(items){
  this.ctx.clearRect(-97,-97,194,194)
  const ponds=[]
  for(const p of items)if(p.type==='stroke'){
   if(p.material==='water')ponds.push(p)
   else for(const [x,z] of p.points)this.stamp(p,x,z)
  }
  if(!ponds.length)return
  // Paint each depth band across all connected ponds before the next.
  const c=this.ctx
  c.save();c.lineCap=c.lineJoin='round'
  const paths=ponds.map(p=>{
   const path=new Path2D()
   let prev
   for(const [x,z] of p.points){
    if(!prev||Math.hypot(x-prev[0],z-prev[1])>p.r*.85){path.moveTo(x,z);path.lineTo(x+.001,z)}
    else path.lineTo(x,z)
    prev=[x,z]
   }
   return [path,p.r]
  })
  for(const [size,color] of [[1,'#0a26375e'],[.97,'#184447'],[.934,'#2a777a'],[.91,'#5ec6b6'],[.889,'#209b9e'],[.86,'#0c7080'],[.82,'#105668'],[.74,'#0e495f'],[.65,'#103e56'],[.56,'#0c344e'],[.44,'#0d314a'],[.3,'#0c2e48']]){
   c.strokeStyle=color
   for(const [path,r] of paths){c.lineWidth=2*r*size;c.stroke(path)}
  }
  c.restore()
 }
 draw(ctx,x,y,k){
  ctx.drawImage(this.canvas,x-96*k,y-this.canvas.height*k/(2*density),192*k,this.canvas.height*k/density)
 }
}
// Check objective access on a half-metre grid once, before play. Restrict
// diagonal movement so the player cannot slip through two touching blockers.
export function reachable(map){
 const D=353,mid=176,N=D*D,free=new Uint8Array(N),queue=new Int32Array(N)
 const [x,z]=map.spawn||map.starts[0]
 const index=(x,z)=>mid+Math.round(x*2)+D*(mid+Math.round(z*2))
 for(let j=0;j<D;j++)for(let i=0;i<D;i++)if(insideIsland((i-mid)/2,(j-mid)/2,.52))free[i+D*j]=1
 for(const [u,v,r] of map.solids){
  const R=r+.47
  for(let j=Math.max(-mid,Math.floor(2*(v-R)));j<=Math.min(mid,Math.ceil(2*(v+R)));j++)
   for(let i=Math.max(-mid,Math.floor(2*(u-R)));i<=Math.min(mid,Math.ceil(2*(u+R)));i++)
    if((i/2-u)**2+(j/2-v)**2<R**2)free[mid+i+D*(mid+j)]=0
 }
 const root=index(x,z)
 if(!free[root])return 'Điểm bắt đầu bị chặn. Hãy chọn chỗ khác.'
 queue[0]=root;free[root]=2
 let tail=1
 for(let n=0;n<tail;n++){
  const k=queue[n]
  for(const i of [k+1,k-1,k+D,k-D])if(free[i]===1){free[i]=2;queue[tail++]=i}
 }
 const access=(p,r)=>{
  const cells=Math.ceil(r*2)
  for(let i=-cells;i<=cells;i++)for(let j=-cells;j<=cells;j++)
   if((i*i+j*j)<=4*r*r&&free[index(p.x,p.z)+i+D*j]===2)return true
  return false
 }
 if(map.exit&&!access(map.exit,.9))return 'Không có đường đến Gate. Hãy mở lối hoặc di chuyển cổng.'
 if(map.sites.length&&map.sites.filter(p=>access(p,p.radius??2.65)).length<Math.min(3,map.sites.length))
  return 'Không đủ nhiệm vụ có đường đi. Hãy mở lối tới Rune.'
 if(tail<100)return 'Khu vực xuất phát quá hẹp. Hãy mở rộng lối đi.'
 return ''
}

