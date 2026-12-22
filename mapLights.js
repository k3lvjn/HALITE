// Use the same projected world plane as the editor. Bake all stationary
// lamps once so the cost per frame does not scale with the enemy count.
let layer
export function paintLamp(ctx,p,x,y,k){
 const r=p.r*k
 if(!(r>0&&p.power>0))return
 const color='#'+p.color.replace(/^#/,'')
 const g=ctx.createRadialGradient(x,y,0,x,y,r)
 for(let i=0;i<=8;i++){
  const t=i/8,a=Math.round(255*(1-t*t)**2)
  g.addColorStop(t,color+a.toString(16).padStart(2,'0'))
 }
 ctx.save()
 ctx.globalAlpha*=Math.min(1,p.power*.38)
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
 ctx.restore()
}
export function setMapLights(lamps){
 layer=null
 if(!lamps?.length)return
 layer=document.createElement('canvas')
 layer.width=layer.height=1152
 const ctx=layer.getContext('2d')
 for(const p of lamps)paintLamp(ctx,p,576+p.x*6,576+p.z*.735*6,6)
}
export function drawMapLights(ctx,cam,strength){
 if(!layer)return
 const {w,h,x,z,k}=cam
 ctx.save();ctx.globalAlpha=strength
 ctx.drawImage(layer,w/2-(x+96)*k,h/2-(z*.735+96)*k,192*k,192*k)
 ctx.restore()
}
