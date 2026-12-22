// Hệ thống âm thanh trung tâm cho HALITE: nhạc nền crossfade mượt + 24 SFX Web Audio chống rè.
const STORAGE_KEY='haliteAudio'
const SFX_NAMES=[
 'gun_pistol','gun_rifle','gun_smg','gun_shotgun','gun_sniper','gun_lmg',
 'hit','crit','kill','hurt','boss_rage','dash','pulse','pickup','collect',
 'levelup','win','lose','scrap',
 'skill_shield','skill_stasis','skill_overclock','skill_surge','skill_vortex'
]
const GUN_MAP=[null,'gun_pistol','gun_rifle','gun_smg','gun_shotgun','gun_sniper','gun_lmg']
const TRACKS={
 menu:'./assets/audio/menu.mp3',
 battle:'./assets/audio/battle.mp3',
 boss:'./assets/audio/boss.mp3'
}
// One short memory per sound family. Continuous fire settles behind the score.
const THROTTLE={hit:110,crit:155,kill:175,collect:160,pickup:160,scrap:140,hurt:240,
 gun_smg:78,gun_pistol:90,gun_rifle:85,gun_lmg:95,gun_shotgun:145,gun_sniper:180}
const repeats=new Map()
function repetitionGain(name,now){
 const family=name.startsWith('gun_')?'gun':name==='hit'||name==='crit'?'impact':name
 const floor={gun:.55,impact:.45,kill:.4,collect:.32,pickup:.58,scrap:.5}[family]
 if(!floor)return 1
 let r=repeats.get(family)
 if(!r){r={last:now,pressure:0};repeats.set(family,r)}
 const pressure=r.pressure*Math.exp((r.last-now)/380)
 r.last=now;r.pressure=Math.min(5,pressure+1)
 return floor+(1-floor)*Math.exp(-pressure*.58)
}
const sfxGain=()=>state.muted?0:state.sfx*.46
const state={muted:false,music:.42,sfx:.75}
try{
 const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}')
 if(typeof saved.muted==='boolean')state.muted=saved.muted
 if(Number.isFinite(saved.music))state.music=Math.max(0,Math.min(1,saved.music))
 if(Number.isFinite(saved.sfx))state.sfx=Math.max(0,Math.min(1,saved.sfx))
}catch{}

function persist(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state))}catch{}}

let ctx=null,sfxBus=null,comp=null,sfxLoaded=false,unlocked=false
const buffers=new Map(),lastPlay=new Map()
const players=new Map(),fades=new Map()
let activeTrack=null,desiredTrack=null,fadeTimer=0

function ensureCtx(){
 if(ctx)return ctx
 const AC=typeof AudioContext!=='undefined'?AudioContext:typeof webkitAudioContext!=='undefined'?webkitAudioContext:null
 if(!AC)return null
 ctx=new AC()
 comp=ctx.createDynamicsCompressor()
 comp.threshold.value=-14;comp.knee.value=12;comp.ratio.value=4
 comp.attack.value=.005;comp.release.value=.14
 sfxBus=ctx.createGain()
 sfxBus.gain.value=sfxGain()
 sfxBus.connect(comp);comp.connect(ctx.destination)
 return ctx
}

function loadSFX(){
 if(sfxLoaded||typeof fetch==='undefined')return
 const c=ensureCtx();if(!c)return
 sfxLoaded=true
 for(const name of SFX_NAMES){
  fetch('./assets/audio/sfx/'+name+(name==='pulse'?'.mp3?v=10':'.mp3?v=8'))
   .then(r=>r.ok?r.arrayBuffer():null)
   .then(buf=>buf?c.decodeAudioData(buf):null)
   .then(audio=>{if(audio)buffers.set(name,audio)})
   .catch(()=>{})
 }
}

function ensurePlayer(key){
 if(players.has(key))return players.get(key)
 if(typeof Audio==='undefined'||!TRACKS[key])return null
 const el=new Audio(TRACKS[key])
 el.loop=true;el.preload='auto';el.volume=0
 players.set(key,el);fades.set(key,0)
 return el
}

function startFadeLoop(){
 if(fadeTimer)return
 let prev=performance.now()
 const step=now=>{
  const dt=Math.min(.1,(now-prev)*.001);prev=now
  let moving=false
  const cap=state.muted?0:state.music
  for(const [key,el] of players){
   const target=key===activeTrack?cap:0
   const cur=fades.get(key)||0
   const speed=target>cur?.65:.75
   const next=Math.abs(target-cur)<.006?target:cur+Math.sign(target-cur)*Math.min(Math.abs(target-cur),dt*speed)
   fades.set(key,next)
   el.volume=Math.max(0,Math.min(1,next))
   if(next>0&&el.paused&&unlocked){el.play().catch(()=>{})}
   else if(next===0&&target===0&&!el.paused){el.pause()}
   if(next!==target)moving=true
  }
  fadeTimer=moving?requestAnimationFrame(step):0
 }
 fadeTimer=requestAnimationFrame(step)
}

export function audioUnlock(){
 try{
  unlocked=true
  const c=ensureCtx()
  if(c&&c.state==='suspended')c.resume().catch(()=>{})
  loadSFX()
  if(desiredTrack){
   activeTrack=desiredTrack
   const el=ensurePlayer(activeTrack)
   if(el&&el.paused&&!state.muted&&state.music>0)el.play().catch(()=>{})
   startFadeLoop()
  }
 }catch{}
}

export function setMusicTrack(key){
 if(!TRACKS[key]&&key!==null)return
 desiredTrack=key
 if(!unlocked)return
 if(activeTrack===key){
  const el=key?ensurePlayer(key):null
  if(el&&el.paused&&!state.muted&&state.music>0){el.play().catch(()=>{});startFadeLoop()}
  return
 }
 activeTrack=key
 if(key)ensurePlayer(key)
 startFadeLoop()
}

export function applyAudioVolumes(){
 if(sfxBus)sfxBus.gain.value=sfxGain()
 startFadeLoop()
}

export function setAudioPrefs(patch){
 if(typeof patch.muted==='boolean')state.muted=patch.muted
 if(Number.isFinite(patch.music))state.music=Math.max(0,Math.min(1,patch.music))
 if(Number.isFinite(patch.sfx))state.sfx=Math.max(0,Math.min(1,patch.sfx))
 persist();applyAudioVolumes()
 return {...state}
}

export function getAudioPrefs(){return {...state}}
export function isMuted(){return state.muted}
export function toggleMute(){
 audioUnlock()
 setAudioPrefs({muted:!state.muted})
 if(!state.muted)playSFX('collect',{volume:.55})
 return state.muted
}

export function playSFX(name,{volume=1,rate=1,jitter=0}={}){
 if(state.muted||state.sfx<=.001||!sfxBus||!ctx||ctx.state!=='running')return false
 const buf=buffers.get(name)
 if(!buf)return false
 const now=performance.now(),minGap=THROTTLE[name]||0
 // A throttled sample was handled. Returning false here makes callers
 // synthesize a replacement oscillator for every suppressed hit.
 if(minGap&&now-(lastPlay.get(name)??-Infinity)<minGap)return true
 lastPlay.set(name,now)
 const src=ctx.createBufferSource(),g=ctx.createGain()
 src.buffer=buf
 src.playbackRate.value=jitter?rate*(1+(Math.random()*2-1)*jitter):rate
 g.gain.value=Math.max(0,Math.min(1.5,volume))*repetitionGain(name,now)
 src.connect(g);g.connect(sfxBus)
 src.start()
 return true
}

export function playGunSFX(gunId){
 const name=GUN_MAP[gunId]
 if(!name)return false
 const vol=gunId===3?.46:gunId===4?.82:gunId===5?.85:gunId===6?.60:.64
 return playSFX(name,{volume:vol,jitter:.025})
}

export function getAudioContext(){return ensureCtx()}
export function getSFXBus(){return sfxBus}
export function getMusicDebug(){
 return {desiredTrack,activeTrack,unlocked,muted:state.muted,music:state.music,sfx:state.sfx,loadedSFX:buffers.size,
  tracks:[...players].map(([k,el])=>({key:k,paused:el.paused,vol:+el.volume.toFixed(2),time:+el.currentTime.toFixed(1),ready:el.readyState}))}
}
