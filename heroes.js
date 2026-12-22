import {insideIsland,nearby} from './arena.js'
import {lastStage,unlocked} from './survivalMaps.js'
export {drawHeroSkill} from './heroFX.js'

// Giữ ID cũ cho hồ sơ đã lưu. Các mẫu riêng vẫn có thể dùng chung rig và hoạt ảnh.
export const heroes=[
 {
  id:'main',name:'Bạch Kim',role:'Hộ Pháp',rig:'main',model:'bachkim',
  accent:'#ffcf7d',glow:'#ffbe62',tint:null,cssFilter:'',
  unlock:{journey:0,survival:0,text:'Mở sẵn'},
  passive:{hp:12},passiveText:'+12 máu tối đa',
  skill:{id:'shield',name:'Khiên Tinh Thể',short:'KHIÊN',cd:14,duration:3,
   desc:'Chặn sát thương bằng 45% máu tối đa. Khiên vỡ đẩy lùi quái thường trong 3,2 m.'}
 },
 {
  id:'manny',name:'Băng Thanh',role:'Khống Chế',rig:'manny',model:'bangthanh',
  accent:'#75efff',glow:'#45e6ff',tint:null,cssFilter:'',
  unlock:{journey:1,survival:1,text:'Qua 1 màn'},
  passive:{zone:8},passiveText:'+8% bán kính E, X và Q',
  skill:{id:'stasis',name:'Trường Ngưng Đọng',short:'NGƯNG',cd:16,duration:4,radius:4,
   desc:'Đặt vùng tại chân. Làm chậm quái và đạn địch 60%, boss 35%.'}
 },
 {
  id:'crimson',name:'Chu Sa',role:'Xạ Thủ',rig:'main',model:'chusa',
  accent:'#ff8a6b',glow:'#ff6440',tint:null,cssFilter:'',
  unlock:{journey:3,survival:3,text:'Qua 3 màn'},
  passive:{crit:5},passiveText:'+5% tỷ lệ chí mạng',
  skill:{id:'overclock',name:'Tập Trung',short:'TẬP TRUNG',cd:15,duration:4,
   desc:'Tăng 40% tốc bắn. Chí mạng gây thêm 25% sát thương gốc.'}
 },
 {
  id:'emerald',name:'Ngọc Bích',role:'Cơ Động',rig:'manny',model:'ngocbich',
  accent:'#67f0b7',glow:'#32e89d',tint:null,cssFilter:'',
  unlock:{journey:5,survival:5,text:'Qua 5 màn'},
  passive:{move:6},passiveText:'+6% tốc độ di chuyển',
  skill:{id:'surge',name:'Sinh Khí',short:'SINH KHÍ',cd:18,duration:4,
   desc:'Hồi ngay 25% máu tối đa, tăng 30% tốc di chuyển và gấp đôi tầm hút hạt.'}
 },
 {
  id:'amethyst',name:'Tử Tinh',role:'Diện Rộng',rig:'manny',model:'tutinh',
  accent:'#d79bff',glow:'#b96eff',tint:null,cssFilter:'',
  unlock:{journey:8,survival:10,text:'8 / 10 màn'},
  passive:{spell:8},passiveText:'Giảm 8% hồi chiêu E, X và Q',
  skill:{id:'vortex',name:'Hố Đen',short:'HỐ ĐEN',cd:15,duration:2.2,radius:4.5,
   desc:'Ngắm xa đến 6 m, gom quái thường rồi nổ ở tâm. Boss chỉ chịu sát thương.'}
 }
]

const byId=new Map(heroes.map(h=>[h.id,h]))
export const heroById=id=>byId.get(id)||heroes[0]

export function survivalCleared(p){
 if(!p)return 0
 return p.survivalComplete?lastStage:Math.max(0,unlocked(p)-1)
}

export function heroUnlocked(hero,p,journeyCleared=0){
 const h=typeof hero==='string'?heroById(hero):hero
 if(!h.unlock.journey&&!h.unlock.survival)return true
 return journeyCleared>=h.unlock.journey||survivalCleared(p)>=h.unlock.survival
}

export function availableHero(id,p,journeyCleared=0){
 const h=heroById(id)
 return heroUnlocked(h,p,journeyCleared)?h:heroes[0]
}

export function newlyUnlockedHeroes(beforeJourney,beforeSurvival,afterJourney,afterSurvival){
 return heroes.filter(h=>{
  if(!h.unlock.journey&&!h.unlock.survival)return false
  const had=beforeJourney>=h.unlock.journey||beforeSurvival>=h.unlock.survival
  const has=afterJourney>=h.unlock.journey||afterSurvival>=h.unlock.survival
  return !had&&has
 })
}

export function heroRecovery(hero){
 return Math.max(.5,1-(hero?.passive?.spell||0)/100)
}

export function heroZone(hero){
 return 1+(hero?.passive?.zone||0)/100
}

export function resetHeroSkill(g){
 g.heroSkill=0
 g.heroCooldown=0;g.heroBreak=null;g.heroBurst=null;g.heroHeal=0
 g.heroShield=0;g.heroShieldTime=0;g.heroShieldMax=0
 g.overclock=0;g.bioSurge=0;g.stasisZone=null;g.vortex=null
}

function safePull(e,tx,tz,step){
 if(e.dummy&&!e.trialTarget||e.type==='boss')return
 const dx=tx-e.x,dz=tz-e.z,d=Math.hypot(dx,dz)
 if(d<.18)return
 const move=Math.min(step,d-.15)
 const nx=e.x+dx/d*move,nz=e.z+dz/d*move
 if(!insideIsland(nx,nz,e.r+.1))return
 if(nearby(nx,nz).some(o=>Math.hypot(o.x-nx,o.z-nz)<o.r+e.r+.05))return
 e.x=nx;e.z=nz
}

export function castHeroSkill(g,input,recovery,zoneMul,event){
 const spec=g.heroSpec||heroes[0],sk=spec.skill,h=g.hero
 if(g.heroSkill>0||h.hp<=0)return false
 g.heroSkill=g.heroCooldown=sk.cd*recovery*heroRecovery(spec)
 switch(sk.id){
  case 'shield':
   g.heroShield=g.heroShieldMax=Math.round(h.max*.45)
   g.heroShieldTime=sk.duration
   break
  case 'stasis':
   g.stasisZone={x:h.x,z:h.z,r:sk.radius*zoneMul*heroZone(spec),left:sk.duration,max:sk.duration}
   break
  case 'overclock':
   g.overclock=sk.duration
   break
  case 'surge':
   g.heroHeal=Math.min(h.max-h.hp,Math.round(h.max*.25))
   h.hp+=g.heroHeal
   g.bioSurge=sk.duration
   break
  case 'vortex':{
   const yaw=input.castYaw??input.yaw??h.yaw??0
   const dist=Math.min(6,Math.max(2.2,input.castReach??input.reach??5))
   let x=h.x,z=h.z
   for(let f=1;f>=0.2;f-=.2){
    const tx=h.x+Math.sin(yaw)*dist*f,tz=h.z+Math.cos(yaw)*dist*f
    if(insideIsland(tx,tz,.6)&&!nearby(tx,tz).some(o=>(o.x-tx)**2+(o.z-tz)**2<(o.r+.15)**2)){x=tx;z=tz;break}
   }
   g.vortex={x,z,r:sk.radius*zoneMul*heroZone(spec),left:sk.duration,max:sk.duration}
   break
  }
  default:return false
 }
 event('heroSkill',g.vortex||g.stasisZone||h,spec)
 return true
}

export function tickHeroSkill(g,dt,hit,event){
 if(g.heroBreak&&g.time-g.heroBreak.start>.48)g.heroBreak=null
 if(g.heroBurst&&g.time-g.heroBurst.start>.48)g.heroBurst=null
 if(g.heroShieldTime>0){
  g.heroShieldTime-=dt
  if(g.heroShieldTime<=0){g.heroShieldTime=0;g.heroShield=0;g.heroShieldMax=0}
 }
 if(g.overclock>0)g.overclock=Math.max(0,g.overclock-dt)
 if(g.bioSurge>0)g.bioSurge=Math.max(0,g.bioSurge-dt)
 if(g.stasisZone){
  g.stasisZone.left-=dt
  if(g.stasisZone.left<=0)g.stasisZone=null
 }
 if(g.vortex){
  const v=g.vortex
  v.left-=dt
  for(const e of g.enemies){
   if(e.hp<=0||e.dummy&&!e.trialTarget||e.type==='boss')continue
   if((e.x-v.x)**2+(e.z-v.z)**2<=v.r*v.r)safePull(e,v.x,v.z,3.8*dt)
  }
  if(v.left<=0){
   const r=v.r*.75,dmg=Math.round((g.power||28)*2.2)
   for(const e of g.enemies){
    if(e.hp>0&&(e.x-v.x)**2+(e.z-v.z)**2<=(r+e.r)**2)hit(e,dmg,'Hố Đen')
   }
   g.heroBurst={x:v.x,z:v.z,r,start:g.time}
   event('heroBurst',v,g.heroSpec)
   g.vortex=null
  }
 }
}

export function absorbHeroShield(g,damage,event){
 if(!(g.heroShield>0))return damage
 const used=Math.min(g.heroShield,damage)
 g.heroShield-=used
 if(g.heroShield<=0){
  g.heroShield=0;g.heroShieldTime=0;g.heroShieldMax=0
  const h=g.hero
  for(const e of g.enemies){
   if(e.hp<=0||e.dummy&&!e.trialTarget||e.type==='boss')continue
   const dx=e.x-h.x,dz=e.z-h.z,d=Math.hypot(dx,dz)
   if(d>0&&d<=3.2+e.r){
    const nx=e.x+dx/d*.9,nz=e.z+dz/d*.9
    if(insideIsland(nx,nz,e.r+.1)&&!nearby(nx,nz).some(o=>Math.hypot(o.x-nx,o.z-nz)<o.r+e.r+.05)){
     e.x=nx;e.z=nz
    }
   }
  }
  g.heroBreak={x:h.x,z:h.z,r:3.2,start:g.time}
  event('heroBreak',h,g.heroSpec)
 }
 return damage-used
}

export function heroSkillActiveTime(g){
 if(!g)return 0
 const sk=g.heroSpec?.skill?.id
 if(sk==='shield')return g.heroShieldTime||0
 if(sk==='stasis')return g.stasisZone?.left||0
 if(sk==='overclock')return g.overclock||0
 if(sk==='surge')return g.bioSurge||0
 if(sk==='vortex')return g.vortex?.left||0
 return 0
}
