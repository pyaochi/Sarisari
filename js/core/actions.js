// Central action router: single `action(name, units)` entry point for UI clicks, drag gestures,
// calculator keys, customer/staff automation and internal re-dispatches.
// Loaded near the end of the script list (after state, clock-market and shop modules, before drag.js/session.js)
// and calls their globals at runtime. Branch order matters: modal guards (rider payment, Acash visit,
// walkout, offers, haunt, threat, delivery, storage, feedback/change, handover) must run before generic
// actions. Keep action name strings and state fields compatible with existing saves.
// Routes one action code: applies guards, mutates state/UI, saves where needed and usually returns early.
function action(a,units=1){
 if(activePatrol()&&a!=='backToMenu')return
 if(state.riderPayment){
  if(a==='riderLater')return deferRider()
  if(a==='backToMenu')return backToMenu()
  if(a==='cabinet')return revealPayout(true)
  return message('Drag the payment onto the table, or choose Later.')
 }
 if(a.startsWith('staff'))return staffAction(a)
 if(a==='flipAcash'&&acashEnabled()){
  if(!canFlipAcash())return
  state.acashAvailable=!acceptingAcash()
  if(!acceptingAcash())delete state.queueCashOut
  render()
  return message(acceptingAcash()?'Acash available':'Acash offline · Current payments stay valid.')
 }
 if(roomAction(a))return
 if(a==='toggleLights'){
   state.lightsOn=state.lightsOn===false
   if(shelterUntilMorning())return
  syncShopFront()
  localStorage.setItem(saveKey,JSON.stringify(state))
  return
 }
 if(a==='backToMenu')return backToMenu()
 if(state.acashVisit){
  if(a==='cabinet'&&!payoutPanel.hidden)return revealPayout(true)
  if(a.startsWith('acash'))return acashAction(a)
  if(a==='phone')return phoneHome()
  if(a==='back')return zoom.close()
  if(!['toggleShop','morning','tomorrow'].includes(a)||state.acashVisit.stage==='payout')return message('Finish the Acash request first.')
 }
 if(state.billVisit){
  if(!['viewBill','phone','toggleShop'].includes(a))return
  finishBillVisit()
  if(a==='viewBill')return showBills()
 }
 const priceControl=a==='savePrices'||a==='setAllPrices'||/^(base|less|more)\d+$/.test(a)
 if(state.walkout&&!(meshClosed()&&(a==='prices'||priceControl))&&
    !['phone','weather','back','book','upgrades','orders','bills','acash'].includes(a))return
 if(state.cashOffer)return
 if(state.qrOffer&&a!=='scanQR')return message('Drag your phone onto the customer’s QR code.')
 if(state.haunt){
   if(a==='toggleShop')message('Close the mesh and turn off the lights to shelter until 8 AM, or use the paw drawer.')
  return
 }
 if(hauntOmen&&a!=='toggleShop')return
 const meshTab=a==='meshFridge'
 if(state.threat){
  const {kind}=state.threat
  if(kind==='holdaper'){
   if(/^holdap\d+$/.test(a))payHoldaper(Number(a.slice(6)))
   return
  }
  if(a==='skip'){zoom.close();return finishThreat(0)}
  if(!meshTab&&!/^(buy|remove)\d+$/.test(a)&&!['tray','bags','dropBag','clear','back'].includes(a))return
 }
 if(meshTab){
  return showMesh(pinnedMesh==='Fridge'?null:'Fridge',true)
 }
 if(a==='toggleShop'){
  if(state.delivery)return message('Finish unpacking the delivery first.')
  if(state.feedback||state.payment||state.handover)return message('Finish the current sale first.')
  storageOpen=false
  placing=null
  if(state.open){
   if(shop.querySelector('#openStock'))render()
    if(hauntOmen){
     state.hauntDoneDay=state.day
     delete state.nightPlan.kind
     resetHauntScene()
   }
   return openTool('end')
  }
  if(!acceptingAcash()&&!state.displayed.some(qty=>qty>0)){
   if(storedItems().length)return openTool('storage')
   if(shop.querySelector('#openStock'))render()
   return openTool('orders')
  }
   state.open=true
   state.doorPosition=0
   if(!state.order.length||state.order.some(([i,n])=>state.displayed[i]<n))next()
   render()
   return
 }
 if(state.delivery)return unpack(a)
 if(/^unavailable\d+$/.test(a))return declineRequest(Number(a.slice(11)))
 if(storageOpen&&!a.startsWith('storeItem')){
  if(a==='drawerNext'||a==='drawerPrev'){
   drawerPage+=a==='drawerNext'?1:-1
   placing=null;render();return
  }
  if(a.startsWith('slot')||a.startsWith('buy'))return restoreStock(placing,a)
  if(a.startsWith('stored')){
   const i=Number(a.slice(6))
   placing=placing===i?null:i
  }else{
   storageOpen=false
   placing=null
  }
  return render()
 }
 if(state.feedback&&a==='calc')return openTool('solo')
 if(state.feedback&&!(tool==='solo'&&!dock.inert&&a.startsWith('key'))){
  if(a==='returnSale')return reviewReturn()
  if(a==='acceptReturn')return acceptReturn()
  if(a==='solo')return openTool('solo')
  if(state.feedback<0&&state.receipt&&a==='receipt'){
   const {lines,total,paid,refunding}=state.receipt
   const due=refunding?paid:paid-total
   show('receipt','Resibo',lines.map(({name,qty,price})=>
    row(`${name}<small>${qty} × ${pesos(price)}</small>`,pesos(qty*price))).join('')+
    row('Order total',pesos(total))+row('Customer paid',pesos(paid))+
    row(refunding?'Refund due':'Change due',pesos(due))+row(refunding?'Refund given':'Change given',pesos(due+state.feedback))+
     row('<b>Still owed</b>',`<b>${pesos(-state.feedback)}</b>`)+primary('Calculator only','solo')+primary('Back to table','back'))
   return
  }
  if(a==='back')return zoom.close()
  if(state.feedback>0){
   if(a!=='takeBack')return
   state.cash=rounded(state.cash+state.feedback)
   state.feedback=0
   delete state.returner
   zoom.close()
   if(!state.pendingSale)return completeOrder()
   state.handover=state.pendingSale.received=total()
   return render()
  }
  if(state.feedback<0&&a==='cash'){
   drawerOpen=!drawerOpen
   render();return
  }
  if(state.feedback<0&&drawerOpen&&a.startsWith('repay')){
   const value=Number(a.slice(5))
   if(!values.includes(value)||value>state.cash||value>-state.feedback)return message(`Please give only ${pesos(-state.feedback)} more.`)
   state.feedback=rounded(state.feedback+value)
   state.cash=rounded(state.cash-value)
   state.shortChange=rounded(state.shortChange-value)
   state.correction??=[]
   state.correction.push(value)
   if(state.feedback){render();return}
  }else return message(state.receipt?.refunding?'Use the cash drawer to finish the refund.':'Use the cash drawer to give the missing change.')
  zoom.close()
  drawerOpen=false
  state.correction=[]
  delete state.receipt
  delete state.changeWait
  state.feedback=0
  return completeOrder()
 }
 if(a.startsWith('buy')||['tray','bags','dropBag','skip'].includes(a)){
  if(!state.open)return message('Tap Open above the store sign to welcome customers.')
  if(state.arrivalWait)return
 }
 if(a==='hideRegister')return hideDock()
 if(a==='closeRegisterDrawer'&&state.hasRegister&&!state.payment){
  coins=[]
  hideDock()
  return showDock('calc')
 }
 if(a==='openRegister'&&state.hasRegister&&!state.payment){
  coins=[]
  dock.querySelector('.closedTill').outerHTML=cashDrawer(false,true)
  dock.querySelector('[data-act="openRegister"]').disabled=true
  openRegisterDrawer()
  return
 }
 if(state.payment&&state.hasRegister){
  if(/^ring\d+$/.test(a))return ringProduct(Number(a.slice(4)))
  if(a!=='sell'||!registerReady())return openTool('pay')
 }else if(state.payment&&a!=='sell'&&!a.startsWith('key'))return openTool('pay')
 if(state.handover){
   if(a==='handover'){
    if(customerSeesRoach())return message('May ipis! Swat the cockroach before handing over the order.')
    zoom.close()
    if(state.tableOrder)state.tableOrder='served'
    state.handover=0
    delete state.pendingSale
    return completeOrder()
  }
  if(a.startsWith('give'))return
  if(a.startsWith('buy')||a.startsWith('remove')||['storage','phone','orders','orderPackaging','orderIce','upgrades','clear','skip','end','morning','tomorrow','tray','bags','dropBag'].includes(a)){
   zoom.close()
   return
  }
 }
 const i=Number(a.match(/\d+$/)?.[0]||0)
 if(a==='feedCat'||a==='dropCatFood'){
  if(state.handover||roomOpen)return
  if(state.catFedDay===state.day)return message('The cat is already fed for today.')
  if(!state.catFood)return ordersOpen()?showWholesale(catFoodId):message('Order cat food on the phone from 8 AM.')
  if(state.roaches?.store?.level)return message('Swat the cockroach first, then feed the cat.')
  if(state.roaches?.storage?.level)return message('Swat the cockroach in storage first, then feed the cat.')
  const pose=shop.querySelector('#catScene[data-present=true] .catPose')
  if(!pose)return message('Feed the cat at the open window between 8 AM and 7 PM.')
  if(a==='feedCat')return message('Drag a can of food to the cat at the window.')
  state.catFood--
  state.catFedDay=state.day
  render()
  serveCat(pose)
  customerVoice.meow()
  return message('Salamat! The cat will catch cockroaches in both rooms today.')
 }
 if(a.startsWith('acash'))return acashAction(a)
 if(a==='bills')return showBills()
 if(a==='weather')return showWeather()
 if(/^payPower\d+$/.test(a))return payPower(i)
 if(a==='expandDisplay')return showUpgrades('mesh')
 if(a==='upgradeRestock')return showUpgrades('restock')
 if(a==='installRestock'){
  if(state.restockIds||state.level<restockLevel||!purchase(restockCost))return showUpgrades()
  state.restockIds=goods.map((_,i)=>i).filter(i=>canOrder(i)&&state.stock[i]>0)
  render()
  return openTool('book')
 }
 if(a==='orderRefills'&&state.restockIds)return placeOrder(refillBasket())
 if(a==='upgradeRegister')return showUpgrades('register')
 if(a==='upgradeTables')return showUpgrades('tables')
 if(a==='installTables'){
  if(state.hasTables||state.level<17||!purchase(tableCost))return showUpgrades()
  state.hasTables=true
  zoom.close()
  render()
  return message('Tables installed on both sides of the mesh.')
 }
 if(/^coldOrder\d+$/.test(a)&&isCold(i)&&canOrder(i)){
  showMesh(null,true)
  return ordersOpen()?showWholesale(i):message('Orders reopen at 8 AM.')
 }
 if(a==='upgradeFridge')return showUpgrades('fridge')
 if(a==='installFridge'){
  if(state.hasFridge||state.level<fridgeLevel||!purchase(fridgeCost))return showUpgrades()
  state.hasFridge=true
  zoom.close()
  render()
  return message('Refrigerator installed! Go right to chill drinks and serve frozen stock.')
 }
 if(a==='installRegister'){
  if(state.hasRegister||state.level<registerLevel||!purchase(registerCost))return showUpgrades()
  state.hasRegister=true
  coins=[]
  expr=''
  zoom.close()
  render()
  return message('Cash register installed!')
 }
 if(/^installShelf\d+$/.test(a)){
  if(i!==displayExpansions()||i>=shelfCosts.length||!purchase(shelfCosts[i]))return showUpgrades()
   state.meshUpgrades++
   roomPage=Math.floor(i/2)
  zoom.close()
  render()
  return message(`Cabinet expanded! ${slotsPerExpansion} more spaces.`)
 }
 if(a.startsWith('shopLevel')&&i<=state.level)return showWholesale(milestones[i-2]?.ids[0])
 if(a.startsWith('storeItem')){
   if(isCold(i))return message('Keep frozen products in the refrigerator.')
  const slot=state.layout.indexOf(i)
  if(slot<0)return
  if(state.tray.includes(i))return message('Remove this product from the table first.')
  state.layout[slot]=null
  state.displayed[i]=0
  render()
  if(storageOpen)return
  return message(`${goods[i][0]} × ${state.stock[i]} stored in the center drawer.`)
 }
 if(a.startsWith('buy')){
  zoom.close()
  if(!Number.isInteger(units)||units<1||units>remainingUnits(i))return message('Not enough '+goods[i][0]+' on display.')
  const packed=state.tray.concat(Array(units).fill(i))
  if(packingCount(packed)>6)return message('Table full. Tap an item to remove it.')
  if(pouches(packed)>state.plastic)return message('Out of tingi plastic. Restock with the phone.')
  state.tray=packed
 }else if(a.startsWith('remove'))state.tray.splice(i,1)
 else if(a==='placeOrder')return placeOrder()
 else if(a==='emptyCart'){cart.clear();return showWholesale()}
 else if(/^(plus|minus)\d+$/.test(a)){
  if(!canOrder(i))return
  const {offers,sum}=wholesale()
  const add=a.startsWith('plus')
  if(add&&rounded(sum+offers[i].price)>state.cash)return
  const input=panel.querySelector(`[data-order="${i}"]`)
  if(!input)return
  input.value=Math.max(0,(cart.get(i)||0)+(add?1:-1))*offers[i].batch
  editOrder(input)
  return
 }else if(priceControl){
  return priceAction(a,i)
 }else if(a.startsWith('key')){
  const k=a.slice(3)
  if(k==='C')expr=''
  else if(k==='erase')expr=expr.slice(0,-1)
  else if(k==='='){
   const m=expr.match(/^(-?\d+\.?\d*)([+×÷−])(\d+\.?\d*)$/)
   if(m){
    let x=+m[1],y=+m[3],v={'+':x+y,'−':x-y,'×':x*y,'÷':x/y}[m[2]]
    expr=Number.isFinite(v)?String(+v.toFixed(5)):''
   }
  }else if(k==='.'){
   const operand=expr.split(/[+×÷−]/).pop()
   if(!operand.includes('.')&&expr.length<13)expr+=operand?'.':'0.'
   }else if(/^(?:\d|00)$/.test(k)){if(expr.length+k.length<=13)expr+=k}
  else if(expr){
   if(/[+×÷−]$/.test(expr))expr=expr.slice(0,-1)
   if(/[+×÷−]/.test(expr))action('key=')
   expr+=k
  }
  const screen=dock.querySelector('.display')
  screen.textContent=expr||'0'
  screen.scrollLeft=screen.scrollWidth
  if(!state.hasRegister){
   document.querySelector('#readout').innerHTML=calcText()
   layerContent.delete(shop.querySelector('#fixtures'))
  }
  return
 }else if(a==='back')return zoom.close()
   else if(a==='tray'||a==='bags')return openTool('bags')
  else if(a==='dropBag'){
   if(!matches())return message('Complete the order before packing.')
   if(state.threat?.kind==='robber')return finishThreat(state.tray.length)
   if(!needsBag(state.tray))return message('No bag needed for 1–2 items.')
   if(!state.bags)return openTool('orderPackaging')
   state.bags--
   beginPayment(true)
   zoom.close()
   return render()
  }else if(a==='sell'||a==='scanQR'){
   const qrNumber=a==='scanQR'?state.qrOffer:null
   if(!matches()||(a==='scanQR'?!qrNumber||!acashEnabled():!state.payment))return
   const packed=pouches(state.tray)
   const due=total()
   const received=qrNumber?due:rounded(state.payment-changeTotal())
   coins=[]
   delete state.pendingChange
   const difference=rounded(due-received)
   // Save the offer itself so reloading never rerolls the customer's decision.
   state.feedback=difference>0&&pick(2)===0?0:difference
   delete state.waitReply
   if(difference>0&&!state.feedback)state.extraChange=rounded(state.extraChange+difference)
   if(state.feedback>=0){
    // syncLayout clears sold-out slots; remember where to put a canceled order.
    state.pendingSale={day:state.day,tender:state.payment,received,previousBest:levelSales(),
     slots:state.tray.map(i=>state.layout.indexOf(i))}
    state.patience=Math.max(state.patience,elderKind(state.customer)?5:10)
   }
   drawerOpen=state.feedback<0
   if(state.feedback<0){
    state.changeWait=changeWait
    state.receipt={
     day:state.day,previousBest:levelSales(),
     lines:state.order.map(([i,qty])=>({id:i,slot:state.layout.indexOf(i),name:saleName(i),qty,price:salePrice(i)})),
     total:due,paid:state.payment
    }
   }
   state.payment=0
   delete state.rung
   state.revenue=rounded(state.revenue+due)
   state.shortChange=rounded(state.shortChange+Math.max(0,-state.feedback))
   if(qrNumber){
    state.pendingSale.qrNumber=rememberAcashCustomer(qrNumber)
    state.acash=rounded(state.acash+received)
    recordAcash('QR sale',received,qrNumber)
    delete state.qrOffer
    playKeySound()
   }else state.cash=rounded(state.cash+received)
   state.served++;state.sales++
   state.plastic=Math.max(0,state.plastic-packed)
   state.tray.forEach(i=>{state.stock[i]--;state.displayed[i]--})
   if(state.feedback){
    if(state.feedback<0){state.tray=[];state.order=[]}
    expr=''
    clearMessage()
    zoom.close();render();return
   }
   // Keep the paid items on the tray until they are handed over.
   state.handover=rounded(due)
   expr=''
   clearMessage()
   if(qrNumber)message(`${pesos(due)} received in Acash. Hand over the order.`)
   return render()
   }else if(a==='morning'||a==='tomorrow'){
   clearVisitors()
   if(a==='morning'){
    if(minutes()>=480)return
    state.minute=480
    delete state.previousDay
    }else{
     startNextDay(480)
     state.open=false
     state.doorPosition=1
    }
    resetHauntScene()
    delete state.arrivalWait
    delete state.acashVisit
    state.order=[]
   state.tray=[]
   expr=''
   if(state.open)next()
 }
 else if(a==='skip')next()
 else if(a==='clear')state.tray=[]
 else if(a==='confirm'){
  clearMessage()
  cart.clear()
  coins=[]
  expr=''
  atCounter=null
  arriving=false
  zoom.close()
  return backToMenu(true)
 }
 else return openTool(a)
 if(state.threat?.kind==='robber'&&matches()){
  zoom.close()
  return finishThreat(state.tray.length)
 }
 beginPayment()
 zoom.close();render()
}
