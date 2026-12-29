// UI shell: generic HTML builders, the zoom drawer/show() helper, calculator/cash-drawer
// dock markup and hover/keyboard handlers. Loaded early because every screen uses
// button()/show()/money(). Globals used elsewhere: dock, showDock(), hideDock(), values.
// Relies on drag.js and other shop globals (coins, changeTray(), registerPanel()) at call time.
// Builds a button with a data-act action id; disabled buttons get the disabled attribute.
function button(text,action,cls='',disabled=false){
 return `<button data-act="${action}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`
}
// Builds a label/value row used by reports, cash summaries and invoices.
const row=(a,b)=>`<div class="row"><span>${a}</span>${b}</div>`
// Shortcut for a primary-styled button.
const primary=(v,k)=>button(v,k,'primary')
// Opens a zoom panel/tool with a heading and body; hideDock() runs first, then syncWait().
// preview=true opens a non-modal preview via zoom.show(), otherwise zoom.showModal().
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
 syncWait()
}
// Cash denominations available without a register.
const values=[100,50,20,10,5,1,.50,.25,.10,.05,.01]
// Full drawer denominations including 1000/500/200 notes when hasRegister is owned.
const registerValues=[1000,500,200,...values]
// Formats a denomination label (centavos below 1, pesos otherwise).
const denomination=v=>v<1?cents(v)+'¢':pesos(v)
// Use the same plain, color-coded paper on the counter and in the player's hand.
function pesoSheet(value,showAmount=true){
 const color=({20:'#ffbb69',50:'#ff9e99',100:'#cfb1ec',200:'#a9da8b',500:'#ffdf77',1000:'#8ec6ec'})[value]
 return p('M2 7Q36 0 80 5T158 4L157 63L148 73Q116 77 79 72T3 74Z',color,1.4,'#49372b')+
  p('M8 12Q38 5 80 10T152 10L151 65Q124 72 80 67T9 68Z','none',2,'#fff6cb')+
  p('M147 73L147 62L157 63Z','#fff5db',1,'#70483e')+
  (showAmount?e(80,38,48,25,'#fff7d894',0)+
   txt(80,49,denomination(value),value>=1000?23:32,'round','#462d27'):'')
}
// The register holds notes end-on. Leave a readable amount below the clip.
function paperMoney(value,upright=false){
 const sheet=pesoSheet(value,!upright)
 return `<svg aria-hidden="true" class="paperMoney" viewBox="${upright?'0 0 76 160':'0 0 160 76'}" preserveAspectRatio="none" stroke-linejoin="round">`+
  (upright?g(0,160,sheet,'rotate(-90)')+r(2,115,72,31,'#fff9e1dd',2,0)+
   txt(38,137,denomination(value),value>=1000?18:23,'round','#352419'):sheet)+'</svg>'
}
// Builds a draggable money button with pile styling, data-value and aria label.
function money(value,count=0,disabled=false,upright=false){
 const label=count?`Return ${pesos(value)} to drawer`:`Drag ${pesos(value)} to tray`
 const depth=Math.min(4,(count||5)-1)
 const layers=many(depth,j=>`0 ${4*j+2}px var(--edge),0 ${4*j+4}px #4c291b,`)
 const face=value>=20&&!count&&upright!==null?paperMoney(value,upright):denomination(value)
 return `<button class="money ${value>=20?'bill':value<1?'coin centavo':'coin'}" style="--pile:${layers}0 ${4*depth+3}px 2px #34190c99;--depth:${4*depth}px" data-value="${value}" aria-label="${label}" title="${label}" ${disabled?'disabled':''}>${face}${count>1?`<sup>×${count}</sup>`:''}</button>`
}
// Markup for the change tray: total and grouped notes/coins currently in coins[].
function changeTray(){
 const pieces=(state.hasRegister?registerValues:values).map(v=>moneyStack(v)).join('')
 return `<div class="trayAmount">Change tray · ${pesos(changeTotal())}</div><div class="pieces">${pieces||'<small>Drag money here</small>'}</div>`
}
// Returns a money button for one denomination if any of it is in the change tray.
function moneyStack(v){
 const count=coins.filter(c=>c===v).length
 return count?money(v,count):''
}
// Markup for the calculator display and keypad (data-act="key..." buttons).
function calculatorPad(){
 return `<div class="calculator"><div class="display" aria-live="polite">${expr||0}</div>
   <div class="keys">${[...'789÷456×123−0','00','.','+','C'].map(k=>button(k,'key'+k)).join('')}
   <button type="button" data-act="keyerase" aria-label="Backspace" title="Backspace">
    <svg width="28" height="22" viewBox="0 0 28 22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
     <path d="M9 2H24Q26 2 26 4V18Q26 20 24 20H9L2 11Z M13 7L21 15M21 7L13 15"/>
    </svg>
   </button>${button('=','key=')}
  </div></div>`
}
// Markup for the customer's order slip: unique tray items with qty and price.
function orderSlip(){
 const lines=[...new Set(state.tray)].map(i=>`<div><span>${state.tray.filter(v=>v===i).length}× ${saleName(i)}</span><b>${pesos(salePrice(i))}</b></div>`).join('')
 return `<aside class="slip"><strong>Listahan</strong><div><small>Qty · Item</small><small>Each</small></div>${lines||'<small>No items on the table</small>'}<div class="blank">Total <span>₱ ______</span></div></aside>`
}
// Each pile has one draggable face, even when the drawer shows loose notes beneath it.
function cashSlot(v,limit=Infinity,upright=false){
 return `<div class="cashSlot ${v>=20?'noteSlot':v<1?'smallSlot':'coinSlot'}">${money(v,0,v>limit,upright)}</div>`
}
// The calculator cabinet has two rear pockets and a shared front well.
// Keep a single drop target so money can be returned anywhere in the drawer.
function woodenDrawer(){
 const [hundred,fifty,twenty,...change]=values
 return `<div class="keys woodenDrawer" role="group" aria-label="Cash drawer">
  <div class="rearPocket">${cashSlot(hundred)}</div>
  <div class="rearPocket">${cashSlot(fifty)}</div>
  <div class="frontPocket">${cashSlot(twenty)}${change.map(v=>cashSlot(v)).join('')}</div>
 </div>`
}
// Register and payout denominations above the available balance are disabled.
function cashSlots(slots,limit=Infinity,upright=null){
 return `<div class="keys" role="group" aria-label="Cash drawer">${slots.map(v=>cashSlot(v,limit,upright)).join('')}</div>`
}
// Markup for the cash drawer section: heading, slots, change tray and confirm/summary button.
const cashInstructions='Tap to stack, then drag to the tray. Drag back to return.'
function cashDrawer(checkout,automatic=false){
 const heading=checkout?row('Payment received',pesos(state.payment)):row('Cash Box',pesos(state.cash))
 const collapsible=checkout||!automatic
 return `<div class="drawer${collapsible?' checkoutDrawer':''}">${automatic?'':heading}
   ${automatic?cashSlots(registerValues,Infinity,true):woodenDrawer()}
   ${collapsible?'<button type="button" class="cashToggle" aria-label="Cash drawer" aria-expanded="false"></button>':''}
  <div class="changeTray" role="group" aria-label="Change tray" aria-live="polite">${changeTray()}</div>
   <small class="cashHint">${cashInstructions}</small>
  ${checkout?primary('Confirm payment','sell'):automatic?primary('Close drawer','closeRegisterDrawer'):primary('Cash summary','cash')}</div>`
}
// Keep the same money buttons and tray mounted while switching views.
function revealCash(toggle,open){
 if(!toggle||cashDrag)return
 if(!open&&cashPick)clearCashPick()
 toggle.setAttribute('aria-expanded',String(open))
 toggle.parentElement.classList.toggle('cashExpanded',open)
}
dock.addEventListener('click',event=>{
 const toggle=event.target.closest('.cashToggle')
 if(toggle)revealCash(toggle,event.pointerType==='mouse'||toggle.getAttribute('aria-expanded')!=='true')
})
dock.addEventListener('pointerover',event=>{
 if(event.pointerType==='mouse'&&!event.buttons&&event.target.matches('.cashToggle[aria-expanded=false]'))revealCash(event.target,true)
})
dock.addEventListener('pointerout',event=>{
 if(event.pointerType!=='mouse'||event.buttons||cashPick)return
 const drawer=event.target.closest('.cashExpanded')
 if(drawer&&!drawer.contains(event.relatedTarget))revealCash(drawer.querySelector('.cashToggle'),false)
})
// Combines calculator pad and cash drawer into the register markup.
function register(checkout){
 return `<div class="register">${calculatorPad()}${cashDrawer(checkout)}</div>`
}
// Timers/handle shared by dock hover-reveal and auto-tuck logic.
let revealTimer,hideTimer,hoverHandle
let dockPull=null
function resetPull(){
 if(!dockPull)return
 dockPull=null
 dock.classList.remove('pulling')
 dock.style.removeProperty('transform')
}
// Use the existing readouts for pulling. Money, keys and scrollable
// drawer contents keep their own touch behavior.
dock.addEventListener('pointerdown',event=>{
 if(dock.inert||dockPull||cashDrag||!event.isPrimary||event.button!==0)return
 const handle=event.target.closest('.display,.tillHead,.dockBar,.drawer>.row,.slip strong,.cashHint,.trayAmount')
 if(!handle||event.target.closest('button'))return
 clearTimeout(hideTimer)
 handle.setPointerCapture(event.pointerId)
 dockPull={id:event.pointerId,x:event.clientX,y:event.clientY,scale:dock.getBoundingClientRect().width/dock.offsetWidth}
})
dock.addEventListener('pointermove',event=>{
 if(dockPull?.id!==event.pointerId)return
 const dy=event.clientY-dockPull.y
 if(!dockPull.moved){
  if(dy<6||dy<Math.abs(event.clientX-dockPull.x))return
  dockPull.moved=true
  dock.classList.add('pulling')
 }
 if(!reducedMotion.matches)dock.style.transform=`translateY(${Math.max(0,dy)/dockPull.scale}px)`
})
dock.addEventListener('pointerup',event=>{
 if(dockPull?.id!==event.pointerId)return
 const dy=event.clientY-dockPull.y
 const dx=Math.abs(event.clientX-dockPull.x)
 if(dy>=42&&dy>dx)hideDock()
 else resetPull()
})
for(const type of ['pointercancel','lostpointercapture'])dock.addEventListener(type,event=>{
 if(dockPull?.id===event.pointerId)resetPull()
})
// Hides the bottom calculator/cash dock (marks it inert and clears dock timers).
function hideDock(){
 resetPull()
 if(cashPick&&dock.contains(cashPick.source))clearCashPick()
 clearTimeout(revealTimer)
 clearTimeout(hideTimer)
 hoverHandle=null
 if(!dock.inert&&dock.classList.contains('till')&&dock.querySelector('.drawer'))playDrawerSound(true)
 dock.inert=true
 dock.classList.remove('shown')
}
// Opens the bottom dock for calculator/cash/register prep; forces 'pay' while state.payment is set.
function showDock(id){
 if(state.walkout||state.haunt||state.threat||hauntOmen)return
 clearTimeout(revealTimer)
 clearTimeout(hideTimer)
 if(state.payment)id='pay'
 if(!dock.inert&&tool===id)return
 if(!dock.inert)hideDock()
 zoom.close()
 dock.scrollTop=0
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
 dock.innerHTML=orderSlip()+
  `<div class="toolBody">${toggle?`<div class="dockBar">${toggle}</div>`:''}
   ${solo?calculatorPad():register(id==='pay')}</div>`
 dock.inert=false
 dock.classList.add('shown')
}
// Schedules hiding the dock/preview after a short delay unless hovered, focused or dragging cash.
function tuckAway(){
 clearTimeout(hideTimer)
 if(!dock.inert&&state.hasRegister&&(state.payment||dock.querySelector('.drawer')))return
 hideTimer=setTimeout(()=>{
  if(previewOpen()){
   if(!zoom.matches(':hover')&&!zoom.querySelector('input:focus,section :focus-visible'))zoom.close()
  }else if(!cashDrag&&!dock.matches(':hover')&&!dock.querySelector(':focus-visible'))hideDock()
 },320)
}
// Selectors for handles that reveal the bottom dock on hover.
const dockHandle='[data-id="calc"],[data-id="cabinet"]'
// Selectors for handles that open a zoom preview on hover (dock tools plus phone/book/prices).
const toolHandle=dockHandle+',[data-id="phone"],[data-id="book"],[data-id="prices"]'
// True when zoom is open in non-modal preview mode.
const previewOpen=()=>zoom.open&&!zoom.matches(':modal')
// Returns whether hovering a tool handle may open a preview right now (blocked during payments/events).
function canPreview(handle){
 if(state.riderPayment||handle.hasAttribute('data-roach-blocked'))return false
 // Editing requires a click so moving the mouse away cannot discard a draft.
 if(handle.dataset.id==='prices'&&canEditPrices())return false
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
// Maps physical keyboard keys to calculator key action suffixes.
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
 if(!dock.inert)revealCash(dock.querySelector('.cashExpanded .cashToggle'),false)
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
