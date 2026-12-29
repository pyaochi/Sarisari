// Customer lifecycle: next() creates the order; handover or cancellation ends it.
// Sum the change tray in centavos before converting back to pesos.
const changeTotal=()=>coins.reduce((sum,value)=>sum+cents(value),0)/100
// Patience is saved in game minutes (one second of active play each).
const randomPatience=()=>partyGuestDrunk()?18:elderKind(state.customer)?20+pick(11):35+pick(41)
// One second for the shove, then the rumble and a short look at both faces.
const rumbleSeconds=20,bruisedSeconds=3
// Advance only the active visit's timer. Arrivals and walkouts share this clock.
function updateCustomerWait(elapsed){
 if(zoom.open&&tool==='end')return
 if(state.haunt||hauntOmen||!state.open||state.delivery||state.feedback||
    shop.querySelector('#customerScene').classList.contains('walking'))return
 if(state.acashVisit){
  const visit=state.acashVisit
  if(payingOut()){
   if(!payoutDue()&&(visit.collectIn-=elapsed)<=0){
    delete state.acashVisit
    completeOrder()
   }
   return
  }
  if(prepaidKinds.includes(visit.kind)){
   if(visit.stage==='done'){
    if((visit.collectIn-=elapsed)<=0){delete state.acashVisit;completeOrder()}
    return
   }
   // After accepting, the shared changeWait/Tanod timer keeps the customer here.
   if(visit.stage==='cash'||visit.stage==='ready')return
  }
  if(waitExpired(elapsed)){
   zoom.close()
   delete state.acashVisit
   cancelWaitingOrder()
  }
  return
 }
 if(state.billVisit){
  if(practiceKind==='bills')return
  state.billVisit-=elapsed
  if(state.billVisit<=0)finishBillVisit()
  return
 }
 if(!state.arrivalWait&&inviteBillWorker())return render()
 if(state.arrivalWait){
  if(meshClosed())return
  state.arrivalWait-=elapsed
  if(state.arrivalWait>0)return
  delete state.arrivalWait
  delete state.afterFight
  if(!inviteBillWorker()&&(acceptingAcash()||state.displayed.some(Boolean)))next()
  return render()
 }
 if(state.walkout){
  if(state.walkout.patrol)return tickPatrol(elapsed)
  state.walkout.remaining-=elapsed
  const remaining=state.walkout.remaining
  if(state.walkout.fight&&state.line?.length&&remaining>bruisedSeconds&&remaining<=rumbleSeconds+bruisedSeconds){
   customerVoice.rumble(Math.floor(rumbleSeconds+bruisedSeconds-remaining))
  }
  if(state.walkout.guardId!=null&&state.line?.length&&
     state.walkout.remaining<=rumbleSeconds+bruisedSeconds-applicants[state.walkout.guardId].speed){
   return dispatchTanod(state.walkout,'fight',state.walkout.guardId)
  }
  // The game clock controls the reveal even if motion is reduced or play pauses.
  if(state.walkout.fight&&!state.walkout.bruised&&state.walkout.remaining>0&&state.walkout.remaining<=bruisedSeconds){
   customerVoice.stopRumble()
   state.walkout.bruised=true
   delete state.walkout.witnesses
   return render()
  }
  if(state.walkout.remaining<=0){
    if(state.walkout.reason==='roach'){
     delete state.walkout
     state.arrivalWait=state.line?.length?1:customerDelay()
     return render()
    }
     if(state.walkout.drunk){
      // Give the shoppers time to run clear before the drunk guest leaves.
      // Keep the walkout active so no new order can enter between departures.
      if(state.line?.length){
       dismissQueue(state.line,false,true)
       state.line=[]
       state.walkout.remaining=2
       syncVisitors()
       return
      }
      delete state.walkout
     delete state.followers
     delete state.joinIn
     state.afterFight=true
     state.arrivalWait=35
     return render()
    }
    delete state.walkout
     if(!state.line?.length||weather()==='Bagyo')state.arrivalWait=customerDelay()
    next()
   render()
  }
  return
 }
 // Older paid orders have no record of the original shelf slots. Let them finish.
 if(!state.order.length||replyingTo===state.order||state.handover&&!state.pendingSale)return
 if(practiceKind==='acashscan'&&(state.qrOffer||state.pendingSale?.qrNumber))return
 // Let the player swat the insect before the frightened customer bolts.
 // Pause while another surface or a held item prevents reaching the bug.
 if(customerSeesRoach()&&!zoom.open&&!drag&&!cashDrag&&!doorDrag){
  state.roachWait=(state.roachWait??10)-elapsed
  if(state.roachWait<=0)return cancelWaitingOrder('roach')
  if(state.roachWait<=5&&state.roachWait+elapsed>5){
   message('May ipis! Tap the cockroach before the customer leaves.')
  }
 }
 if(!waitExpired(elapsed))return
 cancelWaitingOrder(customerSeesRoach()?'roach':'timeout')
}
// Roll once per incident. Store the result on the walkout so redraws cannot reroll it.
function shopperFightsBack(){
 return pick(3)===0
}
// Undo a pending sale, restore its shelf slots and start the angry walkout.
function cancelWaitingOrder(reason='timeout'){
 const drunk=reason==='timeout'&&partyGuestDrunk()
 const hit=!!(drunk&&state.line?.length)
 const fight=hit&&shopperFightsBack()
 // Preserve the witnesses for the animation only; endVisit clears the live party.
 const witnesses=fight?state.party:undefined
 // Only the shopper who was struck stays for the rumble. Remove the rest
 // from the live queue before rendering so they can't reappear mid-fight.
 if(fight&&state.line.length>1){
  dismissQueue(state.line.slice(1),false,true)
  state.line.length=1
 }
 endVisit()
 if(zoom.open&&['pay','bags'].includes(tool))zoom.close()
 const sale=state.pendingSale
 const wallet=sale?.qrNumber?'acash':'cash'
 const refund=sale?.received??(state.handover||state.payment)
 const tender=sale?.tender||state.payment||state.cashOffer
 // Offered money and unconfirmed payments have not entered the balance yet.
 // Only a confirmed sale awaiting handover needs its cash and inventory reversed.
 if(sale){
  state[wallet]=rounded(state[wallet]-refund)
  if(sale.qrNumber)recordAcash('QR refund',-refund,sale.qrNumber)
  const report=state.day===sale.day?state:state.previousDay
  if(report?.day===sale.day)report.extraChange=rounded(report.extraChange-(state.handover-refund))
  state.served--
  if(state.day===sale.day){
   state.revenue=rounded(state.revenue-state.handover)
   state.sales--
  }else{
   state.salesCredit=Math.min(sale.previousBest,nextLevelGoal()?.sales??0)
   const previous=state.previousDay
   if(previous?.day===sale.day){
    previous.sales--
    previous.revenue=rounded(previous.revenue-state.handover)
    previous[wallet]=rounded(previous[wallet]-refund)
   }
  }
  state.tray.forEach((i,j)=>{
   state.stock[i]++
   state.displayed[i]++
   if(sale.slots[j]>=0)state.layout[sale.slots[j]]=i
  })
  state.plastic+=pouches(state.tray)
 }
 if((tender||state.qrOffer)&&needsBag(state.tray))state.bags++
 state.walkout={remaining:reason==='roach'?2:fight?1+rumbleSeconds+bruisedSeconds:3,tender:sale?.qrNumber?0:tender,refund,reason,drunk,hit,fight,
   guardId:fight?onDuty('tanod')?.id:undefined,witnesses,queued:reason==='mesh'&&shop.classList.contains('hasLine')}
 delete state.qrOffer
 state.tray=[]
 state.order=[]
 state.payment=state.handover=0
 delete state.pendingSale
 delete state.cashOffer
 delete state.pendingChange
 delete state.rung
 coins=[]
 expr=''
 productCode=''
 clearMessage()
 render()
}
// Offered cash stays in the customer's hands until it reaches the cabinet.
function beginPayment(bagged=false){
 if(state.threat)return
 if(state.qrOffer||state.cashOffer||state.payment||state.feedback||state.handover||!matches())return
 if(needsBag(state.tray)&&!bagged)return
 if(qrPaymentDue()){
  state.qrOffer=newAcashNumber(state.acashNumber)
  state.patience=Math.max(state.patience,20)
 }else state.cashOffer=[5,10,20,50,100,200,500,1000].find(v=>v>=total())??total()
 coins=[]
}
// Accept the offered tender and let the player or cashier handle change.
function collectCash(assisted=false){
 // Prepaid Acash services (Send Acash, Load, customer Cash in) are paid in cash
 // at the counter before the phone can fulfill them.
 const orderCash=acceptedAcashOrder()&&state.acashVisit.stage==='cash'
 if(!state.cashOffer||state.payment||(!orderCash&&!matches()))return
 if(orderCash){
  bankOrderCash(state.acashVisit)
  clearMessage()
  return render()
 }
 clearMessage()
 state.payment=state.cashOffer
 delete state.waitReply
 state.patience=Math.max(state.patience,elderKind(state.customer)?8:20)
 delete state.cashOffer
 // The existing sale path records the net cash and stock once, after change.
 if(!state.hasRegister&&state.payment===total())return action('sell')
 render()
 if(!assisted)openTool('pay')
}
// Replace the current toast and reset its expiry.
function message(text){
 toast.textContent=text;toast.className='show';clearTimeout(timer);timer=setTimeout(clearMessage,2700)
}
// Cancel the toast timer and remove stale feedback.
function clearMessage(){
 clearTimeout(timer)
 toast.className=''
 toast.textContent=''
}
// Clear the finished tray and schedule the next shopper, giving the line priority.
function completeOrder(){
 endVisit()
 state.order=[]
 state.tray=[]
 delete state.patience
 expr=''
 clearMessage()
 // Count only active shop time, starting once the customer has walked out.
 state.arrivalWait=state.line?.length?1:customerDelay()
 render()
}
// A robber or holdaper who is due takes the next opening at the counter.
function threatDue(){
 const plan=state.nightPlan,kind=plan?.kind
 if(!state.open||kind!=='robber'&&kind!=='holdaper')return false
 const m=minutes()
 if(m>=hauntWindow[1]&&m<nightStart)return false
 const now=m<hauntWindow[1]?minutesPerDay+m:m
 if(now<plan.at)return false
 if(kind==='robber')return state.displayed.some(Boolean)&&now+escapeSeconds<nightEnd
 // The holdaper needs a demand the cabinet can cover before 4 AM.
 return now+demandSeconds+(state.order.length?escapeSeconds:0)<=nightEnd&&(state.cash>=2||[20,50,100,200].some(v=>v<=state.cash))
}
// Select the next visitor, checking scheduled events before routine purchases.
function next(){
 if(hauntOmen||state.haunt||state.threat||state.arrivalWait||state.acashVisit||state.walkout)return
 endVisit()
 if(meshClosed()){
  state.tray=[];state.order=[];state.arrivalWait=customerDelay()
  return
 }
 if(inviteBillWorker())return
 // Leave the street clear if a scheduled apparition would overlap this walk-in.
 const plan=state.nightPlan,m=minutes()
 if(!state.order.length&&m<hauntWindow[1]&&plan?.night===state.day-1&&hauntKinds.includes(plan.kind)&&
    minutesPerDay+m+2>=plan.at&&minutesPerDay+m+hauntLead<nightEnd){
  state.arrivalWait=1
  return
 }
 // Let the night visitor walk in instead of inviting another suki.
 if(threatDue()){
  arriving=true
  state.order=[]
  delete state.patience
  return
 }
 // A protected checkout may have ended while the next round was waiting.
 if(cutWaitingLine())return
 expr=''
 arriving=true
 const elder=pick(6)===0
 if(elder)state.customer=pick(2)?lolaId:loloId
 else state.customer=elderKind(state.customer)?pick(5):(state.customer+1+pick(4))%5
 state.tray=[]
 state.look=Math.floor(Math.random()*10000)
 const queued=state.line?.shift()
 if(queued){
  state.customer=queued.customer
  state.look=queued.look
 }
 const special=specialOrder(queued)
 if(!queued){
  state.line=[]
  state.followers=!quietShift()&&pick(10)<7?2+pick(2):0
  state.joinIn=state.followers?arrivalGap():queueDelay()
  if(!state.tableOrder)state.entryRight=streetSide()
 }
 state.patience=randomPatience()
 if(special)return
 // Mixed checkout practice uses regular shoppers, without service-only visits.
 if(practiceKind!=='acashqr'&&inviteAcash())return
 makeCustomerOrder(elderKind(state.customer))
 // Only ordinary customers ask for substitutions. Keep one fulfillable fallback.
 if(state.order.length&&pick(5)===0){
  const missing=missingRequest()
  if(missing!==undefined)state.order[pick(state.order.length)]=[missing,1]
 }
}
// Sample displayed stock using demand, prices and available packaging.
function makeCustomerOrder(elder){
 const available=state.displayed.flatMap((qty,i)=>qty>0&&(!sweetCategory.has(i)||state.plastic)?[i]:[])
 delete state.declined
 state.order=[]
 // Lola and Lolo buy at most two individual units, even for mixed sweets.
 const count=Math.min(available.length,1+pick(!elder&&state.bags?3:2))
 for(let j=0;j<count;j++){
  // Customers are more likely to choose items near market value.
   let weighted=available.flatMap(i=>Array(seasonalDemand(i)*Math.round(Math.max(1,Math.min(6,4+market(i)-state.price[i])))).fill(i))
  let i=weighted[pick(weighted.length)]
  const single=count===2&&(elder||!state.bags&&!sweetCategory.has(i))
   const max=!elder&&state.bags&&count===1&&!sweetCategory.has(i)?4:2
   const qty=Math.min(single?1:1+pick(max),sweetCategory.has(i)?remainingSweets():max)
   if(!qty)break
  state.order.push([i,Math.min(state.displayed[i],qty)])
  available.splice(available.indexOf(i),1)
 }
 // A mixed sweets order can include more varieties within the same packing slot.
 if(!elder&&state.order.some(([i])=>sweetCategory.has(i))){
  const more=available.filter(i=>sweetCategory.has(i))
  let remaining=Math.min(6-state.order.reduce((sum,[,qty])=>sum+qty,0),remainingSweets())
  while(remaining>0&&more.length&&state.order.length<4&&pick(2)){
   const [i]=more.splice(pick(more.length),1)
   const qty=Math.min(remaining,state.displayed[i],1+pick(2))
   state.order.push([i,qty])
   remaining-=qty
  }
 }
}
// Count unused candy spaces across the remaining tingi pouches.
const remainingSweets=()=>state.plastic*5-state.order.reduce((sum,[i,n])=>sum+(sweetCategory.has(i)?n:0),0)
let replyingTo=null
// Pick an unlocked sold-out item the customer has yet to ask about.
function missingRequest(){
 const choices=state.stock.flatMap((qty,i)=>!qty&&canOrder(i)&&(!sweetCategory.has(i)||state.plastic)&&!state.declined?.includes(i)?[i]:[])
 return choices[pick(choices.length)]
}
// After the shop reply, substitute an available item if this order is still active.
function declineRequest(id){
 const order=state.order,index=order.findIndex(([i])=>i===id)
 if(replyingTo===order||index<0||state.stock[id]||!state.open||state.payment||state.handover||state.feedback)return
 replyingTo=order
 render()
 setTimeout(()=>{
  if(replyingTo!==order)return
  replyingTo=null
  if(state.order!==order||gameView.inert)return
  if(!state.stock[id]){
   ;(state.declined??=[]).push(id)
   const other=order.filter(([i])=>i!==id).flatMap(([i,n])=>Array(n).fill(i))
   const available=state.displayed.flatMap((qty,i)=>{
    if(!qty||!canOrder(i)||other.includes(i)||sweetItems.includes(i)&&!state.plastic)return []
    return state.bags||!needsBag([...other,i])?[i]:[]
   })
   const missing=available.length&&pick(3)===0?missingRequest():undefined
   if(available.length)order[index]=[missing??available[pick(available.length)],1]
   else order.splice(index,1)
   if(!order.length)state.arrivalWait=customerDelay()
   beginPayment()
  }
  render()
 },1800)
}
