function button(text,action,cls='',disabled=false){
 return `<button data-act="${action}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`
}
const allPricesAtBase=()=>stockedProducts().every(i=>state.price[i]===basePrice(i))
const row=(a,b)=>`<div class="row"><span>${a}</span>${b}</div>`
const primary=(v,k)=>button(v,k,'primary')
function show(id,heading,body,preview=false){
 hideDock()
 if(tool!==id||!zoom.open)panel.scrollTop=0
 tool=id
 zoom.className=id
 panel.innerHTML=`<h2>${heading}</h2>`+body
 if(id==='phone'||id==='book')syncOrderAccess()
 if(!zoom.open){
  zoom.style.setProperty('--origin',origin||'center')
  if(preview)zoom.show()
  else zoom.showModal()
  zoom.scrollTop=0
 }
}
const values=[100,50,20,10,5,1,.50,.25,.10,.05,.01]
const registerValues=[1000,500,200,...values]
const denomination=v=>v<1?cents(v)+'¢':pesos(v)
function money(value,count=0,disabled=false){
 const label=count?`Return ${pesos(value)} to drawer`:`Drag ${pesos(value)} to tray`
 const depth=Math.min(4,(count||5)-1)
 const layers=many(depth,j=>`0 ${4*j+2}px var(--edge),0 ${4*j+4}px #4c291b,`)
 return `<button class="money ${value>=20?'bill':value<1?'coin centavo':'coin'}" style="--pile:${layers}0 ${4*depth+3}px 2px #34190c99;--depth:${4*depth}px" data-value="${value}" aria-label="${label}" title="${label}" ${disabled?'disabled':''}>${denomination(value)}${count>1?`<sup>×${count}</sup>`:''}</button>`
}
function changeTray(){
 const pieces=(state.hasRegister?registerValues:values).map(v=>moneyStack(v)).join('')
 return `<div class="trayAmount">Change tray · ${pesos(changeTotal())}</div><div class="pieces">${pieces||'<small>Drag money here</small>'}</div>`
}
function moneyStack(v){
 const count=coins.filter(c=>c===v).length
 return count?money(v,count):''
}
function calculatorPad(){
 return `<div class="calculator"><div class="display" aria-live="polite">${expr||0}</div>
  <div class="keys">${'789÷456×123−C0.+'.split('').map(k=>button(k,'key'+k)).join('')}
   <button type="button" data-act="keyerase" aria-label="Backspace" title="Backspace">
    <svg width="28" height="22" viewBox="0 0 28 22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
     <path d="M9 2H24Q26 2 26 4V18Q26 20 24 20H9L2 11Z M13 7L21 15M21 7L13 15"/>
    </svg>
   </button>${button('=','key=')}
  </div></div>`
}
function orderSlip(){
 const lines=[...new Set(state.tray)].map(i=>`<div><span>${state.tray.filter(v=>v===i).length}× ${goods[i][0]}</span><b>${pesos(state.price[i])}</b></div>`).join('')
 return `<aside class="slip"><strong>Listahan</strong><div><small>Qty · Item</small><small>Each</small></div>${lines||'<small>No items on the table</small>'}<div class="blank">Total <span>₱ ______</span></div></aside>`
}
function cashSlots(slots,limit=Infinity){
 return `<div class="keys" role="group" aria-label="Cash drawer">${slots.map(v=>`<div class="cashSlot ${v>=20?'noteSlot':v<1?'smallSlot':'coinSlot'}">${money(v,0,v>limit)}</div>`).join('')}</div>`
}
function cashDrawer(checkout,automatic=false){
 const heading=checkout?row('Payment received',pesos(state.payment)):row('Cash on hand',pesos(state.cash))
 const slots=automatic?registerValues:values
 return `<div class="drawer">${automatic?'':heading}
  ${cashSlots(slots)}
  <div class="changeTray" role="group" aria-label="Change tray" aria-live="polite">${changeTray()}</div>
  <small class="cashHint">Drag money back to return it.</small>
  ${checkout?primary('Confirm payment','sell'):automatic?primary('Close drawer','closeRegisterDrawer'):primary('Cash summary','cash')}</div>`
}
function register(checkout){
 return `<div class="register">${calculatorPad()}${cashDrawer(checkout)}</div>`
}
let revealTimer,hideTimer,hoverHandle
function hideDock(){
 clearTimeout(revealTimer)
 clearTimeout(hideTimer)
 hoverHandle=null
 if(!dock.inert&&dock.classList.contains('till')&&dock.querySelector('.drawer'))playDrawerSound(true)
 dock.inert=true
 dock.classList.remove('shown')
}
function showDock(id){
 if(state.walkout||state.haunt||state.threat||hauntOmen)return
 clearTimeout(revealTimer)
 clearTimeout(hideTimer)
 if(state.payment)id='pay'
 if(!dock.inert&&tool===id)return
 if(!dock.inert)hideDock()
 zoom.close()
 tool=id
 const solo=id==='solo'
 if(state.hasRegister&&!solo){
  productCode=''
  dock.className='till shown'
  dock.innerHTML=`<div class="toolBody">${registerPanel()}</div>`
  dock.inert=false
  return
 }
 const toggle=state.feedback? (state.receipt?button('Receipt','receipt'):''):
  state.payment?'':button(solo?'Show drawer':'Calculator only',solo?'calc':'solo')
 dock.className=id
 dock.innerHTML=(solo?'':orderSlip())+
  `<div class="toolBody">${toggle?`<div class="dockBar">${toggle}</div>`:''}
   ${solo?calculatorPad():register(id==='pay')}</div>`
 dock.inert=false
 dock.classList.add('shown')
}
function tuckAway(){
 clearTimeout(hideTimer)
 if(!dock.inert&&state.hasRegister&&(state.payment||dock.querySelector('.drawer')))return
 hideTimer=setTimeout(()=>{
  if(previewOpen()){
   if(!zoom.matches(':hover')&&!zoom.querySelector('input:focus,section :focus-visible'))zoom.close()
  }else if(!cashDrag&&!dock.matches(':hover')&&!dock.querySelector(':focus-visible'))hideDock()
 },320)
}
const dockHandle='[data-id="calc"],[data-id="cabinet"]'
const toolHandle=dockHandle+',[data-id="phone"],[data-id="book"],[data-id="prices"]'
const previewOpen=()=>zoom.open&&!zoom.matches(':modal')
function canPreview(handle){
 if(state.acashVisit||state.qrOffer)return false
 if(storageOpen||state.delivery||state.billVisit||state.cashOffer||state.walkout||state.haunt||state.threat||hauntOmen||drag||cashDrag||zoom.matches(':modal'))return false
 if(handle.matches(dockHandle))return true
 return !state.payment&&!state.feedback&&!state.handover&&
  (dock.inert||!state.hasRegister||!dock.querySelector('.drawer'))
}
shop.addEventListener('pointermove',event=>{
 if(event.pointerType!=='mouse'||event.buttons)return
 const handle=event.target.closest(toolHandle)
 if(!handle||handle===hoverHandle||!canPreview(handle))return
 hoverHandle=handle
 clearTimeout(hideTimer)
 clearTimeout(revealTimer)
 if(previewOpen()&&tool===handle.dataset.id)return
 revealTimer=setTimeout(()=>{
  if(!handle.matches(':hover')||!canPreview(handle))return
  if(previewOpen())zoom.close()
  if(handle.matches(dockHandle))showDock(state.feedback?'solo':'calc')
  else openTool(handle.dataset.id,true)
 },240)
})
shop.addEventListener('pointerout',event=>{
 const handle=event.target.closest(toolHandle)
 if(!handle||handle.contains(event.relatedTarget))return
 hoverHandle=null
 clearTimeout(revealTimer)
 if(!dock.inert||previewOpen())tuckAway()
})
zoom.addEventListener('pointerenter',()=>clearTimeout(hideTimer))
zoom.addEventListener('pointerleave',event=>{
 if(event.pointerType==='mouse'&&previewOpen())tuckAway()
})
dock.addEventListener('pointerenter',()=>clearTimeout(hideTimer))
dock.addEventListener('pointerleave',event=>{
 if(event.pointerType==='mouse'&&!cashDrag)tuckAway()
})
const calculatorKeys={
 Enter:'=',Backspace:'erase',Delete:'C',Clear:'C',c:'C',C:'C',
 '=':'=','+':'+','-':'−','*':'×','/':'÷','.':'.',',':'.'
}
document.addEventListener('keydown',event=>{
 if(shop.closest('[inert]')||document.querySelector('#preferences').open)return
 if(event.key==='Escape'&&previewOpen())return zoom.close()
 if(event.target.closest('[data-id="backToMenu"]')&&event.key==='Enter')return
 if(storageOpen){
  if(event.key==='Escape'&&!drag)action('storage')
  return
 }
 if(state.acashVisit||state.haunt||state.threat||hauntOmen||state.delivery||state.qrOffer||state.cashOffer||event.isComposing||event.altKey||event.ctrlKey||event.metaKey||zoom.open||drag||cashDrag||
    event.target.isContentEditable||event.target.closest('input,textarea,select'))return
 if(event.key==='Escape'&&!dock.inert){hideDock();return}
 if(!dock.inert&&dock.classList.contains('till')&&!registerReady()){
  const key=/^[\d-]$/.test(event.key)||event.key==='Backspace'?event.key:
   event.key==='Enter'&&productCode?'OK':['Delete','c','C'].includes(event.key)?'C':null
  if(key){
   event.preventDefault()
   event.stopPropagation()
   enterProductCode(key)
   return
  }
 }
 if(state.hasRegister&&state.payment)return
 // Enter evaluates the expression even when a clicked keypad button still has focus.
 if(event.key==='Enter'&&event.target.closest('button')&&!event.target.closest('.calculator'))return
 const digit=/^\d$/.test(event.key)
 const key=digit?event.key:calculatorKeys[event.key]
 if(!key)return
 if(dock.inert||dock.classList.contains('till')){
  if(!digit&&key!=='.')return
  showDock('solo')
 }
 event.preventDefault()
 event.stopPropagation()
 clearTimeout(hideTimer)
 playKeySound()
 action('key'+key)
 const pressed=dock.querySelector(`[data-act="key${key}"]`)
 if(pressed&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  pressed.animate([{transform:'translateY(2px)',filter:'brightness(.85)'},{transform:'none',filter:'none'}],120)
 }
},true)
document.addEventListener('pointerdown',event=>{
 clearTimeout(revealTimer)
 if(previewOpen()&&!zoom.contains(event.target))zoom.close()
 if(!dock.inert&&!dock.contains(event.target)&&!event.target.closest(dockHandle)&&!cashDrag)hideDock()
})
