import {mobile} from './mobile.js'
const root=document.documentElement
const active=()=>document.fullscreenElement||document.webkitFullscreenElement
const installed=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches
const request=root.requestFullscreen||root.webkitRequestFullscreen
const supported=()=>!!request&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true)
let optedOut=false
export function fillScreen(){
 if(!mobile||active()||installed()||optedOut||!supported())return
 enter().catch(()=>{})
}
async function enter(){
 if(document.fullscreenEnabled&&root.requestFullscreen){
  await root.requestFullscreen({navigationUI:'hide'})
 }else await request.call(root)
}
export function displayControls(resize,pause){
 const btn=document.getElementById('expand'),help=document.getElementById('screenHelp')
 let frame=0,nativeFull=null
 if(mobile){
  const hint=document.getElementById('rotateHint'),loader=document.getElementById('loadScene')
  const portrait=matchMedia('(orientation: portrait)')
  const ready=new MutationObserver(()=>{
   if(!loader.hidden)return
   ready.disconnect()
   if(portrait.matches&&document.getElementById('home').getClientRects().length)hint.showModal()
  })
  ready.observe(loader,{attributes:true,attributeFilter:['hidden']})
  portrait.addEventListener('change',()=>{if(hint.open&&!portrait.matches)hint.close()})
 }
 function fit(){
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(()=>{
   const v=window.visualViewport
   const w=Math.round(v?.width||innerWidth),h=Math.round(v?.height||innerHeight)
   if(!w||!h)return
   if(mobile){
    root.style.setProperty('--vw',w+'px')
    root.style.setProperty('--vh',h+'px')
   }
   resize()
  })
 }
 function sync(){
  if(nativeFull!==null){
   btn.hidden=false
   btn.querySelector('use').setAttribute('href',nativeFull?'#min':'#max')
   btn.title=(nativeFull?'Thoát toàn màn hình':'Toàn màn hình')+' (F11)'
   btn.setAttribute('aria-label',btn.title)
   fit();return
  }
  btn.hidden=!active()&&(installed()||(!mobile&&!supported()))
  btn.querySelector('use').setAttribute('href',active()?'#min':'#max')
  btn.setAttribute('aria-label',active()?'Thoát toàn màn hình':'Toàn màn hình')
  fit()
 }
 function instructions(){
  pause()
  if(!help.open)help.showModal()
 }
 window.haliteScreen=enabled=>{nativeFull=enabled;sync()}
 addEventListener('keydown',e=>{
  if(nativeFull===null||e.code!=='F11')return
  e.preventDefault()
  if(!e.repeat)window.ipc.postMessage('screenToggle')
 })
 btn.onclick=async()=>{
  if(nativeFull!==null){window.ipc.postMessage('screenToggle');return}
  if(active()){
   optedOut=true
   await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
  }else if(supported()){
   optedOut=false
   try{await enter()}catch{instructions()}
  }else instructions()
 }
 for(const key of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(key,sync)
 for(const key of ['resize','pageshow','orientationchange'])addEventListener(key,fit)
 window.visualViewport?.addEventListener('resize',fit)
 if(mobile){
  // WebKit can publish its final viewport after the rotation animation.
  let settle
  const refit=()=>{clearTimeout(settle);settle=setTimeout(fit,360)}
  for(const key of ['orientationchange','pageshow','resize'])addEventListener(key,refit)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)fit()})
 }
 window.screen?.orientation?.addEventListener?.('change',fit)
 sync()
}
