// Procedural flipbooks, in projectile-local pixels. The muzzle is to the left.
// Each style has an ink, a luminous edge and a hot inner colour.
const styles={
 normal:['lance','#392037','#f18b24','#ffe47e'],
 fire:['flame','#520f33','#ff3520','#ffb232'],
 ice:['shard','#112b85','#2685ff','#85ffff'],
 bolt:['arc','#231245','#7651ff','#a6deff'],
 venom:['coil','#062a35','#0ea983','#c1ff44'],
 gem:['star','#320d4f','#ed3085','#ff9ce7'],
 magma:['shard','#540c27','#ff3e10','#ffcb40'],
 storm:['arc','#0d2a63','#1289ff','#b0ffff'],
 blight:['coil','#073654','#19c69a','#8dffff'],
 glacier:['star','#352284','#3e96ff','#b2ffff'],
 shock:['arc','#113d42','#00c499','#efff59'],
 spore:['coil','#331047','#ac41ff','#dcff83'],
 plasma:['arc','#55103e','#ff4125','#ffce56'],
 frost:['flame','#230d75','#3c79ff','#ff8d58'],
 prism:['star','#1c105b','#865aff','#ff8fd7'],
 toxic:['flame','#243326','#8bdf22','#ff9533']
}
const {sin,cos,PI}=Math,tau=2*PI
const white='#fffef3'
function gradient(c,x,y,u,v,...colors){
 const g=c.createLinearGradient(x,y,u,v)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
 return g
}
function halo(c,x,y,w,h,color){
 c.save();c.translate(x,y);c.scale(w,h)
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,color+'ef');g.addColorStop(.28,color+'80');g.addColorStop(1,color+'00')
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function fill(c,color,path){
 c.fillStyle=color;c.fill(new Path2D(path))
}
function poly(c,color,...p){
 c.fillStyle=color;c.beginPath();c.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
 c.closePath();c.fill()
}
function glint(c,x,y,w,h,angle,color){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h)
 fill(c,color,'M-1 0C-.08 -.04 -.07 -.05 0 -1C.07 -.05 .08 -.04 1 0C.08 .04 .07 .05 0 1C-.07 .05 -.08 .04 -1 0')
 c.restore()
}
// Taper both ends of a drifting ribbon. A fixed phase per strand keeps the
// silhouette continuous between frames, including when the loop wraps.
function silk(c,paint,tip,len,width,amp,phase,turns,drift=0){
 c.beginPath()
 for(const side of [1,-1]){
  for(let j=0;j<=36;j++){
   const t=side===1?j/36:1-j/36
   const bend=sin(t*turns+phase)*amp*Math.min(t*4,1)*(1-.52*t)+drift*t
   const d=width*Math.pow(1-t,.9)*Math.min(1,t*9)*(.78+.22*cos(t*10+phase))
   c.lineTo(tip-len*t,bend+d*side)
  }
 }
 c.closePath();c.fillStyle=paint;c.fill()
}
function flight(c,style,a){
 const [type,ink,rim,hot]=style
 const tail=gradient(c,-236,0,0,0,ink+'00',ink+'ad',ink,rim)
 const edge=gradient(c,-220,0,0,0,rim+'00',rim+'bb',rim,hot)
 const flame=gradient(c,-143,0,8,0,rim+'00',rim,hot,white)
 const flare=gradient(c,-114,0,10,0,hot+'00',hot,white)
 halo(c,-90,0,154,31,rim)
 halo(c,-6,0,61,45,rim)
 if(type==='lance'){
  silk(c,tail,8,241,14,5,a,9)
  for(const s of [-1,1]){
   c.save();c.scale(1,s)
   silk(c,edge,-11,197,3,8,PI+a,10,12)
   fill(c,edge,'M25 0Q-12 -6 -56 -19L-39 -8L-129 -4L-14 -3Z')
   fill(c,hot,'M21 0L-34 -11L-19 -5L-68 -3Z')
   c.restore()
  }
  fill(c,flare,'M-134 0L-27 -4L-33 -8L25 0L-32 8L-22 4Z')
  glint(c,-12,0,52,23,-.14,white)
 }else if(type==='flame'){
  silk(c,tail,5,242,22,13,a,8)
  silk(c,ink+'d9',3,172,12,19,a+2,9,-22)
  for(let j=0;j<6;j++){
   const phase=a+j*2.4,sgn=j%2?1:-1
   silk(c,j<3?edge:flame,9,210-j*22,12-j*.9,19-j*1.65,phase,8,sgn*(20-j*1.9))
  }
  fill(c,tail,'M1 -5Q-65 -52 -124 -24Q-93 -27 -82 -20Q-117 -31 -175 -5Q-117 -21 -66 -10L-94 -23Q-37 -15 1 -5')
  fill(c,edge,'M-5 6Q-100 39 -132 6Q-96 48 -48 24L-62 33Q-11 25 -5 6')
  fill(c,hot,'M-84 -16Q-32 -1 -49 -25Q-18 -9 -26 -20Q8 -13 17 0Q9 25 -51 18L-28 9Q-55 10 -87 0L-41 2Z')
  fill(c,white,'M-61 2Q-12 0 -36 -14L-8 -5L-16 -13Q14 -9 17 0Q6 17 -26 15L-18 7Q-33 9 -61 2')
  silk(c,flare,5,132,6,6,a,9)
 }else if(type==='shard'){
  fill(c,tail,'M-235 0L-75 -8L-89 -17L22 0L-80 17L-63 7Z')
  for(const s of [-1,1]){
   c.save();c.scale(1,s)
   const x=-66+9*sin(a+s)
   poly(c,edge,x,-6,x-21,-23,-11,-9,22,0)
   poly(c,hot,x-17,-21,x+8,-10,-17,-8)
   poly(c,flame,-168,0,-29,-13,28,0)
   poly(c,white,-58,-5,-29,-13,28,0,-27,-7)
   silk(c,edge,-15,187,2,7,a*s,8,20)
   c.restore()
  }
  fill(c,white,'M-164 0L-24 -5L28 0L-24 4Z')
  glint(c,-26,0,35,25,.24,white)
 }else if(type==='arc'){
  silk(c,tail,5,235,16,6,a,9)
  for(let j=0;j<3;j++){
   const points=[]
   for(let i=0;i<=10;i++){
    const x=13-i*24/(1+.32*j)+(i%2?9:0)
    const y=(sin(i*9+a+j*2)*11+sin(i*4.6+a)*5+(j-1)*14)*Math.min(1,i*.6)
    points.push([x,y])
   }
   for(const [w,color] of [[5,edge],[1.7,j===1?white:hot]]){
    for(let i=0;i<10;i++){
     const [x,y]=points[i],[u,v]=points[i+1],r=w*(1-i/10)
     poly(c,color,x,y-r,x,y+r,u-2,v+r*.52,u,v-r)
    }
   }
  }
  fill(c,hot,'M-90 6L-18 -17L-25 -6L27 -1L-34 18L-22 6Z')
  fill(c,white,'M-70 4L-10 -12L-15 -4L26 -1L-29 11L-16 3Z')
 }else if(type==='coil'){
  silk(c,tail,11,242,18,9,a,13)
  for(let j=0;j<2;j++){
   silk(c,edge,8,236,10,16,a+j*PI,13)
   silk(c,hot+'bc',1,178,1.9,17,a+j*PI,10)
  }
  fill(c,ink,'M-48 0Q-22 -29 5 -16Q27 -4 12 12Q-5 26 -48 0')
  halo(c,-3,0,31,27,hot)
  fill(c,ink,'M-17 0Q-5 -23 12 0Q-5 22 -17 0')
  for(let i=0;i<4;i++){
   const x=-42-i*39,y=(i%2?1:-1)*(18+6*cos(a+i))
   c.beginPath();c.arc(x,y,2+i%3,0,tau)
   c.strokeStyle=hot;c.lineWidth=1.3;c.stroke()
  }
  glint(c,-3,0,30,23,.35,white)
  silk(c,flare,-1,132,5,7,a+1,9)
 }else{
  silk(c,tail,8,241,17,9,a,8)
  for(let j=0;j<3;j++)silk(c,j===0?flame:edge,7,218,5,20,a+tau*j/3,9)
  fill(c,rim,'M-81 0L-15 -19L9 -11L26 0L9 11L-15 19Z')
  fill(c,hot,'M-65 0L-15 -19L-8 3L9 -11L26 0L-15 19L-24 5Z')
  fill(c,white,'M-71 0L-13 -7L26 0L-14 9Z')
  glint(c,-8,0,48,34+4*sin(a),-.16,white)
 }
 halo(c,0,0,23,9,hot)
 glint(c,3,0,29,8+3*sin(a),0,white)
 for(let i=0;i<17;i++){
  const t=(i*.618+a/tau)%1,x=-24-202*t,y=sin(i*43.8)*(14+19*t)+cos(11*t+i)*6
  const w=(1-t)*(.6+1.9*(.5+.5*cos(37*i)))
  const length=type==='shard'||type==='lance'?w*9:w*4
  poly(c,i%2?hot:rim,x,y,x-length*.25,y-w,x-length,y*1.18,x-length*.27,y+w*.65)
  if(i%5===0)glint(c,x,y,w*5,w*3,.12,white)
 }
}

function strike(c,[type,ink,rim,hot],t){
 const open=1-(1-t)**4,fade=1-t
 const r=10+55*open,spike=type==='shard'||type==='star'
 const ring=type==='coil'||type==='flame'
 c.globalAlpha=1-t*t
 halo(c,0,0,r*1.27,r*1.12,rim)
 c.globalAlpha=fade**1.3
 halo(c,0,0,82,17,hot)
 // Fractured crescents move outward without leaving an opaque circle.
 for(let j=0;j<(ring?4:2);j++){
  c.save();c.rotate((j%2?PI:0)+.4+(ring?2:.6)*open+j*.33)
  c.scale(r*(1-.09*j),r*(1-.09*j))
  fill(c,ink+'d7','M-1 0Q-.8 -.88 .26 -.9Q-.63 -.72 -.77 -.16L-.81 -.3Z')
  fill(c,j%2?hot:rim,'M-1 .2Q-1 -.91 .36 -.93Q-.81 -.75 -1 .2')
  fill(c,white,'M-.93 -.28Q-.78 -.78 -.1 -.86Q-.72 -.73 -.93 -.28')
  c.restore()
 }
 for(let i=0;i<19;i++){
  const dir=2.4*i+.15,dist=(18+64*open)*(.64+.34*cos(i*14.67))
  const span=(spike?36:25)*fade*(1-.5*sin(i*18))
  const w=(i%3?1.8:spike?8:4)*fade
  c.save();c.rotate(dir)
  c.globalAlpha=Math.min(1,fade*1.8)
  const x=dist+(i%3?10:-3),u=x-span
  poly(c,ink,u,0,x-span*.44,-w*1.4,x,0,x-span*.5,w*1.6)
  poly(c,i%2?hot:rim,u,0,x-span*.4,-w,x,0,x-span*.62,w)
  poly(c,white,x-span*.72,0,x-span*.4,-w,x,0)
  if(type==='arc'&&i%4===0){
   poly(c,hot,0,0,x*.6,-12,x*.47,-6,x,0,x*.42,-3,x*.52,-8)
  }
  c.restore()
 }
 // Silhouette at contact: a fan of splinters, a rolling flame or a forked discharge.
 c.save()
 c.globalAlpha=fade**1.2
 if(spike){
  for(const j of [-2,-1,0,1,2]){
   c.save();c.rotate(j*.72+.12)
   const d=(j%2?62:85)*open,w=13*fade
   poly(c,ink,0,0,d*.32,-w*1.4,d,0,d*.4,w*1.4)
   poly(c,rim,0,0,d*.32,-w,d,0,d*.4,w)
   poly(c,hot,0,0,d*.32,-w,d,0)
   poly(c,white,0,0,d*.4,-w*.33,d,0)
   c.restore()
  }
 }else if(ring){
  c.rotate(open*1.8)
  for(let j=0;j<3;j++){
   c.rotate(tau/3);c.save();c.scale(r,r)
   fill(c,ink,'M0 0C.52 .2 1.36 -.25 .73 -1Q1.18 -.2 .37 -.41L.66 -.54Q.28 -.56 0 0')
   fill(c,rim,'M0 0Q.87 .13 .91 -.56Q.75 -.14 .26 -.29L.5 -.36Q.17 -.44 0 0')
   fill(c,hot,'M0 0Q.24 .05 .67 -.18Q.29 -.07 .23 -.22Z')
   c.restore()
  }
 }else if(type==='arc'){
  for(let j=0;j<4;j++){
   c.rotate(1.57);c.save();c.scale(r,r)
   fill(c,rim,'M0 0L.38 -.37L.41 -.18L.63 -.43L1.26 -.22L.7 -.25L.33 .05L.29 -.17Z')
   fill(c,white,'M0 0L.35 -.32L.39 -.1L.66 -.37L1.26 -.22L.65 -.32L.36 -.06L.33 -.26Z')
   c.restore()
  }
 }
 c.restore()
 const strength=Math.max(0,1-t*1.94)
 if(strength>0){
  c.globalAlpha=Math.sqrt(strength)
  const d=24+44*strength
  halo(c,0,0,d*.9,d*.86,hot)
  glint(c,0,0,d*.89,d*.67,.64,rim)
  glint(c,0,0,d*.45,d*.65,.62,hot)
  glint(c,0,0,d*1.28,d*.86,-.19,white)
  glint(c,0,0,d*.84,d*.68,-.19,white)
 }
}
export function makeSpellArt(id,hit){
 const style=styles[id]
 if(!style)return null
 const w=hit?192:320,h=hit?192:160
 const sheet=document.createElement('canvas')
 sheet.width=4*w;sheet.height=5*h
 const c=sheet.getContext('2d')
 for(let i=0;i<20;i++){
  c.save();c.translate(i%4*w,Math.floor(i/4)*h)
  c.beginPath();c.rect(0,0,w,h);c.clip()
  c.translate(hit?96:247,h/2)
  if(hit)strike(c,style,i/20)
  else flight(c,style,i*tau/20)
  c.restore()
 }
 return sheet
}

// Hide, shell and tooth colours. Keep these separate from the player's spell glow.
export const enemyStyles={
 hound:  {ink:'#111d36',body:'#205078',rim:'#45b5bd',tip:'#c1f2da'},
 spitter:{ink:'#3b1126',body:'#98344f',rim:'#eb7283',tip:'#c6efb0'},
 boss:   {ink:'#27192f',body:'#65405f',rim:'#bb899f',tip:'#91e1d4'},
 dragon: {ink:'#331420',body:'#922e19',rim:'#f36c21',tip:'#ffce68'},
 worm:   {ink:'#391320',body:'#883842',rim:'#da715c',tip:'#f5d49a'}
}
export function enemyStyle(a){
 return enemyStyles[a.variant||a.type]||enemyStyles.hound
}
function blob(c,color,x,y,w,h,angle=0){
 c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fillStyle=color;c.fill()
}
function creatureShot(c,id,a){
 const {ink,body,rim,tip}=enemyStyles[id]
 const fire=id==='dragon',spore=id==='spitter'
 // Uneven saliva, cinders and chips break away behind the projectile.
 const trail=gradient(c,-191,0,-4,0,ink+'00',ink+'88',body)
 silk(c,trail,-3,191,fire?26:14,9,a,8)
 for(let j=0;j<13;j++){
  const t=(j*.618+a/tau)%1,x=-34-151*t,y=sin(j*17.8)*(12+24*t)+8*cos(8*t+j)
  const r=(1-t)*(3+j%6)
  const tone=j%3===0?rim:j%3===1?body:ink
  if(spore||fire)blob(c,tone,x,y,r*(fire?1.9:1.2),r,.15*sin(j))
  else poly(c,tone,x,y,x-r*2,y-r,x-3*r,y+r*.6,x-.7*r,y+r)
 }
 if(spore){
  for(const d of [-1,1]){
   silk(c,ink,0,157,7,12,a+d,8,d*19)
   silk(c,rim,0,143,3,12,a+d,8,d*19)
  }
  fill(c,ink,'M-89 -9Q-49 -8 -29 -27C-12 -43 25 -39 31 -8C40 23 11 39 -19 30Q-49 16 -86 22L-56 5Z')
  fill(c,body,'M-75 -5Q-49 1 -26 -20C6 -47 39 -7 21 18Q9 35 -20 21L-57 15L-38 5Z')
  blob(c,rim,-3,-6,25,20,-.23)
  blob(c,ink,6,0,16,16)
  blob(c,tip,9,-2,12+2*sin(a),12)
  blob(c,tip,-16,-13,6,5)
  blob(c,rim,-29,10,9,6)
 }else if(id==='boss'){
  fill(c,ink,'M40 -4L-7 -27L-40 -20L-76 -34L-63 -17L-122 -3L-78 10L-92 24L-42 18L-28 31L2 25Z')
  fill(c,body,'M32 -3L-7 -21L-45 -13L-61 -24L-52 -12L-91 -4L-44 0L-74 17L-36 10L-24 24L2 18Z')
  fill(c,rim,'M34 -4L-8 -22L-47 -10L-16 -10L-32 2L-3 -4L-9 10Z')
  fill(c,tip,'M34 -4L7 -15L-14 -3L-33 -5L-52 5L-28 0L-11 4L6 -6L3 7Z')
  poly(c,ink,-23,18,-9,-9,-20,-5,-25,-15,-29,-7,-23,0)
  poly(c,rim,-43,6,-29,12,-67,13)
 }else if(fire){
  for(const d of [-1,1]){
   silk(c,ink,-6,166,15,15,a+d,9,d*21)
   silk(c,body,-5,158,10,15,a+d,9,d*21)
   silk(c,rim,-4,128,6,14,a+d,9,d*18)
  }
  fill(c,ink,'M26 -16L33 5L17 28L-19 31L-48 16L-88 20L-69 4L-123 -20L-49 -9L-62 -34L-26 -26L-14 -37Z')
  fill(c,body,'M25 -3L9 23L-25 22L-57 5L-91 -11L-41 -4L-53 -25L-15 -18L-9 -30L19 -11Z')
  fill(c,rim,'M27 4Q22 28 -34 16L-18 10L-68 -4L-20 -1L-34 -18L-5 -11L-10 -28Q21 -18 27 4')
  fill(c,tip,'M21 2L12 17L-11 9L-7 4L-39 -6L-7 -2L-11 -15L9 -10Z')
  poly(c,ink,-23,13,-4,-9,-22,-4,-36,5)
  poly(c,body,3,16,7,3,23,-6,13,10)
 }else{
  c.save();c.rotate(a)
  fill(c,ink,'M-46 7Q-24 -53 16 -36Q43 -31 34 9L46 5Q18 56 -28 27L-16 11L-3 19Q16 9 4 -7Q-11 -22 -46 7')
  fill(c,body,'M-37 -4Q-10 -50 17 -29Q37 -20 26 12L37 10Q16 44 -19 25L-9 21Q20 24 12 -9Q-3 -29 -37 -4')
  fill(c,rim,'M-18 -25Q31 -44 24 3L13 -17Z')
  fill(c,tip,'M-43 3Q-26 -33 3 -25L10 -15Q-13 -21 -43 3M37 12Q26 40 -12 26Q19 24 23 12Z')
  blob(c,ink,0,0,17,18)
  blob(c,rim,0,-2,12,13)
  blob(c,tip,2,0,7,10,.36)
  c.restore()
 }
}
export function enemySheet(id){
 const sheet=document.createElement('canvas')
 sheet.width=896;sheet.height=448
 const c=sheet.getContext('2d')
 for(let i=0;i<16;i++){
  c.save();c.translate(i%4*224,Math.floor(i/4)*112)
  c.beginPath();c.rect(0,0,224,112);c.clip()
  c.translate(173,56);c.scale(.7,.7)
  creatureShot(c,id,i*tau/16)
  c.restore()
 }
 return sheet
}
