// Elemental projectiles are baked once, in local coordinates with the hit point at (0,0).
const elements={
 fire:[2.72,.53,'#ff4415','#ffb228'],
 ice:[2.68,.49,'#168aff','#68faff'],
 bolt:[3.04,.51,'#7536ff','#c5aaff'],
 venom:[2.51,.48,'#21c378','#c5ff43'],
 gem:[2.82,.52,'#ed218d','#ff96e1']
}
function elementalFrame(c,id,L,H,t,edge,light){
 const pulse=Math.sin(t),white='#fffef3'
 const grad=(x,a,b,d)=>{
  const g=c.createLinearGradient(x,0,8,0)
  g.addColorStop(0,a);g.addColorStop(.68,b);g.addColorStop(1,d)
  return g
 }
 function shape(fill,...xy){
  c.beginPath()
  for(let j=0;j<xy.length;j+=2)c.lineTo(xy[j],xy[j+1])
  c.closePath();c.fillStyle=fill;c.fill()
 }
 function halo(x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color+'ef');g.addColorStop(.45,color+'69');g.addColorStop(1,color+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function crystal(x,y,w,h){
  shape(edge,x-w,y,x,y-h,x+w,y,x,y+h)
  shape(light,x-w,y,x,y-h,x+w,y)
  shape(white,x-w*.54,y,x,y-h*.82,x+w,y,x,y+h*.28)
 }
 const tail=grad(-L,edge+'00',edge+'bc',light)
 const hot=grad(-L,light+'00',light,white)
 ribbons(c,id,L,H,t,edge,light,false)
 c.lineJoin='round'
 c.shadowColor=edge;c.shadowBlur=9
 shape(tail,-L,0,-6,-7,9,0,-6,7)
 c.shadowBlur=0
 halo(-3,0,H*.69,edge)
 // Taper the luminous shaft into a broad, curved leading edge.
 if(id==='fire'||id==='venom'){
  c.beginPath();c.moveTo(-L,0)
  c.bezierCurveTo(-L*.63,-2,-L*.28,-13,0,-8)
  c.quadraticCurveTo(24,0,0,8)
  c.bezierCurveTo(-L*.28,13,-L*.63,2,-L,0)
  c.fillStyle=tail;c.fill()
 }
 if(id!=="bolt")shape(hot,-L*.94,0,-25,-4,10,0,-25,4)
 if(id==='fire'){
  // Unequal flame tongues curl back toward the trail.
  for(const side of [-1,1]){
   c.save();c.scale(1,side)
   const flutter=5*Math.sin(t+side)
   c.beginPath();c.moveTo(11,0)
   c.bezierCurveTo(3,24,-36,5,-74,21+flutter)
   c.quadraticCurveTo(-61,12,-51,8)
   c.quadraticCurveTo(-68,2,-L*.91,11+flutter)
   c.lineTo(-42,0);c.fillStyle=tail;c.fill()
   shape(hot,-74,12+flutter,-14,1,9,0,-8,8)
   c.restore()
  }
  shape(hot,-L,0,-24,-5,-34,-9,2,-6,12,0,2,6,-48,3)
  shape(white,-37,0,-4,-4,10,0,-5,4)
 }else if(id==='ice'){
  for(const s of [-1,1]){
   shape(tail,-L*.87,s*13,-17,s*3,-5,s*7,-32,s*10)
   shape(light,-51,s*14,-22,s*5,-9,s*6)
   shape(white,-32,s*10,-20,s*6,-11,s*6)
  }
  shape(hot,-L,0,-9,-4,14,0,-9,4)
  crystal(-13,0,34,9)
  for(const s of [-1,1])crystal(-57+7*s,s*(15+2*pulse),14,3)
 }else if(id==='bolt'){
  function arc(y,width,color){
   c.beginPath();c.moveTo(-L,0)
   for(let j=1;j<=12;j++){
    const f=j/12
    c.lineTo(-L*(1-f),Math.sin(f*Math.PI)*(y+Math.sin(j*13.81+t*2)*6+Math.cos(j*3.7-t)*4))
   }
   c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  c.shadowColor=edge;c.shadowBlur=8
  arc(0,7,tail)
  c.shadowBlur=0;arc(0,2.7,hot)
  shape(light,-31,4,-4,-12,-9,-3,15,-3,-13,12,-8,4)
  shape(white,-24,2,-6,-8,-10,-1,13,-2,-10,8,-5,2)
 }else if(id==='venom'){
  c.beginPath();c.moveTo(-L,0)
  c.bezierCurveTo(-27,-3,-31,-12,0,-10)
  c.bezierCurveTo(15,-9,15,9,0,10)
  c.bezierCurveTo(-31,12,-27,3,-L,0)
  c.fillStyle=hot;c.fill()
  c.beginPath();c.ellipse(-2,0,10,9,0,0,Math.PI*2)
  c.fillStyle=edge;c.fill();c.lineWidth=2;c.strokeStyle=light;c.stroke()
  halo(-4,0,10,light);crystal(-1,0,7,5)
  c.beginPath();c.arc(1,-1,5,-1.8,-.27);c.strokeStyle=white;c.stroke()
 }else{
  for(const s of [-1,1]){
   shape(tail,-L,s*11,-24,s*6,4,0,-29,s*10)
   crystal(-39,s*(14+3*pulse),12,5)
   crystal(-91+27*s,s*(19-6*pulse),7,4)
  }
  shape(hot,-L,0,-18,-3,0,0,-18,3)
  crystal(-4,0,20,11)
  shape(white,-5,-17-pulse,-3,-2,9,0,-3,2,-5,17+pulse,-7,2,-18,0,-7,-2)
 }
 ribbons(c,id,L,H,t,edge,light,true)
 for(let j=0;j<6;j++){
  const f=(j*.618+t/(2*Math.PI))%1,x=-L*(.15+.8*f),y=(j%2?1:-1)*(6+f*(9+6*Math.sin(j*3.7)))
  c.globalAlpha=Math.sin(Math.PI*f)*.88
  if(id==='venom'){
   c.beginPath();c.arc(x,y,1.5+f*2.3,0,Math.PI*2)
   c.strokeStyle=light;c.lineWidth=1.4;c.stroke()
  }else shape(j%3?light:white,x-6,y,x,y-1.4,x+3,y,x,y+1.4)
 }
}
// Each affinity has a different silhouette. Curves taper at both ends and
// move at integer multiples of the loop frequency for a seamless wrap.
function ribbons(c,id,L,H,t,edge,light,front){
 const {sin,cos,PI}=Math
 const g=c.createLinearGradient(-L,0,0,0)
 g.addColorStop(0,edge+'00');g.addColorStop(.26,edge);g.addColorStop(.72,light);g.addColorStop(1,'#fff')
 c.save()
 c.shadowColor=edge;c.shadowBlur=front?4:7
 function blade(start,end,thick,curve,color=g,alpha=1,n=32){
  const bottom=[]
  c.beginPath()
  for(let j=0;j<=n;j++){
   const f=j/n,x=start+(end-start)*f
   const [y,w,dx=0]=curve(f,x)
   const half=thick*w*Math.sin(PI*f)**.74
   const px=-x*L+dx
   if(start===end){
    const a=f*PI
    c.lineTo(px-half*sin(a),y-half*cos(a));bottom.push([px+half*sin(a),y+half*cos(a)])
   }else{c.lineTo(px,y-half);bottom.push([px,y+half])}
  }
  for(const p of bottom.reverse())c.lineTo(...p)
  c.fillStyle=color;c.globalAlpha=alpha;c.fill()
 }
 if(id==='fire'){
  for(let j=front?1:0;j<5;j+=2){
   const s=j%2?-1:1,a=t+j*2.3
   blade(.012+j*.033,.95-.092*j+.04*sin(a),j<2?7:4,(f,x)=>{
    const bend=sin(9*x+a)+.46*sin(19*x-t+j)
    return [s*(5+12*sin(f*PI)+7*bend)*Math.min(1,x*8),.83+.38*cos(12*x+a),9*sin(13*x-t)]
   },j===3?'#fff5a5':g,j===3?.9:.85)
  }
 }else if(id==='ice'){
  if(!front){
   blade(.02,.94,9,(f,x)=>[sin(x*7+t)*4,1.28-f*.94],g,.8)
  }else{
   blade(.03,.84,2.8,(f,x)=>[13*sin(8*x-t)*sin(f*PI),1-f*.68], '#dcffff')
   for(let j=0;j<5;j++){
    const f=(j*.381+t/(2*PI))%1,s=j%2?1:-1
    const x=.18+f*.67,y=s*(8+f*18+3*sin(t+j))
    blade(x,x+.08+.05*sin(j*5),3,u=>[y+s*10*u,1.4-u],j%2?light:'#fff',sin(f*PI),4)
   }
  }
 }else if(id==='bolt'){
  for(let j=0;j<2;j++){
   const s=front?1:-.75
   blade(.05+j*.25,.97-j*.22,front?3:2,(f,x)=>{
    const wave=sin(f*12.4+t+j+(front?0:1.45))*14+cos(f*31.5-2*t)*9
    return [s*(wave+5+j*6),.94+.58*cos(21*f+t),sin(f*33+t)*13]
   },j?light:g,j?.63:1,j?6:11)
  }
 }else if(id==='venom'){
  for(let j=0;j<5;j++){
   const u=(j*.2+t/(2*PI))%1,x=.16+.8*u*u
   const r=(8+21*sin(u*PI))*(1-.24*u)
   blade(x,x,front?1.65:1,(f)=>{
    const a=PI*(f+(front?0:1))
    return [r*cos(a),.85+.42*sin(a),r*(.32*sin(a)+.28*cos(a))]
   },front?'#bbff65':edge,sin(PI*u)**.65)
  }
 }else{
  const a=front?t:t+2.6
  blade(.02,.99,front?6:4,(f,x)=>[
   (sin(8*x+a)*17+cos(17*x-t)*6)*sin(PI*f)**.55,
   .8+.59*cos(16*x+a),12*sin(14*x+a)],g,.94)
  blade(.23,.76,2.8,(f,x)=>[20*sin(8*x+a)+5,1-f],light,.83)
 }
 c.restore()
}


export function bakeElements(cached,unit,frames){
 for(const [id,[length,pad,edge,light]] of Object.entries(elements)){
  const head=Math.ceil(length*unit),h=Math.ceil(pad*unit)
  const atlas=document.createElement('canvas')
  atlas.width=head+h;atlas.height=2*h*frames
  const c=atlas.getContext('2d')
  for(let i=0;i<frames;i++){
   c.save();c.translate(head,(2*i+1)*h)
   c.beginPath();c.rect(-head,-h,head+h,2*h);c.clip()
   elementalFrame(c,id,head,h,2*Math.PI*i/frames,edge,light)
   c.restore()
  }
  cached[id]={atlas,head,h}
 }
}

