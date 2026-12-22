import {save as profileSave} from './saveSlots.js'
// Keep desktop controls on large touchscreen laptops.
export const mobile=typeof window!=='undefined'&&(
 matchMedia('(pointer:coarse)').matches||
 (navigator.maxTouchPoints>0&&!matchMedia('(any-pointer:fine)').matches&&Math.min(screen.width,screen.height)<1030))
export function mapUrl(folder,name,lite=compact){
 const small=lite&&(folder||name==='field'||name==='relief')
 return './assets/'+(small?'mobile/':folder)+name+'.webp'
}
export function density(w,h,dpr,cpu,high,level){
 const budget=cpu?(high?390000:250000):(high?760000:360000)
 return Math.min(dpr,high?1.45:1,Math.sqrt(budget/(w*h)))*[1,.85,.71][level]
}
// Keep the usual steps at 60 fps. A slow phone must not spend up to nine
// full combat passes recovering one frame. Still consume the entire delta.
export function combatSteps(dt,phone){
 if(!phone||dt<=2/90)return Math.ceil(dt*90)
 return Math.max(2,Math.ceil(dt/.0251))
}
export function governor(phone=mobile){
 let level=0,elapsed=0,frames=0,fast=0,slow=0
 return {get level(){return level},sample(dt){
  if(dt<=0||dt>.3)return false
  elapsed+=dt;frames++
  if(phone)slow=dt>=.031?slow+1:0
  // React to consecutive misses early. Do not resize buffers for a single
  // outlier or repeatedly change quality on a borderline device.
  const severe=phone&&slow>=4&&elapsed>=.25
  if(!severe&&elapsed<(phone?1.2:1.8))return false
  const hz=frames/elapsed,old=level
  fast=hz>54?fast+1:0
  if(hz<(phone?47:36))level=Math.min(phone?3:2,level+(severe&&hz<24?2:1))
  if(fast>=(phone?5:3)){level=Math.max(0,level-1);fast=0}
  elapsed=frames=slow=0
  return level!==old
 }}
}

// Keep screen layout and fullscreen support independent of rendering quality.
export const profiles={
 'Ultra HD':{shadow:3072,mirror:.6,texture:2048,dpr:2.5,pixels:8400000,cpu:1150000,scale:1.5,desc:'Địa hình 80 px/m và mẫu gốc. Tải từng ô quanh camera. Dành cho PC.'},
 Ultra:{shadow:3072,mirror:.60,texture:2048,dpr:2.5,pixels:4200000,cpu:1150000,scale:1.5,desc:'Chi tiết tối đa, dành cho máy mạnh.'},
 High:{shadow:2048,mirror:.48,texture:2048,dpr:1.8,pixels:2100000,cpu:810000,scale:1.12,desc:'Giữ texture sắc nét, giảm tải bóng và phản chiếu.'},
 Medium:{shadow:1024,mirror:.32,texture:1024,dpr:1.45,pixels:760000,cpu:390000,scale:1,desc:'Cân bằng độ nét và tốc độ. Tự điều chỉnh độ phân giải khi cần.'},
 Low:{shadow:512,mirror:.2,texture:1024,dpr:1,pixels:360000,cpu:250000,scale:1,desc:'Ưu tiên độ mượt và tiết kiệm pin.'}
}
// Keep the high-density drawing buffers. Texture size and preset resolution
// are independent on phones. Ultra HD remains available for original assets.
if(mobile){
 Object.assign(profiles.High,{texture:1024,shadow:0,desc:'Render sắc nét đến 1,8× · Texture 1K · Bóng mềm. Ưu tiên tốc độ khi đông quái.'})
 Object.assign(profiles.Ultra,{texture:1024,shadow:0,desc:'Render đến 2,5× · Texture 1K · Bóng mềm. Giữ độ nét khi di chuyển.'})
 Object.assign(profiles['Ultra HD'],{shadow:1024,desc:'Render đến 2,5× · Texture 2K · Bóng động. Dành cho điện thoại mạnh.'})
}
export let preset=mobile?'Medium':'Ultra HD'
try{
 const saved=profileSave.getItem('haliteGraphics')
 if(Object.keys(profiles).includes(saved))preset=saved
 else if(JSON.parse(profileSave.getItem('haliteLook')||'{}').high===false)preset='Low'
}catch{}
export let quality=profiles[preset],compact=quality.texture===1024
export function selectPreset(name){
 if(!Object.keys(profiles).includes(name))throw Error('Invalid preset')
 preset=name;quality=profiles[name];compact=quality.texture===1024
}
export function pixelRatio(w,h,dpr,cpu,level){
 if(mobile&&!cpu&&quality.dpr>1.45)return Math.min(dpr,quality.dpr,Math.sqrt(quality.pixels/(w*h)))
 const cap=cpu?quality.cpu:mobile&&compact?Math.min(quality.pixels,540000):quality.pixels
 return Math.min(dpr,quality.dpr,Math.sqrt(cap/(w*h)))*(mobile&&compact?[1,.86,.74,.64][level]:preset==='Medium'?[1,.85,.71][level]:1)
}

// Do not simplify bosses, special roles or attack poses beyond the normal budget.
export function swarmDetail(d2,heavy,packed,rush,important){
 if(rush&&!important)return d2>25?3:d2>4?2:1
 return d2>(packed?9:heavy?25:64)?2:heavy||d2>9?1:0
}
// Resolve actors at the requested render density independently of the other
// surfaces. A 1K tile and diffuse lights do not need a 2.5x backing store.
export function layerScales(d,w,h,load,phone=mobile){
 if(!phone)return {groundD:d,fxD:d}
 const scale=Math.min(1,Math.sqrt(450000/(w*h)))
 return {
  groundD:Math.min(d,[1.70,1.49,1.29,1.13][load]*scale),
  fxD:Math.min(d,[1.85,1.62,1.42,1.25][load]*scale)
 }
}
