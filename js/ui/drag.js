let drag=null,blockClick=false
document.addEventListener('pointerdown',event=>{
 if(!event.isPrimary||event.button!==0)return
 blockClick=false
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
 const source=event.target.closest(state.delivery?'[data-id="parcel"]':storageOpen?'[data-id^="stored"],[data-id^="buy"]':'[data-id^="buy"],[data-id="bags"]')
 if(!source)return
 const id=source.dataset.id
 drag={id,pointer:event.pointerId,x:event.clientX,y:event.clientY,parcel:id==='parcel'?source:null,stored:id.startsWith('stored')?Number(id.slice(6)):null}
})
function deliveryTarget(event){
 return document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-id^="slot"],[data-id="supplies"],[data-id="storeParcel"],[data-id="fridge"],[data-id^="buy"]')
}
function overTray(event){
 const fullTable=shop.classList.contains('portrait')&&!(state.feedback<0)
 const box=shop.querySelector(fullTable?'#portraitTable > rect':'#tray').getBoundingClientRect()
 return event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top&&event.clientY<=box.bottom
}
function overCabinet(event){
 const id=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-id]')?.dataset.id
 return id==='cabinet'||(state.hasRegister&&id==='calc')
}
function overCustomer(event,selector='#customerDrop'){
 const target=document.querySelector(selector)
 if(!target)return false
 const box=target.getBoundingClientRect()
 return event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top&&event.clientY<=box.bottom
}
function overHoldaper(event){
 return !!document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-id="dropHoldap"]')
}
function playDragSound({id,stored,parcel,give,note}){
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
  shop.setPointerCapture(event.pointerId)
  document.body.classList.add('dragging')
  if(drag.stored!=null&&!isSnack(drag.stored))shop.classList.add('lowerOnly')
  drag.ghost=document.createElementNS(shop.namespaceURI,'g')
  drag.ghost.id='carry'
  drag.ghost.innerHTML=drag.id==='phone'?phone():drag.id==='customerCash'?tenderArt(state.cashOffer):drag.note!=null?tenderArt(drag.note):drag.stored!=null?displayArt(drag.stored):drag.parcel?g(0,93,drag.parcel.innerHTML):drag.give?[...drag.give.children].filter(node=>node.localName!=='title').map(node=>node.outerHTML).join('')
   :drag.id.startsWith('repay')?changePiece(Number(drag.id.slice(5))):drag.id==='bags'?bagIcon():icon(Number(drag.id.slice(3)))
  shop.append(drag.ghost)
  playDragSound(drag)
  if(!drag.parcel&&!storageOpen&&drag.id!=='customerCash'&&drag.id!=='phone'&&drag.note==null)shop.querySelector('#tray').classList.add('ready')
  if(drag.id.startsWith('buy')&&drag.id!=='buy'+iceId)shop.querySelector('#stockDrawer').classList.add('ready')
 }
 // A touch device can report several moves between frames. Keep the latest
 // position for drawing; finishDrag still checks the actual release point.
 drag.move=event
 if(drag.frame==null)drag.frame=requestAnimationFrame(drawDrag)
})
function drawDrag(){
 drag.frame=null
 const event=drag.move
 const {clientX:x,clientY:y}=event
 const point=new DOMPoint(x,y).matrixTransform(shop.getScreenCTM().inverse())
 const tray=shop.querySelector('#tray')
 if(drag.note!=null){
  shop.querySelector('[data-id="dropHoldap"]')?.classList.toggle('over',overHoldaper(event))
 }else if(drag.id==='phone'){
  shop.querySelector('#customerQR')?.classList.toggle('over',overCustomer(event,'#customerQR'))
 }else if(drag.id==='customerCash'){
  shop.querySelector('[data-id="cabinet"]').classList.toggle('over',overCabinet(event))
 }else if(drag.parcel||drag.stored!=null){
  // Pointer capture sends moves to the shop even when the parcel crosses a tab.
  const edge=document.elementFromPoint(x,y)?.closest('.meshSide')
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
  if(drag.id.startsWith('buy')&&drag.id!=='buy'+iceId)shop.querySelector(storageOpen?'#openStock':'#stockDrawer').classList.toggle('over',!!document.elementFromPoint(x,y)?.closest('#stockDrawer,#openStock'))
 }
 drag.ghost.setAttribute('transform',`translate(${point.x} ${point.y-15}) rotate(-7) scale(.8)`)
}
function finishDrag(event){
 if(event.type==='lostpointercapture'&&event.target!==shop)return
 if(!drag||event.pointerId!==drag.pointer)return
 const current=drag
 drag=null
 if(!current.ghost)return
 if(current.frame!=null)cancelAnimationFrame(current.frame)
 current.ghost.remove()
 document.body.classList.remove('dragging')
 shop.classList.remove('lowerOnly')
 document.querySelector('#tray').classList.remove('ready','over')
 document.querySelector('#customerDrop')?.classList.remove('over')
 shop.querySelector('#stockDrawer').classList.remove('ready','over')
 shop.querySelector('#openStock')?.classList.remove('over')
 document.querySelector('[data-id="dropHoldap"]')?.classList.remove('over')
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
shop.addEventListener('click',event=>{
 const el=event.target.closest('[data-id]')
 if(!el)return
 if(el.dataset.id.startsWith('repay'))return
 origin=`${event.clientX-innerWidth/2}px ${event.clientY-innerHeight/2}px`
 action(el.dataset.id)
})
shop.addEventListener('keydown',event=>{
 if(['Enter',' '].includes(event.key)&&event.target.dataset.id){
  event.preventDefault()
  const id=event.target.dataset.id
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
let cashDrag=null
function floatingMoney(source){
 const piece=source.cloneNode(true)
 piece.querySelector('sup')?.remove()
 piece.removeAttribute('style')
 piece.removeAttribute('title')
 piece.classList.add('movingCash')
 piece.setAttribute('aria-hidden','true')
 piece.tabIndex=-1
 document.body.append(piece)
 return piece
}
function positionMoney(piece,x,y,offset){
 const margin=piece.classList.contains('bill')?65:34
 const left=Math.max(margin,Math.min(innerWidth-margin,x))
 const top=y-offset<34?y+offset:y-offset
 piece.style.transform=`translate3d(${left}px,${top}px,0) translate(-50%,-50%) rotate(-6deg)`
}
function moveMoney(source){
 const value=Number(source.dataset.value)
 const returning=source.closest('.changeTray')
 if(payoutPanel.contains(source))return placePayout(value,returning)
 const hint=dock.querySelector('.cashHint')
 if(returning){
  const index=coins.indexOf(value)
  if(index<0)return
  coins.splice(index,1)
 }else{
  if(rounded(changeTotal()+value)>rounded(state.cash+state.payment)){
   hint.textContent='Not enough cash in the drawer.'
   return
  }
  coins.push(value)
 }
 if(state.payment)state.pendingChange=coins
 hint.textContent='Drag money back to return it.'
 dock.querySelector('.changeTray').innerHTML=changeTray()
}
function startCashDrag(event){
 const source=event.target.closest('.money')
 if(!source||source.disabled||cashDrag||!event.isPrimary||event.button!==0)return
 const target=event.currentTarget.querySelector(source.closest('.changeTray')?'.drawer .keys':'.changeTray')
 source.setPointerCapture(event.pointerId)
 cashDrag={source,target,id:event.pointerId,x:event.clientX,y:event.clientY}
}
function inCashTarget(event){
 const box=cashDrag.target.getBoundingClientRect()
 return event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top&&event.clientY<=box.bottom
}
function moveCashDrag(event){
 if(!cashDrag||cashDrag.id!==event.pointerId)return
 const {clientX:x,clientY:y}=event
 if(!cashDrag.ghost){
  if(Math.hypot(x-cashDrag.x,y-cashDrag.y)<5)return
  cashDrag.ghost=floatingMoney(cashDrag.source)
  if(payoutPanel.contains(cashDrag.source))revealPayout(true)
  playMoneySound(Number(cashDrag.source.dataset.value))
  cashDrag.target.classList.add('cashReady')
  blockClick=true
 }
 cashDrag.target.classList.toggle('cashOver',inCashTarget(event))
 positionMoney(cashDrag.ghost,x,y,event.pointerType==='mouse'?24:58)
}
function finishCash(event){
 if(!cashDrag||cashDrag.id!==event.pointerId)return
 const {source,ghost,target}=cashDrag
 const valid=ghost&&event.type==='pointerup'&&inCashTarget(event)
 cashDrag=null
 ghost?.remove()
 target.classList.remove('cashReady','cashOver')
 if(valid)moveMoney(source)
 if(event.pointerType==='mouse'&&!payoutPanel.hidden&&!payoutPanel.querySelector('.drawer:hover'))revealPayout(false)
 if(event.pointerType==='mouse'&&!dock.matches(':hover'))tuckAway()
}
for(const surface of [dock,payoutPanel]){
 surface.addEventListener('pointerdown',startCashDrag)
 surface.addEventListener('pointermove',moveCashDrag)
 for(const type of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(type,finishCash)
}
payoutPanel.onclick=dock.onclick=event=>{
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
