import {mobile} from './mobile.js'
// Projected mist sits above scenery and below every actor and combat cue.
const mask=typeof Image==='undefined'?null:new Image(),tints=new Map()
if(mask)mask.src='./mist.png'
export const fogReady=mask?.decode()??Promise.resolve()
export function paintFog(ctx,p,x,y,k){
 if(!mask?.naturalWidth)return
 const color='#'+p.color.replace(/^#/,'')
 let tile=tints.get(color)
 if(!tile){
  tile=document.createElement('canvas')
  tile.width=tile.height=mask.width
  const c=tile.getContext('2d')
  c.drawImage(mask,0,0)
  c.globalCompositeOperation='source-in'
  c.fillStyle=color;c.fillRect(0,0,tile.width,tile.height)
  if(tints.size>=32)tints.delete(tints.keys().next().value)
  tints.set(color,tile)
 }
 const r=p.r*k
 ctx.save();ctx.translate(x,y);ctx.scale(p.x<0?-1:1,p.z<0?-1:1)
 ctx.globalAlpha*=p.power
 ctx.drawImage(tile,-r,-r,2*r,2*r);ctx.restore()
}
let field,canvas,lastView,enabled=true
export function toggleFog(){
 enabled=!enabled
 canvas.hidden=!enabled
 return enabled
}
export function setFog(zones){
 field=null;lastView=null;enabled=true
 if(canvas)canvas.hidden=true
 if(!zones?.length)return
 if(!canvas){
  canvas=document.createElement('canvas');canvas.id='mapFog'
  canvas.style.pointerEvents='none'
  document.getElementById('sceneryTone').after(canvas)
 }
 const tile=document.createElement('canvas')
 const density=mobile?8:12,center=96*density
 tile.width=tile.height=center*2
 field=tile
 fogReady.then(()=>{
  if(field!==tile)return
  const ctx=tile.getContext('2d')
  for(const p of zones)paintFog(ctx,p,center+p.x*density,center+p.z*.735*density,density)
  lastView=null;canvas.hidden=!enabled
 })
}
export function drawFog(cam,capture){
 if(!field||!enabled)return
 const {w,h,k,x,z}=cam
 if(!capture){
  if(lastView&&lastView.x===x&&lastView.z===z&&lastView.k===k&&lastView.w===w&&lastView.h===h)return
  lastView={x,z,k,w,h}
  const W=Math.ceil(w*.5),H=Math.ceil(h*.5)
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 }
 const c=capture||canvas.getContext('2d')
 c.save();c.setTransform(c.canvas.width/w,0,0,c.canvas.height/h,0,0)
 if(!capture)c.clearRect(0,0,w,h)
 // Limit the blit to the visible part of the field, including on capture.
 const unit=field.width/192
 c.drawImage(field,(96+x-w/(2*k))*unit,(96+z*.735-h/(2*k))*unit,w/k*unit,h/k*unit,0,0,w,h)
 c.restore()
}
