import {mobile} from './mobile.js'
import {baseGear,bestGear,grades,shades,lines,steps} from './forge.js'
import {playSFX} from './audio.js'
import {fusionTotal,materialCount,fusionCandidates,focusCost,protectedGun,confirmSalvage,infuse,infusionCost,signatures,signatureTier,picked,title,gunStats,improve,upgradeCost,chances,chooseGun,recast,rerollCost,salvage,recycle,recycleMany} from './loot.js'
import {openPassives} from './passiveView.js'
import {preview,profiles,tuningFor} from './weaponTuning.js'
import {rackArt} from './loadoutBar.js'
import {runPoses} from './runPoses.js'
import {label,traits} from './traits.js'

const money=n=>'◆ '+n.toLocaleString('vi')
const num=n=>n.toLocaleString('vi',{maximumFractionDigits:2})
const button=(id,text,no=false)=>'<button data-act="'+id+'" '+(no?'disabled':'')+'>'+text+'</button>'
const pager=key=>'<div class="gunPager" data-pages="'+key+'" hidden><button aria-label="Trang trước" data-act="prev-'+key+'">‹</button><span aria-live="polite"></span><button aria-label="Trang sau" data-act="next-'+key+'">›</button></div>'
export function openArmory(vault,start,finish,forge=false){
 const p=vault.p,dialog=document.createElement('dialog')
 dialog.id='armory'
 dialog.setAttribute('aria-label','Kho vũ khí')
 dialog.innerHTML='<header><h2>Vũ khí</h2><nav>'+button('inventory','Trang bị')+button('forge','Xưởng nâng cấp')+button('tree','Cây kỹ năng')+'</nav><b></b>'+button('exit','Đóng　×')+'</header><div class="lootWrap"><div class="inventory"><div class="invBar"><select aria-label="Lọc súng"><option value="0">Tất cả súng</option><option value="-1">Đang trang bị</option><option value="-2">Đã nâng cấp</option><option value="-3">Đã bảo vệ / khóa</option><option value="-4">Có thể phân rã</option>'+runPoses.slice(1).map((s,i)=>'<option value="'+(i+1)+'">'+s+'</option>').join('')+'</select>'+button('bulk','Chọn phân rã')+'</div><div class="bulkBar" hidden></div><div class="items"></div><div class="bulkFoot" hidden></div></div><div class="specs"></div></div>'
 document.body.append(dialog)
 const list=dialog.querySelector('.items'),details=dialog.querySelector('.specs'),filter=dialog.querySelector('select')
 const bulkBtn=dialog.querySelector('[data-act=bulk]'),bulkBar=dialog.querySelector('.bulkBar'),bulkFoot=dialog.querySelector('.bulkFoot')
 const wideBag=document.createElement('button')
 wideBag.dataset.act='wideBag'
 filter.after(wideBag)
 function layout(mode=''){
  dialog.dataset.wide=mode
  wideBag.innerHTML=mode==='bag'?'‹ Thu gọn':'⤢ <span>Mở rộng</span>'
  wideBag.title=mode==='bag'?'Thu gọn':'Mở rộng kho súng'
  wideBag.setAttribute('aria-label',wideBag.title)
  wideBag.setAttribute('aria-expanded',String(mode==='bag'))
  const expand=details.querySelector('[data-act=wideBench]')
  if(expand){
   expand.textContent=mode==='bench'?'‹ Thu gọn':'⤢ Mở rộng'
   expand.setAttribute('aria-expanded',String(mode==='bench'))
  }
 }
 layout()
 // Keep the current row in view after a resize, lock or reroll.
 const pages={stats:0,mods:0}
 let pageGun=null
 let invPage=0,invSize=1,invCount=0,inventoryRows=[]
 let observer
 function paginate(){
  if(!list.isConnected)return
  if(!mobile||!list.clientWidth||!list.clientHeight)return
  const wide=dialog.dataset.wide==='bag'
  const cols=Math.min(10,Math.max(1,Math.floor(list.clientWidth/(wide?112:85))))
  const lines=Math.max(1,Math.floor((list.clientHeight+4)/(wide?98:80)))
  const first=invPage*invSize
  invSize=cols*lines
  invCount=Math.max(1,Math.ceil(inventoryRows.length/invSize))
  invPage=Math.min(Math.floor(first/invSize),invCount-1)
  list.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))'
  list.style.gridTemplateRows='repeat('+lines+',minmax(0,1fr))'
  // Render just the current page, even if a save contains hundreds of guns.
  list.innerHTML=inventoryRows.slice(invPage*invSize,(invPage+1)*invSize).map(row).join('')
  const bar=dialog.querySelector('.bagPages')
  bar.querySelector('span').textContent=(invPage+1)+' / '+invCount
  bar.firstElementChild.disabled=!invPage
  bar.lastElementChild.disabled=invPage+1>=invCount
 }
 if(mobile){
  list.insertAdjacentHTML('afterend','<div class="bagPages"><button aria-label="Trang trước" data-act="earlier">‹</button><span></span><button aria-label="Trang sau" data-act="later">›</button></div>')
  observer=new ResizeObserver(paginate)
  observer.observe(list)
  dialog.querySelector('nav [data-act=inventory]').textContent='Trang bị'
  dialog.querySelector('nav [data-act=forge]').textContent='Xưởng nâng cấp'
  dialog.querySelector('nav [data-act=tree]').textContent='Cây kỹ năng'
 }

 function fitRows(box,step=0){
  const key=box.dataset.rows,nav=details.querySelector('[data-pages="'+key+'"]')
  if(!nav||!box.childElementCount)return
  const rows=Array.from(box.children)
  const height=parseFloat(getComputedStyle(box).gridAutoRows)
  const cols=key==='mods'&&getComputedStyle(box).getPropertyValue('--mod-cols').trim()==='2'?2:1
  const size=height?cols*Math.max(1,Math.floor(box.getBoundingClientRect().height/height)):rows.length
  const count=Math.ceil(rows.length/size)
  const page=Math.max(0,Math.min(count-1,Math.floor(pages[key]/size)+step))
  pages[key]=page*size
  rows.forEach((row,i)=>{row.hidden=Math.floor(i/size)!==page})
  nav.hidden=count===1
  nav.querySelector('span').textContent=(page+1)+' / '+count
  nav.firstElementChild.disabled=page===0
  nav.lastElementChild.disabled=page===count-1
 }
 const sizing=new ResizeObserver(entries=>{
  for(const {target} of entries)if(target.isConnected){
   if(target.classList.contains('materials'))drawMaterials()
   else fitRows(target)
  }
 })
 let w=picked(p,start)||p.loot?.[0],selected=start,confirm=false
 // Chế độ chọn nhiều súng để phân rã hàng loạt tại khu vực danh sách.
 let salvageMode=false,bulkConfirm=false
 const bulkSelected=new Set()
 // Manual selections are pinned. After salvage return to the location the
 // player picked from, then walk upwards without promoting each neighbour.
 let pinned=w,beforePin=null
 const describe=a=>'<span style="color:'+shades[a.t]+'">'+grades[a.t]+'</span> · '+title(a)
 function state(a){
  const equipped=p.equipped?.[a.id-1]===a.uid
  const locked=a.keep||a.mods.some(m=>m.lock)
  const priority=pinned===a?0:equipped&&a.id===selected?1:locked?2:a.rank>0?3:equipped?4:5
  const border=w===a?(forge?'forge':'show'):locked?'locked':equipped?'worn':a.rank?'raised':''
  return {gun:a,equipped,locked,priority,border}
 }
 function filtered(){
  const k=+filter.value
  return (p.loot||[]).filter(a=>k===-1?picked(p,a.id)===a:k===-2?a.rank>0:k===-3?a.keep||a.mods.some(m=>m.lock):k===-4?!protectedGun(p,a):!k||a.id===k)
   .map(state).sort((a,b)=>a.priority-b.priority)
 }
 function syncBulk(rows){
  const allowed=new Set(rows.map(r=>r.gun).filter(a=>!protectedGun(p,a)))
  for(const gun of [...bulkSelected])if(!allowed.has(gun))bulkSelected.delete(gun)
  if(!bulkSelected.size)bulkConfirm=false
  return rows.map(r=>r.gun).filter(a=>allowed.has(a))
 }
 function blockReason(a,equipped){
  if(equipped)return 'Đang dùng'
  if(a.keep)return '★ Bảo vệ'
  if(a.mods.some(m=>m.lock))return 'Khóa dòng'
  if(!a.mods.length)return 'Cơ bản'
  return ''
 }
 function row({gun:a,equipped,locked,border}){
  const isPicked=salvageMode&&bulkSelected.has(a)
  const blocked=salvageMode&&protectedGun(p,a)
  const valuable=isPicked&&confirmSalvage(a)
  const marks=[]
  if(salvageMode){
   const why=blockReason(a,equipped)
   if(why)marks.push(why)
   else if(valuable)marks.push('Giá trị cao')
   else if(isPicked)marks.push('Sẽ phân rã')
   else if(a.rank)marks.push(a.rank===10?'Tối đa':'+'+a.rank)
  }else{
   if(w===a&&!mobile)marks.push('Đang chọn')
   if(equipped)marks.push('Đang dùng')
   if(locked)marks.push(a.keep?'★ Bảo vệ':'Khóa dòng')
   if(mobile&&w===a&&!marks.length)marks.push('Đang chọn')
   if(a.rank&&!equipped&&!locked&&a!==w)marks.push(a.rank===10?'Tối đa':'Đã nâng cấp')
  }
  const sig=signatures[a.signature]?.[0]||''
  const shortInfo=(a.factory&&!a.mods.length?'Xưởng · 0 dòng':a.mods.length+' dòng'+(sig?' · '+sig:''))
  const fullTip='#'+a.uid+' · '+grades[a.t]+' · '+title(a)+' · '+a.mods.length+' dòng · '+(a.factory?'Xưởng':'Nhặt')+(sig?' · '+sig:'')+' · Phân rã +'+money(salvage(a))
  const classes=['gunCard']
  if(isPicked)classes.push('isPicked')
  if(valuable)classes.push('isValuable')
  if(blocked)classes.push('isBlocked')
  const pressed=salvageMode?isPicked:(w===a)
  const mark=salvageMode?(isPicked?(valuable?'warn':'scrap'):(blocked?'':border)):border
  const headRight=salvageMode
   ?(blocked?'<span class="gunLock" aria-hidden="true">🔒</span>':'<span class="gunPick" aria-hidden="true">'+(isPicked?'✓':'')+'</span>')
   :w===a?'<span class="gunCheck">✓</span>':''
  return '<button class="'+classes.join(' ')+'" data-act="show-'+a.uid+'" data-mark="'+mark+'" style="--rarity:'+shades[a.t]+'" aria-pressed="'+pressed+'" title="'+fullTip+'" '+(blocked?'disabled':'')+'>'+
   '<span class="cardTop"><span class="gunId">#'+a.uid+(salvageMode&&!blocked?' · +'+money(salvage(a)):'')+'</span>'+headRight+'</span>'+
   rackArt(a.id)+
   '<span class="gunMeta"><span class="gunTitle"><span style="color:'+shades[a.t]+'">'+grades[a.t]+'</span> · '+title(a)+'</span>'+
   '<small>'+shortInfo+'</small>'+
   (marks.length?'<span class="gunFlags">'+marks.join(' · ')+'</span>':'')+'</span></button>'
 }
 function renderBulkChrome(rows,salvageable){
  bulkBtn.setAttribute('aria-pressed',String(salvageMode))
  bulkBtn.textContent=salvageMode?'Hủy chọn':'Chọn phân rã'
  bulkBtn.disabled=!salvageMode&&!salvageable.length
  bulkBar.hidden=!salvageMode
  bulkFoot.hidden=!salvageMode
  dialog.classList.toggle('bulkMode',salvageMode)
  if(!salvageMode)return
  const pickedList=[...bulkSelected]
  const totalGain=pickedList.reduce((sum,a)=>sum+salvage(a),0)
  const valuable=pickedList.filter(confirmSalvage)
  const tierButtons=grades.map((name,t)=>{
   const group=salvageable.filter(a=>a.t===t)
   if(!group.length)return ''
   const allPicked=group.length>0&&group.every(a=>bulkSelected.has(a))
   const somePicked=!allPicked&&group.some(a=>bulkSelected.has(a))
   return '<button class="'+(somePicked?'isPartial':'')+'" data-act="bulkTier-'+t+'" style="--rarity:'+shades[t]+'" aria-pressed="'+allPicked+'" '+(group.length?'':'disabled')+'>'+name+' ('+group.length+')</button>'
  }).join('')
  bulkBar.innerHTML='<div class="bulkTiers">'+tierButtons+'</div><div class="bulkQuick">'+
   button('bulkAll','Tất cả ('+salvageable.length+')',!salvageable.length||pickedList.length===salvageable.length)+
   button('bulkClear','Bỏ chọn',!pickedList.length)+'</div>'
  if(bulkConfirm&&pickedList.length){
   const previewIds=valuable.slice(0,6).map(a=>'#'+a.uid).join(', ')+(valuable.length>6?' +'+(valuable.length-6)+' khẩu':'')
   bulkFoot.innerHTML='<div class="bulkPrompt" role="alertdialog" aria-label="Xác nhận phân rã nhiều">'+
    '<p>Phân rã vĩnh viễn <b>'+pickedList.length+'</b> khẩu (+'+money(totalGain)+')?'+
    (valuable.length?' <strong class="valuable">Có '+valuable.length+' khẩu giá trị cao: '+previewIds+'.</strong>':'')+'</p>'+
    '<div class="bulkActions">'+button('bulkYes','Xác nhận phân rã',Boolean(vault.warning))+button('bulkNo','Hủy')+'</div></div>'
  }else{
   bulkFoot.innerHTML='<div class="bulkSummary" role="status"><span>'+(pickedList.length?'Đã chọn <b>'+pickedList.length+'</b> khẩu · +'+money(totalGain):'Chọn súng hoặc phẩm chất cần phân rã')+'</span>'+
    (valuable.length?'<strong class="valuable">Có '+valuable.length+' khẩu giá trị cao</strong>':'')+'</div>'+
    button('bulkScrap',pickedList.length?'Phân rã ('+pickedList.length+') · +'+money(totalGain):'Phân rã (0)',!pickedList.length||Boolean(vault.warning))
  }
 }
 function paintList(listScroll=list.scrollTop){
  const rows=filtered(),salvageable=syncBulk(rows)
  if(mobile)inventoryRows=rows
  else list.innerHTML=rows.map(row).join('')
  list.scrollTop=listScroll
  renderBulkChrome(rows,salvageable)
  if(mobile)paginate()
  return {rows,salvageable}
 }
 let materials=null,available=[],firstMaterial=0
 const materialCard=a=>'<button data-act="mat-'+a.uid+'" aria-pressed="'+materials.includes(a)+'" '+(materials.length===materialCount&&!materials.includes(a)?'disabled':'')+'>'+'<span class="matTick">'+(materials.includes(a)?'✓':'')+'</span>#'+a.uid+' · '+grades[a.t]+' · '+title(a)+' · '+(signatures[a.signature]?.[0]||'')+'<small>'+a.mods.map(label).join(' · ')+'</small></button>'
 function drawMaterials(step=0){
  const box=details.querySelector('.materials'),nav=details.querySelector('[data-pages=feed]')
  if(!materials||!box||!nav||!box.clientWidth)return
  const cols=Math.max(1,Math.floor(box.clientWidth/315))
  const lineHeight=35+15*Math.ceil(w.mods.length*21/Math.floor(box.clientWidth/cols/6.5))
  const size=cols*Math.max(1,Math.floor(box.clientHeight/lineHeight))
  const count=Math.max(1,Math.ceil(available.length/size))
  const page=Math.min(count-1,Math.max(0,Math.floor(firstMaterial/size)+step))
  firstMaterial=page*size
  box.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))'
  box.innerHTML=available.slice(firstMaterial,firstMaterial+size).map(materialCard).join('')
  nav.hidden=count<=1
  nav.querySelector('span').textContent=(page+1)+' / '+count
  nav.firstElementChild.disabled=page===0
  nav.lastElementChild.disabled=page===count-1
  if(step)box.scrollTop=0
 }
 function infusion(fill=false){
  sizing.disconnect()
  const offset=fill?0:details.querySelector('.materials')?.scrollTop||0
  if(fill)firstMaterial=0
  if(fill)for(const gun of available){
   if(materials.length===materialCount)break
   if(!materials.includes(gun))materials.push(gun)
  }
  const valuable=materials.filter(confirmSalvage).length
  const full=materials.length===materialCount
  const cost=infusionCost(w),target=grades[w.t+1]
  const rows=mobile?'':available.map(materialCard).join('')
  details.innerHTML='<h3>Giữ #'+w.uid+' · '+describe(w)+'</h3><p>Ghép lên <b style="color:'+shades[w.t+1]+'">'+target+'</b> · 100% thành công. Giữ cấp, kỹ năng và toàn bộ dòng của khẩu này. Tăng một chỉ số chính ngẫu nhiên và thêm một dòng phụ.</p>'+
   '<p>Chọn '+materialCount+' khẩu '+grades[w.t]+'. Ghép nhanh ưu tiên súng ít giá trị, bỏ qua súng đang dùng, được bảo vệ hoặc có dòng khóa.</p>'+
   '<div class="lootFeedback" role="status">Sẽ mất '+materials.length+'/'+materialCount+' khẩu　'+materials.map(a=>'<span class="'+(confirmSalvage(a)?'valuable':'')+'">#'+a.uid+'</span>').join(' ')+
   (valuable?'<strong class="valuable">　Có '+valuable+' khẩu giá trị cao</strong>':'')+'</div>'+
   '<div class="lootActions">'+button('cancel','Quay lại')+
   (materials.length&&materials.length===Math.min(materialCount,available.length)?button('clear','Bỏ chọn tất cả'):button('fill','Chọn nhanh',!available.length))+
   button('merge','Xác nhận ghép　'+money(cost),!full||p.wallet<cost)+'</div>'+
   (p.wallet<cost?'<p>Thiếu '+money(cost-p.wallet)+' linh hồn.</p>':'')+
   (available.length<materialCount?'<p>Cần thêm '+(materialCount-available.length)+' khẩu '+grades[w.t]+' để ghép.</p>':'')+
   '<div class="materials">'+rows+'</div>'
  if(mobile){
   details.querySelector('h3').insertAdjacentHTML('afterend','<div class="feedPages">'+pager('feed')+'</div>')
   drawMaterials()
   sizing.observe(details.querySelector('.materials'))
   const info=details.querySelectorAll(':scope > p')
   info[0].textContent='Lên '+target+' · 100% · Giữ cấp, kỹ năng và các dòng cũ. Thêm một chỉ số và một dòng.'
   info[1].textContent='Chọn '+materialCount+' khẩu '+grades[w.t]+'. Loại trừ súng đang dùng, bảo vệ và khóa dòng.'
  }
  details.querySelector('.materials').scrollTop=offset
 }
 function draw(msg='',listScroll=list.scrollTop){
  materials=null;available=[]
  sizing.disconnect()
  if(pageGun!==w){if(!salvageMode)invPage=Math.max(0,Math.floor(filtered().findIndex(r=>r.gun===w)/invSize));pageGun=w;pages.stats=pages.mods=0}
  dialog.dataset.tab=forge?'forge':'inventory'
  for(const b of dialog.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(b.dataset.act===dialog.dataset.tab))
  const scroll=details.scrollTop
  dialog.querySelector('header b').textContent=money(p.wallet)+' linh hồn'
  // Equipping or locking can remove the selected item from a status filter.
  if(w&&+filter.value<0&&!filtered().some(r=>r.gun===w))filter.value='0'
  const {salvageable}=paintList(listScroll)
  if(!w){
   if(+filter.value){details.innerHTML='<h3>Không có súng phù hợp</h3>'+button('resetFilter','Xem tất cả súng');return}
   details.innerHTML='<h3>Chưa có chiến lợi phẩm</h3><p>Hạ quái trong Sinh tồn hoặc Đi cảnh, rồi đến gần biểu tượng súng để nhặt. Boss và quái kho báu luôn rơi vũ khí. Súng nhặt được vẫn giữ khi bạn thua.</p><p>'+msg+'</p>'
   return
  }
  const id=w.id,current=bestGear(p,id),equipped=current.uid===w.uid
  const item={...current,t:w.t,profile:w.profile??tuningFor(p,id),stats:gunStats(w)},compare=equipped?baseGear(p,id):current
  const modes=profiles.map((m,k)=>'<button data-act="profile-'+k+'" aria-pressed="'+(item.profile===k)+'">'+m.name+'</button>').join('')
  const targeted=lines.map((name,k)=>button('focus-'+k,name+' +'+steps[k]+'%',w.rank>=10||p.wallet<focusCost(w))).join('')
  const now=preview(item,id),old=preview(compare,id)
  const diff=(x,y,unit='')=>{
   const d=+(x-y).toFixed(2)
   return num(x)+unit+(d?'<small class="'+(d>0?'up':'down')+'">'+(d>0?'+':'')+num(d)+unit+'</small>':'')
  }
  const stats=[['DPS',now.dps,old.dps],['Sát thương',now.damage,old.damage],['Phát/giây',now.rate,old.rate],['Máu cộng',item.stats[3],compare.stats[3]]]
  const rolls=w.mods.map((m,i)=>'<div class="lootMod"><span style="color:'+shades[m.q]+'">'+label(m)+' · '+grades[m.q]+'</span>'+(forge?button('lock-'+i,m.lock?'Mở khóa':'Khóa')+button('roll-'+i,'Tẩy '+money(rerollCost(w,m)),m.lock||p.wallet<rerollCost(w,m)):(m.lock?'Đã khóa':''))+'</div>').join('')
  const perk=signatures[w.signature],tier=signatureTier(w.rank)
  const locked=protectedGun(p,w)
  const cost=infusionCost(w),noFusion=!w.mods.length||!cost
  const count=noFusion?0:fusionCandidates(p,w).length
  const mergeHint=!cost?'Đã đạt '+grades.at(-1):!w.mods.length?'Cần 1 dòng để ghép':'Ghép · '+Math.min(count,materialCount)+'/'+materialCount+' · '+money(cost)
  const need=upgradeCost(w)-p.wallet
  const guide=w.rank>=10?'Đã tối đa · Có thể tẩy lại từng dòng phụ.':need>0?'Thiếu '+money(need)+' để lên +'+(w.rank+1)+' · Nhặt hạt hoặc phân rã súng.':'Thành công +1 chỉ số và 1 dòng phụ. Thất bại chỉ mất linh hồn.'
  details.innerHTML='<div class="weaponColumns"><div class="gunSheet"><div class="comparison"><div class="lootHead">'+rackArt(id)+'<div><h3>'+describe(w)+'</h3><small>#'+w.uid+' · '+w.mods.length+' dòng phụ · '+(equipped?'Đang dùng':'Trong kho')+'</small></div></div>'+
   (perk?'<div class="signature"><b>'+perk[0]+' · '+['I','II','III'][tier]+'</b> '+perk[1](tier)+'<small>Mạnh hơn ở +5 và +10 · DPS chưa tính kỹ năng.</small></div>':'')+
   '<div class="sectionLine"><p>So với '+runPoses[id]+(equipped?' tiêu chuẩn':' đang dùng')+'</p>'+pager('stats')+'</div>'+
   '<div class="lootStats">'+stats.map(([k,x,y])=>'<div>'+k+'<b>'+diff(x,y)+'</b></div>').join('')+'</div>'+
   '<div class="lootCompare"><div class="statHeader"><span>Chỉ số cộng</span><span>Giá trị</span><span>Chênh lệch</span></div><div data-rows="stats">'+traits.map(([k],i)=>{
    const now=item.stats[i],before=compare.stats[i],d=+(now-before).toFixed(2),unit=i===3?'':'%'
    return now||before?'<div><span>'+k+'</span><span>'+num(now)+unit+'</span><span class="'+(d>0?'up':d<0?'down':'')+'">'+(d?(d>0?'+':'')+num(d)+unit:'—')+'</span></div>':''
   }).join('')+'</div></div>'+
   '</div><div class="weaponControls">'+
   (confirm?'<div class="salvagePrompt"><p>Phân rã vĩnh viễn khẩu #'+w.uid+'?</p><div class="lootActions">'+button('yes','Xác nhận phân rã')+button('no','Hủy')+'</div></div>':'')+
   '<div class="lootActions mainActions">'+button('equip',equipped?(mobile?'Đang dùng':'Đang trang bị'):'Trang bị',equipped)+button('keep',w.keep?'★ Đã bảo vệ':'☆ Bảo vệ')+
   button('infuse',mergeHint,noFusion)+button('quick','Ghép nhanh',noFusion)+
   button('scrap',(locked||confirmSalvage(w)?'Phân rã +':'Phân rã ngay +')+money(salvage(w)),locked)+
   button('bulkStart','Phân rã nhiều',!salvageable.length)+'</div>'+
   '<div class="modesTitle">Kiểu bắn · '+profiles[item.profile].name+'</div><div class="gunModes">'+modes+'</div></div></div><div class="upgradeBench"><h3>'+(forge?'Nâng cấp':'Chi tiết')+' · #'+w.uid+'　'+title(w)+'</h3><div class="lootFeedback" role="status">'+(vault.warning||msg||(forge?'Mỗi lần thành công tăng một chỉ số chính và thêm một dòng phụ. Thất bại chỉ mất linh hồn.':'Có thể nâng từng khẩu trong Xưởng, kể cả súng nhặt được.'))+'</div>'+
   (!forge?button('forge','Nâng cấp và tẩy dòng · #'+w.uid):button('up',w.rank===10?'Đã tối đa +10':'Ngẫu nhiên +'+(w.rank+1)+'　·　'+chances[w.rank]+'%　·　'+money(upgradeCost(w)),w.rank>=10||p.wallet<upgradeCost(w)))+
   (forge?'<div class="targeted"><p>'+(w.rank>=10?'Đã đạt cấp tối đa':'Chọn chỉ số chính · '+money(focusCost(w))+' · '+chances[w.rank]+'% thành công')+'</p><div class="gunModes">'+targeted+'</div></div>':'')+
   '<div class="sectionLine"><h3>Dòng phụ · '+w.mods.length+'</h3>'+pager('mods')+'</div>'+(forge?'<p>Tẩy có thể giảm phẩm. Khóa dòng để tránh tẩy và phân rã.</p>':'')+'<div class="affixes" data-rows="mods">'+(rolls||'<p>Chưa có dòng phụ.</p>')+'</div></div></div>'
  if(mobile){
   const bench=details.querySelector('.upgradeBench')
   const up=bench.querySelector('[data-act=up]')
   if(up&&w.rank<10)up.textContent='Ngẫu nhiên +'+(w.rank+1)+' · '+chances[w.rank]+'% · '+money(upgradeCost(w))
   const info=bench.querySelector(':scope > p')
   if(info)info.textContent='Tẩy có thể giảm phẩm. Khóa để giữ dòng.'
   const head=details.querySelector('.lootHead h3')
   head.insertAdjacentText('beforeend',' · #'+w.uid)
   const meta=details.querySelector('.lootHead small')
   meta.textContent=w.mods.length+' dòng · '+(equipped?'Đang dùng':'Trong kho')+(w.keep?' · ★ Bảo vệ':'')
  }
  if(mobile&&!forge&&(msg||vault.warning)){
   const note=details.querySelector('.lootFeedback')
   details.querySelector('.comparison').prepend(note)
  }
  const panel=details.querySelector('.upgradeBench')
  if(!msg&&!vault.warning)panel.querySelector('.lootFeedback').textContent=forge?guide:'Trang bị thay khẩu '+runPoses[id]+' cùng loại. Đổi kiểu bắn miễn phí.'
  panel.querySelector('h3').innerHTML=forge?'<span>'+runPoses[id]+' · #'+w.uid+'</span><span class="rankTrack" style="--rank:'+10*w.rank+'%"></span><span>+'+w.rank+' / 10</span>':'Dòng phụ & nâng cấp'
  if(forge){
   panel.querySelector('h3').insertAdjacentHTML('beforeend',button('wideBench','Mở rộng'))
   layout(dialog.dataset.wide)
  }
  const titleLine=panel.querySelector('.targeted p')
  if(titleLine)titleLine.textContent=w.rank>=10?'Đã đạt cấp tối đa':'Tự chọn · '+chances[w.rank]+'% · '+money(focusCost(w))+(p.wallet>=upgradeCost(w)&&p.wallet<focusCost(w)?' (thiếu '+money(focusCost(w)-p.wallet)+')':'')
  if(!w.mods.length){
   const note=panel.querySelector(':scope > p')
   if(note)note.hidden=true
   panel.querySelector('.affixes').innerHTML='<div class="forgeEmpty">Nâng thành công để nhận dòng phụ đầu tiên.</div>'
  }
  const fusion=details.querySelector('[data-act=infuse]')
  fusion.title='Giữ khẩu này và dùng 9 khẩu khác cùng phẩm. Súng đang dùng hoặc khóa được giữ lại.'
  const scrap=details.querySelector('[data-act=scrap]')
  if(locked)scrap.title=blockReason(w,equipped)+' · Không thể phân rã'
  const comparison=details.querySelector('.lootCompare')
  if(!comparison.querySelector('[data-rows]>div')){
   comparison.innerHTML='<div class="firstGear"><b>'+ (equipped?'Đang dùng cho '+runPoses[id]:'Chưa trang bị')+'</b><span>Mỗi loại súng có một ô trang bị. Chọn khẩu khác cùng loại để thay.</span>'+(!forge?button('forge','Nâng khẩu #'+w.uid+'  →'):'<span>Nâng cấp để tăng chỉ số. Ghép 9 khẩu cùng phẩm vào khẩu này để tăng phẩm chất.</span>')+'</div>'
  }
  for(const box of details.querySelectorAll('[data-rows]')){fitRows(box);sizing.observe(box)}
  details.scrollTop=scroll
 }
 filter.onchange=()=>{
  invPage=0;details.replaceChildren();beforePin=null;confirm=false;bulkConfirm=false;bulkSelected.clear()
  pinned=w=filtered()[0]?.gun
  draw('',0);details.scrollTop=0
 }
 dialog.onclick=e=>{
  const action=e.target.closest('button')?.dataset.act
  if(!action)return
  if(action==='wideBag'||action==='wideBench'){
   const mode=action==='wideBag'?'bag':'bench'
   layout(dialog.dataset.wide===mode?'':mode)
   if(mode==='bag'){
    list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
   }
   return
  }
  if(['inventory','forge','bulk','bulkStart'].includes(action))layout()
  if(action==='resetFilter'){filter.value='0';filter.onchange();return}
  const [a,k]=action.split('-'),i=Number(k)
  if(mobile&&(a==='earlier'||a==='later')){invPage=Math.max(0,invPage+(a==='later'?1:-1));paginate();return}
  if(a==='prev'||a==='next'){
   if(k==='feed')drawMaterials(a==='prev'?-1:1)
   else fitRows(details.querySelector('[data-rows="'+k+'"]'),a==='prev'?-1:1)
   return
  }
  if(a==='exit'){dialog.close();return}
  if(a==='bulk'){
   if(mobile)invPage=0
   salvageMode=!salvageMode;bulkConfirm=false;bulkSelected.clear();confirm=false
   draw('',list.scrollTop);return
  }
  if(a==='bulkStart'){
   if(mobile)invPage=0
   const wasOn=salvageMode
   salvageMode=true;bulkConfirm=false;confirm=false
   if(!wasOn)bulkSelected.clear()
   if(w&&!protectedGun(p,w))bulkSelected.add(w)
   draw('',list.scrollTop);return
  }
  if(a==='bulkTier'||a==='bulkAll'||a==='bulkClear'){
   const rows=filtered(),salvageable=syncBulk(rows)
   bulkConfirm=false
   if(a==='bulkClear')bulkSelected.clear()
   else if(a==='bulkTier'){
    const group=salvageable.filter(gun=>gun.t===i)
    const allPicked=group.length>0&&group.every(gun=>bulkSelected.has(gun))
    for(const gun of group){
     if(allPicked)bulkSelected.delete(gun)
     else bulkSelected.add(gun)
    }
   }else{
    for(const gun of salvageable)bulkSelected.add(gun)
   }
   paintList(list.scrollTop)
   return
  }
  if(a==='bulkNo'){
   const rows=filtered(),salvageable=syncBulk(rows)
   bulkConfirm=false
   renderBulkChrome(rows,salvageable)
   return
  }
  if(a==='bulkScrap'||a==='bulkYes'){
   if(vault.warning)return
   const rows=filtered(),salvageable=syncBulk(rows)
   const targets=salvageable.filter(gun=>bulkSelected.has(gun))
   if(!targets.length)return
   if(a==='bulkScrap'&&targets.some(confirmSalvage)){
    bulkConfirm=true
    renderBulkChrome(rows,salvageable)
    return
   }
   const scroll=list.scrollTop
   const prevIndex=rows.findIndex(r=>r.gun===w)
   const res=recycleMany(p,targets)
   if(!res.count)return
   playSFX('scrap',{volume:.72})
   const dropped=new Set(res.guns)
   if(dropped.has(pinned))pinned=null
   if(dropped.has(w)){
    const remaining=filtered().map(r=>r.gun)
    const after=rows.slice(prevIndex+1).map(r=>r.gun).find(g=>!dropped.has(g))
    const before=rows.slice(0,Math.max(0,prevIndex)).reverse().map(r=>r.gun).find(g=>!dropped.has(g))
    w=before||after||remaining[0]
    beforePin=null
   }
   bulkSelected.clear();bulkConfirm=false;confirm=false
   if(!filtered().some(r=>!protectedGun(p,r.gun)))salvageMode=false
   vault.save();draw('Đã phân rã '+res.count+' khẩu · +'+money(res.gained),scroll)
   return
  }
  if(a==='inventory'||a==='forge'){
   if(mobile){salvageMode=false;bulkSelected.clear()}
   forge=a==='forge';confirm=false;bulkConfirm=false;details.replaceChildren();draw();details.scrollTop=0;return
  }
  if(a==='tree'){openPassives(vault,()=>{confirm=false;bulkConfirm=false;draw()});return}
  if(a==='show'){
   const target=p.loot.find(x=>x.uid===i)
   if(!target)return
   if(dialog.dataset.wide==='bag')layout()
   if(salvageMode){
    if(protectedGun(p,target))return
    if(bulkSelected.has(target))bulkSelected.delete(target)
    else bulkSelected.add(target)
    bulkConfirm=false
    if(target!==w){
     beforePin={pinned,scroll:list.scrollTop}
     pinned=w=target
    }
    const scroll=list.scrollTop
    draw('',scroll);return
   }
   if(target!==w){
    beforePin={pinned,scroll:list.scrollTop}
    pinned=w=target
   }
   details.replaceChildren();confirm=false;draw('',beforePin?0:list.scrollTop);details.scrollTop=0;return
  }
  if(!w||vault.warning)return
  let msg=''
  if((a==='infuse'||a==='quick')&&infusionCost(w)&&w.mods.length){
   salvageMode=false;bulkConfirm=false;bulkSelected.clear()
   paintList(list.scrollTop)
   confirm=false;materials=[];firstMaterial=0;available=fusionCandidates(p,w)
   infusion(a==='quick');details.scrollTop=0;return
  }
  if(materials&&(a==='fill'||a==='clear')){
   if(a==='clear')materials=[]
   infusion(a==='fill');return
  }
  if(a==='mat'&&materials){
   const gun=available.find(x=>x.uid===i)
   if(materials.includes(gun))materials.splice(materials.indexOf(gun),1)
   else if(gun&&materials.length<materialCount)materials.push(gun)
   infusion();return
  }
  if(a==='cancel'){draw();details.scrollTop=0;return}
  if(a==='merge'&&materials){
   const r=infuse(p,w,materials)
   if(mobile&&r)pages.mods=w.mods.length-1
   vault.save();draw(r?'Đã ghép lên '+grades[w.t]+' · '+lines[r.k]+' +'+steps[r.k]+'% · '+label(r.m)+'　−'+money(r.cost):'Không thể ghép. Kiểm tra lại nguyên liệu.')
   details.scrollTop=0;return
  }
  if(a==='scrap'||a==='yes'){
   if(protectedGun(p,w))return
   if(a==='scrap'&&confirmSalvage(w)){confirm=w;draw();return}
   if(a==='yes'&&confirm!==w)return
   const scroll=beforePin?.scroll??list.scrollTop
   if(beforePin)pinned=beforePin.pinned
   const rows=filtered(),index=rows.findIndex(row=>row.gun===w)
   if(index<0||!recycle(p,w))return
   playSFX('scrap',{volume:.65})
   msg='Đã phân rã · +'+money(salvage(w))
   if(pinned===w)pinned=null
   w=(rows[index-1]||rows[index+1])?.gun
   beforePin=null;confirm=false
   vault.save();draw(msg,scroll)
   list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
   return
  }else if(a==='equip'){
   chooseGun(p,w.id,w.uid);selected=w.id
   msg='Đã trang bị cho trận sau.'
  }else if(a==='keep')w.keep=!w.keep
  else if(a==='lock')w.mods[i].lock=!w.mods[i].lock
  else if(a==='roll'){
   const r=recast(p,w,i)
   if(r)msg=label(r.old)+' → '+label(r.next)+'　−'+money(r.cost)
  }else if(a==='profile'&&profiles[i]){
   w.profile=i
   const mode=profiles[i],pct=v=>(v>1?'+':'')+Math.round((v-1)*100)+'%'
   msg=mode.name+' · Sát thương '+pct(mode.damage)+' · Tốc độ '+pct(mode.rate)+' · Tầm '+pct(mode.range)
  }else if(a==='up'||a==='focus'){
   const r=improve(p,w,Math.random,a==='focus'?i:null)
   if(mobile&&r?.ok)pages.mods=w.mods.length-1
   if(r)msg=(r.ok?lines[r.k]+' +'+steps[r.k]+'%　·　'+label(r.m):'Cường hóa thất bại · Giữ nguyên cấp')+'　−'+money(r.cost)
  }
  confirm=false;vault.save();draw(msg)
 }
 dialog.onclose=()=>{observer?.disconnect();sizing.disconnect();dialog.remove();finish(selected)}
 dialog.oncancel=e=>{
  if(!dialog.dataset.wide)return
  e.preventDefault();layout()
 }
 dialog.showModal();draw()
 dialog.querySelector('nav [aria-pressed=true]')?.focus({preventScroll:true})
 list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
}
