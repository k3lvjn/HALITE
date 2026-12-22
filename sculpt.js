// Parametric armour shells, articulated creatures and fabric. All geometry is in metres.
import * as T from './assets/three.module.min.js'
const pi=Math.PI, TAU=2*pi, sin=Math.sin, cos=Math.cos
const paint={ceramic:0xf2e3cb,edge:0xd4c3a7,iron:0x4d5361,carbon:0x202231,seam:0x101221,brass:0xc88142,rust:0xb3241d,scarf:0xd82d22,trim:0xff7544,visor:0x102539,blue:0x51eeff,white:0xfdffff,
 skin:0x472d3e,scute:0x70464d,marrow:0xb78273,chitin:0x422737,clay:0xb57259,fossil:0xd7af92,obsidian:0x291e39,wine:0x792746,garnet:0xe03e60,rose:0xffa9ac,ice:0xffe1d2,amber:0xff7a30,core:0xff4427,maw:0x230e1e}
const material={},lit=['blue','white','core','amber']
function node(parent,name,x=0,y=0,z=0){
 const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g
}
function shape(g,c,geo,x,y,z,a=0,b=0,d=0){
 const m=material[c]??=lit.includes(c)?new T.MeshBasicMaterial({color:paint[c]}):new T.MeshStandardMaterial({color:paint[c]})
 const obj=new T.Mesh(geo,m);obj.position.set(x,y,z);obj.rotation.set(a,b,d);g.add(obj)
 return obj
}
const signpow=(x,n)=>Math.sign(x)*Math.abs(x)**n
function loft(rows,N=16,form=.7,flat=false){
 const v=[],idx=[],bottom=rows[0],top=rows.at(-1)
 for(let i=0;i<rows.length;i++){
  const [y,rx,rz,z=0,x=0]=rows[i]
  for(let j=0;j<N;j++){
   const a=j*TAU/N
   v.push(x+rx*signpow(sin(a),form),y,z+rz*signpow(cos(a),form))
   const k=i*N+j,p=i*N+(j+1)%N
   if(i)idx.push(k-N,p-N,p,p,k,k-N)
   if(j>0&&j<N-1&&i===0)idx.push(0,p,k)
   if(j>0&&j<N-1&&i===rows.length-1)idx.push(i*N,k,p)
  }
 }
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx)
 if(flat)geo=geo.toNonIndexed()
 geo.computeVertexNormals();return geo
}
const shell=loft([[-.5,.39,.396],[-.45,.48,.48],[-.36,.5,.5],[.345,.5,.5],[.46,.476,.473],[.5,.395,.397]],12,.42)
const sphere=new T.SphereGeometry(1,16,10),cyl=new T.CylinderGeometry(1,1,1,12)
function plate(g,c,x,y,z,w,h,d,a=0,b=0,k=0){
 const m=shape(g,c,shell,x,y,z,a,b,k);m.scale.set(w,h,d);return m
}
function oval(g,c,x,y,z,w,h,d,a=0,b=0,k=0){
 const m=shape(g,c,sphere,x,y,z,a,b,k);m.scale.set(w,h,d);return m
}
function pin(g,c,x,y,z,r,h,ax=0,az=0){
 const o=shape(g,c,cyl,x,y,z,ax,0,az);o.scale.set(r,h,r)
}
function wire(g,c,r,pts){
 const curve=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)))
 shape(g,c,new T.TubeGeometry(curve,pts.length*3,r,6,false),0,0,0)
}
function bridge(g,c,start,end,w,h){
 const a=new T.Vector3(...start),b=new T.Vector3(...end),ct=a.clone().lerp(b,.5)
 const o=oval(g,c,...ct.toArray(),w,h,a.distanceTo(b)*.64)
 o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),b.sub(a).normalize())
}
function scarf(g){
 for(let i=0;i<4;i++){
  const ring=new T.TorusGeometry(.174-i*.007,.044,9,30)
  const o=shape(g,i===0?'rust':'scarf',ring,0,.481+i*.026,.034,pi*.5+.1*i,0,(i%2?1:-1)*.162)
  o.scale.y=.86
 }
 let seg=node(g,'tail',.163,.537,-.083)
 for(let i=0;i<6;i++){
  const vertices=[],tri=[]
  for(let j=0;j<3;j++)for(let k=0;k<=8;k++){
   const x=k/8-.5,u=i+j/2
   vertices.push(x*(.16-.009*u),.012*sin(13*x+u*.84),-.102*j-(i===5&&j===2?.065*sin(k*4.6):0))
   const v=j*9+k
   if(j&&k)tri.push(v-10,v-9,v,v-10,v,v-1,v,v-9,v-10,v-1,v,v-10)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(tri);geo.computeVertexNormals()
  shape(seg,'scarf',geo,0,0,0)
  wire(seg,'rust',.006,[[.066-.004*i,0,0],[.064-.004*i,.01,-.09],[.065-.004*i,.007,-.196]])
  seg=node(seg,'fold',0,0,-.185)
 }
}
function ranger(g,L){
 shape(g,'carbon',loft([[-.086,.158,.114],[.09,.143,.101],[.26,.19,.134],[.398,.228,.131],[.483,.136,.102]],24),0,0,0)
 for(let i=0;i<4;i++)plate(g,i===0?'iron':'carbon',0,.053+i*.048,.081,.28+i*.017,.071,.102,-.18)
 plate(g,'seam',0,.017,0,.37,.092,.277)
 plate(g,'brass',0,.018,.146,.116,.069,.029)
 plate(g,'carbon',0,.016,.166,.068,.034,.014)
 const h=node(g,'head',0,.653,.069)
 shape(h,'carbon',loft([[-.117,.089,.097,.018],[-.062,.119,.126,.024],[.037,.132,.142],[.106,.111,.118],[.14,.062,.087]],24),0,0,0)
 // Wraparound optical glass and laminated ceramic brow.
 shape(h,'visor',loft([[-.05,.092,.065,.099],[-.018,.128,.092,.084],[.033,.136,.093,.077],[.074,.123,.078,.066]],32,.73),0,0,0)
 shape(h,'ceramic',loft([[.027,.141,.156,-.009],[.042,.149,.169,-.004],[.087,.14,.149,-.016],[.131,.105,.124,-.021],[.155,.061,.087,-.023],[.16,.028,.054,-.02]],28,.79),0,0,0)
 plate(h,'iron',0,.146,-.03,.082,.039,.197,-.03)
 plate(h,'edge',0,.163,-.029,.052,.016,.155)
 plate(h,'carbon',0,.051,.163,.115,.043,.054)
 plate(h,'blue',0,.051,.192,.069,.012,.009)
 plate(h,'iron',0,-.084,.126,.102,.078,.075,.24)
 for(let i=-2;i<=2;i++)plate(h,'seam',i*.017,-.082,.172,.008,.039,.008,.24)
 const arms=node(g,'arms',0,.39,.02)
 const e=node(arms,'emitter',.047,.282,.59)
 plate(e,'carbon',0,0,.043,.14,.14,.742)
 plate(e,'iron',0,.062,.069,.115,.046,.583)
 plate(e,'seam',0,.068,.287,.158,.077,.172)
 pin(e,'blue',0,.004,.433,.043,.097,pi/2)
 pin(e,'white',0,.004,.48,.026,.006,pi/2)
 for(let i=0;i<7;i++)plate(e,'edge',0,.096,.179-i*.048,.08,.013,.028)
 plate(e,'carbon',0,.124,.036,.081,.055,.125)
 plate(e,'blue',0,.125,.102,.059,.021,.006)
 plate(g,'carbon',0,.322,-.175,.35,.357,.181)
 plate(g,'iron',0,.322,-.255,.294,.3,.074)
 for(const j of [-1,1]){
  const s=j*pi/2
  plate(g,'ceramic',j*.101,.354,.108,.197,.216,.127,.168,j*.225,-j*.096)
  plate(g,'edge',j*.086,.265,.137,.161,.072,.067,.079,j*.23,j*.119)
  plate(g,'carbon',j*.112,.401,.174,.108,.046,.017,.144,j*.211)
  plate(g,'blue',j*.096,.397,.184,.064,.014,.011,.134,j*.21)
  plate(g,'iron',j*.142,.022,.137,.091,.124,.076)
  plate(g,'edge',j*.142,.04,.173,.087,.055,.022)
  plate(g,'edge',j*.132,.32,-.275,.071,.264,.072)
  plate(g,'blue',j*.029,.332,-.305,.024,.167,.018)
  wire(g,'seam',.018,[[j*.123,.409,-.233],[j*.163,.497,-.143],[j*.192,.481,.032],[j*.175,.422,.12]])
  for(let i=0;i<3;i++)plate(g,'seam',j*.115,.299+i*.041,-.317,.049,.019,.014)
  pin(h,'seam',j*.131,-.009,-.018,.08,.056,0,s)
  pin(h,'edge',j*.156,-.009,-.018,.065,.026,0,s)
  pin(h,'iron',j*.17,-.009,-.018,.039,.009,0,s)
  pin(h,'brass',j*.178,-.009,-.018,.02,.008,0,s)
  plate(h,'ceramic',j*.092,-.072,.081,.066,.101,.16,.24,j*-.46)
  plate(h,'rust',j*.093,.103,.021,.021,.031,.19,0,j*.105,j*-.51)
  wire(h,'blue',.005,[[j*.012,-.013,.179],[j*.075,-.009,.165],[j*.114,.003,.141]])
  const upper=[j*.227,.398,.007],elbow=[j*.303,.19,.16],wrist=[j*.078+.04,.24,j===1?.384:.546]
  bridge(arms,'carbon',upper,elbow,.102,.097)
  shape(arms,'ceramic',loft([[-.102,.111,.135],[-.082,.12,.146],[.042,.108,.117],[.101,.066,.083],[.105,.03,.055]],20),j*.266,.39,.034,.134,0,j*.31)
  plate(arms,'rust',j*.375,.372,.04,.031,.045,.209,.13,0,j*.234)
  pin(arms,'iron',j*.343,.263,.129,.052,.029,0,s)
  bridge(arms,'carbon',elbow,wrist,.083,.076)
  const center=elbow.map((v,i)=>v*.52+wrist[i]*.48)
  const arm=plate(arms,'edge',...center,.158,.165,j===1?.174:.24)
  arm.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...wrist).sub(new T.Vector3(...elbow)).normalize())
  oval(arms,'seam',...wrist,.08,.082,.102)
  for(let i=0;i<4;i++)plate(arms,'iron',wrist[0]+.037*j,.244,wrist[2]-.05+.032*i,.07,.089,.026)
  plate(e,'ceramic',j*.067,.012,.126,.037,.135,.335)
  plate(e,'iron',j*.076,.021,.368,.046,.13,.19)
  plate(e,'blue',j*.092,.042,.315,.014,.022,.249)
  for(let i=0;i<4;i++)plate(e,'seam',j*.088,.02,.022+i*.044,.009,.054,.016,-.35)
  const leg=node(L,'hip',j*.127,.811,-j*.052),k=node(leg,'knee',0,-.358,0),f=node(k,'ankle',0,-.37,0)
  shape(leg,'carbon',loft([[-.372,.07,.063],[-.21,.09,.089],[-.081,.106,.117],[.036,.077,.095]],18),0,0,0)
  plate(leg,'edge',j*.012,-.165,.063,.156,.193,.099,-.077,0,j*-.059)
  plate(leg,'seam',0,-.231,0,.195,.048,.213)
  plate(leg,'iron',j*.088,-.155,.003,.057,.128,.146)
  oval(k,'seam',0,0,0,.083,.103,.084)
  plate(k,'ceramic',0,0,.08,.156,.179,.082,-.12)
  plate(k,'iron',0,-.008,.12,.103,.084,.026,-.12)
  shape(k,'iron',loft([[-.341,.065,.065],[-.257,.072,.066],[-.123,.085,.082],[-.045,.078,.074]],16),0,0,0)
  plate(k,'edge',0,-.184,.063,.115,.211,.061,.107)
  for(let i=0;i<3;i++)plate(k,'carbon',0,-.263-i*.033,0,.15,.023,.177)
  plate(f,'carbon',0,.016,.04,.162,.154,.284)
  plate(f,'iron',0,.024,.127,.165,.091,.133)
  plate(f,'seam',0,-.056,.036,.171,.066,.306)
  // Field repairs, ribbed joints and locking plates
  for(let i=0;i<4;i++){
   plate(arms,'seam',j*.281,.325+i*.029,.162,.076,.011,.009,.14,0,j*-.12)
   plate(k,'seam',j*.042,-.129-.033*i,.091-.004*i,.024,.011,.01,.1)
   plate(g,'iron',j*.152,.116+.036*i,.078,.053,.021,.063)
   plate(h,'seam',j*.08,.077+i*.014,-.137,.041,.008,.018)
   plate(f,'seam',0,.059,-.012+i*.029,.14,.012,.014,-.196)
  }
  for(const side of [-1,1]){
   pin(k,'iron',side*.076,-.033,0,.054,.029,0,pi/2)
   pin(k,'brass',side*.093,-.033,0,.022,.014,0,pi/2)
   pin(g,'iron',j*.167,.289,.151,.015,.017,pi/2)
   pin(leg,'iron',side*.055,-.11,.112,.012,.015,pi/2)
   wire(k,'carbon',.007,[[side*.044,-.083,.096],[side*.064,-.137,.097],[side*.048,-.244,.091]])
  }
  plate(k,'carbon',0,.029,.127,.075,.015,.014)
  plate(k,'rust',0,-.017,.137,.048,.012,.011)
  plate(leg,'carbon',j*.077,-.211,.028,.064,.096,.18)
  plate(leg,'iron',j*.105,-.205,.028,.039,.071,.148)
  plate(g,'iron',j*.076,.328,.185,.124,.063,.019,.163,j*.25)
  plate(g,'edge',j*.076,.328,.198,.088,.044,.009,.163,j*.25)
  plate(g,'seam',j*.076,.328,.204,.061,.015,.007,.163,j*.25)
  plate(g,'carbon',j*.166,.03,-.009,.125,.148,.156,0,0,-j*.096)
  plate(g,'iron',j*.216,.045,.002,.042,.082,.134)
  plate(g,'brass',j*.231,.043,.001,.021,.036,.052)
  pin(h,'carbon',j*.13,.067,.083,.031,.029,0,s)
  pin(h,'brass',j*.146,.067,.083,.018,.01,0,s)
  plate(h,'iron',j*.115,.038,.113,.044,.035,.057,.18,j*.7)
  wire(h,'iron',.009,[[j*.025,.033,.171],[j*.089,.033,.154],[j*.129,.027,.109],[j*.138,.021,.048]])
  wire(g,'iron',.013,[[j*.142,.24,.123],[j*.199,.265,.071],[j*.194,.319,-.115]])
  for(let i=0;i<6;i++)plate(f,'carbon',0,-.083,-.076+.047*i,.172,.026,.024)
 }
 for(const child of arms.children)child.position.sub(arms.position)
 scarf(g)
}
function fang(g,c,x,y,z,r,length,rx,rz,stone=false){
 const f=stone?[[0,.75,.78],[.19,1,1],[.78,.84,.76,-.22],[1,.017,.017,-.56]]:
 [[0,1,1],[.19,.97,.96],[.46,.76,.72,-.18],[.75,.46,.43,-.57],[.92,.21,.22,-.95],[1,.015,.02,-1.26]]
 const geo=loft(f.map(([v,w,d,b=0])=>[v*length,w*r,d*r,b*r]),stone?6:10,1,stone)
 shape(g,c,geo,x,y,z,rx,.13,rz)
}
// Ridged carapace with a recessed root and a swept, overhanging tip.
const scute=loft([[-.68,.37,.48,.12],[-.48,.67,.74],[.06,.82,.84],[.37,.71,.72,-.13],[.66,.44,.39,-.48],[1.19,.03,.021,-1.08]],9,.66,true)
function ridge(g,c,x,y,z,w,h,d,a,b,k){
 const s=shape(g,c,scute,x,y,z,a,b,k);s.scale.set(w,h,d)
}
function beast(g,L,type){
 const boss=type==='boss',spit=type==='spitter'
 const scale=boss?'obsidian':spit?'clay':'scute',skin=boss?'wine':'skin',horn=boss?'marrow':'fossil'
 const crystal=boss?'garnet':spit?'amber':'rose'
 const D=boss?1.11:spit?1.15:1
 shape(g,skin,loft([[-.93,.058,.081],[-.69,.245,.209],[-.44,.326,.29],[-.22,.291,.244],[.09,.37,.33],[.347,.405,.387],[.52,.304,.291],[.68,.16,.157]].map(([y,r,h])=>[y,r*D,h*D]),24,.87),0,0,0,pi/2)
 const h=node(g,'head',0,.077,.53),jaw=node(h,'jaw',0,-.127,.151)
 shape(h,scale,loft([[-.175,.189,.195],[.032,.312,.273],[.199,.297,.222,.063],[.36,.207,.149,.086],[.592,.13,.098,.116],[.651,.086,.066,.134]],22,.74),0,.037,0,pi/2)
 oval(h,'maw',0,-.111,.43,.166,.088,.225)
 oval(jaw,skin,0,-.035,.246,.166,.085,.281,.055)
 oval(jaw,'wine',0,.017,.255,.14,.052,.254)
 if(spit)oval(jaw,'amber',0,.031,.264,.098,.084,.204)
 for(let i=0;i<9;i++){
  const r=1-i*.076
  oval(g,scale,0,.295-.032*i,.436-.139*i,.256*r,.103*r,.199*r,-.32)
  if(i%2===0||!spit)fang(g,i%2?horn:crystal,0,.29-i*.028,.475-i*.139,.104*r,(boss?.97:spit?.39:.66)*r*(.86+.14*cos(4*i)),-.42-i*.039,0,true)
 }
 for(const j of [-1,1]){
  for(let i=0;i<6;i++){
   const r=1-i*.092,z=.37-i*.148
   oval(g,scale,j*.308*r,.104-i*.02,z,.134,.204*r,.243*r,-.376,-j*.36,-j*.37)
   fang(g,i%3===0?horn:crystal,j*.235*r,.218-i*.022,z,.081*r,(spit?.55:boss?.74:.42)*r,-.63,-j*(spit?1.1:.56),true)
   fang(g,scale,j*.324*r,.09-i*.017,z,.085*r,.294*r,-.91,-j*1.03)
   if(spit||boss)oval(g,spit?'amber':'core',j*.375*r,.064,z,.064,.071,.121)
  }
  const crest=boss?'marrow':spit?'clay':'scute'
  for(let i=0;i<4;i++){
   ridge(h,i%2?crest:scale,j*(.058+.053*i),.19-.023*i,.183-i*.041,.119,.184,.158,-.54,-j*.26,-j*(.12+.17*i))
   ridge(h,i===0?'marrow':scale,j*(.267-.027*i),.005-.021*i,.184-.043*i,.084,.186,.098,-.97,-j*.22,-j*.93)
   ridge(h,skin,j*(.152-.007*i),-.119,.247+i*.08,.044,.064,.09,-.94,-j*.33,-j*1.46)
  }
  for(let i=0;i<5;i++){
   ridge(h,i%2?crest:scale,j*(.116-i*.013),.134-i*.038,.242+i*.078,.072,.097,.12,-.57,.06,-j*.56)
   ridge(g,scale,j*(.358-i*.013),.236-i*.044,.185-i*.146,.086,.116,.149,-.85,j*.25,-j*.72)
  }
  if(!spit){
   fang(h,crest,j*.163,.146,.16,.073,boss?.68:.49,-.69,-j*.38)
   fang(h,skin,j*.271,.103,.022,.089,boss?.58:.265,-1.08,-j*1.03)
  }
  if(boss){
   fang(h,'garnet',j*.24,.049,.266,.087,.57,-.63,-j*.88,true)
   fang(h,'obsidian',j*.198,-.131,.186,.069,.266,2.57,-j*.76)
   for(let i=0;i<4;i++)fang(g,i%2?'obsidian':'garnet',j*.319,.199,.16-i*.251,.095,.48-i*.051,-.93,-j*1.15,true)
  }
  if(spit){
   for(let i=0;i<5;i++)ridge(g,'wine',j*.443,.376,.225-i*.125,.097,.207,.173,-.7,j*.1,-j*1.04)
   fang(h,'clay',j*.217,.146,.175,.132,.572,-.69,-j*1.31)
  }
  if(spit){
   oval(g,'clay',j*.365,.296,.019,.178,.246,.386,.06,0,j*-.38)
   for(let i=0;i<4;i++)oval(g,'amber',j*.452,.381,.195-.105*i,.087,.092,.041,.07,0,-j*.32)
  }
  for(let i=0;i<(boss?5:2);i++){
   fang(h,i%2?scale:horn,j*(.126+.047*i),.146-i*.023,.081,.089,(boss?.77:.422)-i*.05,-.729-i*.1,-j*(.302+i*.154))
  }
  oval(h,'maw',j*.214,.017,.336,.091,.086,.171,.37,-j*.42)
  oval(h,'core',j*.239,.03,.344,.055,.03,.117,.6,-j*.4)
  oval(h,'amber',j*.257,.03,.365,.044,.016,.082,.53,-j*.43)
  ridge(h,scale,j*.179,.089,.337,.138,.167,.236,-.68,-j*.312,-j*.59)
  fang(h,horn,j*.22,.037,.232,.079,.341,-1,-j*.74)
  fang(h,scale,j*.257,-.012,.106,.082,.293,-1.36,-j*.91)
  oval(h,'maw',j*.087,-.072,.594,.044,.028,.059,.232)
  for(let i=0;i<7;i++){
   const f=.23+i*.056,x=j*(.183-.011*i)
   fang(h,horn,x,-.138,f,.026,i===4?.145:.056+.015*(i%2),3.08,.079*j)
   fang(jaw,'ice',x*.94,.002,f-.123,.022,.066-(i%2)*.014,.216,0)
  }
  for(const l of [-1,1]){
   const leg=node(L,'hip',j*.301,.568,l*.402),k=node(leg,'knee',j*.13,-.201,-.134*l),foot=node(k,'foot',j*.117,-.296,.24*l)
   oval(leg,skin,j*.047,.031,0,.182,.296,.243,.34*l)
   ridge(leg,scale,j*.141,.153,.02,.207,.228,.267,-.276,j*-.27,-j*.61)
   for(let i=0;i<3;i++){
    ridge(leg,i===1?scale:crest,j*(.185+.007*i),.153-.094*i,.11-.034*i,.105,.155,.207,-.479,-j*.23,-j*.82)
    fang(leg,i===1?crystal:scale,j*.193,.19-.094*i,-.044,.061,.237-i*.04,-.91,-j*.48,true)
    ridge(k,i===1?crest:scale,j*(.091+.019*i),-.078-.075*i,(.06+i*.077)*l,.073,.094,.109,-.44,-j*.27,-j*.68)
   }
   bridge(k,skin,[j*.086,-.016,-.076*l],[j*.157,-.29,.202*l],.051,.055)
   fang(leg,crystal,j*.141,.207,-.012,.067,boss?.35:.217,-.67,-j*.794,true)
   bridge(leg,skin,[j*.071,.072,.038],[j*.15,-.206,-.165*l],.153,.164)
   ridge(k,scale,j*.027,.03,0,.145,.132,.176,-.26,-j*.27,-j*.47)
   bridge(k,skin,[0,0,0],[j*.123,-.298,.222*l],.088,.092)
   for(let i=0;i<3;i++)oval(k,scale,j*(.064+i*.025),-.064-i*.077,(.032+i*.074)*l,.071,.07,.107,-.71*l)
   oval(foot,skin,0,.008,.057,.127,.089,.14)
   for(let i=-1;i<=1;i++){
    oval(foot,scale,i*.071,0,.126,.054,.059,.112,0,i*.25)
    fang(foot,horn,i*.087,.018,.194,.038,.154,1.58,-i*.23)
   }
  }
 }
 let segment=node(g,'tail',0,0,-.565)
 for(let i=0;i<5;i++){
  const r=1-i*.158
  oval(segment,skin,0,0,0,.183*r,.183*r,.243,.142)
  oval(segment,scale,0,.046*r,-.033,.187*r,.151*r,.193,.26)
  fang(segment,i%2?horn:crystal,0,.113*r,-.033,.062*r,.28*r,-.82,0,true)
  if(i===4&&boss)for(let j=-1;j<2;j++)fang(segment,'garnet',0,0,-.052,.065,.419,-1.47,.354*j,true)
  segment=node(segment,'tailRing',0,-.033,-.192)
 }
}
export function sculpt(body,limbs,type,pack){
 if(type==='hero')ranger(body,limbs);else beast(body,limbs,type)
 const parts=[]
 for(const parent of [body,limbs])parent.traverse(o=>{if(o.isGroup)parts.push(o)})
 for(const g of parts)pack(g,true)
}
