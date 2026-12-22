// Rest-space weights for the uploaded Y-up creature. CPU skinning keeps all
// three renderers, the reflected pass and the shadow pass on the same pose.
import * as T from './assets/three.module.min.js'
const ease=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x))
export function rigBoss(m){
 const bones=[]
 function joint(name,parent,x,y,z){
  const b=new T.Bone()
  b.name=name;b.position.set(x,y,z)
  if(parent>=0)bones[parent].add(b)
  bones.push(b)
 }
 joint('body',-1,0,0,0)
 joint('neck',0,0,.7,.44)
 joint('jaw',1,0,-.19,.39)
 joint('tail_01',0,0,.57,-1)
 joint('tail_02',3,0,-.09,-.49)
 joint('tail_03',4,0,-.17,-.43)
 for(const s of [-1,1]){
  const side=s<0?'L':'R'
  joint('fore_'+side,0,s*.53,.58,.04)
  joint('hind_'+side,0,s*.35,.55,-.86)
  joint('claw_'+side,0,s*.60,.59,.27)
  joint('wrist_'+side,bones.length-1,s*.145,-.20,.46)
 }
 bones[0].updateMatrixWorld(true)
 const skeleton=new T.Skeleton(bones)
 const {p}=m.creep
 const ids=new Uint8Array(p.length),weights=new Float32Array(p.length)
 for(let j=0;j<p.length;j+=3){
  const x=Math.abs(p[j]),y=p[j+1],z=p[j+2],side=p[j]<0?6:10
  let a=0,b=0,w=0,v=0
  if(z<-.64){
   const leg=ease((x-.14)/.16)*ease((.76-y)/.39)*ease((z+1.52)/.19)
   a=side+1;w=leg
   const d=(-z-1.02)/.45
   b=3;v=(1-w)*ease(d)
   if(d>1&&x<.27){
    a=d>2?4:3;b=a+1;v=ease(d-(a-2));w=1-v
   }
  }else if(x>.375&&z>-.28){
   const front=ease((x-.375)/.17)*ease((.88-y)/.33)*ease((z+.28)/.38)
   const claw=ease((z-.36)/.32)*ease((x-.30)/.085)*ease((y-.09)/.20+(z-.63)*3.8)
   a=side;b=side+2;w=front*(1-claw);v=claw
   if(z>.73){a=side+2;b=a+1;v=ease((z-.73)/.23);w=1-v}
  }else if(z>.4){
   a=1;b=2;const head=ease((z-.4)/.41)
   v=head*ease((.54-y)/.13)*ease((z-.79)/.21);w=head-v
  }
  ids[j+1]=a;ids[j+2]=b;weights[j]=1-w-v;weights[j+1]=w;weights[j+2]=v
 }
 m.bossRig={bones,skeleton,ids,weights}
 m.body.scale.setScalar(.83)
}
export function animateBoss(m,a,t,run,charge){
 const {bones:B,skeleton,ids,weights}=m.bossRig
 const {sin,cos}=Math
 const rage=a.enraged?1:0,breath=sin(t*2.65),step=a.step*.89
 const slam=Math.sin(Math.PI*Math.max(0,a.kick||0))
 const prep=charge+ease(a.kick||0)*(1-slam)
 const bob=.016*breath+.034*run*Math.abs(sin(step))-.083*prep
 B[0].position.set(.023*run*sin(step),bob,.22*slam-.064*prep)
 B[0].rotation.set(.035*run*cos(2*step)+.063*prep-.046*slam,0,.03*run*sin(step))
 B[1].rotation.set(.038*breath-.21*prep+.22*slam,.071*sin(t*1.9),0)
 B[2].rotation.x=.08+.08*breath+.37*prep+.18*slam
 for(let i=3;i<=5;i++){
  B[i].rotation.y=(.14+.065*rage+.085*run)*sin(t*2.73-(i-3)*.78)+.048*run*sin(step-i)
  B[i].rotation.x=.056+.041*sin(t*3.1-i*.73)+.12*prep
 }
 for(const s of [-1,1]){
  const k=s<0?6:10
  for(let j=0;j<2;j++){
   const h=s*(j?-1:1)
   B[k+j].rotation.x=-h*.31*run*cos(step)
   B[k+j].position.y=(j?.55:.58)-bob+.112*run*Math.max(0,h*sin(step))
  }
  B[k+2].rotation.set(-.085-.062*breath-.38*prep+.145*slam,.065*s*run*sin(step)+s*(.32*prep-.25*slam),0)
  B[k+3].rotation.y=s*(.14*prep-.4*slam+.04*sin(t*3))
 }
 B[0].updateMatrixWorld(true);skeleton.update()
 const {p,n}=m.creep,M=skeleton.boneMatrices
 const {position,normal}=m.mesh.geometry.attributes,P=position.array,D=normal.array
 for(let j=0;j<p.length;j+=3){
  for(let d=0;d<3;d++){
   let pos=0,nor=0
   for(let l=j;l<j+3;l++){
    const w=weights[l];if(!w)continue
    const k=16*ids[l]+d
    pos+=w*(p[j]*M[k]+p[j+1]*M[k+4]+p[j+2]*M[k+8]+M[k+12])
    nor+=w*(n[j]*M[k]+n[j+1]*M[k+4]+n[j+2]*M[k+8])
   }
   P[j+d]=d===1?Math.max(0,pos):pos;D[j+d]=nor
  }
 }
 m.body.position.y=0
 m.mesh.material.emissive.setRGB(1,.19,.04).multiplyScalar(Math.max(0,a.flash)*8+charge*.26+.093*rage)
 position.needsUpdate=normal.needsUpdate=true
}
