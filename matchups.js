// Five distinct challenges per world. Continue the rotation across worlds.
const challenges=[
 {gun:2,role:'guard',name:'Giáp sắt',every:4,tip:'Đạn xuyên giáp sắt, gây thêm 60% sát thương.'},
 {gun:3,role:'runner',name:'Bầy săn',every:4,tip:'Làm chậm quái chạy nhanh 30% trong 1 giây, sát thương +40%.'},
 {gun:4,role:'charger',name:'Đột kích',every:9,tip:'Ngắt cú lao, gây choáng 0,8 giây và thêm 35% sát thương lên quái xung phong.'},
 {gun:6,role:'brood',name:'Đàn đông',every:3,tip:'Bắn vào quái bầy để nổ rộng hơn 40%, sát thương lan gấp đôi.'},
 {gun:5,role:'tank',name:'Trọng giáp',every:5,tip:'Đạn xuyên đội hình, gây gấp đôi sát thương lên quái đỡ đòn.'},
 {gun:1,role:'bomb',name:'Mìn sống',every:8,tip:'Một phát vô hiệu hóa kíp nổ của quái bom, sát thương +50%.'}
]
export function challenge(step){
 if(!Number.isInteger(step)||step<1||step>45)return null
 return challenges[(step-1)%challenges.length]
}
export function counterShot(e,id,time){
 switch(e.role){
  case 'guard':return id===2?1.6:1
  case 'runner':
   if(id!==3)return 1
   e.trailSlow=Math.max(e.trailSlow||0,time+1)
   return 1.4
  case 'charger':
   if(id!==4)return 1
   if(e.chargeTime>0){
    e.chargeTime=0;e.chargeAt=time+5;e.stun=Math.max(e.stun||0,.8)
    e.vx=e.vz=0
   }
   return 1.35
  case 'tank':return id===5?2:1
  case 'bomb':
   if(id!==1)return 1
   e.fuse=0;e.disarmed=true
   return 1.5
  default:return 1
 }
}
