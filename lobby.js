import {mobile} from './mobile.js'
import {gates} from './gates.js'
import {worldOf,roomOf,rooms,unlocked,firstRoom,stageLabel,difficulty,lastStage} from './survivalMaps.js'
import {roomGear,shades,grades} from './forge.js'
import {picked,signatures} from './loot.js'
import {equipped,wallet} from './workshop.js'
import {rackArt} from './loadoutBar.js'
import {runPoses} from './runPoses.js'
import {ammo,perks} from './ammo.js'
import {preview} from './weaponTuning.js'
import {challenge} from './matchups.js'

function advice(match,p,step){
 if(!match)return ''
 const boost=roomGear(p,match.gun,step).roomBoost
 const bonus=boost?' <span>+'+Math.round((boost-1)*100)+'% sát thương cho '+runPoses[match.gun]+' riêng màn này.</span>':''
 return '<div class="gunAdvice"><strong>'+match.name+' · Gợi ý '+runPoses[match.gun]+'</strong> '+match.tip+bonus+'</div>'
}

const gate=i=>'<img alt="" decoding="async" src="./assets/gates/'+gates[i][0]+'.webp">'
const mapNo=n=>String(n).padStart(2,'0')
const go=(action,name,current=false)=>'<button data-go="'+action+'" aria-pressed="'+current+'">'+name+'</button>'
export function chapters(names,cleared){
 return '<div class="trip"><div id="chapters">'+names.map((name,i)=>{
  const locked=i>cleared
  return '<button data-go="chapter-'+(i+1)+'" '+(locked?'disabled':'')+'>'+gate(i)+'<div><b>'+mapNo(i+1)+'　'+(locked?'Khóa':i<cleared?'Đã qua':'Đang mở')+'</b><span></span></div></button>'
 }).join('')+'</div><div class="lobbyFoot"><small>Đứng trên mỗi Rune 15 giây. Hoàn thành 9 nhiệm vụ để mở cổng.</small>'+go('home','‹ Menu chính')+'</div></div>'
}
function stages(p,step){
 const m=difficulty(step),world=worldOf(step),start=firstRoom(world),limit=unlocked(p)
 const tiles=gates.map(([,tone],i)=>{
  const locked=firstRoom(i+1)>limit,active=world===i+1
  const done=Math.min(rooms,Math.max(0,limit-firstRoom(i+1)+(p.survivalComplete?1:0)))
  return '<button data-go="map-'+(i+1)+'" aria-pressed="'+active+'" '+(locked?'disabled':'')+' style="--tone:'+tone+'"><b>'+mapNo(i+1)+'</b>'+gate(i)+'<span>'+(locked?'Khóa':done===rooms?'Đã qua':done+' / '+rooms)+'</span></button>'
 }).join('')
 const choices=Array.from({length:rooms},(_,i)=>{
  const n=start+i
  return '<button data-go="room-'+n+'" aria-pressed="'+(step===n)+'" '+(n>limit?'disabled':'')+'>Màn '+(i+1)+'<small>'+(n>limit?'Khóa':n<limit||p.survivalComplete?'Đã qua':n===step?'Đang chọn':'Đã mở')+'</small></button>'
 }).join('')
 const goal=step===lastStage?'hoàn thành Sinh tồn':roomOf(step)===rooms?'mở map '+mapNo(world+1):'mở màn '+(roomOf(step)+1)
 return '<div class="islands">'+tiles+'</div><div class="rooms">'+choices+'</div><div class="missionBrief"><div><b>'+stageLabel(step)+'　<span id="survivalName"></span></b><small>Súng rơi <strong style="color:'+shades[world-1]+'">'+grades[world-1]+'</strong> · 9 Rune × 15 giây. Vào cổng để '+goal+'.</small>'+advice(challenge(step),p,step)+'</div><div class="factors">'+['Máu quái','Sát thương quái','Linh hồn'].map((name,i)=>'<div>'+name+'<strong>× '+[m.hp,m.dmg,m.rate][i].toLocaleString('vi')+'</strong></div>').join('')+'</div></div>'
}
// Preview an individual copy with the same room bonus and passive stats as launch.
// Only the explicit equip action mutates the vault.
export function gunCopies(p,id,step){
 const active=picked(p,id)
 return (p.loot||[]).filter(w=>w.id===id).map(w=>{
  const equipped=[...(p.equipped||[])]
  equipped[id-1]=w.uid
  const mock={...p,equipped},gear=roomGear(mock,id,step)
  return {w,active:w===active,mock,stats:preview(gear,id)}
 }).sort((a,b)=>Number(b.active)-Number(a.active)||b.w.rank-a.w.rank||b.stats.dps-a.stats.dps||b.w.uid-a.w.uid)
}
export function weaponInfo(p,id,step,page=0,uid=0){
 const copies=gunCopies(p,id,step),size=3,pages=Math.max(1,Math.ceil(copies.length/size))
 page=Math.min(pages-1,Math.max(0,page))
 const active=picked(p,id),visible=copies.slice(page*size,(page+1)*size)
 const selected=visible.find(row=>row.w.uid===uid)||visible[0]
 const changing=selected&&!selected.active
 const base=preview(roomGear(p,id,step),id),stats=selected?.stats||base
 const facts=['damage','rate','dps'].map((key,i)=>{
  const diff=+(stats[key]-base[key]).toFixed(1)
  return '<div>'+['Sát thương','Phát/giây','DPS màn này'][i]+'<strong>'+stats[key].toLocaleString('vi',{maximumFractionDigits:1})+'</strong>'+(changing?'<i class="'+(diff<0?'lower':'')+'">'+(diff>0?'+':'')+diff.toLocaleString('vi')+'</i>':'')+'</div>'
 }).join('')
 const rows=visible.map(({w,active,stats})=>{
  const skill=signatures[w.signature]?.[0]||'Xưởng'
  return '<button data-go="copy-'+page+'-'+w.uid+'" aria-pressed="'+(selected.w===w)+'" style="--rarity:'+shades[w.t]+'"><b>#'+w.uid+'　'+grades[w.t]+' +'+w.rank+'</b><span>'+skill+(w.keep?' ★':'')+'</span><span>'+stats.dps+' DPS</span>'+(active?'<em>Đã gán</em>':'')+'</button>'
 }).join('')
 const pageNav=pages>1?'<div class="copyNav"><button data-go="copies-'+(page-1)+'" aria-label="Trang trước" '+(!page?'disabled':'')+'>‹</button>'+(page+1)+' / '+pages+'<button data-go="copies-'+(page+1)+'" aria-label="Trang sau" '+(page+1>=pages?'disabled':'')+'>›</button></div>':''
 const footer=changing?'<span>So với '+(active?'#'+active.uid:'bản chuẩn')+'</span><button data-go="assign-'+selected.w.uid+'">Gán #'+selected.w.uid+'</button>':'<span>Đang dùng · '+runPoses[id]+(active?' #'+active.uid:'')+'</span>'
 return '<div class="gunPreview copies"><div class="copyHead"><b>'+runPoses[id]+' · '+copies.length+' khẩu</b>'+pageNav+'</div><div class="copyList">'+rows+'</div><small>'+equipped(selected?.mock||p,id)+'</small><div class="factors">'+facts+'</div><div class="copyFoot">'+footer+'</div></div>'
}
export function rack(id,match=null,p=null){
 return '<div id="rack">'+ammo.slice(1).map(a=>{
  const w=p&&picked(p,a.id)
  const spare=p?.loot?.filter(b=>b.id===a.id&&b!==w&&b.rank>0)||[]
  const extra=spare.length?'<em title="Súng đã nâng cấp chưa gán">'+spare.length+' đã nâng trong kho</em>':''
  const tag=w?'<span class="gunTag" style="color:'+shades[w.t]+'">#'+w.uid+' · '+grades[w.t]+' +'+w.rank+extra+'</span>':''
  return '<button data-go="pick-'+a.id+'" style="--tone:'+a.accent+'" aria-pressed="'+(id===a.id)+'"><kbd>'+a.id+'</kbd>'+(match?.gun===a.id?'<span class="gunBest">Gợi ý</span>':'')+rackArt(a.id)+'<b>'+runPoses[a.id]+'</b>'+tag+'<small>'+perks[a.id]+'</small></button>'
 }).join('')+'</div>'
}
export function lobby(v,stage,id,weapons,chapter){
 const p=v.p
 const nav=go(chapter?'chapters':'maps',chapter?'Chọn màn':'Bản đồ',!weapons)+go('weapons','Vũ khí',weapons)+go('smith',mobile?'Xưởng':'Xưởng nâng cấp')+go('armory',mobile?'Kho súng':'Kho vũ khí · '+(p.loot?.length||0))+go('passives',mobile?'Kỹ năng':'Cây kỹ năng')
 const match=chapter?null:challenge(stage)
 const body=weapons?advice(match,p,stage)+'<div class="armSpace">'+rack(id,match,p)+'<div id="gearInfo">'+weaponInfo(p,id,chapter?0:stage)+'</div></div>':stages(p,stage)
 const current=weapons?(chapter?'<span id="chapterName"></span>':stageLabel(stage)):'<span id="gearInfo">'+runPoses[id]+'　·　'+equipped(p,id)+'</span>'
 return '<div class="lobby"><div class="lobbyNav">'+nav+'</div>'+wallet(v)+body+
 '<div class="lobbyFoot">'+go('home','‹ Menu chính')+'<div class="loadSummary">'+current+'</div>'+(weapons?'':go('weapons','Đổi súng'))+'<button class="primary" id="launch" data-go="launch">Vào trận · '+runPoses[id]+'</button></div></div>'
}

