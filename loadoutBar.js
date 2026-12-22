import {mobile,compact} from './mobile.js'
import {hues} from './skills.js'
import {previewAmmo} from './projectiles.js'
import {ammo} from './ammo.js'
import {runPoses} from './runPoses.js'
// Slice the supplied sheet once, then release the full resolution decoder.
const rects=[null,[181,625,353,268],[672,613,638,292],[1388,628,502,277],
 [74,1208,550,247],[677,1199,636,225],[1347,1176,587,302]]
const icons=[]
async function decodeRack(){
 const sheet=new Image()
 sheet.src=mobile||compact?'./assets/mobile/loadout.webp':'./assets/loadout.webp'
 await sheet.decode()
 for(let i=1;i<=6;i++){
  const [x,y,w,h]=rects[i].map(v=>v*sheet.width/1984),c=document.createElement('canvas')
  c.width=Math.round(100*w/h);c.height=100
  const ctx=c.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(sheet,x,y,w,h,0,0,c.width,100)
  ctx.globalCompositeOperation='destination-in'
  for(const [a,b] of [[c.width,0],[0,100]]){
   const fade=ctx.createLinearGradient(0,0,a,b)
   for(const f of [0,.06,.94,1])fade.addColorStop(f,f===0||f===1?'transparent':'black')
   ctx.fillStyle=fade;ctx.fillRect(0,0,c.width,100)
  }
  icons[i]=c.toDataURL('image/webp',.91)
 }
 document.querySelectorAll('[data-art]').forEach(img=>img.src=icons[img.dataset.art])
}
if(typeof Image!=='undefined'&&typeof document!=='undefined')decodeRack().catch(()=>{})
export function rackArt(i){
 if(!i)return '<svg aria-hidden="true" viewBox="0 0 62 32"><path fill="currentColor" d="M31 1a4.5 4.5 0 1 0 .1 0M20 13l7-4 8 3 5 6-3 2-6-5-3 6 6 4-1 7h-4l1-5-7-3-5 7-5-1 8-12 2-5-5 3Z"/></svg>'
 return '<img alt="" draggable="false" data-art="'+i+'" '+(icons[i]?'src="'+icons[i]+'"':'')+'>'
}
export function loadoutBar(root,select){
 const row=root.querySelector('.slots'),status=root.querySelector('output')
 const buttons=runPoses.map((name,i)=>{
  const item=ammo[i||2],button=document.createElement('button')
  button.type='button'
  button.title=(i+1)+' · '+(i?name:'Tự do (Rifle)')
  button.setAttribute('aria-label',button.title)
  button.setAttribute('aria-keyshortcuts',String(i+1))
  button.style.setProperty('--accent',i?item.accent:'#ffd1bc')
  button.innerHTML='<kbd>'+(i+1)+'</kbd>'+rackArt(i)+'<span>'+name+'</span>'
  button.onclick=()=>{select(i);button.blur()}
  row.append(button)
  return button
 })
 return (index,element)=>{
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)))
  previewAmmo(element?.id||'normal')
  status.style.color=hues[element?.id||'normal']
  status.textContent=(index?runPoses[index]:'Tự do')+(element?(document.body.classList.contains('practice')?' · '+element.name:''):' · Đạn thường')
 }
}
