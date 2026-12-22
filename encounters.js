// Automatic islands only. Commit a formation on the first successful spawn,
// so changing direction mid-pack cannot turn a flank into a full surround.
export function encounters(g){
 let group=0,index=0,size=0,heading=0,pattern=0,until=0
 let completed=0,ring=g.ring,gate=g.gate
 const chapter=g.campaign?.chapter||1
 function resting(){
  const count=g.quest?.count||0
  if(count!==completed||ring!==g.ring||gate!==g.gate){
   completed=count;ring=g.ring;gate=g.gate
   until=g.elapsed+(ring?4:3)
   index=0
  }
  return g.elapsed<until
 }
 function next(){
  const hero=g.hero,m=hero.motion
  if(!index){
   const target=g.gate||g.quest?.target
   const forward=m.speed>.5?Math.atan2(m.moveX,m.moveZ):target?Math.atan2(target.x-hero.x,target.z-hero.z):hero.yaw
   const side=group%2?-1:1
   pattern=(group+chapter-1)%3
   // Scouts, paired flanks, then a compact melee push with shooters behind.
   const pressure=Math.min(4,Math.floor((g.wave-1)/3)+Math.floor((chapter-1)/3))
   size=hero.hp<hero.max*.3||g.ring?3:[3,4,5][pattern]+pressure
   if(g.surge){
    const wave=Math.min(20,g.wave)
    size+=2+Math.floor((wave-1)*1.5)
    // Smaller packs leave more escape routes while a build is still forming.
    if(g.waveSeconds>30&&g.level<2*wave+2)size=Math.max(3,Math.ceil(size*.72))
    if(hero.hp<hero.max*.3||g.ring)size=Math.max(3,Math.ceil(size*.65))
   }
   heading=forward+side*(pattern===0?.63:pattern===1?0:1.24)
  }
  if(g.surge&&g.wave>=4){
   // Stagger the two flanks. Leave a rear arc open each pack.
   const ranged=index===size-1&&pattern!==0
   const t=(index+.5)/size-.5
   const offset=pattern===1?(index%2?-1:1)*(.84+.94*index/size):t*(pattern===0?2.4:1.65)
   return {angle:heading+offset,key:ranged?'s':'h',back:ranged?2.6:0}
  }
  const ranged=index===size-1&&(pattern!==0||size>=5)||pattern===2&&size>=7&&index===size-2
  const offset=pattern===1?(index%2?-1:1)*(1.06+.19*Math.floor(index/2)):(index-(size-1)/2)*.19
  return {angle:heading+offset,key:ranged?'s':'h',back:ranged?2.6:0}
 }
 function arrived(delay){
  if(g.surge){
   const n=Math.min(19,g.wave-1)
   const rate=g.waveSeconds>30?g.population/(g.waveSeconds*.8):Math.max(2.5+.85*n+.055*n*n,g.population/24)
   if(++index<size)return .56/rate
   group++;index=0
   return (.44*size+.56)/rate+(g.ring?.95:g.hero.hp<g.hero.max*.3?.45:0)
  }
  const gap=Math.min(.24,delay*.4)
  if(++index<size)return gap
  group++;index=0
  const rest=Math.max(.85,size*delay-(size-1)*gap)
  return rest+(g.ring||g.hero.hp<g.hero.max*.3?1.6:0)
 }
 return {next,arrived,resting}
}
