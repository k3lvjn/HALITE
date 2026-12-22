import {valid} from './maps.js'
const maxLength=7500
// Link fragments stay in the browser. Never include the rest of the library,
// profile, progression, or the user's chapter assignments.
export async function shareLink(doc){
 if(!window.CompressionStream)throw Error('Trình duyệt này chưa hỗ trợ nén link. Hãy dùng Xuất tệp.')
 const input=new Blob([JSON.stringify({name:doc.name,island:doc.island,items:doc.items})])
 const stream=input.stream().pipeThrough(new CompressionStream('gzip'))
 const bytes=new Uint8Array(await new Response(stream).arrayBuffer())
 if(bytes.length>maxLength*.75)throw Error('Map này quá lớn cho link. Chọn Xuất tệp để gửi toàn bộ map.')
 const code=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 return new URL('./editor.html#map='+code,location.href).href
}
export async function parseLink(hash,index){
 const code=hash.slice(5)
 if(!hash.startsWith('#map=')||code.length>maxLength||!/^[a-zA-Z0-9_-]+$/.test(code))throw Error('Link không hợp lệ')
 const data=Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
 const parts=[]
 let length=0
 while(true){
  const {value,done}=await reader.read()
  if(done)break
  length+=value.length
  if(length>1500000){await reader.cancel();throw Error('Map quá lớn')}
  parts.push(value)
 }
 const doc=JSON.parse(await new Blob(parts).text())
 if(!valid(doc,index)||doc.pc!==undefined)throw Error('Dữ liệu map không hợp lệ')
 return doc
}
