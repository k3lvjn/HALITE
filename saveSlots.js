// Capture the profile once per WebView. A closing scene can only flush its own save.
const selector='halite.profiles.v1'
export function openSlot(storage){
 const raw=storage.getItem(selector)
 const {current='',previous=null}=raw===null?{}:JSON.parse(raw)
 const valid=s=>typeof s==='string'&&(s===''||/^halite\.run\.\d+\.$/.test(s))
 if(!valid(current)||(previous!==null&&!valid(previous)))throw Error('Invalid HALITE profile')
 function switchTo(restore){
  if(storage.getItem(selector)!==raw)throw Error('Profile changed')
  let id=Date.now()
  let next=restore?previous:'halite.run.'+id+'.'
  if(next===null)throw Error('No backup')
  if(!restore){
   while(next===current||next===previous||storage.getItem(next+'halite.souls.v1')!==null)
    next='halite.run.'+(++id)+'.'
  }
  // A single pointer write changes all fields together. Restoration is reversible.
  storage.setItem(selector,JSON.stringify({current:next,previous:current}))
 }
 return {
  getItem:key=>storage.getItem(current+key),
  setItem:(key,value)=>storage.setItem(current+key,value),
  canRestore:previous!==null,
  startNew:()=>switchTo(false),
  restore:()=>switchTo(true)
 }
}
export let save
try{save=openSlot(localStorage)}catch{}

