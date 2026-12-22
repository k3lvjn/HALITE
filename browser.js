import {gates} from './gates.js'
import {stageLabel,worldOf} from './survivalMaps.js'
import {terrainDetail} from './hd-ground.js'
import {compact,preset,mobile} from './mobile.js'
import {pcData} from './pc-map.js'
import {read,applyMap,artwork,order,drawItem} from './maps.js'
import {PaintLayer,loadMaterials} from './paint.js'
import {populate,sceneryLayer,rgb} from './biome.js'
import {terrainSurface} from './biomeGround.js'
let layer,surface
const json=async name=>{
 const res=await fetch(name+'.json')
 if(!res.ok)throw Error(name+' '+res.status)
 return res.json()
}
let props=[],index,images,paint,detail,usingHD=false
export const preview=mobile?null:new URLSearchParams(location.search).get('preview')
import {slope} from './arena.js'
const terrain=document.getElementById('terrain'),ctx=terrain.getContext('2d',{alpha:true})
const image=new Image()
const params=new URLSearchParams(location.search)
const number=(key,max)=>Math.max(0,Math.min(max,Number(params.get(key))|0))
const chapter=mobile||preview||params.has('crowd')?0:number('stage',9)
export const crowdMode=params.has('crowd')
const survival=chapter||preview||crowdMode?0:number('survival',45)
const island=survival?Math.ceil(survival/5):chapter||1
export function ground(cam){
 const {w,h,k,x,z,groundD:d=cam.d}=cam
 const W=Math.round(w*d),H=Math.round(h*d)
 if(W!==terrain.width||H!==terrain.height){terrain.width=W;terrain.height=H}
 if(surface){
  cam.waterVisible=surface.draw(W,H,x,z,k*d,cam.clean,cam.load,cam.leadX,cam.leadZ)
  layer.overlay(ctx,{...cam,d})
  return
 }
 cam.waterVisible=true
 ctx.fillStyle='#071933';ctx.fillRect(0,0,W,H)
 const scale=k*d
 ctx.drawImage(image,W/2-(96+x)*scale,H/2-(image.height/64+z*slope)*scale,192*scale,image.height/32*scale)
 const hd=preset==='Ultra HD'
 if(hd!==usingHD){
  usingHD=hd
  if(!hd)detail?.clear()
 }
 if(hd)detail?.draw(ctx,W/2-x*scale,H/2-z*slope*scale,scale,W,H)
 paint?.draw(ctx,W/2-x*scale,H/2-z*slope*scale,scale)
 for(const p of props){
  const u=W/2+(p.x-x)*scale,v=H/2+(p.z-z)*slope*scale
  if(u< -24*scale||u>W+24*scale||v< -24*scale||v>H+40*scale)continue
  drawItem(ctx,p,u,v,scale,index,images)
 }
 layer?.draw(ctx,{...cam,d})
 const v=ctx.createRadialGradient(W*.5,H*.55,0,W*.5,H*.55,scale*14)
 v.addColorStop(0,'#a9ffdd18');v.addColorStop(.26,'#05112600');v.addColorStop(1,'#01061caa')
 ctx.fillStyle=v;ctx.fillRect(0,0,W,H)
}
function showIsland(step,titles){
 const region=worldOf(step)-1
 if(gates[region])window.loadSceneUI.enter(titles?.[region]||'HALITE',stageLabel(step),...gates[region])
}
let titles
export async function boot(){
 window.loadSceneUI.stage('Đang tải bản đồ…',12)
 if(mobile&&(params.has('stage')||params.has('preview')))history.replaceState(null,'','./')
 const worlds=await json('biomes/worlds').catch(()=>null)
 titles=worlds?.titles
 if(survival)showIsland(survival,titles)
 if(survival&&worlds){
  let terrainMap
  try{
   const layout=1+Math.floor(Math.random()*9)
   const [data,library]=await Promise.all([json('biomes/'+layout),json('assets/library/index')])
   const forest=populate(data,worlds,library,island,layout)
   terrainMap=forest.map
   Object.assign(terrainMap,{chapter:0,survivalStep:survival,survivalTravel:true,chapterWeapon:number('weapon',6)||2,biomeTitles:worlds.titles})
   window.loadSceneUI.stage('Đang đặt cây, tượng và Rune…',32)
   const generated=await Promise.all([
    sceneryLayer(terrainMap,library,preset==='Ultra HD',forest),
    terrainSurface(layout,island,terrainMap.phase,rgb(forest.light),compact,terrainMap.ponds)
   ])
   layer=generated[0];surface=generated[1]
   surface.mount()
  }catch(e){console.warn('Terrain unavailable',e)}
  if(layer&&surface){
   history.replaceState(null,'','./')
   window.launchIsland(terrainMap)
   return
  }
 }
 const db=read(),id=preview||db.slots[chapter-1]
 const doc=preview==='shared'?JSON.parse(sessionStorage.getItem('halite.shared')||'null'):!crowdMode&&Object.hasOwn(db.docs,id)?db.docs[id]:null
 if(preview&&!doc){location.replace('./editor.html');return}
 const base='islands/'+(doc?.island??island)
 const custom=doc?.pc?await pcData(doc):null
 image.src=custom?'data:image/webp;base64,'+custom.ground:base+'.webp'
 const [map]=await Promise.all([custom?.map||fetch(base+'.json').then(r=>r.json()),image.decode()])
 detail=terrainDetail(doc?.island??island,custom)
 map.biomeTitles=worlds?.titles||[]
 map.chapter=chapter
 map.survivalTravel=true
 map.survivalStep=survival
 if(survival){
  map.sites=[];map.starts=[];map.randomSites=true;map.runeSet=true
  history.replaceState(null,'','./')
 }
 map.chapterWeapon=number('weapon',6)||2
 map.mapName=''
 map.journeyNames=(map.journeyNames||Array.from({length:9},(_,i)=>'Đảo '+(i+1))).map((name,i)=>db.docs[db.slots[i]]?.name||name)
 if(doc){
  index=await fetch('assets/library/index.json').then(r=>r.json())
  applyMap(map,doc,index)
  map.fog=doc.items.filter(p=>p.type==='fog')
  map.lamps=doc.items.filter(p=>p.type==='lamp').sort(order)
  props=doc.items.filter(p=>p.type==='prop'&&p.id<701).sort(order)
  images=artwork(props,()=>{},preset==='Ultra HD')
  const strokes=doc.items.filter(p=>p.type==='stroke')
  if(strokes.length){
   await loadMaterials(strokes.map(p=>p.material))
   paint=new PaintLayer();paint.rebuild(strokes)
  }
  map.editorPreview=!!preview
 }
 if(!crowdMode&&(survival||chapter||preview)){
  map.runeSet=true
  map.sites=map.sites.filter(p=>/^Rune 0[1-9]$/.test(p.name))
  index??=await json('assets/library/index')
  try{layer=await sceneryLayer(map,index,preset==='Ultra HD')}
  catch(e){console.warn('Rune art unavailable',e);map.runeSet=false;map.randomSites=true;map.sites=[]}
 }
 if(crowdMode){
  map.editorPreview=true
  map.sites=[]
  map.enemyZones=[{x:0,z:0,r:34,count:1000,kind:'mix'}]
 }
 window.launchIsland(map)
}
window.ipc={postMessage(message){
 if(message.startsWith('rune')||message.startsWith('propLight:'))return layer?.command(message)
 if(message.startsWith('survival:')){
  const [,stage,weapon]=message.split(':')
  showIsland(Number(stage),titles)
  location.href='?survival='+stage+'&weapon='+weapon
 }else if(message.startsWith('journey:')&&!mobile){
  const [,stage,weapon]=message.split(':')
  location.href=stage==='0'?'./':'?stage='+stage+'&weapon='+weapon
 }else if(message==='editorBack'){
  if(preview==='shared'&&document.referrer.startsWith(location.origin+'/editor'))history.back()
  else location.href=preview?'./editor.html':'./'
 }
 else if(message==='photo')window.savePhoto(surface?surface.capture(terrain):terrain.toDataURL())
 else if(message.startsWith('data:image/')){
  const a=document.createElement('a');a.download='HALITE.png';a.href=message;a.click()
 }else if(message.startsWith('failure:'))console.error(message)
}}
