import * as T from './assets/three.module.min.js'
import {cover,biomeMask,coverRevision,rise,slope,nearbyCover} from './arena.js'

const masks=[]
const depthScale=layer=>(layer===2||layer===3) ? .24 : .21
export function hiddenByProp(a){
 const y=.68*a.s
 for(const row of nearbyCover(a.x,a.z)){
  if(row.broken)continue
  const [layer,x,z,w,h,flip,u,v,du,dv,lift]=row
  if(Math.abs(a.x-x)>w*.5||!masks[layer])continue
  if((a.z-z)*rise+y*slope>=h*depthScale(layer))continue
  const t=.5+((a.z-z)*slope-y*rise+lift)/h
  if(t<.02||t>.96)continue
  const s=.5+(a.x-x)/w*(flip?-1:1)
  const {width,height,data}=masks[layer]
  const index=Math.floor((v+t*dv)*height)*width+Math.floor((u+s*du)*width)
  if(data[index*4]>122)return true
 }
 return false
}

// Keep the actor depth buffer, then replace only pixels where a prop is nearer.
export function addCover(scene){
 const ground=new T.Mesh(new T.PlaneGeometry(224,224),new T.MeshBasicMaterial({colorWrite:false}))
 ground.rotation.x=-Math.PI/2
 ground.position.y=-.01
 ground.renderOrder=-1
 scene.add(ground)
 const loader=new T.TextureLoader()
 const foliage=new T.Scene()
 let revision=-1
 const snapshot={value:null},pixel={value:new T.Vector2()},stroke={value:1}
 const scenery={value:new T.Vector3()}
 const resolution=new T.Vector2()
 for(const [layer,name] of ['props','underbrush','moss_01','grove_01','forest_hd','canopy','landmarks','ruins',biomeMask].entries()){
  const items=cover.filter(row=>row[0]===layer)
  if(!name||!items.length)continue
  const geo=new T.PlaneGeometry()
  const rect=[],offset=[]
  const mask=loader.load(layer===8?'data:image/png;base64,'+name:'./assets/'+name+'.png',texture=>{
   if(masks[layer])return
   const {width,height}=texture.image
   const canvas=document.createElement('canvas')
   canvas.width=width;canvas.height=height
   const ctx=canvas.getContext('2d')
   ctx.drawImage(texture.image,0,0)
   masks[layer]=ctx.getImageData(0,0,width,height)
  })
  mask.flipY=false
  const material=new T.ShaderMaterial({
   blending:T.NoBlending,uniforms:{mask:{value:mask},snapshot,pixel,stroke,scenery},
   vertexShader:`
    attribute vec4 rect;
    attribute vec3 offset;
    uniform vec3 scenery;
    varying float soften;
    varying vec2 q,tex;
    void main(){
     soften=scenery.z*(1.-smoothstep(1.6,6.4,distance(instanceMatrix[3].xz,scenery.xy)));
     q=vec2(mix(uv.x,1.-uv.x,offset.y),1.-uv.y);
     tex=rect.xy+q*rect.zw;
     vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
     p.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
     p.y+=offset.x;
     p.z+=offset.z;
     gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    uniform sampler2D mask,snapshot;
    uniform vec2 pixel;
    uniform float stroke;
    varying float soften;
    float body(vec2 p){
     return smoothstep(.93,.995,texture2D(snapshot,p).a);
    }
    varying vec2 q,tex;
    void main(){
     float a=texture2D(mask,tex).r;
     ${layer===0?'a*=smoothstep(0.,.037,min(min(q.x,1.-q.x),min(q.y,1.-q.y)))*(1.-smoothstep(.897,1.,q.y));':''}
     if(a<.48)discard;
     vec2 p=gl_FragCoord.xy*pixel;
     float alpha=texture2D(snapshot,p).a;
     if(alpha<.001)discard;
     // Exclude translucent shadows. Sample the full silhouette, not the
     // foliage cutout, so branches never draw stripes across a character.
     float edge=0.;
     if(alpha>.93){
      vec2 d=pixel*stroke;
      float inside=1.;
      for(int i=0;i<8;i++){
       float angle=float(i)*.78539816;
       inside=min(inside,body(p+d*vec2(cos(angle),sin(angle))));
      }
      edge=(1.-inside)*smoothstep(.93,.995,alpha);
     }
     vec4 outline=vec4(vec3(.62,1.,.91)*edge,edge)*.88;
     gl_FragColor=mix(outline,texture2D(snapshot,p),soften*.86);
    }`
  })
  const batch=new T.InstancedMesh(geo,material,items.length)
  items.forEach(([,x,z,w,h,flip,u,v,du,dv,lift],i)=>{
   batch.setMatrixAt(i,new T.Matrix4().makeScale(w,h,1).setPosition(x,0,z))
   rect.push(u,v,du,dv)
   offset.push(lift,flip,h*depthScale(layer))
  })
  geo.setAttribute('rect',new T.InstancedBufferAttribute(new Float32Array(rect),4))
  geo.setAttribute('offset',new T.InstancedBufferAttribute(new Float32Array(offset),3))
  batch.userData.items=items
  batch.frustumCulled=false
  batch.renderOrder=-1
  foliage.add(batch)
 }
 return {
  draw(renderer,camera,cam,objects){
   if(!foliage.children.length||!objects.some(a=>nearbyCover(a.x,a.z).length))return
   if(revision!==coverRevision){
    revision=coverRevision
    for(const batch of foliage.children){
     const matrix=batch.instanceMatrix
     batch.userData.items.forEach((row,i)=>{
      matrix.array[i*16]=row.broken?0:row[3]
      matrix.array[i*16+5]=row.broken?0:row[4]
     })
     matrix.needsUpdate=true
    }
   }
   renderer.getDrawingBufferSize(resolution)
   const {x:w,y:h}=resolution
   if(!w||!h)return
   if(snapshot.value?.image.width!==w||snapshot.value.image.height!==h){
    snapshot.value?.dispose()
    snapshot.value=new T.FramebufferTexture(w,h)
    snapshot.value.minFilter=snapshot.value.magFilter=T.LinearFilter
    pixel.value.set(1/w,1/h)
   }
   stroke.value=Math.max(1.1,Math.min(2.4,cam.k*.036)*renderer.getPixelRatio())
   scenery.value.set(objects[0].x,objects[0].z,cam.scenery||0)
   renderer.copyFramebufferToTexture(snapshot.value)
   const autoClear=renderer.autoClear
   renderer.autoClear=false
   try{renderer.render(foliage,camera)}finally{renderer.autoClear=autoClear}
  },
  dispose(){
   snapshot.value?.dispose()
   for(const b of foliage.children){
    b.material.uniforms.mask.value.dispose()
    b.geometry.dispose();b.material.dispose();b.dispose()
   }
  }
 }
}
