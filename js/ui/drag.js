// Pointer drag-and-drop for products, bags, parcels, payments and cash notes.
// Defines drag/bundle/cashDrag guards read by calculator.js, staff.js and visitors.js;
// registers global pointer/click/keyboard listeners at load. Calls action(), moveRiderCash(),
// placePayout(), restoreStock(), payHoldaper() and other shop handlers.
let drag=null,blockClick=false
// A selection belongs to one order. Stock and packaging change only on a valid sale.
let bundle=null
// SVG markup for the "n×" badge shown while picking or dragging multiple units.
function quantityBadge(n,x,y){
 return `<g class="quantityBadge" pointer-events="none">${g(x,y,
  r(-33,-22,66,44,'#a33124',18,3)+txt(0,10,n+'×',29,'pack','white'))}</g>`
}
// Removes the multi-unit selection ghost, tray highlights and quantity badges.
function clearBundle(){
 bundle?.ghost?.remove()
 if(bundle?.ghost)shop.querySelector('#tray')?.classList.remove('ready','over')
 bundle=null
 shop.querySelectorAll('[data-id] .quantityBadge').forEach(b=>b.remove())
}
// Moves the selection ghost with the pointer and toggles tray ready/over highlights.
function moveBundle(event){
 if(!bundle?.ghost||drag?.ghost)return
 const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(shop.getScreenCTM().inverse())
 const offset=event.clientX>innerWidth-90?-65:65
 bundle.ghost.setAttribute('transform',`translate(${point.x+offset} ${point.y-35}) rotate(-6) scale(.8)`)
 const tray=shop.querySelector('#tray')
 tray.classList.toggle('ready',!roomOpen)
 tray.classList.toggle('over',!roomOpen&&overTray(event))
}
// Starts/increments a multi-unit selection for product i on click (mouse) or tap (touch, qty>1).
// Returns true when the click was consumed by selection rather than a normal add.
function selectUnits(el,event){
 const i=Number(el.dataset.id.slice(3))
 const mouse=event.pointerType==='mouse'
 if(!state.open||storageOpen||state.delivery||state.riderPayment||state.threat||state.haunt||state.walkout||state.acashVisit||
    state.payment||state.cashOffer||state.qrOffer||state.feedback||state.handover||state.billVisit||!state.order.length||remainingUnits(i)<1)return false
 if(!mouse&&!state.order.some(([id,qty])=>id===i&&qty>1))return false
 const n=bundle?.order===state.order&&bundle.i===i?bundle.n+1:1
 if(n>remainingUnits(i))return true
 const items=state.tray.concat(Array(n).fill(i))
 if(packingCount(items)>6||pouches(items)>state.plastic){
  message(packingCount(items)>6?'Table full. Tap an item to remove it.':'Out of tingi plastic. Restock with the phone.')
  return true
 }
 clearBundle()
 bundle={i,n,order:state.order,source:el}
 if(mouse){
  const ghost=bundle.ghost=document.createElementNS(shop.namespaceURI,'g')
  ghost.id='cursorProduct'
  ghost.setAttribute('aria-hidden','true')
  ghost.innerHTML=icon(i)+quantityBadge(n,35,-55)
  shop.append(ghost)
  moveBundle(event)
  playProductSound(i)
  return true
 }
 const box=el.getBBox()
 el.insertAdjacentHTML('beforeend',quantityBadge(n,box.x+box.width-24,box.y+25))
 return true
}
document.addEventListener('pointermove',moveBundle)
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&bundle){event.stopImmediatePropagation();clearBundle()}
},true)
shop.addEventListener('contextmenu',event=>{
 if(bundle){event.preventDefault();clearBundle()}
})
// Drops a multi-unit selection onto the tray, running action(id,n) only if still valid.
function placeBundle(id,selection){
 clearBundle()
 if(selection.order===state.order&&selection.n<=remainingUnits(selection.i))action(id,selection.n)
}
document.addEventListener('pointerdown',event=>{
 if(!event.isPrimary||event.button!==0)return
 blockClick=false
 if(state.riderPayment||activePatrol())return
 const acashCash=acceptedAcashOrder()&&state.acashVisit.stage==='cash'
 if(state.acashVisit&&!acashCash||state.walkout||state.haunt||hauntOmen)return
 if(state.threat){
  // Money for the holdaper is dragged straight out of the cabinet. A robber still
  // gets his requested item dragged to the table like any other order.
  if(state.threat.kind==='holdaper'){
   if(state.threat.remaining<=demandSeconds){
    const bill=event.target.closest('[data-id^="holdap"]')
    if(bill)drag={id:bill.dataset.id,pointer:event.pointerId,x:event.clientX,y:event.clientY,note:Number(bill.dataset.id.slice(6))}
   }
   return
  }
 }
 if(state.qrOffer){
  if(event.target.closest('[data-id="phone"]'))
   drag={id:'phone',pointer:event.pointerId,x:event.clientX,y:event.clientY}
  return
 }
 if(state.cashOffer){
  if(event.target.closest('[data-id="customerCash"]')){
   drag={id:'customerCash',pointer:event.pointerId,x:event.clientX,y:event.clientY}
  }
  return
 }
 if(state.feedback<0&&drawerOpen){
  const piece=event.target.closest('[data-id^="repay"]')
  if(piece)drag={id:piece.dataset.id,pointer:event.pointerId,x:event.clientX,y:event.clientY}
  return
 }
 if(state.payment||state.feedback||state.billVisit)return
 if(state.handover){
  const unit=event.target.closest('#tray [data-id^="give"]')
  if(unit)drag={id:unit.dataset.id,pointer:event.pointerId,x:event.clientX,y:event.clientY,give:unit}
  return
 }
 const source=event.target.closest(state.delivery?'[data-id="parcel"]':storageOpen?'[data-id^="stored"],[data-id^="buy"]':'[data-id^="buy"],[data-id="bags"],[data-id="feedCat"]')
 if(!source)return
 const id=source.dataset.id
 if(id==='feedCat'&&event.pointerType!=='mouse')source.focus({preventScroll:true})
 if(id==='feedCat'&&(!state.catFood||state.catFedDay===state.day))return
 if(bundle&&id!=='buy'+bundle.i)clearBundle()
 drag={id,pointer:event.pointerId,x:event.clientX,y:event.clientY,parcel:id==='parcel'?source:null,stored:id.startsWith('stored')?Number(id.slice(6)):null,
  drawer:id==='bags'?source.closest('.packDrawer'):id==='feedCat'?source:null}
 if(id.startsWith('buy')){
  drag.order=state.order
  if(bundle?.source===source)drag.selection=bundle
  else if(bundle)clearBundle()
 }
})
// Hit-tests delivery/storage drop targets (slots, supplies, fridge, buy buttons) under the pointer.
function deliveryTarget(event){
 return document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-id^="slot"],[data-id="supplies"],[data-id="storeParcel"],[data-id="fridge"],[data-id^="buy"]')
}
// True when the pointer is over the tray (or the portrait table during positive feedback).
function overTray(event){
 const fullTable=shop.classList.contains('portrait')&&!(state.feedback<0)
 const box=shop.querySelector(fullTable?'#portraitTable > rect':'#tray').getBoundingClientRect()
 return event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top&&event.clientY<=box.bottom
}
// True when the pointer is over the money cabinet (or register calc when owned).
function overCabinet(event){
 const id=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-id]')?.dataset.id
 return id==='cabinet'||(state.hasRegister&&id==='calc')
}
// True when the pointer is inside the given customer-facing drop box (default #customerDrop).
function overCustomer(event,selector='#customerDrop'){
 const target=document.querySelector(selector)
 if(!target)return false
 const box=target.getBoundingClientRect()
 return event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top&&event.clientY<=box.bottom
}
// True when the pointer is over the robber's drop zone during a hold-up.
function overHoldaper(event){
 return !!document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-id="dropHoldap"]')
}
// Picks the pickup/money sound effect matching what started being dragged.
function playDragSound({id,stored,parcel,give,note}){
 if(id==='feedCat')return playPickupSound(bagSound)
 if(id==='phone')return
 if(note!=null)return playMoneySound(note)
 if(id==='customerCash')return playMoneySound(state.cashOffer)
 if(id.startsWith('repay'))return playMoneySound(Number(id.slice(5)))
 if(id==='bags')return playPickupSound(bagSound)
 if(give){
  if(needsBag(state.tray))return playPickupSound(plasticSound)
  const unit=trayUnits(state.tray)[Number(id.slice(4))]
  return unit.sweets?playPickupSound(sweetsSound):playProductSound(unit.v)
 }
 if(parcel){
  const batch=state.delivery[0]
  return batch.kind==='product'?playProductSound(batch.i):playPickupSound(plasticSound)
 }
 playProductSound(stored??Number(id.slice(3)))
}
document.addEventListener('pointermove',event=>{
 if(!drag||event.pointerId!==drag.pointer)return
 const {clientX:x,clientY:y}=event
 if(!drag.ghost){
  if(Math.hypot(x-drag.x,y-drag.y)<6)return
  blockClick=true
  if(drag.selection)clearBundle()
  if(roomOpen&&drag.id.startsWith('buy')){
   const id=Number(drag.id.slice(3))
   setRoom(false)
   if(!inCooler(id)&&!state.threat)frontTargets(id)
  }
  shop.setPointerCapture(event.pointerId)
  document.body.classList.add('dragging')
  if(drag.stored!=null&&!isSnack(drag.stored))shop.classList.add('lowerOnly')
  drag.ghost=document.createElementNS(shop.namespaceURI,'g')
  drag.ghost.id='carry'
  drag.ghost.innerHTML=drag.id==='feedCat'?catFoodCan():drag.id==='phone'?phone():drag.id==='customerCash'?tenderArt(state.cashOffer):drag.note!=null?tenderArt(drag.note):drag.stored!=null?displayArt(drag.stored):drag.parcel?g(0,93,drag.parcel.innerHTML):drag.give?[...drag.give.children].filter(node=>node.localName!=='title').map(node=>node.outerHTML).join('')
   :drag.id.startsWith('repay')?changePiece(Number(drag.id.slice(5))):drag.id==='bags'?bagIcon():icon(Number(drag.id.slice(3)))
  if(drag.selection)drag.ghost.innerHTML+=quantityBadge(drag.selection.n,35,-55)
  shop.append(drag.ghost)
  drag.drawer?.classList.add('open')
  playDragSound(drag)
  if(drag.id==='feedCat'){
   drag.cat=shop.querySelector('#catScene[data-present=true] .catSeated')
   drag.cat?.classList.add('hungry')
  }else if(!drag.parcel&&!storageOpen&&drag.id!=='customerCash'&&drag.id!=='phone'&&drag.note==null)shop.querySelector('#tray').classList.add('ready')
  if(drag.id.startsWith('buy')&&!inCooler(Number(drag.id.slice(3))))shop.querySelector('#stockDrawer').classList.add('ready')
 }
 // A touch device can report several moves between frames. Keep the latest
 // position for drawing; finishDrag still checks the actual release point.
 drag.move=event
 if(drag.frame==null)drag.frame=requestAnimationFrame(drawDrag)
})
// Per-frame drag drawing: positions the ghost and updates drop-target highlight classes.
function drawDrag(){
 drag.frame=null
 const event=drag.move
 const {clientX:x,clientY:y}=event
 const point=new DOMPoint(x,y).matrixTransform(shop.getScreenCTM().inverse())
 const tray=shop.querySelector('#tray')
 if(drag.id==='feedCat'){
  drag.cat?.classList.toggle('over',overCat(event,drag.cat))
 }else if(drag.note!=null){
  shop.querySelector('[data-id="dropHoldap"]')?.classList.toggle('over',overHoldaper(event))
 }else if(drag.id==='phone'){
  shop.querySelector('#customerQR')?.classList.toggle('over',overCustomer(event,'#customerQR'))
 }else if(drag.id==='customerCash'){
  shop.querySelector('[data-id="cabinet"]').classList.toggle('over',overCabinet(event))
 }else if(drag.parcel||drag.stored!=null){
  // Pointer capture sends moves to the shop even when the parcel crosses a tab.
  const under=document.elementFromPoint(x,y)
  if(under?.closest('[data-id="roomOpen"]'))setRoom(true)
  else if(under?.closest('[data-id="roomBack"]'))setRoom(false)
  const edge=under?.closest('.meshSide')
  const side=edge?.dataset.side||pinnedMesh
  if(shop.querySelector('.meshSide.expanded')?.dataset.side!==(side||undefined))showMesh(side)
  const target=deliveryTarget(event)?.querySelector('.stockTarget')
  if(target!==drag.target){
   drag.target?.classList.remove('over')
   target?.classList.add('over')
   drag.target=target
  }
 }else if(drag.give){
  tray.classList.remove('over')
  document.querySelector('#customerDrop')?.classList.toggle('over',overCustomer(event))
 }else{
  tray.classList.toggle('over',!storageOpen&&overTray(event))
  if(drag.id.startsWith('buy')&&!inCooler(Number(drag.id.slice(3))))shop.querySelector(storageOpen?'#openStock':'#stockDrawer').classList.toggle('over',!!document.elementFromPoint(x,y)?.closest('#stockDrawer,#openStock'))
 }
 drag.ghost.setAttribute('transform',`translate(${point.x} ${point.y-15}) rotate(-7) scale(.8)`)
}
function overCat(event,cat){
 if(!cat?.isConnected)return false
 const b=cat.getBoundingClientRect()
 return event.clientX>=b.left-12&&event.clientX<=b.right+12&&event.clientY>=b.top-12&&event.clientY<=b.bottom+12
}
// Ends an item drag (pointerup/cancel/lost capture), cleans highlights and dispatches the drop.
function finishDrag(event){
 if(event.type==='lostpointercapture'&&event.target!==shop)return
 if(!drag||event.pointerId!==drag.pointer)return
 const current=drag
 drag=null
 if(!current.ghost)return
 if(!roomOpen&&roomPush)roomPush.finish()
 if(current.frame!=null)cancelAnimationFrame(current.frame)
 current.ghost.remove()
 current.drawer?.classList.remove('open')
 document.body.classList.remove('dragging')
 if(current.id==='feedCat'){
  current.cat?.classList.remove('hungry','over')
  if(event.type==='pointerup'){
   if(overCat(event,current.cat))action('dropCatFood')
   else message(current.cat?'Drag the can to the cat at the window.':'Feed the cat at the open window between 8 AM and 7 PM.')
  }
  return
 }
 shop.classList.remove('lowerOnly')
 document.querySelector('#tray').classList.remove('ready','over')
 document.querySelector('#customerDrop')?.classList.remove('over')
 shop.querySelector('#stockDrawer').classList.remove('ready','over')
 shop.querySelector('#openStock')?.classList.remove('over')
 document.querySelector('[data-id="dropHoldap"]')?.classList.remove('over')
 if(movingStock!=null){
  const target=deliveryTarget(event)?.dataset.id||''
  const id=movingStock
  frontTargets(null)
  if(event.type==='pointerup'&&/^slot\d+$/.test(target))return moveToFront(id,Number(target.slice(4)))
 }
 if(current.note!=null){
  if(event.type==='pointerup'&&overHoldaper(event))payHoldaper(current.note)
  return
 }
 if(current.id==='phone'){
  shop.querySelector('#customerQR')?.classList.remove('over')
  if(event.type==='pointerup'&&overCustomer(event,'#customerQR'))action('scanQR')
  return
 }
 if(current.id==='customerCash'){
  shop.querySelector('[data-id="cabinet"]').classList.remove('over')
  if(event.type==='pointerup'&&overCabinet(event))collectCash()
  return
 }
 if(event.type==='pointerup'&&current.id.startsWith('buy')&&document.elementFromPoint(event.clientX,event.clientY)?.closest('#stockDrawer,#openStock')){
  return action('storeItem'+current.id.slice(3))
 }
 if(current.parcel||current.stored!=null){
  hideMeshSoon()
  shop.querySelector('.stockTarget.over')?.classList.remove('over')
  if(event.type!=='pointerup')return
  const target=deliveryTarget(event)?.dataset.id||''
  if(current.stored!=null)return restoreStock(current.stored,target)
  if(state.delivery)action(target)
  return
 }
 if(storageOpen)return
 if(event.type==='pointerup'&&current.give){
  if(overCustomer(event))action('handover')
  return
 }
 if(event.type==='pointerup'&&overTray(event)){
  origin=`${event.clientX-innerWidth/2}px ${event.clientY-innerHeight/2}px`
  if(current.order&&current.order!==state.order)return
  if(current.selection)return placeBundle(current.id,current.selection)
  action(current.id==='bags'?'dropBag':current.id)
 }
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,finishDrag)
document.addEventListener('click',event=>{
 if(blockClick&&event.detail){
  event.preventDefault();event.stopImmediatePropagation();blockClick=false
 }
},true)
// Some touch browsers suppress the next click immediately after a drag.
shop.addEventListener('touchend',event=>{
 const control=event.target.closest('[data-id="backToMenu"],[data-id="toggleLights"]')
 if(!control||event.touches.length||!event.cancelable)return
 const {clientX,clientY}=event.changedTouches[0]
 if(!control.contains(document.elementFromPoint(clientX,clientY)))return
 event.preventDefault()
 action(control.dataset.id)
},{passive:false})
function petCat(target){
 const cat=target.closest('.catSeated')
 if(!cat||cat.matches('.eating,.purring')||!cat.closest('#catScene[data-present=true]')||
    cat.closest('.catArrival,.catDeparture')||roomOpen||shop.querySelector('.catHunt'))return
 customerVoice.purr()
 cat.classList.add('purring')
 setTimeout(()=>cat.classList.remove('purring'),1600)
}
shop.addEventListener('click',event=>{
 if(event.target.matches('.petCat'))return petCat(event.target)
 if(bundle&&!roomOpen&&overTray(event))return placeBundle('buy'+bundle.i,bundle)
 const el=event.target.closest('[data-id]')
 if(!el)return
 if(el.dataset.id.startsWith('repay'))return
 if(el.dataset.id.startsWith('buy')&&selectUnits(el,event))return
 if(bundle)clearBundle()
 origin=`${event.clientX-innerWidth/2}px ${event.clientY-innerHeight/2}px`
 action(el.dataset.id)
})
shop.addEventListener('keydown',event=>{
 if(['Enter',' '].includes(event.key)&&event.target.matches('.petCat')){
  event.preventDefault()
  if(!event.repeat)petCat(event.target)
  return
 }
 if(['Enter',' '].includes(event.key)&&event.target.dataset.id){
  event.preventDefault()
  const id=event.target.dataset.id
  if(id==='feedCat')return action('dropCatFood')
  if(id==='customerCash')return collectCash()
  if(id==='phone'&&state.qrOffer)return action('scanQR')
  if(id==='bags'){
   const before=state.bags
   action('dropBag')
   if(state.bags<before)playPickupSound(bagSound)
   return
  }
  action(id.startsWith('give')?'handover':id)
 }
})
// Active cash-note drag state ({source,target,id,x,y,ghost}); shared with calculator.js hover logic.
let cashDrag=null
// Clones a money button into a floating body-level ghost that follows the pointer.
function floatingMoney(source){
 const piece=source.cloneNode(true)
 piece.querySelector('sup')?.remove()
 if(piece.classList.contains('bill'))piece.innerHTML=paperMoney(Number(source.dataset.value))
 piece.removeAttribute('style')
 piece.removeAttribute('title')
 piece.classList.add('movingCash')
 piece.setAttribute('aria-hidden','true')
 piece.tabIndex=-1
 document.body.append(piece)
 return piece
}
// Centers a floating cash ghost on (x,y), flipping above/below and clamping to the viewport.
function positionMoney(piece,x,y,offset){
 const margin=piece.classList.contains('bill')?65:34
 const left=Math.max(margin,Math.min(innerWidth-margin,x))
 const top=y-offset<34?y+offset:y-offset
 piece.style.transform=`translate3d(${left}px,${top}px,0) translate(-50%,-50%) rotate(-6deg)`
}
// Applies a cash drop: adds/removes notes in coins[] (update dock) or routes to rider/payout.
function moveMoney(source,n=1){
 if(!source.isConnected||source.disabled)return
 const value=Number(source.dataset.value)
 const returning=source.closest('.changeTray')
 if(payoutPanel.contains(source))return state.riderPayment?moveRiderCash(value,returning,n):placePayout(value,returning,n)
 const hint=dock.querySelector('.cashHint')
 if(returning){
  const index=coins.indexOf(value)
  if(index<0)return
  coins.splice(index,1)
 }else{
  if(rounded(changeTotal()+value*n)>rounded(state.cash+state.payment)){
   hint.textContent='Not enough cash in the drawer.'
   return
  }
  coins.push(...Array(n).fill(value))
 }
 if(state.payment)state.pendingChange=coins
 hint.textContent=cashInstructions
 dock.querySelector('.changeTray').innerHTML=changeTray()
}
// A stack is only a selection until the player drops it on the tray.
let cashPick=null
function clearCashPick(){
 if(!cashPick)return
 cashPick.source.removeAttribute('data-quantity')
 cashPick.source.querySelector('sup')?.remove()
 cashPick.target.classList.remove('cashReady')
 cashPick.ghost?.remove()
 if(cashPick.frame!=null)cancelAnimationFrame(cashPick.frame)
 document.removeEventListener('pointermove',followCashPick)
 cashPick=null
}
function drawMoney(selection,event,offset){
 selection.move=event
 if(selection.frame==null)selection.frame=requestAnimationFrame(()=>{
  const move=selection.move
  if(selection===cashDrag)selection.target.classList.toggle('cashOver',inCashTarget(move))
  positionMoney(selection.ghost,move.clientX,move.clientY,offset)
  selection.frame=null
 })
}
function followCashPick(event){
 if(!cashPick.source.isConnected)return clearCashPick()
 drawMoney(cashPick,event,54)
}
function pickMoney(source,target,event){
 const n=(cashPick?.n||0)+1
 const due=payoutPanel.contains(source)?state.riderPayment?riderDue():payoutDue():state.cash+state.payment-changeTotal()
 if(cents(n*Number(source.dataset.value))>cents(due))return message('That stack exceeds the available amount.')
 cashPick??={source,target}
 cashPick.n=n
 source.dataset.quantity=n
 let badge=source.querySelector('sup')
 if(!badge)source.append(badge=document.createElement('sup'))
 badge.textContent='×'+n
 target.classList.add('cashReady')
 if(event.pointerType==='mouse'){
  if(!cashPick.ghost){
   cashPick.ghost=floatingMoney(source)
   cashPick.ghost.append(document.createElement('sup'))
   document.addEventListener('pointermove',followCashPick)
  }
  cashPick.ghost.lastChild.textContent=badge.textContent
  followCashPick(event)
 }
}
document.addEventListener('pointerdown',event=>{
 if(cashPick&&event.target.closest('.cashSlot')?.querySelector('.money')!==cashPick.source&&!cashPick.target.contains(event.target))clearCashPick()
},true)
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&cashPick){clearCashPick();event.stopImmediatePropagation()}
},true)
window.addEventListener('blur',clearCashPick)
// Begins a cash-note drag from a .money button in the dock or payout panel.
function startCashDrag(event){
 const source=event.target.closest('.money')||event.target.closest('.cashSlot')?.querySelector('.money')
 if(!source||source.disabled||cashDrag||!event.isPrimary||event.button!==0)return
 const target=event.currentTarget.querySelector(source.closest('.changeTray')?'.drawer .keys':'.changeTray')
 if(cashPick?.target.contains(source))return
 source.setPointerCapture(event.pointerId)
 cashDrag={source,target,id:event.pointerId,x:event.clientX,y:event.clientY,n:cashPick?.source===source?cashPick.n:1}
}
// True when the pointer is within the current cash drag's drop box.
function inCashTarget(event){
 const box=cashDrag.target.getBoundingClientRect()
 return event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top&&event.clientY<=box.bottom
}
// Handles cash pointer movement: spawns the ghost after a 5px threshold and highlights the target.
function moveCashDrag(event){
 if(!cashDrag||cashDrag.id!==event.pointerId)return
 const {clientX:x,clientY:y}=event
 if(!cashDrag.ghost){
  if(Math.hypot(x-cashDrag.x,y-cashDrag.y)<5)return
  cashDrag.ghost=floatingMoney(cashDrag.source)
  if(cashDrag.n>1)cashDrag.ghost.insertAdjacentHTML('beforeend',`<sup>×${cashDrag.n}</sup>`)
  clearCashPick()
  if(payoutPanel.contains(cashDrag.source))revealPayout(true)
  playMoneySound(Number(cashDrag.source.dataset.value))
  cashDrag.target.classList.add('cashReady')
  blockClick=true
 }
 drawMoney(cashDrag,event,event.pointerType==='mouse'?24:58)
}
// Ends a cash drag, calls moveMoney() if dropped on the target, and collapses payout/hover UI.
function finishCash(event){
 if(!cashDrag||cashDrag.id!==event.pointerId)return
 const {source,ghost,target,n}=cashDrag
 const valid=ghost&&event.type==='pointerup'&&inCashTarget(event)
 if(cashDrag.frame!=null)cancelAnimationFrame(cashDrag.frame)
 cashDrag=null
 ghost?.remove()
 target.classList.remove('cashReady','cashOver')
 if(valid)moveMoney(source,n)
 else if(!ghost&&event.type==='pointerup'&&source.isConnected&&!source.closest('.changeTray'))pickMoney(source,target,event)
 if(event.pointerType==='mouse'&&!payoutPanel.hidden&&!payoutPanel.querySelector('.drawer:hover'))revealPayout(false)
 if(event.pointerType==='mouse'&&!dock.matches(':hover'))tuckAway()
}
for(const surface of [dock,payoutPanel]){
 surface.addEventListener('pointerdown',startCashDrag)
 surface.addEventListener('pointermove',moveCashDrag)
 for(const type of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(type,finishCash)
}
payoutPanel.onclick=dock.onclick=event=>{
 if(cashPick&&cashPick.target.contains(event.target)){
  const {source,n}=cashPick
  clearCashPick()
  return moveMoney(source,n)
 }
 const moneyButton=event.target.closest('.money')
 if(moneyButton&&event.detail===0)return moveMoney(moneyButton)
 const control=event.target.closest('[data-act]')
 if(!control||control.disabled)return
 if(control.dataset.act.startsWith('plu'))return enterProductCode(control.dataset.act.slice(3))
 if(control.matches('.calculator button,.productKey'))playKeySound()
 action(control.dataset.act)
}
zoom.onclick=event=>{
 // Open a selected app in the regular dialog so it stays put while in use.
  if(previewOpen()&&event.target.matches('.appIcon,.phoneWeather,.book [data-act]'))zoom.close()
 if(event.target.dataset.act)return action(event.target.dataset.act)
 if(event.target.id==='close'||event.target===zoom)zoom.close()
}
