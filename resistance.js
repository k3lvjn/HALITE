const names={fire:'Lửa',ice:'Băng',bolt:'Sét',venom:'Độc',gem:'Tinh thể'}
const elements=Object.keys(names)
export function assignResistance(e,random=Math.random){
 if(e.resist||e.dummy||(e.type!=='boss'&&e.role!=='elite'))return
 e.resist=elements[Math.floor(random()*elements.length)]
 e.resistPct=e.type==='boss'?35:25
 e.resistLabel='Kháng '+names[e.resist]+' '+e.resistPct+'%'
}
export function resistedDamage(e,damage,element,fusion){
 if(!element||!e.resist||damage<=0)return damage
 const mixed=fusion?.id===element&&(fusion.a===e.resist||fusion.b===e.resist)
 const share=element===e.resist?1:(mixed ? 0.5 : 0)
 return share?Math.max(1,Math.round(damage*(1-share*e.resistPct/100))):damage
}
export function resistanceBadge(c,e,x,y,color){
 c.save()
 c.globalAlpha=.96
 c.fillStyle='#131421'
 c.fillRect(x-53,y-9,106,18)
 c.fillStyle=color
 c.font='bold 12px sans-serif'
 c.textAlign='center';c.textBaseline='middle'
 c.fillText(e.resistLabel,x,y,102)
 c.restore()
}
