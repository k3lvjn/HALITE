import {drawHeroSkill} from './heroes.js'
import {enemyStyle} from './spellArt.js'
import {drawWindup,drawEnemyBolt} from './enemyFX.js'
import {paintPowers,critColors} from './powers.js'
import {drawMapLights} from './mapLights.js'
import {drawGate} from './gates.js'
import {drawSites} from './missions.js'
import {drawRing,drawDrops} from './field.js'
import {drawEnergy} from './survival.js'
import {bursts} from './plasma.js'
import {drawShot,drawCachedShot} from './projectiles.js'
import {shotEvent,drawShotHits} from './shotFX.js'
import {elevation} from './ammo.js'
import {makeVfx} from './vfx.js'
import {slope,rise,TAU,sin,cos} from './arena.js'
import {hiddenByProp} from './cover.js'
import {audioUnlock,toggleMute,isMuted,playSFX,playGunSFX,getAudioContext,getSFXBus} from './audio.js'
export function audioOn(){audioUnlock()}
export function mute(){return toggleMute()}
function tone(from,to,life,level=.15,type='sine',delay=0){
 const audio=getAudioContext(),bus=getSFXBus()
 if(!bus||isMuted()||!audio||audio.state!=='running')return
 const at=audio.currentTime+delay,o=audio.createOscillator(),env=audio.createGain()
 o.type=type;o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+life)
 env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(level,at+.009);env.gain.exponentialRampToValueAtTime(.0001,at+life)
 o.connect(env);env.connect(bus);o.start(at);o.stop(at+life)
}
let noise
function air(length,hz,level,sweep=.3){
 const audio=getAudioContext(),bus=getSFXBus()
 if(!bus||isMuted()||!audio||audio.state!=='running')return
 if(!noise){
  noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate)
  const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
 }
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),vol=audio.createGain(),t=audio.currentTime
 src.buffer=noise;filter.type='bandpass';filter.Q.value=1.3
 filter.frequency.setValueAtTime(hz,t);filter.frequency.exponentialRampToValueAtTime(hz*sweep,t+length)
 vol.gain.setValueAtTime(.0001,t);vol.gain.linearRampToValueAtTime(level,t+.012);vol.gain.exponentialRampToValueAtTime(.0001,t+length)
 src.connect(filter);filter.connect(vol);vol.connect(bus);src.start(t,Math.random()*.27);src.stop(t+length)
}
const frost='#6afaff',red='#ff482d',hot='#ffb58f'
export function feedback(canvas){
 const ctx=canvas.getContext('2d')
 const vfx=makeVfx(ctx),plasma=bursts()
 let vignette,shotDelta=0,focus=false,calm=true
 let items=[],shake=0,redness=0,mark=0
 const healthCells=new Set()
 let nextTone=0,nextSplash=0,nextHit=0,nextCharge=0
 let handheld=false
 function effect(type,a,n,lite=false,crit=0){
  if(shotEvent(type,a,n,lite,calm))return
  if(handheld&&type==='splash'&&a.type!=='hero'){
   const now=performance.now()
   if(now<nextSplash)return
   nextSplash=now+65
  }
  const {x,z}=a
  if(calm&&type==='kill'&&a.type!=='boss'){
   playSFX('kill',{volume:.52,jitter:.07})
   if(items.length<100)burst('#e3a16c',4,.7,2)
   return
  }
  if(lite||((focus||calm)&&type==='hit')){
   if(type==='impact'){
    if(items.length<120)items.push({x:a.x,z:a.z,y:a.height,color:n.color,spark:true,life:.14,max:.14})
    return
   }
   if(type==='hit'){
    mark=.105
    const key=crit?'criticalLabel':'damageLabel'
    const label=a[key]
    if(label&&label.life>.33&&label.crit===crit){label.txt+=n;return}
    if(items.length<100){
     a[key]={x:a.x,z:a.z,y:a.s*1.44+(crit?.52:0),color:critColors[crit],crit,txt:n,life:.56,max:.56}
     items.push(a[key])
    }
    const played=crit?playSFX('crit',{volume:.62,jitter:.04}):playSFX('hit',{volume:.30,jitter:.08})
    if(!played){const now=performance.now();if(now>=nextTone){tone(1240,560,.064,.045);nextTone=now+80}}
    return
   }
   if(type==='kill'&&a.type!=='boss'){playSFX('kill',{volume:.55,jitter:.07});burst('#ff925e',5);return}
   if(type==='corona'){if(items.length<100)ring(n.color,n.splash,.17);return}
  }
  function ring(color,size,duration){items.push({x,z,color,r:size,life:duration,max:duration})}
  function burst(color,count,y=.8,force=3){
   if(focus)count=Math.ceil(count*.33)
   for(let i=0;i<count&&(!lite||items.length<120);i++){
    const ang=Math.random()*TAU,s=Math.random()*force,duration=.14+Math.random()*.33
    items.push({x,z,color,y,vx:sin(ang)*s,vz:cos(ang)*s,vy:Math.random()*3,life:duration,max:duration})
   }
  }
  function label(color,y,txt){items.push({crit,x:x+Math.random()*.48-.24,z,txt,color,y,life:.56,max:.56})}
  if(!calm||type!=='fire')plasma.add(type,a,n)
  vfx.add(a,type,n)
  switch(type){
   case 'pickup':ring(n,1.9,.36);if(!playSFX('pickup',{volume:.68}))tone(510,1120,.2,.06);break
   case 'collect':if(!playSFX('collect',{volume:.46,jitter:.08}))tone(830,1420,.09,.038);break
   case 'level':if(!playSFX('levelup',{volume:.82}))tone(620,1240,.28,.085);break
   case 'splash':air(.28,2130,.066);break
   case 'step':air(.116,1060+Math.random()*310,.046);tone(106+Math.random()*16,54,.102,.034);break
   case 'slide':air(.51,781,.147);tone(132,65,.19,.073);break
   case 'land':air(.21,1250,.081);tone(108,47,.164,.078);break
   case 'rage':if(!playSFX('boss_rage',{volume:.92})){tone(84,43,1.23,.24,'sawtooth');air(1.28,220,.69,2)}shake=.33;break
   case 'wave':items=[];redness=shake=0;tone(164,327,.6,.16);tone(246,492,.64,.11,'sine',.13);break
   case 'fire':if(!playGunSFX(n?.id)){air(.084,1800+n.pitch,.08);tone(n.pitch,78,.115,.12,'triangle');tone(n.pitch*.23,48,.14,.14)}break
   case 'corona':ring(n.color,n.splash,.22);burst(n.color,9,.66,5);break
   case 'hit':mark=.105;label(critColors[crit],a.s*1.44+(crit?.52:0),n);if(!(crit?playSFX('crit',{volume:.62,jitter:.04}):playSFX('hit',{volume:.30,jitter:.08})))tone(1240,560,.064,.045);break
   case 'kill':shake=Math.max(.08,shake);burst(hot,22,.8,6);burst('#f84f65',13,.6,4);if(!playSFX('kill',{volume:a.type==='boss'?1:.58,jitter:.06})){air(.5,846,.37);tone(2014,1550,.33,.035,'sine',.067);tone(155,27,.41,.36,'triangle');tone(1581,531,.22,.06)}break
   case 'hurt':shake=.28;redness=.53;label('#ff6047',2,'−'+n);if(!playSFX('hurt',{volume:.74}))tone(160,39,.28,.21,'sawtooth');break
   case 'spawn':if(items.length>120)break;ring('#ffefb6',1.12,.47);burst('#ffd8ae',11,.12);break
   case 'charge':
    if(a.special){
     const pitch=a.variant==='worm'?85:a.variant==='dragon'?125:220
     tone(pitch,pitch*3,.98,.093,'triangle')
     air(.92,pitch*2,.16,5)
    }else if(!handheld||performance.now()>=nextCharge){
     nextCharge=performance.now()+60;tone(120,350,.33,.066,'triangle')
    }
    break
   case 'slam':
    burst(a.role==='bomb'?hot:enemyStyle(a).tip,lite?2:5,.08,6)
    if(!handheld||a.type==='boss'||performance.now()>=nextHit){
     nextHit=performance.now()+65;tone(111,34,.38,.21,'triangle')
    }
    break
   case 'evade':label('#8affdf',2.12,'NÉ CHUẨN');tone(660,990,.13,.065);break
   case 'dash':ring(frost,1.2,.24);if(!playSFX('dash',{volume:.66,jitter:.05})){air(.36,418,.49,7);tone(290,1120,.24,.12)}break
   case 'trail':burst(frost,3,.77,2.5);break
   case 'shoot':air(.16,1670,.09);tone(460,102,.28,.085,'triangle');break
   case 'burst':
    tone(108,34,.54,.24,'triangle')
    if(a.variant==='dragon')air(.68,1050,.36,.19)
    else if(a.variant==='worm')tone(310,44,.76,.15,'sine',.06)
    else for(let i=0;i<3;i++)tone(1520-i*160,690,.38,.068,'sine',i*.07)
    break
   case 'heroSkill':{
    const key=n.skill.id
    if(!playSFX('skill_'+key,{volume:.85})){
     if(key==='vortex')tone(270,68,.55,.12,'triangle')
     else if(key==='stasis'){tone(780,580,.3,.075,'sine');tone(1180,990,.36,.05,'sine',.08)}
     else if(key==='surge'){tone(330,520,.35,.07,'sine');tone(520,820,.31,.06,'sine',.11)}
     else if(key==='overclock')tone(280,940,.17,.08,'triangle')
     else tone(390,780,.24,.09,'sine')
    }
    break
   }
   case 'heroBreak':if(!playSFX('scrap',{volume:.62,rate:.7}))tone(520,160,.28,.11,'triangle');break
   case 'heroBurst':if(!playSFX('pulse',{volume:.78,rate:.82}))tone(160,420,.32,.11,'triangle');break
   case 'pulse':shake=.06;if(!playSFX('pulse',{volume:.84})){air(.84,2203,.54);tone(410,30,.68,.3,'triangle');tone(117,28,.7,.32)}break
   case 'lose':if(!playSFX('lose',{volume:.85}))tone(228,41,1.35,.24,'triangle');break
   case 'win':case 'upgrade':if(!playSFX('win',{volume:.8}))[330,415,494,660].forEach((f,i)=>tone(f,f,.79,.17,'sine',i*.12));break
  }
 }
 function update(dt,cam,game){
  handheld=!!cam.pads
  shotDelta=dt;focus=cam.focus;calm=cam.calm
  plasma.tick(dt);vfx.advance(dt,game)
  for(const p of items){
   p.life-=dt
   if(p.txt)p.y+=dt*(focus?.94:1.86)
   if(p.vx!==undefined){p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=dt*15}
  }
  items=items.filter(p=>p.life>0)
  redness=Math.max(0,redness-dt);shake=Math.max(0,shake-dt);mark-=dt
  if(cam.shake&&!cam.clean&&dt&&shake>0){
   const amount=Math.min(2.5/cam.k,shake*shake*.42)
   cam.x+=sin(game.time*47)*amount
   cam.z+=sin(game.time*58)*amount*.74
  }
  return redness*1.77
 }
 function draw(g,cam,mouse,sticks){
  const {w,h,k,x,z,fxD:d=cam.d}=cam,hero=g.hero,t=g.time
  const X=a=>w/2+(a.x-x)*k,Y=(a,v=0)=>h/2+((a.z-z)*slope-v*rise)*k
  ctx.globalAlpha=1;ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h)
  function line(x1,y1,x2,y2,c,l){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineWidth=l;ctx.strokeStyle=c;ctx.stroke()}
  function oval(x,y,r,ratio,stroke,width,fill){
   ctx.beginPath();ctx.ellipse(x,y,r,r*ratio,0,0,TAU)
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
  }
  function glow(x,y,r,c,level){
   const grd=ctx.createRadialGradient(x,y,0,x,y,r)
   grd.addColorStop(0,c);grd.addColorStop(1,c+'00')
   ctx.globalAlpha=level;ctx.fillStyle=grd;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.globalAlpha=1
  }
  if(!cam.pads||cam.clean){
   if(!vignette||vignette.w!==w||vignette.h!==h||vignette.d!==d){
    const tile=document.createElement('canvas')
    tile.width=Math.round(w*d);tile.height=Math.round(h*d)
    const c=tile.getContext('2d')
    c.scale(d,d)
    const shade=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.3,w/2,h/2,Math.hypot(w,h)*.52)
    shade.addColorStop(0,'#31112a00');shade.addColorStop(1,'#1c102832');c.fillStyle=shade;c.fillRect(0,0,w,h)
    vignette={w,h,d,tile}
   }
   ctx.drawImage(vignette.tile,0,0,w,h)
  }
  vfx.paint(g,cam,X,Y,line,oval)
  drawSites(ctx,g,cam,X,Y)
  drawGate(ctx,g,cam,X,Y)
  drawMapLights(ctx,cam,0.39)
  drawRing(ctx,g,cam,X,Y)
  drawEnergy(ctx,g,cam,X,Y)
  paintPowers(ctx,g,cam,X,Y)
  drawHeroSkill(ctx,g,cam,X,Y)
  const concealed=hiddenByProp(hero)
  const armored=g.ranks?.armor>0&&hero.hp>0
  if(!cam.clean&&!concealed&&!armored){
   ctx.beginPath();ctx.ellipse(X(hero),Y(hero),.59*k,.59*k*slope,0,-.63,Math.PI+.63)
   ctx.lineWidth=4;ctx.strokeStyle='#20233893';ctx.stroke()
   ctx.lineWidth=1.87;ctx.strokeStyle=g.inv>0?'#fff':frost;ctx.stroke()
  }
  if(!concealed&&!armored&&g.inv>.12&&g.elapsed>1)glow(X(hero),Y(hero,.77),k*1.44,frost,.27)
  drawBolts(true)
  if(cam.focus)ctx.globalAlpha=.86
  drawShotHits(ctx,X,Y,k,shotDelta,calm)
  ctx.globalAlpha=1
  const crowded=cam.pads&&g.enemies.length>=(cam.rushing?24:100)&&!cam.clean
  healthCells.clear()
  const sectors=cam.pads?new Uint8Array(16):g.enemies.length>96?new Uint8Array(48):null
  for(const a of g.enemies){
   const u=X(a),v=Y(a),b=Y(a,a.s*1.51)-11
   if(!cam.clean&&(u<0||u>w||v<0||v>h)){
    const ang=Math.atan2(v-h/2,u-w/2)
    const sector=sectors?Math.floor((ang+Math.PI)*sectors.length/TAU)%sectors.length:0
    if(!sectors||a.type==='boss'||!sectors[sector]){
     if(sectors)sectors[sector]=1
     const D=Math.min((w/2-24)/Math.abs(cos(ang)),(h/2-24)/Math.abs(sin(ang)))
     ctx.save();ctx.translate(w/2+cos(ang)*D,h/2+sin(ang)*D);ctx.rotate(ang)
     ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-6,-6);ctx.lineTo(-3,0);ctx.lineTo(-6,6);ctx.closePath();ctx.fillStyle=red;ctx.strokeStyle='#441929';ctx.lineWidth=2;ctx.stroke();ctx.fill();ctx.restore()
    }
   }
   if(u< -4*k||u>w+4*k||v< -4*k||v>h+5*k)continue
   if((a.wind>0||a.salvo?.next)&&!cam.clean)drawWindup(ctx,a,u,v,k,g.liteFX,crowded&&cam.rushing)
   if(a.dummy&&!cam.clean&&!(a.trialTarget&&g.heroSpec.skill.id==='vortex')){
    ctx.save();ctx.font='bold 12px sans-serif';ctx.textAlign='center'
    ctx.fillStyle='#111321dd';ctx.fillRect(u-23,b-10,46,17);ctx.fillStyle='#97ffe0';ctx.fillText('BIA '+a.index,u,b+3);ctx.restore()
   }else if(!cam.clean&&a.type!=='boss'){
    // Keep attack warnings above independent of health-bar visibility.
    if(crowded&&(a.hp>=a.max||!a.role&&(a.x-hero.x)**2+(a.z-hero.z)**2>25))continue
    if(crowded){
     const cell=Math.floor(u/34)+Math.floor(b/13)*65536
     if(b< -6||b>h+2||u< -k||u>w+k||healthCells.has(cell)||hiddenByProp(a))continue
     healthCells.add(cell)
    }else if(hiddenByProp(a))continue
    const bw=Math.max(28,k*.78)
    ctx.fillStyle='#2c1125d9';ctx.fillRect(u-bw/2-2,b-2,bw+4,7)
    ctx.fillStyle=a.type==='spitter'?'#ffb34b':'#ff5445';ctx.fillRect(u-bw/2,b,bw*a.hp/a.max,3)
   }
  }
  function drawBolts(own){
  for(const a of g.bolts){
   if(a.own!==own||a.showRay===false)continue
   const u=X(a),v=Y(a,elevation(a,a.age)),color=a.kind?.color||'#ff2317',r=Math.max(1.65,k*(a.kind?.size||.161))
   // Clip the tail to the birth point, especially during the first frame.
   const margin=k*(a.kind?.id===5?6.5:3.3)+20
   if(u< -margin||v< -margin||u>w+margin||v>h+margin)continue
   if(!own&&a.style){drawEnemyBolt(ctx,a,u,v,k,g.liteFX);continue}
   const span=Math.min(a.age,a.own?6/a.kind.speed:.28)
   const dx=a.vx*k*span,dy=v-Y(a,elevation(a,a.age-span))+a.vz*k*span*slope
   if(a.own){
    const alpha=ctx.globalAlpha
    if(calm)ctx.globalAlpha*=.86*Math.min(1,.2+a.age/.045,Math.max(0,a.life)/.065)
    const painted=drawCachedShot(ctx,a,u,v,dx,dy,k)
    ctx.globalAlpha=alpha
    if(painted)continue
   }
   if(a.kind?.enchanted){glow(u,v,5*r,color,.8);oval(u,v,r*1.45,1,color,1.7)}
   if(drawShot(ctx,a,u,v,dx,dy,k*(a.kind?.scale||1),cam.cpu)){
    if(!a.own)oval(u,v,r*.83,1,"#bd1832",1.8,"#ffefbd")
    continue
   }
   const age=Math.min(a.age,a.kind?.trail||.038)
   const ex=u-a.vx*k*age,ey=Y(a,elevation(a,a.age-age))-a.vz*k*age*slope
   ctx.lineCap='round';line(u,v,ex,ey,a.own?'#261936b0':'#832044',r*2.66)
   line(u,v,ex,ey,color,r*1.88);glow(u,v,r*5,color,.76);line(u,v,ex,ey,'#fffbeb',r*.84)
   if(a.kind?.id===1)oval(u,v,r*1.62,1,color,1.7)
   if(a.kind?.splash)oval(u,v,r*(1.46+.25*sin(25*a.age)),1,'#fff0a2',1.6)
   oval(u,v,r*.76,1,null,0,'white')
  }
  }
  drawBolts(false)
  plasma.draw(ctx,X,Y,k)
  const tip=hero.tip
  if(hero.kick>0&&tip&&hero.flashKind){
   const u=X(tip),v=Y(tip,tip.y),f=hero.kick*(calm?.22:cam.focus?.62:1),kind=hero.flashKind
   glow(u,v,k*(.22+kind.size*2.6)*f,kind.color,f)
   if(!calm)oval(u,v,k*.095*f,1,null,0,'#fffef7')
  }
  // In a swarm, prefer recent damage numbers over a screen of overlapping text.
  let skip=0
  if(crowded)for(const p of items)if(p.txt)skip++
  skip-=cam.rushing&&g.enemies.length>=24?10:28
  for(const p of items){
   if(p.txt&&skip>0){skip--;continue}
   const a=p.life/p.max,u=X(p),v=Y(p,p.y)
   ctx.globalAlpha=Math.min(1,a*2)
   if(p.r&&cam.clean&&p.color==='#ffefb6')continue
   if(!p.r&&(u< -100||v< -100||u>w+100||v>h+100))continue
   if(p.spark){
    const size=Math.max(8,k*.37)*(1.4-a*.6)
    ctx.beginPath()
    for(let i=0;i<8;i++){
     const r=i%2?size*.28:size,angle=i*TAU/8+.35
     ctx.lineTo(u+cos(angle)*r,v+sin(angle)*r)
    }
    ctx.closePath();ctx.strokeStyle=p.color;ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#fffcea';ctx.fill()
   }
   else if(p.r)oval(u,v,p.r*k*(1-a*a),slope,p.color,1+6*a,p.color+'14')
   else if(p.txt){
    if(cam.clean)continue
    const text=p.crit?p.txt+'!':p.txt
    const size=Math.max(17,Math.min(26,k*.42))*(p.crit?1.13+.18*Math.max(0,a*5-4):1)
    ctx.font='bold '+(cam.pads?Math.round(size):size)+'px B, sans-serif'
    ctx.textAlign='center';ctx.lineWidth=p.crit?5:4;ctx.strokeStyle='#271629ee'
    ctx.strokeText(text,u,v);ctx.fillStyle=p.color;ctx.fillText(text,u,v)
   }else line(u,v,u-p.vx*.028*k,v-(p.vz*slope-p.vy*rise)*.029*k,p.color,1+a*3)
  }
  ctx.globalAlpha=1
  if(!cam.focus&&!crowded)for(let i=0;i<50;i++){
   const x=(i*471+12*t)%w,y=(h*30+Math.sin(i*19)*h+100*i-t*(8+i%20))%h
   oval(x,y,1.1+sin(t+i)*.65,1,null,0,'#fff7dbaa')
  }
  if(cam.clean)return
  drawDrops(ctx,g,cam,X,Y)
  if(!mouse.touch){
   const {x,y}=mouse
   for(let i=0;i<4;i++){
    const a=i*TAU/4+(!calm&&mark>0?.785:0),u=sin(a),v=cos(a)
    line(x+u*6,y+v*6,x+u*13,y+v*13,'#21192a',4.2)
    line(x+u*6,y+v*6,x+u*13,y+v*13,calm?'#ffebd4':mark>0?'#ff6849':'#fff',2)
   }
   oval(x,y,2,1,'#1b1724',1,'white')
  }else for(const key of ['move','aim']){
   const a=sticks[key],x=a?.x??cam.pads?.[key]??(key==='aim'?w-76:76),y=a?.y??cam.pads?.y??h-83
   if(!a&&cam.pads&&(key==='aim'?cam.autoFire:t>3.2))continue
   const small=cam.pads&&!g.practice
   oval(x,y,small?35:46,1,'#fffc',1.5,'#211a2870')
   if(!a&&cam.pads){
    ctx.save();ctx.font='15px B';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.shadowBlur=4;ctx.shadowColor='#211526'
    ctx.fillText(key==='aim'?'BẮN':'ĐI',x,y+5);ctx.restore()
   }
   const radius=small?25:36
   oval(x+(a?.u||0)*radius,y+(a?.v||0)*radius,small?16:20,1,'white',1,a?'#ffffff99':'#211a2822')
  }
 }
 return {effect,update,draw}
}
