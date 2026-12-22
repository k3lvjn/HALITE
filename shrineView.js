import * as T from './assets/three.module.min.js'

// The drop owns the charge. Only the two painted props and the visible
// instances belong to this renderer, including on restart or a camera change.
export function shrineView(world,shadowMap){
 const loader=new T.TextureLoader(),maps={},pool=[]
 const plane=new T.PlaneGeometry().rotateX(-Math.PI/2)
 const shadowMat=new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false})
 function create(){
  const statue=new T.Sprite(new T.SpriteMaterial({alphaTest:.08}))
  statue.center.set(.5,0)
  const shadow=new T.Mesh(plane,shadowMat)
  shadow.renderOrder=-1
  world.add(statue,shadow)
  return {statue,shadow}
 }
 return function draw(g){
  let n=0
  for(const p of g.drops||[]){
   const s=p.shrine
   if(!s||p.prop||g.ring&&Math.hypot(g.ring.x-p.x,g.ring.z-p.z)>=g.ring.r-.7)continue
   const {statue,shadow}=pool[n]??=create()
   n++
   const map=maps[s.art]??=loader.load('./assets/shrine'+s.art+'.png',tex=>{tex.colorSpace=T.SRGBColorSpace})
   statue.visible=shadow.visible=!!map.image
   if(!map.image)continue
   statue.material.map=map
   const light=p.lit?1.48+.92*Math.exp(-4*p.age):.29+.84*p.charge/s.time
   statue.material.color.setScalar(light)
   const z=p.z-.69*s.r
   statue.position.set(p.x,.025,z+.115*s.h/.735)
   statue.scale.set(s.h*map.image.width/map.image.height,s.h,1)
   shadow.position.set(p.x,.015,z)
   shadow.scale.set(1.38*s.r,1,.86*s.r)
  }
  for(;n<pool.length;n++)pool[n].statue.visible=pool[n].shadow.visible=false
 }
}
