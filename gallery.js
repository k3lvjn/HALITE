import {frameGate} from './frameGate.js'
import * as T from './assets/three.module.min.js'
import {compact} from './mobile.js'
import {heroes} from './heroes.js'
import {heroArt} from './heroUI.js'
import {manny} from './manny.js'
import {previewRig} from './software.js'
import {createModel,pose} from './models.js'
const $=id=>document.getElementById(id)
const people=heroes.map(spec=>({type:'hero',spec,name:spec.name,role:spec.role,desc:spec.skill.desc,portrait:'assets/'+spec.model+'/portrait.png'}))
const creatures=[
 ['hound','Cận chiến','Bọ cạp','Cặp càng mở rộng và đuôi cong ra sau trước khi nó lao tới.'],
 ['spitter','Tầm xa','Sứa','Lơ lửng trên đồng muối. Phần chuông phồng lên trước khi nó phóng ba tia năng lượng.'],
 ['boss','Thủ lĩnh','Chúa tinh thể','Giáp lưng phủ gai, đuôi dài và hai càng lớn. Khi mất nửa máu, nó chuyển sang trạng thái cuồng nộ.'],
 ['dragon','Thủ lĩnh','Rồng bay','Rồng bay phóng một quạt lửa về phía bạn. Né sang bên khi nó ngẩng đầu.'],
 ['worm','Thủ lĩnh','Con sâu','Con sâu co mình trước khi quật xuống. Sóng năng lượng tỏa thành hai vòng với tốc độ khác nhau.']
].map(([type,role,name,desc])=>({type,role,name,desc,portrait:'assets/creeps/'+type+'Icon.webp'}))

// Small signature pieces track the actual palm, including the artist's rig basis.
function handPiece(m,spec){
 const id=spec?.model
 if(!m.byName||!['bangthanh','ngocbich','tutinh'].includes(id))return
 const side=id==='bangthanh'?'l':'r'
 const hand=m.byName['hand_'+side],knuckle=m.byName['middle_01_'+side]
 const node=new T.Group(),pivot=new T.Group(),temp=new T.Vector3()
 const tone=new T.Color(spec.accent)
 function add(g,material){
  const obj=new T.Mesh(g,material)
  pivot.add(obj);return obj
 }
 const gem=()=>new T.MeshStandardMaterial({color:tone,emissive:tone,emissiveIntensity:.27,roughness:.22,metalness:.44,flatShading:true})
 const wire=()=>new T.MeshBasicMaterial({color:tone})
 if(id==='bangthanh'){
  const crystal=add(new T.OctahedronGeometry(.063),gem())
  crystal.scale.set(.72,1.48,.72)
  for(const sign of [-1,1]){
   const spike=add(new T.OctahedronGeometry(.024),gem())
   spike.scale.y=1.86;spike.rotation.z=-sign*.46;spike.position.set(.062*sign,-.024,0)
  }
 }else if(id==='tutinh'){
  add(new T.SphereGeometry(.066,32,24),new T.MeshBasicMaterial({color:0x0d071a}))
  const disk=add(new T.TorusGeometry(.096,.005,8,60),wire())
  disk.rotation.x=1.18;disk.rotation.y=-.47
  const edge=add(new T.TorusGeometry(.068,.003,8,60),wire())
  edge.onBeforeRender=(_,scene,camera)=>{
   edge.quaternion.copy(pivot.getWorldQuaternion(new T.Quaternion()).invert()).multiply(camera.quaternion)
   edge.updateMatrixWorld()
  }
 }else{
  for(let i=0;i<6;i++){
   const leaf=add(new T.OctahedronGeometry(.043),gem()),angle=i*Math.PI/3
   leaf.position.set(Math.sin(angle)*.044,-.022,Math.cos(angle)*.044)
   leaf.rotation.order='YXZ';leaf.rotation.y=angle;leaf.rotation.x=.94;leaf.scale.set(.46,1.23,.21)
  }
  const seed=add(new T.OctahedronGeometry(.036),wire());seed.scale.y=1.48;seed.position.y=.029
 }
 const glow=new T.Mesh(new T.PlaneGeometry(.46,.46),new T.ShaderMaterial({
  uniforms:{tint:{value:tone}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 q;void main(){q=uv-.5;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy;gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec2 q;uniform vec3 tint;void main(){gl_FragColor=vec4(tint,.45*pow(max(0.,1.-2.*length(q)),2.));}'
 }))
 node.add(glow,pivot);m.body.add(node)
 return {move(t){
  const p=node.position.setFromMatrixPosition(hand.matrixWorld).lerp(temp.setFromMatrixPosition(knuckle.matrixWorld),.91)
  p.set(p.x,p.z+.185+.013*Math.sin(t*2.34),-p.y)
  pivot.rotation.y=t*(id==='tutinh'?.37:.69)
 },dispose(){node.traverse(o=>{if(o.isMesh){o.material.dispose();o.geometry.dispose()}})}}
}

// The studio owns its pose, lights and camera. Browsing a locked hero never changes the loadout.
function studio(canvas){
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!context){
  const paint=previewRig(canvas)
  return {draw(actor,time,w,h,zoom){
   const mid=actor.variant?.92:actor.type==='boss'?.53:actor.type==='hound'?.62:.91
   const span=actor.variant==='dragon'?4.6:actor.variant?3.4:actor.type==='boss'?3.8:2.3
   paint({hero:actor,time},{w,h,x:0,center:mid,k:Math.min(h,w*1.25)*zoom/span})
  },dispose(){}}
 }
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,65)
 renderer.setClearColor(0,0)
 renderer.setPixelRatio(Math.min(devicePixelRatio,compact?1.25:2))
 scene.add(new T.HemisphereLight(0xfff7f5,0xb8d0ff,1.78))
 for(const [x,y,z,c,b] of [[3,4,4,0xffebd0,2.05],[-4,1,2,0xb5eaff,1.1],[-1.8,3,-2.9,0x82d9ff,3],[2.1,.7,-2.8,0xffbf82,1.7]]){
  const lamp=new T.DirectionalLight(c,b)
  lamp.position.set(x,y,z);scene.add(lamp)
 }
 let m,piece,prev,width,height,center,span,radius
 function release(){
  if(!m)return
  piece?.dispose();scene.remove(m.root)
  m.mesh?.geometry.dispose();m.mesh?.material.dispose();m.outline?.material.dispose()
  m=null
 }
 function draw(actor,t,w,h,zoom){
  const changed=actor!==prev
  if(changed){
   release()
   m=createModel(actor.variant||actor.type,0,actor.spec)
   if(m.outline)m.outline.userData.preview=true
   scene.add(m.root);prev=actor
  }
  pose(m,actor,t)
  if(changed){
   // Fit once in model space. Breathing and turning must not move the camera.
   m.root.rotation.y=0
   m.root.updateMatrixWorld(true)
   const bounds=new T.Box3().setFromObject(m.root,true)
   center=(bounds.min.y+bounds.max.y)/2
   span=Math.max(.2,bounds.max.y-bounds.min.y)
   radius=Math.hypot(Math.max(-bounds.min.x,bounds.max.x),Math.max(-bounds.min.z,bounds.max.z))
   m.root.rotation.y=actor.yaw
   piece=handPiece(m,actor.spec)
  }
  piece?.move(t)
  if(w!==width||h!==height){width=w;height=h;renderer.setSize(w,h,false)}
  const k=Math.min(h/(span*1.1+radius*.16),w/(2.14*radius))*zoom
  Object.assign(camera,{left:-w/(2*k),right:w/(2*k),top:h/(2*k),bottom:-h/(2*k)})
  camera.position.set(0,center+(actor.spec?.48:1.28),7)
  camera.lookAt(0,center,0);camera.updateProjectionMatrix()
  canvas.parentElement.style.setProperty('--floor',(.5*h+center*k)+'px')
  renderer.render(scene,camera)
 }
 return {draw,dispose(){release();renderer.dispose();renderer.forceContextLoss()}}
}

export function gallery(exit){
 const archive=$('archive'),stage=$('still'),roster=$('roster')
 let galleryFrame,viewer,actor,group,drag,auto=false,zoom=1,clock=0,frame,last,person=0,enemy=0
 function select(i){
  if(group===people)person=i
  else enemy=i
  const {type,role,name,desc,spec}=group[i]
  const variant=type==='dragon'||type==='worm'?type:null
  actor={type:variant?'boss':type,variant,spec,x:0,z:0,s:1,step:0,flash:0,yaw:spec?.model==='bangthanh'?.05:-.22,run:0,clip:'MM_Idle',studioIdle:true}
  archive.style.setProperty('--tone',spec?.accent||'#ffaf88')
  $('spec').textContent=String(i+1).padStart(2,'0')+' / 0'+group.length+'　·　'+role.toUpperCase()
  $('subject').textContent=name
  $('exhibitSkill').innerHTML=spec?heroArt(spec.skill.id)+spec.skill.name:''
  $('bio').textContent=desc
  $('exhibitPassive').textContent=spec?.passiveText||''
  Array.from(roster.children).forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
  clock=0;zoom=1;drag=null
 }
 function browse(list){
  group=list
  $('showHeroes').setAttribute('aria-pressed',String(group===people))
  $('showCreatures').setAttribute('aria-pressed',String(group===creatures))
  roster.replaceChildren(...group.map(({name,portrait},i)=>{
   const b=document.createElement('button')
   b.innerHTML='<img alt="" src="'+portrait+'"><span>'+name+'</span>'
   b.setAttribute('aria-label',name);b.onclick=()=>select(i)
   return b
  }))
  select(group===people?person:enemy)
 }
 function draw(){
  if(!viewer||!actor)return
  const w=stage.clientWidth,h=stage.clientHeight
  if(w&&h)viewer.draw(actor,clock,w,h,zoom)
 }
 function animate(t){
  if(!viewer)return
  if(galleryFrame(t)){
   const dt=Math.min(.07,(t-last)*.001);last=t
   clock+=dt
   if(auto)actor.yaw+=dt*.58
   draw()
  }
  frame=requestAnimationFrame(animate)
 }
 function spin(enabled){
  auto=enabled;$('spin').textContent=auto?'Dừng xoay':'Tự xoay'
  $('spin').setAttribute('aria-pressed',String(auto))
 }
 function close(){
  if(!viewer)return
  cancelAnimationFrame(frame);spin(false);drag=null;archive.hidden=true
  viewer.dispose();viewer=null;actor=null
  const canvas=$('previewRig')
  canvas.replaceWith(canvas.cloneNode())
  exit()
 }
 $('showHeroes').onclick=()=>browse(people)
 $('showCreatures').onclick=()=>browse(creatures)
 $('backHome').onclick=close
 $('spin').onclick=()=>spin(!auto)
 function magnify(d){zoom=Math.min(1.85,Math.max(.65,zoom*d))}
 $('magnify').onclick=()=>magnify(1.15);$('shrink').onclick=()=>magnify(1/1.15)
 archive.onwheel=e=>{e.preventDefault();magnify(Math.exp(-Math.sign(e.deltaY)*.12))}
 stage.onpointerdown=e=>{
  stage.setPointerCapture(e.pointerId);spin(false);drag={x:e.clientX,yaw:actor.yaw}
 }
 stage.onpointermove=e=>{if(drag){actor.yaw=drag.yaw+(e.clientX-drag.x)*.011}}
 stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=()=>drag=null
 function key(e){
  if(e.code==='Escape'){close();return}
  if(e.code==='ArrowRight'||e.code==='ArrowLeft'){spin(false);actor.yaw+=Math.PI/16*(e.code==='ArrowRight'?1:-1)}
 }
 return {key,draw,show(){
  if(viewer)return
  galleryFrame=frameGate(compact?30:60)
  archive.hidden=false;spin(false);viewer=studio($('previewRig'))
  person=Math.max(0,people.findIndex(row=>row.spec.id===manny.hero?.id))
  const start=creatures.findIndex(row=>'#'+row.type===location.hash)
  enemy=Math.max(0,start)
  browse(start<0?people:creatures)
  last=performance.now();frame=requestAnimationFrame(animate)
 }}
}
