export const bossNames={boss:'Chúa tinh thể',dragon:'Rồng bay',worm:'Con sâu'}
export const rotation=['boss','dragon','worm']
const smooth=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x))
export function poseVariant(m,a,t,run,charge){
 const {body,mesh,creep:{p,n,id}}=m
 const {position,normal}=mesh.geometry.attributes,P=position.array,N=normal.array
 const {sin,cos,abs}=Math
 const strike=sin(Math.PI*(a.kick||0)),rage=a.enraged?1:0
 body.position.set(0,0,0)
 if(id==='dragon'){
  const beat=t*(5.4+rage*.8),flap=.44*sin(beat)+.19*charge-.24*strike
  body.position.set(0,.39+.085*cos(beat)-.18*strike,.29*strike)
  body.rotation.x=.08*run-.18*charge+.26*strike
  for(let i=0;i<p.length;i+=3){
   const x=p[i],y=p[i+1],z=p[i+2],side=Math.sign(x)
   const w=smooth((abs(x)-.21)/.25)*smooth((y-.30)/.25)
   const angle=side*w*(flap-.15*sin(beat+1.2)*abs(x)),s=sin(angle),c=cos(angle)
   const tail=smooth((-z-.31)/.85),u=x-side*.24,v=y-.79
   P[i]=x+u*(c-1)-v*s+.15*tail*sin(t*3+z*4)
   P[i+1]=y+u*s+v*(c-1)+tail*(.14+.08*cos(t*3+z*4))
   P[i+2]=z
   N[i]=n[i]*c-n[i+1]*s;N[i+1]=n[i]*s+n[i+1]*c;N[i+2]=n[i+2]
  }
 }else{
  const beat=t*(3.2+rage*.65)
  for(let i=0;i<p.length;i+=3){
   const x=p[i],y=p[i+1],z=p[i+2],bend=smooth((y-.06)/1.36)
   const angle=bend*(.09*sin(beat-y*1.6)-.24*charge+.52*strike),s=sin(angle),c=cos(angle)
   const flex=.045*sin(beat*2-y*8)*(1-bend)
   P[i]=x*(1+flex)+bend*.105*sin(beat-y*1.4)
   P[i+1]=Math.max(0,(y*c-z*s)*(1-.095*charge+.03*run*sin(beat*2)))
   P[i+2]=z*c+y*s+flex
   N[i]=n[i];N[i+1]=n[i+1]*c-n[i+2]*s;N[i+2]=n[i+1]*s+n[i+2]*c
  }
 }
 mesh.material.emissive.setRGB(1,.22,.04).multiplyScalar(Math.max(0,a.flash)*8+.22*charge+.08*rage)
 position.needsUpdate=normal.needsUpdate=true
}
