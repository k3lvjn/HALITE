// Z-up spring guide. Advance on simulation ticks, independent of draw calls.
const sat=x=>Math.max(0,Math.min(1,x)),ease=x=>sat(x)**2*(3-2*sat(x))
const {sin,cos}=Math
export function advanceCape(m,t,clip=''){
 const c=m.drape??={time:-1,p:new Float64Array(85),v:new Float64Array(85)}
 const dt=t-c.time,s=m.motion
 if(!dt&&clip===c.clip)return
 const reset=c.time<0||dt<0||dt>.23||clip!==c.clip
 const run=s?sat(s.speed/6.65):clip.includes('Jog')?.81:clip.includes('Walk')?.35:0
 const duck=s?Math.max(s.crouch,s.slide):0,turn=s?Math.tanh(.17*s.turn):0
 const dash=c.dash=s?ease(s.dashAge/.112)*(1-ease((s.dashAge-.195)/.19)):0
 const drag=run*(1-.52*sat(-(s?.localZ||0))),rate=2.55+4.8*drag
 c.phase=reset?t*rate:c.phase+dt*rate;c.time=t;c.clip=clip
 const bone=m.byName.spine_05
 const e=(c.mat??=bone.matrixWorld.clone()).multiplyMatrices(bone.matrixWorld,m.skeleton.boneInverses[m.nodes.indexOf(bone)+1]).elements
 const X=e[4]*.245+e[8]*1.41+e[12]
 let y=e[5]*.245+e[9]*1.41+e[13],z=e[6]*.245+e[10]*1.41+e[14]
 const twist=Math.atan2(e[1],e[0]),pitch=Math.atan2(-e[9],e[10]),bank=Math.asin(Math.max(-1,Math.min(1,e[2])))
 const back=Math.min(.98,Math.max(.235+.49*drag+.42*duck+.12*Math.abs(turn),.17+pitch*.77))
 const sweep=.21*turn-.17*(s?.localX||0)*drag
 const count=reset?1:Math.ceil(dt*180),h=reset?0:dt/count
 const {p,v}=c
 for(let i=0;i<=16;i++){
  const u=i/16,free=ease(u*1.9)
  const wave=sin(c.phase-u*5.9)+.37*sin(c.phase*1.43-u*8+.75)
  const tilt=.31*dash+back+(1-free)*(.22+pitch-back)+(.023+.099*drag)*wave*u
  if(i){y+=.07246*sin(tilt);z-=.07246*cos(tilt)}
  const target=[X*(1-.75*free)+sweep*u*u+(.016+.033*drag)*u*sin(c.phase*.83-u*4.6),
   y+.05*duck*free,z,twist*(1-.9*free)-sweep*u+.056*u*wave,
   bank*(1-.88*free)+(.04+.09*drag)*u*sin(c.phase-u*6.7)+.14*turn*u]
  const omega=1/(.013+.084*u),decay=Math.exp(-1.48*omega*h)
  for(let j=0;j<5;j++){
   const k=i*5+j
   if(reset){p[k]=target[j];v[k]=0;continue}
   for(let n=0;n<count;n++){
    v[k]=(v[k]+(target[j]-p[k])*omega*omega*h)*decay
    p[k]+=v[k]*h
   }
  }
 }
}
export function drape(m,c,death){
 const {p,normal,cape,clothVertices}=m.src
 const {position,normal:N}=m.mesh.geometry.attributes,P=position.array,D=N.array
 const R=c.p,ground=.022-m.body.position.y,weight=1-ease(death/.4)
 for(const i of clothVertices){
  const j=3*i,d=1.41-p[j+2],r=sat(d/1.13)*16,k=Math.min(15,r|0)*5,f=r-k/5,b=1-f
  const w=weight*cape[i],a=1-w,x=p[j],y=p[j+1]-(.245+.23*d)
  const yaw=R[k+3]*b+R[k+8]*f,roll=R[k+4]*b+R[k+9]*f
  const ca=cos(yaw),sa=sin(yaw),cr=cos(roll),sr=sin(roll)
  const lo=Math.max(0,k-5),hi=Math.min(80,k+5)
  const air=c.dash*ease(r/7)
  const bend=Math.atan2(R[hi+1]-R[lo+1],R[lo+2]-R[hi+2])*(1-air)+1.287*air-.226
  const cp=cos(bend),sp=sin(bend)
  const depth=R[k+1]*b+R[k+6]*f,alt=R[k+2]*b+R[k+7]*f
  P[j]=a*P[j]+w*(R[k]*b+R[k+5]*f+ca*cr*x-sa*cp*y)
  P[j+1]=a*P[j+1]+w*(depth+air*(.96*d+.06+R[1]-depth)+sa*cr*x+ca*cp*y)
  const z=a*P[j+2]+w*(alt+air*(R[2]-.28*d-alt)+sr*x+cr*sp*y)
  const h=z-ground
  P[j+2]=h<.07?ground+.07*Math.exp(h/.07-1):z
  const u=normal[j],v=normal[j+1],l=normal[j+2]
  const right=cr*u-sr*(sp*v+cp*l),back=cp*v-sp*l
  D[j]=a*D[j]+w*(ca*right-sa*back)
  D[j+1]=a*D[j+1]+w*(sa*right+ca*back)
  D[j+2]=a*D[j+2]+w*(sr*u+cr*(sp*v+cp*l))
 }
}
