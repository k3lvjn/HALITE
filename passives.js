// Stable node IDs are part of the save format. Coordinates use one local frame per branch.
import {lastStage,unlocked} from './survivalMaps.js'
export const baseLimit=15,limit=baseLimit+lastStage
const purchaseMilestones=[0,0,2,5,9,13,17,21,25,30,35,40]
export const stats={
 hp:['Sinh lực','vitality',3,'máu tối đa'],move:['Bước nhẹ','moveSpeed',1,'tốc độ chạy'],
 rarity:['Dự tính','bonus',2,'cơ hội rút thẻ Hiếm trở lên'],power:['Áp lực','power',2,'sát thương đạn'],
 rate:['Nhịp bắn','speed',2,'tốc độ bắn'],crit:['Nhắm chuẩn','crit',1,'chí mạng'],
 reach:['Đường đạn','pierce',3,'tầm bắn'],dash:['Lướt gió','dash',2,'giảm hồi lướt'],
 guard:['Giáp muối','armor',1,'giảm sát thương nhận vào'],pull:['Từ trường','nova',5,'tầm hút tinh thể'],
 gold:['Thu hoạch','gem',3,'linh hồn nhặt được'],spell:['Cộng hưởng','bolt',2,'giảm hồi xung và tuyệt kỹ'],
 stamina:['Bền bỉ','dashRange',4,'giảm tiêu hao thể lực'],boss:['Săn thủ lĩnh','seek',3,'sát thương đạn lên boss và tinh anh'],
 zone:['Dư âm','orbit',3,'bán kính xung và tuyệt kỹ']
}
export const signatures=[
 ['heavyRound','Cứ 5 loạt bắn, loạt thứ 5 xuyên thêm 1 mục tiêu.'],
 ['afterDash','Mỗi lần lướt giảm 1 giây hồi xung còn lại.'],
 ['resonance','Xung trúng ít nhất 3 quái giảm 2 giây hồi tuyệt kỹ.'],
 ['collector','Mỗi 100 quái hạ được, hút hết tinh thể trên bản đồ.'],
 ['barrier','Mỗi 12 giây, chặn một đòn gây sát thương.'],
 ['marksman','Đạn chính gây thêm 15% sát thương ở khoảng cách từ 8 m.']
]
export const branches=[
 ['Chiến ý','#ff8865','power','crit','rate','boss','Trọng pháo',{power:22,rate:-16},'Tâm hỏa','power'],
 ['Thần tốc','#66e4c1','move','dash','stamina','rate','Vô ảnh',{dash:20,move:8,hp:-16},'Cánh gió','dash'],
 ['Huyền thuật','#b79bff','spell','zone','reach','power','Tâm bão',{spell:16,zone:22,power:-10},'Lôi ấn','bolt'],
 ['Mưu lược','#ffce77','rarity','gold','pull','move','Giao ước',{gold:35,pull:30,guard:-8},'Kho báu','gem'],
 ['Thành trì','#77c7ff','hp','guard','stamina','dash','Pháo đài',{hp:28,guard:6,move:-12},'Hộ tâm','armor'],
 ['Xạ thuật','#f2a2ce','reach','boss','crit','pull','Ưng nhãn',{reach:32,crit:8,rate:-12},'Tầm nhìn','crit']
]
export const nodes=[{id:0,x:0,y:0,type:'root',name:'Lõi tinh thể',icon:'gem',bonus:{},color:'#ffe4ac',links:[]}]
const connect=(a,b)=>{nodes[a].links.push(b);nodes[b].links.push(a)}
const starts=[]
branches.forEach(([title,color,base,left,right,focus,key,trade,major,icon],i)=>{
 const a=(i-1)*Math.PI/3,c=Math.cos(a),s=Math.sin(a)
 function add(x,y,parent,stat,type='minor',name,bonus,art){
  const id=nodes.length,[label,pic,step]=stats[stat]
  nodes.push({id,x:x*c-y*s,y:x*s+y*c,type,branch:i,name:name||label,icon:art||pic,bonus:bonus||{[stat]:step},links:[],color})
  connect(parent,id)
  return id
 }
 const start=add(104,0,0,base)
 starts.push(start)
 const fork=add(227,0,add(164,0,start,base),base,'joint')
 const heart=add(338,0,fork,focus,'major',major,{[focus]:stats[focus][2]*2,[base]:base==='rarity'?0:stats[base][2]},stats[focus][1])
 const arms=[]
 for(const sign of [-1,1]){
  const main=sign<0?left:right
  const first=add(251,sign*59,fork,main)
  const second=add(308,sign*96,first,main)
  const third=add(374,sign*96,second,focus)
  const last=add(428,sign*59,third,main)
  connect(second,heart)
  arms.push([second,third,last])
 }
 const end=add(455,0,arms[0][2],focus,'joint')
 connect(end,arms[1][2])
 add(543,0,end,focus,'key',key,{...trade,[signatures[i][0]]:1},icon)
 // Two paths bridge each adjacent pair of constellations.
 const bridge=add(303,175,arms[1][0],right,'joint')
 const outer=add(364,210,bridge,focus)
 connect(outer,arms[1][1])
})
for(let i=0;i<6;i++){
 const start=starts[i],next=starts[(i+1)%6]
 connect(start+14,next+5)
 connect(start+15,next+6)
}
// Append new choices only after all original IDs (1–96) have been assigned.
const talents=[
 [
  ['close','Áp sát','Đạn gây thêm 8% sát thương trong phạm vi 4 m.'],
  ['buckshot','Nòng dài','Shotgun tăng 15% tầm bắn.'],
  ['execute','Đòn kết liễu','Đạn gây thêm 12% sát thương lên mục tiêu còn dưới 25% máu.'],
  ['opener','Khai hỏa','Đạn gây thêm 12% sát thương lên mục tiêu đầy máu.']
 ],[
  ['breath','Điều tức','Tốc độ hồi thể lực tăng 15%.'],
  ['sidearm','Song hành','Pistol tăng 12% tốc độ bắn.'],
  ['stride','Băng qua','Lướt xa thêm 10%.'],
  ['evade','Thoát hiểm','Né đòn chính xác hồi thêm 15 thể lực.']
 ],[
  ['shockwave','Chấn động','Xung đẩy gây thêm 15 sát thương mỗi mục tiêu.'],
  ['blast','Mảnh nổ','LMG tăng 15% bán kính nổ.'],
  ['sentinel','Linh vệ','Drone và tinh thể quỹ đạo gây thêm 15% sát thương.'],
  ['cataclysm','Thiên phạt','Tuyệt kỹ gây thêm 20% sát thương.']
 ],[
  ['scavenge','Thu gom','Tinh thể bay về phía bạn nhanh hơn 30%.'],
  ['burstFire','Tiếp đạn','SMG tăng 12% tầm bắn.'],
  ['offering','Lễ vật','Hoàn thành một Rune hồi 8 máu.'],
  ['bounty','Tiền thưởng','Tinh thể của boss và tinh anh cho gấp đôi linh hồn.']
 ],[
  ['recover','Dưỡng sức','Hồi 3 máu mỗi lần lên cấp trong trận.'],
  ['rifle','Đạn thép','Rifle gây thêm 10% sát thương lên boss và tinh anh.'],
  ['lastStand','Trụ vững','Giảm thêm 12% sát thương nhận vào khi còn dưới 35% máu.'],
  ['grace','Hộ mệnh','Sau khi trúng đòn, miễn sát thương lâu hơn 0,15 giây.']
 ],[
  ['precision','Hội tụ','Giảm 12% độ tản khi bắn nhiều tia.'],
  ['sniper','Xuyên tuyến','Sniper xuyên thêm 1 mục tiêu.'],
  ['lethal','Điểm yếu','Cộng 12 điểm phần trăm sát thương chí mạng.'],
  ['hunter','Truy kích','Đạn gây thêm 10% sát thương lên quái bắn xa.']
 ]
]
const descriptions=new Map(talents.flat().map(([stat,,text])=>[stat,text]))
const sockets=[[147,85,1],[211,122,0],[448,-145,7],[448,145,11]]
talents.forEach((row,i)=>{
 const a=(i-1)*Math.PI/3,c=Math.cos(a),s=Math.sin(a)
 row.forEach(([stat,name],j)=>{
  const [x,y,parent]=sockets[j],id=nodes.length
  nodes.push({id,x:x*c-y*s,y:x*s+y*c,type:j===1?'weapon':'talent',branch:i,name,icon:stat,bonus:{[stat]:1},links:[],color:branches[i][1]})
  connect(j===1?id-1:starts[i]+parent,id)
  if(j===1)connect(id,starts[i]+14)
 })
})
// Append without renumbering nodes in existing saves.
const reroll=nodes.length
nodes.push({id:reroll,x:-177,y:482,type:'talent',branch:3,name:'Làm mới',icon:'reroll',bonus:{reroll:1},links:[],color:branches[3][1]})
connect(starts[3]+7,reroll)
descriptions.set('reroll','Thêm 1 lượt làm mới thẻ kỹ năng mỗi trận (3 → 4).')
export function effectsText(bonus){
 return Object.entries(bonus).filter(([,v])=>v).map(([k,v])=>{
  if(descriptions.has(k))return descriptions.get(k)
  if(!stats[k])return signatures.find(([name])=>name===k)[1]
  return (v>0?'+':'−')+Math.abs(v)+(k==='hp'?' ':'% ')+stats[k][3]
 })
}
export function linksFrom(set,start=0){
 const seen=new Set([start])
 for(const id of seen)for(const n of nodes[id].links)if(set.has(n))seen.add(n)
 return seen
}
export function valid(tree){
 if(!tree||!Number.isInteger(tree.points)||tree.points<3||tree.points>limit||!Array.isArray(tree.ids)||tree.ids.length>tree.points)return false
 if(tree.earned!==undefined&&(!Number.isInteger(tree.earned)||tree.earned<0||tree.earned>Math.min(lastStage,tree.points-3)))return false
 const ids=new Set(tree.ids)
 return ids.size===tree.ids.length&&tree.ids.every(id=>Number.isInteger(id)&&id>0&&nodes[id])&&tree.ids.filter(id=>nodes[id].type==='key').length<=2&&linksFrom(ids).size===ids.size+1
}
function savedTree(p){
 if(valid(p.tree))return p.tree
 const ids=[]
 for(const [index,branch] of [4,1,3].entries()){
  const n=p.training?.[index]||0
  for(let j=0;j<Math.min(3,n);j++)ids.push(starts[branch]+j)
 }
 return {points:3+ids.length,ids}
}
// Earned points follow the highest cleared room. Keep previously purchased points,
// including pre-update saves that could buy more than today's base limit.
export function pointProgress(p){
 const tree=savedTree(p)
 const cleared=p.survivalComplete?lastStage:(unlocked(p)||1)-1
 const base=tree.points-(tree.earned||0)
 const earned=Math.min(cleared,limit-base)
 const next=purchaseMilestones[base-3]
 const cost=price(base)
 return {ids:tree.ids,base,earned,cleared,next,cost,canBuy:cost>0&&cleared>=next&&p.wallet>=cost}
}
export function constellation(p){
 const {base,earned,ids}=pointProgress(p)
 return {points:base+earned,ids,...(earned?{earned}:{})}
}
export function bonuses(ids){
 const result={}
 for(const id of ids)for(const [key,value] of Object.entries(nodes[id].bonus))result[key]=(result[key]||0)+value
 return result
}
export function pathTo(ids,target){
 const parents=new Map([0,...ids].map(n=>[n,null]))
 for(const [id] of parents){
  if(id===target)break
  for(const n of nodes[id].links)if(!parents.has(n))parents.set(n,id)
 }
 const path=[]
 for(let n=target;parents.get(n)!=null;n=parents.get(n))path.unshift(n)
 return path
}
export function plan(tree,id){
 if(!Number.isInteger(id)||!id||!nodes[id])return null
 const owned=tree.ids.includes(id)
 if(owned){
  const keep=linksFrom(new Set(tree.ids.filter(n=>n!==id)))
  return {remove:true,path:tree.ids.filter(n=>!keep.has(n)),ids:tree.ids.filter(n=>keep.has(n))}
 }
 const path=pathTo(tree.ids,id)
 return {remove:false,path,ids:tree.ids.concat(path)}
}
export function price(base){
 const n=base-3
 return base>=baseLimit?0:1500+500*n+250*n*n
}
export function buyPoint(p){
 const {cost,canBuy}=pointProgress(p)
 if(!canBuy)return false
 const tree=constellation(p)
 p.wallet-=cost
 p.tree={...tree,points:tree.points+1}
 return true
}
export function allocate(p,ids){
 const tree={...constellation(p),ids}
 if(!valid(tree))return false
 p.tree=tree
 return true
}
