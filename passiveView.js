import {mobile} from './mobile.js'
import {nodes,branches,bonuses,constellation,buyPoint,allocate,pointProgress,plan,effectsText,limit,baseLimit} from './passives.js'
import {stageLabel,lastStage} from './survivalMaps.js'
import {passiveIcon as art} from './passiveIcons.js'

const format=n=>n.toLocaleString('vi')
const lines=bonus=>effectsText(bonus).map(s=>'<div class="'+(s[0]==='−'?'loss':s[0]==='+'?'gain':'special')+'">'+s+'</div>').join('')
export function openPassives(vault,after){
 const d=document.createElement('dialog')
 d.id='passiveTree'
 d.setAttribute('aria-label','Cây kỹ năng vĩnh viễn')
 d.innerHTML=`<header><div><small>HALITE　 /　 HUẤN LUYỆN</small><h2>Cây kỹ năng vĩnh viễn</h2></div>
 <div class="ptBank"><b id="ptFree"></b><span id="ptWallet"></span></div>
 <button id="ptExit" aria-label="Đóng">×</button></header>
 <div id="ptMap"><div id="ptSpace"></div>
 <div class="ptTools"><button id="ptLess" aria-label="Thu nhỏ">−</button><button id="ptFit" title="Xem toàn cây">100%</button><button id="ptMore" aria-label="Phóng to">+</button></div>
 <div id="ptHint">Kéo để di chuyển · Lăn để thu phóng</div>
 <div id="ptTip" hidden></div></div>
 <aside>
 <div class="ptRow"><small>Điểm vĩnh viễn</small><b id="ptTotal"></b></div>
 <div class="ptMeter"><i id="ptUsed"></i><i id="ptSpare"></i></div>
 <div class="ptRow ptNumbers"><span id="ptSpent"></span><span id="ptLeft"></span></div>
 <button id="ptBuy" aria-describedby="ptProgress"></button>
 <div id="ptProgress" aria-live="polite"></div>
 <div class="ptTabs"><button id="ptInfoTab" aria-controls="ptDetail">Kỹ năng</button><button id="ptStatsTab" aria-controls="ptActive">Tổng chỉ số</button></div>
 <div class="ptRead"><div id="ptDetail" aria-live="polite"></div><div id="ptActive" hidden></div></div>
 <div id="ptMessage" role="status"></div><button id="ptLearn"></button>
 <div class="ptRow"><button id="ptUndo">Hoàn tác</button><button id="ptClear">Hoàn tất cả điểm</button></div></aside>`
 document.body.append(d)
 const $=id=>d.querySelector('#'+id)
 const map=$('ptMap'),space=$('ptSpace'),tip=$('ptTip'),p=vault.p
 let tree=constellation(p),selected=0,zoom=1,scale=1,dx=0,dy=0,drag=null,moved=false,confirm=false
 const undo=[],edges=[]
 if(mobile){
  const points=document.createElement('button')
  points.id='ptBuyTab'
  points.textContent='Mua điểm'
  d.querySelector('.ptTabs').append(points)
  points.onclick=()=>{
   d.querySelector('aside').classList.add('pointsView')
   for(const b of d.querySelectorAll('.ptTabs button'))b.setAttribute('aria-pressed',String(b===points))
  }
 }
 function viewStats(show){
  d.querySelector('aside').classList.remove('pointsView')
  $('ptBuyTab')?.setAttribute('aria-pressed','false')
  $('ptInfoTab').setAttribute('aria-pressed',String(!show))
  $('ptStatsTab').setAttribute('aria-pressed',String(show))
  $('ptDetail').hidden=show
  $('ptActive').hidden=!show
  $('ptLearn').hidden=show||!selected
  $('ptDetail').parentElement.scrollTop=0
 }
 $('ptInfoTab').onclick=()=>viewStats(false)
 $('ptStatsTab').onclick=()=>viewStats(true)
 viewStats(false)
 let svg='<svg class="ptWeb" viewBox="-660 -660 1320 1320" fill="none">'
 for(const n of nodes.filter(n=>n.type==='key')){
  svg+='<path d="M0 0 L480 -245 Q670 0 480 245Z" transform="rotate('+((n.branch-1)*60)+')" fill="'+n.color+'" opacity=".052"/>'
 }
 for(const r of [69,79,164,227,338,455,543,587])svg+='<circle r="'+r+'" stroke="#b1b9d5" stroke-opacity=".11" stroke-width="1.5"/>'
 for(let i=0;i<60;i++){
  const a=i*Math.PI/30
  svg+='<path stroke="#dbc18b" opacity=".32" stroke-width="2" d="M'+(582*Math.cos(a))+' '+(582*Math.sin(a))+'l'+(Math.cos(a)*(i%5?9:18))+' '+(Math.sin(a)*(i%5?9:18))+'"/>'
 }
 for(const n of nodes)for(const id of n.links)if(n.id<id){
  const b=nodes[id]
  edges.push([n.id,id])
  svg+='<line x1="'+n.x+'" y1="'+n.y+'" x2="'+b.x+'" y2="'+b.y+'" stroke="'+b.color+'"/>'
 }
 space.innerHTML=svg+'</svg>'+nodes.map(n=>{
  const css='left:'+n.x+'px;top:'+n.y+'px;--hue:'+n.color
  const label=n.type==='key'?'<button class="ptLabel branch'+n.branch+'" data-branch="'+n.branch+'" title="Phóng to nhánh" style="'+css+'">'+branches[n.branch][0]+'</button>':''
  return label+'<button aria-label="'+n.name+'" data-id="'+n.id+'" class="ptNode '+n.type+'" style="'+css+'">'+art(n)+'</button>'
 }).join('')
 const dots=[...space.querySelectorAll('.ptNode')],wires=[...space.querySelectorAll('line')]
 function layout(){
  const w=map.clientWidth,h=map.clientHeight
  scale=Math.min((w-44)/1240,(h-64)/1120)*zoom
  dx=Math.max(-540*scale,Math.min(540*scale,dx))
  dy=Math.max(-540*scale,Math.min(540*scale,dy))
  space.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')'
  $('ptFit').textContent=Math.round(zoom*100)+'%'
 }
 function magnify(f,x=0,y=0){
  const z=Math.max(.75,Math.min(3.6,zoom*f))
  dx=x-(x-dx)*z/zoom;dy=y-(y-dy)*z/zoom;zoom=z;layout()
 }
 function describe(n){
  const header=n.id?branches[n.branch][0]+'　/　'+({key:'Trụ cột',major:'Nút lớn',minor:'Kỹ năng',joint:'Giao điểm',talent:'Tài năng',weapon:'Chuyên vũ khí'})[n.type]:'Khởi điểm'
  return '<small>'+header+'</small><div class="ptTitle">'+art(n)+'<b>'+n.name+'</b></div>'+lines(n.bonus)
 }
 function update(message=''){
  tree=constellation(p)
  const remaining=tree.points-tree.ids.length,own=new Set([0,...tree.ids]),change=plan(tree,selected),node=nodes[selected]
  const route=new Set(change?.path||[])
  const keyCount=tree.ids.filter(i=>nodes[i].type==='key').length
  for(const n of nodes){
   const el=dots[n.id]
   el.classList.toggle('owned',own.has(n.id))
   el.classList.toggle('path',route.has(n.id))
   el.classList.toggle('near',n.links.some(i=>own.has(i)))
   el.setAttribute('aria-pressed',String(selected===n.id))
  }
  edges.forEach(([a,b],i)=>{
   const active=own.has(a)&&own.has(b)
   const preview=route.has(a)&&own.has(b)||route.has(b)&&own.has(a)||route.has(a)&&route.has(b)
   wires[i].setAttribute('class',preview?'path':active?'owned':'')
  })
  $('ptWallet').textContent='◆ '+format(p.wallet)+' linh hồn'
  $('ptFree').textContent='Còn '+remaining+' điểm để nâng'
  $('ptTotal').textContent=tree.points+' / '+limit
  $('ptUsed').style.width=100*tree.ids.length/limit+'%'
  $('ptSpare').style.width=100*remaining/limit+'%'
  $('ptSpent').textContent='Đã dùng '+tree.ids.length
  $('ptLeft').textContent='Còn '+remaining+' điểm'
  const {base,earned,cleared,next,cost,canBuy}=pointProgress(p)
  $('ptBuy').innerHTML=cost?'<span>Mua 1 điểm</span><span>◆ '+format(cost)+'</span>':'<span>Đã mua tối đa</span>'
  $('ptBuy').disabled=!canBuy||!!vault.warning
  const source=base>baseLimit?'Giữ '+base+' điểm cũ':'Khởi đầu 3 · Đã mua '+(base-3)+'/12'
  const hint=tree.points>=limit?'Đã đạt giới hạn điểm.':cleared<next?'Mở lượt mua sau '+stageLabel(next)+'.':
   cost>p.wallet?'Còn thiếu ◆ '+format(cost-p.wallet)+' linh hồn.':'+1 điểm mỗi màn Sinh tồn qua lần đầu.'
  $('ptProgress').innerHTML='<b>'+source+'　·　Qua màn '+earned+'/'+lastStage+'</b><br>'+hint
  const btn=$('ptLearn')
  btn.hidden=!change||$('ptDetail').hidden
  let reason=''
  if(change){
   const count=change.path.length
   if(!change.remove&&node.type==='key'&&keyCount>=2)reason='Chỉ có thể chọn 2 trụ cột.'
   else if(!change.remove&&count>remaining)reason='Cần thêm '+(count-remaining)+' điểm.'
   btn.textContent=change.remove?'Hoàn '+count+' điểm':(count>1?'Mở cả đường':'Học kỹ năng')+'　·　'+count+' điểm'
   btn.disabled=!!reason||!!vault.warning
  }
  const steps=[]
  for(const id of change?.path||[]){
   const name=nodes[id].name
   if(steps.at(-1)?.name===name)steps.at(-1).count++
   else steps.push({name,count:1})
  }
  const path=change?.path.length>1?'<div class="ptPath">'+(change.remove?'Hoàn cả các nút mất kết nối':'Đường mở ngắn nhất')+'<div>'+steps.map(s=>s.name+(s.count>1?' ×'+s.count:'')).join(' → ')+'</div></div>':''
  const goals=['Sát thương · Chí mạng','Di chuyển · Lướt','Kỹ năng · Vùng tác dụng','Nhặt hạt · Linh hồn','Máu · Giảm sát thương','Tầm bắn · Diệt boss']
  $('ptDetail').innerHTML=selected?'<button class="backGoals">‹ Chọn hướng khác</button>'+describe(node)+path:
   '<div class="goalsIntro">Chọn hướng để xem trước</div><div class="goalGrid">'+branches.map(([name,color],i)=>{
    const key=nodes.find(n=>n.branch===i&&n.type==='key')
    return '<button data-goal="'+i+'" style="--hue:'+color+'">'+art(key)+'<span>'+name+'<small>'+goals[i]+'</small></span></button>'
   }).join('')+'</div><p>1 điểm mỗi nút · Tối đa 2 trụ cột. Hoàn điểm miễn phí.</p><p>Qua màn Sinh tồn lần đầu nhận 1 điểm. Có thể mua thêm tối đa 12 điểm.</p>'
  $('ptMessage').textContent=vault.warning||[message,reason].filter(Boolean).join(' ')
  $('ptActive').innerHTML='<small>'+tree.ids.length+' nút　·　'+keyCount+'/2 trụ cột</small>'+(lines(bonuses(tree.ids))||'<p>Chưa phân bổ điểm.</p>')
  $('ptUndo').disabled=!undo.length||!!vault.warning
  $('ptClear').disabled=!tree.ids.length||!!vault.warning
  $('ptClear').textContent=confirm?'Xác nhận hoàn điểm':'Hoàn tất cả điểm'
 }
 function commit(ids,log=true){
  if(!allocate(p,ids))return
  if(log)undo.push(tree.ids)
  confirm=false;vault.save();update('Đã lưu thay đổi.')
 }
 $('ptLearn').onclick=()=>{const change=plan(tree,selected);if(change)commit(change.ids)}
 $('ptBuy').onclick=()=>{confirm=false;if(buyPoint(p)){vault.save();update('Đã mua 1 điểm vĩnh viễn.')}}
 $('ptUndo').onclick=()=>{if(undo.length)commit(undo.pop(),false)}
 $('ptClear').onclick=()=>{if(confirm){selected=0;commit([])}else{confirm=true;update('Điểm đã mua được giữ lại.')}}
 $('ptExit').onclick=()=>d.close()
 $('ptLess').onclick=()=>magnify(1/1.25)
 $('ptMore').onclick=()=>magnify(1.25)
 $('ptFit').onclick=()=>{zoom=1;dx=dy=0;layout()}
 $('ptDetail').onclick=e=>{
  const target=e.target.closest('button')
  if(!target)return
  if(target.matches('.backGoals')){
   selected=0;zoom=1;dx=dy=0
  }else{
   const branch=+target.dataset.goal
   const key=nodes.find(n=>n.type==='key'&&n.branch===branch)
   const start=nodes.find(n=>n.branch===branch&&n.links.includes(0))
   const path=plan(tree,key.id)?.path
   selected=tree.ids.includes(key.id)?key.id:(path?.find(id=>nodes[id].branch===branch)??start.id)
   const focus=scale/zoom*1.86;zoom=1.86
   dx=-key.x*.53*focus;dy=-key.y*.53*focus
  }
  confirm=false;tip.hidden=true;layout();viewStats(false);update()
 }
 space.onclick=e=>{
  const branch=e.target.closest('[data-branch]')
  if(branch&&!(moved&&e.detail)){
   const key=nodes.find(n=>n.type==='key'&&n.branch===+branch.dataset.branch)
   const focus=scale/zoom*1.86
   zoom=1.86;dx=-key.x*.58*focus;dy=-key.y*.58*focus
   tip.hidden=true;layout();return
  }
  const b=e.target.closest('[data-id]')
  if(!b||moved&&e.detail)return
  selected=+b.dataset.id;confirm=false;tip.hidden=true;viewStats(false);update()
 }
 map.onwheel=e=>{
  e.preventDefault();tip.hidden=true
  const r=space.parentElement.getBoundingClientRect()
  magnify(Math.exp(-.0016*Math.max(-200,Math.min(200,e.deltaY))),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2+10)
 }
 map.onpointerdown=e=>{
  if(e.target.closest('.ptTools')||e.button!==0)return
  moved=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx,dy}
 }
 map.onpointermove=e=>{
  if(drag){
   const u=e.clientX-drag.x,v=e.clientY-drag.y
   if(!moved&&Math.hypot(u,v)<5)return
   moved=true;tip.hidden=true;map.setPointerCapture(e.pointerId)
   dx=drag.dx+u;dy=drag.dy+v;layout();return
  }
  const b=e.target.closest('[data-id]')
  if(!b){tip.hidden=true;return}
  const n=nodes[+b.dataset.id],r=map.getBoundingClientRect()
  tip.innerHTML=describe(n)
  tip.hidden=false
  tip.style.left=Math.max(4,Math.min(r.width-tip.offsetWidth-6,e.clientX-r.left+20))+'px'
  tip.style.top=Math.max(4,Math.min(r.height-tip.offsetHeight-6,e.clientY-r.top+14))+'px'
 }
 map.onpointerup=map.onpointercancel=()=>drag=null
 map.onpointerleave=()=>{tip.hidden=true;if(!moved)drag=null}
 const observer=new ResizeObserver(layout)
 d.onclose=()=>{observer.disconnect();d.remove();after?.()}
 d.showModal();observer.observe(map);layout();update()
}
