import {fusionTotal,signatures} from './loot.js'
import {profiles,profilePanel} from './weaponTuning.js'
import {constellation} from './passives.js'
function academy(p){
 const tree=constellation(p)
 return '<button class="forgeLink" data-go="passives">Cây kỹ năng vĩnh viễn · Còn '+(tree.points-tree.ids.length)+' điểm</button>'
}
import {bestGear,grades,shades,lines,steps,price,risk} from './forge.js'
import {attributes,label,cost,caps,traits} from './traits.js'
import {rackArt} from './loadoutBar.js'
import {runPoses} from './runPoses.js'
export function wallet(v){
 return '<div class="balance">◆ '+v.p.wallet.toLocaleString('vi')+' linh hồn</div>'+(v.warning?'<div class="saveWarn">'+v.warning+'</div>':'')
}
export function equipped(p,id){
 const {t,stats,profile,uid,rank,signature}=bestGear(p,id)
 return '<span style="color:'+shades[t]+'">'+grades[t]+(uid?' #'+uid+' +'+rank+(signatures[signature]?' · '+signatures[signature][0]:''):'')+' · '+profiles[profile].name+'</span>'+stats.map((v,i)=>v?' · +'+v+(i===3?' ':'% ')+(i===0?'sát thương':traits[i][0].toLowerCase()):'').join('')
}
export function workshop(v,id,t,msg,confirm){
 const row=v.p.gear[id-1],s=row[t],next=t+1<row.length&&grades[t+1],active=bestGear(v.p,id)
 function bonusList(max,title){
  const extra=attributes(s,t,max)
  const tag=max?'max':'active'
  if(!extra.length)return ''
  return '<details class="gearBonus" id="bonus-'+tag+'"><summary>'+extra.length+' dòng phụ · '+title+'</summary>'+extra.map((m,i)=>{
   const key=tag+'-'+i
   return '<div style="color:'+shades[m.q]+'"><span>'+ (i+1)+'. '+label(m)+' · '+grades[m.q]+'</span><button data-go="trait-lock-'+key+'">'+(m.lock?'Mở khóa':'Khóa')+'</button><button data-go="trait-reroll-'+key+'" '+(m.lock||v.p.wallet<cost(t)?'disabled':'')+'>Tẩy ◆ '+cost(t)+'</button></div>'
  }).reverse().join('')+'<small>Tẩy luôn cho kết quả khác, có thể giảm phẩm. Dòng khóa được ưu tiên khi ghép. Tụt cấp vẫn mất dòng cuối. Giới hạn cộng thêm · '+traits.map(([n],i)=>n+' '+caps[i]+(i===3?'':'%')).join(' · ')+'</small></details>'
 }
 const details=(s.count?bonusList(false,'Bản đang nâng'):'')+(s.max?bonusList(true,'Bản MAX mới nhất'):'')
 const tabs=grades.slice(0,row.length).map((name,i)=>'<button aria-pressed="'+(t===i)+'" style="--quality:'+shades[i]+'" data-go="tier-'+i+'">'+name+'<small>'+row[i].max+' MAX</small></button>').join('')
 const body=s.count?lines.map((name,k)=>{
  const n=s.l[k],cost=price(t,n),ready=n===5
  return '<div class="statLine"><div><b>'+name+'　+'+(t*6+n)*steps[k]+'%</b><div class="pips">'+'<i></i>'.repeat(n)+'<u></u>'.repeat(5-n)+'</div><small>'+(ready?'Đã tối đa':'+'+steps[k]+'% · Thành công '+(100-risk[n])+'% · Tụt '+risk[n]+'%')+'</small></div><button data-go="roll-'+k+'" '+(ready||cost>v.p.wallet?'disabled':'')+' aria-label="Nâng '+name+'">'+(ready?'MAX':'+　◆ '+cost)+'</button></div>'
 }).join(''):'<div class="emptyStack">'+(s.max?'Đã tối đa '+s.max+' khẩu. ':'')+'Ghép '+fusionTotal+' khẩu '+grades[t-1]+' MAX để có thêm một khẩu '+grades[t]+'.</div>'
 return '<div class="smith" style="--quality:'+shades[t]+'">'+wallet(v)+'<div class="forgeColumns"><div><div class="itemHead">'+rackArt(id)+'<div><b>'+runPoses[id]+'</b><small>Đang dùng · '+equipped(v.p,id)+'</small></div></div>'+profilePanel(active,id)+academy(v.p)+'<button class="forgeLink" data-go="armory">Kho chiến lợi phẩm · '+(v.p.loot?.length||0)+'</button>'+(active.uid?'<div class="forgeNote">Đang dùng súng nhặt được. Mở kho để cường hóa khẩu #'+active.uid+'.</div>':'')+'</div><div><div class="forgeNote">Nâng bản xưởng</div><div class="tiers">'+tabs+'</div>'+
 '<div class="forgeNote">'+(t?'Bản đang nâng và dự trữ · '+s.count:'Tự nhận Common mới khi đạt MAX · Ưu tiên bản MAX')+'</div>'+body+
 '<div class="rollMsg" role="status">'+(msg||'Mỗi cấp thêm 1 dòng phụ. Tụt cấp mất dòng phụ mới nhất.')+'</div>'+details+
 (next?(confirm?'<div class="checkFuse">Dùng '+fusionTotal+' '+grades[t]+' MAX để tạo 1 '+next+' cấp 0. Không thể hoàn tác.<div><button data-go="cancelFuse">Hủy</button><button data-go="yesFuse">Xác nhận ghép</button></div></div>':'<button class="combine" data-go="combine" '+(s.max<fusionTotal?'disabled':'')+'>Ghép · '+s.max+'/'+fusionTotal+' '+grades[t]+' MAX　→　'+next+'</button>'):'<div class="forgeNote">Mythic · Phẩm cao nhất</div>')+
 '</div></div><button class="plain" data-go="backRack">‹ Chọn súng khác / Vào trận</button></div>'
}
