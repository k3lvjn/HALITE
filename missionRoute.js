import {missionLand} from './arena.js'

// Same one-metre cells as playableLand. Cache a return path for the active objective.
const n=177,mid=88,steps=[1,-1,n,-n,n+1,n-1,-n+1,-n-1]
const key=(x,z)=>(Math.round(z)+mid)*n+Math.round(x)+mid
const point=i=>({x:i%n-mid,z:Math.floor(i/n)-mid})
function cellAt(p,free,limit){
 const x=Math.round(p.x),z=Math.round(p.z),r=Math.ceil(limit)
 let best=-1,near=limit+.001
 for(let j=z-r;j<=z+r;j++)for(let i=x-r;i<=x+r;i++){
  if(Math.abs(i)>mid||Math.abs(j)>mid||!free[key(i,j)])continue
  const d=Math.hypot(i-p.x,j-p.z)
  if(d<near){best=key(i,j);near=d}
 }
 return best
}
function parents(goal,free){
 const via=new Int32Array(free.length).fill(-1),queue=new Int32Array(free.length)
 let end=1
 queue[0]=goal;via[goal]=goal
 for(let i=0;i<end;i++){
  const a=queue[i]
  for(const step of steps){
   const b=a+step
   if(!free[b]||via[b]!==-1)continue
   if(Math.abs(step)!==n&&Math.abs(step)!==1){
    const row=Math.sign(step)*n
    if(!free[a+row]||!free[b-row])continue
   }
   via[b]=a;queue[end++]=b
  }
 }
 return via
}
export function planRoute(hero,list){
 const land=missionLand(hero),free=new Uint8Array(n*n)
 for(const p of land)free[key(p.x,p.z)]=1
 // Every Rune counts, including repeated designs and Runes beyond the ninth.
 // Build only the current target's path grid, not one full grid per placed Rune.
 for(const s of list){
  s.cell=cellAt(s,free,s.radius??2.85)
 }
 let last=-1,target=null,line=[],via
 function path(p,s){
  if(!(s.cell>=0))return []
  const k=key(p.x,p.z)
  if(last===k&&s===target)return line
  if(target!==s)via=parents(s.cell,free)
  target=s;last=k;line=[]
  let i=free[k]?k:cellAt(p,free,3)
  if(i<0||via[i]<0)return line
  let prev=0
  while(via[i]!==i){
   const step=via[i]-i
   if(step!==prev)line.push(point(i))
   prev=step;i=via[i]
  }
  line.push(point(i))
  return line
 }
 return {path}
}
