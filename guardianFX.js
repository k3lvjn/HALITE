export {wave,quartz} from './inkPulse.js'
const tau=Math.PI*2,cs=Math.cos,sn=Math.sin
function line(c,x,y,u,v,color,width){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function face(c,points,fill,edge,width=1){
 c.beginPath();c.moveTo(points[0],points[1])
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 c.closePath();c.fillStyle=fill;c.fill()
 if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
function flare(c,x,y,r,color){
 if(!(r>0&&Number.isFinite(r)))return
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'#fffff2');g.addColorStop(.14,color);g.addColorStop(1,color+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}

// Anchor every bend to the two targets. The pulse travels along a stable fork.
export function arcLink(c,x,y,u,v,age,color,lite){
 const len=Math.hypot(u-x,v-y)
 if(len<1||age>=1||age<0)return
 c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x))
 const amp=Math.min(14,len*.14),seed=x-u+(v-y)*.45
 c.globalAlpha=(1-age)**1.4
 c.beginPath();c.moveTo(0,0)
 for(let i=1;i<=8;i++){
  const t=i/8,sway=sn(seed+i*6.83+age*3)*.18
  const d=(i%2?.67:-.62)+sway
  const h=amp*d*sn(t*Math.PI)
  c.lineTo(len*(t+(i%2?.071:0)),h)
  if(!lite&&(i===3||i===6)){
   c.lineTo(len*t,h);c.lineTo(len*(t+.07),h*2.3)
   c.moveTo(len*(t+(i%2?.071:0)),h)
  }
 }
 c.lineJoin='bevel'
 for(const [w,paint] of [[7,color+'57'],[3,color],[1.3,'#f7f6ff']]){
  c.strokeStyle=paint;c.lineWidth=w;c.stroke()
 }
 if(!lite)flare(c,len,0,12*(1-age),color)
 c.restore()
}

export function dashWake(c,points,X,Y,k){
 if(points.length<2)return
 const last=points.at(-1),x=X(last),y=Y(last,.77)
 let begin=points.length-1
 while(begin>0&&Math.hypot(points[begin].x-points[begin-1].x,points[begin].z-points[begin-1].z)<.76)begin--
 const start=points[begin],dx=x-X(start),dy=y-Y(start,.77),d=Math.hypot(dx,dy)
 if(d<2)return
 c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx))
 c.globalAlpha=Math.min(.84,last.life*4.5)
 const paint=c.createLinearGradient(-d,0,0,0)
 paint.addColorStop(0,'#2064d100');paint.addColorStop(.57,'#17cfe8a8');paint.addColorStop(1,'#c6fffa')
 c.scale(d,Math.min(k*.54,d*.26))
 c.fillStyle=paint
 c.beginPath();c.moveTo(-1,-.56);c.bezierCurveTo(-.75,-.08,-.47,-1.04,0,-.12)
 c.bezierCurveTo(-.5,-.57,-.81,.32,-1,-.56);c.fill()
 c.beginPath();c.moveTo(-.94,.82);c.bezierCurveTo(-.65,-.05,-.49,.79,0,-.04)
 c.bezierCurveTo(-.44,1.16,-.62,.14,-.94,.82);c.fill()
 face(c,[-1,0,-.18,-.09,0,0,-.19,.07],paint)
 c.restore()
}

export function companion(c,p,g,k,X,Y){
 if(p.drone){
  const pulse=Math.max(0,1-(g.time-(p.fired??-1))/.22)
  c.save()
  c.globalAlpha=.16+.56*pulse
  flare(c,X(p),Y(p,p.y),k*(.25+.15*pulse),'#62ecd4')
  c.restore();return
 }
 c.save();c.translate(X(p),Y(p,p.y))
 const scale=Math.max(.64,k/60)
 c.scale(scale,scale)
 c.rotate(sn(g.time*3+p.angle)*.44)
 flare(c,0,0,17,'#fa69db')
 face(c,[0,-10,6,0,0,10,-6,0],'#f493ff','#fff0fc')
 face(c,[0,-10,0,10,-6,0],'#9e47cf')
 face(c,[0,-7,2,0,0,4,-2,0],'#fff9ff')
 c.restore()
}

export function droneShot(c,x,y,u,v,progress){
 const end=1-(1-Math.min(1,progress*2.5))**2
 const start=Math.max(0,end-.62*(1-progress))
 const dx=u-x,dy=v-y
 c.save();c.globalAlpha=1-progress;c.lineCap='round'
 const a=x+dx*start,b=y+dy*start,h=x+dx*end,k=y+dy*end
 line(c,a,b,h,k,'#16363794',3.8)
 line(c,a,b,h,k,'#55b7ab',2.1)
 line(c,a,b,h,k,'#b6f4d8',.85)
 flare(c,h,k,9*(1-progress)+2,'#64d4b1')
 c.restore()
}
