import {manny} from './manny.js'
import {readPose} from './vat.js'
import {compact} from './mobile.js'
import {wet} from './surface.js'
// Orthographic CPU rasterizer. Static outcrops are cached per orientation.
// The animated meshes use the same joint transforms as the WebGL path.
import {data,createModel,pose} from './models.js'
import {slope,rise} from './arena.js'
import * as T from './assets/three.module.min.js'
const canvas=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
function pixels(im){
 const c=canvas(im.width,im.height),g=c.getContext('2d')
 g.drawImage(im,0,0);return g.getImageData(0,0,c.width,c.height).data
}
const bakedColors=new WeakMap()
const norm=new T.Vector3(),v=new T.Vector3(),col=new T.Color()
function tile(n,unit,angle=Math.asin(slope)){
 const rise=Math.cos(angle),slope=Math.sin(angle)
 const img=canvas(n),g=img.getContext('2d'),image=g.createImageData(n,n),rgba=image.data,depth=new Float32Array(n*n)
 const shadow=canvas(n),sg=shadow.getContext('2d'),sh=sg.createImageData(n,n),shade=new Uint32Array(sh.data.buffer)
 function mesh(geo,m,texture,lit,flash){
  const {position:p,normal,uv,color}=geo.attributes
  const creature=texture&&(texture===data.houndPixels||texture===data.spitterPixels||texture===data.bossPixels||texture===data.dragonPixels||texture===data.wormPixels),gold=creature||texture&&(texture===data.goldPixels||texture===data.bachkimPixels||texture===data.voidPixels||texture===data.icePixels||texture===data.chusaPixels||texture===data.jadePixels),suit=gold||texture&&texture===data.mannyColor
  const quartz=texture&&texture===data.rosePixels,dim=creature?Math.sqrt(texture.length/4):suit?(compact?512:1024)*(gold?2:1):quartz?1024:512
  let tint
  if(!texture){
   tint=bakedColors.get(geo)
   if(!tint){
    tint=new Float32Array(p.count)
    for(let i=0;i<p.count;i+=3){
     col.fromBufferAttribute(color,i).convertLinearToSRGB().multiplyScalar(255).toArray(tint,i)
    }
    bakedColors.set(geo,tint)
   }
  }
  const P=new Float32Array(24),nm=new T.Matrix3().getNormalMatrix(m)
  for(let i=0;i<p.count;i+=3){
   for(let k=0;k<3;k++){
    v.fromBufferAttribute(p,i+k).applyMatrix4(m).multiplyScalar(unit)
    P[k]=n/2+v.x;P[3+k]=n/2+slope*v.z-rise*v.y;P[6+k]=rise*v.z+slope*v.y
    P[9+k]=n/2+v.x+v.y*.67;P[12+k]=n/2+slope*(v.z+v.y*.88)
   }
   const ax=P[0],ay=P[3],ux=P[1]-ax,uy=P[4]-ay,vx=P[2]-ax,vy=P[5]-ay,det=ux*vy-uy*vx
   if(det>=-.00001)continue
   norm.fromBufferAttribute(normal,i).applyMatrix3(nm).normalize()
   const f=Math.max(0,-.451*norm.x+.67*norm.y-.59*norm.z),sky=.14*(norm.y+1)
   let r=.41+sky+.55*f,b=.56+sky+.257*f,j=.43+sky+.448*f,glow=0
   if(texture){
    if(suit){
     const spec=Math.pow(Math.max(0,-norm.x*.315+norm.y*.912+norm.z*.26),27)
     r+=.17*f+.15*norm.y;j+=.092*f;b+=.06
     glow=spec*88+flash*140
    }
    if(quartz){
     glow=33+Math.pow(1-Math.min(1,Math.abs(norm.y*slope+norm.z*rise)),4)*61+Math.pow(Math.max(0,norm.y*.95-norm.x*.31),16)*98
     r+=.222;j+=.124;b+=.095
    }
    for(let k=0;k<3;k++){P[15+k]=uv.getX(i+k)*dim;P[18+k]=(1-uv.getY(i+k))*dim*(suit&&!gold?2:1)}
   }else{
    const spec=Math.pow(Math.max(0,-norm.x*.315+norm.y*.912+norm.z*.26),22)
    r+=.13*f+.11*norm.y;j+=.08*f;b+=.06
    if(lit)r=j=b=1.38
    r=r*tint[i]+flash*200;j=j*tint[i+1]+flash*110;b=b*tint[i+2]+flash*66;r+=spec*89;j+=spec*69;b+=spec*59
   }
   for(let pass=0;pass<2;pass++){
    const off=pass*9,x=P[off],y=P[off+3],dx=P[off+1]-x,dy=P[off+4]-y,ex=P[off+2]-x,ey=P[off+5]-y
    const inv=1/(dx*ey-dy*ex)
    if(!Number.isFinite(inv))continue
    const xl=Math.max(0,Math.ceil(x+Math.min(dx,ex,0))),xr=Math.min(n-1,x+Math.max(dx,ex,0)),yl=Math.max(0,Math.ceil(y+Math.min(dy,ey,0))),yr=Math.min(n-1,y+Math.max(dy,ey,0))
    for(let Y=yl;Y<=yr;Y++)for(let X=xl;X<=xr;X++){
     const a=((X-x)*ey-(Y-y)*ex)*inv,h=((Y-y)*dx-(X-x)*dy)*inv,c=1-a-h
     if(a<-.001||h<-.001||c<-.001)continue
     const z=Y*n+X
     if(pass){shade[z]=0xff462337;continue}
     const d=P[6]*c+P[7]*a+P[8]*h
     if(d<=depth[z])continue
     depth[z]=d
     const o=z*4
     if(texture){
      const rawU=P[15]*c+P[16]*a+P[17]*h,rawV=P[18]*c+P[19]*a+P[20]*h
      const u=creature?Math.max(0,Math.min(dim-1,rawU|0)):rawU&(dim-1),q=creature?Math.max(0,Math.min(dim-1,rawV|0)) :rawV&(suit&&!gold?dim*2-1:dim-1),t=4*(u+q*dim)
      if(suit){
       const emit=gold?0:data.mannyMasks[t]
       rgba[o]=texture[t]*r+glow+emit*.19
       rgba[o+1]=texture[t+1]*j+glow*.87+emit*.79
       rgba[o+2]=texture[t+2]*b+glow*.71+emit*1.15
       rgba[o+3]=255
       continue
      }
      if(quartz){
       const height=Math.min(1,Math.max(0,((slope*d-rise*(Y-n/2))/unit-.14)*.67))
       const rim=glow+Math.max(0,texture[t+1]-154)*.38
       rgba[o]=texture[t]*r+rim+22*(1-height)
       rgba[o+1]=texture[t+1]*j+rim*.92+13
       rgba[o+2]=texture[t+2]*b+rim*.89+21*height
       rgba[o+3]=255
       continue
      }
      rgba[o]=texture[t]*r+glow;rgba[o+1]=texture[t+1]*j+glow*.91;rgba[o+2]=texture[t+2]*b+glow*.79

     }else{rgba[o]=r;rgba[o+1]=j;rgba[o+2]=b}
     rgba[o+3]=255
    }
   }
  }
 }
 return {img,shadow,size:n/unit,draw(obj){
  rgba.fill(0);shade.fill(0);depth.fill(-1e6)
  {
   const root=obj.root;root.scale.setScalar(1);root.position.setScalar(0);root.updateMatrixWorld()
   root.traverseVisible(o=>{if(!o.isMesh||o.userData?.outline)return
    const g=o.geometry
    if(g.index){
     const soup=g.userData.soup??=g.toNonIndexed(),index=g.index.array
     for(const k of ['position','normal']){
      const a=soup.attributes[k].array,b=g.attributes[k].array
      for(let i=0;i<index.length;i++){
       const j=index[i]*3
       a[i*3]=b[j];a[i*3+1]=b[j+1];a[i*3+2]=b[j+2]
      }
     }
     if(obj.creep){
      const id=obj.creep.id
      mesh(soup,o.matrixWorld,data[id+'Pixels']??=pixels(data[id]),false,o.material.emissive.r)
      return
     }
     const applyTint=(src,tint)=>{
      if(!tint)return src
      const key='heroTint_'+obj.hero.id
      if(data[key])return data[key]
      const out=src.slice()
      for(let i=0;i<out.length;i+=4){
       out[i]=Math.min(255,out[i]*tint[0])
       out[i+1]=Math.min(255,out[i+1]*tint[1])
       out[i+2]=Math.min(255,out[i+2]*tint[2])
      }
      return data[key]=out
     }
     if(obj.src&&obj.src===manny.bachKim){
      data.bachkimPixels??=pixels(data.goldArmor)
      mesh(soup,o.matrixWorld,data.bachkimPixels,false,o.material.emissive.r)
      return
     }
     if(obj.src&&obj.src===manny.tuTinh){
      data.voidPixels??=pixels(data.voidArmor)
      mesh(soup,o.matrixWorld,data.voidPixels,false,o.material.emissive.r)
      return
     }
     if(obj.src&&obj.src===manny.bangThanh){
      data.icePixels??=pixels(data.iceArmor)
      mesh(soup,o.matrixWorld,data.icePixels,false,o.material.emissive.r)
      return
     }
     if(obj.src&&obj.src===manny.chuSa){
      data.chusaPixels??=pixels(data.chusaArmor)
      mesh(soup,o.matrixWorld,data.chusaPixels,false,o.material.emissive.r)
      return
     }
     if(obj.src&&obj.src===manny.ngocBich){
      data.jadePixels??=pixels(data.jadeArmor)
      mesh(soup,o.matrixWorld,data.jadePixels,false,o.material.emissive.r)
      return
     }
     if(obj.main){
      data.goldPixels??=pixels(data.armor)
      mesh(soup,o.matrixWorld,applyTint(data.goldPixels,obj.hero?.tint),false,o.material.emissive.r)
      return
     }
     data.mannyColor??=pixels(data.ceramic);data.mannyMasks??=pixels(data.surface)
     mesh(soup,o.matrixWorld,applyTint(data.mannyColor,obj.hero?.tint),false,o.material.emissive.r)
    }else mesh(g,o.matrixWorld,null,o.material.isMeshBasicMaterial,o.material.emissive?.r||0)
   })
  }
  g.putImageData(image,0,0);sg.putImageData(sh,0,0)
 }}
}
export function previewRig(canvas){
 const tile3D=tile(compact?480:712,compact?195:289,.17),c=canvas.getContext('2d')
 let m,actor
 return (scene,cam)=>{
  const {w,h,k,x,center}=cam,d=Math.min(window.devicePixelRatio,1.35)
  if(canvas.width!==Math.floor(w*d)||canvas.height!==Math.floor(h*d)){canvas.width=w*d;canvas.height=h*d}
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h)
  if(actor!==scene.hero){
   actor=scene.hero
   m=createModel(actor.variant||actor.type,1,actor.spec)
  }
  const mid=actor.variant?.92:actor.type==='boss'?.53:actor.type==='hound'?.62:.91
  // Undo the previous frame's studio offset before applying the local pose.
  m.body.position.y=0
  pose(m,scene.hero,scene.time)
  m.root.position.set(0,0,0)
  if(actor.variant)m.body.scale.setScalar(.55)
  if(m.bossRig)m.body.scale.setScalar(.475)
  if(m.creep){
   const t=scene.time,breath=Math.sin(3*t)
   const growl=Math.max(0,Math.sin(1.32*t))**8
   m.body.scale.y=(actor.variant?.55:m.bossRig?.475:1)*(1+.016*breath+growl*(.028+.006*Math.sin(48*t)))
  }
  m.body.position.y=actor.variant?(m.body.position.y-mid)*.55: m.body.position.y-(m.bossRig?.30:mid)
  tile3D.draw(m)
  const X=w/2-x*k,Y=h/2+(center-mid)*k*.985,S=tile3D.size*k*(actor.variant?1/.55:m.bossRig?.83/.475:1)
  c.save();c.translate(X,Y+(mid-.025)*k);c.scale(1,.16)
  const shadow=c.createRadialGradient(0,0,0,0,0,.88*k)
  shadow.addColorStop(0,'#0a0817ea');shadow.addColorStop(1,'#0a081700')
  c.fillStyle=shadow;c.fillRect(-k,-k,k*2,k*2)
  c.strokeStyle='#ffab8266';c.lineWidth=2;c.beginPath();c.arc(0,0,.77*k,0,Math.PI*2);c.stroke();c.restore()
  c.drawImage(tile3D.img,X-S/2,Y-S/2,S,S)
 }
}


