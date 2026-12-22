import {runeIndex,runeNames,bless} from './progression.js'
import {sites,slope,TAU,insideIsland,nearby} from './arena.js'
const radius=2.85
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

// Land on a walkable patch next to the hero, even on a very small custom Rune.
function prize(hero,site,reward){
 const angle=Math.atan2(site.z-hero.z,site.x-hero.x)
 for(let i=0;i<12;i++){
  const a=angle+i*Math.PI/6,dx=1.48*Math.cos(a),dz=1.48*Math.sin(a)
  const x=hero.x+dx,z=hero.z+dz
  if(!insideIsland(x,z,.5)||nearby(x,z).some(b=>{
   const t=Math.max(0,Math.min(1,((b.x-hero.x)*dx+(b.z-hero.z)*dz)/(dx*dx+dz*dz)))
   return Math.hypot(hero.x+t*dx-b.x,hero.z+t*dz-b.z)<b.r+.44
  }))continue
  return {x,z,site,reward,age:0}
 }
 return {x:hero.x,z:hero.z,site,reward,age:0}
}
export function missions(g,event){
 if(!g.campaign)return null
 const list=sites.map((s,i)=>({...s,rune:runeIndex(s.name,i),hold:15,charge:0,light:0,discovered:false,done:false}))
 g.siteGoal=list.length
 if(!list.length)return null
 const quest=g.quest={list,discovered:0,count:0,cleared:0,rewards:[],prizes:[],active:null,target:list[0]}
 function select(){
  let nearest=Infinity,next=null
  for(const s of list)if(!s.done){
   const d=distance(s,g.hero)-(s.radius??radius)
   if(d<nearest){nearest=d;next=s}
  }
  const prev=quest.target
  if(next&&(prev.done||nearest<=0||distance(prev,g.hero)-(prev.radius??radius)>nearest+1.5))quest.target=next
 }
 select()
 function update(dt,summon){
  for(let i=quest.prizes.length-1;i>=0;i--){
   const p=quest.prizes[i]
   p.age+=dt
   if(p.age<.65||distance(p,g.hero)>.98)continue
   quest.prizes.splice(i,1)
   quest.rewards.push(p.reward)
   event('found',p,'+1 lượt chọn kỹ năng')
  }
  if(quest.active&&quest.active.boss.hp<=0)quest.active=null
  if(quest.cleared===list.length)return
  select()
  const s=quest.target
  if(distance(s,g.hero)>(s.radius??radius))return
  if(!s.discovered){
   s.discovered=true
   quest.discovered++
   event('runeDiscovered',s,quest.discovered)
  }
  if(s.guard>=0&&!s.boss&&!quest.active&&!g.enemies.some(e=>e.type==='boss'&&e.hp>0)){
   s.boss=summon(s)
   if(s.boss)quest.active=s
  }
  s.charge+=dt
  if(s.charge>=s.hold-1e-8)s.charge=s.hold
  const light=Math.floor(150*s.charge/s.hold)
  if(s.surface!=null&&s.light!==light){
   s.light=light
   event('runeLight',s.surface,light/150)
  }
  if(s.charge<s.hold)return
  s.done=true
  quest.cleared++
  quest.count=quest.cleared
  const reward=s.name+' · '+bless(g,s.rune)
  if(g.campaign.passive?.offering&&g.hero.hp>0)g.hero.hp=Math.min(g.hero.max,g.hero.hp+8)
  quest.prizes.push(prize(g.hero,s,reward))
  select()
  event('found',s,'+1 điểm nhiệm vụ · '+quest.cleared+'/'+g.siteGoal+' Rune · Nhặt kỹ năng')
 }
 return {update}
}

// Generated sites have no placed stone mesh. Draw a fixed inlaid sigil instead.
function sigil(c,x,y,r,t){
 c.save();c.translate(x,y);c.scale(r,r*slope)
 const glow=c.createRadialGradient(0,0,.05,0,0,1)
 glow.addColorStop(0,'rgba(80,255,219,'+(.06+.38*t)+')')
 glow.addColorStop(1,'rgba(40,194,183,0)')
 c.beginPath()
 for(let i=0;i<8;i++){
  const a=(i+.5)*TAU/8
  c.lineTo(Math.cos(a),Math.sin(a))
 }
 c.closePath();c.fillStyle='#11192790';c.fill()
 c.fillStyle=glow;c.fill()
 c.strokeStyle='rgba(170,236,215,'+(.29+.66*t)+')';c.lineWidth=2/r;c.stroke()
 c.beginPath()
 for(let i=0;i<8;i++){
  c.moveTo(0,-.87);c.lineTo(.12,-.37);c.lineTo(0,-.22);c.lineTo(-.12,-.37);c.closePath()
  c.rotate(TAU/8)
 }
 c.fillStyle='rgba(93,247,217,'+(.07+.36*t)+')';c.fill();c.stroke()
 c.restore()
}
export function drawSites(ctx,g,cam,X,Y){
 if(!g.quest||cam.clean)return
 ctx.save()
 for(const s of g.quest.list){
  const r=(s.radius??radius)*cam.k
  const x=X(s),y=Y(s)
  if(x< -r||x>cam.w+r||y< -r||y>cam.h+r)continue
  const t=s.charge/s.hold
  if(s.surface==null)sigil(ctx,x,y,r,t)
  if(s.done||distance(s,g.hero)>(s.radius??radius))continue
  const line=runeNames[s.rune]+'   ·   Đang nạp '+(Math.floor(s.charge*10)/10).toFixed(1)+' / '+s.hold+' s'
  ctx.textAlign='center';ctx.font='bold 14px B,sans-serif'
  const w=ctx.measureText(line).width+24,v=Math.min(cam.h-48,y+r*slope+6)
  ctx.fillStyle='#111120e6';ctx.fillRect(x-w/2,v,w,26)
  ctx.fillStyle='#9affed';ctx.fillText(line,x,v+17)
  ctx.fillStyle='#74f7db';ctx.fillRect(x-w/2,v+24,w*t,2)
 }
 ctx.restore()
}
