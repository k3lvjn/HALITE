import {masteryAt,masteryPool,masteryCard,masteryText} from './mastery.js'
import {branches,pathInfo,report,evolved} from './progression.js'
import {skillArt} from './skillArt.js'
import {initBuild,equipBuild,styleChoices,weaponOf,skillLimit,requiredCard,suggested,variantChoices,buildCard,buildInfo,paired} from './builds.js'
const groups=['Đường đạn','Nguyên tố','Sinh lực','Đồng hành','Dung hợp']
const colors=['#ffaf73','#93deff','#6cf3ba','#dab1ff','#ffd877']
export const rayPower=n=>(1+.75*n/(n+3))/(1+n)
export const skills=[
 ['multi','Phân luồng',11,'Chia sát thương cho các tia. Tối đa 159% sát thương gốc nếu trúng đủ 12 tia','⋔'],
 ['power','Quá tải',50,'+13% sát thương cơ bản','✦'],
 ['speed','Gia tốc',50,'+7% tốc độ bắn','»'],
 ['crit','Chí mạng',50,'+5% tỷ lệ chí mạng · 200% sát thương, 230% khi ngồi (tối đa 100%)','✧'],
 ['pierce','Xuyên phá',50,'Xuyên thêm 1 mục tiêu','↠'],
 ['bounce','Phản xạ',50,'Nảy thêm 1 lần sang mục tiêu gần','↯'],
 ['split','Vỡ mảnh',4,'Lần chạm đầu tách thêm 1 tia gây 20% sát thương','⋎'],
 ['giant','Đại cầu',50,'+20% kích thước đến cấp 5, sau đó tăng nhẹ mỗi cấp','◉'],
 ['boomerang','Đạn hồi',50,'Đạn chính quay về, thêm 12% sát thương gốc cho lượt về','↶'],
 ['seek','Dẫn đường',50,'Tăng lực chuyển hướng về mục tiêu phía trước','◎'],
 ['fire','Hỏa diễm',50,'Thiêu đốt trong 2 giây, thêm 6 sát thương/giây','♨'],
 ['ice','Băng giá',50,'Làm chậm thêm 10% trong 1,6 giây (tối đa 85%)','❄'],
 ['bolt','Sét nối',5,'Sét lan thêm 1 mục tiêu, gây 18% sát thương','ϟ'],
 ['venom','Độc tố',50,'Tích độc 4 giây, thêm 1 tầng tối đa','☣'],
 ['gem','Mầm tinh thể',50,'Mỗi 3 loạt trúng gây nổ, thêm 14 sát thương','♦'],
 ['leech','Hút máu',50,'Hút 0,15% sát thương đạn chính. Tổng tối đa 1% và 1 máu/giây','♥'],
 ['regen','Tái tạo',50,'Hồi thêm 1 máu mỗi giây','✚'],
 ['armor','Giáp thạch anh',50,'Giảm thêm 6% sát thương nhận vào (tối đa 85%)','⬡'],
 ['moveSpeed','Tốc độ di chuyển',50,'+6% tốc độ đến cấp 5, sau đó +1,5% mỗi cấp','»'],
 ['vitality','Sinh lực',50,'+15 máu tối đa và hồi 15 máu','♥'],
 ['dash','Tích lượt lướt',2,'Thêm 1 lượt lướt dự trữ, hồi từng lượt sau 2,1 giây','◈'],
 ['dashRange','Lướt xa',50,'+15% khoảng cách lướt đến cấp 3, sau đó +3% mỗi cấp','↔'],
 ['pickup','Tầm thu nhặt',50,'+20% bán kính hút hạt kinh nghiệm và linh hồn','↔'],
 ['dashHit','Lướt xung kích',50,'+35 sát thương mỗi cấp lên từng quái lướt qua, một lần mỗi lượt','✦'],
 ['drone','Drone hộ vệ',4,'Thêm 1 drone tự động bắn mỗi 0,85 giây','✥'],
 ['orbit','Quỹ đạo',5,'Thêm 1 tinh thể bay quanh người, gây sát thương khi chạm','☄'],
 ['nova','Sóng xung kích',50,'Mỗi 4 giây phát xung, thêm 17 sát thương và 0,45 m (tối đa 12 m)','◌']
].map(([id,name,max,desc,icon],i)=>({id,name,max,desc,icon,group:i<10?0:i<15?1:i<24?2:3}))
export const fusions=[
 ['magma','Dung nham','fire','gem','Tinh thể vỡ gây bỏng trong bán kính 2 m.','#ff6835'],
 ['storm','Bão tuyết','ice','bolt','Các mục tiêu trúng sét lan cũng bị làm chậm trong 1,6 giây.','#70ccff'],
 ['blight','Sương độc','ice','venom','Đủ 3 tầng độc sẽ đóng băng trong 0,5 giây, hồi sau 3 giây.','#61e6c9'],
 ['glacier','Băng tinh','ice','gem','Tinh thể vỡ đóng băng các mục tiêu xung quanh trong 0,5 giây.','#b8ecff'],
 ['shock','Lôi độc','bolt','venom','Sét lan truyền thêm một tầng độc cho từng mục tiêu trúng sét.','#ddff61'],
 ['spore','Độc tinh','venom','gem','Tinh thể vỡ phát tán 2 tầng độc quanh mục tiêu.','#cc83ff'],
 ['plasma','Bão plasma','fire','bolt','Sét lan gây thêm thiêu đốt.','#ffae55'],
 ['frost','Sốc nhiệt','ice','fire','Mục tiêu bị thiêu và làm chậm đóng băng 0,7 giây mỗi 3 giây.','#81cfff'],
 ['prism','Lăng kính','gem','bolt','Tinh thể vỡ phóng thêm 3 tia sét.','#ff9ce8'],
 ['toxic','Hỏa độc','venom','fire','Đủ 3 tầng độc gây nổ và tiêu hao độc.','#a9f151']
].map(([id,name,a,b,desc,color])=>({id,name,a,b,desc,color,max:1,group:4,icon:'✺'}))
export const fusionFor=(a,b)=>fusions.find(f=>f.a===a&&f.b===b||f.a===b&&f.b===a)
export const elementLevel=20,fusionLevel=40
export const elements=skills.filter(s=>s.group===1)
export const hues={normal:'#ffe4a7',fire:'#ff893f',ice:'#78efff',bolt:'#b5a1ff',venom:'#b4f74c',gem:'#ff8fc9'}
for(const f of fusions)hues[f.id]=f.color
const descriptions={
 fire:'Thiêu đốt trong 2 giây, gây 6 sát thương mỗi giây.',
 ice:'Làm chậm 10% trong 1,6 giây.',
 bolt:'Sét lan sang 1 quái gần đó, gây 18% sát thương.',
 venom:'Tích tối đa 3 tầng độc trong 4 giây. Mỗi tầng gây 6 sát thương mỗi giây.',
 gem:'Mỗi 3 loạt trúng, tinh thể vỡ gây 14 sát thương diện rộng.'
}
export function elementMenu(g){
 const prompt=g.element?'Chọn nguyên tố thứ hai để xem kết quả dung hợp. Cả hai vẫn có thể nâng cấp.':'Chọn nguyên tố đầu tiên. Đến cấp 40, chọn thêm một nguyên tố để dung hợp.'
 return '<div class="elementGrid">'+g.choices.map(s=>'<button data-go="element-'+s.id+'" aria-pressed="false" style="--hue:'+hues[s.id]+'">'+skillArt(s)+'<b>'+s.name+'</b>'+(s.result?'<small style="color:'+s.result.color+'">'+s.result.name+'</small>':'')+'</button>').join('')+'</div><div id="elementInfo" aria-live="polite">'+prompt+'</div><button id="bindElement" class="primary" data-go="bind" disabled>Xác nhận</button>'
}
export function elementInfo(id){return descriptions[id]}
export const catalog=[...skills,...fusions]
const rarity=['Thường','Hiếm','Sử thi','Huyền thoại','Thần thoại']
const tones=['#78efa9','#63c8ff','#d598ff','#ffae57','#ff6b91']
const reserve=[['mend','Hồi phục','Hồi 35 máu'],['boost','Cường hóa','+3 sát thương'],['bonus','Chiến tích','+500 điểm']].map(([id,name,desc])=>({id,name,desc,group:2,icon:'✧',max:Infinity}))
export function initSkills(g){
 initBuild(g)
 Object.assign(g,{mastery:{},element:null,secondElement:null,fusion:null,selectingElement:false,bonusPower:0,parts:0,healing:0,links:[],companions:[],nextPulse:0})
 g.novaWave=null;g.branches=[];g.damageLog={};g.runes=[];g.ultimateAt=0
 const commonChance=.67-(g.campaign?.passive?.rarity||0)/100
 const baseHP=100+(g.campaign?.passive?.hp||0)+(g.heroSpec?.passive?.hp||0)+(g.campaign?.stats?.[3]||0)
 g.hero.max=baseHP;g.dashStock=1;g.dash=0
 const r=g.ranks
 g.rerolls=3+(g.campaign?.passive?.reroll||0)
 const seen=new Set()
 g.reroll=()=>{
  if(!g.rerolls||!g.hasAlternatives||!g.choices.length||g.selectingElement||g.branching||g.choices[0]?.style||g.choices[0]?.special)return false
  draw(g.choices)
  g.rerolls--
  return true
 }
 function draw(previous=[]){
  if(!previous.length)seen.clear()
  for(const s of previous)seen.add(s.id)
  g.hasAlternatives=false
  if(g.endless&&g.level===5&&!g.build){
   g.choices=styleChoices(weaponOf(g))
   return
  }
  if(g.endless&&((g.level>=elementLevel&&!g.element)||(g.level>=fusionLevel&&!g.secondElement))){
   g.selectingElement=true
   g.choices=elements.filter(s=>s.id!==g.element).map(s=>({...s,gain:1,result:fusionFor(g.element,s.id)}))
   return
  }
  if(g.endless&&g.element&&g.branches.length<2&&g.level>=25+5*g.branches.length){
   g.branching=true
   g.choices=branches.filter(s=>!g.branches.includes(s.id))
   return
  }
  const picks=[]
  const pool=catalog.filter(s=>(!g.endless||(!s.a&&(s.group!==1||s.id===g.element||s.id===g.secondElement)))&&(r[s.id]||0)<skillLimit(g,s)&&(!s.a||(r[s.a]>=3&&r[s.b]>=3)))
  if(!pool.length&&g.endless){
   const mastery=masteryPool(g,skills.map(s=>({...s,max:skillLimit(g,s)})))
   if(mastery.length>=3)pool.push(...mastery)
  }
  g.hasAlternatives=pool.length>3
  const required=requiredCard(g,previous,pool)
  if(!previous.length&&g.level>=(g.nextVariant||0))picks.push(...variantChoices(g))
  if(picks.length)g.hasAlternatives=false
  // Never spend a redraw on a card we've already seen if there is a fresh one.
  const fresh=pool.filter(s=>!seen.has(s.id))
  const older=pool.filter(s=>seen.has(s.id)&&!previous.some(p=>p.id===s.id))
  while(picks.length<3){
   const candidates=fresh.length?fresh:older.length?older:pool
   const fusion=candidates.find(s=>s.a)
   const extra=!previous.length&&g.endless&&(picks.length===0&&required||suggested(g,candidates,picks.length))
   const s=extra||fusion||candidates[Math.floor(Math.random()*candidates.length)]||reserve.find(s=>!picks.some(p=>p.id===s.id))
   if(candidates!==pool)candidates.splice(candidates.indexOf(s),1)
   if(pool.includes(s))pool.splice(pool.indexOf(s),1)
   if(s.mastery){picks.push(s);continue}
   const u=Math.random(),tier=s.id==='multi'?0:s.a?4:!isFinite(s.max)?0:u<commonChance?0:u<.9?1:u<.975?2:u<.996?3:4
   const max=skillLimit(g,s),gain=Math.min(s.id==='multi'?1:tier+1,max-(r[s.id]||0))
   const base=weaponOf(g)===4?5:1
   picks.push({...s,tier,gain,max,...(s.id==='multi'?{desc:'Mỗi loạt từ '+(base+(r.multi||0))+' lên '+(base+(r.multi||0)+1)+' tia · rộng hơn, yếu hơn mỗi tia'}:{})})
  }
  g.choices=picks
  if(!previous.length&&!g.rewardSite&&g.build&&!paired(g)&&(g.ranks[g.build.a]||g.ranks[g.build.b])&&picks.some(s=>
   !g.ranks[s.id]&&(s.id===g.build.a||s.id===g.build.b)))g.comboOffered=true
 }
 function apply(s){
  if(s.style){equipBuild(g,s);return}
  if(s.special){g.specialties[s.key]=s.id;return}
  if(s.mastery){
   const id=s.mastery
   g.mastery[id]=masteryAt(id,(g.mastery[id]?.rank||0)+1)
   return
  }
  if(g.branching&&branches.includes(s)){
   g.branches.push(s.id);g.branching=false
   return
  }
  if(g.endless){
   if(s.a||fusions.some(f=>f.id===s.id))return
   if(elements.some(e=>e.id===s.id)){
    if(g.selectingElement){
     if(!g.element)g.element=s.id
     else{
      const f=fusionFor(g.element,s.id)
      if(!f||g.secondElement||g.level<fusionLevel)return
      g.secondElement=s.id;g.fusion=f;r[f.id]=1
     }
     g.selectingElement=false
    }else if(s.id!==g.element&&s.id!==g.secondElement)return
   }
  }
  if(s.id==='mend')g.hero.hp=Math.min(g.hero.max,g.hero.hp+35)
  else if(s.id==='boost')g.bonusPower+=3
  else if(s.id==='bonus')g.score+=500
  else{
   r[s.id]=(r[s.id]||0)+s.gain
   if(g.choices?.includes(s))g.picks[s.id]=(g.picks[s.id]||0)+1
  }
  if(s.id==='vitality'){
   g.hero.max=baseHP+15*r.vitality+(g.runes[3]?10:0)
   g.hero.hp=Math.min(g.hero.max,g.hero.hp+15*s.gain)
  }
  if(s.id==='dash'){
   if(r.dash===s.gain&&g.dash>0)g.dashStock=0
   g.dashStock+=s.gain
  }
  g.power=28*(1+.13*(r.power||0))+g.bonusPower
  g.interval=.12/(1+.07*(r.speed||0))
  // Trần giảm 85% sát thương để khi armor lên cấp cao không bị âm (hồi máu ngược).
  g.armor=Math.max(.15,1-.06*(r.armor||0))
 }
 return {draw,apply}
}
export function summary(g){
 if(!g.endless)return ''
 const learned=skills.filter(s=>g.mastery?.[s.id])
 const mastery=learned.length?'<h3>Tinh thông trong trận</h3>'+learned.map(s=>{
  const rank=g.mastery[s.id].rank
  return '<p><b>'+s.name+' · '+rank+'</b><br>'+masteryText(s.id,rank)+'</p>'
 }).join(''):''
 return buildInfo(g,skills)+pathInfo(g)+report(g)+mastery+'<div class="build">'+catalog.filter(s=>g.ranks[s.id]).map(s=>'<span style="color:'+colors[s.group]+'">'+skillArt(s)+' '+s.name+' ×'+g.ranks[s.id]+'</span>').join('')+'</div>'
}
export function cards(g){
 if(g.selectingElement)return elementMenu(g)
 if(g.branching){
  const path=g.build?' · '+g.build.name:''
  return '<p>Chọn hai nhánh ở cấp 25 và 30'+path+'</p>'+g.choices.map((s,i)=>{
   const result=evolved({branches:[...g.branches,s.id]})
   const tip={'Địa chấn':'Nổ rộng 3 m','Săn đuổi':'Vệt lướt gây gấp đôi sát thương','Phá thành':'Tăng sát thương lên tinh anh và boss lên 25%'}[result]
   const interaction=s.id==='burst'?'Một loạt nhiều tia vẫn tính một lần.':s.id==='trail'?'Dùng Space để đặt vệt dưới chân địch.':'Ưu tiên bắn trực tiếp vào mục tiêu lớn.'
   return '<button class="choice" data-go="skill-'+s.id+'"><b>'+(i+1)+' · '+s.name+'</b><small>'+s.desc+' '+(tip?'→ '+result+' · '+tip:interaction)+'</small></button>'
  }).join('')
 }
 const reroll='<button class="refreshSkills" data-go="reroll" '+(g.rerolls&&g.hasAlternatives?'':'disabled')+'><kbd>R</kbd>'+(g.hasAlternatives?'Làm mới':'Không còn thẻ khác')+' · Còn '+g.rerolls+' lượt</button>'
 return '<div class="deck">'+g.choices.map((s,i)=>{
  if(s.style||s.special)return buildCard(s,i,skills)
  if(s.mastery)return masteryCard(g,s,i)
  const rank=g.ranks[s.id]||0
  const match=!rank&&g.build&&!paired(g)&&[g.build.a,g.build.b].includes(s.id)
  const synergy=!g.endless&&fusions.find(f=>[f.a,f.b].includes(s.id)&&!g.ranks[f.id]&&g.ranks[f.a===s.id?f.b:f.a])
  return '<div class="offer" style="--tone:'+tones[s.tier]+'"><button class="take" data-go="skill-'+s.id+'"><kbd>'+(i+1)+'</kbd>'+skillArt(s)+'<div><small>'+groups[s.group]+' / '+rarity[s.tier]+'</small><b>'+s.name+(isFinite(s.max)?' <i class="rankStep">'+rank+' → '+(rank+s.gain)+'/'+s.max+'</i>':'')+'</b><span>'+s.desc+(s.gain>1?' mỗi cấp':'')+'</span>'+(match?'<em>◆ '+g.build.name+(g.ranks[g.build.a]||g.ranks[g.build.b]?' · Đủ cặp':'')+'</em>':synergy?'<em>◆ '+synergy.name+' · cả hai đạt cấp 3</em>':'')+'</div></button></div>'
 }).join('')+'</div>'+(g.choices[0]?.style?'<div class="buildHint">Chọn một lối chơi cho trận này · Không tốn lượt làm mới</div>':g.choices[0]?.special?'<div class="buildHint">Chọn biến thể hoặc lấy thẻ thường để bỏ qua.</div>':reroll)
}
