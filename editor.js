import {frameGate} from './frameGate.js'
import {terrainDetail} from './hd-ground.js'
import {preset} from './mobile.js'
let detail
import {pcData,importPC,removeBase} from './pc-map.js'
import {parseLink,shareLink} from './share.js'
import {slope,insideIsland,installIsland} from './arena.js'
import {gates} from './gates.js'
import {materials,canPaint,PaintLayer,loadMaterials,reachable,waterCircles} from './paint.js'
import {art,applyMap,groups,kinds,order,read,write,valid,width,radius,drawItem} from './maps.js'
const $=id=>document.getElementById(id),canvas=$('map'),ctx=canvas.getContext('2d')
const db=read(),index=await fetch('assets/library/index.json').then(r=>r.json())
const paint=new PaintLayer()
let material='moss',marks=0
const preload=loadMaterials(Object.keys(materials))
function rebuild(){
 marks=doc.items.reduce((n,p)=>n+(p.points?.length||0),0)
 paint.rebuild(doc.items);render()
}
function check(){
 const test=structuredClone(base)
 applyMap(test,doc,index)
 const error=reachable(test)
 if(error)say(error)
 return !error
}
const images=new Map(),terrain=new Image(),past=[],future=[]
let doc,id,base,mode='prop',selected=null,sample=1,hover=null,drag=null,guides=true
let zoom=1,cx=0,cz=0,k=1,W=1,H=1,raf=0,timer,ready=false,dirty=false
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),round=x=>Math.round(x*100)/100
const num=(key,a,b)=>clamp(Math.round(Number($(key).value)||0),a,b)
const key=()=>crypto.randomUUID()
const start=()=>doc.items.find(p=>p.type==='start')||{x:base.starts[0][0],z:base.starts[0][1]}
function say(msg){$('hint').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('hint').textContent='',3000)}
function render(){if(!raf)raf=requestAnimationFrame(draw)}
function getArt(n){
 if(!images.has(n)){const im=new Image();images.set(n,im);im.onload=render;im.src=art(n,preset==='Ultra HD')}
 return images.get(n)
}
function option(el,label,val){el.add(new Option(label,val))}
function button(parent,name,fn){const b=document.createElement('button');b.textContent=name;b.onclick=fn;parent.append(b);return b}
function card(parent,n,url,fn){
 const b=button(parent,'',fn),im=document.createElement('img'),tag=document.createElement('small')
 im.src=url;im.loading='lazy';im.alt='';tag.textContent=n;b.append(im,tag);return b
}
function persist(){
 try{write(db);dirty=false;$('saved').textContent='Đã lưu';return true}
 catch{dirty=true;$('saved').textContent='Chưa lưu';say('Không ghi được bộ nhớ. Hãy xuất tệp để giữ map.');return false}
}
function save(){
 if(!ready||drag?.stroke)return false
 doc.name=$('name').value.trim()||'Đảo '+doc.island
 if(!valid(doc,index)){say('Kiểm tra lại dữ liệu bản đồ');return false}
 db.docs[id]=doc;db.last=id
 $('stats').textContent=doc.items.length+' mục · '+doc.items.filter(p=>p.type==='zone').reduce((a,p)=>a+p.count,0)+' quái · '+doc.items.filter(p=>p.id>=701).length+' Rune'
 return persist()
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
async function load(next){
 ready=false;id=next;doc=db.docs[id]
 $('files').close();$('name').value=doc.name
 $('hint').textContent='Đang mở đảo…';clearTimeout(timer)
 past.length=future.length=0;selected=hover=drag=null
 try{
  const custom=doc.pc?await pcData(doc):null
  terrain.src=custom?'data:image/webp;base64,'+custom.ground:'islands/'+doc.island+'.webp'
  const [data]=await Promise.all([custom?.map||fetch('islands/'+doc.island+'.json').then(r=>r.json()),terrain.decode(),preload])
  detail?.dispose();detail=terrainDetail(doc.island,custom,render)
  base=data;installIsland(base);rebuild();ready=true;save();fit();tool('prop');buttons()
  say((doc.pc?'Nền PC':'Đảo '+doc.island)+' · '+doc.name)
 }catch(err){console.error(err);say('Không mở được đảo. Hãy tải lại trang.')}
}
function create(island){const n=key();db.docs[n]={island,name:(island?'Đảo '+island:'Đảo trống')+' · '+(Object.keys(db.docs).length+1),items:[]};load(n)}
function buttons(){$('undo').disabled=!past.length;$('redo').disabled=!future.length}
function record(){
 past.push(JSON.stringify(doc.items));if(past.length>64)past.shift()
 future.length=0;buttons()
}
function historyStep(from,to){
 if(!ready||!from.length)return
 to.push(JSON.stringify(doc.items));doc.items=JSON.parse(from.pop());rebuild();tool('pick');buttons();save()
}
$('undo').onclick=()=>historyStep(past,future)
$('redo').onclick=()=>historyStep(future,past)
$('name').oninput=()=>{dirty=true;$('saved').textContent='Đang sửa'}
$('name').onchange=()=>{save();$('name').value=doc.name}
$('save').onclick=()=>{if(save())say('Đã lưu trên thiết bị này')}
$('play').onclick=()=>{if(save()&&check())location.href='./?preview='+id}
$('library').onclick=()=>{
 if(!ready)return
 $('docs').replaceChildren()
 for(const [n,m] of Object.entries(db.docs)){
  const row=document.createElement('div');$('docs').append(row)
  button(row,m.name,()=>load(n)).classList.toggle('on',id===n)
  if(n!==id)button(row,'Xóa',()=>{
   if(!confirm('Xóa '+m.name+' và bỏ gán ở các màn liên quan?'))return
   delete db.docs[n];db.slots=db.slots.map(v=>v===n?'':v);if(persist())removeBase(m,db.docs);row.remove()
  })
 }
 $('files').showModal()
}
$('copy').onclick=()=>{
 const n=key();db.docs[n]=structuredClone(doc);db.docs[n].name=doc.name.slice(0,30)+' · Bản sao';load(n)
}
$('download').onclick=async()=>{
 const file=doc.pc?{...await pcData(doc),overlay:{name:doc.name,items:doc.items}}:doc
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(file)],{type:'application/json'}))
 a.download=doc.name+'.halite.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
$('upload').onclick=()=>$('inputFile').click()
$('inputFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value=''
 if(!f)return
 try{
  if(f.size>90000000)throw Error()
  let d=JSON.parse(await f.text())
  if(d?.format==='HALITE-PC-1')d=await importPC(d,index)
  else if(f.size>1500000||d.pc!==undefined||!valid(d,index))throw Error()
  const n=key();db.docs[n]=d;load(n)
 }catch{alert('Không đọc được map. Chọn tệp .halite.json được xuất từ web hoặc XuatMapWeb.cmd trên PC.')}
}
$('assign').onclick=()=>{
 if(!save()||!check())return
 $('slots').replaceChildren()
 db.slots.forEach((v,i)=>{
  const l=document.createElement('label'),s=document.createElement('select')
  l.textContent='Màn '+(i+1);option(s,'Mặc định · Đảo '+(i+1),'')
  for(const [n,m] of Object.entries(db.docs))option(s,m.name,n)
  s.value=v;l.append(s);$('slots').append(l)
 })
 $('journey').showModal()
}
$('apply').onclick=()=>{
 db.slots=[...$('slots').querySelectorAll('select')].map(s=>s.value)
 if(persist()){$('journey').close();say('Đã cập nhật 9 màn đi cảnh')}
}
$('empty').onclick=()=>create(0)
for(const [m,title] of Object.entries(materials)){
 const b=button($('swatches'),title,()=>{
  material=m
  for(const el of $('swatches').children)el.classList.toggle('on',el===b)
  refresh()
 })
 if(!['water','clear'].includes(m))b.style.backgroundImage='linear-gradient(#06132422,#061324bb),url(assets/ground/'+m+'.webp)'
 b.classList.toggle('on',material===m);b.dataset.mat=m
}
for(let n=1;n<=9;n++)card($('islands'),'Đảo '+n,'islands/'+n+'-chart.png',()=>create(n))
groups.slice(0,8).forEach((name,i)=>option($('group'),name,i))
Object.entries(kinds).forEach(([v,name])=>option($('kind'),name,v))
;['Tiên rừng','Bạch ngọc','Pha lê','Thác nước','Anh đào','Du mục','Cây khô','Đầm lầy','Đá đen'].forEach((s,i)=>option($('skin'),s,i))
import {fogReady} from './fog.js'
fogReady.then(()=>{if(doc&&base)render()})
const tips={fog:'Bấm để đặt sương sau nhân vật. Ctrl + lăn chuột đổi bán kính. Dùng Chọn để di chuyển hoặc chỉnh vùng.',pan:'Kéo đảo để di chuyển. Lăn chuột hoặc chụm hai ngón để thu phóng.',brush:'Kéo để vẽ. Giữ chuột phải để di chuyển. Hồ nước chặn đường đi. Dùng Xóa để bỏ cả nét vẽ hoặc hồ.',pick:'Chạm một mục đã đặt để chỉnh. Kéo tâm để di chuyển.',prop:'Chọn mẫu rồi chạm lên đảo. Bật va chạm để chặn đường đi.',zone:'Quái xuất hiện khi bạn vào vùng. Có vùng đặt tay sẽ tắt sinh quái tự động. Tối đa 1.000 quái sống.',rune:'Đặt Rune để thay nhiệm vụ mặc định. Hoàn thành tối đa 3 Rune để mở cổng.',gate:'Đặt một cổng ra. Cổng chỉ mở sau khi đủ nhiệm vụ hoặc hết thời gian.',start:'Chọn một điểm trên đất trống để bắt đầu màn.',lamp:'Đèn chiếu lên nền và mọi vật thể trong vùng, kể cả nhân vật và quái khi chơi.',erase:'Chạm để xóa mục đã thêm. Ctrl + Z để hoàn tác.'}
const typeOf=p=>p.id>=701?'rune':p.type
function tiles(){
 const group=mode==='rune'?8:+$('group').value
 $('tiles').replaceChildren()
 const list=Object.keys(index).map(Number).filter(n=>index[n][0]===group)
 if(!list.includes(sample))sample=list[0]
 for(const n of list){
  const b=card($('tiles'),String(n).padStart(3,'0'),art(n),()=>{
   sample=n
   for(const t of $('tiles').children)t.classList.toggle('on',t===b)
   update()
  })
  b.title=index[n][2];b.classList.toggle('on',n===sample)
 }
}
function tool(next,sel=null){
 mode=next;selected=sel
 for(const b of $('tools').children)b.classList.toggle('on',b.dataset.mode===mode)
 for(const [k,on] of Object.entries({paint:mode==='brush',sample:['prop','rune'].includes(mode),group:mode==='prop',wall:mode==='prop',task:mode==='rune',wave:mode==='zone',exit:mode==='gate',mist:mode==='fog',light:mode==='lamp',selection:!!sel}))$(k).hidden=!on
 if(sel){
  if(sel.id){sample=sel.id;$('group').value=index[sample][0];$('flip').checked=sel.flip;$('block').checked=sel.block}
  for(const n of ['kind','count','scale','skin','hold','guard','color','power'])if(mode!=='fog'&&n in sel)$(n).value=sel[n]
  if(mode==='fog'){
   $('fogRadius').value=sel.r;$('fogColor').value=sel.color;$('fogPower').value=sel.power
  }else if(sel.r)$(mode==='lamp'?'spread':'range').value=sel.r
 }
 if(mode==='prop'&&$('group').selectedIndex<0)$('group').value=0
 if(mode==='prop'||mode==='rune')tiles()
 $('help').textContent=sel?'Đang chỉnh một mục. Kéo tâm để di chuyển hoặc chọn Đặt tiếp.':tips[mode]
 refresh()
}
function refresh(){
 $('metres').textContent=$('brush').value+' m'
 $('strength').textContent=Math.round($('opacity').value*100)+'%'
 $('opacity').disabled=material==='water'||material==='clear'
 $('percent').textContent=Math.round($('scale').value*100)+'%'
 $('fogLabel').textContent=Math.round($('fogPower').value*100)+'%'
 $('powerLabel').textContent=Math.round($('power').value*100)+'%'
 const boss=['boss','worm','dragon'].includes($('kind').value)
 $('count').disabled=boss
 if(boss)$('count').value=1
 if(mode==='gate')$('gateArt').src='assets/gates/'+gates[+$('skin').value][0]+'.webp'
 render()
}
function make(x,z){
 const p={x:round(x),z:round(z),type:mode==='rune'?'prop':mode}
 if(p.type==='prop'){
  Object.assign(p,{id:sample,scale:+$('scale').value,flip:$('flip').checked,block:mode==='prop'&&$('block').checked})
  if(mode==='rune')Object.assign(p,{guard:+$('guard').value,hold:num('hold',$('guard').value==='-1'?1:0,60)})
 }
 if(mode==='gate')p.skin=+$('skin').value
 if(mode==='fog')Object.assign(p,{r:clamp(+$('fogRadius').value,.5,20),color:$('fogColor').value,power:+$('fogPower').value})
 if(mode==='lamp')Object.assign(p,{r:num('spread',1,24),color:$('color').value,power:+$('power').value})
 if(mode==='zone')Object.assign(p,{r:clamp(+$('range').value,4,36),kind:$('kind').value,count:num('count',1,1000)})
 return p
}
function update(){
 refresh()
 if(selected){
  const p=make(selected.x,selected.z)
  if(!allowed(p,selected)){tool(mode,selected);return}
  record();Object.assign(selected,p);save()
 }
}
$('tools').onclick=e=>{if(e.target.dataset.mode)tool(e.target.dataset.mode)}
$('settings').oninput=refresh
$('settings').onchange=e=>{
 if(e.target.id==='group')tiles()
 if(e.target.id==='guard')$('hold').value=e.target.value==='-1'?7:0
 if(e.target.type==='number')e.target.value=clamp(+e.target.value,+e.target.min,+e.target.max)
 update()
}
$('again').onclick=()=>tool(mode)
$('remove').onclick=()=>{if(selected)erase(selected)}

function allowed(p,ignore){
 const fail=msg=>{say(msg);return false}
 const solid=p.type==='prop'?radius(p,index):0
 const need=p.type==='gate'?1.7:p.type==='start'?.75:p.id>=701?.55:solid
 if(!insideIsland(p.x,p.z,need||.1))return fail('Chọn vị trí trên đảo')
 if(need){
  const near=(x,z,r)=>Math.hypot(x-p.x,z-p.z)<need+r
  if(waterCircles(doc.items).some(([x,z,r])=>near(x,z,r)))return fail('Vị trí trùng hồ nước')
  if(base.solids.some(([x,z,r])=>near(x,z,r)))return fail('Vị trí trùng vật cản trên đảo')
  for(const q of doc.items){
   if(q===ignore||q.type!=='prop'||!q.block)continue
   if(near(q.x,q.z,radius(q,index)))return fail('Vị trí trùng vật cản đã đặt')
  }
  if(solid){
   const s=start()
   if(near(s.x,s.z,.75)||doc.items.some(q=>(q.type==='gate'||q.id>=701)&&near(q.x,q.z,1)))return fail('Cần chừa lối cho điểm bắt đầu, Rune và Gate')
  }
 }
 return true
}
function place(at){
 if(doc.items.length>=4000)return say('Đã đạt giới hạn 4.000 mục')
 const p=make(at.x,at.z)
 if(!allowed(p))return
 record()
 if(['gate','start'].includes(mode))doc.items=doc.items.filter(q=>q.type!==mode)
 doc.items.push(p);save();render()
}
function erase(p){record();doc.items.splice(doc.items.indexOf(p),1);if(p.type==='stroke')rebuild();tool('erase');save()}
function fit(){zoom=1;cx=cz=0;resize()}
function resize(){
 W=canvas.clientWidth;H=canvas.clientHeight
 const d=Math.min(devicePixelRatio,2)
 canvas.width=W*d;canvas.height=H*d;ctx.setTransform(d,0,0,d,0,0)
 k=Math.max(.01,Math.min(W/182,H/140)*zoom);$('fit').textContent=Math.round(zoom*100)+'%';render()
}
function screen(p){return [W/2+(p.x-cx)*k,H/2+(p.z-cz)*slope*k]}
function world(u,v){return {x:cx+(u-W/2)/k,z:cz+(v-H/2)/(k*slope)}}
function wheel(f,u=W/2,v=H/2){
 const pos=world(u,v)
 zoom=clamp(zoom*f,.75,22);resize()
 const after=world(u,v)
 cx=clamp(cx+pos.x-after.x,-88,88);cz=clamp(cz+pos.z-after.z,-88,88)
}
$('plus').onclick=()=>wheel(1.35)
$('minus').onclick=()=>wheel(1/1.35)
$('fit').onclick=fit
$('guides').onclick=()=>{guides=!guides;render()}
function scaleBy(delta){
 if(mode==='brush')$('brush').value=+$('brush').value+delta*.25
 else if(mode==='rune'||mode==='prop')$('scale').value=+$('scale').value+delta*.1
 else if(mode==='zone'||mode==='lamp'||mode==='fog'){
  const el=$(mode==='zone'?'range':mode==='fog'?'fogRadius':'spread');el.value=clamp(+el.value+delta,+el.min,+el.max)
 }else return
 update()
}
canvas.onwheel=e=>{e.preventDefault();if(e.ctrlKey)scaleBy(-Math.sign(e.deltaY));else wheel(Math.exp(-clamp(e.deltaY,-150,150)*.002),e.offsetX,e.offsetY);hover=world(e.offsetX,e.offsetY)}
canvas.oncontextmenu=e=>e.preventDefault()
const touch=new Map()
function pinch(){
 const [a,b]=touch.values()
 return {d:Math.hypot(a.u-b.u,a.v-b.v),x:(a.u+b.u)/2,y:(a.v+b.v)/2}
}
function hit(u,v){
 let best,d=16
 for(const p of doc.items){
  if(p.type==='stroke')continue
  const [x,y]=screen(p),r=Math.hypot(u-x,v-y)
  if(r<=d){best=p;d=r}
 }
 if(best)return best
 return doc.items.slice().sort(order).reverse().find(p=>{
  if(p.type==='stroke'&&mode==='erase'){const a=world(u,v);return p.points.some(([x,z])=>(a.x-x)**2+(a.z-z)**2<=p.r**2)}
  if(!p.id)return false
  const [x,y]=screen(p),w=k*width(p,index),h=w*index[p.id][1],fy=p.id>=701||index[p.id][0]===4?.5:.91
  return Math.abs(u-x)<w/2&&v>y-fy*h&&v<y+(1-fy)*h
 })
}
function extend(at){
 const p=drag.stroke,step=p.r*.34
 let [x,z]=p.points.at(-1)||[at.x,at.z]
 const dx=at.x-x,dz=at.z-z,d=Math.hypot(dx,dz)
 const n=p.points.length?Math.min(1024,Math.floor(d/step)):1
 for(let i=1;i<=n;i++){
  if(p.points.length>=1024||marks+p.points.length>=12000){say('Đã đạt giới hạn nét vẽ');break}
  const u=round(x+dx*i/n),v=round(z+dz*i/n)
  if(!canPaint(u,v,p))continue
  if(p.material==='water'){
   const s=start()
   if(Math.hypot(u-s.x,v-s.z)<p.r+.8||doc.items.some(q=>(q.id>=701||q.type==='gate')&&Math.hypot(q.x-u,q.z-v)<p.r+1.7)){
    say('Hồ nước cần cách điểm bắt đầu, Rune và Gate');break
   }
  }
  p.points.push([u,v]);paint.stamp(p,u,v)
 }
 render()
}
canvas.onpointerdown=e=>{
 if(!ready)return
 canvas.setPointerCapture(e.pointerId)
 const u=e.offsetX,v=e.offsetY
 touch.set(e.pointerId,{u,v})
 if(touch.size>1){if(drag?.stroke)rebuild();drag={pinch:pinch()};return}
 if(mode==='brush'&&e.button===0&&doc.items.length<4000){
  const pos=world(u,v)
  drag={stroke:{type:'stroke',x:round(pos.x),z:round(pos.z),material,r:+$('brush').value,opacity:['water','clear'].includes(material)?1:+$('opacity').value,points:[]}}
  extend(pos);return
 }
 const target=e.button===0&&(mode==='pick'||selected||mode==='erase')?hit(u,v):null
 drag={u,v,cx,cz,target,pan:e.button!==0||mode==='pan'||mode==='brush',move:false}
}
canvas.onpointermove=e=>{
 if(!ready)return
 const u=e.offsetX,v=e.offsetY
 hover=world(u,v)
 $('coord').textContent='X '+hover.x.toFixed(1)+'  Z '+hover.z.toFixed(1)
 if(touch.has(e.pointerId))touch.set(e.pointerId,{u,v})
 if(drag?.stroke){extend(hover);return}
 if(drag?.pinch&&touch.size>=2){
  const n=pinch();wheel(n.d/Math.max(1,drag.pinch.d),n.x,n.y);drag.pinch=n
 }else if(drag&&!drag.pinch){
  const dx=u-drag.u,dy=v-drag.v
  if(Math.hypot(dx,dy)>5)drag.move=true
  if(drag.move){
   if(drag.target&&mode!=='erase'){
    drag.ghost={...drag.target,x:round(drag.target.x+dx/k),z:round(drag.target.z+dy/(k*slope))}
   }else{
    cx=clamp(drag.cx-dx/k,-88,88);cz=clamp(drag.cz-dy/(k*slope),-88,88)
   }
  }
 }
 render()
}
canvas.onpointerup=e=>{
 touch.delete(e.pointerId)
 const d=drag;drag=null;hover=null;render()
 if(!d||d.pan||d.pinch)return
 if(d.stroke){
  if(d.stroke.points.length){
   record();[d.stroke.x,d.stroke.z]=d.stroke.points[0]
   doc.items.push(d.stroke);marks+=d.stroke.points.length
   if(doc.items.some(p=>p.material==='water'))paint.rebuild(doc.items)
   save()
  }
  return
 }
 if(d.ghost){
  if(allowed(d.ghost,d.target)){record();Object.assign(d.target,d.ghost);tool(typeOf(d.target),d.target);save()}
  return
 }
 if(d.move)return
 if(mode==='erase'){if(d.target)erase(d.target);return}
 if(mode==='pick'||selected){if(d.target)tool(typeOf(d.target),d.target);else tool('pick');return}
 place(world(d.u,d.v))
}
canvas.onpointercancel=e=>{touch.delete(e.pointerId);if(drag?.stroke)rebuild();drag=null;render()}
canvas.onpointerleave=()=>{hover=null;render()}
document.addEventListener('keydown',e=>{
 if(!ready||drag||document.querySelector('dialog[open]'))return
 const ctrl=e.ctrlKey||e.metaKey
 if(e.key==='F6'){e.preventDefault();$('play').click();return}
 if(e.key==='F2'){e.preventDefault();$('name').select();return}
 if(ctrl&&e.code==='KeyS'){e.preventDefault();$('save').click();return}
 if(['INPUT','SELECT'].includes(e.target.tagName)&&!['range','checkbox'].includes(e.target.type)){
  if(e.key==='Enter')e.target.blur()
  return
 }
 if(ctrl&&e.code==='KeyZ'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
 if(ctrl&&e.code==='KeyY'){e.preventDefault();$('redo').click()}
 if(!ctrl&&e.code==='KeyH')tool('fog')
 if(e.key==='Escape')tool('pick')
 if(e.key==='Delete'&&selected)erase(selected)
})
const editorFrame=frameGate()
function draw(t){
 if(!editorFrame(t)){raf=requestAnimationFrame(draw);return}
 raf=0
 if(!ready)return
 ctx.fillStyle='#071933';ctx.fillRect(0,0,W,H)
 const x=W/2-cx*k,y=H/2-cz*k*slope
 ctx.drawImage(terrain,x-96*k,y-terrain.height/64*k,192*k,terrain.height/32*k)
 if(preset==='Ultra HD')detail.draw(ctx,x,y,k,W,H)
 paint.draw(ctx,x,y,k)
 const ellipse=(x,y,r,c,fill=true)=>{
  ctx.beginPath();ctx.ellipse(x,y,r,r*slope,0,0,Math.PI*2)
  ctx.strokeStyle=c;ctx.lineWidth=1.5;ctx.stroke()
  if(fill){ctx.fillStyle=c+'24';ctx.fill()}
 }
 const pin=(x,y,name,c)=>{
  ctx.font='bold 12px Be, sans-serif';ctx.textAlign='center'
  const w=ctx.measureText(name).width+16
  ctx.fillStyle='#07121deb';ctx.fillRect(x-w/2,y-31,w,21)
  ctx.fillStyle=c;ctx.fillText(name,x,y-16)
  ctx.beginPath();ctx.arc(x,y,4.5,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#07121d';ctx.stroke()
 }
 if(mode==='brush'&&hover)ellipse(...screen(hover),+$('brush').value*k,'#89f9d3')
 const list=doc.items.filter(p=>p.type!=='stroke').map(p=>p===drag?.target&&drag.ghost?drag.ghost:p).sort(order)
 if(!list.some(p=>p.type==='start'))list.unshift({...start(),type:'start'})
 if(!list.some(p=>p.id>=701)&&guides){
  for(const site of base.sites){const [x,y]=screen(site);ellipse(x,y,2.85*k,'#e6c789');if(zoom>1.65)pin(x,y,site.name,'#ffdd99')}
 }
 if(guides&&zoom>2.3)for(const [x,z,r] of base.solids)ellipse(...screen({x,z}),r*k,'#d7eaff55'.slice(0,7),false)
 const ghost=hover&&!drag&&!selected&&!['erase','pick','brush','pan'].includes(mode)?make(hover.x,hover.z):null
 if(ghost){list.push(ghost);list.sort(order)}
 for(const p of list){
  const [u,v]=screen(p)
  if(p.type==='prop')getArt(p.id)
  ctx.globalAlpha=p===ghost?.62:1
  drawItem(ctx,p,u,v,k,index,images)
  ctx.globalAlpha=1
 }
 for(const p of list){
  const [u,v]=screen(p)
  if(p.type==='zone'){
   ellipse(u,v,p.r*k,'#ff7565')
   pin(u,v,kinds[p.kind]+' × '+p.count,'#ffa281')
  }
  if(p.type==='prop'&&p.id>=701){ellipse(u,v,width(p,index)*.5*k,'#ffd984',false);pin(u,v,'Rune '+(p.id-700),'#ffdc93')}
  if(p.type==='fog'&&(guides||p===ghost||p===selected))pin(u,v,'Sương',p.color)
  if(p.type==='lamp'&&guides)pin(u,v,'Đèn',p.color)
  if(p.type==='gate')pin(u,v,'Gate '+(p.skin+1),'#bda5ff')
  if(p.type==='start')pin(u,v,'Bắt đầu','#7ff4ca')
  if(p.type==='prop'&&p.block&&guides)ellipse(u,v,radius(p,index)*k,'#ffc085')
  if(p===selected||p===drag?.ghost||p===ghost||guides&&p.id&&['pick','erase'].includes(mode))ellipse(u,v,p===selected?12:5,'#83ffea')
 }
}
new ResizeObserver(resize).observe(canvas)
function nativeMap(){
 if(Object.hasOwn(db.docs,db.last))load(db.last);else create(1)
}
function resetHash(){history.replaceState(null,'',location.pathname)}
$('link').onclick=async()=>{
 if(!save()||!check()){$('files').close();return}
 try{
  if(doc.pc)throw Error('Map có nền PC. Chọn Xuất tệp để gửi kèm đồ họa và va chạm.')
  $('url').value=await shareLink(doc)
  $('copyResult').textContent=''
  $('share').hidden=!navigator.share
  $('files').close();$('send').showModal()
 }catch(err){alert(err.message)}
}
$('clip').onclick=async()=>{
 $('url').select()
 try{await navigator.clipboard.writeText($('url').value);$('copyResult').textContent='Đã sao chép link'}
 catch{$('copyResult').textContent='Link đã được chọn. Nhấn Ctrl + C hoặc giữ để sao chép.'}
}
$('share').onclick=async()=>{
 try{await navigator.share({title:doc.name,url:$('url').value})}
 catch(err){if(err.name!=='AbortError')$('copyResult').textContent='Hãy dùng Sao chép link.'}
}
async function receive(){
 try{
  const incoming=await parseLink(location.hash,index)
  const map=await fetch('islands/'+incoming.island+'.json').then(r=>r.json())
  installIsland(map);applyMap(map,incoming,index)
  const error=reachable(map)
  $('sharedName').textContent=incoming.name
  $('summary').textContent=(incoming.island?'Đảo '+incoming.island:'Đảo trống')+' · '+incoming.items.length+' mục · '+map.enemyZones.length+' vùng quái. '+(error||'Chơi ngay sẽ không thay đổi bản đồ đã lưu của bạn.')
  $('try').disabled=!!error
  $('try').onclick=()=>{
   try{sessionStorage.setItem('halite.shared',JSON.stringify(incoming));location.href='./?preview=shared'}
   catch{alert('Không đủ bộ nhớ để mở map.')}
  }
  $('keep').onclick=()=>{
   $('received').close();resetHash()
   const n=key();db.docs[n]=incoming;load(n)
  }
  $('skip').onclick=()=>{$('received').close();resetHash();nativeMap()}
  $('received').oncancel=e=>{e.preventDefault();$('skip').click()}
  $('received').showModal()
 }catch{alert('Không đọc được link bản đồ. Hãy thử nhập tệp gốc.');resetHash();nativeMap()}
}
if(location.hash.startsWith('#map='))receive();else nativeMap()

