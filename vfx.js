import {wave,dashWake} from './guardianFX.js'
import {drawRelease} from './enemyFX.js'
import {enemyStyle} from './spellArt.js'
import {sin,cos,TAU,slope,rise} from './arena.js'
import {wet} from './surface.js'
const rand=Math.random
const palettes=[
 ['#fc9d593e','#c165590a','#2c234c49','#ffb675','#ffa979'],
 ['#ffc88210','#e7edf700','#25223521','#fff6e9','#ffc689'],
 ['#8e65ba41','#23204b65','#1b19489d','#f773b5','#fd618d']
]
export function makeVfx(c){
 const glints=Array.from({length:1300},(_,i)=>({x:18*sin(i*147.34)*cos(i*.717),z:18*cos(i*82.5)*sin(i*.91)}))
 let tint
 const stamps={},dust=[],spray=[],marks=[],blasts=[],tails=[],shards=[]

 function add(a,type,n){
  const {x,z}=a,shatter=type==='kill',boss=a.type==='boss'
  if(type==='wave'){
   for(const dot of glints)dot.ax=undefined
   for(const arr of [spray,dust,marks,blasts,tails,shards])arr.length=0

  }
  if(type==='splash'||type==='step'){
   const u=a.yaw+a.stride,X=x+cos(u)*.164*n,Z=z-sin(u)*.164*n
   if(type==='step'){
    marks.push({x:X,z:Z,ang:u,life:3})
    for(let i=0;i<4;i++)dust.push({x:X+rand()*.16,z:Z+rand()*.17,y:0,life:.53,dx:rand()-.5,dz:rand()-.5})
   }else{
    marks.push({x:X,z:Z,water:true,life:.88})
    for(let i=0;i<6;i++)spray.push({x:X,z:Z,y:.02,life:.31,vx:rand()*2-1,vz:rand()*2-1,vy:1.3+rand()*1.3})
   }
  }
  if(type==='burst'||type==='slam'&&a.role!=='bomb'){
   const melee=type==='slam',life=melee?.29:.48
   blasts.push({x,z,life,total:life,melee,yaw:a.yaw,size:melee?n:2.65,style:a.variant||a.type})
   return
  }
  if(shatter||type==='pulse'||type==='slam'||type==='rage'){
   const cold=type==='pulse',size=cold||type==='slam'?n:type==='rage'?4:boss?3.3:1.68,life=cold?.72:boss?.76:.38
   blasts.push({x,z,life,total:life,cold,size,seed:rand()*TAU,ring:!shatter,arc:a.pulseArc,pull:a.pulsePull})
   if(!cold){
    marks.push({x,z,r:size*.55,life:5})
    for(let i=0;i<(boss?24:8);i++){
     const u=rand()*TAU,d=rand()*(boss?5:2.4)
     dust.push({x,z,y:.08,dx:d*cos(u),dz:d*sin(u),life:.54})
    }
   }
   if(shatter)for(let i=0;i<(boss?54:14);i++){
    const angle=rand()*TAU,force=1+rand()*4.4
    shards.push({x,z,y:.59*a.s,angle,vx:sin(angle)*force,vz:cos(angle)*force,vy:1.7+rand()*4.6,spin:(rand()-.5)*27,size:a.s*(.048+rand()*.145),life:1.8+rand()*.8,bounce:0})
   }
  }
  if(type==='skid'||type==='land'){
   const land=type==='land'
   for(let i=0;i<(land?13:3);i++){
    const ang=rand()*TAU
    dust.push({x:x+.19*cos(ang),z:z+.19*sin(ang),y:.03,life:.45,
     dx:cos(ang)*(land?1.5:.8)-a.motion.moveX*.68,dz:sin(ang)*(land?1.5:.8)-a.motion.moveZ*.68})
   }
  }
  if(type==='trail')tails.push({x,z,life:.264,ang:a.yaw})
 }
 function advance(dt,game){
  for(const arr of [marks,blasts,dust,tails,shards,spray])for(let i=arr.length-1;i>=0;i--){
   const p=arr[i]
   p.life-=dt
   if(p.life<=0){arr.splice(i,1);continue}
   if(arr===dust){p.x+=(p.dx+.34)*dt;p.z+=p.dz*dt;p.y+=.72*dt}
   if(arr===shards||arr===spray){
    p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=16*dt
    if(arr===shards){
     p.angle+=p.spin*dt
     if(p.y<0){
      p.y=0;p.vy=p.bounce>1?0:-p.vy*.31;p.bounce++;p.vx*=.39;p.vz*=.39;p.spin*=.35
     }
    }
   }
  }
 }
 function halo(x,y,r,color,alpha,ry=r){
  if(r<=0||alpha<=0)return
  if(!stamps[color]){
   const a=document.createElement('canvas');a.width=a.height=128
   const g=a.getContext('2d'),m=g.createRadialGradient(64,64,0,64,64,64)
   for(const [k,v] of [[0,'ff'],[.18,'ab'],[.47,'44'],[.78,'0d'],[1,'00']])m.addColorStop(k,color+v)
   g.fillStyle=m;g.fillRect(0,0,128,128);stamps[color]=a
  }
  c.globalAlpha=Math.min(1,alpha);c.drawImage(stamps[color],x-r,y-ry,r*2,2*ry);c.globalAlpha=1
 }
 function paint(game,cam,X,Y,line,oval){
  const {w,h,k,x,z}=cam,t=game.time,mode=cam.light||0,H=game.hero,night=mode===2
  const palette=palettes[mode]
  c.save()
  if(!tint||tint.mode!==mode||tint.w!==w||tint.h!==h){
   const tile=document.createElement('canvas')
   tile.width=512;tile.height=384
   const ctx=tile.getContext('2d')
   ctx.scale(512/w,384/h)
   const l=ctx.createLinearGradient(w*.2,-h*.1,w*.65,h*1.12)
   l.addColorStop(0,palette[0]);l.addColorStop(.55,palette[1]);l.addColorStop(1,palette[2])
   ctx.fillStyle=l;ctx.fillRect(0,0,w,h)
   tint={mode,w,h,tile}
  }
  c.globalAlpha=.55;c.drawImage(tint.tile,0,0,w,h);c.globalAlpha=1
  const glowMode=cam.cpu&&!cam.clean?'source-over':'screen'
  c.globalCompositeOperation=glowMode
  halo(w*.14+(cam.focus?0:sin(t*.15)*w*.06),-h*.08,w*.62,palette[3],(night?.09:.22)*(cam.focus?.5:1),h*.73)
  for(const a of cam.rocks){
   const u=X(a),v=Y(a),R=a.r*k
   if(u<-R||u>w+R||v<0||v>h+3*R)continue
   const pulse=.91+.09*sin(t*2.9+a.x*7)
   halo(u,v-.54*R,1.61*R,palette[4],(night?.75:.39)*pulse)
   if(!a.block)continue
   halo(u,v-.4*R,R*.67,'#ffbb8a',pulse*.53)
   halo(u+R*.7,v+R*.34,1.84*R,'#fa783a',.36,.53*R)
   for(let j=0;j<3;j++){
    const p=Math.pow(.5+.5*sin(t*(1.6+j*.22)+11*a.x+19*a.z+j*2.17),34)
    if(p<.06)continue
    const xx=u+(j-1)*R*.37,yy=v-R*(j===1?1.63:.91)
    halo(xx,yy,R*.46,'#ffdab4',p);halo(xx,yy,R*.74,'#ffecc3',p,.023*R)
    c.globalAlpha=p
    line(xx-3,yy+6,xx+3,yy-6,'#fff',1.2)
    c.globalAlpha=1
   }
  }
  // Highlight filaments are anchored to water texels, even when the camera moves.
  if(cam.waterVisible!==false)for(let i=0;i<glints.length;i++){
   const dot=glints[i]
   const ax=dot.x+36*Math.round((x-dot.x)/36),az=dot.z+36*Math.round((z-dot.z)/36)
   if(Math.abs(ax-x)>w/(2*k)||Math.abs(az-z)>h/(2*k*slope))continue
   if(ax!==dot.ax||az!==dot.az){
    dot.ax=ax;dot.az=az;dot.water=wet(ax,az)
   }
   if(!dot.water)continue
   const p=Math.pow(.5+.5*sin(t*3.6+i),5)
   if(p>.08)halo(w/2+(ax-x)*k+.11*k*sin(i+2*t),h/2+(az-z)*slope*k,(.088+.28*p)*k,night?'#ffd9ff':'#ffefab',p,.024*k)
  }
  c.globalCompositeOperation='source-over'
  for(const p of marks){
   const u=X(p),v=Y(p)
   if(p.water){
    for(let j=0;j<2;j++){
     const r=.88-p.life-.16*j
     if(r<=0)continue
     c.globalAlpha=p.life*.77;oval(u,v,k*(.14+r*1.06),slope,'#fff3e4',1.7)
     oval(u,v,k*(.11+r*1.06),slope,'#a6424da8',1)
    }
   }else if(p.r){
    halo(u,v,p.r*k,'#642c40',.53*Math.min(1,p.life*.6),p.r*k*slope)
   }else{
    c.globalAlpha=.13*p.life;c.save();c.translate(u,v);c.scale(1,slope);c.rotate(-p.ang)
    c.fillStyle='#633e48';c.fillRect(-.055*k,-.127*k,.11*k,.194*k);c.fillRect(-.055*k,.088*k,.11*k,.067*k);c.restore()
   }
   c.globalAlpha=1
  }
  if(!cam.focus)for(const p of dust)halo(X(p),Y(p,p.y),k*(.68-p.life),'#ffebd0',p.life*.54)
  for(const p of spray)if(p.y>0)line(X(p),Y(p,p.y),X(p)-p.vx*3,Y(p,p.y)+p.vy*3,'#fff9e4',1.67)
  for(const p of shards){
   const u=X(p),v=Y(p,p.y),r=p.size*k,cs=cos(p.angle)*r,sn=sin(p.angle)*r
   halo(u,Y(p),1.46*r,'#351626',Math.min(.55,p.life)*.77,.47*r)
   c.globalAlpha=Math.min(1,p.life*2)
   for(const side of [-1,1]){
    c.fillStyle=side===1?'#79283e':'#ffaea3'
    c.beginPath();c.moveTo(u+cs,v+sn);c.lineTo(u-sn*.4*side,v+cs*.4*side);c.lineTo(u-.68*cs,v-.68*sn);c.fill()
   }
   line(u+cs,v+sn,u-.65*cs,v-.65*sn,'#fff1ca',1);c.globalAlpha=1
  }
  dashWake(c,tails,X,Y,k)
  for(const p of blasts){
   if(p.style){drawRelease(c,p,X(p),Y(p),k);continue}
   if(p.cold){
    const x=X(p),y=Y(p),r=k*p.size
    if(p.arc!=null){
     const a=Math.PI/2-p.arc,span=Math.acos(.45)
     c.save();c.beginPath();c.moveTo(x,y);c.ellipse(x,y,1.4*r,1.4*r*slope,0,a-span,a+span);c.closePath();c.clip()
    }
    wave(c,x,y,r,p.pull?p.life/p.total:1-p.life/p.total,game.liteFX)
    if(p.arc!=null)c.restore()
    continue
   }
   const a=p.life/p.total,u=X(p),v=Y(p),R=k*p.size*(1-a*a),color='#fc531a'
   if(p.ring){
    c.globalAlpha=.7*a
    oval(u,v,R,slope,'#9e2147',k*.24*a)
    oval(u,v,R,slope,color,.146*k*a)
    oval(u,v,R,slope,'white',2)
    for(let j=0;j<21;j++){
     const theta=p.seed+j*TAU/21+a*.21
     const x=u+R*sin(theta),y=v+R*slope*cos(theta)
     line(x,y,x+sin(theta)*k*.36*a,y+cos(theta)*k*.36*a-.22*k*a,'white',1.8)
    }
    c.globalAlpha=1
   }
   c.globalCompositeOperation=glowMode
   halo(u,v,k*p.size,color,a*.71,k*p.size*.68)
   halo(u,v-.61*k,2.69*k,color,a,.13*k*a)
   halo(u,v-.61*k,1.01*k,'#fff4dc',a*a)
   c.globalCompositeOperation='source-over'
  }
  c.globalCompositeOperation=glowMode
  if(!cam.calm&&H.tip&&H.kick>0&&H.flashKind){
   const u=X(H.tip),v=Y(H.tip,H.tip.y),color=H.flashKind.color
   const flash=H.kick*(cam.focus?.32:1)
   halo(u,v,.95*k,color,.8*flash)
   halo(u,v,.79*k,color,flash,.06*k)
   halo(u,v,.19*k,'#f4ffff',flash)
  }
  for(const a of game.enemies){
   if(!(a.wind>0||a.enraged))continue
   const charge=a.wind>0?1-a.wind/a.maxWind:0,mag=a.s*k
   const x=X(a),y=Y(a,.69*a.s)
   if(x< -2*mag||x>w+2*mag||y< -2*mag||y>h+2*mag)continue
   const color=enemyStyle(a).rim
   halo(x,y,1.24*mag,color,.38*charge+(a.enraged?.17:0))
  }
  if(!cam.focus&&!(cam.pads&&game.liteFX))for(let i=0;i<46;i++){
   const px=(i*151.93+t*(14+21*sin(i*.36))+w*8)%w,py=(h*8+i*717.67-t*13+12*cos(t+i))%h
   const r=(.6+.4*sin(i+t))*(1+i%5)
   halo(px,py,r*2.2,'#ffe592',.69)
  }
  c.restore()
 }
 return {add,paint,advance}
}
