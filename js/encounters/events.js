// Night encounter scheduling and resolution: apparition omens/haunts and the
// robber/holdaper threats. Loaded after clock-market.js and before visitors.js,
// layout.js and render.js; depends on defense.js (weaponControls), night.js art,
// customerVoice, shop/zoom UI and hauntWindow/night helpers. Entry points:
// syncHaunts (render/clock), tickThreat and payHoldaper (clock/render/drag),
// finishHaunt and finishThreat. Save fields: state.nightPlan, state.haunt,
// state.hauntDoneDay, state.lastWeakness, state.threat, state.cashStolen,
// state.itemsStolen, state.weaponStock.
const hauntKinds=Object.keys(omenBuilders)
// The visitor persists until defeated or 4 AM. The customer's escape plays once.
let hauntOmen=false,fleeingCustomer=false
const defense=weaponControls(shop,{
 onThrow:id=>{
  state.weaponStock[id]--
  refreshWeaponRack()
  localStorage.setItem(saveKey,JSON.stringify(state))
 },
 getHaunt:()=>state.haunt,
 onWin:()=>{finishHaunt();render()},
 onChange:()=>{
  layerContent.delete(shop.querySelector('#weaponRack'))
  refreshWeaponRack()
  localStorage.setItem(saveKey,JSON.stringify(state))
 }
})
// Shows/hides the omen sky and plays or stops the omen drone as the apparition approaches.
function setOmen(on){
 if(hauntOmen===on)return
 hauntOmen=on
 shop.classList.toggle('approaching',on)
 const layer=shop.querySelector('#omenSky')
 if(layer)layer.innerHTML=on?omenScene(state.nightPlan.kind):''
 if(on)customerVoice.omen()
 else customerVoice.omenStop()
}
// Clears defense effects, voices, panic runs and omen visuals when an encounter ends.
function resetHauntScene(){
 if(state.haunt||state.threat){
  defense.clear()
  customerVoice.stop()
  shop.querySelector('.panicRun')?.remove()
 }
 fleeingCustomer=false
 setOmen(false)
}
// Treat the hours after midnight as part of the preceding evening.
const nightStart=18*60,nightEnd=minutesPerDay+hauntWindow[1]
// Randomly plans a quiet night, an apparition or a robber/holdaper for the given night.
function planNight(night,now){
 // Out of 30 equally likely slots: 9 quiet and 7 for each encounter type.
 const roll=Math.floor(pick(30)/7)
 if(roll>=3)return {night}
 if(roll===0){
  const first=Math.max(now,minutesPerDay+hauntWindow[0])
  if(first+hauntLead>=nightEnd)return {night}
  return {night,kind:hauntKinds[pick(hauntKinds.length)],at:first+pick(nightEnd-first-hauntLead)}
 }
 const kind=roll===1?'robber':'holdaper'
 const last=nightEnd-(kind==='holdaper'?demandSeconds+escapeSeconds:escapeSeconds+1)
 return now>last?{night}:{night,kind,at:now+pick(last-now+1)}
}
// Main per-frame night scheduler: spawns omens/threats from state.nightPlan and ends stale haunts.
function syncHaunts(){
 if(state.acashVisit||state.riderPayment)return
 const m=minutes(),[start,end]=hauntWindow
 if(state.threat)return
 if(state.haunt){
  if(m>=end||m<start||state.hauntDoneDay!==state.day)finishHaunt()
  return
 }
 if(!state.open||m>=end&&m<nightStart)return resetHauntScene()
 if(m<end&&state.hauntDoneDay===state.day)return
 const night=m<end?state.day-1:state.day,now=m<end?minutesPerDay+m:m
 if(state.nightPlan?.night!==night){
  state.nightPlan=planNight(night,now)
  localStorage.setItem(saveKey,JSON.stringify(state))
 }
 const plan=state.nightPlan
 if(!plan.kind||now<plan.at)return
 if(!hauntOmen){
  // Never take a customer away mid-sale or hide a demand behind another screen.
  if(zoom.open||drag||cashDrag||storageOpen||state.delivery||state.billVisit||state.walkout||state.feedback||
     state.handover||state.cashOffer||state.payment||state.pendingSale||state.tray.length)return
  if(plan.kind==='robber'||plan.kind==='holdaper'){
   if(shop.querySelector('#customerScene').classList.contains('walking'))return
   // The robber queues behind anyone still at the counter, like a normal arrival.
   if(plan.kind==='robber'&&(state.order.length||state.arrivalWait))return
   return startThreat(plan,now)
  }
  if(now+hauntLead>=nightEnd)return
  // A customer already on the way must reach the counter before the warning.
  if(shop.querySelector('#customerScene').classList.contains('walking')||
     state.order.length&&(arriving||atCounter===null))return
  plan.at=now
  hideDock()
  return setOmen(true)
 }
 if(now<plan.at+hauntLead)return
 const {kind}=plan
 delete plan.kind
 resetHauntScene()
 state.hauntDoneDay=state.day
 fleeTables()
 clearVisitors()
 // A frightened customer leaves before any items or money change hands.
 state.lastWeakness??={}
 fleeingCustomer=!!state.order.length
 state.haunt={kind,...encounterDefense(kind,state.lastWeakness),quote:hauntQuotes[pick(hauntQuotes.length)]}
 state.order=[]
 state.patience=0
 expr=''
 customerVoice.scare()
}
// Ends the apparition encounter and schedules the next customer if the store is open.
function finishHaunt(){
 resetHauntScene()
 delete state.haunt
  if(state.open)state.arrivalWait=customerDelay()
}
// Starts a robber or holdaper threat from the plan after clearing visitors and the dock.
function startThreat(plan,now){
 clearVisitors()
 const {kind}=plan
 let threat
 if(kind==='robber'){
  if(!state.displayed.some(Boolean)||now+escapeSeconds>=nightEnd)return
  makeCustomerOrder(false)
  // A fresh face, different from any customer already at the counter.
  const look=pick(5)
  threat={kind,remaining:35+pick(41),
   customer:state.customer===look?(look+1+pick(4))%5:look,look:Math.floor(Math.random()*10000)}
 }else{
  // He only asks for what the cabinet can hand over, even in a shop with very little cash.
  const amounts=[20,50,100,200].filter(value=>value<=state.cash)
  const demand=amounts.length?amounts[pick(amounts.length)]:Math.floor(state.cash/2)
  const remaining=demandSeconds+(state.order.length?escapeSeconds:0)
  if(!demand||now+remaining>nightEnd)return
  threat={kind,demand,remaining,paid:0,guardId:onDuty('tanod')?.id}
 }
 delete plan.kind
 hideDock()
 showMesh(null,true)
 clearMessage()
 // Only the holdaper frightens away a customer already at the counter.
 fleeingCustomer=kind==='holdaper'&&!!state.order.length
 state.threat=threat
 if(kind==='holdaper')state.order=[]
 delete state.patience
 delete state.arrivalWait
 expr=''
}
// Counts down the active threat timer, saves state and resolves timeout theft.
function tickThreat(elapsed){
 const t=state.threat
 if(t.patrol)return tickPatrol(elapsed)
 if(t.kind==='robber'&&(zoom.open||drag||shop.querySelector('#customerScene.walking'))&&
    (minutes()<hauntWindow[1]||minutes()>=nightStart))return
 t.remaining-=elapsed
 if(t.kind==='holdaper'&&t.guardId!=null&&t.remaining<=demandSeconds-applicants[t.guardId].speed)
  return dispatchTanod(t,'holdaper',t.guardId)
 if(t.remaining<=0||minutes()>=hauntWindow[1]&&minutes()<nightStart){
  // Running out the clock only costs what he still lacks, never double.
  return finishThreat(t.kind==='holdaper'?Math.max(t.demand-(t.paid||0),0):0)
 }
 if(t.kind==='holdaper')updateCountdown(shop,t.remaining)
 localStorage.setItem(saveKey,JSON.stringify(state))
}
// Every bill dragged from the cabinet pays down the demand right away. Overpay is
// kept; once the full demand is covered he leaves. Tapping a bill works too.
// Applies cash dragged to the holdaper toward his demand; finishes when fully paid.
function payHoldaper(value){
 const threat=state.threat
 if(threat?.kind!=='holdaper'||threat.guardId!=null||threat.patrol||threat.remaining>demandSeconds)return
 if(!(value>0))return
 if(value>state.cash)return message('Not enough cash in the cabinet.')
 state.cash=rounded(state.cash-value)
 state.cashStolen=rounded((state.cashStolen||0)+value)
 threat.paid=rounded((threat.paid||0)+value)
 playMoneySound(value)
 if(threat.paid>=threat.demand)return finishThreat(0,threat.paid)
 render()
}
// loss is what still has to be snatched (timeout or robber item); takenTotal is the
// full amount already handed over bill by bill.
// Resolves a threat: computes cash/items taken, clears UI and shows the theft result.
function finishThreat(loss,takenTotal){
 const threat=state.threat,{kind}=threat
 if(threat.patrol)return
 const guard=onDuty('tanod')
 if(kind==='robber'&&loss&&guard)return dispatchTanod(threat,kind,guard.id)
 let taken=takenTotal??loss
 if(kind==='holdaper'){
  if(takenTotal==null){
   taken=Math.min(Math.max(loss,0),state.cash)
   if(taken){
    state.cash=rounded(state.cash-taken)
    state.cashStolen=rounded((state.cashStolen||0)+taken)
    playMoneySound(taken)
   }
  }
 }else if(loss){
  threat.loot=state.tray.slice()
  for(const item of threat.loot){
   state.stock[item]--
   state.displayed[item]--
  }
  state.plastic=Math.max(0,state.plastic-pouches(threat.loot))
  state.itemsStolen=(state.itemsStolen||0)+threat.loot.length
 }
 const stolen=!!(loss||taken>0)
 if(drag?.note!=null){
  drag.ghost?.remove()
  document.body.classList.remove('dragging')
  drag=null
 }
 resetHauntScene()
 // A robber who took nothing leaves like any other customer. After a theft the
 // getaway plays in place instead of a calm walk-out.
 if(stolen&&kind==='robber'){
  atCounter=null
  atCounterLook=0
 }
 delete state.threat
 completeOrder()
 if(stolen){
  const result=kind==='holdaper'?`−${pesos(taken)} cash`:threat.loot.length===1?
   `−1 ${goods[threat.loot[0]][0]} · Unpaid`:`−${threat.loot.length} items · Unpaid`
  const scene=shop.querySelector('#customerScene')
   scene.insertAdjacentHTML('beforeend',theftResult(threat,taken,result))
   if(kind==='robber')robberRun(shop,threat)
  const notice=scene.lastElementChild
  setTimeout(()=>notice.remove(),2800)
 }
}
