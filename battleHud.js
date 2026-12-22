// Keep the same gameplay controls and listeners when opening the touch tray.
export function battleHud($,settings,save){
 const tools=$('tools'),btn=document.createElement('button'),tray=document.createElement('div')
 btn.id='battleMenu'
 btn.hidden=true
 btn.setAttribute('aria-label','Tùy chọn trận đấu')
 btn.setAttribute('aria-controls','battleTray')
 btn.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="9" cy="18" r="2"/></svg>'
 tray.id='battleTray'
 tray.setAttribute('role','group')
 tray.setAttribute('aria-label','Tùy chọn trận đấu')
 tray.innerHTML='<div id="battleNumbers"></div><div id="battleAmmo"></div><button id="showFps">Hiện FPS<b></b></button><div id="battleTools"></div>'
 $('hold').before(btn)
 tools.append(tray)
 tray.prepend($('autoControls'))
 const media=[$('photoBtn'),$('audioBtn'),$('expand')]
 document.querySelector('.stats').append($('energy'))
 function open(value){
  btn.setAttribute('aria-expanded',String(value))
  tray.hidden=!value
 }
 function sync(){
  const active=settings.showFps
  $('showFps').setAttribute('aria-pressed',String(active))
  $('showFps').lastElementChild.textContent=active?'Bật':'Tắt'
 }
 open(false)
 sync()
 btn.onclick=()=>open(tray.hidden)
 $('showFps').onclick=()=>{
  settings.showFps=!settings.showFps
  save();sync()
 }
 addEventListener('pointerdown',e=>{
  if(!tray.hidden&&!tools.contains(e.target))open(false)
 },true)
 return {
  screen(playing){
   open(false);sync()
   if(btn.hidden===!playing)return
   btn.hidden=!playing
   if(playing)$('battleTools').append(...media)
   else btn.before(...media)
  },
  update(g,put){
   if(tray.hidden)return
   const wave=g.surge?' · '+g.enemies.length+' quái':''
   const rewards=g.endless?' · ◆ '+g.souls+' · '+$('rays').textContent:''
   put('battleNumbers',g.score+' điểm · '+g.kills+' hạ'+wave+rewards)
   put('battleAmmo',document.querySelector('#loadout output').textContent+($('boundElement').hidden?'':' '+$('boundElement').textContent))
  }
 }
}
