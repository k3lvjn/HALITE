import {valid} from './maps.js'
// Store large Godot backgrounds outside localStorage. Never fetch URLs or run
// instructions from an imported file. Only keep the fields used by the game.
async function store(id,value){
 const db=await new Promise((resolve,reject)=>{
  const req=indexedDB.open('halite-pc-islands',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('islands')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction('islands',value===undefined?'readonly':'readwrite')
   const table=tx.objectStore('islands')
   const req=value===undefined?table.get(id):value===null?table.delete(id):table.put(value,id)
   tx.oncomplete=()=>resolve(req.result)
   tx.onabort=()=>reject(tx.error)
  })
 }finally{db.close()}
}
export async function pcData(doc){
 const data=await store(doc.pc)
 if(!data)throw Error('Không tìm thấy nền PC. Hãy nhập lại tệp.')
 return data
}
export async function removeBase(doc,docs){
 if(doc.pc&&!Object.values(docs).some(m=>m.pc===doc.pc))await store(doc.pc,null)
}
export async function importPC(file,index){
 const m=file.map,ground=file.ground
 const list=(v,n)=>Array.isArray(v)&&v.length<=n
 const point=p=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.max(Math.abs(p.x),Math.abs(p.z))<=92
 const row=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<256)
 const bad=()=>{throw Error('Map PC không hợp lệ')}
 if(typeof ground!=='string'||!ground.startsWith('UklGR')||m.radius!==76||!Number.isFinite(m.phase)||
  !list(m.solids,20000)||!m.solids.every(v=>row(v,3)&&v[2]>0&&v[2]<=24)||
  !list(m.cover,12000)||!m.cover.every(v=>row(v,11)&&v[3]>0&&v[4]>0)||
  !list(m.sites,250)||!list(m.enemyZones||[],1000)||typeof m.chart!=='string'||!m.chart.startsWith('iVBOR'))bad()
 const spawn=m.spawn||m.starts[0]
 if(!row(spawn,2)||spawn.some(n=>Math.abs(n)>88))bad()
 const sites=m.sites.map(({x,z,radius,hold,guard,name})=>{
  if(!point({x,z})||!Number.isInteger(guard)||guard< -1||guard>2||!Number.isFinite(hold)||hold<0||hold>120||
    radius!=null&&(!Number.isFinite(radius)||radius<=0||radius>32))bad()
  return {x,z,radius,hold,guard,name:String(name).replace(/[<>]/g,'').slice(0,40)}
 })
 const im=new Image()
 im.src='data:image/webp;base64,'+ground
 await im.decode()
 if(im.naturalWidth!==6144||im.naturalHeight!==4516)bad()
 const data={ground,format:'HALITE-PC-1',map:{starts:[spawn],spawn,solids:m.solids,cover:m.cover,sites,phase:m.phase,radius:m.radius,chart:m.chart}}
 if(file.tiles&&Object.keys(file.tiles).length){
  const entries=Object.entries(file.tiles)
  if(entries.length>108||entries.some(([k,v])=>!/^([0-9]|1[01])-[0-8]$/.test(k)||typeof v!=='string'||v.length>3000000||!v.startsWith('UklGR')))bad()
  data.tiles=file.tiles
 }
 const items=(m.enemyZones||[]).map(({x,z,r,kind,count})=>({type:'zone',x,z,r,kind,count}))
 if(m.fog){
  if(!list(m.fog,4000))bad()
  for(const {x,z,r,power,color} of m.fog)items.push({type:'fog',x,z,r,power,color:'#'+color})
 }
 const doc={name:String(file.overlay?.name||m.mapName||'Đảo PC').slice(0,40),items:file.overlay?.items||items,island:0,pc:crypto.randomUUID()}
 if(!valid(doc,index))bad()
 await store(doc.pc,data)
 return doc
}

