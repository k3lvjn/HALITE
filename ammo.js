// Values in arena units, keyed by the six prop IDs. Free locomotion uses Dawn.
export const ammo=[null,
 {id:1,name:'Ngọc sáng',element:'normal',color:'#ffe4a7',accent:'#47ffd4',tip:[0,.014,.187],speed:18,life:1.07,rate:1.82,power:1.86,size:.105,trail:.026,pitch:930,bounce:1},
 {id:2,name:'Xung lam',element:'normal',color:'#ffe4a7',accent:'#3bcaff',tip:[0,.006,.527],speed:23,life:.97,rate:1,power:1,size:.062,trail:.044,pitch:690},
 {id:3,name:'Tia chớp',element:'normal',color:'#ffe4a7',accent:'#00f4ff',tip:[0,.031,.344],speed:27,life:.49,rate:.55,power:.57,size:.05,trail:.018,pitch:1290},
 {id:4,name:'Chùm lửa',element:'normal',color:'#ffe4a7',accent:'#ff8739',tip:[0,.009,.537],speed:19,life:.47,rate:3.94,power:1.03,size:.073,trail:.023,pitch:330,count:5},
 {id:5,name:'Tia xuyên',element:'normal',color:'#ffe4a7',accent:'#df78ff',tip:[0,.003,.718],speed:45,life:.72,rate:5.3,power:4.8,size:.067,trail:.112,pitch:1570,pierce:3},
 {id:6,name:'Lõi mặt trời',element:'normal',color:'#ffe4a7',accent:'#ffda44',tip:[0,.002,.532],speed:16,life:1,rate:1.33,power:1.21,size:.122,trail:.034,pitch:470,splash:1.22}
]
export const perks=[null,'Di chuyển +12% · Đạn nảy 1 lần','+20% sát thương boss · Đẩy lùi nhẹ','Tốc độ bắn cao nhất · Rải nhanh','+30% sát thương trong 4 m · Đẩy lùi gần','Xuyên 3 mục tiêu · Tia siêu tốc','Nổ lan quanh mục tiêu · Hỏa lực nặng']
export function impactDamage(b,e,hero){
 const factor=b.kind.id===2&&e.type==='boss'?1.2:
  b.kind.id===4&&(hero.x-e.x)**2+(hero.z-e.z)**2<=16?1.3:1
 return Math.round(b.damage*factor)
}
export function loadout(s){
 return ammo[s.style==='Pistol'?1:s.style==='Rifle'&&s.runPose>=3?s.runPose:2]||ammo[2]
}

// Sample the same projected elevation at both ends of a streak.
export function elevation(b,age){
 if(!b.own)return b.height
 return b.start.y+(.87-b.start.y)*Math.min(1,Math.max(0,age)/b.travelTime)
}
