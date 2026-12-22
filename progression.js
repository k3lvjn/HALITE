export const runeNames=['Hỏa · +5% sát thương','Băng · Quái chậm 5%','Lôi · +5% tốc bắn','Sinh mệnh · +10 máu tối đa','Hoàng kim · +15% linh hồn','Phong · +5% tốc chạy','Chiến tranh · +3% chí mạng','Hồi phục · Hồi 30 máu','Thời gian · Giảm 10% hồi lướt và xung']
export function runeIndex(name,i){
 const id=/^Rune 0?([1-9])$/.exec(name)
 return id?Number(id[1])-1:i%9
}
export function bless(g,i){
 const a=g.runes??=[],h=g.hero
 if(a[i]){h.hp=Math.min(h.max,h.hp+10);return 'Rune trùng · Hồi 10 máu'}
 a[i]=true
 if(i===3){h.max+=10;h.hp+=10}
 if(i===7)h.hp=Math.min(h.max,h.hp+30)
 return runeNames[i]
}
export const branches=[
 {id:'burst',name:'Dư chấn',desc:'Mỗi 4 loạt trúng tạo một vụ nổ nhỏ, gây 35% sức mạnh.'},
 {id:'trail',name:'Dấu ấn lướt',desc:'Lướt để lại vệt nguyên tố gây sát thương và làm chậm trong 2 giây.'},
 {id:'focus',name:'Điểm yếu',desc:'Gây thêm 15% sát thương trực tiếp lên tinh anh và boss.'}
]
export function evolved(g){
 const b=g.branches||[]
 return b.length<2?'':!b.includes('burst')?'Săn đuổi':!b.includes('focus')?'Địa chấn':'Phá thành'
}
export function pathInfo(g){
 if(!g.element)return ''
 const name=evolved(g),effect={ 'Săn đuổi':'Vệt lướt gây gấp đôi sát thương','Địa chấn':'Mở rộng vụ nổ lên 3 m','Phá thành':'Tăng sát thương lên tinh anh và boss từ 15% lên 25%' }
 return '<p>'+branches.filter(b=>g.branches.includes(b.id)).map(b=>b.name).join(' + ')+(name?' → '+name+' · '+effect[name]:'Chọn hai nhánh ở cấp 25 và 30')+'<br>'+(g.level>=80?'Q · Thức tỉnh · 14 giây':g.level>=60?'Q · Tuyệt kỹ · 20 giây':'Cấp 60 mở tuyệt kỹ Q · Cấp 80 thức tỉnh')+'</p>'
}
export function report(g){
 const rows=Object.entries(g.damageLog||{}).sort((a,b)=>b[1]-a[1])
 if(!rows.length)return ''
 const dps=n=>(n/Math.max(1,g.elapsed)).toFixed(1)
 return '<details class="gearBonus"><summary>Sát thương · '+dps(rows.reduce((n,r)=>n+r[1],0))+' DPS</summary>'+rows.map(([key,v])=>'<div>'+key+' · '+Math.round(v)+' <b>'+dps(v)+' DPS</b></div>').join('')+'</details>'
}
