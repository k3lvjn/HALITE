// One reusable texture strip per element. The centre remains clear for the
// creature's pose and the bottom edge stays above the ground warning.
import {hues} from './skills.js'
const cache={},size=96,frames=8,tau=2*Math.PI
function makeStrip(id){
 const sheet=document.createElement('canvas')
 sheet.width=size*frames;sheet.height=size
 const c=sheet.getContext('2d'),color=hues[id]
 function path(points,fill,stroke,width=1.5){
  c.beginPath()
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 for(let f=0;f<frames;f++){
  const t=f*tau/frames
  c.save();c.translate(48+size*f,48);c.lineJoin='round'
  const halo=c.createRadialGradient(0,0,5,0,0,46)
  halo.addColorStop(0,color+'12');halo.addColorStop(.57,color+'65');halo.addColorStop(1,color+'00')
  c.fillStyle=halo;c.fillRect(-47,-47,94,94)
  for(let j=0;j<6;j++){
   const p=j*tau/6+.08*Math.sin(t),wave=Math.sin(t+j*2)
   if(id==='fire'){
    const x=(j-2.5)*11,y=18-1.5*(j-2.5)**2,h=27+9*wave
    path([x-7,y,x-10,y-13,x+wave*7,y-h-7,x+4,y-14,x+9,y-21,x+7,y], '#ff4710de','#9c2414')
    path([x-4,y,x+wave*4,y-h*.78,x+6,y-1],'#ffad19','#ffe587')
    c.fillStyle='#fff7a1';c.fillRect(x+wave*4,y-h-11,3,4)
   }else if(id==='venom'){
    const q=(f/frames+j*.37)%1,r=4+3*q,x=(j%2?1:-1)*(20+j*2+wave*3),y=27-q*57
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle='#74db20bf';c.fill()
    c.strokeStyle='#234616';c.lineWidth=2;c.stroke()
    c.beginPath();c.arc(x-1,y-2,r*.64,3.5,5.8);c.strokeStyle='#ecff99';c.stroke()
   }else if(id==='bolt'){
    const pts=[]
    for(let i=0;i<=4;i++){
     const a=p+i*tau/24,r=i%4===0?30:30+10*Math.sin(17*j+11*i+3*t)
     pts.push(r*Math.cos(a),r*Math.sin(a))
    }
    path(pts,null,'#5422c6',6);path(pts,null,'#b7a6ff',4);path(pts,null,'#fff',2)
   }else{
    c.save();c.rotate(p+(id==='gem'?t/6:0))
    const ice=id==='ice',tip=39+4*wave
    path([16,0,29,-7,tip,0,27,8],ice?'#208ee8':'#c31b87',ice?'#aaffff':'#ffc2ef',2)
    path([18,0,28,-5,tip,0],ice?'#ecffff':'#fff1fc')
    if(ice)path([22,4,26,13,35,14,31,8],'#7beaff','#e0ffff')
    c.restore()
   }
  }
  c.restore()
 }
 return sheet
}
export function drawStatus(c,id,x,y,r,t){
 const sheet=cache[id]??=makeStrip(id)
 const frame=Math.floor(t*(id==='bolt'?17:12))%frames
 c.drawImage(sheet,frame*size,0,size,size,x-r,y-r,r*2,r*2)
}
