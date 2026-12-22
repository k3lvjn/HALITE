import {loadout} from './ammo.js'
import {tuning} from './weaponTuning.js'

// Two styles per gun, plus a shared defensive option. Runtime counters live on the run.
export const styles=[
 ['backshot','Bắn khi lướt','dash','dashHit','Sau lướt, bắn ngược theo đường vừa đi nếu có địch.','Mất phát bắn phía trước.','Ưu tiên địch vừa lướt qua.'],
 ['relay','Đạn tiếp sức','bounce','boomerang','Khi đi bộ, đạn trúng hai mục tiêu sẽ quay về.','Bỏ những lần nảy còn lại.','Đón đạn hồi 8 thể lực mỗi giây.'],
 ['lock','Khóa mục tiêu','crit','pierce','Trúng 3 loạt liên tiếp, loạt kế xuyên thêm 2 địch và mạnh hơn 30%.','Đổi mục tiêu mất chuỗi.','Chuyển một dấu sang địch kế tiếp.'],
 ['command','Chỉ huy drone','drone','seek','Nhận drone trinh sát. Bắn để đánh dấu mục tiêu trong 3 giây. Lướt xóa dấu.','Giảm 12% sát thương trực tiếp.','Cả đội tập kích dấu, rồi chia mục tiêu.'],
 ['paint','Rải dấu','split','speed','Quét đạn để đánh dấu 4 địch. Dùng E truyền trạng thái và phóng điện giữa các dấu.','Cần ít nhất 2 địch.','Mảnh vỡ cũng có thể đặt dấu.'],
 ['heat','Dồn áp lực','speed','seek','Giữ cò tích nhiệt, nhả cò hoặc lướt để xả vào địch vừa trúng.','Đủ 10 loạt sẽ quá nhiệt 0,8 giây.','Loạt sau khi xả bám địch và giảm tản.'],
 ['breach','Phá vây','dash','dashHit','Trong 1 giây sau lướt, loạt đầu đẩy mạnh cả hình quạt.','Tầm bắn giảm 15%.','Tách đàn sang hai bên, đánh dấu yếu lên boss.'],
 ['slug','Đạn đặc','pierce','boomerang','Ngồi gom cả loạt thành 1 viên xuyên hàng. Đứng để bắn chùm.','Mất góc phủ khi ngồi.','Viên đặc quay về thẳng vị trí mới, xuyên thêm 2 mục tiêu trên đường về.'],
 ['line','Xếp hàng','pierce','crit','Xuyên 2 địch trong một phát để cường hóa phát tiếp. Tự ngắm tìm đường xuyên.','Giảm 10% tốc độ bắn.','Phát cường hóa săn địch nhiều máu.'],
 ['hunt','Săn thủ lĩnh','power','seek','Ngồi 0,5 giây. Bắn từ 8 m để tăng 35% sát thương và đánh dấu con mồi.','Phát lấy đà không nảy.','Phát kế bám dấu trong 3 giây.'],
 ['mines','Gài mìn','nova','giant','Đặt tối đa 3 mìn tại điểm trúng. Nhấn E kích nổ trong 8 giây.','Sát thương nổ tức thời giảm một nửa.','Sóng tự động kích mìn trong vòng.'],
 ['wall','Giữ tuyến','orbit','armor','Đi bộ bắn để nối 3 điểm trúng gần nhất thành tuyến làm chậm trong 4 giây.','Lướt xóa tuyến.','Tinh thể chạm tuyến đẩy lùi quái.'],
 ['counter','Tụ lực','nova','armor','Chặn đạn bằng E để cường hóa loạt kế thêm 50%.','Lực đẩy của E giảm một nửa.','Phản kích tạo khoảng trống quanh điểm trúng.']
].map(([id,name,a,b,desc,cost,bonus],icon)=>({id,name,a,b,desc,cost,bonus,icon,style:true}))
export function styleChoices(id){
 return [styles[2*id-2],styles[2*id-1],styles[12]]
}
export const paired=g=>!!(g.build&&g.ranks[g.build.a]&&g.ranks[g.build.b])
export function initBuild(g){
 g.build=null;g.specialties={};g.picks={};g.comboWait=0;g.comboOffered=false;g.nextVariant=0;g.skippedVariant=null
 g.tech={marks:[],mines:[],wall:[],heat:0,lock:0,charge:0,next:0}
}
export function equipBuild(g,s){
 const picks=g.picks
 initBuild(g)
 g.picks=picks||{};g.build=s
}
export const weaponOf=g=>g.hero.motion?loadout(g.hero.motion).id:2
const featured=[null,['bounce','moveSpeed','dash'],['power','pierce','drone'],['speed','split','seek'],['multi','dashHit','armor'],['pierce','crit','power'],['nova','giant','orbit']]
const safety=['moveSpeed','armor','vitality','dash','regen','pickup','leech']
export function suggested(g,pool,slot){
 const s=g.build
 let wanted
 if(slot===0)wanted=s?[s.a,s.b]:g.level===2?featured[weaponOf(g)]:null
 if(slot===1&&s&&g.level%2===0)wanted=safety
 if(!wanted)return
 const list=pool.filter(p=>wanted.includes(p.id)&&(!s||slot!==0||!g.ranks[p.id]))
 if(s&&slot===0&&(g.comboOffered||g.rewardSite||Math.random()>.5))return
 return list[Math.floor(Math.random()*list.length)]
}
export function requiredCard(g,previous,pool){
 if(!g.build||previous.length||g.rewardSite||g.comboOffered||paired(g)||g.level>=20)return
 const {a,b}=g.build
 if(!g.ranks[a]&&!g.ranks[b])return
 if(++g.comboWait<3)return
 g.comboOffered=true
 return pool.find(s=>s.id===(g.ranks[a]?b:a))
}
export const variants=[
 ['drone','swarm','Tập kích','Drone cùng tấn công mục tiêu bạn vừa bắn trong 3 giây.',13],
 ['drone','patrol','Tuần tra','Mỗi drone săn một địch riêng và tăng tầm 3 m. Không bắn trùng trong cùng nhịp.',13],
 ['nova','pull','Xoáy hút','E kéo địch thường vào tâm xung thay cho đẩy lùi. Vẫn chặn đạn.',14],
 ['nova','front','Phá sóng','E vươn xa thêm 50% trong hình quạt phía trước. Lưng mất bảo vệ.',14],
 ['boomerang','short','Thu sớm','Đạn trở về sau nửa tầm bay, giúp lượt về trúng sớm hơn.',15],
 ['boomerang','fixed','Neo đạn','Đạn quay về nơi khai hỏa. Bạn có thể rời đường đạn để né đòn.',15]
].map(([key,id,name,desc,icon])=>({key,id,name,desc,icon,special:true}))
export function variantChoices(g){
 if(!g.endless||!g.build||g.level<40||Object.keys(g.specialties).length>=2)return []
 if(!g.rewardSite&&g.quest?.list&&g.quest.cleared<g.quest.list.length)return []
 const eligible=variants.filter(s=>!g.specialties[s.key]&&g.ranks[s.key]>=(s.key==='drone'?4:5)&&
  g.picks[s.key]>=3&&!(s.key==='drone'&&g.build.id==='command')&&!(s.key==='boomerang'&&g.build.id==='slug')&&
  !(s.id==='pull'&&g.build.id==='counter')&&!(s.id==='fixed'&&g.build.id==='relay'))
 const next=eligible.find(s=>s.key!==g.skippedVariant)||eligible[0]
 return next?eligible.filter(s=>s.key===next.key):[]
}
export function skillLimit(g,s){
 const stat=g.campaign?.stats
 switch(s.id){
  case 'armor':return 15
  case 'ice':return 9
  case 'leech':return Math.max(0,Math.ceil((1-(stat?.[5]||0))/.15-1e-8))
  case 'crit':return Math.max(0,Math.ceil((1-tuning(g.campaign).crit-(g.heroSpec?.passive?.crit||0)/100-(g.runes?.[6]?.03:0))/.05-1e-8))
  default:return s.max
 }
}
export const buildIcon=i=>'<i class="skillArt" aria-hidden="true"><i class="buildIcon" style="background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100/3+'%"></i></i>'
export const comboName=(s,list)=>[s.a,s.b].map(k=>list.find(t=>t.id===k).name).join(' + ')
export function buildCard(s,i,list){
 const title=s.style?'Lối chơi':('Tinh thông · '+list.find(t=>t.id===s.key).name)
 const info=s.style?'<em>'+s.cost+'</em><small class="comboName">'+comboName(s,list)+'</small>':'<small class="comboName">'+list.find(t=>t.id===s.key).name+'</small>'
 return '<div class="offer buildOffer" style="--tone:'+['#ffba76','#93e6ff','#88e8c2'][i]+'"><button class="take" data-go="skill-'+s.id+'"><kbd>'+(i+1)+'</kbd>'+buildIcon(s.icon)+'<div><small>'+title+'</small><b>'+s.name+'</b><span>'+s.desc+'</span>'+info+'</div></button></div>'
}
export function buildInfo(g,list){
 if(!g.build)return ''
 const s=g.build
 const spec=variants.filter(v=>g.specialties[v.key]===v.id).map(v=>'<p>'+v.name+' · '+v.desc+'</p>').join('')
 const ok=paired(g)
 return '<div class="buildInfo">'+buildIcon(s.icon)+'<b>'+s.name+'</b><p>'+s.desc+' '+s.cost+'</p><strong>'+(ok?'✓ ':'')+comboName(s,list)+'</strong><p>'+(ok?'Đang kích hoạt':'Khi đủ cặp')+' · '+s.bonus+'</p>'+spec+'</div>'
}
