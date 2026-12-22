// Shared by the editor and the game. A map stores only changes to one island.
import {paintFog} from './fog.js'
import {paintLamp} from './mapLights.js'
import {validStroke,waterCircles} from './paint.js'
export const groups=['Cây lớn','Hoa và cỏ','Nấm và tinh thể','Bụi rậm','Lá rụng','Đá và trụ','Công trình','Phế tích','Rune']
export const widths=[4.6,.88,1.15,.89,.81,2.6,2,3.4,4]
export const kinds={mix:'Hỗn hợp',hound:'Cận chiến',spitter:'Bắn xa',boss:'Chúa tinh thể',dragon:'Rồng bay',worm:'Sâu khổng lồ'}
const key='halite.web.maps.1'
export function read(){
 const blank={docs:{},slots:Array(9).fill(''),last:''}
 try{return JSON.parse(localStorage.getItem(key))||blank}catch{return blank}
}
export function write(db){
 localStorage.setItem(key,JSON.stringify(db))
}
export function valid(doc,index){
 const num=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max
 const int=(n,min,max)=>Number.isInteger(n)&&num(n,min,max)
 if(!doc||doc.pc!==undefined&&!(typeof doc.pc==='string'&&/^[a-f0-9-]{36}$/.test(doc.pc))||!int(doc.island,0,9)||typeof doc.name!=='string'||!doc.name.trim()||doc.name.length>40||
 !Array.isArray(doc.items)||doc.items.length>4000)return false
 let spawn=0,gate=0,marks=0
 return doc.items.every(p=>{
  if(!p||!num(p.x,-92,92)||!num(p.z,-92,92)||p.type!=='prop'&&('id' in p||'block' in p))return false
  switch(p.type){
   case 'stroke':return validStroke(p)&&(marks+=p.points.length)<=12000
   case 'start':return ++spawn===1
   case 'gate':return ++gate===1&&int(p.skin,0,8)
   case 'fog':return num(p.r,.5,20)&&num(p.power,.05,1)&&typeof p.color==='string'&&/^#[a-f0-9]{6}$/i.test(p.color)
   case 'lamp':return num(p.r,1,24)&&num(p.power,0,2)&&typeof p.color==='string'&&/^#[a-f0-9]{6}$/i.test(p.color)
   case 'zone':return typeof p.kind==='string'&&Object.hasOwn(kinds,p.kind)&&int(p.count,1,['boss','worm','dragon'].includes(p.kind)?1:1000)&&num(p.r,4,36)
   case 'prop':return int(p.id,1,709)&&Object.hasOwn(index,p.id)&&num(p.scale,.25,4)&&typeof p.flip==='boolean'&&typeof p.block==='boolean'&&(p.id<701||int(p.guard,-1,2)&&int(p.hold,0,60)&&(p.guard>=0||p.hold>0))
   default:return false
  }
 })
}
const originals=new Set([353, 355, 356, 357, 361, 362, 363, 367, 701, 702, 703, 704, 705, 706, 707, 708, 709])
export const art=(id,hd=false)=>'assets/'+(hd&&originals.has(id)?'full/':'library/')+id+'.webp'
export const width=(p,index)=>widths[index[p.id][0]]*p.scale
export const radius=(p,index)=>p.block&&p.id<701?Math.min(2.8,Math.max(.24,width(p,index)*.235)):0
export function applyMap(map,doc,index){
 if(!valid(doc,index))throw Error('Dữ liệu map không hợp lệ')
 const runes=[]
 map.enemyZones=[]
 for(const p of doc.items){
  const {x,z}=p
  if(p.type==='start')map.spawn=[x,z]
  if(p.type==='gate')map.exit=p
  if(p.type==='zone')map.enemyZones.push(p)
  if(p.type==='prop'){
   if(p.id>=701)runes.push({x,z,guard:p.guard,hold:p.hold,radius:width(p,index)/2,name:'Rune '+String(p.id-700).padStart(2,'0')})
   else if(p.block)map.solids.push([x,z,radius(p,index)])
  }
 }
 if(runes.length)map.sites=runes
 map.randomSites=!map.sites.length
 map.ponds=waterCircles(doc.items)
 map.solids.push(...map.ponds)
 if(!map.spawn)map.spawn=map.starts[0]
 map.mapName=doc.name
}
export function artwork(items,refresh=()=>{},hd=false){
 const images=new Map()
 for(const p of items)if(p.type==='prop'&&!images.has(p.id)){
  const im=new Image()
  images.set(p.id,im);im.onload=refresh;im.src=art(p.id,hd)
 }
 return images
}
export function drawItem(c,p,x,y,k,index,images){
 if(p.type==='fog')paintFog(c,p,x,y,k)
 else if(p.type==='lamp'){
  paintLamp(c,p,x,y,k)
 }else if(p.type==='prop'){
  const im=images.get(p.id)
  if(!im?.naturalWidth)return
  const w=width(p,index)*k,h=w*index[p.id][1]
  c.save();c.translate(x,y)
  if(p.flip)c.scale(-1,1)
  const flat=p.id>=701||index[p.id][0]===4
  if(!flat){
   c.beginPath();c.ellipse(0,0,w*.32,w*.1,0,0,Math.PI*2);c.fillStyle='#060a1770';c.fill()
  }
  c.drawImage(im,-w/2,flat?-h/2:-h*.91,w,h)
  c.restore()
 }
}
export const order=(a,b)=>(a.type==='fog')-(b.type==='fog')||(a.type==='lamp')-(b.type==='lamp')||a.z-b.z

