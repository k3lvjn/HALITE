import {fresh,unifyWeapons} from './forge.js'
import {stash,materialCount} from './loot.js'
import {openArmory} from './armory.js'
import {openPassives} from './passiveView.js'
import {save} from './saveSlots.js'

const topics=[
 ['Trang bị & nâng cấp','Đổi súng, bảo vệ và nâng sát thương'],
 ['Ghép súng','Giữ khẩu chính, ghép 9 khẩu cùng phẩm'],
 ['Cây kỹ năng','Học kỹ năng, hoàn điểm và mua thêm']
]
const $=s=>document.querySelector(s)
const act=name=>'[data-act="'+name+'"]'

// The actual workshop runs on a disposable inventory. Never pass the player's vault here.
function practiceVault(topic){
 const p=fresh()
 unifyWeapons(p)
 p.wallet=3000
 const rifle=p.loot.find(w=>w.id===2)
 const gun=id=>({id,t:0,rank:0,rolls:[2,0,1],signature:0,mods:[{k:0,q:0},{k:1,q:0}]})
 if(topic===0){
  stash(p,gun(2))
  // Keep both rifles visible on the first page of the phone inventory.
  p.loot=p.loot.filter(w=>w.id===2)
 }else if(topic===1){
  Object.assign(rifle,gun(2))
  for(let i=0;i<materialCount;i++)stash(p,gun(1+i%6))
 }
 return {p,save(){}}
}

export function installLessons(controls,newPlayer){
 const entry=$('#guide'),key='halite.practice.v1'
 let progress=0
 try{progress=Number(save.getItem(key))||0}catch{}
 const overlay=document.createElement('dialog')
 overlay.id='lesson'
 document.body.append(overlay)
 let continueTo=null,topic,index,steps,scene,practice,raf,previousTarget
 const observer=new ResizeObserver(schedule)
 function remember(value){
  progress=value
  try{save.setItem(key,String(value))}catch{}
  entry.classList.remove('newLesson')
 }
 function clear(){
  cancelAnimationFrame(raf)
  observer.disconnect()
  previousTarget=null
  overlay.close()
  if(scene){scene.close();scene.remove();scene=null}
  practice=null;continueTo=null
 }
 // Offer practice once, at the point of use. Returning players go straight in.
 function offer(button,id){
  const normal=button.onclick
  button.onclick=()=>{
   if(progress||!newPlayer){normal();return}
   remember(8)
   continueTo=normal
   overlay.className='lessonMenu'
   overlay.setAttribute('aria-label','Thử với đồ mẫu')
   overlay.innerHTML='<div class="lessonHeader"><h2>'+topics[id][0]+'</h2><button data-do="exit" aria-label="Đóng">×</button></div>'+
    '<p>Muốn tập thử từng bước? Bấm vào ô sáng để thực hành với đồ mẫu. Bài tập không tiêu linh hồn hay thay đổi kho thật.</p>'+
    '<button class="topic" data-do="'+id+'"><b>›</b><span>Tập thử<small>'+topics[id][1]+'</small></span></button>'+
    '<button data-do="continue">Bỏ qua · Vào '+button.textContent.trim()+'</button>'
   overlay.showModal()
  }
 }
 function menu(){
  clear()
  remember(progress|8)
  overlay.className='lessonMenu'
  overlay.setAttribute('aria-label','Hướng dẫn thực hành')
  overlay.innerHTML='<div class="lessonHeader"><div><small>HALITE　/　THỰC HÀNH</small><h2>Hướng dẫn tân thủ</h2></div><button data-do="exit" aria-label="Đóng">×</button></div>'+
   '<p>Dùng súng và linh hồn mẫu. Kho thật của bạn được giữ nguyên.</p>'+
   topics.map(([title,desc],i)=>'<button data-do="'+i+'" class="topic"><b>'+(progress&(1<<i)?'✓':'0'+(i+1))+'</b><span>'+title+'<small>'+desc+'</small></span>›</button>').join('')+
   '<button data-do="keys">Điều khiển & mẹo chơi　→</button>'
  overlay.showModal()
 }
 function begin(id){
  clear()
  topic=id;index=0;practice=practiceVault(topic)
  const {p}=practice
  const rifle=p.equipped[1]
  const mobileTree=document.body.classList.contains('mobile')
  steps=[
   [
    ['#homeArmory','Mở Trang bị','Mỗi loại súng có một ô riêng. Thử đổi khẩu Rifle của bạn.'],
    [act('show-'+p.serial),'Chọn khẩu vừa nhặt','Chọn Rifle #'+p.serial+' để so chỉ số. Số xanh là phần tăng so với khẩu đang dùng.'],
    [act('equip'),'Trang bị khẩu mới','Khẩu này sẽ thay Rifle cũ khi vào trận. Khẩu cũ vẫn nằm trong kho.'],
    [act('keep'),'Bảo vệ súng','Đánh dấu sao để tránh phân rã hoặc dùng nhầm làm nguyên liệu ghép.'],
    ['nav '+act('forge'),'Vào Xưởng nâng cấp','Khẩu bạn vừa trang bị vẫn đang được chọn.'],
    [act('focus-0'),'Chọn Sát thương +6%','Dùng 180 linh hồn mẫu, tỉ lệ 100%. Tự chọn chỉ số đắt hơn nâng ngẫu nhiên.'],
    ['.lootMod:not([hidden]) [data-act^="lock-"]','Khóa một dòng phụ','Súng đã lên +1 và có thêm một dòng. Khóa dòng muốn giữ để tránh tẩy nhầm.']
   ],[
    ['#homeForge','Mở Xưởng nâng cấp','Trong kho tập đã có đủ 10 khẩu. Bạn cũng có thể ghép ở mục Trang bị.'],
    [act('infuse'),'Giữ Rifle #'+rifle,'Súng đang chọn là khẩu chính. Ghép thêm 9 khẩu Common để lên Rare.'],
    [act('fill'),'Chọn nhanh nguyên liệu','Ưu tiên súng ít giá trị. Súng đang dùng, được bảo vệ hoặc có dòng khóa sẽ được bỏ qua.'],
    [act('merge'),'Kiểm tra rồi xác nhận','9 khẩu đã chọn sẽ mất. Khẩu chính giữ cấp, kỹ năng và các dòng cũ. Đây chỉ là kho tập.']
   ],[
    ['#passives','Mở Cây kỹ năng','Bạn có 3 điểm khởi đầu. Mỗi màn Sinh tồn vượt qua lần đầu cho thêm 1 điểm.'],
    ['[data-goal="4"]','Chọn nhánh Thành trì','Nhánh này giúp sống lâu hơn. Xem trước hướng nâng chưa tốn điểm.'],
    ['#ptLearn','Học Sinh lực','Dùng 1 điểm để tăng máu. Chọn nút xa hơn sẽ hiện tổng điểm cần cho cả đường.'],
    ['#ptUndo','Thử hoàn tác','Lấy lại điểm vừa dùng miễn phí. Bạn có thể đổi hướng nâng sau này.'],
    ...(mobileTree?[['#ptBuyTab','Mở mục Mua điểm','Ở đây bạn có thể kiểm tra giá và điều kiện mở lần mua tiếp theo.']]:[]),
    ['#ptBuy','Mua thêm 1 điểm','Thử dùng 1.500 linh hồn mẫu. Giá tăng sau mỗi lần mua và các lượt sau mở dần theo màn.']
   ]
  ][topic]
  overlay.className='lessonStep'
  overlay.setAttribute('aria-label',topics[topic][0])
  overlay.innerHTML='<button class="spot" data-do="advance" aria-describedby="lessonText"></button><section aria-live="polite"><div><small></small><button data-do="exit">Bỏ qua</button></div><h3></h3><p id="lessonText"></p><footer></footer></section>'
  overlay.showModal()
  show()
 }
 function show(){
  const step=steps[index],box=overlay.querySelector('section')
  const finished=!step
  if(finished)remember(progress|(1<<topic))
  overlay.classList.toggle('complete',finished)
  box.querySelector('small').textContent=(finished?'KHO TẬP':'BẤM VÀO Ô SÁNG')+'　·　'+Math.min(index+1,steps.length)+' / '+steps.length
  box.querySelector('h3').textContent=finished?'Đã tập xong · '+topics[topic][0]:step[1]
  box.querySelector('p').textContent=finished?[
   'Rifle đã lên +1 và được bảo vệ. Khi chơi thật, nhặt hạt hoặc phân rã súng thừa để kiếm linh hồn.',
   'Rifle đã lên Rare và nhận thêm một dòng phụ. Ghép nhanh sẽ chọn sẵn nguyên liệu cho bạn kiểm tra.',
   'Bạn đã có 4 điểm trong bài tập. Có thể mua tối đa 12 điểm ngoài điểm khởi đầu và thưởng qua màn.'
  ][topic]:step[2]
  box.querySelector('[data-do=exit]').textContent=finished?'Đóng':'Bỏ qua'
  box.querySelector('footer').innerHTML=finished?'<button data-do="menu">Các bài tập</button>'+(topic<2?'<button data-do="'+(topic+1)+'">Tiếp · '+topics[topic+1][0]+'</button>':'<button data-do="exit">Về menu</button>'):''
  const spot=overlay.querySelector('.spot')
  spot.hidden=finished
  observer.disconnect()
  if(finished){box.querySelector('footer button').focus();return}
  spot.setAttribute('aria-label',step[1])
  previousTarget=null
  position()
  observer.observe(box)
  spot.focus({preventScroll:true})
 }
 function schedule(){
  cancelAnimationFrame(raf)
  if(overlay.open&&overlay.className==='lessonStep')raf=requestAnimationFrame(position)
 }
 function target(){
  return (scene||document).querySelector(steps[index][0])
 }
 function position(){
  if(!overlay.open||overlay.className!=='lessonStep')return
  const el=target(),box=overlay.querySelector('section'),spot=overlay.querySelector('.spot')
  if(!el||el.disabled||!el.offsetWidth){menu();return}
  if(el!==previousTarget){
   previousTarget=el;observer.observe(el)
   el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
  }
  const r=el.getBoundingClientRect(),w=overlay.clientWidth,h=overlay.clientHeight
  Object.assign(spot.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})
  const bw=box.offsetWidth,bh=box.offsetHeight
  let x=r.left+(r.width-bw)/2,y=r.top>h-r.bottom?r.top-bh-16:r.bottom+16
  if(Math.max(r.top,h-r.bottom)<bh+24){
   x=r.left>w-r.right?r.left-bw-14:r.right+14
   y=(h-bh)/2
  }
  box.style.left=Math.max(8,Math.min(w-bw-8,x))+'px'
  box.style.top=Math.max(6,Math.min(h-bh-6,y))+'px'
 }
 function advance(){
  const el=target()
  if(!el||el.disabled)return menu()
  if(!index){
   // Opening the home button normally would use the real save.
   if(topic===2)openPassives(practice)
   else openArmory(practice,2,()=>{},topic===1)
   scene=$(topic===2?'#passiveTree':'#armory')
   overlay.close();overlay.showModal()
  }else el.click()
  index++
  show()
 }
 overlay.onclick=e=>{
  const cmd=e.target.closest('button')?.dataset.do
  if(cmd==='advance')advance()
  else if(cmd==='menu')menu()
  else if(cmd==='exit')clear()
  else if(cmd==='continue'){const next=continueTo;clear();next()}
  else if(cmd==='keys'){clear();controls()}
  else if(cmd!==undefined)begin(Number(cmd))
 }
 overlay.oncancel=e=>{e.preventDefault();clear()}
 addEventListener('resize',()=>{previousTarget=null;schedule()})
 addEventListener('keydown',e=>{if(overlay.open)e.stopImmediatePropagation()},true)
 offer($('#homeArmory'),0);offer($('#homeForge'),1);offer($('#passives'),2)
 entry.classList.toggle('newLesson',!progress)
 entry.onclick=menu
}
