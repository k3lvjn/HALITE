import {mobile,quality} from './mobile.js'
// The surface and shore functions are shared with Godot's island material.
const vertex=`#version 300 es
out vec2 uv;
void main(){
 uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`
const fragment=`#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray terrain_tiles;
uniform sampler2D tile_mask0,landscape;
uniform float phase,TIME;
uniform bool cachePass;
uniform vec3 realm_light;
uniform vec2 focus,extent;
const float ground_span=17.;
in vec2 uv;
out vec4 frag;
// Both the ground paint and the low foliage use the same world-space patches.
float patch_hash(vec2 p){
    vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
}
float patch_noise(vec2 p){
    vec2 cell=floor(p);
    vec2 f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(patch_hash(cell),patch_hash(cell+vec2(1,0)),f.x),
               mix(patch_hash(cell+vec2(0,1)),patch_hash(cell+vec2(1)),f.x),f.y);
}
vec3 habitats(vec2 p, float angle){
    vec2 x=p+vec2(7.3,-3.7)*angle;
    float wet=patch_noise(x*.17);
    float clump=patch_noise(x*.55+wet*.93);
    float cover=.45*wet+.38*clump+.17*patch_noise(x*1.46);
    float blossom=patch_noise(x*.36+vec2(-5.,12.));
    return vec3(wet,cover,blossom);
}
float beach(vec2 p,float phase_offset){
    float theta=atan(p.y,p.x);
    return length(p)-(76.+3.8*sin(3.*theta+phase_offset)+2.8*cos(5.*theta-phase_offset)+1.5*sin(9.*theta+2.*phase_offset));
}
// Scattered, ink-edged gravel stays anchored to the bank as the tide moves.
vec3 bank_gravel(vec3 base,vec2 p,float aa,float cover){
    vec2 cell=floor(p);
    float seed=patch_hash(cell);
    vec2 jitter=vec2(patch_hash(cell+3.),patch_hash(cell-1.))-.5;
    vec2 delta=fract(p)-.5+.49*jitter;
    delta.y+=delta.x*jitter.x;
    float d=length(delta*vec2(.93,1.12+.54*jitter.y))-(.058+.14*seed);
    float rim=1.-smoothstep(-aa,aa,d);
    float top=1.-smoothstep(-.057-aa,-.057+aa,d+.055*delta.y);
    vec3 pebble=base*(.52+top*(.39+.35*jitter.y-.99*delta.y));
    return mix(base,pebble,rim*cover*smoothstep(.12,.63,seed));
}

vec3 paint_water(vec3 land_color,vec2 p,float depth,bool ocean,vec3 habitat,vec3 grit,float pixel){
    float aa=clamp(pixel,.007,.09);
    float t=TIME*(ocean?.80:.57);
    float grain=dot(grit,vec3(.3,.55,.15));
    float stone_grain=patch_noise(p*4.1);
    float lip=depth+(habitat.y-.5)*.43+(stone_grain-.5)*.14+(grain-.3)*.13;
    vec3 sand=vec3(.59,.56,.50)*(.51+grain*1.23+.15*stone_grain);
    vec3 shelf=mix(land_color,sand,ocean?.82:.57);
    float dry=smoothstep(ocean?-1.65:-.94,-.26,lip+.33*(grain-.3));
    shelf=mix(land_color,shelf,dry);
    if(lip<-.85)return shelf;
    if(lip<.17){
        float cover=smoothstep(-.85,-.44,lip)*(1.-smoothstep(-.16,.17,lip));
        cover*=smoothstep(.2,.66,stone_grain+.16*habitat.z)*(1.-6.*aa);
        shelf=bank_gravel(shelf,p*vec2(3.8,3.44),aa*2.,cover);
        shelf=bank_gravel(shelf,p*vec2(7.8,7.2),aa*4.,cover*.67);
    }
    // Wet stone slopes down to a fine, irregular dark waterline.
    shelf*=1.-.39*smoothstep(-.53,.02,lip+.14*(grain-.3));
    if(lip<-.19)return shelf;
    vec2 drift=vec2(.12,-.07)*t;
    vec2 flow=vec2(patch_noise(p*.8+drift),patch_noise(p*.57-drift.yx))-.5;
    vec2 q=p+.22*flow;
    float deep=smoothstep(.025,ocean?3.6:1.24,lip+.33*flow.x);
    float lod=max(0.,log2(pixel*122.));
    vec3 bed=textureLod(terrain_tiles,vec3((p+.13*flow)/8.4+.24,0.),lod).rgb;
    float value=dot(bed,vec3(.29,.56,.15));
    vec3 shallows=vec3(.14,.16,.17)+.51*value+.19*bed;
    vec3 pool=vec3(.136,.188,.245)+.082*(habitat.x-.5)+.062*(value-.3)+.038*flow.y;
    vec3 water=mix(shallows,pool,deep);
    water*=.75+.25*smoothstep(.0,.43,lip);

    // Short tapered brush marks, spaced apart on the quieter expanses.
    vec2 brush=vec2(q.x,q.y+.27*q.x+.085*stone_grain)*vec2(1.34,6.3);
    float paint=patch_noise(brush+vec2(.14,-.34)*t);
    float haze=patch_noise(brush*.46+drift);
    float stain=paint+.22*haze+.055*flow.y;
    float dash=smoothstep(.965-aa*1.6,1.016+aa*1.6,stain);
    water+=vec3(.128,.137,.148)*dash*(.5+.74*haze);
    water+=vec3(.034,.036,.042)*(haze-.45);
    water-=vec3(.024)*(1.-smoothstep(.1,.22,stain));

    // A small, broken ripple occasionally rises through the brush strokes.
    vec2 cell=p/3.9;
    float seed=patch_hash(floor(cell)+11.);
    float age=fract(seed+.21*t);
    if(age<.26 && lip>.06){
        vec2 center=.24+.52*vec2(patch_hash(floor(cell)),patch_hash(floor(cell)-8.));
        vec2 v=(fract(cell)-center)*vec2(3.9,5.3);
        float ring=abs(length(v)-.058-1.16*age+.022*paint);
        float arc=1.-smoothstep(.003,.015+aa,ring);
        float fade=smoothstep(.0,.042,age)*(1.-smoothstep(.064,.26,age));
        water+=vec3(.21,.22,.24)*arc*fade*smoothstep(.16,.71,paint)*smoothstep(.06,.29,lip);
    }

    float tide=sin(t*1.27+.92*p.x+.65*p.y+3.*habitat.y);
    float wash=lip-(ocean?.47:.255)-.13*flow.y-(ocean?.14:.065)*tide;
    float crest=1.-smoothstep(.009,.045+aa,abs(wash));
    float broken=smoothstep(.32,.68,.44*stone_grain+.56*(flow.x+.5));
    water=mix(water,vec3(.67,.7,.72),crest*broken*.54);
    vec3 result=mix(shelf,water,smoothstep(-.023-aa,.026+aa,lip));
    float edge=1.-smoothstep(.008,.038+aa,abs(lip));
    return mix(result,vec3(.057,.069,.081),edge*(.52+.3*stone_grain));
}
float surface_at(ivec2 cell){
    return max(0.,floor(texelFetch(tile_mask0,cell,0).r*255.+.5)-1.);
}
vec3 terrain_weights(float x){
    vec2 a=vec2(.5-x,.5+x);
    return vec3(.5*a.x*a.x,.75-x*x,.5*a.y*a.y);
}
vec3 terrain_blend(vec2 p,vec3 habitat){
    vec2 warp=vec2(1.25,.78)*(habitat.xz-.5)+vec2(.38,-.28)*(habitat.y-.5);
    vec2 cell=clamp(p+87.5+warp,vec2(1.),vec2(174.));
    ivec2 origin=ivec2(floor(cell+.5));
    vec2 f=cell-vec2(origin);
    vec3 wx=terrain_weights(f.x),wy=terrain_weights(f.y);
    float base=surface_at(origin);
    vec2 uv=p/ground_span+phase;
    vec2 dx=dFdx(uv)*.84,dy=dFdy(uv)*.84;
    vec3 primary=textureGrad(terrain_tiles,vec3(uv,base),dx,dy).rgb;
    vec3 result=primary;
    for(int y=0;y<3;y++){
        for(int x=0;x<3;x++){
            if(x==1 && y==1) continue;
            float layer=surface_at(origin+ivec2(x-1,y-1));
            if(layer==base) continue;
            vec3 adjacent=textureGrad(terrain_tiles,vec3(uv,layer),dx,dy).rgb;
            result+=(adjacent-primary)*(wx[x]*wy[y]);
        }
    }
    return result;
}

void main(){
 vec2 p=focus+vec2(uv.x-.5,.5-uv.y)*extent;
 vec3 habitat=habitats(p,phase);
 vec3 atlas=texture(landscape,p/176.+.5).rgb;
 vec2 mask=atlas.gb;
 vec3 color=terrain_blend(p,habitat);
 float value=dot(color,vec3(.25,.60,.15));
 color=max(mix(vec3(value),color,1.14),vec3(.0));
 color+=.18*color*(1.-color);
 color*=.99+.115*mask.r-.26*mask.g;
 float pixel=max(fwidth(p.x),fwidth(p.y));
 float coast=beach(p,phase);
 float pond=(atlas.r-.5)*2.5;
 vec3 earth=texture(terrain_tiles,vec3(p/9.4+phase,1.)).rgb;
 if(coast> -2. && (atlas.r==0.||coast>=pond))color=paint_water(color,p,coast,true,habitat,earth,pixel);
 else if(atlas.r>0.)color=paint_water(color,p,pond,false,habitat,earth,pixel);
 if(cachePass){frag=vec4(color,1.);return;}
 float r=length((p-focus)*vec2(1.,.85));
 color+=.045*mix(vec3(1.),realm_light,.35)*exp(-.36*r*r);
 color*=1.-.32*smoothstep(5.,12.,r);
 frag=vec4(color,1.);
}`
async function bitmap(name){
 const im=new Image()
 im.src='biomes/'+name
 await im.decode()
 return im
}
// The ocean starts no closer than 76 - 3.8 - 2.8 - 1.5 world units.
// Pad the bounds for the animated shore. Inland patches can stay cached
// while the camera moves, independent of the water animation clock.
export function nearWater(x,z,halfX,halfZ,ponds){
 if(Math.hypot(Math.abs(x)+halfX,Math.abs(z)+halfZ)>65)return true
 return ponds.some(([px,pz,r])=>Math.abs(x-px)<halfX+r+2&&Math.abs(z-pz)<halfZ+r+2)
}
export async function terrainSurface(layout,world,phase,tint,compact,ponds=[]){
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false})
 if(!gl)throw Error('WebGL2 required for live terrain')
 const size=compact&&quality.dpr<=1.45?512:1024
 const program=gl.createProgram()
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const s=gl.createShader(type)
  gl.shaderSource(s,source);gl.compileShader(s);gl.attachShader(program,s);gl.deleteShader(s)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
  throw Error(gl.getProgramInfoLog(program)+gl.getAttachedShaders(program).map(s=>gl.getShaderInfoLog(s)).join(' '))
 }
 gl.useProgram(program)
 const location=name=>gl.getUniformLocation(program,name)
 function bind(name,unit,type){
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(type,gl.createTexture())
  gl.uniform1i(location(name),unit)
 }
 gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
 const arr=gl.TEXTURE_2D_ARRAY,tex=gl.TEXTURE_2D
 bind('terrain_tiles',0,arr)
 gl.texStorage3D(arr,1+Math.log2(size),gl.RGBA8,size,size,12)
 const scratch=document.createElement('canvas')
 scratch.width=scratch.height=size
 const ctx=scratch.getContext('2d',{alpha:false})
 ctx.imageSmoothingQuality='high'
 const masks=Promise.all([bitmap(layout+'-'+world+'.png'),bitmap(layout+'.png')])
 await Promise.all(Array.from({length:12},async (_,i)=>{
  const im=await bitmap('tile'+(i+1)+'.webp')
  if(im.width!==size)ctx.drawImage(im,0,0,size,size)
  gl.texSubImage3D(arr,0,0,0,i,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,im.width===size?im:scratch)
 }))
 gl.texParameteri(arr,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.generateMipmap(arr)
 for(const [i,im] of (await masks).entries()){
  bind(i?'landscape':'tile_mask0',i+1,tex)
  gl.texImage2D(tex,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)
  gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(tex,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(tex,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 }
 gl.uniform1f(location('phase'),phase)
 gl.uniform3fv(location('realm_light'),tint.map(n=>n/255))
 const focus=location('focus'),extent=location('extent'),time=location('TIME')
 canvas.style.pointerEvents='none'
 canvas.ariaHidden='true'
 const mount=()=>document.getElementById('terrain').before(canvas)
 // On phones shade a padded patch at a lower rate. Reproject its UVs
 // every frame, so terrain, sprites and collision positions stay aligned.
 const cached=mobile
 const cachePass=location('cachePass')
 let target,texture,blit,rect,cache,viewSize,last
 if(cached){
  const vs=gl.createShader(gl.VERTEX_SHADER),fs=gl.createShader(gl.FRAGMENT_SHADER)
  gl.shaderSource(vs,vertex)
  gl.shaderSource(fs,'#version 300 es\nprecision highp float;in vec2 uv;uniform sampler2D patchMap;uniform vec4 rect;uniform vec2 viewSize;uniform vec3 halo;out vec4 frag;void main(){vec3 c=texture(patchMap,rect.xy+(uv-.5)*rect.zw).rgb;float r=length((uv-.5)*viewSize);c+=halo*exp(-.36*r*r);frag=vec4(c*(1.-.32*smoothstep(5.,12.,r)),1.);}')
  blit=gl.createProgram()
  for(const s of [vs,fs]){gl.compileShader(s);gl.attachShader(blit,s);gl.deleteShader(s)}
  gl.linkProgram(blit)
  if(!gl.getProgramParameter(blit,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(blit))
  gl.useProgram(blit);gl.uniform1i(gl.getUniformLocation(blit,'patchMap'),3)
  rect=gl.getUniformLocation(blit,'rect')
  viewSize=gl.getUniformLocation(blit,'viewSize')
  gl.uniform3fv(gl.getUniformLocation(blit,'halo'),tint.map(n=>.045*(.65+.35*n/255)))
  target=gl.createFramebuffer();texture=gl.createTexture()
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(tex,texture)
  gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(tex,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(tex,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 }
 function draw(w,h,x,z,k,clean,load=0,leadX=0,leadZ=0){
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
  const now=performance.now(),ex=w/k,ez=h/(k*.735)
  if(cached&&!clean){
   const factor=(quality.dpr>1.45?1.14:1.02)*[1,.96,.91,.86][load]
   const W=Math.ceil(w*factor),H=Math.ceil(h*factor)
   if(!cache||cache.W!==W||cache.H!==H||cache.wet&&now-cache.t>78+18*load||
    Math.abs(x-cache.x)*2+ex>cache.ex||Math.abs(z-cache.z)*2+ez>cache.ez||ex<cache.ex*.75){
    gl.bindFramebuffer(gl.FRAMEBUFFER,target)
    if(!cache||cache.W!==W||cache.H!==H){
     gl.texImage2D(tex,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
     gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,tex,texture,0)
    }
    // Shift only a newly required patch. Keep its current viewport inside
    // the 9% margin on every side and do not resize any textures mid-dash.
    const cx=x+leadX*ex*.078,cz=z+leadZ*ez*.078
    cache={x:cx,z:cz,ex:ex*1.18,ez:ez*1.18,t:now,W,H,wet:nearWater(cx,cz,ex*.59,ez*.59,ponds)}
    gl.viewport(0,0,W,H);gl.useProgram(program)
    gl.uniform1i(cachePass,1)
    gl.uniform2f(focus,cache.x,cache.z);gl.uniform2f(extent,cache.ex,cache.ez);gl.uniform1f(time,now*.001)
    gl.drawArrays(gl.TRIANGLES,0,3)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
   }
   if(last&&last.patch===cache&&last.w===w&&last.h===h&&last.k===k&&last.x===x&&last.z===z)return cache.wet
   last={patch:cache,w,h,k,x,z}
   gl.viewport(0,0,w,h);gl.useProgram(blit)
   gl.uniform2f(viewSize,ex,ez*.85)
   gl.uniform4f(rect,.5+(x-cache.x)/cache.ex,.5-(z-cache.z)/cache.ez,ex/cache.ex,ez/cache.ez)
  }else{
   last=null
   gl.useProgram(program);gl.viewport(0,0,w,h);gl.uniform1i(cachePass,0)
   gl.uniform2f(focus,x,z);gl.uniform2f(extent,ex,ez)
   gl.uniform1f(time,now*.001)
  }
  gl.drawArrays(gl.TRIANGLES,0,3)
  return cached&&!clean?cache.wet:true
 }
 return {mount,draw,capture(overlay){
  gl.drawArrays(gl.TRIANGLES,0,3)
  const frame=document.createElement('canvas')
  frame.width=canvas.width;frame.height=canvas.height
  const c=frame.getContext('2d')
  c.drawImage(canvas,0,0);c.drawImage(overlay,0,0)
  return frame.toDataURL()
 }}
}
