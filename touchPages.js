// Split long touch menus by measured item height. Retain the current item
// when the player changes a skill, rotates the phone or changes font size.
let observer
export function clearPages(){observer?.disconnect();observer=null}
export function pageList(box,first=0){
 const items=Array.from(box.children)
 if(!items.length)return
 const nav=document.createElement('div')
 nav.className='touchPages'
 nav.innerHTML='<button aria-label="Trang trước">‹</button><span></span><button aria-label="Trang sau">›</button>'
 box.before(nav)
 const prev=nav.firstElementChild,next=nav.lastElementChild
 let page=0,pages=[]
 function select(index){
  page=Math.min(pages.length-1,Math.max(0,index))
  first=pages[page];box.dataset.first=first
  items.forEach((item,i)=>{item.hidden=i<first||i>=(pages[page+1]??items.length)})
  nav.children[1].textContent='Trang '+(page+1)+' / '+pages.length
  prev.disabled=!page;next.disabled=page+1>=pages.length
  box.scrollTop=0
 }
 function layout(){
  if(!box.clientHeight)return
  items.forEach(item=>item.hidden=false)
  const height=box.clientHeight-3
  const sizes=items.map(el=>el.getBoundingClientRect().height+4)
  pages=[0]
  let used=0
  sizes.forEach((size,i)=>{
   const heading=items[i].tagName==='H3'
   if(used&&used+size+(heading?sizes[i+1]||0:0)>height){pages.push(i);used=0}
   used+=size
  })
  select(pages.findLastIndex(i=>i<=first))
 }
 prev.onclick=()=>select(page-1)
 next.onclick=()=>select(page+1)
 layout()
 observer=new ResizeObserver(layout)
 observer.observe(box)
}
