export const sin=Math.sin,cos=Math.cos,TAU=2*Math.PI,slope=.735,rise=Math.sqrt(1-slope*slope)
const cells=new Map()
let phase=0
export let radius=76
export let cover=[],biomeMask=''
const occluders=new Map()
let clearable=[],broken=new Set(),allCells=null
export let coverRevision=0
export function resetArena(){
 if(!broken.size)return false
 for(const [key,list] of allCells)cells.set(key,list)
 allCells=null
 for(const id of broken){
  const row=cover[clearable[id][4]]
  if(row)row.broken=false
 }
 broken.clear();coverRevision++
 return true
}
export function breakArena(ring){
 const ids=[],remove=new Set()
 for(let id=0;id<clearable.length;id++){
  if(broken.has(id))continue
  const [x,z,r,solid,mask]=clearable[id]
  if((x-ring.x)**2+(z-ring.z)**2>(ring.r+r+.45)**2)continue
  if(solid>=0)remove.add(solid)
  if(cover[mask])cover[mask].broken=true
  broken.add(id);ids.push(id)
 }
 if(ids.length){
  allCells??=new Map(cells)
  if(remove.size)for(const [k,list] of cells){
   if(list.some(b=>remove.has(b.index)))cells.set(k,list.filter(b=>!remove.has(b.index)))
  }
  coverRevision++
 }
 return ids
}
export function nearbyCover(x,z){return occluders.get(Math.floor(x/8)+128*Math.floor(z/8))||[]}
export let sites=[]
export let skillProps=[]
export function propFallen(prop){return broken.has(prop.breakId)}
let starts=[],freeLand=null,spawn=null,scenery=[]
export function clearScenery(p,margin){
 return !scenery.some(([x,z,size])=>(x-p.x)**2+(z-p.z)**2<(size+margin)**2)
}
// Flood-fill walkable land once. Use the author's chosen component or the largest one.
let islandSolids=[]
export function missionLand(hero){
 return freeLand||playableLand(islandSolids,[hero.x,hero.z])
}
function playableLand(solids,start=spawn){
 const n=177,mid=88,free=new Uint8Array(n*n)
 for(let z=-mid;z<=mid;z++)for(let x=-mid;x<=mid;x++){
  if(insideIsland(x,z,1))free[(z+mid)*n+x+mid]=1
 }
 // Extra clearance keeps segments between adjacent samples off the banks.
 const space=new Float32Array(n*n).fill(10)
 for(const [x,z,r] of solids){
  const extent=Math.ceil(r+8)
  for(let j=Math.max(-mid,Math.floor(z)-extent);j<=Math.min(mid,z+extent);j++)
   for(let i=Math.max(-mid,Math.floor(x)-extent);i<=Math.min(mid,x+extent);i++){
    const k=(j+mid)*n+i+mid,d=Math.hypot(i-x,j-z)-r
    if(d<.85)free[k]=0
    space[k]=Math.min(space[k],d)
   }
 }
 let root=start?(Math.round(start[1])+mid)*n+Math.round(start[0])+mid:-1
 if(start&&!free[root]){
  let best=Infinity
  for(let k=0;k<free.length;k++)if(free[k]){
   const d=(k%n-mid-start[0])**2+(Math.floor(k/n)-mid-start[1])**2
   if(d<best){best=d;root=k}
  }
 }
 let largest=[]
 for(let k=0;k<free.length;k++){
  if(!free[k])continue
  const group=[k]
  free[k]=0
  for(let i=0;i<group.length;i++){
   for(const delta of [1,-1,n,-n]){
    const j=group[i]+delta
    if(free[j]){free[j]=0;group.push(j)}
   }
  }
  if(group.includes(root)){largest=group;break}
  if(group.length>largest.length)largest=group
 }
 return largest.map(k=>({x:k%n-mid,z:Math.floor(k/n)-mid,space:space[k]}))
}
// Only reachable, distinct authored Rune pads are reused. Fill empty slots per run.
let runePads=null
function nineRunes(land,origin){
 const slots=Array(9).fill(null)
 const clear=(p,q,d)=>(p.x-q.x)**2+(p.z-q.z)**2>=d*d
 const spaced=(p,r,gap)=>slots.every(q=>!q||clear(p,q,Math.max(gap,r+q.radius+.5)))
 for(const [source,s] of runePads.entries()){
  const i=Number(s.name.slice(5))-1
  if(!Number.isInteger(i)||i<0||i>=9||slots[i])continue
  const radius=s.radius??2.85
  if(!spaced(s,radius,0)||!land.some(p=>!clear(p,s,radius)))continue
  slots[i]={...s,radius,source}
 }
 const guards=[2,7,8].filter(i=>!slots[i])
 const order=[...guards,...slots.map((_,i)=>i).filter(i=>!slots[i]&&!guards.includes(i))]
 for(const i of order){
  const guard=[2,7,8].indexOf(i)
  let spot
  for(const gap of [26,18,10,7,0]){
   const offset=Math.floor(Math.random()*land.length)
   for(let j=0;j<land.length;j++){
    const p=land[(offset+j)%land.length]
    const margin=gap===0?.85:guard>=0&&gap>=18?7:3.25
    if(p.space<margin||!insideIsland(p.x,p.z,margin+1)||!clear(p,origin,gap?14:5))continue
    if(!spaced(p,2.85,gap))continue
    if(gap>=10&&!clearScenery(p,3.1))continue
    spot=p;break
   }
   if(spot)break
  }
  if(!spot)throw new RangeError('Đảo thiếu đất trống để đặt đủ 9 Rune')
  slots[i]={x:spot.x,z:spot.z,radius:2.85,guard}
 }
 return slots.map((s,i)=>({...s,name:'Rune 0'+(i+1),surface:i,nativeRune:true}))
}
function rollSites(keepSites=false){
 const land=freeLand
 const origin=spawn?{x:spawn[0],z:spawn[1]}:land.reduce((best,p)=>{
  const score=p.x*p.x+p.z*p.z+(p.space<2?10000:0)
  return score<best.score?{x:p.x,z:p.z,score}:best
 },{x:0,z:0,score:Infinity})
 if(runePads){
  sites=nineRunes(land,origin)
  return [origin.x,origin.z]
 }
 if(keepSites)return [origin.x,origin.z]
 const chosen=[]
 const tasks=[0,1,2,-1,-1,-1,-1,-1,-1]
 const separated=(p,q,d)=>(p.x-q.x)**2+(p.z-q.z)**2>=d*d
 for(const guard of tasks){
  const r=guard<0?3.25:7
  let point
  for(const gap of [26,17,10,9]){
   const offset=Math.floor(Math.random()*land.length)
   for(let i=0;i<land.length;i++){
    const p=land[(offset+i)%land.length]
    if(p.space<r||!insideIsland(p.x,p.z,r+1)||!separated(p,origin,10))continue
    if(gap>9&&!clearScenery(p,3.5))continue
    if(chosen.every(q=>separated(p,q,gap))){point=p;break}
   }
   if(point)break
  }
  if(point)chosen.push({x:point.x,z:point.z,guard,name:'Rune 0'+(chosen.length+1)})
 }
 sites=chosen
 return [origin.x,origin.z]
}
export function stageStart(stage){
 if(freeLand&&stage)return rollSites(authoredSites)
 const origin=spawn||starts[stage-1]
 if(!origin)return [0,0]
 // Original island starts were centered directly on a Rune. Honor editor spawns.
 if(spawn||!sites.some(s=>Math.hypot(origin[0]-s.x,origin[1]-s.z)<=(s.radius??2.85)))return origin
 let best=origin,score=Infinity
 for(const p of playableLand(islandSolids,origin)){
  const d=(p.x-origin[0])**2+(p.z-origin[1])**2
  if(d>=score||p.space<2||!insideIsland(p.x,p.z,3))continue
  if(sites.some(s=>(p.x-s.x)**2+(p.z-s.z)**2<Math.max(14,(s.radius??2.85)+2)**2))continue
  score=d;best=[p.x,p.z]
 }
 return best
}
let authoredSites=false
export function installIsland(map){
 skillProps=(map.skillProps||[]).map(([x,z,w,h,breakId],id)=>({x,z,w,h,breakId,id}))
 clearable=map.clearable||[];broken.clear();allCells=null;coverRevision++
 spawn=map.spawn||null
 starts=map.starts||[]
 scenery=map.scenery||[]
 sites=map.sites||[]
 runePads=map.runeSet?sites:null
 authoredSites=sites.length>0
 cover=map.cover||[]
 biomeMask=map.biomeMask||''
 occluders.clear()
 for(const row of cover){
  const [,x,z,w,h]=row
  // Include the entire projected canopy and head-height offset.
  for(let i=Math.floor((x-w*.5)/8);i<=Math.floor((x+w*.5)/8);i++)
   for(let j=Math.floor((z-2*h-5)/8);j<=Math.floor((z+2*h+5)/8);j++){
    const key=i+128*j
    if(!occluders.has(key))occluders.set(key,[])
    occluders.get(key).push(row)
   }
 }
 phase=map.phase
 radius=map.radius??76
 islandSolids=map.solids
 freeLand=(runePads||map.randomSites)?playableLand(map.solids):null
 cells.clear()
 const ponds=new Set(map.ponds)
 for(const [index,[x,z,r]] of map.solids.entries()){
  const extent=Math.max(6,r+2)
  for(let i=Math.floor((x-extent)/8);i<=Math.floor((x+extent)/8);i++)
   for(let j=Math.floor((z-extent)/8);j<=Math.floor((z+extent)/8);j++){
    const key=i+128*j
    if(!cells.has(key))cells.set(key,[])
    cells.get(key).push({x,z,r,index,pond:ponds.has(map.solids[index])})
   }
 }
}
export function nearby(x,z){return cells.get(Math.floor(x/8)+128*Math.floor(z/8))||[]}
function shore(x,z){
 const a=Math.atan2(z,x)
 return radius+3.8*sin(3*a+phase)+2.8*cos(5*a-phase)+1.5*sin(9*a+2*phase)
}
export function insideIsland(x,z,r){return Math.hypot(x,z)<=shore(x,z)-r}
export function confineIsland(a){
 // The three harmonics can move the coastline inward by at most 8.1 m.
 const safe=radius-8.1-a.r-.06
 if(safe>0&&a.x*a.x+a.z*a.z<=safe*safe)return
 const d=Math.hypot(a.x,a.z),limit=shore(a.x,a.z)-a.r-.06
 if(d>limit){a.x*=limit/d;a.z*=limit/d}
}
