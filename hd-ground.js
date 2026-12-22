// Each 16 x 16 projected metre tile includes a 2 px gutter rendered in
// Godot. Snap destination edges together and sample fractional source pixels.
// This keeps neighbouring textures aligned when the camera moves subpixel.
const step=16,ppm=80,pad=2
export function terrainDetail(island,custom,onReady=()=>{}){
 if(custom&&!custom.tiles)return null
 const cache=new Map(),pending=new Set(),retry=new Map()
 let queue=[],visible=new Set(),last='',dead=false
 function clear(){
  queue=[];last='';visible.clear()
  for(const bitmap of cache.values())bitmap.close()
  cache.clear()
 }
 function evict(){
  for(const [id,im] of cache){
   if(cache.size<=16)break
   if(!visible.has(id)){im.close();cache.delete(id)}
  }
 }
 async function load(id){
  pending.add(id)
  try{
   const src=custom?'data:image/webp;base64,'+custom.tiles[id]:'./hd/'+island+'/'+id+'.avif'
   const res=await fetch(src)
   if(!res.ok)throw Error('HTTP '+res.status)
   const im=await createImageBitmap(await res.blob())
   if(dead||!visible.has(id)){im.close();return}
   if(im.width!==1284||im.height!==1284){im.close();throw Error('Unexpected dimensions')}
   cache.set(id,im);evict();onReady()
  }catch{
   retry.set(id,performance.now()+30000)
   last=''
  }finally{
   pending.delete(id);pump()
  }
 }
 function pump(){
  while(!dead&&queue.length&&pending.size<3){
   const id=queue.shift()
   if(!cache.has(id)&&!pending.has(id)&&!(retry.get(id)>performance.now()))load(id)
  }
 }
 function draw(ctx,ox,oy,scale,w,h){
  // Use the full-island texture when zoomed out. This also limits the working
  // set on ultrawide monitors and while navigating the editor overview.
  if(scale<30||w*h/(scale*scale)>1300){
   if(cache.size||queue.length||last)clear()
   return
  }
  const span=step*scale,x0=ox-96*scale,y0=oy-72*scale,margin=scale*1.5
  const left=Math.max(0,Math.floor((-x0-margin)/span)),right=Math.min(11,Math.floor((w-x0+margin)/span))
  const top=Math.max(0,Math.floor((-y0-margin)/span)),bottom=Math.min(8,Math.floor((h-y0+margin)/span))
  const key=[left,right,top,bottom].join(',')
  if(last!==key){
   last=key
   const want=[]
   for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
    if(Math.hypot(i*16-88,(j*16-64)/.735)>102)continue
    const id=i+'-'+j
    if(custom&&!custom.tiles[id])continue
    want.push({id,d:(x0+(i+.5)*span-w/2)**2+(y0+(j+.5)*span-h/2)**2})
   }
   queue=want.sort((a,b)=>a.d-b.d).slice(0,16).map(t=>t.id)
   visible=new Set(queue);evict();pump()
  }
  const ratio=ppm/scale
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
   const id=i+'-'+j,im=cache.get(id)
   if(!im)continue
   const x=x0+i*span,y=y0+j*span
   const u=Math.max(0,Math.round(x)),v=Math.max(0,Math.round(y))
   const dw=Math.min(w,Math.round(x+span))-u,dh=Math.min(h,Math.round(y+span))-v
   if(dw<=0||dh<=0)continue
   ctx.drawImage(im,pad+(u-x)*ratio,pad+(v-y)*ratio,dw*ratio,dh*ratio,u,v,dw,dh)
  }
 }
 return {draw,clear,dispose(){dead=true;clear()}}
}
