// Row-major 6 × 4 WebP sheet. Related skills share art with a distinct badge.
export const tiles={
 armor:0,boomerang:1,drone:2,crit:3,orbit:4,gem:5,
 dash:6,dashRange:6,dashHit:6,fire:7,giant:8,power:9,seek:10,ice:11,
 leech:12,bolt:13,moveSpeed:14,multi:15,pierce:16,venom:17,
 speed:18,regen:19,bounce:20,nova:21,split:22,vitality:23,mend:23,
 boost:9,bonus:3
}
export const pickupArt='./assets/pickup.png'
const badges={dashRange:'↔',dashHit:'✦',mend:'+',boost:'+',bonus:'★'}
function tile(id){
 if(id==='pickup')return '<i class="pickupIcon" style="background-image:url('+pickupArt+')"></i>'
 if(id==='drone')return '<i class="lanternIcon"></i>'
 const index=tiles[id]
 return '<i style="background-position:'+index%6*20+'% '+Math.floor(index/6)*100/3+'%"></i>'
}
export function skillArt({id,a,b}){
 const badge=badges[id]
 return '<i class="skillArt'+(a?' fused':'')+'" aria-hidden="true">'+
  (a?tile(a)+tile(b):tile(id))+(badge?'<sup>'+badge+'</sup>':'')+'</i>'
}
