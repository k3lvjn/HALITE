import {ink} from './ink.js'
import {heroById} from './heroes.js'
import {mobile,mapUrl} from './mobile.js'
import {refreshCreepMaps,makeCreep,loadCreeps,poseCreep} from './creeps.js'
import {makeProp} from './props.js'
import {decodeSkin,installMain,loadManny,makeManny,manny,poseManny} from './manny.js'
import {poseRanger} from './motionPose.js'
import {sculpt} from './sculpt.js'
import * as T from './assets/three.module.min.js'
import {sin,cos,TAU} from './arena.js'
export const data={}
// Packed static outcrops. The original triangle order and split normals
// are retained. Positions are in 1/8192 m units, followed by normal and UV.
export function unpackRock(bytes){
 const count=new DataView(bytes).getUint32(0,true)
 const src=new Int16Array(bytes,4,count*8)
 const values=new Float32Array(src.length)
 for(let i=0;i<src.length;i++)values[i]=src[i]/(i%8<3?8192:i%8<6?32767:16384)
 const a=new T.InterleavedBuffer(values,8),g=new T.BufferGeometry()
 for(const [name,n,i] of [['position',3,0],['normal',3,3],['uv',2,6]])g.setAttribute(name,new T.InterleavedBufferAttribute(a,n,i))
 g.setIndex(new T.BufferAttribute(new Uint16Array(bytes,4+count*16),1))
 return g
}
async function loadMain(){
 const [file]=await Promise.all([fetch('./assets/main/body.bin').then(r=>{if(!r.ok)throw Error('body.bin');return r.arrayBuffer()}),...['armor','metal','detail'].map(async name=>{
  const im=new Image();im.src=mapUrl('main/',name);await im.decode()
  data[name]=im
  const map=new T.Texture(im)
  if(name==='armor')map.colorSpace=T.SRGBColorSpace
  map.needsUpdate=true;manny[name]=map
 })])
 installMain(file)
}
const iceMaps=['iceArmor','iceMetal','iceDetail']
const voidMaps=['voidArmor','voidMetal','voidDetail']
const goldMaps=['goldArmor','goldMetal','goldDetail']
async function loadHeroSkin(rigReady,folder,slot,maps){
 const [file,...images]=await Promise.all([
  fetch('./assets/'+folder+'body.bin').then(r=>{if(!r.ok)throw Error(folder+'body.bin');return r.arrayBuffer()}),
  ...maps.map(async name=>{
   const im=new Image();im.src=mapUrl(folder,name);await im.decode();return im
  })
 ])
 await rigReady
 const header=new DataView(file)
 const skin=decodeSkin(file.slice(8),header.getUint32(0,true),header.getUint32(4,true))
 if(skin.index.some(i=>i>=skin.N)||!skin.w.every(Number.isFinite)||skin.ids.some(i=>i>=manny.rig.names.length))throw Error('Invalid skin '+slot)
 maps.forEach((name,i)=>{
  const map=new T.Texture(images[i])
  if(!i)map.colorSpace=T.SRGBColorSpace
  data[name]=images[i];map.needsUpdate=true;manny[name]=map
 })
 manny[slot]=skin
}
const chusaMaps=['chusaArmor','chusaMetal','chusaDetail']
async function loadChuSa(rigReady){
 const [file,...images]=await Promise.all([
  fetch('./assets/chusa/body.bin').then(r=>{if(!r.ok)throw Error('Chu Sa body.bin');return r.arrayBuffer()}),
  ...chusaMaps.map(async name=>{
   const im=new Image();im.src=mapUrl('chusa/',name);await im.decode();return im
  })
 ])
 await rigReady
 const header=new DataView(file)
 const skin=decodeSkin(file.slice(8),header.getUint32(0,true),header.getUint32(4,true))
 if(skin.index.some(i=>i>=skin.N)||!skin.w.every(Number.isFinite)||skin.ids.some(i=>i>=manny.rig.names.length))throw Error('Invalid Chu Sa skin')
 chusaMaps.forEach((name,i)=>{
  const map=new T.Texture(images[i])
  if(!i)map.colorSpace=T.SRGBColorSpace
  data[name]=images[i];map.needsUpdate=true;manny[name]=map
 })
 manny.chuSa=skin
}
const jadeMaps=['jadeArmor','jadeMetal','jadeDetail']
async function loadNgocBich(rigReady){
 const [file,...images]=await Promise.all([
  fetch('./assets/ngocbich/body.bin').then(r=>{if(!r.ok)throw Error('Ngọc Bích body.bin');return r.arrayBuffer()}),
  ...jadeMaps.map(async name=>{
   const im=new Image();im.src=mapUrl('ngocbich/',name);await im.decode();return im
  })
 ])
 await rigReady
 const header=new DataView(file)
 const skin=decodeSkin(file.slice(8),header.getUint32(0,true),header.getUint32(4,true))
 if(skin.index.some(i=>i>=skin.N)||!skin.w.every(Number.isFinite)||skin.ids.some(i=>i>=manny.rig.names.length))throw Error('Invalid Ngọc Bích skin')
 // The outer skirt has stray hand weights at the edge of both thigh plates.
 // Keep those vertices with their plate when the wrist moves away from the hip.
 const names=manny.rig.names
 for(let k=0;k<skin.ids.length;k+=8){
  if(names[skin.ids[k]].startsWith('thigh_')&&names[skin.ids[k+1]].startsWith('hand_')&&skin.w[k+1]>0){
   skin.w[k]=1;skin.w[k+1]=0
  }
 }
 jadeMaps.forEach((name,i)=>{
  const map=new T.Texture(images[i])
  if(!i)map.colorSpace=T.SRGBColorSpace
  data[name]=images[i];map.needsUpdate=true;manny[name]=map
 })
 manny.ngocBich=skin
}
export function chooseHero(choice){
 const spec=typeof choice==='boolean'?heroById(choice?'main':'manny'):heroById(choice)
 manny.hero=spec
 manny.active=!!(spec.rig==='main'&&manny.main)
}
export async function load(){
 const rigReady=loadManny()
 const [phoneIndices,shadowIndices]=await Promise.all([
 mobile?fetch('./assets/mobile/hero-indices.bin').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null):null,
 fetch('./assets/shadow-indices.bin').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null),
 rigReady,loadCreeps(data),loadMain().catch(e=>console.warn('Main Topdown unavailable',e)),
 loadHeroSkin(rigReady,'bangthanh/','bangThanh',iceMaps).catch(e=>console.warn('Băng Thanh unavailable',e)),
 loadHeroSkin(rigReady,'tutinh/','tuTinh',voidMaps).catch(e=>console.warn('Tử Tinh unavailable',e)),
 loadHeroSkin(rigReady,'bachkim/','bachKim',goldMaps).catch(e=>console.warn('Bạch Kim unavailable',e)),
 loadChuSa(rigReady).catch(e=>console.warn('Chu Sa unavailable',e)),
 loadNgocBich(rigReady).catch(e=>console.warn('Ngọc Bích unavailable',e)),
 Promise.all(['ceramic','surface'].map(async (name,i)=>{
  const im=new Image();im.src=mapUrl('manny/',name);await im.decode()
  data[name]=im
  const tex=new T.Texture(im)
  if(!i)tex.colorSpace=T.SRGBColorSpace
  tex.needsUpdate=true;manny[i?'surface':'texture']=tex
 }))])
 for(const [key,buf] of [['phoneIndices',phoneIndices],['shadowIndices',shadowIndices]]){
  if(!buf||buf.byteLength%2)continue
  const indices=new Uint16Array(buf)
  let off=0
  for(const skin of [manny.bachKim,manny.bangThanh,manny.chuSa,manny.ngocBich,manny.tuTinh]){
   const length=indices[off++]
   if(!length||length%3||off+length>indices.length)break
   const level=indices.subarray(off,off+length)
   if(skin&&level.every(i=>i<skin.N))skin[key]=level
   off+=length
  }
 }
}
const colors={suit:0x282837,rubber:0x15141d,ivory:0xffebca,sand:0xac907a,steel:0x596272,red:0xcf201e,scarlet:0xfa472a,light:0x50ffff,fire:0xff391c,eye:0xffbf68,hide:0x432937,bone:0xb58a83,plate:0x704659,ice:0xff93a0,hot:0xffddd0,onyx:0x35243b,magenta:0xe52b62}
const mats={},box=new T.BoxGeometry(),orb=new T.IcosahedronGeometry(1,1),gem=new T.IcosahedronGeometry(1),cone=new T.ConeGeometry(1,1,5).translate(0,.5,0)
export function group(parent,x=0,y=0,z=0){
 const obj=new T.Group();if(parent)parent.add(obj);obj.position.set(x,y,z);return obj
}
function part(parent,g,c,x,y,z,w,h,d,a=0,b=0,k=0){
 const lit=['eye','fire','light'].includes(c)
 const m=mats[c]??=lit?new T.MeshBasicMaterial({color:colors[c]}):new T.MeshStandardMaterial({color:colors[c],roughness:c==='ice'?.2:.61,flatShading:true,metalness:c==='steel'?.36:.06})
 const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(a,b,k);parent.add(o);return o
}
// Combine rigid parts per joint, preserving their individual face colours.
function pack(root,smooth=false){
 const geo=[[],[]]
 for(const o of [...root.children])if(o.isMesh){
  o.updateMatrix()
  const a=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  a.applyMatrix4(o.matrix)
  const colors=new Float32Array(a.attributes.position.count*3)
  for(let j=0;j<colors.length;j+=3)o.material.color.toArray(colors,j)
  a.setAttribute('color',new T.BufferAttribute(colors,3))
  geo[o.material.isMeshBasicMaterial?1:0].push(a);root.remove(o)
 }
 geo.forEach((arr,i)=>{
  if(!arr.length)return
  const g=new T.BufferGeometry()
  for(const n of ['position','normal','color']){
   const out=new Float32Array(arr.reduce((v,a)=>v+a.attributes[n].array.length,0))
   let idx=0
   for(const a of arr){out.set(a.attributes[n].array,idx);idx+=a.attributes[n].array.length}
   g.setAttribute(n,new T.BufferAttribute(out,3))
  }
  const mat=i?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.43,flatShading:!smooth})
  const obj=new T.Mesh(g,mat);obj.castShadow=!i;obj.receiveShadow=true;root.add(obj)
 })
}
// Bevelled hard surfaces with a shoulder, two chamfers and a flat crown.
function plate(inset=.16){
 const v=[],rows=[]
 for(const [y,s] of [[-.5,.8],[-.36,1],[.34,1],[.5,.79]]){
  const ring=[]
  for(let i=0;i<4;i++){
   const a=Math.PI*i/2
   for(const [x,z] of [[.5-inset,.5],[.5,.5-inset]])ring.push([(cos(a)*x+sin(a)*z)*s,y,(cos(a)*z-sin(a)*x)*s])
  }
  rows.push(ring)
 }
 for(let i=0;i<8;i++){
  const j=(i+1)%8
  for(let k=0;k<3;k++){
   const l=rows[k],u=rows[k+1]
   v.push(...l[i],...l[j],...u[j],...l[i],...u[j],...u[i])
  }
  v.push(0,.5,0,...rows[3][i],...rows[3][j],0,-.5,0,...rows[0][j],...rows[0][i])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals()
 return g
}
const armor=plate()
function ranger(body,limbs){
 const arms=group(body,0,.39,.02);arms.name='arms'
 const sleeve=(...args)=>part(arms,...args)
 const p=(...args)=>part(body,...args)
 p(orb,'suit',0,.108,0,.324,.42,.237,.07)
 p(armor,'ivory',0,.213,.084,.576,.398,.415,.09)
 p(armor,'suit',0,.25,.272,.29,.22,.09,.17)
 p(box,'light',0,.287,.322,.134,.026,.016)
 p(armor,'rubber',0,-.094,0,.525,.158,.42)
 p(armor,'sand',0,.16,-.254,.478,.574,.275,-.06)
 p(armor,'rubber',0,.18,-.35,.405,.458,.172)
 p(armor,'steel',0,.18,-.411,.305,.378,.085)
 for(let i=0;i<4;i++)p(box,'suit',0,.284-.061*i,-.459,.237,.032,.022)
 for(const j of [-1,1]){
  p(box,'light',j*.04,.19,-.472,.034,.26,.022)
  p(armor,'steel',j*.245,.234,-.286,.082,.328,.212)
  p(armor,'sand',j*.25,-.104,-.04,.152,.22,.238)
  p(box,'rubber',j*.25,-.106,-.16,.118,.042,.043)
  sleeve(armor,'suit',j*.34,.184,.142,.264,.28,.44,-.006,-j*.161)
  sleeve(armor,'sand',j*.377,.308,.06,.32,.23,.424,0,-j*.17,j*-.316)
  sleeve(armor,'ivory',j*.385,.353,.079,.321,.216,.399,0,-j*.17,j*-.316)
  sleeve(box,'red',j*.433,.445,.082,.065,.025,.306,0,-j*.17,j*-.316)
  sleeve(armor,'suit',j*.313,.124,.432,.246,.267,.462,-.237,-j*.415)
  sleeve(armor,'ivory',j*.322,.194,.428,.26,.172,.331,-.236,-j*.415)
  sleeve(armor,'rubber',j*.17,.206,.648,.222,.245,.203)
  const leg=group(limbs,j*.153,.82,0),shin=group(leg,0,-.358,0),foot=group(shin,0,-.37,0)
  part(leg,armor,'suit',0,-.168,0,.252,.428,.275)
  part(leg,armor,'sand',j*.053,-.153,.083,.225,.28,.223)
  part(leg,box,'rubber',0,-.22,.006,.279,.055,.304)
  part(shin,armor,'rubber',0,-.166,0,.202,.386,.215)
  part(shin,armor,'ivory',0,-.024,.117,.234,.213,.14)
  part(shin,armor,'steel',0,-.18,.067,.216,.185,.143)
  part(foot,armor,'suit',0,.015,.056,.233,.204,.382)
  part(foot,armor,'rubber',0,-.067,.056,.245,.08,.406)
  part(foot,armor,'sand',0,.038,.18,.224,.102,.147)
  pack(foot);pack(shin);pack(leg)
 }
 p(orb,'red',0,.412,0,.313,.147,.298)
 const head=group(body,0,.629,.09)
 const h=(...args)=>part(head,...args)
 h(orb,'rubber',0,.024,0,.255,.266,.284)
 h(orb,'ivory',0,.084,-.011,.271,.235,.291)
 h(armor,'sand',0,.273,-.021,.195,.089,.368)
 h(box,'suit',0,.319,-.023,.06,.012,.309)
 h(armor,'rubber',0,.003,.197,.474,.194,.217)
 h(armor,'steel',0,-.093,.184,.31,.077,.209)
 h(armor,'light',0,.005,.307,.281,.042,.018)
 for(const j of [-1,1]){
  h(armor,'steel',j*.251,.014,.019,.078,.242,.194)
  h(armor,'ivory',j*.288,.016,.017,.046,.169,.137)
  h(box,'red',j*.194,.213,.002,.054,.036,.205,0,0,-j*.68)
  h(armor,'light',j*.192,.006,.264,.111,.043,.042,0,j*.57)
 }
 head.name='head';pack(head)
 const emitter=group(arms,.066,.255,.59);emitter.name='emitter'
 const q=(...args)=>part(emitter,...args)
 q(armor,'rubber',0,0,.135,.243,.22,.893)
 q(armor,'ivory',0,.033,.205,.29,.17,.478)
 q(armor,'steel',0,.139,.144,.158,.075,.432)
 q(box,'light',0,.184,.156,.052,.014,.269)
 for(const j of [-1,1]){
  q(armor,'suit',j*.121,0,.537,.068,.192,.373)
  q(armor,'sand',j*.121,.09,.513,.078,.064,.232)
  q(box,'light',j*.149,.038,.598,.016,.053,.123)
 }
 q(armor,'light',0,.014,.586,.149,.147,.189);pack(emitter)
 for(const child of arms.children)child.position.sub(arms.position)
 pack(arms)
 const ribbon=group(body,.184,.44,-.214);ribbon.name='tail'
 let segment=ribbon
 for(let i=0;i<6;i++){
  part(segment,box,i===5?'scarlet':'red',0,0,-.095,.212-.018*i,.038,.213)
  if(i>2)part(segment,box,'scarlet',-.118,.016,-.11,.061,.022,.233,-.13,.077)
  const next=group(segment,0,0,-.185);pack(segment);segment=next
 }
}
function drake(body,limbs,type){
 const p=(...args)=>part(body,...args),big=type==='boss',red=type==='spitter'
 const scale=big?'onyx':red?'plate':'hide',shell=big?'plate':red?'sand':'bone',spike=big?'magenta':red?'fire':'ice'
 p(orb,scale,0,0,-.02,.402,.378,.86,-.12)
 p(gem,shell,0,.063,.275,.51,.38,.529)
 p(orb,scale,0,.052,.484,.361,.301,.329)
 const head=group(body,0,.105,.532);head.name='head'
 const h=(...args)=>part(head,...args)
 h(gem,shell,0,.072,.196,.345,.243,.483,.318)
 h(gem,scale,0,-.054,.382,.252,.151,.291,.219)
 h(gem,'rubber',0,-.073,.546,.192,.087,.132,.219)
 h(gem,shell,0,.032,.413,.161,.108,.262,.39)
 const jaw=group(head,0,-.176,.138);jaw.name='jaw'
 part(jaw,gem,scale,0,0,.226,.204,.09,.297)
 part(jaw,gem,'fire',0,.043,.197,.14,.043,.242)
 for(let i=0;i<6;i++){
  const sz=1-i*.117,z=.45-i*.255
  p(gem,i%2?scale:shell,0,.28-i*.04,z,.405*sz,.193*sz,.293,-.32)
  p(cone,spike,0,.32-i*.047,z,.143*sz,(big?1.09:.665)*sz,.19*sz,-.55)
  p(cone,'hot',.026,.4-i*.045,z+.026,.077*sz,(big?.82:.46)*sz,.083*sz,-.55)
 }
 for(const j of [-1,1]){
  h(gem,'rubber',j*.218,.027,.331,.116,.107,.178,.27)
  h(gem,'fire',j*.243,.026,.351,.093,.066,.151,.38)
  h(gem,'eye',j*.253,.022,.393,.087,.044,.123,.38)
  h(gem,shell,j*.201,.122,.251,.148,.112,.292,.39,j*-.217)
  h(cone,shell,j*.171,.169,.073,.091,big?.744:.513,.13,-.91,0,-j*.485)
  h(cone,spike,j*.25,.04,.05,.111,.425,.123,-1.18,0,-j*.76)
  for(let i=0;i<3;i++)h(cone,'hot',j*(.166-i*.017),-.12,.371+.078*i,.039,i===2?.14:.09,.048,3.05)
  for(let i=0;i<4;i++){
   p(gem,scale,j*.325,.143-i*.042,.387-i*.261,.162,.196,.28,-.32,j*-.21)
   p(cone,spike,j*.31,.221-i*.034,.35-i*.255,.102,(.49-i*.06)*(big?1.57:1),.146,-.6,0,-j*.67)
   p(gem,big?'fire':'bone',j*(.371-.02*i),.016-i*.039,.376-i*.253,.076,.067,.195,.211)
  }
  for(const l of [1,-1]){
   const leg=group(limbs,j*.325,.568,l*.406),shin=group(leg,j*.133,-.21,-l*.132),foot=group(shin,j*.089,-.298,l*.24)
   part(leg,gem,scale,j*.076,-.071,-l*.085,.184,.222,.267,-l*.66)
   part(leg,gem,shell,j*.133,-.04,-l*.123,.137,.176,.232,-l*.66)
   part(shin,gem,scale,j*.054,-.131,l*.095,.101,.273,.114,-.61*l,0,.25*j)
   part(shin,gem,shell,j*.082,-.135,l*.105,.078,.19,.096,-.61*l,0,.25*j)
   part(foot,gem,scale,0,0,.041,.143,.096,.185)
   for(let k=-1;k<=1;k++)part(foot,cone,'hot',k*.073,-.012,.075,.042,.197,.05,1.75,k*.164)
   pack(foot);pack(shin);pack(leg)
  }
 }
 pack(jaw);pack(head)
 const tail=group(body,0,0,-.53);tail.name='tail'
 let seg=tail
 for(let i=0;i<5;i++){
  const sz=1-.164*i
  part(seg,gem,scale,0,0,0,.203*sz,.188*sz,.31)
  part(seg,cone,spike,0,.097,0,.076*sz,.26*sz,.102*sz,-.79)
  const next=group(seg,0,-.04,-.204)
  pack(seg);seg=next
 }
}
const templates={}
export function createModel(type,hd=true,previewHero=null){
 if(type==='hero'&&manny.rig){
  return makeManny(hd===true?0:hd===false?2:hd,previewHero?null:makeProp(pack),previewHero?!!(previewHero.rig==='main'&&manny.main):manny.active,previewHero||manny.hero)
 }
 const m=makeCreep(type)
 if(!m)return makeLegacy(type,hd)
 m.outline=ink(m.mesh,2.8)
 m.body.add(m.outline)
 return m
}
function makeLegacy(type,hd=true){
 const key=hd?type+'HQ':type
 if(!templates[key]){
  const root=group(),limbs=group(root),body=group(root)
  if(hd)sculpt(body,limbs,type,pack)
  else{type==='hero'?ranger(body,limbs):drake(body,limbs,type);pack(body)}
  templates[key]=root
 }
 const root=templates[key].clone()
 const [limbs,body]=root.children,tail=root.getObjectByName('tail')
 for(const o of body.children)if(o.material&&!o.material.isMeshBasicMaterial)o.material=o.material.clone()
 return {root,limbs,body,tail,arms:root.getObjectByName('arms'),head:root.getObjectByName('head'),emitter:root.getObjectByName('emitter'),jaw:root.getObjectByName('jaw')}
}
export function pose(m,a,t){
 if(m.creep)return poseCreep(m,a,t)
 if(m.skeleton)return poseManny(m,a,t)
 if(a.type==='hero'&&a.motion)return poseRanger(m,a,t)
 const {root,limbs,body,tail,head,emitter,jaw}=m,hero=a.type==='hero',phase=a.step,amp=a.run
 const wind=a.wind>0?1-a.wind/a.maxWind:0,breath=sin(t*3.2+a.x)
 const recoil=Math.max(0,a.kick||0),rush=Math.max(0,a.rush||0),hit=Math.max(0,a.flash)*8
 const stroke=sin(phase),bounce=Math.abs(stroke)*amp
 root.position.set(a.x,0,a.z);root.rotation.y=a.yaw;root.scale.setScalar(a.s)
 const runAngle=hero?(a.stride||0):0
 limbs.rotation.y=runAngle
 body.position.y=(hero?.829:.58)+.068*bounce+.014*breath-.156*wind-.139*rush
 body.position.z=-.105*recoil-.129*wind+.18*rush
 body.rotation.x=(hero?.067:.128)*amp*cos(phase*2)+.242*wind-.149*recoil+.289*rush-.082*hit
 body.rotation.z=hero?-.062*stroke*amp-.133*rush:.066*amp*stroke
 body.rotation.y=hero?.078*stroke*amp:.057*cos(phase)*amp
 head.rotation.x=hero?.076+.038*breath-.063*recoil:-.198*wind+.149*recoil-.1*amp*cos(phase*2)
 head.rotation.y=-body.rotation.y*.78+.047*sin(t*2)
 if(hero){
  emitter.position.z=(m.arms?.57:.59)-.16*recoil
  emitter.rotation.x=-.125*recoil
 }else jaw.rotation.x=.066+.63*wind+.32*recoil+.079*(1+breath)
 let seg=tail
 for(let i=0;i<(hero?6:5);i++){
  seg.rotation.y=hero?(i===0?-.45+.52*sin(runAngle)*amp:.099)+(.163+.058*amp)*sin(7*t-i*.94):.139*sin(phase*.64+1.88*t-i*.768)
  seg.rotation.x=hero?(i===0?.26*amp-.094:0)+.113*sin(9*t-i*.7):.074*sin(4*t-i*.81)
  seg.rotation.z=hero?.189*cos(t*6-i):0
  seg=seg.children[0]
 }
 limbs.children.forEach((leg,i)=>{
  const knee=leg.children[0],foot=knee.children[0]
  const p=phase+((i===0||i===3)?0:Math.PI)
  const swing=sin(p)*amp,lift=Math.max(0,-cos(p))*amp
  if(hero){
   leg.rotation.x=-.186-.56*swing-.36*lift-.31*rush+(i===0?-.155:.155)*(1-amp)
   knee.rotation.x=.37+.736*lift+.27*rush
   foot.rotation.x=-(leg.rotation.x+knee.rotation.x)*.79
   leg.position.y=.785-.091*swing*swing-.046*rush
  }else{
   leg.rotation.x=-.558*swing+.194*wind
   knee.rotation.x=.48*lift-.22*wind
   foot.rotation.x=-.72*(leg.rotation.x+knee.rotation.x)
   leg.position.y=.56-.087*wind+.064*lift
  }
 })
 for(const o of body.children)if(o.material?.emissive)o.material.emissive.setRGB(1,.29,.19).multiplyScalar(hit)
}

// Decode into a staging area first. Interrupted downloads leave the current
// materials and renderer intact. No simulation or animation clock is reset.
export async function stageMaps(lite){
 const staged={}
 const groups={'main/':['armor','metal','detail'],'manny/':['ceramic','surface'],
  'creeps/':['hound','spitter','boss','dragon','worm'].flatMap(id=>[id,id+'Normal'])}
 if(manny.bangThanh)groups['bangthanh/']=iceMaps
 if(manny.tuTinh)groups['tutinh/']=voidMaps
 const pending=Object.entries(groups).flatMap(([folder,names])=>names.map(async name=>{
  const im=new Image();im.src=mapUrl(folder,name,lite);await im.decode();staged[name]=im
 }))
 let lod=manny.lods[0]
 if(!lite&&!lod)pending.push((async()=>{
  const response=await fetch('./assets/manny/lod0.bin')
  if(!response.ok)throw Error('LOD 0')
  lod=decodeSkin(await response.arrayBuffer(),...manny.rig.lods[0])
 })())
 await Promise.all(pending)
 return ()=>{
  Object.assign(data,staged)
  manny.lods[0]=lite?null:lod
  for(const key of ['mannyColor','mannyMasks','icePixels','voidPixels','goldPixels','houndPixels','spitterPixels','bossPixels','dragonPixels','wormPixels'])delete data[key]
  for(const [slot,key] of Object.entries({texture:'ceramic',surface:'surface',armor:'armor',metal:'metal',detail:'detail',...Object.fromEntries([...iceMaps,...voidMaps].map(name=>[name,name]))})){
   const map=manny[slot];if(!map)continue
   map.dispose();map.image=staged[key];map.needsUpdate=true
  }
  refreshCreepMaps(staged)
 }
}


// Use the hanging lamp from Anh Đào's PROP_104. Sampling both pieces from
// one texture keeps the painted edges and lets the pendant swing on its pin.
export function droneFleet(world){
 const units=[],scale=.00565
 const map=new T.TextureLoader().load('./assets/lantern.png')
 map.colorSpace=T.SRGBColorSpace
 const material=new T.MeshBasicMaterial({map,transparent:true,alphaTest:.18})
 function piece(top,bottom,pivot){
  const mesh=new T.PlaneGeometry(94*scale,(bottom-top)*scale)
  const uv=mesh.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,(3+94*uv.getX(i))/287,1-(uv.getY(i)?top:bottom)/500)
  mesh.translate(0,(pivot-(top+bottom)/2)*scale,0)
  return mesh
 }
 const lamp=piece(82,190,149),drop=piece(188,239,189)
 return function drawDrones(g,camera){
  let i=0
  for(const p of g.companions||[]){
   if(!p.drone)continue
   if(!units[i]){
    const root=group(world),pendant=new T.Mesh(drop,material)
    pendant.position.y=-40*scale
    root.add(new T.Mesh(lamp,material),pendant)
    units[i]={root,pendant}
   }
   const {root,pendant}=units[i++]
   root.visible=true
   root.position.set(p.x,p.y,p.z)
   root.quaternion.copy(camera.quaternion)
   root.rotateZ(.115*sin(p.angle)+.043*sin(3*g.time+p.angle))
   pendant.rotation.z=.22*sin(p.angle-.45)+.13*sin(4*g.time+p.angle)
  }
  for(;i<units.length;i++)units[i].root.visible=false
 }
}
