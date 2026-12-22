import {slope,TAU} from './arena.js'

const ink='#0d0b12',ivory='#fffbe4'
const {sin,cos}=Math
const rims=new WeakMap()

// Each pair is (distance along the rim, distance inwards), in centimetres.
// Bend the brush strokes over the actual circular boundary once per encounter.
function brush(r,commands){
 const path=new Path2D()
 const point=(x,y)=>[(r-y*.01)*sin(x*.01/r),r-(r-y*.01)*cos(x*.01/r)]
 for(const [x,y,...p] of commands){
  if(!p.length)path.moveTo(...point(x,y))
  else path.bezierCurveTo(...point(x,y),...point(p[0],p[1]),...point(p[2],p[3]))
 }
 return path
}

function prepare(r){
 const veil=brush(r,[
  [-412,-2],[-285,-61,-230,24,-132,-27],[-156,-16,-161,-13,-188,-11],
  [-113,-16,-80,-77,-9,-40],[-54,-46,-22,-29,24,-23],
  [90,-19,150,-68,237,-24],[133,-48,99,-5,29,-8],
  [-12,-9,-49,-55,-95,-32],[-26,-39,-95,-7,-160,-6],
  [-264,7,-284,-49,-412,-2],
  [-224,1],[-105,38,-53,9,9,1],[-41,25,-63,26,-100,24],
  [-63,31,-48,31,-14,26],[-91,55,-149,18,-224,1]
 ])
 const briar=brush(r,[
  [-185,4],[-135,5,-92,-34,-71,-62],[-64,-70,-49,-83,-27,-87],
  [-49,-68,-33,-41,-63,-19],[-79,-5,-95,16,-80,30],
  [-113,20,-38,-38,-45,-68],[-94,-5,-104,-2,-185,4],
  [-11,-21],[27,-6,89,37,188,6],[93,44,32,9,-11,-21],
  [-63,15],[-30,18,68,-21,126,-56],[66,-7,-32,22,-63,15],
  [47,7],[125,-20,178,-11,220,-8],[262,-4,309,-41,345,-40],
  [319,-28,317,-28,313,-22],[289,-6,247,-7,205,-5],[137,-5,96,-9,47,7]
 ])
 const curl=brush(r,[
  [-232,-31],[-135,-59,-82,30,-36,23],[11,18,-1,-37,-41,-43],
  [-83,-52,-66,11,-16,4],[47,-5,88,-71,142,-68],
  [94,-64,41,1,-13,8],[-83,14,-85,-74,-13,-37],
  [35,-11,-3,47,-58,21],[-118,-4,-143,-56,-232,-31],
  [-93,-1],[-20,-38,49,20,109,18],[28,32,0,-24,-93,-1],
  [-29,0],[26,-52,79,-43,84,-29],[78,-35,47,-56,-29,0]
 ])
 const shaft=brush(r,[
  [-307,1],[-210,-4,-90,-12,-36,-17],[-52,-13,-61,-9,-65,-6],
  [-24,-13,1,-17,38,0],[9,13,-22,11,-64,6],[-89,3,-223,3,-307,1]
 ])
 const feather=brush(r,[
  [-179,-27],[-89,-22,-73,8,-35,-4],[-50,-6,-39,-21,-65,-37],
  [-31,-36,-18,-15,12,-19],[-49,-11,-19,1,-4,4],
  [-71,20,-78,-17,-179,-27],
  [-197,15],[-145,13,-125,39,-59,11],[-74,18,-79,23,-90,24],
  [-38,24,-53,-8,28,-7],[-29,-2,-38,32,-91,27],[-125,36,-147,17,-197,15]
 ])
 const fleck=new Path2D('M-.36 0Q-.08 -.06 .07 -.02Q.12 0 .05 .04Q0 .08 -.36 0')
 const count=Math.max(12,Math.round(TAU*r/6.2))
 const marks=Array.from({length:count},(_,i)=>({
  a:(i+.12*sin(i*9.1))*TAU/count,phase:i*2.4,
  h:.89+.23*sin(18*i),w:.93+.15*cos(3.8*i)
 }))
 return {veil,briar,curl,shaft,feather,fleck,marks}
}

function band(c,r,w,color){
 c.beginPath();c.arc(0,0,r,0,TAU)
 c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function wash(c,risk){
 c.save();c.scale(1.65,.69)
 const glow=c.createRadialGradient(0,0,0,0,0,1)
 glow.addColorStop(0,ivory);glow.addColorStop(.27,'#ffe9aab0')
 glow.addColorStop(1,'#ffd38400')
 c.globalAlpha=.74+.26*risk
 c.fillStyle=glow;c.fillRect(-1,-1,2,2)
 c.restore()
}

export function drawRing(c,g,cam,X,Y){
 const ring=g.ring
 if(!ring)return
 const x=X(ring),y=Y(ring),k=cam.k,r=ring.r,t=g.time
 if(Math.hypot(Math.max(x,cam.w-x),Math.max(y,cam.h-y)/slope)<(r-1.4)*k)return
 if(!rims.has(ring))rims.set(ring,prepare(r))
 const art=rims.get(ring)
 const room=r-Math.hypot(g.hero.x-ring.x,g.hero.z-ring.z)-g.hero.r
 const risk=1-Math.min(1,Math.max(0,room/3.5))
 c.save();c.translate(x,y);c.scale(k,k*slope)
 const glow=c.createRadialGradient(0,0,r-.82,0,0,r+.96)
 for(const [stop,color] of [[0,'#19122100'],[.24,'#130f2145'],[.40,'#0c0914e5'],[.46,'#211626'],[.54,'#0e0c17dc'],[.78,'#19152355'],[1,'#130e1b00']])glow.addColorStop(stop,color)
 band(c,r+.07,1.79,glow)
 band(c,r,.21,'#efc67538')
 band(c,r,.098+.03*risk,'#d2ad61')
 band(c,r,.043+.03*risk,ivory)
 const margin=k*5
 function visible(a){
  const u=x+r*k*cos(a),v=y+r*k*slope*sin(a)
  return u> -margin&&u<cam.w+margin&&v> -margin&&v<cam.h+margin
 }
 for(const m of art.marks){
  if(!visible(m.a))continue
  c.save();c.rotate(m.a+Math.PI/2);c.translate(0,-r)
  c.scale(m.w,m.h+.07*sin(m.phase+t*1.62))
  c.fillStyle='#100d18ed';c.fill(art.veil)
  c.fillStyle=ink;c.fill(art.briar)
  if(!g.liteFX){
   c.rotate(.035*sin(t*1.8+m.phase))
   c.fill(art.curl)
   for(let j=0;j<6;j++){
    const v=(t*.26+j*.618+m.phase)%1
    c.save();c.translate(3.2*v-1.8,-.17-(.18+.48*v)*sin(j*7.3+m.phase))
    c.rotate(cos(j*3.7+m.phase)*.68)
    c.globalAlpha=sin(Math.PI*v)
    c.fillStyle=j===1?'#ffe3a7':ink;c.fill(art.fleck);c.restore()
   }
  }
  c.restore()
 }
 // Moving glints ride the same world-space curve, never the camera.
 const n=Math.round(TAU*r/11)
 for(let j=0;j<n;j++){
  const a=(j+.075*sin(j*17))*TAU/n+t*2.25/r
  if(!visible(a))continue
  c.save();c.rotate(a+Math.PI/2);c.translate(0,-r)
  wash(c,risk)
  c.scale(1,.85+.19*cos(j*12+t*2.6))
  c.fillStyle=ivory;c.fill(art.shaft)
  c.fillStyle=ink;c.fill(art.feather)
  c.fillStyle='#fffef4';c.fill(art.fleck)
  c.restore()
 }
 c.restore()
}
