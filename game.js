import {installLessons} from './lessons.js'
import {clearPages,pageList} from './touchPages.js'
import {frameGate,fpsCap} from './frameGate.js'
import {boot,ground,crowdMode,preview} from './browser.js'
import {audioUnlock,setMusicTrack,getAudioPrefs,setAudioPrefs,getMusicDebug} from './audio.js'
import {bakeEnemyFX} from './enemyFX.js'
import {preparePulse} from './inkPulse.js'
import {save as profileSave} from './saveSlots.js'
import {rooms,lastStage,unlocked,worldOf,roomOf,firstRoom,stageLabel,completeRoom} from './survivalMaps.js'
import {openArmory} from './armory.js'
import {fusionTotal,materialCount,stash,chooseGun,picked} from './loot.js'
import {openPassives} from './passiveView.js'
import {techStatus} from './buildCombat.js'
import {paired,weaponOf} from './builds.js'
import {constellation} from './passives.js'
import {report,evolved,runeNames} from './progression.js'
import {bank,roomGear,grades,unifyWeapons} from './forge.js'
import {lobby,chapters,weaponInfo,rack} from './lobby.js'
import {wallet,equipped} from './workshop.js'
import {bossDuration,bossSecondsLeft} from './threats.js'
import {bossNames} from './variants.js'
import {skillArt} from './skillArt.js'
import {labPanel} from './practice.js'
import {cards,summary,elementInfo,hues,elements} from './skills.js'
import {loadShots,bakeShots} from './projectiles.js'
import {enableNativeShots} from './shotFX.js'
import {bakeVAT} from './vat.js'
import {displayControls,fillScreen} from './display.js?v=20261222c'
import {mobile,compact,governor,combatSteps,pixelRatio,layerScales,profiles,selectPreset,preset} from './mobile.js'
import {battleHud} from './battleHud.js'
let adaptive=governor()
document.body.classList.toggle('mobile',mobile)
if(mobile){
 const get=id=>document.getElementById(id)
 get('journey').hidden=get('herbarium').hidden=get('herbarium').disabled=true
 get('webModes').append(get('showcase'))
 get('webModes').before(get('best'))
}
import {heroes,heroById,heroUnlocked,availableHero,survivalCleared,newlyUnlockedHeroes} from './heroes.js'
import {heroCard,setHeroButton,updateHeroButton} from './heroUI.js'
import {manny} from './manny.js'
import {loadoutBar} from './loadoutBar.js'
import {ammo} from './ammo.js'
import {autoCombat} from './autoCombat.js'
import {controls} from './controls.js'
import {selectRunPose,runPoses} from './runPoses.js'
import {gallery} from './gallery.js'
import {load,data,chooseHero,stageMaps} from './models.js'
import {gpu} from './gl.js'
import {play} from './combat.js'
import {rise,slope,installIsland} from './arena.js'
import {feedback,audioOn,mute} from './feedback.js'
const $=id=>document.getElementById(id),pad=n=>String(n).padStart(6,'0')
let el=$('world'),view,game,phase='home',best=0,previous=0,frame=0
const exhibit=gallery(()=>{
 if(['#models','#boss','#dragon','#worm'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search)
 screen('home')
})
$('showcase').onclick=e=>{if(e.isTrusted)fillScreen();screen('gallery');exhibit.show(view,cam)}
const fx=feedback($('fx')),keys=controls(),cam={},sticks={},mouse={x:innerWidth*.7,y:innerHeight*.4,down:false,touch:mobile}
let practiceRate=1,displayZoom=1,fps=0,zoom=1,focusX=0,focusZ=0,drag=null,slow=0,noticeUntil=0,saveZoom=1,photoBack='playing'
const lighting=['Hoàng hôn','Ban ngày','Chạng vạng']
import {cameraRig} from './camera.js'
const track=cameraRig()
const tones=['Gốc','Dịu','Rất dịu']
let assist
const sceneryModes=['Tắt','Nhẹ','Vừa','Mạnh']
const settings={showFps:!mobile,autoDefaults:1,autoFire:true,autoPulse:true,light:0,shake:false,soft:true,tone:1,focus:true,calm:true,scenery:2}
try{
 const old=JSON.parse(profileSave.getItem('haliteLook')||'{}')
 if(typeof old.showFps==='boolean')settings.showFps=old.showFps
 // Older builds saved both switches as false even if they were never touched.
 // Apply the new defaults once per profile, then remember each manual choice.
 if(old.autoDefaults===settings.autoDefaults){
  settings.autoFire=old.autoFire!==false
  settings.autoPulse=old.autoPulse!==false
 }
 if([0,1,2].includes(old.tone))settings.tone=old.tone
 if(Number.isInteger(old.scenery)&&sceneryModes[old.scenery])settings.scenery=old.scenery
 if(typeof old.focus==='boolean')settings.focus=old.focus
 if(typeof old.calm==='boolean')settings.calm=old.calm
 if(lighting[old.light])settings.light=Number(old.light)
 if(typeof old.soft==='boolean'){
  settings.soft=old.soft
  settings.shake=old.shake===true&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 }

}catch{}
function styleScene(){
 if(mobile){
  cam.autoFire=settings.autoFire
  $('actions').classList.toggle('autoAim',settings.autoFire)
 }
 $('fpsCounter').hidden=!settings.showFps
 document.body.dataset.lit=settings.light
 document.body.dataset.tone=settings.tone
 $('light').querySelector('span').textContent=lighting[settings.light]
 cam.light=settings.light;cam.shake=settings.shake;cam.calm=settings.calm
 try{profileSave.setItem('haliteLook',JSON.stringify(settings))}catch{}
}
styleScene()
const compactHud=mobile?battleHud($,settings,styleScene):null
const automations={autoFire:'Tự bắn',autoPulse:'Tự xung kích'}
function showAutomation(key){
 const btn=$(key)
 btn.setAttribute('aria-pressed',String(settings[key]))
 btn.querySelector('b').textContent=settings[key]?'Bật':'Tắt'
}
function toggleAutomation(key){
 settings[key]=!settings[key]
 showAutomation(key)
 styleScene()
 if(phase==='pause')pauseMenu()
 else toast(automations[key]+' · '+(settings[key]?'Bật':'Tắt'))
}
for(const key in automations){
 showAutomation(key)
 $(key).onclick=()=>{if(phase==='playing')toggleAutomation(key);$(key).blur()}
}
function toast(str){
 $('notice').textContent=str;noticeUntil=game.time+1.35
}
function cycleLight(){
 settings.light=(settings.light+1)%3;styleScene()
 if(phase==='playing')toast(lighting[settings.light])
 else if(phase==='pause')pauseMenu()
 else if(phase==='photo')requestPhoto()
}
const photoFrame=frameGate()
let photoPending=0
function previewPhoto(t){
 if(phase!=='photo'){photoPending=0;return}
 if(!photoFrame(t)){photoPending=requestAnimationFrame(previewPhoto);return}
 photoPending=0;render(0)
}
function requestPhoto(){if(!photoPending)photoPending=requestAnimationFrame(previewPhoto)}
function changeZoom(f){
 zoom=Math.min(phase==='photo'?3.6:game.practice?3.25:1.43,Math.max(!mobile&&game.campaign ? .68 : .8,zoom*f))
 if(phase==='photo')requestPhoto()
}
function photo(){
 if(phase==='photo'){
  drag=null;zoom=saveZoom;focusX=focusZ=0
  if(photoBack==='pause'){pauseMenu();render(0)}else screen('playing')
  if(view.path==='Tương thích')resize()
 }else if(phase==='playing'||phase==='pause'){
  photoBack=phase;saveZoom=zoom;zoom=Math.max(zoom,1.23)
  screen('photo');if(view.path==='Tương thích')resize();else render(0)
 }
}
$('more').onclick=()=>changeZoom(1.25);$('less').onclick=()=>changeZoom(.8)
$('leave').onclick=$('photoBtn').onclick=photo
$('light').onclick=cycleLight
$('capture').onclick=()=>{
 render(0)
 window.ipc.postMessage('photo')
}
window.savePhoto=async src=>{
 const background=new Image()
 background.src=src
 await background.decode()
 const c=document.createElement('canvas'),f=$('fx')
 c.width=f.width;c.height=f.height
 const ctx=c.getContext('2d')
 ctx.drawImage(background,0,0,c.width,c.height)
 drawFog(cam,ctx)
 if(mobile)view.render(game,cam)
 ctx.filter=getComputedStyle(el).filter;ctx.drawImage(el,0,0,c.width,c.height)
 ctx.filter='none';ctx.drawImage(f,0,0)
 window.ipc.postMessage(c.toDataURL('image/png'))
}
addEventListener('wheel',e=>{
 if(phase==='playing'||phase==='photo'){
  e.preventDefault();changeZoom(Math.exp(-Math.max(-125,Math.min(125,e.deltaY))*.0013))
 }
},{passive:false})
addEventListener('pointerdown',e=>{
 if(phase==='photo'&&e.target===el){
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,fx:focusX,fz:focusZ}
  el.setPointerCapture(e.pointerId)
 }
})
addEventListener('pointermove',e=>{
 if(phase==='photo'&&drag&&drag.id===e.pointerId){
  focusX=drag.fx-(e.clientX-drag.x)/cam.k
  focusZ=drag.fz-(e.clientY-drag.y)/(cam.k*slope)
  requestPhoto()
 }
})
addEventListener('pointerup',()=>drag=null);addEventListener('pointercancel',()=>drag=null)
const actions=[...document.querySelectorAll('[data-skill]')]
for(const btn of actions){
 const k=btn.dataset.skill
 if(k!=='heroSkill')btn.querySelector('svg').outerHTML=skillArt({id:k==='pulse'?'nova':'dash'})
}
let currentHeroId='main',refreshHeroes=()=>{}
function paintHeroButton(spec){
 setHeroButton($('heroSkillBtn'),spec)
}
try{best=Number(profileSave.getItem('haliteScore'))||0}catch{}
$('record').textContent=pad(best)
for(let i=0;i<40;i++){
 const p=document.createElement('i')
 p.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*105+'%;animation-delay:-'+Math.random()*12+'s;animation-duration:'+(6+Math.random()*7)+'s'
 $('dust').appendChild(p)
}
function placeSticks(){
 const {w,h}=cam,wide=w>h
 const style=getComputedStyle(document.body)
 const inset=k=>parseFloat(style.getPropertyValue('--safe-'+k))||0
 const gap=game?.practice?(wide?91:155):(wide?70:84)
 const side=wide?72:66
 const bottom=inset('bottom')+gap,right=inset('right')+side
 cam.pads={move:inset('left')+side,aim:w-right,y:h-bottom}
 const actions=$('actions')
 actions.style.right=right+'px'
 actions.style.bottom=bottom+'px'
}
function sizeEffects(){
 const {w,h,d,clean}=cam
 const scales=layerScales(d,w,h,adaptive.level,mobile&&!clean)
 Object.assign(cam,scales)
 const fxCanvas=$('fx'),W=Math.round(w*scales.fxD),H=Math.round(h*scales.fxD)
 if(fxCanvas.width!==W||fxCanvas.height!==H){fxCanvas.width=W;fxCanvas.height=H}
}
function resize(){
 const w=mobile?document.body.clientWidth:innerWidth,h=mobile?document.body.clientHeight:innerHeight
 if(!w||!h)return
 if(mobile&&(cam.w!==w||cam.h!==h)){delete sticks.move;delete sticks.aim}
 const cpu=view?.path==='Tương thích'
 const d=pixelRatio(w,h,devicePixelRatio||1,cpu,adaptive.level)
 Object.assign(cam,{w,h,d,k:Math.min(w/12.8,h/13.65)})
 if(mobile)placeSticks()
 sizeEffects();view?.resize(w,h,d)
 if(!view)return
 if(phase==='gallery')exhibit.draw()
 else if(game&&phase!=='home'&&phase!=='playing')render(0)
}
function fallback(){
 window.ipc.postMessage('failure:WebGL 2')
 throw Error('WebGL 2 unavailable')
}
function render(dt){
 const rescale=cam.load!==adaptive.level||cam.clean!==(phase==='photo')
 cam.load=adaptive.level
 cam.cpu=view.path==='Tương thích'
 cam.clean=phase==='photo'
 if(rescale)sizeEffects()
 cam.focus=settings.focus&&!cam.clean
 cam.scenery=cam.clean?0:settings.scenery/3
 track(cam,game.hero,dt,settings.soft,focusX,focusZ)
 const target=zoom
 if(cam.clean||!dt)displayZoom=target
 else displayZoom+=(target-displayZoom)*(1-Math.exp(-dt*11))
 cam.k=(mobile?Math.min(cam.w/10.6,cam.h/11.8):Math.min(cam.w/12.8,cam.h/13.65))*displayZoom
 if(game.time>=noticeUntil&&$('notice').firstChild)$('notice').textContent=''
 $('damage').style.opacity=fx.update(dt,cam,game)
 const motion=game.hero.motion
 cam.rushing=mobile&&!cam.clean&&!game.practice&&motion.dashSerial>0&&motion.dashAge<.68
 cam.leadX=cam.rushing&&motion.inDash?motion.dashX:0
 cam.leadZ=cam.rushing&&motion.inDash?motion.dashZ:0
 cam.rocks=[]
 drawFog(cam)
 ground(cam)
 if(!cam.clean)game.viewRadius=Math.hypot(cam.w,cam.h/slope)/(2*cam.k)
 try{view.render(game,cam)}catch(error){
  console.warn('Switching renderer',error);if(view.path==='WebGPU')legacy();else fallback();view.render(game,cam)
 }
 fx.draw(game,cam,mouse,sticks)
 if(!mobile||!dt||!cam.lastHud||game.time<cam.lastHud||game.time-cam.lastHud>=.065){hud();cam.lastHud=game.time}
}
const runBar=document.querySelector('.stats .stamina'),trainingBar=document.querySelector('#wave .stamina')
function hud(){
 const hero=game.hero,boss=game.ring?.boss||game.enemies.find(e=>e.type==='boss')
 function put(id,str){if($(id).textContent!==String(str))$(id).textContent=str}
 syncMusic()
 put('hp',hero.hp);put('maxHp',hero.max);$('health').style.width=100*hero.hp/hero.max+'%';put('score',pad(game.score))
 const gauge=game.practice?trainingBar:runBar
 gauge.firstElementChild.style.willChange='transform'
 const energy=Math.ceil(game.stamina)
 if(gauge.getAttribute('aria-valuenow')!==String(energy)){
  gauge.setAttribute('aria-valuenow',energy)
  gauge.firstElementChild.style.transform='scaleX('+energy/100+')'
 }
 gauge.classList.toggle('tired',game.tired)
 put('buildStatus',game.build?(paired(game)?'◆ ':'')+techStatus(game):'')
 put('stanceBuff',hero.motion.shotStance==='walk'?'Đi bộ · +15% tỷ lệ chí mạng':hero.motion.shotStance==='crouch'?'Ngồi · +30% sát thương chí mạng':'')
 $('rays').hidden=!(game.lab||game.endless)
 if(game.lab||game.endless)put('rays','✦ '+(game.build?.id==='slug'&&hero.motion.shotStance==='crouch'?1:(weaponOf(game)===4?5:1)+(game.ranks.multi||0))+' TIA')
 $('meter').hidden=!game.lab
 if(game.lab){
  const m=game.lab
  put('dps',m.dps.toFixed(1))
  put('lastHit',(mobile?'Trúng ':'Gần nhất ')+m.last+' · Max '+m.peak)
  put('totalHit','Tổng '+m.total+' · '+m.hits+' hit')
 }
 $('energy').hidden=!game.endless
 if(game.endless){
  put('progress',mobile?'Cấp '+game.level+(game.level>=60?' · Q '+(game.ultimateAt>game.time?Math.ceil(game.ultimateAt-game.time)+'s':'✓'):''):'CẤP '+game.level+'　◆ '+game.energy+'/'+game.goal+(game.level>=60?' · Q '+(game.ultimateAt>game.time?Math.ceil(game.ultimateAt-game.time)+'s':game.level>=80?'Thức tỉnh':'Tuyệt kỹ'):''))
  $('charge').style.width=Math.min(100,game.energy/game.goal*100)+'%'
 }
 $('soulScore').hidden=!game.endless
 if(game.endless)put('soulScore',crowdMode?game.enemies.length+' / 1.000 QUÁI':'◆ '+game.souls+(vault.warning?' · Chưa lưu':''))
 const elapsed=game.siteGoal?clock(game.elapsed):''
 const timer=!game.endless?'':game.elapsed>=game.limit?'ĐỦ 10 PHÚT':clock(Math.ceil(game.limit-game.elapsed))
 if(chapter)put('round','MÀN '+chapter+'/9 · '+(game.gate?'VÀO CỔNG':elapsed||timer))
 else put('round',game.endless?(game.campaign.step?'M'+worldOf(step)+'-'+roomOf(step):'M'+game.campaign.stage)+' · '+(game.gate?'∞ '+clock(game.elapsed):elapsed||timer):game.horde?'BIỂN QUÁI '+game.wave+'/3':game.practice?hero.motion.label.toUpperCase():'ĐỢT 0'+game.wave+' / 03')
 const minimum=boss?bossSecondsLeft(boss,game.time):0
 const bossInfo=boss?'BOSS '+Math.ceil(100*boss.hp/boss.max)+'%'+(minimum?' · ≥ '+clock(minimum):''):''
 if(mobile&&game.endless)put('left',boss?bossInfo:game.gate?'Cổng mở':'Đợt '+game.wave)
 else put('left',game.gate?'CỔNG ĐÃ MỞ · QUÁI CẤP '+game.wave:boss?bossInfo:game.surge?'ĐỢT '+game.wave+' · '+game.enemies.length+' QUÁI · '+game.kills+' HẠ':game.endless?'QUÁI CẤP '+game.wave+' · '+game.kills+' HẠ'+(game.bosses?' · B'+game.bosses:''):game.horde?game.enemies.length+' ĐANG SỐNG':game.practice?'SÂN TẬP　·　'+hero.motion.speed.toFixed(1)+' m/s':(game.pending+game.enemies.length)+' MỤC TIÊU')
 $('boss').hidden=!boss;if(boss)$('boss').firstElementChild.style.width=100*boss.hp/boss.max+'%'
 $('runeTracker').hidden=!game.quest
 if(game.quest){
  const q=game.quest
  put('runeFound',mobile?'Tìm '+q.discovered+'/'+game.siteGoal:'Đã tìm '+q.discovered+'/'+game.siteGoal+' Rune')
  put('runeCharged',mobile?(q.cleared===game.siteGoal?'Cổng mở':'Kích hoạt '+q.cleared):q.cleared===game.siteGoal?'Hoàn thành '+q.cleared+'/'+game.siteGoal+' · Cổng mở':'Nhiệm vụ '+q.cleared+'/'+game.siteGoal)
  $('runeNews').hidden=!q.noticeEnd||game.time>=q.noticeEnd
 }
 $('hint').hidden=mouse.touch||(!game.practice&&game.time>6)||cam.w<820
 compactHud?.update(game,put)
 put('banner',game.endless?'':!game.practice&&game.elapsed<1.48?['','Đợt 01','Đợt 02','Đợt cuối'][game.wave]:'')
 $('banner').style.opacity=Math.min(1,(1.48-game.elapsed)*2.6)
 for(const btn of actions){
  const key=btn.dataset.skill
  if(key==='heroSkill'){
   updateHeroButton(btn,game)
   continue
  }
  const stock=key==='dash'&&game.ranks?.dash
  const n=game[key],label=n>0&&!(stock&&game.dashStock)?n.toFixed(1):''
  if(stock){if(btn.dataset.stock!==String(game.dashStock))btn.dataset.stock=game.dashStock}
  else delete btn.dataset.stock
  if(btn.lastElementChild.textContent!==label)btn.lastElementChild.textContent=label
 }
}
function reset(){
 game?.cancelActions?.()
 keys.clear();mouse.aim=mouse.look=false;mouse.down=false;mouse.click=false;delete sticks.move;delete sticks.aim
}
// In-run menus pause the simulation, not the score.
const matchScreens=new Set(['playing','pause','photo','level','element','upgrade','lab'])
function syncMusic(){
 if(!matchScreens.has(phase)){setMusicTrack('menu');return}
 const boss=game?.ring?.boss||game?.enemies?.some(e=>e.type==='boss'&&e.hp>0)
 setMusicTrack(boss?'boss':'battle')
}
function screen(mode){
 if(mode==='home'&&game?.campaign){vault.flush();window.ipc.postMessage('runesOff')}
 if(mode==='home'){refreshHeroes();if(['#survival'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search)}
 $('graphicsBtn').hidden=mode!=='home'
 compactHud?.screen(mode==='playing')
 document.body.dataset.screen=mode
 document.body.classList.toggle('choosing',['level','element','upgrade'].includes(mode))
 phase=mode;reset();cancelAnimationFrame(frame);syncMusic()
 const inspect=mode==='gallery'
 document.body.classList.toggle('inspect',inspect)
 $('fx').hidden=inspect
 const home=mode==='forge'||mode==='home'||mode==='guide'||mode==='equip'
 $('home').hidden=$('sky').hidden=!home
 const pic=mode==='photo'
 $('tools').hidden=pic||inspect;$('photo').hidden=!pic;$('photoBtn').hidden=mode!=='playing'
 document.body.classList.toggle('shooting',pic)
 $('hud').hidden=home||pic||inspect;$('hold').hidden=mode!=='playing'
 $('modal').hidden=inspect||pic||mode==='playing'||mode==='home'
 document.body.classList.toggle('playing',mode==='playing')
 if(mode==='playing'){
  document.activeElement?.blur();previous=0;frame=requestAnimationFrame(loop)
 }
}
let customExit=null,editorPreview=false,immortal=false,nativeHost=false
let enemyZones=[]
let chapter=0,chosenChapter=1,journeyNames=[],biomeTitles=[],cleared=0
try{cleared=Math.min(9,Math.max(0,parseInt(profileSave.getItem('haliteJourney'),10)||0))}catch{}
function travel(n){
 vault.flush()
 dialog('loading','ĐI CẢNH',n?'Đang tải màn 0'+n:'Đang về menu','')
 window.ipc.postMessage('journey:'+n+':'+opening)
}
function journeyMenu(){
 if(mobile)return
 modeNext='journey'
 dialog('equip','ĐI CẢNH　/　ĐÃ QUA '+cleared+' TRÊN 9','Chọn màn',chapters(journeyNames,cleared))
 $('chapters').querySelectorAll('span').forEach((el,i)=>{el.textContent=el.title=journeyNames[i]})
}
function lootLink(g){
 return '<button class="forgeLink" data-go="armory">Kho vũ khí · Nhặt được '+(g.foundGuns||0)+' súng</button>'
}
function unlockNote(list){
 return list.length?'<br>Mở khóa nhân vật mới: <b>'+list.map(h=>h.name+' ('+h.skill.name+')').join(', ')+'</b>':''
}
function journeyResult(won){
 let warning='',openedHeroes=[]
 if(won){
  const prevJ=cleared,surv=survivalCleared(vault.p)
  cleared=Math.max(cleared,chapter)
  openedHeroes=newlyUnlockedHeroes(prevJ,surv,cleared,surv)
  try{profileSave.setItem('haliteJourney',cleared)}catch{warning='<br>Không lưu được tiến độ.'}
 }
 vault.flush()
 const next=won&&chapter<9?'<button class="primary" data-go="advance">Qua màn 0'+(chapter+1)+'</button>':''
 dialog(won?'win':'lose','ĐI CẢNH　/　MÀN 0'+chapter,won?(chapter===9?'Hoàn thành 9 màn':'Đã qua màn'):'Đã gục ngã',
  '<p>'+clock(game.elapsed)+' · '+game.kills+' quái · ◆ '+game.souls+' linh hồn'+unlockNote(openedHeroes)+warning+'</p>'+lootLink(game)+report(game)+next+'<button class="plain" data-go="retryChapter">Chơi lại màn này</button>'+homeBtn)
}
let homeBtn='<button class="plain" data-go="home">Về màn hình chính</button>'
function dialog(mode,tag,heading,html){
 clearPages()
 screen(mode)
 $('panel').innerHTML='<div class="eyebrow">'+tag+'</div><h2 id="heading">'+heading+'</h2>'+html
 $('panel').parentElement.scrollTop=0
}
function guide(tips=false){
 const rows=mobile?[['Tự chạy','Kéo cần bên trái'],['Ngắm và bắn','Kéo bên phải'],['Tự ngắm','Giữ yên bên phải'],['Đổi súng ở sân tập','Chạm ô súng'],['Trượt thấp','Khom khi chạy'],['Đẩy lùi','Xung'],['Kỹ năng nhân vật','Chiêu']]:[['Di chuyển','W A S D'],['Bật / tắt chạy','Nhấn Shift'],['Lướt né đòn','Space'],['Ngồi / Đứng','Nhấn Ctrl'],['Trượt thấp','C khi chạy'],['Chọn trước trận','1–6'],['Chọn kỹ năng','1–3'],['Đổi súng ở sân tập','1–7'],['Ngắm / Bắn','Chuột phải / trái'],['Xem chậm ở sân tập','V'],['Xung đẩy lùi','E'],['Kỹ năng riêng nhân vật','X'],['Tự bắn','T'],['Tự xung kích','G'],['Tuyệt kỹ từ cấp 60','Q'],['Ánh sáng · Chế độ ảnh','L · F'],['Thu phóng','Con lăn'],['Tạm dừng','Esc'],['Toàn màn hình','F11']]
 if(!mobile)rows.splice(7,0,['Làm mới thẻ kỹ năng','R'])
 const notes=[
  ['Làm mới thẻ','Mỗi trận có 3 lượt dùng chung cho thẻ lên cấp, thưởng Rune và Tinh thông. Nâng Làm mới ở nhánh Mưu lược để có thêm 1 lượt.'],
  ['Rune và cổng','Tự tìm 9 Rune trên mỗi đảo. Mỗi Rune nạp đầy tính một nhiệm vụ. Bước vào Rune để ghi nhận, đứng đủ 15 giây để nạp. Rời đi vẫn giữ tiến độ. Nhặt ngôi sao vàng để chọn kỹ năng. Nạp hết Rune rồi vào cổng hoặc ở lại sinh tồn.'],
  ['Di chuyển','Nhấn Shift để bật hoặc tắt chạy. Đi bộ hồi thể lực và cộng 15% tỷ lệ chí mạng. Ngồi tăng sát thương chí mạng từ 200% lên 230%. Số chí mạng đổi màu theo tỷ lệ. Vàng dưới 25%, cam từ 25%, hồng từ 50%, đỏ từ 75%. Khi cạn, cần hồi 35% để chạy lại. Lướt đúng lúc được hồi 12 thể lực và giảm 0,55 giây hồi lướt.'],
  ['Chiến đấu','Sinh tồn có 5 đợt đầu cách nhau 35–40 giây, sau đó 30 giây. Khi cổng mở, quái mạnh thêm mỗi đợt. Từ cấp 100 cần nhiều XP hơn. Tinh thể cho XP và linh hồn. Sinh tồn thưởng 20% trên 200 linh hồn đầu mỗi trận và 5% trên phần còn lại. Thua vẫn giữ số đã nhặt. Cấp 20 mở nguyên tố đầu, cấp 40 chọn thêm hệ để dung hợp, cấp 60 mở tuyệt kỹ. Boss kháng 35% và tinh anh kháng 25% sát thương của một hệ ngẫu nhiên. Đạn dung hợp chỉ bị giảm một nửa mức kháng nếu trùng một hệ.'],
  ['Điểm kỹ năng','Đứng trong vòng cạnh trụ, cổng hoặc tượng 4 giây với loại nhỏ, 7 giây với loại lớn. Rời vòng sẽ tính lại từ đầu. Khi công trình sáng, vào giữa vòng để nhặt kỹ năng.'],
  ['Vũ khí','Chọn một súng cho cả trận. Mỗi map Sinh tồn rơi một phẩm súng, từ Common ở map 1 đến Eternal ở map 9. Súng rơi tồn tại 70 giây. Đã nhặt thì giữ được cả khi thua. Mở Xưởng để nâng từng khẩu hoặc ghép '+fusionTotal+' khẩu cùng phẩm. Khẩu chính lên 1 bậc, '+materialCount+' khẩu còn lại bị tiêu hao.']
 ]
 if(mobile)notes[2][1]='Kéo cần bên trái để chạy. Chạm Khom để ngồi, tăng sát thương chí mạng từ 200% lên 230%. Lướt đúng lúc hồi 12 thể lực và giảm 0,55 giây hồi lướt.'
 const nav='<div class="lobbyNav"><button data-go="keys" aria-pressed="'+!tips+'">Điều khiển</button><button data-go="tips" aria-pressed="'+tips+'">Cách chơi</button></div>'
 const content=tips?notes.map(([a,b])=>'<div><h3>'+a+'</h3><p>'+b+'</p></div>'):rows.map(([a,b])=>'<div class="keys">'+a+'<kbd>'+b+'</kbd></div>')
 dialog('guide','HALITE','Hướng dẫn',nav+'<div class="manual">'+content.join('')+'</div><button class="primary" data-go="home">Về menu chính</button>')
 if(mobile)pageList(document.querySelector('.manual'))
}
function pause(){if(phase==='playing')pauseMenu()}
function pauseMenu(){
 const rows=[['light','Ánh sáng',lighting[settings.light]],['quality','Đồ họa',preset],['tone','Tương phản nền',tones[settings.tone]],['focus','Tập trung',settings.focus?'Bật':'Tắt'],['soft','Bám camera',settings.soft?'Mượt':'Sát nhân vật'],['shake','Rung camera',settings.shake?'Bật':'Tắt'],['photo','Chế độ ảnh','Mở']]
 rows.splice(4,0,['scenery','Làm dịu cảnh gần nhân vật',sceneryModes[settings.scenery]],['calm','Bắn dịu mắt',settings.calm?'Bật':'Tắt'])
 if(!mobile)rows.push(['showFps','Hiện FPS',settings.showFps?'Bật':'Tắt'])
 const where=game.practice?'Sân tập':chapter?'Đi cảnh · Màn '+chapter:game.campaign?'Sinh tồn · '+stageLabel(step):'Biển quái'
 const info=game.practice?game.hero.motion.label:game.kills+' quái đã hạ　·　'+game.score+' điểm'+(game.campaign?'<br>◆ '+game.souls+' linh hồn　·　'+game.foundGuns+' súng đã nhặt':'')
 const switches='<div class="settings">'+Object.entries(automations).map(([id,name])=>'<button data-go="'+id+'" aria-pressed="'+settings[id]+'">'+name+(mobile?'':' · '+(id==='autoFire'?'T':'G'))+'<b>'+(settings[id]?'Bật':'Tắt')+'</b></button>').join('')+'</div>'
 const status=game.quest?'<p>Rune đã tìm '+game.quest.discovered+'/'+game.siteGoal+'　·　Nhiệm vụ '+game.quest.cleared+'/'+game.siteGoal+'</p>':''
 dialog('pause',where+'　/　'+clock(game.elapsed||game.time),'Tạm dừng','<div class="breakView"><div><h3>Trận hiện tại</h3><p>'+info+'</p>'+status+heroCard(game.heroSpec,game)+switches+summary(game)+'</div><div><h3>Hình ảnh và camera</h3><div class="settings">'+rows.map(([id,name,v])=>'<button data-go="'+id+'">'+name+'<b>'+v+'</b></button>').join('')+'</div></div></div><div class="lobbyFoot">'+homeBtn+'<button class="primary" data-go="resume">Tiếp tục</button></div>')
}
let pendingElement=null
function previewElement(s){
 if(!s||!game.selectingElement)return
 pendingElement=s.id
 for(const b of document.querySelectorAll('.elementGrid button'))b.setAttribute('aria-pressed',String(b.dataset.go==='element-'+s.id))
 $('elementInfo').textContent=s.result?s.result.name+' · '+s.result.desc+' '+elementInfo(s.id):elementInfo(s.id)
 $('bindElement').disabled=false
 $('bindElement').textContent=s.result?'Dung hợp · '+s.result.name:'Chọn '+s.name
}
function rerollSkills(){
 if(phase==='level'&&game.reroll())levelMenu()
}
function levelMenu(){
 const modeLabel=chapter?'ĐI CẢNH · MÀN '+chapter:'SINH TỒN'
 if(game.selectingElement){
  pendingElement=null
  dialog('element',modeLabel+'　/　CẤP '+game.level,game.element?'Dung hợp nguyên tố':'Chọn nguyên tố',cards(game))
  return
 }
 const first=game.choices[0]
 const title=first?.style?runPoses[weaponOf(game)]+' · Chọn lối chơi':game.branching?'Tiến hóa nguyên tố':first?.mastery||first?.special?'Chọn Tinh thông':'Chọn kỹ năng'
 dialog('level',game.rewardSite?'THƯỞNG NHIỆM VỤ · '+game.rewardSite:modeLabel+'　/　CẤP '+game.level,title,cards(game))
 if(first?.style){
  const hint=$('panel').querySelector('.buildHint'),initial=hint.textContent
  for(const [i,button] of $('panel').querySelectorAll('.buildOffer button').entries()){
   const s=game.choices[i]
   button.onfocus=button.onpointerenter=()=>{hint.textContent='Đủ cặp · '+s.bonus}
   button.onblur=button.onpointerleave=()=>{hint.textContent=initial}
  }
 }
}
function events(type,a,n,crit=0){
 if(type==='runeLight'){window.ipc.postMessage('runeLight:'+a+':'+n);return}
 if(type==='weaponDrop'){toast('Rơi súng · '+grades[n.t]+' '+runPoses[n.id]);return}
 if(type==='weaponPickup'){
  if(!editorPreview){stash(vault.p,n);vault.save()}
  toast('Đã nhặt · '+grades[n.t]+' '+runPoses[n.id]+' · '+n.mods.length+' dòng')
  return
 }
 if(type==='clearArena'){window.ipc.postMessage('clearArena:'+JSON.stringify({ids:n,x:a.x}));return}
 if(type==='resetArena'){window.ipc.postMessage('resetArena');return}
 if(game?.crowdTest){
  if(type==='fire')game.crowdTest.fired++
  if(type==='impact')game.crowdTest.hits++
  // Keep the test population stable while bullets still collide.
  if(type==='spawn')a.hp=a.max=100000
 }
 if(type==='runeDiscovered'){
  $('runeNews').textContent='Đã tìm thấy Rune '+runeNames[a.rune].split(' · ')[0]
  game.quest.noticeEnd=game.time+3
  return
 }
 if(type==='portal'){
  const done=game.siteGoal?game.siteGoal+'/'+game.siteGoal+' Rune · ':''
  toast(done+'Cổng đã mở · '+(game.surge&&game.campaign?.step?'Quái mạnh thêm mỗi đợt':'Bước vào để kết thúc'))
  fx.effect('pickup',a,game.gate.color,game.liteFX);return
 }
 if(type==='beacon'){toast('Xuất hiện · '+n);return}
 if(type==='propLight'){window.ipc.postMessage('propLight:'+a+':'+n);return}
 if(type==='shrineLit'){toast('Đã thắp sáng · Nhặt '+n+' ở giữa vòng');fx.effect('pickup',a,a.shrine.color,game.liteFX);return}
 if(type==='found'){toast(n);fx.effect('pickup',a,a.skill?'#ffd478':'#60faff',game.liteFX);return}
 if(type==='opened'){toast('Đã mở vòng đấu');return}
 if(type==='souls'){if(!editorPreview)vault.credit(n);return}
 fx.effect(type,a,n,game?.liteFX,crit)
 if(type==='wave'){slow=0;noticeUntil=0;$('notice').textContent=''}
 if(type==='kill'&&a.type==='boss')slow=.84
 if(type==='promote')toast('Hạ boss '+n+' · Mở vòng · Quái mạnh hơn')
 if(type==='timeLimit')toast('Đã sống đủ 10 phút · Còn '+(game.siteGoal-game.quest.cleared)+' Rune để mở cổng')
 else if(type==='threat')toast(game.surge?'Đợt '+n+' · +'+game.population+' quái'+(game.gateWaves?' · Cổng mở · Máu +'+12*game.gateWaves+'% · Sát thương +'+6*game.gateWaves+'%':''):'Quái cấp '+n+' · Mạnh hơn và nhanh hơn')
 if(type==='spawn'&&a.type==='boss')toast((a.role==='mini'?'Mini Boss':a.role==='final'?'Boss cuối':bossNames[a.variant||'boss'])+(game.gate||a.fromZone?' · Xuất hiện':' · Khóa vòng đấu')+' · Tối thiểu '+bossDuration+' giây giao chiến')
 if(type==='rage')toast(bossNames[a.variant||'boss']+' nổi giận')
 if(type==='level')levelMenu()
 if(type==='upgrade'){
  dialog(type,'HOÀN THÀNH ĐỢT 0'+game.wave,'Chọn nâng cấp','<p>Hồi 32 máu và chọn một nâng cấp cho phần còn lại của trận đấu.</p>'+[['power','Lõi quá tải','Tăng 8 sát thương mỗi phát'],['speed','Gia tốc','Giảm 24% thời gian giữa hai phát'],['armor','Giáp thạch anh','Giảm 34% sát thương phải chịu']].map(([k,h,l])=>'<button class="choice" data-go="'+k+'"><b>'+h+'</b><small>'+l+'</small></button>').join(''))
 }
 if(type==='win'||type==='lose'){
  if(chapter){journeyResult(type==='win');return}
  if(editorPreview){
   dialog(type,'CHƠI THỬ',type==='win'?'Đã qua cổng':'Đã gục ngã','<p>'+clock(game.elapsed)+' · '+game.kills+' quái</p><button class="primary" data-go="retryPreview">Thử lại</button>'+homeBtn)
   return
  }
  if(game.endless){
   const record=game.elapsed>survivalBest
   if(record){survivalBest=game.elapsed;try{profileSave.setItem('haliteSurvival',survivalBest)}catch{}}
   const before=constellation(vault.p).points,prevSurv=survivalCleared(vault.p)
   const won=type==='win',opened=won&&completeRoom(vault.p,step)
   const openedHeroes=won?newlyUnlockedHeroes(cleared,prevSurv,cleared,survivalCleared(vault.p)):[]
   const point=constellation(vault.p).points>before?'<br>+1 điểm cây kỹ năng vĩnh viễn':''
   vault.flush()
   dialog(type,'SINH TỒN　/　'+stageLabel(step),won?(step===lastStage?'Hoàn thành 45 màn':'Đã qua màn'):'Đã gục ngã',
    '<p>'+clock(game.elapsed)+' · Cấp '+game.level+' · '+game.kills+' quái · '+game.score+' điểm<br>Tổng ◆ '+game.souls+' linh hồn'+(game.soulBonus?' (gồm +'+game.soulBonus+' thưởng)':'')+point+(opened?'<br>Đã mở '+stageLabel(step+1):'')+unlockNote(openedHeroes)+'</p>'+lootLink(game)+report(game)+wallet(vault)+
    (won&&step<lastStage?'<button class="primary" data-go="nextMap">'+(roomOf(step)===rooms?'Map tiếp theo':'Màn tiếp theo')+'</button>':'')+'<button class="forgeLink" data-go="smith">Xưởng nâng cấp</button><button class="plain" data-go="start">Chơi lại / Chọn map</button>'+homeBtn)
   return
  }
  const isBest=game.score>best
  if(isBest){best=game.score;$('record').textContent=pad(best);try{profileSave.setItem('haliteScore',best)}catch{}}
  dialog(type,isBest?'KỶ LỤC MỚI':'ĐỢT 0'+game.wave+' / 03',type==='win'?'Chiến thắng':'Đã gục ngã','<p>'+game.kills+' mục tiêu đã hạ　·　'+game.score+' điểm<br>Thời gian sống sót　'+Math.floor(game.time)+' giây</p><button class="primary" data-go="start">Chơi lại</button>'+homeBtn)
 }
}
const displayLoadout=loadoutBar($('loadout'),choosePose)
function choosePose(index){
 if(phase!=='playing'||!game.practice)return
 const changed=index!==(game.hero.motion.runPose||0)
 selectRunPose(game.hero.motion,index)
 if(game.lab&&changed)game.lab.setStyle(null)
 displayLoadout(index,game.fusion||elements.find(s=>game.ranks[s.id]))
 toast(runPoses[index])
}
function showLab(keep=false){
 const first=keep?Number(document.querySelector('.labList')?.dataset.first||0):0
 const scroll=keep?document.querySelector('.labList')?.scrollTop||0:0
 dialog('lab','SÂN TẬP　/　THỬ SÁT THƯƠNG','Chỉnh kỹ năng',labPanel(game))
 if(mobile)pageList(document.querySelector('.labList'),first)
 else document.querySelector('.labList').scrollTop=scroll
}
$('buildLab').onclick=()=>{if(phase==='playing'&&game.lab)showLab()}
function resetLab(){
 game.lab.reset();toast('Đã đặt lại bia và sát thương')
 $('resetLab').blur()
}
$('resetLab').onclick=()=>{if(phase==='playing'&&game.lab)resetLab()}
function changePace(){
 if(phase!=='playing'||!game.practice)return
 practiceRate=practiceRate===1?.5:1
 $('pace').setAttribute('aria-pressed',String(practiceRate<1))
 $('pace').textContent=mobile?(practiceRate===1?'0,5×':'1×'):'V　'+(practiceRate===1?'Xem chậm 0,5×':'Trở về 1×')
 $('pace').blur()
}
$('pace').onclick=changePace
const vault=bank(profileSave)
unifyWeapons(vault.p)
addEventListener('pagehide',()=>vault.flush())
document.addEventListener('visibilitychange',()=>{if(document.hidden)vault.flush()})
let step=unlocked(vault.p),stage=roomOf(step),loadSurvival=false,loadedStep=0
function weapons(forge=false){
 openArmory(vault,opening,id=>{
  opening=id
  if(phase==='equip')equip(modeNext,weaponTab)
  else{
   const balance=$('panel').querySelector('.balance')
   if(balance)balance.textContent='◆ '+vault.p.wallet.toLocaleString('vi')+' linh hồn'
  }
  try{profileSave.setItem('haliteOpening',id)}catch{}
 },forge)
}
let opening=2,modeNext='survival',survivalBest=0
try{survivalBest=Number(profileSave.getItem('haliteSurvival'))||0;opening=Number(profileSave.getItem('haliteOpening'))||2}catch{}
if(!Number.isInteger(opening)||opening<1||!ammo[opening])opening=2
function clock(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')}
let weaponTab=false
function equip(mode,weapons=mode==='journey'){
 modeNext=mode
 weaponTab=weapons
 if(mode==='swarm'){
  const launchBtn='<button class="primary" data-go="launch" id="launch">Vào trận · '+runPoses[opening]+'</button>'
  const html=mobile?'<div class="lobby swarm"><div class="armSpace">'+rack(opening)+'</div><div class="lobbyFoot">'+homeBtn+launchBtn+'</div></div>':rack(opening)+launchBtn+homeBtn
  dialog('equip','BIỂN QUÁI','Chọn súng',html)
  return
 }
 const n=mode==='journey'?chosenChapter:0
 const title=n?'ĐI CẢNH　/　MÀN 0'+n:'SINH TỒN　/　KỶ LỤC '+clock(survivalBest)
 dialog('equip',title,weapons?'Chọn vũ khí':'Chọn bản đồ',lobby(vault,step,opening,weapons,n))
 updateLaunchLabel(opening)
 if($('survivalName')){
  const index=worldOf(step)-1
  $('survivalName').textContent=(biomeTitles[index]||'Đảo')+' · Tự tạo mỗi trận'
  if(nativeHost&&biomeTitles[index]){
   const link=document.createElement('button')
   link.dataset.go='biomeFolder'
   link.textContent='Mở thư mục 9 map ↗'
   $('survivalName').closest('div').querySelector('small').append(link)
  }
 }
 if(n)$('chapterName').textContent=journeyNames[n-1]
}
function updateLaunchLabel(id){
 const w=modeNext!=='swarm'&&picked(vault.p,id)
 $('launch').textContent='Vào trận · '+runPoses[id]+(w?' #'+w.uid:'')
}
function pick(id){
 if(phase!=='equip'||!ammo[id])return
 opening=id
 if($('gearInfo'))$('gearInfo').innerHTML=weaponTab?weaponInfo(vault.p,id,modeNext==='survival'?step:0):runPoses[id]+'　·　'+equipped(vault.p,id)
 for(const b of $('rack')?.children||[])b.setAttribute('aria-pressed',b.dataset.go==='pick-'+id)
 updateLaunchLabel(id)
}
function launch(){
 try{profileSave.setItem('haliteOpening',opening)}catch{}
 if(modeNext==='journey'){travel(chosenChapter);return}
 if(modeNext==='survival'){
  if(step>unlocked(vault.p))return
  stage=roomOf(step)
  if(loadSurvival){
   vault.flush()
   dialog('loading','SINH TỒN','Đang tải '+stageLabel(step),'')
   window.ipc.postMessage('survival:'+step+':'+opening)
   return
  }
 }
 fillScreen();start(false,modeNext==='swarm')
}
function upgrade(id){
 const hadPair=paired(game)
 const binding=game.selectingElement
 const branching=game.branching
 if(!game.choose(id))return
 if(!hadPair&&paired(game))toast('Kết hợp · '+game.build.name+' · '+game.build.bonus)
 if(branching&&evolved(game))toast('Tiến hóa · '+evolved(game))
 if(binding){
  const el=game.fusion||elements.find(s=>s.id===id)
  $('boundElement').innerHTML=skillArt(el)+' '+el.name
  displayLoadout(opening,el)
  $('boundElement').style.color=hues[el.id]
  $('boundElement').hidden=false
 }
 if(!game.choices.length)screen('playing')
}
function start(practice=false,horde=false,trial=null){
 practiceRate=1
 $('boundElement').hidden=true
 $('loadout').setAttribute('aria-label',practice?'Đổi súng':'Trang bị hiện tại')
 $('loadout').querySelector('.slots').hidden=!practice
 displayLoadout(practice?0:opening)
 $('buildLab').textContent=mobile?'Skill':'B · Skill';$('resetLab').textContent=mobile?'Đo lại':'R · Đo lại'
 $('pace').hidden=!practice
 $('pace').setAttribute('aria-pressed','false')
 $('pace').textContent=mobile?'0,5×':'V　Xem chậm 0,5×'
 keys.restart();syncStance()
 document.body.classList.toggle('practice',practice)
 document.body.classList.toggle('campaign',!practice&&!horde)
 if(!mobile&&!practice&&!horde){
  document.querySelector('#loadout .selection').append($('rays'))
  document.querySelector('.stats').append($('soulScore'))
 }else{
  $('wave').insertBefore($('soulScore'),$('meter'))
  $('wave').insertBefore($('rays'),$('meter'))
 }
 $('hint').textContent='WASD di chuyển　·　Shift bật/tắt chạy　·　Space lướt　·　Ctrl ngồi / đứng'
 fps=0;zoom=practice?(mobile?1.07:1.22):horde?.8:mobile?1:.87
 if(navigator.userActivation?.hasBeenActive)audioOn()
 else {
  const wake=()=>{audioOn();removeEventListener('pointerdown',wake);removeEventListener('keydown',wake)}
  addEventListener('pointerdown',wake);addEventListener('keydown',wake)
 }
 const room=chapter||editorPreview?0:step
 const activeSpec=practice&&trial?trial:availableHero(currentHeroId,vault.p,cleared)
 if(!trial)currentHeroId=activeSpec.id
 chooseHero(activeSpec.id)
 paintHeroButton(activeSpec)
 const campaign=practice||horde?null:{stage,chapter,editorPreview,customExit,enemyZones,hero:activeSpec.id,...(room?{step,world:worldOf(step)}:{}),...roomGear(vault.p,opening,room)}
 if(!campaign)window.ipc.postMessage('runesOff')
 try{game=play(events,practice,horde,campaign,activeSpec.id)}
 catch(error){
  if(!(error instanceof RangeError)||!error.message.includes('9 Rune'))throw error
  dialog('equip','NHIỆM VỤ',error.message,'<p>Chừa thêm khoảng trống nối với điểm xuất phát hoặc đặt sẵn 9 Rune trong phần tạo map.</p>'+homeBtn)
  return
 }
 if(mobile)placeSticks()
 game.handheld=mobile
 assist=autoCombat(game)
 if(game.quest?.list.every(s=>s.nativeRune)){
  window.ipc.postMessage('runeLayout:'+JSON.stringify(game.quest.list.map(s=>[s.x,s.z,s.source??-1])))
 }
 game.begin();if(practice)game.enableLab();if(!practice){
  selectRunPose(game.hero.motion,opening)
  game.hero.motion.loadoutLocked=true
 }else if(trial){
  game.heroTrial=true
  selectRunPose(game.hero.motion,opening)
  displayLoadout(opening)
  game.lab.reset(5)
 }
 if(editorPreview)game.previewImmortal=immortal
 screen('playing')
 if(trial)toast(trial.name+' · X dùng '+trial.skill.name+' · R thử lại')
 if(chapter)toast('Màn '+chapter+' · '+journeyNames[chapter-1])
 else if(game.siteGoal)toast((editorPreview?'Chơi thử':stageLabel(step))+' · '+game.siteGoal+' Rune · 15 giây mỗi Rune')
}
function syncStance(){
 for(const [id,on] of [['runToggle',keys.running],['sitToggle',keys.crouching]]){
  $(id).setAttribute('aria-pressed',String(on))
  $(id).querySelector('b').textContent=on?'Bật':'Tắt'
 }
 $('duckBtn').setAttribute('aria-pressed',String(keys.crouching))
}
function showStance(){
 syncStance()
 toast(keys.crouching?'Ngồi · Chí mạng gây 230% sát thương':keys.running||mobile?'Đã bật chạy':'Đi bộ · +15% tỷ lệ chí mạng khi di chuyển')
}
for(const id of ['runToggle','sitToggle']){
 $(id).onclick=()=>{
  if(phase!=='playing')return
  if(id==='runToggle')keys.toggleRun()
  else keys.toggleCrouch()
  showStance()
  $(id).blur()
 }
}
$('duckBtn').onclick=()=>{if(phase==='playing')showStance(keys.toggleCrouch(true))}
$('passives').onclick=()=>openPassives(vault)
$('homeArmory').onclick=()=>weapons()
const saveMenu=$('saveMenu')
$('newGame').onclick=()=>{
 if(phase!=='home'||editorPreview)return
 $('restoreSave').hidden=!profileSave?.canRestore
 $('saveError').hidden=true
 saveMenu.showModal()
 $('cancelReset').focus()
}
$('cancelReset').onclick=()=>saveMenu.close()
function switchSave(restore){
 if(!saveMenu.open||phase!=='home'||editorPreview)return
 try{
  vault.flush()
  if(vault.warning)throw Error(vault.warning)
  if(restore)profileSave.restore()
  else profileSave.startNew()
 }catch{
  $('saveError').textContent=vault.warning||'Không đổi được bản lưu. Hãy đóng các cửa sổ HALITE khác và mở lại game.'
  $('saveError').hidden=false
  return
 }
 saveMenu.close()
 dialog('loading','HALITE',restore?'Đang khôi phục bản lưu':'Đang bắt đầu lại','')
 if(nativeHost)window.ipc.postMessage('journey:0:2')
 else location.reload()
}
$('startNew').onclick=()=>switchSave(false)
$('restoreSave').onclick=()=>switchSave(true)
$('homeForge').onclick=()=>weapons(true)
$('endless').onclick=()=>equip('survival');installLessons(()=>guide(),step===1&&!vault.p.tree?.ids?.length&&!vault.p.loot.some(w=>w.rank));$('hold').onclick=pause
$('journey').onclick=journeyMenu
$('panel').onclick=e=>{
 const dest=e.target.closest('button')?.dataset.go
 if(phase==='equip'&&dest==='biomeFolder'&&biomeTitles.length){
  window.ipc.postMessage('biomeFolder')
  return
 }
 if(phase==='element'){
  if(dest==='bind'&&pendingElement)upgrade(pendingElement)
  else if(dest?.startsWith('element-'))previewElement(game.choices.find(s=>s.id===dest.slice(8)))
  return
 }
 if(phase==='lab'&&dest&&dest!=='resume'){
  const [cmd,key]=dest.split('-')
  if(cmd==='targets')game.lab.reset(+key)
  else if(cmd==='style')game.lab.setStyle(key)
  else if(cmd==='wipe')game.lab.clear()
  else game.lab.change(key,cmd==='plus'?1:-1)
  displayLoadout(game.hero.motion.runPose||0,game.fusion||elements.find(s=>game.ranks[s.id]))
  showLab(true);return
 }
 if(!dest)return
 if(dest==='reroll'){rerollSkills();return}
 if(phase==='guide'&&(dest==='tips'||dest==='keys')){guide(dest==='tips');return}
 if(phase==='pause'&&Object.hasOwn(automations,dest)){toggleAutomation(dest);return}
 if(dest==='armory'||dest==='smith'){weapons(dest==='smith');return}
 if(dest==='chapters'){journeyMenu();return}
 if(dest.startsWith('chapter-')){
  chosenChapter=Number(dest.slice(8))
  if(chosenChapter<=cleared+1)equip('journey')
  return
 }
 if(chapter&&dest==='home'){travel(0);return}
 if(chapter&&dest==='advance'){travel(chapter+1);return}
 if(chapter&&dest==='retryChapter'){start();return}
 if(dest==='weapons'){equip(modeNext,true);return}
 if(phase==='equip'&&weaponTab&&$('gearInfo')&&/^(copy|copies|assign)-/.test(dest)){
  const [cmd,key,uid]=dest.split('-')
  if(cmd==='assign'){
   if(+key>0&&chooseGun(vault.p,opening,+key)){
    vault.save()
    try{profileSave.setItem('haliteOpening',opening)}catch{}
    equip(modeNext,true)
   }
  }else $('gearInfo').innerHTML=weaponInfo(vault.p,opening,modeNext==='survival'?step:0,+key,+uid)
  return
 }
 if(dest==='maps'){equip('survival');return}
 if(dest==='passives'){openPassives(vault,()=>equip(modeNext,weaponTab));return}
 if(dest==='nextMap'&&step<unlocked(vault.p)){step++;launch();return}
 if(dest.startsWith('map-')){
  const first=firstRoom(+dest.slice(4))
  if(first>=1&&first<=unlocked(vault.p)){step=Math.min(first+rooms-1,unlocked(vault.p));equip('survival')}
  return
 }
 if(dest.startsWith('room-')){
  const next=+dest.slice(5)
  if(worldOf(next)===worldOf(step)&&next<=unlocked(vault.p)){step=next;equip('survival')}
  return
 }
 if(editorPreview&&dest==='home'){window.ipc.postMessage('editorBack');return}
 if(editorPreview&&dest==='retryPreview'){start();return}
 if(dest==='home'&&loadedStep){vault.flush();location.replace('./');return}
 if(dest==='home')screen('home')
 else if(dest==='start')equip(game.horde?'swarm':'survival')
 else if(dest?.startsWith('pick-'))pick(Number(dest.slice(5)))
 else if(dest==='launch')launch()
 else if(dest?.startsWith('skill-'))upgrade(dest.slice(6))
 else if(dest==='resume')screen('playing')
 else if(dest==='photo')photo()
 else if(dest==='light')cycleLight()
 else if(dest==='showFps'){settings.showFps=!settings.showFps;styleScene();pauseMenu()}
 else if(dest==='quality')openGraphics()
 else if(dest==='tone'){settings.tone=(settings.tone+1)%tones.length;styleScene();pauseMenu()}
 else if(dest==='focus'){settings.focus=!settings.focus;styleScene();pauseMenu()}
 else if(dest==='scenery'){settings.scenery=(settings.scenery+1)%sceneryModes.length;styleScene();pauseMenu()}
 else if(dest==='calm'){settings.calm=!settings.calm;styleScene();pauseMenu()}
 else if(dest==='soft'){settings.soft=!settings.soft;styleScene();pauseMenu()}
 else if(dest==='shake'){
  settings.shake=!settings.shake
  styleScene();resize();pauseMenu()
 }
 else if(dest){game.begin(dest);screen('playing')}
}
const unlockOnce=()=>{audioUnlock();syncMusic()}
addEventListener('pointerdown',unlockOnce,{passive:true})
addEventListener('keydown',unlockOnce,{passive:true})
window.__haliteAudioDebug=getMusicDebug
{
 const p=getAudioPrefs()
 $('audioBtn').querySelector('use').setAttribute('href',p.muted?'#mute':'#audio')
 $('audioBtn').setAttribute('aria-pressed',String(!p.muted))
 if($('musicVol')){$('musicVol').value=Math.round(p.music*100);$('musicVal').textContent=Math.round(p.music*100)+'%'}
 if($('sfxVol')){$('sfxVol').value=Math.round(p.sfx*100);$('sfxVal').textContent=Math.round(p.sfx*100)+'%'}
 $('musicVol')?.addEventListener('input',e=>{const v=Number(e.target.value);$('musicVal').textContent=v+'%';audioUnlock();setAudioPrefs({music:v/100})})
 $('sfxVol')?.addEventListener('input',e=>{const v=Number(e.target.value);$('sfxVal').textContent=v+'%';audioUnlock();setAudioPrefs({sfx:v/100})})
}
$('audioBtn').onclick=()=>{
 const muted=mute();$('audioBtn').querySelector('use').setAttribute('href',muted?'#mute':'#audio');$('audioBtn').setAttribute('aria-pressed',String(!muted))
}
displayControls(resize,pause)
for(const btn of actions){
 const trigger=()=>{if(phase==='playing')keys.action(btn.dataset.skill)}
 btn.onpointerdown=e=>{if(e.pointerType==='touch'){btn.touchAt=performance.now();trigger()}}
 btn.onclick=e=>{if(e.pointerType!=='touch'&&(!btn.touchAt||performance.now()-btn.touchAt>550))trigger()}
}
addEventListener('keydown',e=>{
 if($('saveMenu').open||$('graphics').open||$('passiveTree')||$('armory'))return
 if(e.code==='Tab'&&phase==='playing'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
  e.preventDefault()
  return
 }
 if(phase==='playing'&&e.code==='KeyQ'&&!e.repeat&&game.endless&&game.level>=60)game.castUltimate=true
 if(phase==='gallery'){exhibit.key(e);return}
 if(e.target.closest?.('#loadout')&&['Enter','Space'].includes(e.code))return
 if(phase==='playing'&&(e.code==='Space'||e.code.startsWith('Arrow')))e.preventDefault()
 if(e.repeat)return
 if(phase==='level'&&e.code==='KeyR'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();rerollSkills();return}
 if(phase==='element'){
  if(/^(Digit|Numpad)[1-5]$/.test(e.code))previewElement(game.choices[Number(e.code.slice(-1))-1])
  return
 }
 if(phase==='level'&&/^(Digit|Numpad)[1-3]$/.test(e.code)){const s=game.choices[Number(e.code.slice(-1))-1];if(s)upgrade(s.id);return}
 if(phase==='equip'&&$('rack')&&/^(Digit|Numpad)[1-6]$/.test(e.code)){pick(Number(e.code.slice(-1)));return}
 if(e.code==='KeyF'){photo();return}
 if(e.code==='KeyL'&&['pause','photo','playing'].includes(phase)){cycleLight();return}
 if(e.code==='KeyM')$('audioBtn').click()
 if(e.code==='Escape'||e.code==='KeyP'){
  if(phase==='photo')photo()
  else if(phase==='equip'&&$('rack')&&modeNext==='journey')journeyMenu()
  else if(phase==='equip'&&$('rack')&&modeNext==='survival')equip('survival')
  else if(phase==='guide'||phase==='equip')screen('home')
  else if(phase==='pause'||phase==='lab')screen('playing')
  else pause()
 }else if(phase==='playing'){
  if(/^(Digit|Numpad)[1-7]$/.test(e.code)){
   choosePose(Number(e.code.slice(-1))-1)
   return
  }
  if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&['KeyT','KeyG'].includes(e.code)){toggleAutomation(e.code==='KeyT'?'autoFire':'autoPulse');return}
  if(game.lab&&e.code==='KeyB'){showLab();return}
  if(game.lab&&e.code==='KeyR'){resetLab();return}
  if(e.code==='KeyV'){changePace();return}
  const stance=keys.down(e.code)
  if(stance!==undefined||(!mobile&&['ShiftLeft','ShiftRight'].includes(e.code)))showStance()
 }
})
addEventListener('keyup',e=>keys.up(e.code))

addEventListener('contextmenu',e=>e.preventDefault())
addEventListener('pointerdown',e=>{
 if(e.target!==el||phase!=='playing'||(e.button!==0&&e.button!==2))return
 el.setPointerCapture(e.pointerId)
 mouse.touch=e.pointerType==='touch'
 if(mouse.touch){
  const id=e.clientX<cam.w/2?'move':'aim'
  if(sticks[id])return
  sticks[id]={id:e.pointerId,x:e.clientX,y:e.clientY,u:0,v:0}
  if(id==='aim')mouse.click=true
 }
 else Object.assign(mouse,{x:e.clientX,y:e.clientY,down:!!(e.buttons&1),click:e.button===0,aim:!!(e.buttons&2),look:true})
})
addEventListener('pointermove',e=>{
 if(phase==='photo')return
 if(e.pointerType!=='touch'){
  mouse.x=e.clientX;mouse.y=e.clientY;mouse.touch=false
  if(phase==='playing'&&e.target===el){
   mouse.look=true
   if(el.hasPointerCapture(e.pointerId)){
    if(!mouse.down&&(e.buttons&1))mouse.click=true
    mouse.down=!!(e.buttons&1);mouse.aim=!!(e.buttons&2)
   }
  }
 }
 else for(const s of Object.values(sticks))if(s.id===e.pointerId){
  const dx=e.clientX-s.x,dy=e.clientY-s.y,d=Math.max(36,Math.hypot(dx,dy));s.u=dx/d;s.v=dy/d
 }
})
function release(e){
 if(e.pointerType!=='touch')mouse.aim=mouse.down=false
 for(const id in sticks)if(sticks[id].id===e.pointerId)delete sticks[id]
}
addEventListener('lostpointercapture',e=>{if(e.pointerType==='touch')release(e)});addEventListener('pointerup',release);addEventListener('pointercancel',release)
function input(){
 const h=game.hero
 let u=(mouse.x-cam.w/2)/cam.k+cam.x-h.x,v=((mouse.y-cam.h/2)/cam.k+rise*.87)/slope+cam.z-h.z
 let yaw=Math.atan2(u,v),reach=Math.hypot(u,v)
 if(mouse.touch){
  reach=9
  const a=sticks.aim
  if(a&&Math.hypot(a.u,a.v)>.23)yaw=Math.atan2(a.u,a.v/slope)
  else{
   let near,best=Infinity
   if(a||mouse.click)for(const e of game.enemies){
    const dist=(e.x-h.x)**2+(e.z-h.z)**2
    if(e.delay<=0&&dist<best){best=dist;near=e}
   }
   if(near)reach=Math.sqrt(best)
   yaw=near?Math.atan2(near.x-h.x,near.z-h.z):h.yaw
  }
 }else if(!settings.autoFire||mouse.down||mouse.aim||mouse.click){
  // Snap to a projected body if the pointer is over its upper half.
  let best=Infinity,target=null
  for(const a of game.enemies){
   if(a.hp<=0||a.delay>0)continue
   const dx=u+h.x-a.x,dz=v+h.z-a.z+(a.s-1)*.62
   const d=dx*dx+dz*dz
   if(d<best&&d<(a.r+.34)**2){best=d;target=a}
  }
  if(target){reach=Math.hypot(target.x-h.x,target.z-h.z);yaw=Math.atan2(target.x-h.x,target.z-h.z)}
 }
 const firePressed=!!mouse.click,fire=mouse.down||firePressed||!!sticks.aim
 mouse.click=false
 const look=mouse.look;mouse.look=false
 const actions=keys.sample(sticks.move,mobile)
 // X follows the cursor even if automatic fire is tracking another enemy.
 if(actions.heroSkill&&!mouse.touch&&game.heroSpec.skill.id==='vortex'){
  actions.castYaw=yaw;actions.castReach=reach
 }
 return assist({...actions,yaw,reach,fire,firePressed,look,aim:mouse.aim},settings)
}
let windowStart=0,frameCount=0
const counter=$('fpsCounter')
const gameFrame=frameGate()
function loop(t){
 if(phase!=='playing')return
 if(!gameFrame(t,!previous)){frame=requestAnimationFrame(loop);return}
 // Initialise camera tracking and scale before converting pointer coordinates to world space.
 if(!previous){
  previous=t;frameCount=0;windowStart=t;counter.textContent='— FPS';counter.dataset.rate=''
  render(0);frame=requestAnimationFrame(loop);return
 }
 let dt=Math.max(.001,Math.min(.092,(t-previous)/1000))
 if(document.hidden){
  frameCount=0;windowStart=t;counter.textContent='— FPS';counter.dataset.rate=''
 }else if(++frameCount&&t-windowStart>=500){
  fps=Math.min(fpsCap,1000*frameCount/(t-windowStart))
  if(settings.showFps){
   counter.textContent=Math.round(fps)+' FPS'
   counter.dataset.rate=fps<30?'slow':fps<50?'mid':'fast'
  }
  frameCount=0;windowStart=t
 }
 if((preset==='Medium'||mobile)&&previous&&adaptive.sample((t-previous)/1000)&&(!mobile||profiles[preset].dpr<=1.45))resize()
 previous=t
 if(slow>0){slow-=dt;dt*=.27}
 if(game.practice)dt*=practiceRate
 if(mobile){
  const load=game.bolts.length+(game.links?.length||0)*.5
  if((game.hero.motion.inDash&&game.enemies.length>=24)||game.enemies.length>=120||load>=24||adaptive.level>0||fps>0&&fps<47)game.liteUntil=game.time+1
  game.liteFX=game.time<game.liteUntil
 }else{
  // Shed secondary sparks under sustained crowd pressure. Keep gameplay and hero effects intact.
  if(game.enemies.length>=500&&fps>0&&fps<55)game.liteUntil=game.time+2
  game.liteFX=game.time<game.liteUntil
 }
 game.calm=game.hero.motion.calm=settings.calm
 const count=combatSteps(dt,mobile&&!game.practice),i=input()
 for(let j=0;j<count&&phase==='playing';j++){
  game.tick(dt/count,i)
  i.dash=i.slide=i.pulse=i.firePressed=i.heroSkill=false
 }
 render(dt)
 if(phase==='playing')frame=requestAnimationFrame(loop)
}
function freshCanvas(){
 const next=el.cloneNode()
 el.replaceWith(next);el=next
}
function legacy(){
 freshCanvas()
 try{
  const context=el.getContext('webgl2',{antialias:!compact,alpha:true,preserveDrawingBuffer:!mobile,powerPreference:'high-performance'})
  if(!context)throw Error('No WebGL 2 adapter')
  const next=gpu(el,context)
  next.resize(cam.w,cam.h,cam.d);next.render(play(),{...cam,x:0,z:-.73})
  el.addEventListener('webglcontextlost',e=>{
   e.preventDefault()
   if(view!==next)return
   pause();fallback()
   if(phase==='gallery')exhibit.show(view,cam)
  })
  view=next
 }catch(err){console.info(err.message);fallback()}
}
function initHeroes(){
 const box=$('heroes'),info=$('heroInfo')
 let previewId=null
 function showInfo(spec,open){
  if(!info)return
  info.innerHTML=heroCard(spec,null,open)
  info.querySelector('.heroTrial').onclick=()=>start(true,false,spec)
  for(const b of box.querySelectorAll('[data-hero]'))b.classList.toggle('heroPreview',!open&&b.dataset.hero===spec.id)
 }
 function choose(id){
  const spec=availableHero(id,vault.p,cleared)
  currentHeroId=spec.id;previewId=spec.id
  chooseHero(spec.id);paintHeroButton(spec)
  showInfo(spec,true)
  box.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.hero===spec.id)))
 }
 function render(){
  const header=box.querySelector('span')
  box.replaceChildren(header)
  for(const spec of heroes){
   const open=heroUnlocked(spec,vault.p,cleared)
   const missingRig=spec.rig==='main'&&!manny.main
   const btn=document.createElement('button')
   btn.dataset.hero=spec.id
   btn.style.setProperty('--hero-hue',spec.accent)
   btn.className=open?'':'lockedHero'
   btn.setAttribute('aria-pressed',String(spec.id===currentHeroId))
   btn.setAttribute('aria-label',spec.name+(open?'':' ('+spec.unlock.text+')'))
   btn.disabled=missingRig
   if(missingRig)btn.title='Chưa tải được nhân vật. Hãy tải lại trang.'
   const portrait=spec.model==='bachkim'&&manny.bachKim?'assets/bachkim/portrait.png':spec.model==='tutinh'&&manny.tuTinh?'assets/tutinh/portrait.png':spec.model==='bangthanh'&&manny.bangThanh?'assets/bangthanh/portrait.png':spec.model==='chusa'&&manny.chuSa?'assets/chusa/portrait.png':spec.model==='ngocbich'&&manny.ngocBich?'assets/ngocbich/portrait.png':spec.rig==='main'?'assets/main/main.webp':'assets/main/manny.webp'
   btn.innerHTML='<span class="heroPort"><img alt="" src="'+portrait+'" style="'+(spec.cssFilter?'filter:'+spec.cssFilter:'')+'"><i class="heroDot"></i>'+(open?'':'<em aria-hidden="true">🔒</em>')+'</span><span class="heroName">'+spec.name+'</span>'+(open?'':'<small>'+spec.unlock.text+'</small>')
   btn.onclick=()=>{
    if(!open){
     previewId=spec.id
     showInfo(spec,false)
     $('msg').textContent=''
     return
    }
    $('msg').textContent=''
    choose(spec.id)
    try{profileSave.setItem('haliteHero',spec.id)}catch{}
   }
   box.append(btn)
  }
  const active=availableHero(currentHeroId,vault.p,cleared)
  currentHeroId=active.id;chooseHero(active.id);paintHeroButton(active)
  const shown=previewId?heroById(previewId):active
  showInfo(shown,heroUnlocked(shown,vault.p,cleared))
 }
 let saved='main'
 try{saved=profileSave.getItem('haliteHero')||saved}catch{}
 currentHeroId=availableHero(saved,vault.p,cleared).id
 chooseHero(currentHeroId)
 paintHeroButton(heroById(currentHeroId))
 refreshHeroes=render
 render()
}
async function init(){
 $('msg').textContent='Đang tải bản đồ…'
 resize()
 window.loadSceneUI.stage('Đang tải nhân vật và vũ khí…',51)
 if(mobile)preparePulse()
 await Promise.all([load(),loadShots()])
 window.loadSceneUI.stage('Đang chuẩn bị hiệu ứng…',74)
 await new Promise(done=>requestAnimationFrame(done))
 bakeShots();bakeEnemyFX();bakeVAT();initHeroes()
 window.loadSceneUI.stage('Đang dựng khung hình đầu tiên…',90)
 await new Promise(done=>requestAnimationFrame(done))
 legacy()
 resize()
 $('newGame').disabled=editorPreview;$('graphicsBtn').disabled=false;$('msg').textContent='';$('endless').disabled=false;$('showcase').disabled=false;$('training').disabled=$('swarm').disabled=false;$('passives').disabled=false;$('homeArmory').disabled=$('homeForge').disabled=false
 if(location.hash==='#survival')equip('survival')
 else if(['#models','#boss','#dragon','#worm'].includes(location.hash))$('showcase').click()
 addEventListener('hashchange',()=>{
  if(phase!=='home')return
  if(['#models','#boss','#dragon','#worm'].includes(location.hash))$('showcase').click()
  if(location.hash==='#survival')equip('survival')
 })
}
const graphics=$('graphics'),applyGraphics=$('applyGraphics'),note=$('graphicsNote')
let pendingPreset=preset,pendingScenery=settings.scenery,busy=false
function showScenery(index){
 pendingScenery=index
 $('nearbyScenery').querySelector('b').textContent=sceneryModes[index]
 applyGraphics.disabled=pendingPreset===preset&&pendingScenery===settings.scenery
}
$('nearbyScenery').onclick=()=>showScenery((pendingScenery+1)%sceneryModes.length)
function showLevel(name){
 pendingPreset=name
 for(const btn of $('levels').children)btn.setAttribute('aria-pressed',String(btn.dataset.level===name))
 showScenery(pendingScenery)
 note.textContent=profiles[name].desc
}
for(const [name,q] of Object.entries(profiles)){
 const btn=document.createElement('button')
 btn.dataset.level=name
 btn.innerHTML='<span>'+name+'</span><small>Texture '+q.texture/1024+'K · Bóng '+(mobile&&q.texture===1024?'mềm':q.shadow)+'</small>'
 btn.onclick=()=>showLevel(name)
 $('levels').appendChild(btn)
}
function openGraphics(){
 pendingScenery=settings.scenery
 showLevel(preset)
 graphics.showModal()
 $('levels').querySelector('[aria-pressed=true]').focus()
}
$('graphicsBtn').onclick=openGraphics
$('graphicsBtn').querySelector('b').textContent=preset
$('closeGraphics').onclick=()=>graphics.close()
graphics.oncancel=e=>{if(busy)e.preventDefault()}
applyGraphics.onclick=async()=>{
 if(busy)return
 if(pendingPreset===preset){
  settings.scenery=pendingScenery;styleScene()
  if(phase==='pause')pauseMenu()
  graphics.close()
  return
 }
 const name=pendingPreset,lite=profiles[name].texture===1024
 busy=true
 for(const btn of graphics.querySelectorAll('button'))btn.disabled=true
 note.textContent=compact===lite?'Đang áp dụng…':'Đang tải texture…'
 try{
  const commit=lite===compact?null:await stageMaps(lite)
  const last=view
  view=null
  last.dispose?.()
  freshCanvas()
  selectPreset(name)
  adaptive=governor()
  if(commit)commit()
  resize()

  if(!view)legacy()
  resize()
  $('graphicsBtn').querySelector('b').textContent=preset
  try{profileSave.setItem('haliteGraphics',preset)}catch{}
  settings.scenery=pendingScenery;styleScene()
  if(phase==='pause')pauseMenu()
  graphics.close()
 }catch(e){
  console.warn(e)
  if(!view)fallback()
  note.textContent='Không thể áp dụng. Kiểm tra kết nối rồi thử lại.'
 }finally{
  busy=false
  for(const btn of graphics.querySelectorAll('button'))btn.disabled=false
 }
}
$('training').onclick=()=>{start(true);showLab()}
if(!mobile)$('herbarium').onclick=()=>location.href='./editor.html'
$('swarm').onclick=()=>equip('swarm')
$('crowdTest').onclick=()=>location.href='?crowd=1'

import {setFog,drawFog,toggleFog} from './fog.js'
import {setMapLights} from './mapLights.js'
let launched=false
window.launchIsland=map=>{
 if(launched)return
 launched=true
 nativeHost=typeof map.nativeFullscreen==='boolean'
 if(nativeHost)window.haliteScreen(map.nativeFullscreen)
 setMapLights(map.lamps)
 setFog(map.fog)
 enableNativeShots(map.nativeShots)
 editorPreview=!!map.editorPreview
 customExit=map.exit||null
 enemyZones=map.enemyZones||[]
 journeyNames=map.journeyNames||[]
 biomeTitles=map.biomeTitles||[]
 loadSurvival=!!map.survivalTravel
 loadedStep=map.survivalStep<=unlocked(vault.p)?map.survivalStep||0:0
 if(loadedStep){
  step=loadedStep;stage=roomOf(step);opening=map.chapterWeapon
  $('home').hidden=true
 }
 chapter=map.chapter||0
 if(chapter){
  stage=Math.ceil(chapter/2)
  opening=map.chapterWeapon
  $('home').hidden=true
 }
 if(editorPreview){
  stage=1
  homeBtn='<button class="plain" data-go="home">Quay lại tạo map</button>'
  $('home').hidden=true
  const back=document.createElement('button')
  back.textContent=crowdMode?'←  Menu  ·  F6':preview==='shared'?'←  Bản đồ  ·  F6':'←  Tạo map  ·  F6'
  back.id='editorBack'
  back.onclick=()=>window.ipc.postMessage('editorBack')
  document.body.append(back)
  const toggle=document.createElement('button')
  toggle.id='editorImmortal'
  toggle.textContent='Bất tử · Tắt'
  toggle.setAttribute('aria-pressed','false')
  toggle.onclick=()=>{
   if(!game||game.hero.hp<=0||game.ended)return
   game.previewImmortal=immortal=!immortal
   toggle.setAttribute('aria-pressed',String(immortal))
   toggle.textContent=immortal?'Bất tử · Bật':'Bất tử · Tắt'
   toggle.blur()
  }
  document.body.append(toggle)
  if(crowdMode){immortal=true;toggle.textContent='Bất tử · Bật';toggle.setAttribute('aria-pressed','true');homeBtn='<button class="plain" data-go="home">Về menu</button>'}
  if(map.fog?.length){
   const fog=document.createElement('button')
   fog.id='editorFog'
   fog.title='So sánh sương trong bản chơi thử [H]'
   const show=on=>{
    fog.setAttribute('aria-pressed',String(on))
    fog.textContent='Sương · '+(on?'Bật':'Tắt')
   }
   show(true)
   fog.onclick=()=>{show(toggleFog());fog.blur()}
   document.body.append(fog)
   addEventListener('keydown',e=>{
    if(phase==='playing'&&e.code==='KeyH'&&!e.repeat&&!e.ctrlKey&&!e.altKey)fog.click()
   })
  }
  addEventListener('keydown',e=>{if(e.code==='F6'){e.preventDefault();if(!e.repeat)back.click()}},true)
 }
 installIsland(map)

 if(!map.test){
  if(nativeHost)window.halitePause=pause
  else addEventListener('blur',pause)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 }
 init().then(()=>{
  window.ipc.postMessage('ready')
  if(map.nativeShots){
   const checkPaint=()=>{
    if(!document.hidden&&innerWidth>0&&innerHeight>0&&!$('endless').disabled){
     window.ipc.postMessage('painted')
    }else setTimeout(checkPaint,300)
   }
   requestAnimationFrame(()=>requestAnimationFrame(checkPaint))
  }
  $('journey').disabled=mobile||journeyNames.length!==9
  if(editorPreview||chapter||loadedStep){
   start()
   if(phase==='playing')render(0)
   window.loadSceneUI.ready()
   return
  }
  window.loadSceneUI.ready()
  if(location.hash==='#practice')start(true)
  if(location.hash==='#skills'){start(true);showLab()}
  if(map.test){
   if(map.testCrowd&&!map.testSurge)enemyZones=[{x:0,z:0,r:30,count:1000,kind:'mix'}]
   start(!map.test_quests&&!map.testCrowd)
   if(map.testCrowd){
    game.previewImmortal=true
    if(map.testSurge){
     // Exercise normal auto-spawning at maximum pressure, on a populated island.
     game.elapsed=570
     for(const s of game.quest?.list||[])s.hold=9999
    }else game.hero.x=game.hero.z=0
    game.crowdTest={fired:0,hits:0}
    if(map.testGuardian){
     Object.assign(game.ranks,{armor:5,drone:4,orbit:3,nova:4,crit:5})
     game.armor=.7;settings.autoPulse=true
    }
    mouse.x=cam.w*.78;mouse.y=cam.h*.46
    mouse.down=mouse.aim=true
    window.ipc.postMessage('Crowd test '+cam.w+'x'+cam.h+' solids '+map.solids.length)
    let prev=0,span=[],direction='',travel=0,lastX=cam.x,lastZ=cam.z
    function measure(t){
     mouse.down=mouse.aim=true
     if(map.testMove){
      const next=['KeyD','KeyS','KeyA','KeyW'][Math.floor(game.elapsed/3)%4]
      if(!keys.running)keys.toggleRun()
      if(next!==direction){keys.up(direction);keys.down(next);direction=next}
      travel+=Math.hypot(cam.x-lastX,cam.z-lastZ)
      lastX=cam.x;lastZ=cam.z
     }
     if(map.testSurge&&game.enemies.length>=(game.reportAt||100)){
      game.reportAt=(game.reportAt||100)+100
      window.ipc.postMessage('Surge '+game.wave+' enemies '+game.enemies.length+' at '+game.elapsed.toFixed(1))
     }
     if(game.enemies.length===1000&&prev)span.push(t-prev)
     prev=t
     if(span.length===180){
      span.sort((a,b)=>a-b)
      window.ipc.postMessage('Crowd '+game.enemies.length+' shots '+game.crowdTest.fired+' hits '+game.crowdTest.hits+' FPS '+(180000/span.reduce((s,d)=>s+d,0)).toFixed(1)+' p95 ms '+span[170].toFixed(1)+' peak ms '+span[179].toFixed(1)+(map.testMove?' camera m '+travel.toFixed(1):''))
      span=[]
     }
     requestAnimationFrame(measure)
    }
    requestAnimationFrame(measure)
   }
   if(map.test_quests)window.ipc.postMessage('quest sites '+(game.quest?.list.length||0)+' '+(map.mapName||'Default'))
  }
 }).catch(e=>{
 window.loadSceneUI.fail();window.ipc.postMessage("failure:"+e.stack);$('msg').textContent='Tải dữ liệu bị gián đoạn.'
 $('endless').disabled=false;$('endless').querySelector('span').textContent='Tải lại';$('endless').onclick=()=>location.reload()
})
}
boot().catch(e=>{window.loadSceneUI.fail();console.error(e);$('msg').textContent='Không tải được đảo. Hãy tải lại trang.'})
