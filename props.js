// HALITE • six original cosmetic models. All art is authored in the same
// palm space. Bake once per style into two shared draws (shell and light).
import * as T from './assets/three.module.min.js'
import {runPoses} from './runPoses.js'
const cache=new Map()
export function makeProp(pack){
 const group=new T.Group()
 group.equip=id=>{
  if(group.userData.slot===id)return
  if(!cache.has(id)){
   const master=design(id)
   pack(master)
   master.children[0].material.metalness=.29
   cache.set(id,master)
  }
  group.clear()
  for(const child of cache.get(id).children)group.add(child.clone())
  group.userData.slot=id
  group.name=runPoses[id]
 }
 return group
}
const ink=0x141b2c,slate=0x344054,silver=0x94a2b1,white=0xf9f4e8
function design(id){
 const art=new T.Group()
 const paint=[0,0x22c9a2,0x396388,0x315579,0x994137,0x60438a,0xb78739][id]
 const shell=[0,0x56ddbe,0x59768b,0x49647f,0x856259,0x655e84,0x967139][id]
 const light=[0,0x57ffe2,0x45ccff,0x39faff,0xff9056,0xf47cff,0xffce42][id]
 const materials=new Map()
 // Profile in local Z/Y, with small bevels catching light from above.
 function panel(c,width,outline,b=3,x=0){
  const shape=new T.Shape(outline.map(([u,v])=>new T.Vector2(u,v)))
  const depth=width-2*b
  const g=new T.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:b>0,
   bevelSegments:1,bevelSize:b,bevelThickness:b})
  g.rotateY(-Math.PI/2).translate(x+depth*.5,0,0).scale(.001,.001,.001)
  if(!materials.has(c))materials.set(c,c===light?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c}))
  art.add(new T.Mesh(g,materials.get(c)))
 }
 function band(c,w,a,z,y,h,s=0,b=2){
  panel(c,w,[[a,y],[z,y],[z+s,y+h],[a+s,y+h]],b)
 }
 function crest(z,y,w,r){
  for(const [c,k,d] of [[silver,1,0],[ink,.88,5],[light,.68,8],[ink,.49,11],[light,.24,13]]){
   panel(c,w+d,Array.from({length:8},(_,i)=>{
    const a=Math.PI*(i+.5)/4
    return [z+k*r*Math.cos(a),y+k*r*Math.sin(a)]
   }),1)
  }
 }
 function stripes(w,z,y,n,c=ink){
  for(let i=0;i<n;i++)band(c,w,z+i*18,z+i*18+8,y,24,-11,1)
 }
 if(id===1){ // Pearl
  panel(ink,47,[[-121,28],[-97,47],[131,42],[181,14],[164,-22],[-37,-21],[-81,-124],[-130,-113],[-92,-15]],5)
  panel(shell,61,[[-116,34],[-96,56],[82,56],[125,23],[104,0],[-85,0]],4)
  panel(paint,67,[[76,-17],[121,36],[166,36],[185,13],[156,-15]],3)
  band(ink,69,99,161,3,9,9,1)
  band(light,71,111,162,6,4,4,1)
  band(slate,53,-131,-84,-118,22,10)
  band(paint,55,-124,-88,-90,39,15)
  band(slate,38,-77,47,57,8,9)
  band(light,16,-57,38,65,4)
  stripes(64,-38,15,4)
  band(light,68,-78,82,44,9,8,1)
  panel(ink,39,[[-61,60],[-35,96],[-3,96],[4,60]])
  band(light,42,-28,-11,64,25,-4,1)
  band(slate,45,54,148,-48,25,4)
  band(light,46,143,152,-43,18,0,1)
 }
 if(id===2){ // Dawn
  panel(ink,64,[[-337,-49],[-331,51],[328,46],[479,22],[479,-16],[75,-37],[36,-116],[-26,-97],[-20,-25],[-131,-29],[-163,-105],[-214,-96],[-187,-11],[-254,-15]],5)
  panel(shell,82,[[-332,20],[-321,55],[-185,55],[-222,10],[-311,-29],[-332,-28]])
  band(paint,85,-321,-291,-35,88,14)
  panel(shell,86,[[-216,14],[-168,65],[198,65],[126,-12],[-176,-12]])
  panel(paint,92,[[108,-22],[189,56],[225,56],[146,-22]])
  panel(slate,88,[[161,-26],[228,48],[368,48],[414,6],[364,-25]])
  band(ink,95,211,375,0,21,19)
  band(light,97,220,368,5,8,9,1)
  stripes(90,-46,14,6)
  band(slate,57,-88,113,67,25,-22)
  band(light,27,-47,69,92,4)
  band(ink,74,428,505,-27,62,13,4)
  band(paint,79,433,448,-29,63,13)
  band(light,54,508,522,-15,39,7)
  band(ink,65,-97,80,86,43,6)
  band(silver,75,-102,-78,81,52,4)
  band(slate,78,44,94,76,62,9)
  band(light,81,87,96,82,51,5,1)
  band(light,96,-18,51,22,15,4)
  band(paint,75,-6,56,-162,126,-24)
  band(light,78,3,42,-148,102,-19,1)
 }
 if(id===3){ // Tide
  panel(ink,72,[[-211,21],[-182,70],[114,54],[309,8],[255,-31],[70,-31],[22,-112],[-45,-112],[-12,-25],[-98,-27],[-131,-96],[-183,-84],[-151,-23]],4)
  panel(paint,89,[[-209,27],[-168,82],[-66,82],[-112,32],[-111,-17],[-157,-17]])
  panel(shell,94,[[-110,14],[-48,82],[113,82],[52,13],[-33,-22],[-108,-22]])
  for(const side of [-1,1]){
   panel(paint,40,[[55,5],[138,76],[287,66],[341,30],[153,20],[98,-9]],3,side*40)
  }
  band(light,25,127,318,28,39,12)
  band(ink,125,149,278,39,14,18)
  band(light,127,154,261,43,5,7,1)
  stripes(99,4,44,4)
  band(silver,80,137,264,-40,31,30)
  band(paint,83,-51,19,-116,16,5)
  band(ink,66,-295,-174,19,48,0)
  band(slate,70,-302,-274,-46,111,8)
  band(paint,71,23,77,-145,116,33)
  band(ink,74,18,75,-150,20,4)
  band(light,102,-103,66,17,7,14,1)
  band(light,102,79,242,31,7,-9,1)
 }
 if(id===4){ // Ember
  panel(ink,81,[[-321,-53],[-309,47],[-43,72],[432,53],[507,0],[470,-57],[148,-62],[57,-23],[-108,-22],[-162,-109],[-214,-95],[-180,-12],[-251,-17]],5)
  panel(paint,96,[[-304,-40],[-295,47],[-120,59],[-175,5]])
  band(shell,98,-291,-260,-37,85,8)
  panel(silver,100,[[-157,26],[-96,73],[75,73],[114,33],[29,-21],[-119,-21]])
  band(ink,105,-116,48,19,26,36)
  band(light,107,-98,41,27,8,12,1)
  for(const y of [-52,13]){
   panel(shell,108,[[128,y],[483,y],[534,y+37],[501,y+47],[144,y+47],[95,y+21]])
   band(slate,111,289,473,y+6,28,35)
   band(light,115,335,473,y+14,8,10,1)
  }
  for(let i=0;i<4;i++)band(paint,125,91+i*43,122+i*43,-64,134,34,4)
  band(ink,121,420,463,-60,126,32)
  stripes(124,437,-10,2,paint)
  band(ink,95,5,104,-167,123,-44)
  band(paint,99,19,99,-155,111,-40)
  for(let i=0;i<4;i++)band(light,102,27-i*9,85-i*9,-145+i*24,12,-4,1)
  band(light,119,170,416,29,10,8,1)
 }
 if(id===5){ // Orchid
  panel(ink,52,[[-382,-53],[-352,48],[-204,62],[247,40],[626,17],[695,2],[322,-22],[68,-23],[27,-99],[-28,-83],[-9,-17],[-142,-11],[-192,-97],[-226,-83],[-199,-1],[-308,-4]],4)
  panel(shell,72,[[-380,-39],[-345,56],[-188,63],[-277,20]])
  band(paint,76,-362,-343,-34,91,33)
  panel(paint,79,[[-210,11],[-152,65],[176,56],[40,-5],[-160,-13]])
  panel(shell,85,[[-88,6],[-41,56],[222,52],[112,5]])
  band(ink,61,-81,25,54,46,23)
  panel(slate,74,[[-149,99],[-121,122],[112,122],[143,99],[109,82],[-120,82]])
  band(light,76,-119,96,99,7,5,1)
  band(shell,80,65,95,83,38,8)
  stripes(89,-2,18,5)
  for(const side of [-1,1])panel(paint,20,[[181,0],[244,53],[480,42],[344,14],[635,18],[693,3],[313,-25]],2,side*33)
  band(light,91,221,556,-1,6,21,1)
  band(slate,66,530,616,-23,57,42)
  band(light,55,648,701,-6,15,15,1)
  band(light,94,-90,7,21,10,5,1)
  band(slate,80,89,154,73,65,11)
  band(light,82,148,159,79,51,6)
  band(light,89,249,629,11,5,8,1)
  band(ink,62,623,698,-19,48,8)
  stripes(65,642,-8,3,paint)
 }
 if(id===6){ // Sol
  panel(ink,101,[[-361,-51],[-341,62],[-186,73],[279,78],[517,43],[510,-40],[343,-57],[243,-41],[109,-103],[-43,-101],[-99,-30],[-128,-31],[-166,-113],[-220,-99],[-192,-24],[-296,-18]],5)
  panel(slate,121,[[-349,-44],[-325,67],[-101,67],[-154,1],[-301,-14]])
  band(paint,126,-344,-277,-47,114,24)
  panel(paint,136,[[-161,7],[-107,88],[205,88],[247,33],[146,-34],[-109,-23]])
  band(ink,93,-63,154,88,22,24)
  band(light,40,-28,139,111,5)
  panel(shell,152,[[168,-41],[245,79],[360,79],[411,31],[327,-43]])
  stripes(159,254,16,6)
  for(let i=0;i<4;i++)band(i%2?slate:ink,142,343+38*i,372+38*i,-57,117,23,4)
  band(light,148,362,486,-6,15,5)
  band(paint,143,488,518,-56,112,12)
  band(silver,138,-77,135,-111,43,-14)
  stripes(144,-118,26,3)
  crest(53,-70,186,96)
  for(let i=0;i<5;i++)band(0xedbb63,171,-51-i*4,26-i*4,62-i*22,13,3,2)
  band(light,147,317,488,26,8,4,1)
  for(const side of [-1,1])panel(ink,19,[[331,-46],[352,-46],[390,-180],[366,-180]],2,side*69)
 }
 return art
}
