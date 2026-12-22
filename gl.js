import {enemyStyle} from './spellArt.js'
import {lights} from './tracers.js'
import {glCrowd} from './vatGL.js'
import {phoneCombatLOD} from './manny.js'
import {addCover} from './cover.js'
import {shrineView} from './shrineView.js'
import {compact,quality,preset,mobile,swarmDetail} from './mobile.js'
import * as T from './assets/three.module.min.js'
import {data,createModel,pose,group,droneFleet} from './models.js'
import {slope,rise} from './arena.js'
// Share the current skinned positions. Project along the key light, shortening
// the shadow so that it stays near the player at the top-down camera angle.
function heroShadowMaterial(){
 return new T.ShaderMaterial({
  uniforms:{shadowOffset:{value:new T.Vector2(16/24,21/24).multiplyScalar(.78)}},
  vertexShader:`
   uniform vec2 shadowOffset;
   void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    p.xz+=shadowOffset*max(0.,p.y);
    p.y=.003;
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  // The world canvas is transparent over terrain. Write one premultiplied
  // value before the actors so overlapping triangles don't accumulate alpha.
  fragmentShader:`
   void main(){gl_FragColor=vec4(.017,.015,.035,.39);}
  `,
  side:T.DoubleSide,blending:T.NoBlending,depthWrite:false
 })
}
// The weapon is assembled in local Z/Y space. Trace the top and bottom
// edges of its shell once per gun, omitting bevels and emissive inlays.
const gunProfiles=new WeakMap()
function gunProfile(g){
 if(gunProfiles.has(g))return gunProfiles.get(g)
 g.computeBoundingBox()
 const {min,max}=g.boundingBox,depth=max.x-min.x,span=max.z-min.z
 const edge=[],back=[],pos=g.attributes.position
 for(let i=0;i<=16;i++){
  const z=min.z+span*i/16
  let top=-Infinity,bottom=Infinity
  // Intersect the original triangles with this cross section.
  for(let j=0;j<pos.count;j++){
   const k=j%3===2?j-2:j+1,a=pos.getZ(j),b=pos.getZ(k)
   if(z<Math.min(a,b)||z>Math.max(a,b))continue
   const y=pos.getY(j)+(pos.getY(k)-pos.getY(j))*(a===b?0:(z-a)/(b-a))
   top=Math.max(top,y);bottom=Math.min(bottom,y)
  }
  if(top<bottom)continue
  edge.push(new T.Vector2(z,top))
  back.push(new T.Vector2(z,Math.min(bottom,top-.002)))
 }
 const outline=new T.Shape(edge.concat(back.reverse()))
 const mesh=new T.ExtrudeGeometry(outline,{depth,bevelEnabled:false,steps:1})
 mesh.rotateY(-Math.PI/2).translate(max.x,0,0)
 gunProfiles.set(g,mesh)
 return mesh
}
export function gpu(canvas,context){
 const renderer=new T.WebGLRenderer({canvas,context,antialias:!compact,alpha:true,preserveDrawingBuffer:!mobile})
 let broken=false
 renderer.debug.onShaderError=()=>{broken=true}
 renderer.shadowMap.enabled=!(mobile&&compact);renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,95),world=group(scene),actors=new Map()
 const crowd=glCrowd(world),drawDrones=droneFleet(world)
 const coverPass=addCover(scene),shadowMaterial=heroShadowMaterial()
 let warmWeapon=true,warmCrowd=true
 // Each boss skin can re-enter the camera. Retain one prepared model per skin.
 const standby=new Map()
 function retire(a,m){
  actors.delete(a)
  const skin=m.creep?.id
  if(mobile&&skin&&!standby.has(skin)){
   m.root.visible=false
   m.start=m.run=m.time=undefined
   standby.set(skin,m)
   return
  }
  world.remove(m.root)
  if(m.shadowGeometry&&m.shadowGeometry!==m.mesh.geometry)m.shadowGeometry.dispose()
  m.mesh?.geometry.dispose();m.outline?.material.dispose()
  for(const p of m.body.children)if(p.material?.emissive)p.material.dispose()
 }
 const lamps=Array.from({length:compact?1:2},()=>{
  const l=new T.PointLight(0xffffff,0,2.5,2);scene.add(l);return l
 })
 const sun=new T.DirectionalLight(0xffe2bd,2.34)
 sun.position.set(-16,24,-21);sun.castShadow=renderer.shadowMap.enabled
 sun.shadow.mapSize.set(quality.shadow,quality.shadow);Object.assign(sun.shadow.camera,{near:1,far:82,left:-24,right:24,top:24,bottom:-24});sun.shadow.normalBias=.024;sun.shadow.bias=-.0002
 const rim=new T.DirectionalLight(0xffada5,.67);rim.position.set(7,5,3)
 const sky=new T.HemisphereLight(0xfff6ff,0xb1a1ca,1.57)
 scene.add(sun,sun.target,rim,sky)
 renderer.setClearColor(0,0)
 const flashLamp=new T.PointLight(0x52efff,0,5,1.7)
 const impact=new T.PointLight(0xff4939,0,6,1.6)
 scene.add(flashLamp,impact)
 const aoMap=document.createElement('canvas');aoMap.width=aoMap.height=128
 const ctx=aoMap.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'rgba(36,14,24,.93)');grad.addColorStop(1,'rgba(41,29,39,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const ao=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(aoMap),transparent:true,depthWrite:false}),1024)
 ao.frustumCulled=false;scene.add(ao)
 const drawShrines=shrineView(world,ao.material.map)
 const matrix=new T.Matrix4(),scale=new T.Vector3()
 function shadow(a,i){
  const size=a.r*(a.type==='hero'?2.2:3.6)
  ao.setMatrixAt(i,matrix.makeScale(size,1,size).setPosition(a.x,.009,a.z))
 }

 return {path:"WebGL 2",dispose(){shadowMaterial.dispose();coverPass.dispose();renderer.dispose();renderer.forceContextLoss()},resize(w,h,d){
  renderer.setPixelRatio(d);renderer.setSize(w,h,false)
 },render(game,cam){
  const {w,h,k,x,z}=cam
  Object.assign(camera,{left:-w/(2*k),right:w/(2*k),top:h/(2*k),bottom:-h/(2*k)})
  camera.position.set(x,slope*39,z+rise*39);camera.lookAt(x,0,z);camera.updateProjectionMatrix()
  sun.position.set(x-16,24,z-21);sun.target.position.set(x,0,z)
  const light=cam.light||0
  sun.color.set([0xffdfb9,0xfff5ed,0xffbad2][light])
  sun.intensity=[2.31,2.12,1.54][light]
  sky.color.set([0xfff6ff,0xeaf4ff,0x9db6ff][light])
  rim.color.set([0xffada5,0xffdec4,0xf48aca][light])
  rim.intensity=[.62,.52,1.22][light]

  const hero=game.hero,power=cam.calm?Math.max(0,game.pulse-5.52)*.65:(hero.kick||0)*.93+Math.max(0,game.pulse-5.52)*3.1
  const tip=!cam.calm&&hero.kick>0&&hero.tip
  flashLamp.position.set(tip?tip.x:hero.x,tip?tip.y:1.2,tip?tip.z:hero.z)
  flashLamp.color.set(tip&&hero.flashKind?hero.flashKind.color:'#52efff')
  flashLamp.intensity=power*(cam.focus?2.1:5.6)

  const victim=!cam.calm&&game.enemies.find(e=>e.flash>0||e.wind>0)
  if(victim){impact.position.set(victim.x,1.12,victim.z);impact.color.set(victim.wind>0?enemyStyle(victim).rim:victim.hue||'#ff4939')}
  impact.intensity=victim?(cam.focus?1.65:3.7):0
  const phone=mobile&&compact&&!cam.clean
  const halfW=w/(2*k),halfH=h/(2*k*slope)
  const objects=[hero]
  for(const a of game.enemies){
   if(mobile||game.enemies.length>96){
    // A tall silhouette can extend into the view from below the bottom edge.
    const small=phone&&a.type!=='boss',pad=small?1.65*a.s:4
    if(Math.abs(a.x-x)>halfW+pad||a.z-z< -halfH-pad||a.z-z>halfH+(small?pad+1.9*a.s:4))continue
   }
   objects.push(a)
  }
  const packed=objects.length>90,heavy=objects.length>32||cam.load>=2
  const rush=mobile&&!cam.clean&&!game.practice&&objects.length>24&&
    (cam.rushing||cam.load>=2&&packed)
  const crowded=!cam.clean&&!game.practice&&objects.length>64
  for(const [a,m] of actors)if(!objects.includes(a)||mobile&&a.variant&&m.creep?.id!==a.variant)retire(a,m)
  crowd.clear()
  objects.forEach((a,i)=>{
   if(a.type!=='hero'&&!a.variant){
    let detail=0
    if((phone||crowded||rush)&&a.type!=='boss'&&!a.dummy){
     const d2=(a.x-hero.x)**2+(a.z-hero.z)**2
     detail=phone||rush?swarmDetail(d2,heavy,packed,rush,a.role||a.wind>0||a.salvo):(objects.length>160&&d2>100?2:d2>25?1:0)
    }
    crowd.add(a,game.time,detail);shadow(a,i);return
   }
   const lod=phone?phoneCombatLOD:preset.startsWith('Ultra')?0:compact?1:!game.practice&&!cam.clean?1:0
   if(a.type==='hero'&&actors.has(a)&&actors.get(a).lod!==lod){
    retire(a,actors.get(a))
   }
   if(!actors.has(a)){
    const m=standby.get(a.variant)||createModel(a.variant||a.type,a.type==='hero'?lod:true)
    if(standby.delete(a.variant))m.root.visible=true
    if(a.type==='hero'){
     m.root.traverse(o=>{o.renderOrder=o.userData?.outline?-3:-2})
     if(m.mesh){
      const src=m.mesh.geometry
      if(m.src?.shadowIndices){
       m.shadowGeometry=new T.BufferGeometry()
       m.shadowGeometry.setAttribute('position',src.getAttribute('position'))
       m.shadowGeometry.setIndex(new T.BufferAttribute(m.src.shadowIndices,1))
      }
      const silhouette=new T.Mesh(m.shadowGeometry||src,shadowMaterial)
      if(m.shadowGeometry&&renderer.shadowMap.enabled&&!preset.startsWith('Ultra')){
       m.mesh.castShadow=false;silhouette.castShadow=true
      }
      silhouette.name='HeroGroundShadow'
      silhouette.frustumCulled=false
      silhouette.renderOrder=-4
      m.mesh.add(silhouette)
     }
    }
    actors.set(a,m);world.add(m.root)
   }
   const actor=actors.get(a)
   pose(actor,a,game.time);shadow(a,i)
   // equip() rebuilds the prop children on weapon change. A child inherits
   // the hand transform, recoil, roll, visibility and holstering automatically.
   const prop=actor.prop,gun=prop?.children[0]
   if(a.type==='hero'&&gun?.geometry&&actor.shadowGun!==gun){
    const silhouette=new T.Mesh(gunProfile(gun.geometry),shadowMaterial)
    silhouette.name='GunGroundShadow'
    silhouette.frustumCulled=false;silhouette.renderOrder=-4
    if(renderer.shadowMap.enabled){gun.castShadow=false;silhouette.castShadow=true}
    prop.add(silhouette);actor.shadowGun=gun
   }
  })
  crowd.commit()
  drawDrones(game,camera)
  drawShrines(game)
  for(const l of lamps)l.intensity=0
  lights(game,cam,lamps.length,(i,b,col,power)=>{
   const l=lamps[i];l.position.set(b.x,b.height,b.z);l.color.set(col);l.intensity=power*6
  })
  ao.count=objects.length
  ao.instanceMatrix.clearUpdateRanges()
  ao.instanceMatrix.addUpdateRange(0,ao.count*16)
  ao.instanceMatrix.needsUpdate=true
  // Compile hidden weapon materials and their shadow passes during boot.
  const prop=warmWeapon&&actors.get(hero)?.prop
  if(warmCrowd){
   warmCrowd=false
   if(objects.length===1){
    crowd.warm()
    if(mobile)for(const type of ['boss','dragon','worm']){
     const m=createModel(type)
     m.root.position.y=-1000;world.add(m.root);standby.set(type,m)
    }
    drawDrones({time:0,companions:[{drone:true,x:0,y:-1000,z:0,angle:0}]},camera)
    renderer.render(scene,camera)
    drawDrones(game,camera)
    for(const m of standby.values())m.root.visible=false
    crowd.clear();crowd.commit()
   }
  }
  if(prop){
   warmWeapon=false
   const visible=prop.visible,scale=prop.scale.clone()
   prop.visible=true;prop.scale.setScalar(1)
   renderer.render(scene,camera)
   prop.visible=visible;prop.scale.copy(scale)
  }
  renderer.render(scene,camera)
  if(!mobile||!compact||cam.clean)coverPass.draw(renderer,camera,cam,objects)
  if(broken)throw Error('shader')
 }}
}
