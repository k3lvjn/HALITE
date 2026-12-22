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
const inAppBrowser=()=>{
 const ua=navigator.userAgent||''
 return /Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|musical_ly|BytedanceWebview|TikTok|Line\/|Telegram/i.test(ua)
}
const detectOS=()=>{
 const ua=navigator.userAgent||''
 if(/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))return 'ios'
 if(/Android/i.test(ua))return 'android'
 return ''
}
const gameUrl=()=>{try{return new URL('./',location.href).href}catch{return location.href}}
function setupGuide(el){
 if(!el)return
 const os=detectOS()||'ios',inApp=inAppBrowser(),standalone=installed(),url=gameUrl()
 const selectOS=kind=>{
  el.dataset.os=kind
  el.querySelectorAll('.osTab').forEach(tab=>{
   const on=tab.dataset.tabOs===kind
   tab.setAttribute('aria-selected',String(on))
   tab.classList.toggle('active',on)
  })
 }
 selectOS(el.dataset.userOs||os)
 el.querySelectorAll('.osTab').forEach(tab=>{
  if(tab.dataset.bound)return
  tab.dataset.bound='1'
  tab.onclick=()=>{el.dataset.userOs=tab.dataset.tabOs;selectOS(tab.dataset.tabOs)}
 })
 const warn=el.querySelector('.inAppWarn')
 if(warn)warn.hidden=!inApp||standalone
 const guide=el.querySelector('.rotateGuide')
 if(guide)guide.hidden=el.id==='rotateHint'&&standalone
 const tip=el.querySelector('.installedTip')
 if(tip)tip.hidden=!standalone
 const label=el.querySelector('.copyUrl')
 if(label)label.textContent=url.replace(/^https?:\/\//,'')
 const copyBtn=el.querySelector('.copyLink')
 if(copyBtn&&!copyBtn.dataset.bound){
  copyBtn.dataset.bound='1'
  const textEl=copyBtn.querySelector('span')||copyBtn
  let timer
  copyBtn.onclick=async()=>{
   let ok=false
   try{await navigator.clipboard.writeText(url);ok=true}catch{}
   if(!ok){
    try{
     const ta=document.createElement('textarea')
     ta.value=url;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;left:-9999px;opacity:0'
     document.body.appendChild(ta);ta.select();ta.setSelectionRange(0,url.length)
     ok=document.execCommand('copy');ta.remove()
    }catch{}
   }
   textEl.textContent=ok?'Đã chép ✓':'Chọn link'
   copyBtn.classList.toggle('copied',ok)
   clearTimeout(timer)
   timer=setTimeout(()=>{textEl.textContent='Sao chép';copyBtn.classList.remove('copied')},2200)
   if(!ok&&label){
    const range=document.createRange();range.selectNodeContents(label)
    const sel=getSelection();sel?.removeAllRanges();sel?.addRange(range)
   }
  }
 }
}
export function displayControls(resize,pause){
 const btn=document.getElementById('expand'),help=document.getElementById('screenHelp')
 let frame=0,nativeFull=null
 setupGuide(help)
 if(mobile){
  const hint=document.getElementById('rotateHint'),loader=document.getElementById('loadScene')
  const portrait=matchMedia('(orientation: portrait)')
  setupGuide(hint)
  const ready=new MutationObserver(()=>{
   if(!loader.hidden)return
   ready.disconnect()
   if(portrait.matches&&document.getElementById('home').getClientRects().length){setupGuide(hint);hint.showModal()}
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
