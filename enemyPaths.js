import {nearby,insideIsland,coverRevision,radius} from './arena.js'

// Each size shares one reverse search from the hero. Fill the grid lazily,
// stopping once the current pursuer can reach an explored cell.
function navigation(clearance,ring){
 const mid=Math.ceil(2*(radius+10)),n=2*mid+1
 const walk=new Int8Array(n*n),parent=new Int32Array(n*n),queue=new Int32Array(n*n)
 const offsets=[1,-1,n,-n,n+1,n-1,-n+1,-n-1]
 const key=(x,z)=>(Math.round(2*z)+mid)*n+Math.round(2*x)+mid
 const X=i=>(i%n-mid)*.5,Z=i=>(Math.floor(i/n)-mid)*.5
 let head=0,end=0,goal=0,refresh=0
 function clear(i){
  if(walk[i])return walk[i]>0
  const x=X(i),z=Z(i)
  walk[i]=-1
  if(ring&&(x-ring.x)**2+(z-ring.z)**2>(ring.r-clearance)**2)return false
  if(x*x+z*z>(radius-10)**2&&!insideIsland(x,z,clearance+.06))return false
  for(const b of nearby(x,z))if((x-b.x)**2+(z-b.z)**2<(b.r+clearance)**2)return false
  walk[i]=1
  return true
 }
 function cell(a){
  const start=key(a.x,a.z)
  if(clear(start))return start
  let best=0,d=2.26
  for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
   const i=start+j*n+k,q=(X(i)-a.x)**2+(Z(i)-a.z)**2
   if(q<d&&clear(i)){best=i;d=q}
  }
  return best
 }
 return function waypoint(e,g){
  if(!goal||g.time>=refresh){
   const target=cell(g.hero)
   if(!target)return false
   if(target!==goal){
    parent.fill(0)
    goal=queue[0]=target;parent[goal]=goal;head=0;end=1
   }
   refresh=g.time+.32
  }
  let i=cell(e)
  if(!i||i===goal){e.followPath=false;return false}
  // Once past the entire obstacle cluster, return to direct steering.
  if(!(g.time<e.sightAt)){
   e.sightAt=g.time+.25
   const dx=g.hero.x-e.x,dz=g.hero.z-e.z,steps=Math.ceil(3*Math.max(Math.abs(dx),Math.abs(dz)))
   let open=true
   for(let j=1;j<=steps;j++){
    if(!clear(key(e.x+dx*j/steps,e.z+dz*j/steps))){open=false;break}
   }
   if(open){e.followPath=false;return false}
  }
  while(!parent[i]&&head<end){
   const a=queue[head++]
   for(let j=0;j<8;j++){
    const step=offsets[j],b=a+step
    if(parent[b]||!clear(b))continue
    if(j>=4){
     const dz=step>0?n:-n
     if(!clear(a+dz)||!clear(b-dz))continue
    }
    parent[b]=a;queue[end++]=b
   }
  }
  if(!parent[i])return false
  // Aim a few cells ahead on straight runs. Never cut a corner of a wall.
  const step=parent[i]-i
  i=parent[i]
  for(let j=1;j<4&&parent[i]-i===step;j++)i=parent[i]
  e.pathX=X(i);e.pathZ=Z(i)
  return true
 }
}
export function pursuit(g){
 let small,large,arena,revision=-1
 return function detour(e,dt){
  if(revision!==coverRevision){
   revision=coverRevision
   small=large=null
  }
  const ring=g.ring?.boss===e?g.ring:null
  if(e.r>.6&&arena!==ring){arena=ring;large=null}
  const path=e.r>.6?(large??=navigation(1.16,ring)):(small??=navigation(.61,null))
  if(e.pathAt<=g.time||e.pathMap!==path||(e.pathX-e.x)**2+(e.pathZ-e.z)**2<.04){
   if(!path(e,g))return false
   e.pathMap=path
   e.pathAt=g.time+Math.min(.18,.56/e.speed)
  }
  const dx=e.pathX-e.x,dz=e.pathZ-e.z,d=Math.hypot(dx,dz)
  if(d<.001)return false
  const w=Math.min(1,e.speed*dt/d)
  e.x+=dx*w;e.z+=dz*w;e.yaw=Math.atan2(dx,dz)
  return true
 }
}
